// Carta inicial de Garage Burger. Se carga a la base con `node scripts/generar-sql.mjs`.
// Después de eso, precios y disponibilidad se cambian desde el panel, no aquí.

const slug = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const items = (lista) => lista.map((x) => (Array.isArray(x) ? { id: slug(x[0]), nombre: x[0], precio: x[1] } : { id: slug(x), nombre: x, precio: 0 }));
// Un grupo de opciones: el cliente elige entre `min` y `max` alternativas.
const elige = (id, nombre, min, max, lista) => ({ id, nombre, min, max, items: items(lista) });

export const CATEGORIAS = [
  { id: "dia", nombre: "Burger del día" },
  { id: "promos", nombre: "Promos" },
  { id: "burgers", nombre: "Burgers" },
  { id: "arma", nombre: "Arma tu burger" },
  { id: "conos", nombre: "Papas cono" },
  { id: "bowls", nombre: "Bowls" },
  { id: "completos", nombre: "Completos" },
  { id: "picar", nombre: "Para picar" },
  { id: "bebidas", nombre: "Bebidas" },
];

const BEBIDAS = ["Coca-Cola", "Coca-Cola Zero", "Fanta", "Sprite"];
const BURGERS_COMBO = ["Oklahoma", "Clásica", "Big G", "Cheese"];
const bebida = (nombre) => elige("bebida", nombre, 1, 1, BEBIDAS);
const burgersCombo = (n) => Array.from({ length: n }, (_, i) => elige(`burger-${i + 1}`, `Burger ${i + 1}`, 1, 1, BURGERS_COMBO));

const TAMANOS = ["S", "M", "L"];
const porTamano = (tabla, t) => tabla.map(([nombre, ...p]) => [nombre, p[t]]);
const PROTES = [
  ["Pollo a la plancha", 1800, 2200, 2600], ["Pollo crispy", 2200, 2700, 3200], ["Carne mechada", 2000, 2500, 3000],
  ["Carne burger", 2000, 2500, 3000], ["Tocino", 1000, 1200, 1700], ["Salchicha", 1000, 1500, 1800], ["Camarones", 1700, 2000, 2500],
];
const TOPPINGS = [
  ["Tomate", 700, 1000, 1200], ["Cebolla caramelizada", 1000, 1200, 1500], ["Choclo", 700, 1000, 1200], ["Champiñón", 1200, 1700, 2000],
  ["Jalapeños", 700, 1000, 1200], ["Queso mantecoso", 1000, 1300, 1500], ["Queso cheddar", 1000, 1300, 1500], ["Palta", 1300, 1800, 2000],
];
const SALSAS_CONO = [["Thousand", 500], ["BBQ", 500], ["Cilantro", 500], ["Ajo", 500], ["Jalapeño", 500], ["Champiñón", 500], ["Cheddar", 1000], ["Mayo kraft", 500]];

const p = (categoria, nombre, precio, descripcion, extra = {}) => ({
  id: extra.id || `${categoria}-${slug(nombre)}`, categoria, nombre, precio, descripcion,
  imagen: extra.imagen || null, opciones: extra.opciones || [], dia: extra.dia || null, disponible: true,
});

// Viene sin papas; el agrandado es opcional y se elige con el sabor de la bebida.
const AGRANDADO = elige("agrandado", "Súmale papas + bebida chica", 0, 1, BEBIDAS.map((b) => [`Papas + ${b}`, 2500]));
// [nombre en la carta, foto] de lunes a viernes. La descripción sale de la burger normal.
const DEL_DIA = [["Clásica", "clasica"], ["Cheese", "burger-dia"], ["Italiana", "italiana"], ["Big G", "big-g"], ["Oklahoma", "oklahoma"]];

