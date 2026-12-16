/* Lo que usan todas las páginas: enlaces de WhatsApp y el aviso de abierto/cerrado. */
const $ = s => document.querySelector(s);
const enlaceWhatsApp = texto => `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(texto)}`;
const abrirWhatsApp = texto => {
  const url = enlaceWhatsApp(texto);
  if (!window.open(url, "_blank")) location.href = url;
};

document.querySelectorAll("[data-whatsapp]").forEach(a => a.href = enlaceWhatsApp(a.dataset.whatsapp));

// Hora de Venezuela, sin importar dónde esté quien visita
function abiertoAhora() {
  const partes = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: NEGOCIO.zonaHoraria, weekday: "short", hour: "numeric", hourCycle: "h23"
  }).formatToParts(new Date()).map(p => [p.type, p.value]));
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(partes.weekday);
  const [abre, cierra] = NEGOCIO.horario[dia];
  const hora = Number(partes.hour);
  return hora >= abre && hora < cierra;
}
function pintarEstado() {
  const abierto = abiertoAhora();
  const estado = $("#estado"), fuera = $("#fuera");
  if (estado) {
    estado.textContent = abierto ? "● Abierto ahora" : "● Cerrado ahora · abrimos a las 7:00 a. m.";
    estado.className = "estado " + (abierto ? "abierto" : "cerrado");
  }
  if (fuera) fuera.hidden = abierto;
}
pintarEstado();
setInterval(pintarEstado, 60000);

// Número de productos sobre el ícono del carrito
function pintarContador(n) {
  const globo = $("#contador");
  globo.textContent = n;
  globo.hidden = !n;
}
try {
  const guardado = JSON.parse(localStorage.getItem("torogallo-pedido")) ?? [];
  pintarContador(guardado.reduce((s, l) => s + l.cantidad, 0));
} catch { pintarContador(0); }

/* Fotos reales subidas desde admin.html (se guardan en la nube; si no hay, se usa la imagen referencial) */
const claveDe = nombre => nombre.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
async function cargarFotosReales() {
  const base = "https://firestore.googleapis.com/v1/projects/ingles-9abaa/databases/(default)/documents/torogallo_fotos";
  try {
    const lista = await (await fetch(base + "?pageSize=300&mask.fieldPaths=nombre")).json();
    for (const d of lista.documents ?? []) {
      const k = d.name.split("/").pop();
      const caja = document.querySelector(`.foto-plato[data-clave="${k}"]`);
      if (!caja) continue;
      fetch(`${base}/${k}?mask.fieldPaths=img`).then(r => r.json()).then(doc => {
        const img = doc.fields?.img?.stringValue;
        if (!img) return;
        caja.querySelector("img").src = img;
        caja.classList.remove("sin-foto");
        caja.querySelector("small")?.remove();
      }).catch(() => {});
    }
  } catch { /* sin conexión a la nube: se quedan las imágenes referenciales */ }
}
