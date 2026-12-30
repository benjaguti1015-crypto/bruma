import { db, MODO_PRUEBA } from "./db.js";
import { CATEGORIAS } from "./carta.js";
import { $, $$, esc, plata, ESTADOS } from "./util.js";

$("#prueba").hidden = !MODO_PRUEBA;
const COLUMNAS = [
  { id: "nuevo", titulo: "Nuevos", estados: ["nuevo"], sigue: "preparando", accion: "Aceptar y preparar" },
  { id: "preparando", titulo: "En la plancha", estados: ["preparando"], sigue: "en_camino", accion: "Sale a reparto" },
  { id: "en_camino", titulo: "En camino", estados: ["en_camino"], sigue: "entregado", accion: "Entregado" },
  { id: "listos", titulo: "Terminados hoy", estados: ["entregado", "cancelado"] },
];
let pedidos = [], ajustes = {}, productos = [], filtro = "nuevo", cargando = false, otraVez = false;

const avisar = (t) => { $("#aviso").textContent = t || ""; $("#aviso").hidden = !t; };
// Medianoche de hoy en la hora del dispositivo del local.
const hoy = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

/* ---------- Entrada ---------- */
$("#f-entrar").addEventListener("submit", async (e) => {
  e.preventDefault();
  prepararSonido();
  const b = $("button", e.target), err = $(".aviso-error", e.target);
  b.disabled = true; err.textContent = "";
  try { await db.entrar($("#correo").value.trim(), $("#clave").value); await mostrarPanel(); } catch (x) { err.textContent = x.message; }
  b.disabled = false;
});

async function mostrarPanel() {
  const t = await db.tienda();
  ({ productos, ajustes } = t);
  $("#entrada").hidden = true;
  $("#panel").hidden = false;
  pintarAbierto(); pintarCarta(); pintarAjustes();
  await refrescar();
  db.escuchar(refrescar).catch(() => {});
  setInterval(refrescar, 20000); // respaldo si se corta el aviso en vivo
  addEventListener("online", refrescar);
  document.addEventListener("visibilitychange", () => !document.hidden && refrescar());
  navigator.wakeLock?.request("screen").catch(() => {});
}

/* ---------- Pedidos ---------- */
async function refrescar() {
  if (cargando) { otraVez = true; return; }
  cargando = true;
  try {
    pedidos = await db.pedidos(hoy().toISOString());
    avisar("");
    pintarPedidos();
    if (!$("#v-plata").hidden) pintarPlata();
  } catch { avisar("Sin conexión: puede que no estés viendo los últimos pedidos."); }
  cargando = false;
  if (otraVez) { otraVez = false; refrescar(); }
}

function hace(fecha) {
  const m = Math.max(0, Math.floor((Date.now() - new Date(fecha)) / 60000));
  return m < 1 ? "recién" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}
