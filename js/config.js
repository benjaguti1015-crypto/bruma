// La conexión a la base se configura en Vercel → Settings → Environment Variables:
//   GARAGE_SUPABASE_URL y GARAGE_SUPABASE_PUBLISHABLE_KEY
// Sin esas variables la página corre en MODO PRUEBA.
async function leerConexion(intentos = 2) {
  try {
    const r = await fetch("/api/config");
    if (!r.ok) throw new Error(`config ${r.status}`);
    return await r.json();
  } catch {
    // Si falla NO se pasa a modo prueba: un cliente creería que su pedido llegó.
    return intentos > 1 ? leerConexion(intentos - 1) : {};
  }
}
const conexion = await leerConexion();
export const MODO_PRUEBA = conexion.prueba === true;
export const SUPABASE_URL = conexion.url || "";
export const SUPABASE_KEY = conexion.key || "";

export const WHATSAPP = "56945723325";
export const PAGOS = ["Efectivo", "Transferencia"];
