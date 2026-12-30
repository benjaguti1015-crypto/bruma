import { db, MODO_PRUEBA } from "./db.js";
import { CATEGORIAS, PRODUCTOS, AJUSTES } from "./carta.js";
import { WHATSAPP, PAGOS } from "./config.js";
import { CAPAS, PAN_ABAJO, PAN_ARRIBA, CONO } from "./capas.js";
import { $, $$, esc, plata, calcular, celular, menosMovimiento, DIAS, hoy, seVende } from "./util.js";

const tienda = { productos: PRODUCTOS, ajustes: AJUSTES, sinConexion: false };
const producto = (id) => tienda.productos.find((p) => p.id === id);
const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const wa = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
const anunciar = (t) => { $("#anuncio").textContent = t; };

$("#prueba").hidden = !MODO_PRUEBA;
$$("[data-wa]").forEach((a) => (a.href = wa(a.dataset.wa)));

/* ---------- Carta ---------- */
const TITULOS = {
  dia: ["De lunes a viernes", "Burger del día"],
  promos: ["Las", "Garage promos"], burgers: ["Todas con papitas", "Nuestras burgers"], arma: ["A tu pinta", "Arma tu burger"],
  conos: ["Y no morir en el intento", "Papas cono"], bowls: ["Para hambre seria", "Bowls de papas"], completos: ["Todos", "Nuestros completos"],
  picar: ["Al centro", "Para picar"], bebidas: ["Bien heladas", "Bebidas"],
};
const attrs = (p) => (p.disponible ? `data-abre="${esc(p.id)}"` : "disabled");
const boton = (p) => (p.disponible ? "" : '<span class="precio">Agotado</span>');

const foto = (p, grande) => `<button class="foto${grande ? " grande" : ""}${p.disponible ? "" : " agotado"}" ${attrs(p)} data-sube>
  <span class="img"><img src="/img/${esc(p.imagen)}.webp?v=2" alt="" loading="lazy"></span>
  <span class="nom">${esc(p.nombre)}</span><span class="des">${esc(p.descripcion)}</span>
  <span class="pie"><span class="precio">${plata(p.precio)}</span>${boton(p)}<span class="mas" data-n="${esc(p.id)}"></span></span></button>`;
const fila = (p) => `<button class="fila${p.disponible ? "" : " agotado"}" ${attrs(p)}>
  <span><span class="nom">${esc(p.nombre)}</span><span class="des">${esc(p.descripcion)}</span></span>
  <span class="der"><span class="precio">${p.disponible ? plata(p.precio) : "Agotado"}</span><span class="mas" data-n="${esc(p.id)}"></span></span></button>`;

const chip = (g, i, puesto, pre) => `<label class="chip"><input type="${g.min === 1 && g.max === 1 ? "radio" : "checkbox"}" name="${pre}${esc(g.id)}" value="${esc(i.id)}" data-grupo="${esc(g.id)}"${g.min === 0 && g.max === 1 ? " data-uno" : ""}${puesto ? " checked" : ""}><span>${esc(i.nombre)}${i.precio ? ` <em>+${plata(i.precio)}</em>` : ""}</span></label>`;
const grupos = (p, elegidas, pre) => p.opciones.map((g) => {
  const pista = g.min === 1 && g.max === 1 ? "elige 1" : g.max === 1 ? "opcional, elige 1" : g.min ? `elige hasta ${g.max}` : "opcional";
  return `<fieldset class="grupo" data-g="${esc(g.id)}"><legend>${esc(g.nombre)} <small>${pista}</small></legend><div class="chips">${g.items.map((i) => chip(g, i, elegidas[g.id]?.includes(i.id), pre)).join("")}</div></fieldset>`;
}).join("");
function leerGrupos(raiz, p) {
  const e = {};
  for (const g of p.opciones) {
    const inputs = $$(`[data-grupo="${g.id}"]`, raiz);
    e[g.id] = inputs.filter((i) => i.checked).map((i) => i.value);
    if (g.max > 1) inputs.forEach((i) => (i.disabled = !i.checked && e[g.id].length >= g.max));
  }
  return e;
}
// Opcional de una sola alternativa: elegir otra reemplaza la anterior, y se puede desmarcar.
addEventListener("change", (e) => {
  const i = e.target;
  if (i.matches?.("[data-uno]:checked")) $$(`[data-grupo="${i.dataset.grupo}"]`, i.closest("fieldset")).forEach((x) => { if (x !== i) x.checked = false; });
}, true);
// Precio en vivo aunque falten opciones obligatorias.
const precioParcial = (p, e) => p.precio + p.opciones.flatMap((g) => g.items.filter((i) => e[g.id]?.includes(i.id))).reduce((s, i) => s + i.precio, 0);