const CARTA = [
  p("promos", "Combo Dúo", 16490, "2 burgers + papas fritas (300 g) + bebida 1.5 L", { imagen: "combo-duo", opciones: [...burgersCombo(2), bebida("Bebida 1.5 L")] }),
  p("promos", "Combo Triple", 22990, "3 burgers + papas fritas (450 g) + bebida 1.5 L", { imagen: "combo-triple", opciones: [...burgersCombo(3), bebida("Bebida 1.5 L")] }),
  p("promos", "Combo Cuádruple", 28490, "4 burgers + papas fritas (600 g) + bebida 2.5 L", { imagen: "combo-cuadruple", opciones: [...burgersCombo(4), bebida("Bebida 2.5 L")] }),
  p("promos", "Combo Completo Mix", 6990, "1 completo + papas fritas (120 g) + 3 empanadas de queso + lata de bebida", {
    imagen: "combo-completo",
    opciones: [elige("completo", "Tu completo", 1, 1, ["Italiano", "Especial palta", "Especial tomate", "Chucrut"]), bebida("Bebida en lata")],
  }),
  p("promos", "Combo Fries", 4990, "5 empanadas de queso + papas fritas", { imagen: "combo-fries" }),
  p("promos", "Combo Chicken Tenders", 7990, "10 tenders de pollo crispy + 2 salsas", {
    imagen: "tenders", opciones: [elige("salsas", "Tus 2 salsas", 1, 2, ["Thousand", "BBQ", "Cilantro", "Ajo", "Jalapeño", "Champiñón", "Mayo kraft"])],
  }),


  p("burgers", "Oklahoma", 8490, "Burger, queso cheddar, pepinillos, cebolla semiquemada y thousand.", { imagen: "oklahoma" }),
  p("burgers", "Da Vinci", 8890, "Burger, tocino, doble queso cheddar, cebolla crispy, salsa queso cheddar, mayo kraft y bbq.", { imagen: "da-vinci" }),
  p("burgers", "Clásica", 8490, "Burger, lechuga, tomate, cebolla morada, pepinillos y salsa thousand.", { imagen: "clasica" }),
  p("burgers", "Chicken Classic", 8890, "Pollo crispy, lechuga, tomate, queso cheddar, tocino y mayonesa kraft.", { imagen: "chicken-classic" }),
  p("burgers", "Big G", 9990, "Doble burger, doble queso cheddar, cebolla blanca, pepinillos, lechuga y salsa thousand.", { imagen: "big-g" }),
  p("burgers", "BBQ", 8890, "Burger, queso cheddar, tocino, aro de cebolla, pepinillos, mayo kraft y salsa bbq.", { imagen: "bbq" }),
  p("burgers", "Cheddars", 9990, "Burger, tocino, doble queso cheddar, aro de cebolla apanado, pepinillos y salsa thousand. Con dip de queso cheddar."),
  p("burgers", "Garage", 8890, "Burger, queso cheddar, pepinillos, cebolla caramelizada, tocino, salsa thousand y bbq."),
  p("burgers", "Fungui", 8890, "Burger, queso mantecoso, choclo, champiñón y salsa champiñón."),
  p("burgers", "No Tan Pobre", 9490, "Burger, lechuga, tomate, cebolla caramelizada, queso, tocino y huevo."),
  p("burgers", "Bacon", 8890, "Burger, tocino, doble queso, cebolla morada, pepinillos y salsa thousand."),
  p("burgers", "Cheese", 8490, "Burger, doble queso cheddar, cebolla blanca, pepinillos, ketchup y mostaza."),
  p("burgers", "Suprema", 8890, "Burger, lechuga, tomate, cebolla morada, pepinillos, queso, tocino y salsa thousand."),
  p("burgers", "Mar y Tierra", 8890, "Burger, camarones ecuatorianos, palta, tomate y salsa cilantro."),
  p("burgers", "Bacon Jam", 9990, "Burger, mermelada de tocino, queso azul o cheddar, champiñón y mayo kraft.", { opciones: [elige("queso", "Tu queso", 1, 1, ["Queso azul", "Queso cheddar"])] }),
  p("burgers", "Big Chicken", 8490, "Pollo crispy, queso cheddar, lechuga, cebolla blanca, pepinillos y salsa thousand."),
  p("burgers", "Rioja", 8890, "Burger, lechuga, queso mantecoso, cebolla caramelizada, champiñones y salsa de champiñón."),
  p("burgers", "París", 8890, "Burger, doble queso cheddar, champiñones, tocino, salsa de ajo y salsa bbq."),
  p("burgers", "Italiana", 8890, "Burger, palta, tomate, queso mantecoso y salsa de cilantro.", { imagen: "italiana" }),
  p("burgers", "La Rucahue", 8890, "Burger, doble queso cheddar, mermelada de tocino y mantequilla de maní."),

  p("arma", "Arma tu burger", 6490, "Parte con la base y súmale lo que quieras. Incluye papas fritas.", {
    id: "arma-tu-burger",
    opciones: [
      elige("base", "La base", 1, 1, ["Carne", "Pollo crispy", "Veggie"]),
      elige("extra", "Proteína extra", 0, 3, [["Carne extra", 3000], ["Pollo crispy extra", 3000], ["Veggie extra", 3000]]),
      elige("ingredientes", "Ingredientes", 0, 13, [
        ["Tomate", 700], ["Lechuga", 700], ["Pepinillo", 600], ["Champiñón", 1000], ["Queso mantecoso", 800], ["Queso cheddar", 800],
        ["Cebolla caramelizada", 800], ["Cebolla blanca", 600], ["Choclo", 700], ["Jalapeños", 800], ["Palta", 1300], ["Tocino", 1500], ["Huevo frito", 900],
      ]),
      elige("salsas", "Salsas", 0, 8, [
        ["Thousand island", 800], ["Sour cream", 800], ["BBQ", 800], ["Cilantro", 800], ["Ali oli", 800], ["Cheddar", 1000], ["Champiñón", 800], ["Mayonesa kraft", 800],
      ]),
    ],
  }),

  ...TAMANOS.map((t, i) => p("conos", `Papas cono ${t}`, [2000, 2500, 3000][i], "Elige tu prote, tus toppings y tu salsa.", {
    opciones: [
      elige("prote", "Escoge tu prote", 0, 7, porTamano(PROTES, i)),
      elige("toppings", "Escoge toppings", 0, 8, porTamano(TOPPINGS, i)),
      elige("salsa", "Escoge tu salsa", 0, 8, SALSAS_CONO),
    ],
  })),

  p("bowls", "Bowl Fungui", 13990, "Papas fritas, pollo a la plancha, champiñones, choclo, queso cheddar y salsa champiñón.", { imagen: "bowl-fungui" }),
  p("bowls", "Bowl Suprema", 13990, "Papas fritas, carne mechada o pollo, tomate o choclo y salsa de queso cheddar.", {
    opciones: [elige("prote", "Tu proteína", 1, 1, ["Carne mechada", "Pollo"]), elige("verdura", "Tomate o choclo", 1, 1, ["Tomate", "Choclo"])],
  }),
  p("bowls", "Bowl Cheddar Bacon", 9990, "Papas fritas, salsa de queso cheddar y tocino ahumado."),
  p("bowls", "Salchipapa", 6500, "Papas fritas y vienesas."),

  p("completos", "Italiano", 3000, "Vienesa, palta, tomate y mayonesa.", { imagen: "italiano" }),
  p("completos", "Especial Palta", 2800, "Vienesa, palta y mayonesa."),
  p("completos", "Especial Tomate", 2500, "Vienesa, tomate y mayonesa."),
  p("completos", "Chucrut", 2500, "Vienesa, chucrut y mayonesa."),
  p("completos", "Chucrut Tomate", 2700, "Vienesa, chucrut, tomate y mayonesa."),
  p("completos", "Alemán", 3200, "Vienesa, chucrut, tomate, pepinillos y mayonesa."),
  p("completos", "Dinámico", 3400, "Vienesa, tomate, chucrut, palta y mayonesa."),
  p("completos", "Cheese", 4000, "Vienesa, mix cheddar y tocino."),
  p("completos", "Garage", 4000, "Vienesa, queso cheddar, tocino, cebolla caramelizada, salsa thousand y bbq."),
  p("completos", "Especial Vienesa", 1600, "Vienesa y mayonesa."),
  p("completos", "Ass Mechada Italiano", 4000, "Carne mechada, tomate, palta y mayonesa."),
  p("completos", "Ass Pollo Italiano", 4000, "Pollo, tomate, palta y mayonesa."),

  p("picar", "Aros de cebolla", 2990, "8 aros de cebolla.", { imagen: "aros" }),
  p("picar", "3 empanadas de queso", 1290, "Para probar.", { imagen: "empanadas" }),
  p("picar", "6 empanadas de queso", 2490, "Para compartir.", { imagen: "empanadas" }),
  p("picar", "12 empanadas de queso", 4790, "Para no compartir.", { imagen: "empanadas" }),

  ...BEBIDAS.map((b) => p("bebidas", b, 1500, "")),
];

export const PRODUCTOS = [
  ...DEL_DIA.map(([nombre, imagen], i) => p("dia", `Burger del día: ${nombre}`, 4700, CARTA.find((x) => x.categoria === "burgers" && x.nombre === nombre).descripcion, { id: `dia-${i + 1}`, dia: i + 1, imagen, opciones: [AGRANDADO] })),
  ...CARTA,
].map((x, i) => ({ ...x, orden: i + 1 }));

export const AJUSTES = { abierto: true, delivery: null, minutos: null };
