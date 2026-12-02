# Bruma Ventas ☕

App simple para registrar las ventas de Bruma Coffee Club desde el celu, tablet o PC. Sin login.

## Puesta en marcha (5 min)

1. **Supabase**: crea un proyecto → *SQL Editor* → pega y ejecuta `supabase.sql`.
2. En *Project Settings → API* copia la **Project URL** y la **anon public key** y pégalas en `config.js`.
3. **Vercel**: *Add New → Project* → importa este repo → *Deploy* (no necesita build).

Sin datos de Supabase la app funciona en **modo prueba** (guarda solo en ese dispositivo).

## Cambiar precios o sabores
Edita `BRUMA_MENU` en `config.js`.

> Ojo: al no tener login, cualquiera con el link puede registrar o borrar ventas. Compártelo solo con el equipo.
