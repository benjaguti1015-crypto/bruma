// Pega aquí los datos de tu proyecto Supabase (Project Settings → API).
// Usa la "Publishable key" (sb_publishable_...). Es pública, se puede dejar en el código.
// Si los dejas vacíos, la app funciona en modo prueba (guarda solo en este dispositivo).
window.BRUMA_CONFIG = {
  SUPABASE_URL: "https://uqwngdbmfkmnumihqfar.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_x3JbHF9BuRtiscfR9roACA_pCGXJr5x",
};

// Menú: cambia precios o agrega sabores aquí.
window.BRUMA_MENU = {
  cafes: [
    { nombre: "Ice Latte", precio: 2300, color: "var(--azul)" },
    { nombre: "Ice Caramel Machiatto", precio: 2500, color: "var(--rosa)" },
    { nombre: "Ice Caramel Avellana", precio: 2800, color: "var(--cafe-claro)" },
    { nombre: "Promo Bruma (Caramel)", precio: 2000, color: "var(--marron)" },
  ],
  leches: ["Entera", "Sin lactosa", "Avena"],
  pagos: ["Efectivo", "Transferencia"],
};
