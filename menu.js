/* Menú de Toro Gallo. Para cambiar un precio o un plato, edita solo este archivo.
   Precios en dólares, tomados de las historias «Menú» de @torogallo_oficial (diciembre 2026). */

const NEGOCIO = {
  whatsapp: "584125887722",
  whatsappVisible: "0412-588-77-22",
  instagram: "torogallo_oficial",
  zonaHoraria: "America/Caracas",
  // [abre, cierra] en hora de 24 h; 0 = domingo
  horario: { 0: [7, 23], 1: [7, 23], 2: [7, 23], 3: [7, 23], 4: [7, 23], 5: [7, 24], 6: [7, 24] }
};

const RELLENOS = ["Pollo", "Jamón con queso", "Caraotas", "Molida"];
const SABORES_EXTRA = [...RELLENOS, "Queso amarillo", "Mechada"];
// Recargo según cuántos sabores se suman al principal: 1 sabor = $1, 2 sabores (tres en total) = $2,50
const RECARGO_SABORES = [0, 1, 2.5];

const CONTORNOS = ["Papas fritas", "Tostón", "Hallaquitas", "Yuca sancochada", "Yuca frita", "Ensalada rallada", "Ensalada de gallina"];

const extras = { tipo: "sabores", titulo: "Sabores adicionales (opcional)", valores: SABORES_EXTRA };
const relleno = { tipo: "uno", titulo: "Relleno", valores: RELLENOS };
const contornos = { tipo: "contornos", titulo: "Elige 2 contornos", cantidad: 2, valores: CONTORNOS };
const proteinas = n => Array.from({ length: n }, (_, i) => ({
  tipo: "uno", titulo: n === 1 ? "Proteína" : `Proteína ${i + 1}`, valores: ["Res", "Pollo", "Cerdo"]
}));
const tamanos = (p, m, g) => [{ tipo: "tamano", titulo: "Tamaño", valores: [["Pequeña", p], ["Mediana", m], ["Grande", g]] }];