function mensaje(p) {
  const base = `Hola ${p.nombre}, somos Garage Burger. Tu pedido #${p.numero}`;
  return { nuevo: `${base} fue recibido.`, preparando: `${base} ya está en la plancha.`, en_camino: `${base} va en camino.` }[p.estado] || `${base}: `;
}
function tarjeta(p, col) {
  const min = (Date.now() - new Date(p.creado)) / 60000;
  const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.direccion + ", Tomé")}`;
  return `<article class="pedido ${esc(p.estado)}" data-id="${esc(p.id)}">
    <header><b>#${p.numero}</b>${col.sigue ? `<time class="${min > 40 ? "tarde" : ""}">${hace(p.creado)}</time>` : `<span>${ESTADOS[p.estado]}</span>`}</header>
    <ul>${p.items.map((i) => `<li><b>${i.cantidad}×</b>${i.categoria === "completos" ? "Completo " : ""}${esc(i.nombre)}${i.opciones.map((o) => `<small>${esc(o.grupo)}: ${esc(o.elegidos.join(", "))}</small>`).join("")}${i.nota ? `<small class="nota">${esc(i.nota)}</small>` : ""}</li>`).join("")}</ul>
    <div class="quien"><strong>${esc(p.nombre)} ${esc(p.apellido)}</strong><a href="tel:${esc(p.telefono)}">${esc(p.telefono)}</a><a href="${esc(mapa)}" target="_blank" rel="noopener">${esc(p.direccion)}</a>${p.referencia ? `<span>${esc(p.referencia)}</span>` : ""}</div>
    <div class="cobro"><span>${esc(p.pago)}${p.delivery === null ? "<br><small>+ delivery por confirmar</small>" : ""}</span><b>${plata(p.total)}</b></div>
    ${col.sigue ? `<div class="acc"><button class="boton" data-pasar="${col.sigue}">${col.accion}</button><button class="cancela" data-pasar="cancelado">Cancelar</button></div>` : ""}
    <a class="wsp" href="https://wa.me/${esc(p.telefono.replace("+", ""))}?text=${encodeURIComponent(mensaje(p))}" target="_blank" rel="noopener">Escribirle por WhatsApp</a></article>`;
}
function pintarPedidos() {
  const de = (c) => pedidos.filter((p) => c.estados.includes(p.estado));
  $("#filtros").innerHTML = COLUMNAS.map((c) => `<button data-filtro="${c.id}" aria-pressed="${c.id === filtro}">${c.titulo} (${de(c).length})</button>`).join("");
  $("#columnas").innerHTML = COLUMNAS.map((c) => {
    const lista = de(c);
    if (c.sigue) lista.reverse(); // los activos, del más antiguo al más nuevo
    return `<div class="${c.id === filtro ? "activa" : ""}"><h2 class="titular">${c.titulo} (${lista.length})</h2>${lista.map((p) => tarjeta(p, c)).join("") || '<p class="nada">Nada por aquí.</p>'}</div>`;
  }).join("");
  const dia = pedidos.filter((p) => p.estado !== "cancelado" && new Date(p.creado) >= hoy());
  $("#hoy").innerHTML = `<span>Hoy <b>${dia.length}</b> ${dia.length === 1 ? "pedido" : "pedidos"}</span><span>Vendido <b>${plata(dia.reduce((s, p) => s + p.total, 0))}</b></span>`;
  const n = de(COLUMNAS[0]).length;
  document.title = n ? `(${n}) Pedido nuevo | Garage Burger` : "Panel | Garage Burger";
  alarma(n > 0);
}
$("#filtros").addEventListener("click", (e) => { if (e.target.dataset.filtro) { filtro = e.target.dataset.filtro; pintarPedidos(); } });
$("#columnas").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-pasar]");
  if (!b) return;
  const id = b.closest("[data-id]").dataset.id, p = pedidos.find((x) => x.id === id), estado = b.dataset.pasar;
  if (estado === "cancelado" && !confirm(`¿Cancelar el pedido #${p.numero} de ${p.nombre}?`)) return;
  b.disabled = true;
  try { await db.cambiarEstado(id, estado); await refrescar(); } catch (x) { avisar(x.message); b.disabled = false; }
});

