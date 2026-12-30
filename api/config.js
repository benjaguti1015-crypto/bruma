// Entrega a la página la URL y la key PÚBLICA de Supabase desde las variables de Vercel.
// Nombres propios (GARAGE_) para no tomar por error las variables antiguas del proyecto.
module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const url = (process.env.GARAGE_SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const key = (process.env.GARAGE_SUPABASE_PUBLISHABLE_KEY || "").trim();
  if (!url && !key) return res.status(200).json({ prueba: true });
  // Nunca entregar una key secreta ni una configuración a medias.
  if (!/^https:\/\/[^/]+$/.test(url) || !key.startsWith("sb_publishable_")) {
    console.error("Revisa GARAGE_SUPABASE_URL y GARAGE_SUPABASE_PUBLISHABLE_KEY en Vercel");
    return res.status(500).json({ error: "configuracion" });
  }
  res.status(200).json({ url, key });
};
