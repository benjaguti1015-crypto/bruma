export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const plata = (n) => "$" + Number(n).toString().replace(/\B(?=(\d{3})+$)/g, ".");
export const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;

export const ESTADOS = {
  nuevo: "Recibido",
  preparando: "En la plancha",
  en_camino: "En camino",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

// Celular chileno → 9 dígitos que parten con 9, o null.
export function celular(texto) {
  const d = String(texto).replace(/\D/g, "").replace(/^56(?=9\d{8}$)/, "");
  return /^9\d{8}$/.test(d) ? d : null;
}

// Mismas reglas que crear_pedido() en la base. La base siempre recalcula: esto es para mostrar.
export function calcular(producto, elegidas = {}) {
  let unitario = producto.precio;
  const opciones = [];
  for (const g of producto.opciones) {
    const ids = [...new Set(elegidas[g.id] || [])];
    const sel = g.items.filter((i) => ids.includes(i.id));
    if (sel.length !== ids.length) throw new Error(`Opción no válida en ${producto.nombre}`);
    if (sel.length < g.min) throw new Error(`Falta elegir: ${g.nombre}`);
    if (sel.length > g.max) throw new Error(`Máximo ${g.max} en ${g.nombre}`);
    unitario += sel.reduce((s, i) => s + i.precio, 0);
    if (sel.length) opciones.push({ grupo: g.nombre, elegidos: sel.map((i) => i.nombre) });
  }
  return { unitario, opciones };
}