/* ---------- Plata ---------- */
const PERIODOS = { hoy: "Hoy", ayer: "Ayer", semana: "7 días", mes: "Este mes", pasado: "Mes pasado" };
let periodo = "hoy", consulta = 0;
function rango(k) {
  const d = hoy(), mas = (n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), mes = (n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
  return { hoy: [d, mas(1)], ayer: [mas(-1), d], semana: [mas(-6), mas(1)], mes: [mes(0), mes(1)], pasado: [mes(-1), mes(0)] }[k];
}
async function pintarPlata() {
  $("#periodos").innerHTML = Object.entries(PERIODOS).map(([k, t]) => `<button data-periodo="${k}" aria-pressed="${k === periodo}">${t}</button>`).join("");
  const n = ++consulta;
  let todos;
  try { todos = await db.ventas(...rango(periodo).map((d) => d.toISOString())); } catch (e) {
    if (n === consulta) $("#ventas").innerHTML = `<p class="aviso-error">${esc(e.message)}</p>`;
    return;
  }
  if (n !== consulta) return; // ya eligieron otro período
  const suma = (l, f = (p) => p.total) => l.reduce((s, p) => s + f(p), 0);
  const v = todos.filter((p) => p.estado !== "cancelado"), entregados = v.filter((p) => p.estado === "entregado");
  const cancelados = todos.length - v.length, sinDelivery = v.filter((p) => p.delivery === null).length;
  const juntar = (filas) => { const m = new Map(); filas.forEach(([k, c, t]) => { const x = m.get(k) || [0, 0]; m.set(k, [x[0] + c, x[1] + t]); }); return [...m]; };
  const tabla = (titulo, cab, filas) => `<table><caption class="titular">${titulo}</caption><thead><tr><th scope="col">${cab[0]}</th><th scope="col">${cab[1]}</th><th scope="col">Total</th></tr></thead><tbody>${filas.map(([k, [c, t]]) => `<tr><th scope="row">${esc(k)}</th><td>${c}</td><td>${plata(t)}</td></tr>`).join("")}</tbody></table>`;
  const dias = juntar(v.map((p) => [new Date(p.creado).toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "short" }), 1, p.total]));
  const productos = juntar(v.flatMap((p) => p.items.map((i) => [(i.categoria === "completos" ? "Completo " : "") + i.nombre, i.cantidad, i.subtotal]))).sort((a, b) => b[1][1] - a[1][1]);
  $("#ventas").innerHTML = `<div class="caja"><p>Vendido<b>${plata(suma(v))}</b></p><dl>
      <div><dt>Pedidos</dt><dd>${v.length}</dd></div>
      <div><dt>Promedio por pedido</dt><dd>${plata(v.length ? Math.round(suma(v) / v.length) : 0)}</dd></div>
      <div><dt>Ya entregado</dt><dd>${plata(suma(entregados))}</dd></div>
      <div><dt>Falta entregar</dt><dd>${plata(suma(v) - suma(entregados))}</dd></div>
      <div><dt>Delivery incluido</dt><dd>${plata(suma(v, (p) => p.delivery || 0))}</dd></div>
      <div><dt>Cancelados (no suman)</dt><dd>${cancelados}</dd></div></dl></div>
    ${sinDelivery ? `<p class="ojo">${sinDelivery} ${sinDelivery === 1 ? "pedido quedó" : "pedidos quedaron"} con delivery por confirmar: ese cobro no está sumado.</p>` : ""}
    ${v.length ? `<div class="tablas">${tabla("Cómo pagan", ["Pago", "Pedidos"], juntar(v.map((p) => [p.pago, 1, p.total])))}${dias.length > 1 ? tabla("Por día", ["Día", "Pedidos"], dias.reverse()) : ""}${tabla("Lo que más vende", ["Producto", "Cantidad"], productos)}</div>` : '<p class="nada">No hay ventas en este período.</p>'}
    <p class="nota-plata">Suma los pedidos hechos en la página. No revisa si la transferencia llegó al banco.</p>`;
}
$("#periodos").addEventListener("click", (e) => { if (e.target.dataset.periodo) { periodo = e.target.dataset.periodo; pintarPlata(); } });

/* ---------- Sonido: se repite hasta que aceptan el pedido ---------- */
let audio, repetir;
function prepararSonido() {
  audio ??= new AudioContext();
  audio.resume().then(revisarSonido);
}
const revisarSonido = () => { $("#sonido").hidden = audio?.state === "running"; };
function campana() {
  if (audio?.state !== "running") return;
  [880, 1175, 1568].forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.16;
    o.type = "triangle"; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.5);
  });
}
function alarma(si) {
  if (si && !repetir) { campana(); repetir = setInterval(campana, 6000); }
  if (!si) { clearInterval(repetir); repetir = null; }
}
$("#sonido").addEventListener("click", () => { prepararSonido(); setTimeout(campana, 100); });

