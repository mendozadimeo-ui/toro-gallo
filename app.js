const dinero = n => n.toFixed(2).replace(".", ",") + "$";
const crear = (tag, props = {}, ...hijos) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...hijos);
  return el;
};

/* ---------- Catálogo (menú o market) ---------- */
(async () => {
const sinTildes = t => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function fotoDe(nombre, clave) {
  const regla = (typeof FOTOS === "undefined" ? [] : FOTOS).find(([patron]) => patron.test(nombre));
  const caja = crear("div", { className: "foto-plato" + (regla ? "" : " sin-foto") },
    crear("img", { src: regla ? regla[1] : "logo.png", alt: "", loading: "lazy" }));
  caja.dataset.clave = clave;
  if (regla && !regla[2]?.propia) caja.append(crear("small", { textContent: "Imagen referencial" }));
  return caja;
}

// Primero se leen los cambios del administrador; si es el market, usa su propia lista
const catalogo = window.CATALOGO ? menuConCambios({}, window.CATALOGO) : menuConCambios(await leerCambios());
const disponibles = new Map(); // clave -> plato que hoy se puede pedir

for (const cat of catalogo) {
  const seccion = crear("section", { id: cat.id, className: "categoria" }, crear("h2", { textContent: cat.nombre }));
  for (const grupo of cat.grupos) {
    const tarjetas = crear("div", { className: "tarjetas" });
    const bloque = crear("div", { className: "grupo" }, crear("h3", { textContent: grupo.titulo }));
    if (grupo.nota) bloque.append(crear("p", { className: "nota", textContent: grupo.nota }));
    for (const plato of grupo.platos) {
      if (plato.oculto) continue;
      const { clave, original, nombre, precio, desc, opciones, agotado } = plato;
      if (!agotado) disponibles.set(clave, plato);
      const desde = opciones?.some(o => o.tipo === "tamano") ? "desde " : "";
      const boton = crear("button", { className: "agregar", type: "button", textContent: agotado ? "Agotado" : "Agregar", disabled: agotado });
      boton.setAttribute("aria-label", (agotado ? "Agotado: " : "Agregar ") + nombre);
      boton.onclick = () => opciones ? abrirOpciones(plato) : agregar(plato, precio, "");
      const tarjeta = crear("article", { className: "plato" + (agotado ? " agotado" : "") },
        fotoDe(original, clave),
        crear("h4", { textContent: nombre }),
        crear("p", { className: "desc", textContent: desc }),
        crear("p", { className: "precio", textContent: desde + dinero(precio) }),
        boton);
      tarjeta.dataset.busqueda = sinTildes(`${nombre} ${desc} ${grupo.titulo} ${cat.nombre}`);
      tarjetas.append(tarjeta);
    }
    if (!tarjetas.children.length) continue;
    bloque.append(tarjetas);
    seccion.append(bloque);
  }
  if (!seccion.querySelector(".plato")) continue;
  $("#categorias").append(crear("a", { href: "#" + cat.id, textContent: cat.nombre }));
  $("#menu").append(seccion);
}
$("#vacio").hidden = catalogo.length > 0;
$("#buscador").hidden = $("#categorias").hidden = !catalogo.length;

$("#buscar").addEventListener("input", e => {
  const palabras = sinTildes(e.target.value).split(/\s+/).filter(Boolean);
  document.querySelectorAll(".plato").forEach(t => t.hidden = !palabras.every(x => t.dataset.busqueda.includes(x)));
  document.querySelectorAll(".grupo, .categoria").forEach(g => g.hidden = !g.querySelector(".plato:not([hidden])"));
  $("#sin-resultados").hidden = !!document.querySelector(".plato:not([hidden])") || !catalogo.length;
});

// Marca la categoría que se está viendo
const enlaces = [...$("#categorias").children];
const observador = new IntersectionObserver(entradas => {
  for (const e of entradas) {
    if (!e.isIntersecting) continue;
    for (const a of enlaces) {
      const activa = a.hash === "#" + e.target.id;
      a.classList.toggle("activa", activa);
      if (activa) $("#categorias").scrollTo({ left: a.offsetLeft - 40 });
    }
  }
}, { rootMargin: "-20% 0px -70% 0px" });
document.querySelectorAll(".categoria").forEach(s => observador.observe(s));

// Las secciones se crean aquí, así que el salto a #bebidas y similares se hace después
if (location.hash && location.hash !== "#pedido") document.querySelector(location.hash)?.scrollIntoView();

/* ---------- Ventana de opciones ---------- */
let actual = null;

function abrirOpciones(plato) {
  const { nombre, precio, opciones } = plato;
  actual = { plato, nombre, precio, opciones };
  $("#op-titulo").textContent = nombre;
  $("#op-error").textContent = "";
  $("#op-cuerpo").replaceChildren(...opciones.map((op, i) => {
    const multiple = op.tipo === "sabores" || op.tipo === "contornos";
    const grupo = crear("fieldset", {}, crear("legend", { textContent: op.titulo }));
    op.valores.forEach((valor, j) => {
      const esTamano = op.tipo === "tamano";
      const texto = esTamano ? `${valor[0]} · ${dinero(valor[1])}` : valor;
      const input = crear("input", {
        type: multiple ? "checkbox" : "radio", name: "op" + i, value: j,
        checked: !multiple && j === 0
      });
      grupo.append(crear("label", { className: "opcion" }, input, texto));
    });
    return grupo;
  }));
  actualizarOpciones();
  $("#opciones").showModal();
}

function leerOpciones() {
  let precio = actual.precio;
  const detalle = [];
  let falta = "";
  actual.opciones.forEach((op, i) => {
    const marcadas = [...document.querySelectorAll(`#op-cuerpo [name=op${i}]:checked`)].map(x => op.valores[x.value]);
    if (op.tipo === "tamano") {
      precio = marcadas[0][1];
      detalle.push(marcadas[0][0]);
    } else if (op.tipo === "sabores") {
      precio += RECARGO_SABORES[marcadas.length];
      if (marcadas.length) detalle.push("Extra: " + marcadas.join(" y "));
    } else {
      if (op.tipo === "contornos" && marcadas.length !== op.cantidad) falta = `Elige ${op.cantidad} contornos.`;
      detalle.push(marcadas.join(op.tipo === "contornos" ? " y " : ""));
    }
  });
  return { precio, detalle: detalle.join(" · "), falta };
}

function actualizarOpciones() {
  // Al llegar al máximo, se desactivan las casillas restantes
  actual.opciones.forEach((op, i) => {
    const maximo = op.tipo === "contornos" ? op.cantidad : op.tipo === "sabores" ? RECARGO_SABORES.length - 1 : 0;
    if (!maximo) return;
    const casillas = [...document.querySelectorAll(`#op-cuerpo [name=op${i}]`)];
    const lleno = casillas.filter(c => c.checked).length >= maximo;
    casillas.forEach(c => c.disabled = lleno && !c.checked);
  });
  $("#op-agregar").textContent = "Agregar · " + dinero(leerOpciones().precio);
}

$("#op-cuerpo").addEventListener("change", () => { $("#op-error").textContent = ""; actualizarOpciones(); });
$("#form-opciones").addEventListener("submit", e => {
  e.preventDefault();
  const { precio, detalle, falta } = leerOpciones();
  if (falta) return void ($("#op-error").textContent = falta);
  agregar(actual.plato, precio, detalle);
  $("#opciones").close();
});

/* ---------- Carrito ---------- */
const CLAVE = "torogallo-pedido";
let pedido = [];
try {
  const guardado = JSON.parse(localStorage.getItem(CLAVE));
  if (Array.isArray(guardado)) pedido = guardado;
} catch { /* sin almacenamiento, el pedido vive solo en esta visita */ }

// Un pedido guardado de otro día no puede traer precios viejos ni platos agotados
const anterior = pedido.length;
if (!window.CATALOGO) pedido = pedido.filter(l => {
  const plato = disponibles.get(l.clave);
  return plato && l.firma === firma(plato);
});
if (pedido.length < anterior) $("#aviso").textContent = "El menú cambió: revisa tu pedido";

const total = () => pedido.reduce((s, l) => s + l.precio * l.cantidad, 0);
const unidades = () => pedido.reduce((s, l) => s + l.cantidad, 0);

let relojAviso;
// Cambia si cambia el nombre o el precio del plato
const firma = p => JSON.stringify([p.nombre, p.precio, p.tamanos ?? null]);
function agregar(plato, precio, detalle) {
  const { nombre, clave } = plato;
  const igual = pedido.find(l => l.nombre === nombre && l.detalle === detalle);
  if (igual) igual.cantidad++;
  else pedido.push({ clave, firma: firma(plato), nombre, precio, detalle, cantidad: 1 });
  pintarCarrito();
  $("#aviso").textContent = "Agregado: " + nombre;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => $("#aviso").textContent = "", 1800);
}

function cambiar(linea, delta) {
  linea.cantidad += delta;
  if (linea.cantidad < 1) pedido.splice(pedido.indexOf(linea), 1);
  pintarCarrito();
  if (!pedido.length) $("#carrito").close();
}

function pintarCarrito() {
  try { localStorage.setItem(CLAVE, JSON.stringify(pedido)); } catch { /* ver arriba */ }
  $("#barra").hidden = !pedido.length;
  $("#barra").replaceChildren(
    crear("span", { textContent: `Ver pedido (${unidades()})` }),
    crear("span", { textContent: dinero(total()) }));
  $("#total").textContent = dinero(total());
  pintarContador(unidades());
  $("#lineas").replaceChildren(...pedido.map(l => {
    const menos = crear("button", { type: "button", textContent: "−" });
    const mas = crear("button", { type: "button", textContent: "+" });
    menos.setAttribute("aria-label", "Quitar uno de " + l.nombre);
    mas.setAttribute("aria-label", "Sumar uno de " + l.nombre);
    menos.onclick = () => cambiar(l, -1);
    mas.onclick = () => cambiar(l, 1);
    const nombre = crear("div", {}, crear("strong", { textContent: l.nombre }));
    if (l.detalle) nombre.append(crear("small", { textContent: l.detalle }));
    return crear("li", {}, nombre,
      crear("span", { className: "precio", textContent: dinero(l.precio * l.cantidad) }),
      crear("div", { className: "cantidad" }, menos, crear("span", { textContent: l.cantidad }), mas));
  }));
}
pintarCarrito();

const verCarrito = () => {
  if (!pedido.length) {
    $("#aviso").textContent = "Tu pedido está vacío";
    clearTimeout(relojAviso);
    relojAviso = setTimeout(() => $("#aviso").textContent = "", 1800);
    return;
  }
  pintarEstado();
  $("#carrito").showModal();
};
$("#barra").onclick = verCarrito;
$(".icono-carrito").addEventListener("click", e => { e.preventDefault(); verCarrito(); });
if (location.hash === "#pedido" && pedido.length) verCarrito();
document.querySelectorAll("[data-cerrar]").forEach(b => b.onclick = () => b.closest("dialog").close());

const formPedido = $("#form-pedido");
formPedido.addEventListener("change", () => {
  const delivery = formPedido.elements.entrega.value === "Delivery";
  $("#campo-direccion").hidden = !delivery;
  formPedido.elements.direccion.required = delivery;
});

function mensajePedido() {
  const d = Object.fromEntries(new FormData(formPedido));
  const lineas = pedido.map(l =>
    `• ${l.cantidad} x ${l.nombre}${l.detalle ? ` (${l.detalle})` : ""}: ${dinero(l.precio * l.cantidad)}`);
  return [
    "Hola Toro Gallo, quiero hacer este pedido:",
    "",
    ...lineas,
    "",
    `Total estimado: ${dinero(total())}`,
    "",
    `Nombre: ${d.nombre.trim()}`,
    `Entrega: ${d.entrega}`,
    d.entrega === "Delivery" ? `Dirección: ${d.direccion.trim()}` : null,
    d.notas.trim() ? `Notas: ${d.notas.trim()}` : null
  ].filter(x => x !== null).join("\n");
}

formPedido.addEventListener("submit", e => {
  e.preventDefault();
  if (!pedido.length) return;
  // Se abre WhatsApp con el texto listo; el cliente es quien lo envía.
  // El pedido no se borra, por si vuelve a la página a cambiar algo.
  abrirWhatsApp(mensajePedido());
});

cargarFotosReales();
})();