function delDia(ps) {
  const n = hoy(), p = ps.find((x) => x.dia === n), sigue = ps[0];
  const corto = (x) => esc(x.nombre.replace("Burger del día: ", ""));
  const extra = (p || sigue).opciones[0]?.items[0];
  const suma = extra ? `<p class="dia-suma">Viene sin papas. Súmale papas y bebida chica por ${plata(extra.precio)}.</p>` : "";
  const foto = p?.imagen || "burger-dia";
  return `<div class="dia"><img class="dia-foto${foto === "burger-dia" ? " mano" : ""}" src="/img/${esc(foto)}.webp?v=2" alt="">
    <div class="dia-texto">${p ? `<p class="dia-hoy">Hoy ${DIAS[n - 1].toLowerCase()}</p><h3 class="titular">${corto(p)}</h3><p>${esc(p.descripcion)}</p>${suma}` : `<p class="dia-hoy">Vuelve el lunes</p><h3 class="titular">${corto(sigue)}</h3><p>De lunes a viernes, una burger distinta cada día a precio especial.</p>${suma}`}
      <b class="dia-precio">${plata((p || sigue).precio)}</b>
      ${p ? `<button class="boton" ${attrs(p)}>${p.disponible ? "Quiero la de hoy" : "Se agotó por hoy"}</button>` : ""}</div>
    <ol class="semana">${ps.map((x) => `<li${x.dia === n ? ' aria-current="date"' : ""}><span>${DIAS[x.dia - 1]}</span><b>${corto(x)}</b></li>`).join("")}</ol></div>`;
}

function pintarCarta() {
  const cats = CATEGORIAS.filter((c) => tienda.productos.some((p) => p.categoria === c.id));
  $("#cats").innerHTML = '<i></i><button type="button" data-cat="todas">← Todas</button>' + cats.map((c) => `<button type="button" data-cat="${c.id}">${esc(c.nombre)}</button>`).join("");
  $("#lista").innerHTML = portadaCarta(cats) + cats.map((c) => {
    const ps = tienda.productos.filter((p) => p.categoria === c.id);
    let cuerpo;
    if (c.id === "dia") cuerpo = delDia(ps);
    else if (c.id === "arma") cuerpo = `<div class="arma-cuerpo" id="arma-cuerpo"></div>`;
    else if (c.id === "conos") cuerpo = `<p class="intro">Elige el tamaño y después súmale prote, toppings y salsa.</p><div class="conos">${ps.map((p) => `<button class="cono${p.disponible ? "" : " agotado"}" ${attrs(p)} aria-label="${esc(p.nombre)}, desde ${plata(p.precio)}">${CONO}<b>${esc(p.nombre.slice(-1))}</b><span class="precio">${p.disponible ? plata(p.precio) : "Agotado"}</span></button>`).join("")}</div>`;
    else {
      const con = ps.filter((p) => p.imagen && !(c.id === "picar" && p.imagen === "empanadas" && !p.nombre.startsWith("6")));
      const sin = ps.filter((p) => !con.includes(p));
      cuerpo = (con.length ? `<div class="fotos">${con.map((p, i) => foto(p, con.length % 2 && i === 0)).join("")}</div>` : "") + (sin.length ? `<div class="filas">${sin.map(fila).join("")}</div>` : "");
    }
    const [cinta, titulo] = TITULOS[c.id] || ["", c.nombre];
    return `<div class="${c.id === "arma" ? "arma-fondo" : ""}"><section class="cat cat-${c.id}" id="${c.id}"><h2 class="titular">${cinta ? `<span class="cinta">${cinta}</span><br>` : ""}${esc(titulo)}</h2>${cuerpo}<button type="button" class="boton oscuro otra" data-cat="todas">Ver otras categorías</button></section></div>`;
  }).join("");
  if ($("#arma-cuerpo")) iniciarArma();
  iniciarCategorias();
}

