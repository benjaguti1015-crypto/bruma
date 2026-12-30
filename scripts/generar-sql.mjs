// Genera supabase/2-carta.sql desde js/carta.js.  Uso: node scripts/generar-sql.mjs
import { writeFileSync } from "node:fs";
import { PRODUCTOS } from "../js/carta.js";
const q = (v) => (v === null ? "null" : typeof v === "string" ? `'${v.replace(/'/g, "''")}'` : v);
const filas = PRODUCTOS.map((p) => `(${[p.id, p.categoria, p.nombre, p.descripcion, p.precio, p.imagen].map(q).join(", ")}, ${q(JSON.stringify(p.opciones))}, ${p.orden})`);
writeFileSync(new URL("../supabase/2-carta.sql", import.meta.url), `-- PASO 2. Carga la carta. Generado por scripts/generar-sql.mjs.
-- Si se ejecuta de nuevo no pisa los productos que ya existen.
insert into public.productos (id, categoria, nombre, descripcion, precio, imagen, opciones, orden) values
${filas.join(",\n")}
on conflict (id) do nothing;
`);
console.log(`${PRODUCTOS.length} productos`);
