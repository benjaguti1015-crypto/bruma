// Función de Vercel: entrega a la app la URL y la key pública de Supabase
// desde las variables de entorno del proyecto (Settings → Environment Variables).
const pick = (...names) => names.map((n) => process.env[n]).find(Boolean) || "";

module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    SUPABASE_URL: pick("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL", "VITE_SUPABASE_URL"),
    SUPABASE_ANON_KEY: pick(
      "SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "VITE_SUPABASE_PUBLISHABLE_KEY",
      "SUPABASE_ANON_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "VITE_SUPABASE_ANON_KEY", "SUPABASE_KEY"
    ),
  });
};
