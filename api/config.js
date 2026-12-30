// Entrega a la página la URL y la key PÚBLICA de Supabase desde las variables de Vercel.
// Nombres: SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY. También sirven con prefijo GARAGE_, que manda si están.
module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const e = process.env, propias = e.GARAGE_SUPABASE_URL || e.GARAGE_SUPABASE_PUBLISHABLE_KEY;
  const url = ((propias ? e.GARAGE_SUPABASE_URL : e.SUPABASE_URL) || "").trim().replace(/\/+$/, "");
  const key = ((propias ? e.GARAGE_SUPABASE_PUBLISHABLE_KEY : e.VITE_SUPABASE_PUBLISHABLE_KEY) || "").trim();
  if (!url && !key) return res.status(200).json({ prueba: true });
  // Nunca entregar una key secreta ni una configuración a medias. Se dice qué variable revisar, nunca su valor.
  const revisar = [];
  if (!/^https:\/\/[^/]+$/.test(url)) revisar.push("SUPABASE_URL: " + (url ? "debe ser https://….supabase.co" : "falta"));
  if (!key.startsWith("sb_publishable_")) revisar.push("VITE_SUPABASE_PUBLISHABLE_KEY: " + (key ? "debe partir con sb_publishable_" : "falta"));
  if (revisar.length) {
    console.error("Variables de Vercel por revisar", revisar);
    // TEMPORAL hasta el lanzamiento: sigue en modo prueba (con su aviso a la vista). Después debe responder 500.
    return res.status(200).json({ prueba: true, revisar });
  }
  res.status(200).json({ url, key });
};
