// Capas ilustradas de "Arma tu burger". Cada una: [alto que ocupa, svg de 320 de ancho].
const T = 'stroke="#0d0c0a" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"';
const svg = (h, c) => `<svg viewBox="0 0 320 ${h}" height="${h}" aria-hidden="true">${c}</svg>`;
const varios = (xs, f) => xs.map(f).join("");
const losa = (h, y, x, w, r, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}" ${T}/>`;
const salsa = (c) => [13, svg(30, `<path d="M26 6h268c10 0 10 13 0 13h-20c-8 0-6 8-13 8s-6-8-14-8h-54c-8 0-5 9-13 9s-6-9-14-9H92c-7 0-5 7-12 7s-6-7-13-7H26c-10 0-10-13 0-13z" fill="${c}" ${T}/>`)];
const queso = (c) => [12, svg(34, `<path d="M20 5h280l-34 11-22 14-26-14h-70l-26 13-28-13H62z" fill="${c}" ${T}/>`)];
const carne = (c, puntos) => [34, svg(40, losa(32, 4, 18, 284, 16, c) + varios([52, 96, 141, 188, 230, 268], (x, i) => `<circle cx="${x}" cy="${i % 2 ? 14 : 25}" r="3.4" fill="${puntos}"/>`))];
const crispy = [38, svg(44, `<path d="M28 38c-16-4-16-24 0-26 6-11 24-8 32-3 10-8 26-7 35 0 11-8 28-7 38 0 10-7 27-7 37 0 10-7 26-7 36 0 9-7 25-7 34 1 9-5 24-5 34 3 22 2 22 22 6 25-60 5-190 5-252 0z" fill="#e8912d" ${T}/>` + varios([60, 110, 158, 210, 256], (x, i) => `<path d="M${x} ${i % 2 ? 28 : 20}l9 4" stroke-width="4" ${T}/>`))];
const veggie = carne("#6f8f3a", "#d9e6a6");
const res = carne("#6b3419", "#3a1a0b");