// Cada plato: [nombre, precio, descripción, opciones]
const MENU = [
  { id: "pollo", nombre: "Pollo", grupos: [
    { titulo: "Pollo asado", platos: [
      ["1 Pollo y 1 guasacaca", 15.99],
      ["1/2 Pollo", 7.99],
      ["1/4 Pollo", 4.50]
    ]},
    { titulo: "Combos de pollo", platos: [
      ["Combo de pollo 1", 6.50, "1/4 pollo + 2 hallaquitas + 1 guasacaca pequeña + 1 ensalada rallada pequeña + 1 refresco de vaso"],
      ["Combo de pollo 2", 11.50, "1/2 pollo + 3 hallaquitas + 1 guasacaca pequeña + 1 ensalada rallada pequeña + 1 refresco de vaso"],
      ["Combo de pollo 3", 22.50, "1 pollo + 4 hallaquitas + 1 guasacaca mediana + 1 ensalada rallada + 1 refresco de 2 L"]
    ]},
    { titulo: "Broaster, tender y milanesas", platos: [
      ["Broaster de 5 piezas", 6.95, "5 piezas de pollo con 2 contornos", [contornos]],
      ["Cordon bleu", 6.95, "Enrollado de milanesa, jamón y queso amarillo con 2 contornos", [contornos]],
      ["Milanesa a la plancha", 5.50, "Con 2 contornos", [contornos]],
      ["Milanesa empanizada", 5.95, "Con 2 contornos", [contornos]],
      ["Broaster Pepón", 20.99, "20 piezas de pollo (2 kg aprox.) + 1 kg de papas fritas + 6 arepitas + 2 ensaladas ralladas + salsa"],
      ["Medio broaster Pepón", 12.99, "10 piezas de pollo + 1/2 kg de papas fritas + 3 arepitas + 2 ralladas + salsa"],
      ["Tender Pepón", 20.99, "25 piezas de tender + 1 kg de papas fritas + 6 arepitas + 2 ensaladas ralladas + salsa"],
      ["Tender especial", 4.99, "5 tiras de tender + papas fritas + ensalada rallada + salsa"]
    ]}
  ]},
  { id: "parrillas", nombre: "Parrillas", grupos: [
    { titulo: "Parrillas", platos: [
      ["Parrilla Pepona", 37.99, "290 g de solomo, 400 g de milanesa de pollo, 300 g de pulpa de cerdo, 3 chorizos, yuca o hallaquita, tostón, papas fritas, queso en cuadros, tequeños, ensalada rallada, huevo sancochado y guasacaca", [{ tipo: "uno", titulo: "Acompañante", valores: ["Yuca", "Hallaquita"] }]],
      ["Parrilla especial", 28.99, "290 g de solomo, 300 g de milanesa de pollo, 300 g de pulpa de cerdo, 2 chorizos, tequeños, queso en cuadros, ensalada rallada, guasacaca y 2 contornos", [contornos]],
      ["Parrilla Torogallo", 25.99, "290 g de solomo, 1/4 de pollo asado, 300 g de pulpa de cerdo, 1 chorizo, tequeños, queso en cuadros, guasacaca y 2 contornos", [contornos]],
      ["Parrilla argentina", 20.99, "290 g de solomo, 300 g de pulpa de cerdo, 2 chorizos, tequeños, queso en cuadros, guasacaca y 2 contornos", [contornos]],
      ["Parrilla venezolana", 14.99, "290 g de solomo y 1 chorizo con 2 contornos", [contornos]]
    ]}
  ]},
  { id: "almuerzos", nombre: "Almuerzos", grupos: [
    { titulo: "Almuerzos", platos: [
      ["Sopa de pollo", 2.95, "Acompañada de arepa"],
      ["Arroz Toro Gallo", 4.90, "Arroz frito con jamón, pollo y carne, salteado con vegetales"],
      ["Pabellón criollo", 6.80, "El tradicional pabellón venezolano"],
      ["Arroz asiático", 4.49, "Arroz frito sazonado con vegetales y pollo"],
      ["Pasta a la boloñesa", 4.49, "Carne molida en salsa de tomate y queso, con pan"],
      ["Guisado", 4.49, "Jugoso guisado con arroz, tajadas con queso y un vaso de jugo", [{ tipo: "uno", titulo: "Guisado de", valores: ["Pollo", "Carne"] }]],
      ["Pollo empanizado", 4.49, "3 piezas de pollo a la broaster con arroz, ensalada rallada y tajadas con queso"],
      ["Chuleta de cerdo", 4.49, "1 chuleta, arroz, tostones y ensalada"],
      ["Combo 4 almuerzos", 16.99, "4 almuerzos + 1 refresco de 2 L. Escribe en las notas cuáles almuerzos quieres."]
    ]}
  ]},
  { id: "arepas", nombre: "Arepas y empanadas", grupos: [
    { titulo: "Arepas", nota: "$1 por sabor adicional · $2,50 por tres sabores", platos: [
      ["Arepa", 1.80, "Pollo, jamón con queso, caraotas o molida", [relleno, extras]],
      ["Arepa de mechada", 3.00, "", [extras]],
      ["Arepa operada", 5.95]
    ]},
    { titulo: "Empanadas", nota: "$1 por sabor adicional · $2,50 por tres sabores", platos: [
      ["Empanada", 1.45, "Pollo, jamón con queso, caraotas o molida", [relleno, extras]],
      ["Empanada de mechada", 2.95, "", [extras]],
      ["Empanada de pabellón", 4.75],
      ["Empanada operada", 5.95]
    ]},
    { titulo: "Combos de empanadas", platos: [
      ["Combo de empanadas 1", 2.00, "2 empanadas + bebida"],
      ["Combo de empanadas 2", 3.99, "4 empanadas criollas"],
      ["Combo de empanadas 3", 10.99, "10 empanadas criollas + refresco de 1,5 L"]
    ]}
  ]},
  { id: "rapida", nombre: "Comida rápida", grupos: [
    { titulo: "Hamburguesas", platos: [
      ["Hamburguesa sencilla", 3.50, "1 proteína, queso amarillo Kraft, jamón, vegetales y salsa", proteinas(1)],
      ["Hamburguesa doble", 6.50, "2 proteínas, huevo, queso amarillo Kraft, jamón, vegetales, salsa y papas fritas", proteinas(2)],
      ["Hamburguesa triple", 7.99, "3 proteínas, queso amarillo Kraft, jamón, vegetales, salsa, huevo y papas fritas", proteinas(3)],
      ["Krispy sencilla", 3.99, "1 milanesa empanizada, ensalada, aderezo y salsa de la casa"],
      ["Krispy especial", 4.99, "1 milanesa empanizada, ensalada rallada, aderezo, salsa de la casa y papas naturales"]
    ]},
    { titulo: "Perros y choripapa", platos: [
      ["Perro caliente", 1.50],
      ["Choripapa clásico", 4.99, "400 g de papas naturales + 200 g de chorizo o salchicha + queso de año + salsas", [{ tipo: "uno", titulo: "Con", valores: ["Chorizo", "Salchicha"] }]]
    ]},
    { titulo: "Sandwiches y club house", platos: [
      ["Sandwich a la canasta", 4.99, "Jamón, queso, huevo, vegetales, salsa y papas fritas"],
      ["Sandwich especial", 6.00, "Jamón, queso, huevo, pollo, vegetales, salsa y papas fritas"],
      ["Club house sencillo", 7.99, "Club house tradicional"],
      ["Club house especial", 11.99, "Club house con ensalada de gallina, queso en cuadros, tequeños y huevo sancochado"]
    ]}
  ]},
  { id: "raciones", nombre: "Raciones", grupos: [
    { titulo: "Ensaladas y guasacaca", platos: [
      ["Ensalada rallada", 1.80, "", tamanos(1.80, 2.90, 5.50)],
      ["Ensalada de gallina", 2.50, "", tamanos(2.50, 4.50, 6.50)],
      ["Guasacaca", 1.99, "", tamanos(1.99, 3.99, 5.99)]
    ]},
    { titulo: "Raciones", platos: [
      ["Ración de yuca", 1.80],
      ["Ración de yuca frita", 2.50],
      ["Papas fritas", 2.95],
      ["Tostones", 2.50],
      ["Ración de tajadas", 2.50],
      ["Tequeños", 2.50],
      ["Tender", 2.25],
      ["Ración de chorizo", 4.50],
      ["Queso a la plancha", 1.95],
      ["Ración de arepa", 1.50],
      ["Arepa sola", 0.40],
      ["Hallaquita (unidad)", 0.60]
    ]}
  ]},
  { id: "bebidas", nombre: "Bebidas", grupos: [
    { titulo: "Batidos naturales", platos: [
      ["Batido de fresa", 2.50], ["Batido de mora", 2.50], ["Batido de lechoza", 2.00], ["Batido de melón", 2.00], ["Batido de piña", 2.00]
    ]},
    { titulo: "Coco", platos: [
      ["Coco frío", 1.00],
      ["Agua de coco 1 L", 4.00],
      ["Agua de coco 1,5 L", 6.00],
      ["Agua de coco 2 L", 8.00],
      ["Cocada venezolana pequeña", 2.00],
      ["Cocada venezolana grande", 3.00],
      ["Cocada tropical grande", 3.50],
      ["Chocooreo", 3.00]
    ]},
    { titulo: "Refrescos y más", platos: [
      ["Refresco de vaso", 0.95], ["Refresco de botella", 1.00], ["Refresco de lata", 1.80],
      ["Refresco 1 L", 2.50], ["Refresco 1,25 L", 1.75], ["Refresco 1,5 L", 3.50], ["Refresco 2 L", 3.95],
      ["Malta", 0.70], ["Malta 1,5 L", 4.00], ["Yukery", 1.80], ["Lipton", 2.95], ["Gatorade", 3.20]
    ]},
    { titulo: "Cervezas", nota: "Solo para mayores de 18 años", platos: [
      ["Polar Pilsen", 1.50], ["Polar Light", 1.50], ["Solera", 1.50], ["Tobo de 7 unidades", 9.00], ["Tobo de 10 unidades", 13.00]
    ]}
  ]}
];
