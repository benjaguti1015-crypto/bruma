-- Ejecuta esto una vez en Supabase → SQL Editor → New query → Run

create table if not exists public.ventas (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  cafe text not null,
  leche text not null,
  pago text not null check (pago in ('Efectivo', 'Transferencia')),
  cantidad int not null default 1 check (cantidad > 0),
  precio int not null check (precio >= 0),
  total int not null check (total >= 0)
);

-- Sin login: cualquiera con el link puede registrar, ver y borrar ventas.
alter table public.ventas enable row level security;

create policy "ver ventas"     on public.ventas for select to anon using (true);
create policy "crear ventas"   on public.ventas for insert to anon with check (true);
create policy "borrar ventas"  on public.ventas for delete to anon using (true);