// Primero se elige la categoría y después se ven solo sus productos: nadie baja toda la carta.
const FOTO_CAT = { promos: "combo-cuadruple", burgers: "clasica", arma: "hero-burger", bowls: "bowl-fungui", completos: "italiano", picar: "aros", bebidas: "bebida" };
function cuadro(c) {
  const ps = tienda.productos.filter((p) => p.categoria === c.id);
  const deHoy = ps.find((p) => p.dia === hoy());
  const desde = Math.min(...ps.map((p) => p.precio));
  const detalle = c.id === "dia" ? (deHoy ? `Hoy ${esc(deHoy.nombre.replace("Burger del día: ", ""))} a ${plata(deHoy.precio)}` : "Vuelve el lunes") : ps.length > 1 && ps.every((p) => p.precio === desde) ? plata(desde) : `Desde ${plata(desde)}`;
  const foto = c.id === "dia" ? deHoy?.imagen || "burger-dia" : FOTO_CAT[c.id];
  return `<button type="button" class="cuadro cuadro-${c.id}" data-cat="${c.id}"><span class="cuadro-texto"><b class="titular">${esc(c.nombre)}</b><small>${detalle}</small></span>${foto ? `<img src="/img/${esc(foto)}.webp?v=2" alt="">` : CONO}</button>`;
}
const portadaCarta = (cats) => `<div><section class="cat cat-todas" id="todas"><h2 class="titular">¿Qué se te antoja?</h2><div class="cuadros">${cats.map(cuadro).join("")}</div></section></div>`;

function mostrarCategoria(id, subir) {
  const nav = $("#cats"), marca = $("i", nav), b = $(`[data-cat="${id}"]`, nav);
  if (!b) return;
  nav.hidden = id === "todas";
  $$("button", nav).forEach((x) => (x === b ? x.setAttribute("aria-current", "true") : x.removeAttribute("aria-current")));
  $$("#lista > div").forEach((d) => (d.hidden = !$(`#${id}`, d)));
  marca.style.transform = `translateX(${b.offsetLeft}px) scaleX(${b.offsetWidth / 100})`;
  nav.scrollTo({ left: b.offsetLeft - nav.clientWidth / 2 + b.offsetWidth / 2, behavior: menosMovimiento ? "auto" : "smooth" });
  if (id === "arma") dispatchEvent(new Event("resize"));
  if (subir) $("#carta").scrollIntoView({ behavior: "instant" });
}
const catGuardada = () => (CATEGORIAS.some((c) => c.id === history.state?.cat) ? history.state.cat : null);
function iniciarCategorias() {
  const nav = $("#cats"), pedida = location.hash.slice(1);
  mostrarCategoria(catGuardada() || (CATEGORIAS.some((c) => c.id === pedida) ? pedida : "todas"));
  // Entrar a una categoría suma un paso al historial: "atrás" vuelve a los cuadros.
  $("#carta").addEventListener("click", (e) => {
    const id = e.target.closest("[data-cat]")?.dataset.cat;
    if (!id) return;
    if (id === "todas" && catGuardada()) return history.back();
    if (catGuardada()) history.replaceState({ cat: id }, "");
    else if (id !== "todas") history.pushState({ cat: id }, "");
    mostrarCategoria(id, true);
  });
  addEventListener("popstate", () => {
    if (history.state?.cajon) return;
    const id = catGuardada() || "todas";
    if (!$(`#${id}`).closest("#lista > div").hidden) return;
    mostrarCategoria(id, true);
  });
  document.fonts?.ready.then(() => mostrarCategoria($("[aria-current]", nav).dataset.cat));
}

/* ---------- Arma tu burger ---------- */
const PILA = '<div class="pila"><div class="capas" role="img" aria-label="Tu burger armada"></div></div>';
// Dibuja la burger elegida dentro de una .pila. Lo nuevo cae, lo que se saca sale volando.
function crearPila(pila) {
  const capas = $(".capas", pila), puestas = new Map(), ORDEN = Object.keys(CAPAS);
  return (e, animar) => {
    const claves = new Set(Object.entries(e).flatMap(([g, ids]) => ids.map((i) => `${g}/${i}`)));
    const orden = ["pan-abajo", ...ORDEN.filter((k) => claves.has(k)), "pan-arriba"];
    for (const [k, el] of puestas) {
      if (orden.includes(k)) continue;
      puestas.delete(k);
      if (!animar || menosMovimiento) { el.remove(); continue; }
      el.animate([{}, { translate: "120px 0", rotate: "14deg", opacity: 0 }], { duration: 200, easing: "cubic-bezier(.23,1,.32,1)" }).onfinish = () => el.remove();
    }
    let y = 0;
    orden.forEach((k, z) => {
      const [alto, dibujo] = k === "pan-abajo" ? PAN_ABAJO : k === "pan-arriba" ? PAN_ARRIBA : CAPAS[k];
      let el = puestas.get(k);
      const nueva = !el;
      if (nueva) {
        el = document.createElement("div");
        el.className = "capa";
        el.innerHTML = dibujo;
        capas.append(el);
        puestas.set(k, el);
      }
      el.style.zIndex = z;
      el.style.transform = `translateY(${-y}px)`;
      if (nueva && animar && !menosMovimiento) el.animate([{ translate: "0 -110px", opacity: 0 }, { opacity: 1, offset: 0.3 }, { translate: "0 0" }], { duration: 480, easing: "cubic-bezier(.34,1.4,.64,1)" });
      y += alto;
    });
    if (pila.clientHeight) capas.style.transform = `scale(${Math.min(1.25, (pila.clientHeight - 14) / (y + 6), pila.clientWidth / 340)})`;
  };
}
// La portada y la categoría muestran la misma burger: lo que se cambia en una se ve en la otra.
const oyentes = [];
const cambioArma = (e, origen, animar = true) => oyentes.forEach((o) => o(e, o === origen ? animar : false, o === origen));

