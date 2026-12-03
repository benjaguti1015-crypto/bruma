(async () => {
  let { SUPABASE_URL, SUPABASE_ANON_KEY } = window.BRUMA_CONFIG;
  // Si config.js está vacío, usa las variables de entorno de Vercel (vía /api/config).
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    try {
      const r = await fetch("/api/config");
      if (r.ok) ({ SUPABASE_URL, SUPABASE_ANON_KEY } = await r.json());
    } catch {}
  }
  const MENU = window.BRUMA_MENU;
  const online = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);
  const db = online ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

  const $ = (s) => document.querySelector(s);
  const clp = (n) => "$" + Math.round(n).toLocaleString("es-CL");

  // ---------- datos (Supabase o local) ----------
  const LOCAL_KEY = "bruma_ventas_demo";
  const readLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || []; } catch { return []; } };
  const writeLocal = (v) => { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(v)); } catch {} };

  async function crearVenta(v) {
    if (online) {
      const { error } = await db.from("ventas").insert(v);
      if (error) throw error;
    } else {
      const all = readLocal();
      all.push({ ...v, id: Date.now(), created_at: new Date().toISOString() });
      writeLocal(all);
    }
  }

  async function listarVentas(desde) {
    if (online) {
      let q = db.from("ventas").select("*").order("created_at", { ascending: false }).limit(5000);
      if (desde) q = q.gte("created_at", desde.toISOString());
      const { data, error } = await q;
      if (error) throw error;
      return data;
    }
    return readLocal()
      .filter((v) => !desde || new Date(v.created_at) >= desde)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async function borrarVenta(id) {
    if (online) {
      const { error } = await db.from("ventas").delete().eq("id", id);
      if (error) throw error;
    } else {
      writeLocal(readLocal().filter((v) => v.id !== id));
    }
  }

  // ---------- UI: vender ----------
  const state = { cafe: null, leche: null, pago: null, cantidad: 1 };

  function renderCafes() {
    $("#cafes").innerHTML = MENU.cafes.map((c, i) => `
      <button class="cafe" data-i="${i}" style="--c:${c.color}">
        <span class="n">${c.nombre}</span><span class="p">${clp(c.precio)}</span>
      </button>`).join("");
    $("#cafes").onclick = (e) => {
      const b = e.target.closest(".cafe"); if (!b) return;
      state.cafe = MENU.cafes[+b.dataset.i];
      document.querySelectorAll(".cafe").forEach((x) => x.classList.toggle("sel", x === b));
      actualizarBoton();
    };
  }

  function renderChips(sel, opciones, key) {
    const el = $(sel);
    el.innerHTML = opciones.map((o) => `<button class="chip" data-v="${o}">${o}</button>`).join("");
    el.onclick = (e) => {
      const b = e.target.closest(".chip"); if (!b) return;
      state[key] = b.dataset.v;
      el.querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x === b));
      actualizarBoton();
    };
  }

  function actualizarBoton() {
    const btn = $("#registrar");
    $("#cantidad").textContent = state.cantidad;
    const falta = !state.cafe ? "Elige un café" : !state.leche ? "Elige la leche" : !state.pago ? "Elige cómo paga" : null;
    btn.disabled = Boolean(falta);
    btn.textContent = falta || `Registrar venta · ${clp(state.cafe.precio * state.cantidad)}`;
  }

  function resetVenta() {
    Object.assign(state, { cafe: null, leche: null, pago: null, cantidad: 1 });
    document.querySelectorAll("#vender .sel, #vender .chip.active").forEach((x) => x.classList.remove("sel", "active"));
    actualizarBoton();
  }

  $("#menos").onclick = () => { state.cantidad = Math.max(1, state.cantidad - 1); actualizarBoton(); };
  $("#mas").onclick = () => { state.cantidad = Math.min(20, state.cantidad + 1); actualizarBoton(); };

  $("#registrar").onclick = async () => {
    const btn = $("#registrar");
    if (btn.disabled) return;
    btn.disabled = true; btn.classList.add("busy"); btn.textContent = "Guardando…";
    try {
      await crearVenta({
        cafe: state.cafe.nombre, leche: state.leche, pago: state.pago,
        cantidad: state.cantidad, precio: state.cafe.precio, total: state.cafe.precio * state.cantidad,
      });
      toast("¡Venta registrada! ☕");
      resetVenta();
    } catch (err) {
      console.error(err);
      toast("No se pudo guardar, intenta de nuevo");
      btn.disabled = false;
      actualizarBoton();
    } finally {
      btn.classList.remove("busy");
    }
  };

  // ---------- UI: resumen ----------
  let periodo = "hoy";

  function inicioPeriodo(p) {
    const d = new Date(); d.setHours(0, 0, 0, 0);
    if (p === "hoy") return d;
    if (p === "semana") { d.setDate(d.getDate() - 6); return d; }
    if (p === "mes") { d.setDate(1); return d; }
    return null;
  }

  const agrupar = (ventas, key) => {
    const m = {};
    ventas.forEach((v) => { m[v[key]] ??= { n: 0, t: 0 }; m[v[key]].n += v.cantidad; m[v[key]].t += v.total; });
    return Object.entries(m).sort((a, b) => b[1].t - a[1].t);
  };

  const filaGrupo = ([k, g]) => `<div class="fila"><span>${k} <small>· ${g.n}</small></span><b>${clp(g.t)}</b></div>`;
  const vacio = '<div class="vacio">Sin ventas todavía</div>';

  async function cargarResumen() {
    let ventas;
    try { ventas = await listarVentas(inicioPeriodo(periodo)); }
    catch (err) { console.error(err); toast("No se pudo cargar"); return; }

    const suma = (arr) => arr.reduce((s, v) => s + v.total, 0);
    const n = ventas.reduce((s, v) => s + v.cantidad, 0);
    $("#total").textContent = clp(suma(ventas));
    $("#nCafes").textContent = `${n} café${n === 1 ? "" : "s"}`;
    $("#efectivo").textContent = clp(suma(ventas.filter((v) => v.pago === "Efectivo")));
    $("#transfer").textContent = clp(suma(ventas.filter((v) => v.pago === "Transferencia")));

    $("#porSabor").innerHTML = agrupar(ventas, "cafe").map(filaGrupo).join("") || vacio;
    $("#porLeche").innerHTML = agrupar(ventas, "leche").map(filaGrupo).join("") || vacio;

    const fmt = new Intl.DateTimeFormat("es-CL", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    $("#ventas").innerHTML = ventas.slice(0, 50).map((v) => `
      <div class="fila">
        <span class="d">${v.cantidad > 1 ? v.cantidad + "× " : ""}${v.cafe}
          <small>${v.leche} · ${v.pago} · ${fmt.format(new Date(v.created_at))}</small></span>
        <span><b>${clp(v.total)}</b><button class="del" data-id="${v.id}" aria-label="Borrar">✕</button></span>
      </div>`).join("") || vacio;
  }

  $("#ventas").onclick = async (e) => {
    const b = e.target.closest(".del"); if (!b) return;
    if (!confirm("¿Borrar esta venta?")) return;
    try { await borrarVenta(+b.dataset.id); toast("Venta borrada"); cargarResumen(); }
    catch (err) { console.error(err); toast("No se pudo borrar"); }
  };

  document.querySelector(".periodo").onclick = (e) => {
    const b = e.target.closest(".chip"); if (!b) return;
    periodo = b.dataset.p;
    document.querySelectorAll(".periodo .chip").forEach((x) => x.classList.toggle("active", x === b));
    cargarResumen();
  };

  // ---------- tabs y toast ----------
  document.querySelector(".tabs").onclick = (e) => {
    const b = e.target.closest(".tab"); if (!b) return;
    document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x === b));
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === b.dataset.view));
    if (b.dataset.view === "resumen") cargarResumen();
  };

  let tt;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2000);
  }

  // ---------- inicio ----------
  renderCafes();
  renderChips("#leches", MENU.leches, "leche");
  renderChips("#pagos", MENU.pagos, "pago");
  actualizarBoton();
  $("#modo").textContent = online ? "" : "Modo prueba: las ventas se guardan solo en este dispositivo. Configura Supabase en config.js.";
})();
