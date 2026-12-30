# Garage Burger: pedidos online

Página para pedir delivery y panel para que el local vea los pedidos en vivo.

| Página | Para qué |
| --- | --- |
| `/` | Landing + carta + pedido |
| `/pedido?id=…` | Seguimiento del cliente |
| `/admin` | Panel: pedidos, carta, abrir/cerrar, precio del delivery |

Sin base de datos conectada corre en **modo prueba**: los pedidos quedan solo en ese navegador.

## Conectar la base (Supabase)

1. Crea un proyecto **nuevo** en Supabase.
2. En *SQL Editor* ejecuta en orden `supabase/1-esquema.sql` y `supabase/2-carta.sql`.
3. En *Authentication → Users → Add user* crea el correo y clave del local.
4. Pon ese correo en `supabase/3-admin.sql` y ejecútalo.
5. En *Authentication → Sign In / Providers* desactiva los registros nuevos.
6. Copia la Project URL y la Publishable key en `js/config.js` y publica. La secret key nunca va en el código.

## Publicar

Vercel: importar el repo, sin build. No necesita variables de entorno.

## Cambios

- Precios, agotados, delivery y abrir/cerrar: desde el panel.
- Productos u opciones nuevas: tabla `productos` en Supabase. `js/carta.js` es la carta inicial (`node scripts/generar-sql.mjs` regenera el SQL).