function iniciarArma() {
  const p = producto("arma-tu-burger"), raiz = $("#arma-cuerpo");
  if (!p) return;
  const inicial = { base: ["carne"], ingredientes: ["queso-cheddar", "tomate", "lechuga"] };
  raiz.innerHTML = `<div class="mesa">${PILA}
    <div class="total"><b class="precio" id="arma-total"></b><button class="boton oscuro" id="arma-agregar"${p.disponible ? "" : " disabled"}>${p.disponible ? "Agregar" : "Agotado"}</button></div></div>
    <form id="arma-form"><p>${esc(p.descripcion)}</p>${grupos(p, inicial, "a-")}</form>`;
  const dibujar = crearPila($(".pila", raiz));
  const pintar = (e, animar, propio) => {
    if (!propio) $$("#arma-form [data-grupo]").forEach((i) => (i.checked = !!e[i.dataset.grupo]?.includes(i.value)));
    dibujar(e, animar);
    $("#arma-total").textContent = plata(precioParcial(p, e));
  };
  oyentes.push(pintar);
  pintar(leerGrupos(raiz, p), false, true);
  $("#arma-form").addEventListener("change", () => cambioArma(leerGrupos(raiz, p), pintar));
  $("#arma-form").addEventListener("submit", (ev) => ev.preventDefault());
  addEventListener("resize", () => dibujar(leerGrupos(raiz, p), false));
  $("#arma-agregar").addEventListener("click", (ev) => agregar(p, leerGrupos(raiz, p), 1, "", ev.currentTarget));
}

/* ---------- Portada: jugar a armar la burger ---------- */
function iniciarJuego() {
  const p = producto("arma-tu-burger"), raiz = $("#juego");
  if (!p?.disponible) { raiz.outerHTML = '<img src="/img/hero-burger.webp" alt="Hamburguesa triple con queso cheddar derretido" width="1000" height="755">'; return; }
  const PRIMERO = ["queso-cheddar", "tocino", "huevo-frito", "palta", "lechuga", "tomate"];
  const lugar = (i) => (PRIMERO.indexOf(i.id) + 1 || 99);
  const fichas = p.opciones.filter((g) => g.id !== "base").flatMap((g) => g.items.map((i) => ({ ...i, g: g.id }))).filter((i) => CAPAS[`${i.g}/${i.id}`]).sort((a, b) => lugar(a) - lugar(b));
  const vacia = () => Object.fromEntries(p.opciones.map((g) => [g.id, g.id === "base" ? [g.items[0].id] : []]));
  let e = vacia();
  raiz.innerHTML = `<div class="juego-cab"><h2 class="ancho">Juega: arma la tuya</h2><button type="button" id="juego-azar">Sorpréndeme</button></div>${PILA}
    <div class="juego-fichas">${fichas.map((i) => `<button type="button" aria-pressed="false" data-g="${esc(i.g)}" data-i="${esc(i.id)}">${esc(i.nombre)} <em>+${plata(i.precio)}</em></button>`).join("")}</div>
    <div class="total"><span><b class="precio" id="juego-total"></b><small>con papas</small></span><button type="button" class="boton oscuro" id="juego-pedir">Me la pido</button></div>
    <button type="button" class="juego-mas" id="juego-mas">Cambiar la carne y ver todo</button>`;
  const dibujar = crearPila($(".pila", raiz)), pila = $(".pila", raiz);
  const pintar = (nuevo, animar) => {
    e = Object.fromEntries(p.opciones.map((g) => [g.id, nuevo[g.id] || []]));
    dibujar(e, animar);
    $$("[data-i]", raiz).forEach((b) => b.setAttribute("aria-pressed", e[b.dataset.g].includes(b.dataset.i)));
    $("#juego-total").textContent = plata(precioParcial(p, e));
  };
  const cambiar = (nuevo) => {
    cambioArma(nuevo, pintar);
    if (!menosMovimiento) pila.animate([{ transform: "none" }, { transform: "scale(1.05,.93)" }, { transform: "scale(.98,1.03)" }, { transform: "none" }], { duration: 320, delay: 260, easing: "ease-out" });
  };
  oyentes.push(pintar);
  let jugo = false;
  raiz.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    jugo = true;
    const { g, i } = b.dataset;
    if (i) cambiar({ ...e, [g]: e[g].includes(i) ? e[g].filter((x) => x !== i) : [...e[g], i] });
    else if (b.id === "juego-azar") {
      const azar = (l, n) => l.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).slice(0, n).map((x) => x[1]);
      const n = vacia();
      n.base = azar(p.opciones.find((x) => x.id === "base").items, 1).map((x) => x.id);
      azar(fichas.filter((x) => x.g === "ingredientes"), 3 + Math.floor(Math.random() * 3)).forEach((x) => n.ingredientes.push(x.id));
      cambiar(n);
    } else if (b.id === "juego-pedir") agregar(p, e, 1, "", b);
    else if (b.id === "juego-mas") { $('#lista [data-cat="arma"]').click(); }
  });
  addEventListener("resize", () => dibujar(e, false));
  // Al abrirse el portón la burger se arma sola, una capa a la vez, salvo que ya estén jugando.
  const partida = ["lechuga", "tomate", "queso-cheddar"];
  if (menosMovimiento) return cambioArma({ ...e, ingredientes: partida }, pintar, false);
  cambioArma(e, pintar, false);
  const espera = document.documentElement.classList.contains("sin-puerta") ? 300 : 1700;
  partida.forEach((x, n) => setTimeout(() => { if (!jugo) cambiar({ ...e, ingredientes: [...e.ingredientes, x] }); }, espera + n * 380));
}

