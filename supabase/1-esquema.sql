-- PASO 1. Supabase → SQL Editor → pega todo → Run. Se puede ejecutar más de una vez.

create table if not exists public.productos (
  id text primary key,
  categoria text not null,
  nombre text not null,
  descripcion text not null default '',
  precio int not null check (precio >= 0),
  imagen text,
  opciones jsonb not null default '[]',
  disponible boolean not null default true,
  orden int not null default 0
);
-- Burger del día: 1 = lunes … 7 = domingo. null = se vende siempre.
alter table public.productos add column if not exists dia int check (dia between 1 and 7);

create table if not exists public.ajustes (
  id int primary key default 1 check (id = 1),
  abierto boolean not null default true,
  delivery int check (delivery >= 0),        -- null = "por confirmar"
  minutos int check (minutos between 1 and 240)
);
insert into public.ajustes (id) values (1) on conflict do nothing;

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  clave uuid not null unique,                -- evita pedidos duplicados por doble toque
  numero bigint generated always as identity,
  creado timestamptz not null default now(),
  estado text not null default 'nuevo' check (estado in ('nuevo','preparando','en_camino','entregado','cancelado')),
  nombre text not null,
  apellido text not null,
  telefono text not null,
  direccion text not null,
  referencia text not null default '',
  pago text not null,
  items jsonb not null,
  subtotal int not null,
  delivery int,
  total int not null
);
create index if not exists pedidos_creado on public.pedidos (creado desc);
create index if not exists pedidos_telefono on public.pedidos (telefono, creado desc);

-- Quién puede entrar al panel. Tener cuenta no basta: hay que estar en esta tabla.
create table if not exists public.admins (user_id uuid primary key references auth.users on delete cascade);

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- Permisos: el público solo lee la carta; los pedidos solo los ve el panel.
alter table public.productos enable row level security;
alter table public.ajustes   enable row level security;
alter table public.pedidos   enable row level security;
alter table public.admins    enable row level security;

revoke all on public.productos, public.ajustes, public.pedidos, public.admins from anon, authenticated;
grant select on public.productos, public.ajustes to anon, authenticated;
grant update on public.productos, public.ajustes to authenticated;
grant select on public.pedidos to authenticated;
grant update (estado) on public.pedidos to authenticated;

drop policy if exists "carta publica" on public.productos;
drop policy if exists "admin edita carta" on public.productos;
drop policy if exists "ajustes publicos" on public.ajustes;
drop policy if exists "admin edita ajustes" on public.ajustes;
drop policy if exists "admin ve pedidos" on public.pedidos;
drop policy if exists "admin mueve pedidos" on public.pedidos;
create policy "carta publica"       on public.productos for select using (true);
create policy "admin edita carta"   on public.productos for update to authenticated using ((select public.es_admin())) with check ((select public.es_admin()));
create policy "ajustes publicos"    on public.ajustes   for select using (true);
create policy "admin edita ajustes" on public.ajustes   for update to authenticated using ((select public.es_admin())) with check ((select public.es_admin()));
create policy "admin ve pedidos"    on public.pedidos   for select to authenticated using ((select public.es_admin()));
create policy "admin mueve pedidos" on public.pedidos   for update to authenticated using ((select public.es_admin())) with check ((select public.es_admin()));

