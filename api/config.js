// Entrega a la página la URL y la key PÚBLICA de Supabase desde las variables de Vercel.
// Nombres: SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY. También sirven con prefijo GARAGE_, que manda si están.
module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const e = process.env, propias = e.GARAGE_SUPABASE_URL || e.GARAGE_SUPABASE_PUBLISHABLE_KEY;
  const url = ((propias ? e.GARAGE_SUPABASE_URL : e.SUPABASE_URL) || "").trim().replace(/\/+$/, "");
  const key = ((propias ? e.GARAGE_SUPABASE_PUBLISHABLE_KEY : e.VITE_SUPABASE_PUBLISHABLE_KEY) || "").trim();
  if (!url && !key) return res.status(200).json({ prueba: true });
  // Nunca entregar una key secreta ni una configuración a medias.
  if (!/^https:\/\/[^/]+$/.test(url) || !key.startsWith("sb_publishable_")) {
    console.error("Revisa SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en Vercel");
    return res.status(500).json({ error: "configuracion" });
  }
  res.status(200).json({ url, key });
};