/* ---------- Pedido (carro) ---------- */
let carro = [];
let clave = crypto.randomUUID();
const detalle = (l) => { const p = producto(l.producto); return { p, ...calcular(p, l.opciones) }; };
const total = () => carro.reduce((s, l) => s + detalle(l).unitario * l.cantidad, 0);
const unidades = () => carro.reduce((s, l) => s + l.cantidad, 0);

function cambioCarro() {
  clave = crypto.randomUUID();
  guardar("gb-carro", carro);
  const n = unidades();
  $("#ver-pedido").hidden = !n;
  $("#vp-n").textContent = n;
  $("#vp-total").textContent = plata(total());
  $$("[data-n]").forEach((m) => {
    const c = carro.filter((l) => l.producto === m.dataset.n).reduce((s, l) => s + l.cantidad, 0);
    m.textContent = c || "";
  });
}

function agregar(p, opciones, cantidad, nota, desde) {
  try { calcular(p, opciones); } catch (e) { anunciar(e.message); return false; }
  const igual = carro.find((l) => l.producto === p.id && l.nota === nota && JSON.stringify(l.opciones) === JSON.stringify(opciones));
  if (igual) igual.cantidad = Math.min(20, igual.cantidad + cantidad);
  else carro.push({ producto: p.id, opciones, cantidad, nota });
  cambioCarro();
  anunciar(`${p.nombre} agregado. Total ${plata(total())}`);
  volar(desde);
  return true;
}