/* ---------- Carta ---------- */
const interruptor = (si, texto) => `<button type="button" class="interruptor" role="switch" aria-checked="${si}" aria-label="${esc(texto)}"></button>`;
function pintarCarta() {
  $("#v-carta").innerHTML = "<p>Cambia el precio o apaga lo que se acabó. El cliente lo ve al recargar.</p>" + CATEGORIAS.map((c) => {
    const ps = productos.filter((p) => p.categoria === c.id);
    return ps.length ? `<h2 class="titular">${esc(c.nombre)}</h2>${ps.map((p) => `<div class="prod${p.disponible ? "" : " fuera"}" data-id="${esc(p.id)}"><strong>${esc(p.nombre)}</strong><input inputmode="numeric" value="${p.precio}" aria-label="Precio de ${esc(p.nombre)}">${interruptor(p.disponible, `${p.nombre} disponible`)}</div>`).join("")}` : "";
  }).join("");
}
async function guardarProducto(id, cambios) {
  const p = productos.find((x) => x.id === id);
  try { await db.guardarProducto(id, cambios); Object.assign(p, cambios); avisar(""); return true; } catch (e) { avisar(e.message); return false; }
}
$("#v-carta").addEventListener("change", async (e) => {
  const id = e.target.closest(".prod").dataset.id, p = productos.find((x) => x.id === id);
  const n = Number(e.target.value.replace(/[^\d]/g, ""));
  if (!n || n > 500000) avisar("Ese precio no es válido.");
  else await guardarProducto(id, { precio: n });
  e.target.value = p.precio;
});
$("#v-carta").addEventListener("click", async (e) => {
  const b = e.target.closest(".interruptor");
  if (!b) return;
  const fila = b.closest(".prod"), si = b.getAttribute("aria-checked") !== "true";
  if (await guardarProducto(fila.dataset.id, { disponible: si })) { b.setAttribute("aria-checked", si); fila.classList.toggle("fuera", !si); }
});

/* ---------- Ajustes ---------- */
function pintarAbierto() {
  $("#abierto").textContent = ajustes.abierto ? "Recibiendo pedidos" : "Cerrado";
  $("#abierto").setAttribute("aria-checked", ajustes.abierto);
}
$("#abierto").addEventListener("click", async () => {
  const abierto = !ajustes.abierto;
  try { await db.guardarAjustes({ abierto }); ajustes.abierto = abierto; pintarAbierto(); avisar(""); } catch (e) { avisar(e.message); }
});
function pintarAjustes() {
  $("#v-ajustes").innerHTML = `<form><h2 class="titular">Delivery</h2>
    <div class="campo"><label for="delivery">Precio del delivery <small>vacío = “por confirmar”, 0 = gratis</small></label><input id="delivery" inputmode="numeric" value="${ajustes.delivery ?? ""}" placeholder="Ej: 2000"></div>
    <div class="campo"><label for="minutos">Demora aproximada en minutos <small>vacío = no se muestra</small></label><input id="minutos" inputmode="numeric" value="${ajustes.minutos ?? ""}" placeholder="Ej: 40"></div>
    <p role="status"></p><button class="boton oscuro">Guardar</button></form>${MODO_PRUEBA ? "" : '<button class="salir" id="salir">Cerrar sesión</button>'}`;
  $("#v-ajustes form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const estado = $("[role=status]", e.target);
    const num = (s) => { const t = $(s).value.replace(/[.\s$]/g, ""); return t === "" ? null : /^\d+$/.test(t) ? Number(t) : NaN; };
    const cambios = { delivery: num("#delivery"), minutos: num("#minutos") };
    const malo = Number.isNaN(cambios.delivery) || cambios.delivery > 100000 || Number.isNaN(cambios.minutos) || (cambios.minutos !== null && (cambios.minutos < 1 || cambios.minutos > 240));
    estado.className = malo ? "aviso-error" : "ok";
    if (malo) { estado.textContent = "Revisa los números: la demora va de 1 a 240 minutos."; return; }
    try { await db.guardarAjustes(cambios); Object.assign(ajustes, cambios); estado.textContent = "Guardado"; } catch (x) { estado.className = "aviso-error"; estado.textContent = x.message; }
  });
  $("#salir")?.addEventListener("click", async () => { await db.salir(); location.reload(); });
}

$("nav").addEventListener("click", (e) => {
  const v = e.target.dataset.vista;
  if (!v) return;
  $$("nav button").forEach((b) => b.setAttribute("aria-current", b === e.target));
  ["pedidos", "plata", "carta", "ajustes"].forEach((x) => ($(`#v-${x}`).hidden = x !== v));
  if (v === "plata") pintarPlata();
});

/* ---------- Partida ---------- */
$("#sonido").hidden = false;
try {
  if (await db.esAdmin()) await mostrarPanel();
  else $("#entrada").hidden = false;
} catch (e) {
  $("#entrada").hidden = false;
  $("#entrada .aviso-error").textContent = e.message;
}
