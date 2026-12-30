// Capa de datos. Con Supabase configurado usa la base; si no, modo prueba en localStorage.
import { SUPABASE_URL, SUPABASE_KEY, MODO_PRUEBA } from "./config.js";
import { PRODUCTOS, AJUSTES } from "./carta.js";
import { calcular, celular, seVende } from "./util.js";

export { MODO_PRUEBA };

function crearSupabase() {
  let cliente;
  const sb = () => (cliente ??= new Promise((ok, mal) => {
    if (!SUPABASE_URL) { cliente = null; return mal(new Error("No pudimos conectar. Recarga la página.")); }
    const s = document.createElement("script");
    s.src = "/js/vendor-supabase.js";
    s.onload = () => ok(window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY));
    s.onerror = () => { cliente = null; mal(new Error("No pudimos conectar. Revisa tu internet.")); };
    document.head.append(s);
  }));
  const ok = ({ data, error }) => {
    if (!error) return data;
    // P0001 = mensajes escritos por nosotros en la base, pensados para el cliente.
    throw new Error(error.code === "P0001" ? error.message : "No pudimos conectar. Intenta de nuevo.", { cause: error });
  };
  const unaFila = (filas) => {
    if (!filas.length) throw new Error("No se guardó el cambio. Vuelve a entrar al panel.");
  };
  return {
    async tienda() {
      const c = await sb();
      const [productos, ajustes] = await Promise.all([
        c.from("productos").select("*").order("orden").then(ok),
        c.from("ajustes").select("abierto,delivery,minutos").single().then(ok),
      ]);
      return { productos, ajustes };
    },
    async crearPedido(p) { return ok(await (await sb()).rpc("crear_pedido", { p })); },
    async verPedido(id) { return ok(await (await sb()).rpc("ver_pedido", { p_id: id })); },
    async esAdmin() {
      const c = await sb();
      const { data } = await c.auth.getSession();
      return data.session ? ok(await c.rpc("es_admin")) : false;
    },
    async entrar(email, password) {
      const c = await sb();
      const { error } = await c.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.status === 400 ? "Correo o clave incorrectos." : "No pudimos conectar. Intenta de nuevo.");
      if (!ok(await c.rpc("es_admin"))) { await c.auth.signOut(); throw new Error("Esta cuenta no tiene acceso al panel."); }
    },
    async salir() { await (await sb()).auth.signOut(); },
    async pedidos(desde) {
      return ok(await (await sb()).from("pedidos").select("*").or(`creado.gte.${desde},estado.in.(nuevo,preparando,en_camino)`).order("creado", { ascending: false }).limit(500));
    },
    async ventas(desde, hasta) {
      // La base entrega máximo 1000 filas por vez: se piden por tandas hasta tenerlas todas.
      const c = await sb(), todas = [];
      for (;;) {
        const tanda = ok(await c.from("pedidos").select("id,creado,estado,pago,items,subtotal,delivery,total").gte("creado", desde).lt("creado", hasta).order("creado").order("id").range(todas.length, todas.length + 499));
        todas.push(...tanda);
        if (tanda.length < 500) return todas;
      }
    },
    async cambiarEstado(id, estado) { unaFila(ok(await (await sb()).from("pedidos").update({ estado }).eq("id", id).select("id"))); },
    async guardarProducto(id, cambios) { unaFila(ok(await (await sb()).from("productos").update(cambios).eq("id", id).select("id"))); },
    async guardarAjustes(cambios) { unaFila(ok(await (await sb()).from("ajustes").update(cambios).eq("id", 1).select("id"))); },
    async escuchar(avisar) {
      (await sb()).channel("pedidos").on("postgres_changes", { event: "*", schema: "public", table: "pedidos" }, avisar).subscribe();
    },
  };
}

function crearPrueba() {
  const leer = (k, def) => JSON.parse(localStorage.getItem("gb-" + k) || "null") ?? def;
  const guardar = (k, v) => localStorage.setItem("gb-" + k, JSON.stringify(v));
  const productos = () => { const c = leer("cambios", {}); return PRODUCTOS.map((p) => ({ ...p, ...c[p.id] })); };
  const ajustes = () => ({ ...AJUSTES, ...leer("ajustes", {}) });
  return {
    async tienda() { return { productos: productos(), ajustes: ajustes() }; },
    async crearPedido(p) {
      const lista = leer("pedidos", []);
      const previo = lista.find((x) => x.clave === p.clave);
      if (previo) return previo;
      const a = ajustes();
      if (!a.abierto) throw new Error("Estamos cerrados en este momento.");
      const items = p.items.map((i) => {
        const prod = productos().find((x) => x.id === i.producto);
        if (!prod?.disponible) throw new Error(`${prod?.nombre || "Un producto"} ya no está disponible.`);
        if (!seVende(prod)) throw new Error(`${prod.nombre} no se vende hoy.`);
        const { unitario, opciones } = calcular(prod, i.opciones);
        return { producto: prod.id, categoria: prod.categoria, nombre: prod.nombre, cantidad: i.cantidad, opciones, nota: i.nota || "", unitario, subtotal: unitario * i.cantidad };
      });
      const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
      const pedido = {
        id: crypto.randomUUID(), clave: p.clave, numero: lista.length + 1, creado: new Date().toISOString(), estado: "nuevo",
        nombre: p.nombre, apellido: p.apellido, telefono: "+56" + celular(p.telefono), direccion: p.direccion, referencia: p.referencia, pago: p.pago,
        items, subtotal, delivery: a.delivery, total: subtotal + (a.delivery || 0),
      };
      guardar("pedidos", [...lista, pedido]);
      return pedido;
    },
    async verPedido(id) { const p = leer("pedidos", []).find((x) => x.id === id); return p ? { ...p, minutos: ajustes().minutos } : null; },
    async esAdmin() { return true; },
    async entrar() {},
    async salir() {},
    async pedidos() { return leer("pedidos", []).reverse(); },
    async ventas(desde, hasta) { return leer("pedidos", []).filter((p) => p.creado >= desde && p.creado < hasta); },
    async cambiarEstado(id, estado) { guardar("pedidos", leer("pedidos", []).map((p) => (p.id === id ? { ...p, estado } : p))); },
    async guardarProducto(id, cambios) { const c = leer("cambios", {}); guardar("cambios", { ...c, [id]: { ...c[id], ...cambios } }); },
    async guardarAjustes(cambios) { guardar("ajustes", { ...ajustes(), ...cambios }); },
    async escuchar(avisar) { addEventListener("storage", (e) => e.key === "gb-pedidos" && avisar()); },
  };
}

export const db = MODO_PRUEBA ? crearPrueba() : crearSupabase();