function volar(desde) {
  const barra = $("#ver-pedido"), n = $("#vp-n");
  if (!desde || menosMovimiento) return;
  const a = desde.getBoundingClientRect();
  const x0 = a.left + a.width / 2 - 11, y0 = a.top + a.height / 2 - 11;
  const x1 = Math.max(8, innerWidth / 2 - barra.offsetWidth / 2) + 18, y1 = innerHeight - 54;
  const bola = Object.assign(document.createElement("div"), { className: "vuela" });
  document.body.append(bola);
  bola.animate([{ transform: `translate(${x0}px,${y0}px)` }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 70}px) scale(1.2)`, offset: 0.4 }, { transform: `translate(${x1}px,${y1}px) scale(.7)` }], { duration: 480, easing: "cubic-bezier(.45,.05,.55,.95)" }).onfinish = () => {
    bola.remove();
    n.animate([{ transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 260, easing: "cubic-bezier(.23,1,.32,1)" });
  };
  Object.assign(bola.style, { left: 0, top: 0 });
}

/* ---------- Cajones ---------- */
const dP = $("#d-producto"), dC = $("#d-pedido");
function abrir(d) {
  if (!d.open) d.showModal();
  if (!history.state?.cajon) history.pushState({ cajon: true }, "");
}
// El botón "atrás" del celular cierra el cajón en vez de salir de la página.
addEventListener("popstate", () => { if (!history.state?.cajon) [dP, dC].forEach((d) => d.open && d.close()); });
for (const d of [dP, dC]) {
  d.addEventListener("close", () => { if (history.state?.cajon && !dP.open && !dC.open) history.back(); });
  d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-cerrar]")) d.close(); });
  arrastrable(d);
}
function arrastrable(d) {
  let y0 = null, t0 = 0, dy = 0;
  d.addEventListener("pointerdown", (e) => {
    if (y0 !== null || !e.target.closest(".asa")) return;
    y0 = e.clientY; t0 = performance.now(); dy = 0;
    e.target.setPointerCapture(e.pointerId);
    d.style.transition = "none";
  });
  d.addEventListener("pointermove", (e) => {
    if (y0 === null) return;
    dy = e.clientY - y0;
    d.style.transform = `translateY(${dy > 0 ? dy : -Math.sqrt(-dy)}px)`;
  });
  const soltar = () => {
    if (y0 === null) return;
    y0 = null;
    d.style.transition = d.style.transform = "";
    if (dy > 120 || (dy > 15 && dy / (performance.now() - t0) > 0.4)) d.close();
  };
  d.addEventListener("pointerup", soltar);
  d.addEventListener("pointercancel", soltar);
}
const contador = (n, chico = "") => `<div class="cuanto ${chico}"><button type="button" data-suma="-1" aria-label="Quitar uno">−</button><output>${n}</output><button type="button" data-suma="1" aria-label="Agregar uno">+</button></div>`;

function abrirProducto(p) {
  let cantidad = 1;
  dP.innerHTML = `<div class="asa"></div><form class="cuerpo">
    ${p.imagen ? `<div class="portada"><img src="/img/${esc(p.imagen)}.webp?v=2" alt=""></div>` : ""}
    <div class="cab"><h2 class="titular" id="dp-titulo">${esc(p.nombre)}</h2><button type="button" class="cerrar" data-cerrar aria-label="Cerrar">×</button></div>
    <p>${esc(p.descripcion)}</p>${grupos(p, {}, "p-")}
    <div class="campo"><label for="nota">¿Algún cambio? <small>opcional</small></label><input id="nota" maxlength="200" placeholder="Ej: sin cebolla" autocomplete="off"></div>
    <p class="aviso-error" role="alert"></p></form>
    <div class="pie-cajon">${contador(1)}<button class="boton" type="button" id="dp-agregar"><span>Agregar</span><span class="precio"></span></button></div>`;
  const form = $("form", dP);
  const pintar = () => {
    $("output", dP).textContent = cantidad;
    $("#dp-agregar .precio").textContent = plata(precioParcial(p, leerGrupos(form, p)) * cantidad);
  };
  const enviar = () => {
    const e = leerGrupos(form, p);
    const falta = p.opciones.find((g) => e[g.id].length < g.min);
    $$(".grupo", form).forEach((g) => g.classList.toggle("falta", g.dataset.g === falta?.id));
    if (falta) {
      $(".aviso-error", form).textContent = `Falta elegir: ${falta.nombre}`;
      const g = $(`[data-g="${falta.id}"]`, form);
      g.scrollIntoView({ block: "center", behavior: menosMovimiento ? "auto" : "smooth" });
      $("input", g).focus({ preventScroll: true });
      return;
    }
    if (agregar(p, e, cantidad, $("#nota").value.trim(), $("#dp-agregar"))) dP.close();
  };
  form.addEventListener("change", () => { $(".aviso-error", form).textContent = ""; $$(".falta", form).forEach((g) => g.classList.remove("falta")); pintar(); });
  form.addEventListener("submit", (ev) => { ev.preventDefault(); enviar(); });
  $(".cuanto", dP).addEventListener("click", (ev) => { const s = +ev.target.dataset.suma; if (s) { cantidad = Math.min(20, Math.max(1, cantidad + s)); pintar(); } });
  $("#dp-agregar").addEventListener("click", enviar);
  pintar();
  abrir(dP);
}

const textoDelivery = () => { const d = tienda.ajustes.delivery; return d === null ? "Por confirmar" : d === 0 ? "Gratis" : plata(d); };
const resumen = () => `<div class="resumen"><div><span>Productos</span><span>${plata(total())}</span></div><div><span>Delivery</span><span>${textoDelivery()}</span></div><div class="t"><span>Total</span><span>${plata(total() + (tienda.ajustes.delivery || 0))}</span></div></div>`;

function abrirCarro() {
  const lineas = carro.map((l, i) => {
    const { p, unitario, opciones } = detalle(l);
    return `<li class="linea-pedido" data-i="${i}"><div><h3>${esc(p.nombre)}</h3>${opciones.map((o) => `<p>${esc(o.grupo)}: ${esc(o.elegidos.join(", "))}</p>`).join("")}${l.nota ? `<p>“${esc(l.nota)}”</p>` : ""}</div><span class="precio">${plata(unitario * l.cantidad)}</span>${contador(l.cantidad, "chico")}</li>`;
  }).join("");
  const sugeridos = ["picar-6-empanadas-de-queso", "picar-aros-de-cebolla", "bebidas-coca-cola"].map(producto).filter((p) => p?.disponible && !carro.some((l) => l.producto === p.id));
  const bloqueo = tienda.sinConexion ? "Sin conexión" : tienda.ajustes.abierto ? "" : "Estamos cerrados";
  dC.innerHTML = `<div class="asa"></div><div class="cuerpo"><div class="cab"><h2 class="titular" id="dc-titulo">Tu pedido</h2><button class="cerrar" data-cerrar aria-label="Cerrar">×</button></div>
    ${carro.length ? `<ul>${lineas}</ul>${sugeridos.length ? `<div class="sugerido"><h3>¿Le sumas algo?</h3><div class="chips">${sugeridos.map((p) => `<button class="chip" data-sugerido="${esc(p.id)}"><span>${esc(p.nombre)} <em>+${plata(p.precio)}</em></span></button>`).join("")}</div></div>` : ""}${resumen()}
    ${tienda.sinConexion ? `<p class="aviso-error">No pudimos conectar con el local. Recarga la página o <a href="${wa("Hola, quiero hacer un pedido")}" target="_blank" rel="noopener">pide por WhatsApp</a>.</p>` : ""}`
    : `<div class="vacio"><p>Todavía no eliges nada.</p><button class="boton oscuro" data-cerrar>Ver la carta</button></div>`}</div>
    ${carro.length ? `<div class="pie-cajon"><button class="boton centro" id="dc-seguir"${bloqueo ? " disabled" : ""}>${bloqueo || "Poner mis datos"}</button></div>` : ""}`;
  $("#dc-seguir")?.addEventListener("click", abrirDatos);
  abrir(dC);
}
dC.addEventListener("click", (e) => {
  const suma = +e.target.dataset.suma, li = e.target.closest("[data-i]"), sug = e.target.closest("[data-sugerido]");
  if (suma && li) {
    const l = carro[li.dataset.i];
    l.cantidad = Math.min(20, l.cantidad + suma);
    if (!l.cantidad) carro.splice(li.dataset.i, 1);
  } else if (sug) agregar(producto(sug.dataset.sugerido), {}, 1, "");
  else return;
  cambioCarro();
  const y = $(".cuerpo", dC).scrollTop;
  abrirCarro();
  $(".cuerpo", dC).scrollTop = y;
});

function abrirDatos() {
  const d = leer("gb-datos", {});
  const campo = (id, texto, extra, pista = "") => `<div class="campo"><label for="${id}">${texto}${pista ? ` <small>${pista}</small>` : ""}</label><input id="${id}" name="${id}" value="${esc(d[id] || "")}" ${extra}><span class="error" id="e-${id}"></span></div>`;
  dC.innerHTML = `<div class="asa"></div><form class="cuerpo" id="f-datos" novalidate><div class="cab"><h2 class="titular" id="dc-titulo">¿Dónde te lo llevamos?</h2><button type="button" class="cerrar" data-cerrar aria-label="Cerrar">×</button></div>
    <div class="dos">${campo("nombre", "Nombre", 'autocomplete="given-name" maxlength="60" required')}${campo("apellido", "Apellido", 'autocomplete="family-name" maxlength="60" required')}</div>
    ${campo("telefono", "Teléfono", 'type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="9 1234 5678" required')}
    ${campo("direccion", "Dirección", 'autocomplete="street-address" maxlength="200" placeholder="Calle y número" required')}
    ${campo("referencia", "Depto o referencia", 'maxlength="200" autocomplete="off"', "opcional")}
    <fieldset class="grupo"><legend>¿Cómo pagas?</legend><div class="chips">${PAGOS.map((x, i) => `<label class="chip"><input type="radio" name="pago" value="${esc(x)}"${(d.pago ? d.pago === x : i === 0) ? " checked" : ""}><span>${esc(x)}</span></label>`).join("")}</div></fieldset>
    ${resumen()}<p class="aviso-error" role="alert"></p></form>
    <div class="pie-cajon"><button type="button" class="boton linea centro" id="dc-volver" style="flex:0 0 auto">Volver</button><button class="boton centro" form="f-datos" id="dc-enviar">Confirmar pedido</button></div>`;
  $(".cuerpo", dC).scrollTop = 0;
  $("#dc-volver").addEventListener("click", abrirCarro);
  const f = $("#f-datos");
  f.addEventListener("input", (e) => { const s = $(`#e-${e.target.id}`); if (s) { s.textContent = ""; e.target.removeAttribute("aria-invalid"); } });
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const v = Object.fromEntries([...new FormData(f)].map(([k, x]) => [k, x.trim()]));
    const errores = {
      nombre: !v.nombre && "Escribe tu nombre", apellido: !v.apellido && "Escribe tu apellido",
      telefono: !celular(v.telefono) && "Son 9 dígitos y parte con 9", direccion: v.direccion.length < 4 && "Escribe tu calle y número",
    };
    let primero;
    for (const [k, m] of Object.entries(errores)) {
      const input = f.elements[k];
      $(`#e-${k}`).textContent = m || "";
      input.toggleAttribute("aria-invalid", false);
      if (m) { input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", `e-${k}`); primero ??= input; }
    }
    if (primero) return primero.focus();
    guardar("gb-datos", v);
    const b = $("#dc-enviar");
    b.disabled = true; b.textContent = "Enviando…";
    try {
      const r = await db.crearPedido({ ...v, clave, items: carro });
      guardar("gb-ultimo", { id: r.id, cuando: Date.now() });
      guardar("gb-carro", []);
      location.replace(`/pedido?id=${r.id}`);
    } catch (e) {
      $(".aviso-error", f).textContent = e.message;
      $(".aviso-error", f).scrollIntoView({ block: "center" });
      b.disabled = false; b.textContent = "Confirmar pedido";
    }
  });
}

