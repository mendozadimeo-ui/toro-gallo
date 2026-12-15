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
