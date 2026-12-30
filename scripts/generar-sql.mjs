// Genera supabase/2-carta.sql desde js/carta.js.  Uso: node scripts/generar-sql.mjs
import { writeFileSync } from "node:fs";
import { PRODUCTOS } from "../js/carta.js";
const q = (v) => (v === null ? "null" : typeof v === "string" ? `'${v.replace(/'/g, "''")}'` : v);
const filas = PRODUCTOS.map((p) => `(${[p.id, p.categoria, p.nombre, p.descripcion, p.precio, p.imagen].map(q).join(", ")}, ${q(JSON.stringify(p.opciones))}, ${p.orden}, ${p.dia})`);
writeFileSync(new URL("../supabase/2-carta.sql", import.meta.url), `-- PASO 2. Carga la carta. Generado por scripts/generar-sql.mjs.
-- Si se ejecuta de nuevo actualiza fotos y opciones, pero respeta los precios y lo agotado del panel.
-- Combo que salió de la carta.
delete from public.productos where id = 'promos-combo-baby-burger';
insert into public.productos (id, categoria, nombre, descripcion, precio, imagen, opciones, orden, dia) values
${filas.join(",\n")}
on conflict (id) do update set categoria = excluded.categoria, nombre = excluded.nombre, descripcion = excluded.descripcion,
  imagen = excluded.imagen, opciones = excluded.opciones, orden = excluded.orden, dia = excluded.dia;
`);
console.log(`${PRODUCTOS.length} productos`);