$("#ver-pedido").addEventListener("click", abrirCarro);
$("#lista").addEventListener("click", (e) => {
  const b = e.target.closest("[data-abre]");
  if (!b) return;
  const p = producto(b.dataset.abre);
  // El "+" agrega altiro si no hay nada obligatorio que elegir; el resto de la tarjeta abre el detalle.
  if (p.categoria === "bebidas" || (e.target.closest(".mas") && !p.opciones.some((g) => g.min))) agregar(p, {}, 1, "", $(".mas", b));
  else abrirProducto(p);
});

/* ---------- Movimiento ---------- */
function animarEntradas() {
  if (menosMovimiento) return;
  document.documentElement.classList.add("anima");
  const io = new IntersectionObserver((es) => {
    es.filter((e) => e.isIntersecting).forEach((e, i) => {
      e.target.style.setProperty("--d", `${i * 60}ms`);
      e.target.classList.add("visto");
      io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8%" });
  $$("[data-sube]").forEach((el) => io.observe(el));
}
// La cortina de la historia sube con el scroll, y la burger del inicio se hunde un poco.
function atarScroll() {
  const cortina = $("#cortina"), marco = cortina.parentElement, burger = $("#hero-burger");
  if (menosMovimiento) { cortina.style.transform = "translateY(-92%)"; return; }
  let pedido = false;
  const mover = () => {
    pedido = false;
    const r = marco.getBoundingClientRect();
    const avance = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (innerHeight * 0.55)));
    cortina.style.transform = `translateY(${-92 * avance}%)`;
    if (scrollY < innerHeight) burger.style.transform = innerWidth < 960 ? "" : `translateY(${scrollY * 0.1}px)`;
  };
  addEventListener("scroll", () => { if (!pedido) { pedido = true; requestAnimationFrame(mover); } }, { passive: true });
  mover();
}

/* ---------- Partida ---------- */
$("#lista").innerHTML = '<p class="cargando">Cargando la carta…</p>';
atarScroll();
try { Object.assign(tienda, await db.tienda()); } catch { tienda.sinConexion = true; }
pintarCarta();
iniciarJuego();
animarEntradas();

const estado = $("#estado");
estado.hidden = tienda.sinConexion;
estado.textContent = tienda.ajustes.abierto ? "Abierto" : "Cerrado";
estado.classList.toggle("cerrado", !tienda.ajustes.abierto);
if (tienda.ajustes.delivery !== null) $("#faq-delivery").textContent = tienda.ajustes.delivery ? `El delivery cuesta ${plata(tienda.ajustes.delivery)}. Lo ves sumado antes de confirmar.` : "El delivery es gratis.";

carro = leer("gb-carro", []).filter((l) => { try { return seVende(producto(l.producto)) && detalle(l) && l.cantidad > 0; } catch { return false; } });
cambioCarro();

const ultimo = leer("gb-ultimo", null);
if (ultimo && Date.now() - ultimo.cuando < 3 * 3600e3) {
  document.querySelector(".puerta").insertAdjacentHTML("afterend", `<a class="seguir" href="/pedido?id=${encodeURIComponent(ultimo.id)}">Ver en qué va mi último pedido</a>`);
}
if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