-- Crea el pedido. Recibe QUÉ se pidió; los precios los pone la base, nunca el navegador.
create or replace function public.crear_pedido(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_clave uuid := (p->>'clave')::uuid;
  v_nombre text := btrim(coalesce(p->>'nombre', ''));
  v_apellido text := btrim(coalesce(p->>'apellido', ''));
  v_fono text := regexp_replace(coalesce(p->>'telefono', ''), '\D', '', 'g');
  v_direccion text := btrim(coalesce(p->>'direccion', ''));
  v_ajustes public.ajustes;
  v_prod public.productos;
  v_pedido public.pedidos;
  v_item jsonb; v_grupo jsonb; v_ids jsonb; v_sel jsonb;
  v_cant int; v_unit int; v_n int; v_suma int; v_subtotal int := 0;
  v_opciones jsonb; v_items jsonb := '[]';
begin
  if v_clave is null then raise exception 'Pedido no válido.'; end if;
  select * into v_pedido from public.pedidos where clave = v_clave;
  if found then return jsonb_build_object('id', v_pedido.id, 'numero', v_pedido.numero, 'total', v_pedido.total); end if;

  select * into v_ajustes from public.ajustes where id = 1;
  if not v_ajustes.abierto then raise exception 'Estamos cerrados en este momento.'; end if;

  if length(v_fono) = 11 and left(v_fono, 2) = '56' then v_fono := substr(v_fono, 3); end if;
  if v_nombre = '' or length(v_nombre) > 60 then raise exception 'Revisa tu nombre.'; end if;
  if v_apellido = '' or length(v_apellido) > 60 then raise exception 'Revisa tu apellido.'; end if;
  if v_fono !~ '^9[0-9]{8}$' then raise exception 'Revisa tu teléfono: son 9 dígitos y parte con 9.'; end if;
  if length(v_direccion) < 4 or length(v_direccion) > 200 then raise exception 'Revisa tu dirección.'; end if;
  if coalesce(p->>'pago', '') not in ('Efectivo', 'Transferencia') then raise exception 'Elige cómo vas a pagar.'; end if;
  if coalesce(jsonb_typeof(p->'items'), '') <> 'array' or jsonb_array_length(p->'items') not between 1 and 40 then
    raise exception 'Tu pedido está vacío.';
  end if;

  -- Freno simple contra abuso: máximo 4 pedidos por teléfono cada 10 minutos.
  if (select count(*) from public.pedidos where telefono = '+56' || v_fono and creado > now() - interval '10 minutes') >= 4 then
    raise exception 'Ya recibimos varios pedidos de este teléfono. Escríbenos por WhatsApp.';
  end if;

  for v_item in select * from jsonb_array_elements(p->'items') loop
    select * into v_prod from public.productos where id = v_item->>'producto';
    if not found then raise exception 'Un producto ya no está en la carta.'; end if;
    if not v_prod.disponible then raise exception '% ya no está disponible.', v_prod.nombre; end if;
    if v_prod.dia <> extract(isodow from now() at time zone 'America/Santiago') then raise exception '% no se vende hoy.', v_prod.nombre; end if;
    if coalesce(v_item->>'cantidad', '') !~ '^[0-9]{1,2}$' then raise exception 'Cantidad no válida.'; end if;
    v_cant := (v_item->>'cantidad')::int;
    if v_cant not between 1 and 20 then raise exception 'Cantidad no válida.'; end if;

    v_unit := v_prod.precio;
    v_opciones := '[]';
    for v_grupo in select * from jsonb_array_elements(v_prod.opciones) loop
      v_ids := v_item->'opciones'->(v_grupo->>'id');
      if coalesce(jsonb_typeof(v_ids), '') <> 'array' then v_ids := '[]'; end if;
      select count(*), coalesce(sum((i->>'precio')::int), 0), coalesce(jsonb_agg(i->'nombre' order by n), '[]')
        into v_n, v_suma, v_sel
        from jsonb_array_elements(v_grupo->'items') with ordinality t(i, n)
        where v_ids ? (i->>'id');
      if v_n <> (select count(distinct x) from jsonb_array_elements_text(v_ids) x) then
        raise exception 'Opción no válida en %.', v_prod.nombre;
      end if;
      if v_n < (v_grupo->>'min')::int then raise exception 'Falta elegir: % (%).', v_grupo->>'nombre', v_prod.nombre; end if;
      if v_n > (v_grupo->>'max')::int then raise exception 'Máximo % en %.', v_grupo->>'max', v_grupo->>'nombre'; end if;
      v_unit := v_unit + v_suma;
      if v_n > 0 then v_opciones := v_opciones || jsonb_build_object('grupo', v_grupo->'nombre', 'elegidos', v_sel); end if;
    end loop;

    v_subtotal := v_subtotal + v_unit * v_cant;
    v_items := v_items || jsonb_build_object(
      'producto', v_prod.id, 'categoria', v_prod.categoria, 'nombre', v_prod.nombre, 'cantidad', v_cant, 'opciones', v_opciones,
      'nota', left(btrim(coalesce(v_item->>'nota', '')), 200), 'unitario', v_unit, 'subtotal', v_unit * v_cant);
  end loop;

  insert into public.pedidos (clave, nombre, apellido, telefono, direccion, referencia, pago, items, subtotal, delivery, total)
  values (v_clave, v_nombre, v_apellido, '+56' || v_fono, v_direccion, left(btrim(coalesce(p->>'referencia', '')), 200),
          p->>'pago', v_items, v_subtotal, v_ajustes.delivery, v_subtotal + coalesce(v_ajustes.delivery, 0))
  returning * into v_pedido;
  return jsonb_build_object('id', v_pedido.id, 'numero', v_pedido.numero, 'total', v_pedido.total);
end $$;

-- Seguimiento: solo con el id secreto del pedido, y sin teléfono ni dirección.
create or replace function public.ver_pedido(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('numero', numero, 'creado', creado, 'estado', estado, 'nombre', nombre, 'items', items,
    'subtotal', subtotal, 'delivery', delivery, 'total', total, 'pago', pago, 'minutos', (select minutos from public.ajustes where id = 1))
  from public.pedidos where id = p_id;
$$;

revoke execute on function public.es_admin(), public.crear_pedido(jsonb), public.ver_pedido(uuid) from public;
grant execute on function public.es_admin(), public.crear_pedido(jsonb), public.ver_pedido(uuid) to anon, authenticated;

-- Pedidos en vivo en el panel.
do $$ begin
  alter publication supabase_realtime add table public.pedidos;
exception when duplicate_object then null; end $$;
