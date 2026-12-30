import { db, MODO_PRUEBA } from "./db.js";
import { WHATSAPP } from "./config.js";
import { $, esc, plata, ESTADOS } from "./util.js";

const id = new URLSearchParams(location.search).get("id") || "";
const caja = $("#pedido");
$("#prueba").hidden = !MODO_PRUEBA;
const ORDEN = ["nuevo", "preparando", "en_camino", "entregado"];
const FRASES = { nuevo: "Ya lo tenemos. Te avisamos aquí cuando parta la plancha.", preparando: "Tu pedido se está preparando.", en_camino: "Va saliendo a tu dirección.", entregado: "¡Que lo disfrutes!" };
let anterior;

function pintar(p) {
  const firma = p.estado + p.minutos;
  if (firma === anterior) return;
  anterior = firma;
  const i = ORDEN.indexOf(p.estado), cancelado = p.estado === "cancelado", fin = p.estado === "entregado";
  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola, tengo una consulta por mi pedido #${p.numero}`)}`;
  document.title = `${ESTADOS[p.estado]} | Pedido #${p.numero}`;
  caja.innerHTML = `<img src="/img/mascota-comiendo.webp" alt="" width="560" height="659"><div class="boleta">
    <h1 class="titular">${cancelado ? "Pedido cancelado" : `¡Listo, ${esc(p.nombre)}!`}</h1>
    <p class="numero">Pedido <b>#${p.numero}</b>${!fin && !cancelado && p.minutos ? `. Demora aproximada: ${p.minutos} min` : ""}</p>
    ${cancelado ? "<p>Si no sabes por qué, escríbenos y lo vemos.</p>" : `<ol class="etapas">${ORDEN.map((e, n) => `<li class="${n < i || fin ? "hecha" : n === i ? "ahora" : ""}"${n === i ? ' aria-current="step"' : ""}><div><b>${ESTADOS[e]}</b>${n === i ? FRASES[e] : ""}</div></li>`).join("")}</ol>`}
    <ul class="items">${p.items.map((x) => `<li><span>${x.cantidad} × ${esc(x.nombre)}${x.opciones.map((o) => `<small>${esc(o.elegidos.join(", "))}</small>`).join("")}${x.nota ? `<small>“${esc(x.nota)}”</small>` : ""}</span><span>${plata(x.subtotal)}</span></li>`).join("")}</ul>
    <div class="suma"><div><span>Delivery</span><span>${p.delivery === null ? "Por confirmar" : p.delivery ? plata(p.delivery) : "Gratis"}</span></div><div class="t"><span>Total</span><span>${plata(p.total)}</span></div><div><span>Pago</span><span>${esc(p.pago)}</span></div></div>
    </div><div class="acciones"><a class="boton oscuro" href="${wa}" target="_blank" rel="noopener">Escribir al local por WhatsApp</a><a class="boton linea" href="/">Volver a la carta</a></div>`;
}

async function revisar() {
  let p;
  try { p = await db.verPedido(id); } catch {
    if (!anterior) caja.innerHTML = '<div class="boleta"><h1 class="titular">Sin conexión</h1><p>Seguimos intentando. Si no carga, recarga la página.</p></div>';
    return setTimeout(revisar, 10000);
  }
  if (!p) { caja.innerHTML = '<div class="boleta"><h1 class="titular">No encontramos ese pedido</h1><p>Revisa que el link esté completo.</p></div><div class="acciones"><a class="boton oscuro" href="/">Ir a la carta</a></div>'; return; }
  pintar(p);
  if (!["entregado", "cancelado"].includes(p.estado)) setTimeout(revisar, document.hidden ? 30000 : 12000);
}
if (/^[0-9a-f-]{36}$/.test(id)) revisar();
else caja.innerHTML = '<div class="boleta"><h1 class="titular">No encontramos ese pedido</h1></div><div class="acciones"><a class="boton oscuro" href="/">Ir a la carta</a></div>';
