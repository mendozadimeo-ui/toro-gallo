/* Fotos de las tarjetas. Cada regla: [palabras del nombre del plato, archivo].
   Se usa la primera que coincida; sin foto, la tarjeta muestra el logo.
   "propia": true quita el aviso de «imagen referencial» (para fotos del restaurante). */
const FOTOS = [
  // El orden importa: «Sopa de pollo» debe ir antes que las reglas de pollo
  [/sopa/i, "fotos/sopa.jpg"],
  [/^parrilla/i, "fotos/parrilla.jpg"],
  [/empanada/i, "fotos/empanada.jpg"],
  [/^arepa(?! sola)/i, "fotos/arepa.jpg"],
  [/hamburguesa|krispy/i, "fotos/hamburguesa.jpg"],
  [/perro caliente/i, "fotos/perro.jpg"],
  [/^papas fritas/i, "fotos/papas.jpg"],
  [/pasta/i, "fotos/pasta.jpg"],
  [/sandwich|club house/i, "fotos/sandwich.jpg"],
  [/batido/i, "fotos/batido.jpg"],
  [/coco frío|agua de coco/i, "fotos/coco.jpg"],
  // Solo pollo asado: el broaster y el empanizado se ven distinto
  [/^1(\/2|\/4)? pollo|^combo de pollo/i, "fotos/pollo.jpg"]
];