export const PAN_ABAJO = [38, svg(46, `<path d="M24 4h272c8 0 10 5 9 12-3 18-16 26-36 26H51C31 42 18 34 15 16c-1-7 1-12 9-12z" fill="#f2ad45" ${T}/>`)];
export const PAN_ARRIBA = [96, svg(100, `<path d="M16 88C14 36 78 6 160 6s146 30 144 82c0 6-4 8-10 8H26c-6 0-10-2-10-8z" fill="#f2ad45" ${T}/>` + varios([[92, 42], [130, 26], [172, 34], [212, 28], [238, 52], [150, 56], [108, 66], [194, 62]], ([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" transform="rotate(${i % 2 ? 25 : -25} ${x} ${y})" fill="#fff6dc"/>`))];

// Orden de abajo hacia arriba.
export const CAPAS = {
  "ingredientes/lechuga": [16, svg(30, `<path d="M14 10c10-8 24-6 32-2 12-6 24-6 36 0 12-6 26-6 38 0 12-6 26-6 38 0 12-6 26-6 38 0 12-6 26-6 38 0 12-6 26-4 34 0 10-5 26-4 34 3 6 8-6 9-12 7-6 10-18 10-24 3-8 9-22 8-30 0-8 9-24 9-32 0-8 9-24 9-32 0-8 9-24 9-32 0-8 9-24 9-32 0-8 9-24 8-30 0-8 8-20 7-24-2-8 4-18 0-10-9z" fill="#7cc142" ${T}/>`)],
  "ingredientes/tomate": [16, svg(22, losa(14, 4, 34, 118, 7, "#e2371f") + losa(14, 4, 168, 118, 7, "#e2371f"))],
  "ingredientes/pepinillo": [13, svg(20, varios([40, 118, 196], (x) => losa(11, 4, x, 74, 5, "#5f9a2d")))],
  "ingredientes/cebolla-blanca": [12, svg(18, varios([30, 112, 194], (x) => losa(9, 4, x, 78, 5, "#fff")))],
  "base/carne": res, "base/pollo-crispy": crispy, "base/veggie": veggie,
  "ingredientes/queso-cheddar": queso("#ffb000"),
  "extra/carne-extra": res, "extra/pollo-crispy-extra": crispy, "extra/veggie-extra": veggie,
  "ingredientes/queso-mantecoso": queso("#fff0b3"),
  "ingredientes/tocino": [15, svg(26, `<path d="M16 9c22-11 34 9 56 0s34 9 56 0 34 9 56 0 34 9 56 0 34 8 60-1v11c-26 9-38-8-60 1s-34-9-56 0-34-9-56 0-34-9-56 0-34 9-56 0z" fill="#b8341f" ${T}/><path d="M24 14c20-8 30 8 50 1s34 8 54 0 34 8 56 0 34 8 56 0 30 6 48 0" fill="none" stroke="#ffc7a8" stroke-width="3"/>`)],
  "ingredientes/cebolla-caramelizada": [14, svg(24, `<path d="M24 12c14-14 26 12 42 2s24 12 42 1 26 11 42 1 26 11 42 1 26 11 42 1 28 9 50-4" fill="none" stroke-width="15" ${T}/><path d="M24 12c14-14 26 12 42 2s24 12 42 1 26 11 42 1 26 11 42 1 26 11 42 1 28 9 50-4" fill="none" stroke="#c9803a" stroke-width="5" stroke-linecap="round"/>`)],
  "ingredientes/champinon": [20, svg(28, varios([34, 100, 166, 232], (x) => `<path d="M${x} 14c0-14 54-14 54 0 0 5-8 5-16 5v5H${x + 16}v-5c-8 0-16 0-16-5z" fill="#eadfca" ${T}/>`))],
  "ingredientes/choclo": [12, svg(20, varios([36, 64, 92, 120, 148, 176, 204, 232, 260], (x) => losa(11, 4, x, 18, 5, "#ffd83b")))],
  "ingredientes/jalapenos": [13, svg(20, varios([44, 102, 160, 218], (x) => losa(11, 4, x, 48, 5, "#3f8f3a") + `<path d="M${x + 16} 10h16" stroke="#d8efb0" stroke-width="4" stroke-linecap="round"/>`))],
  "ingredientes/palta": [15, svg(22, losa(13, 4, 26, 84, 7, "#b9d95b") + losa(13, 4, 118, 84, 7, "#b9d95b") + losa(13, 4, 210, 84, 7, "#b9d95b"))],
  "ingredientes/huevo-frito": [20, svg(32, `<path d="M20 22c4-10 40-6 62-10 30-6 120-6 160 0 24 4 58-2 60 9 2 9-28 7-52 7-50 0-130 1-180 0-22 0-52 3-50-6z" fill="#fff" ${T}/><path d="M124 14c0-14 72-14 72 0z" fill="#ffb000" ${T}/>`)],
  "salsas/thousand-island": salsa("#f7a48b"), "salsas/sour-cream": salsa("#ffffff"), "salsas/bbq": salsa("#7a1f12"), "salsas/cilantro": salsa("#a9cf6a"),
  "salsas/ali-oli": salsa("#fff3cf"), "salsas/cheddar": salsa("#ff9d00"), "salsas/champinon": salsa("#cdb898"), "salsas/mayonesa-kraft": salsa("#fff8e2"),
};
export const CONO = `<svg viewBox="0 0 100 130" aria-hidden="true"><g fill="#ffcb05" stroke-width="4" ${T}><path d="M22 52V22h13v30M35 52V10h14v42M50 52V18h13v34M64 52V8h13v44"/></g><path d="M10 46c26 12 54 12 80 0L56 124c-2 4-10 4-12 0z" fill="#fff" stroke-width="4" ${T}/></svg>`;
