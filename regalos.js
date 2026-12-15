/* La página no cobra nada: arma la solicitud y la abre en WhatsApp. */
const formRegalo = $("#form-regalo");
const campo = n => formRegalo.elements[n];
const monto = () => campo("monto").value === "otro" ? campo("otro").value : campo("monto").value;

function actualizarTarjeta() {
  const otro = campo("monto").value === "otro";
  $("#campo-otro").hidden = !otro;
  campo("otro").required = otro;
  campo("otro").disabled = !otro;
  $("#t-monto").textContent = (monto() || "—") + "$";
  $("#t-para").textContent = "Para: " + (campo("para").value.trim() || "…");
}
formRegalo.addEventListener("input", actualizarTarjeta);
actualizarTarjeta();

formRegalo.addEventListener("submit", e => {
  e.preventDefault();
  const mensaje = campo("mensaje").value.trim();
  abrirWhatsApp([
    "Hola Toro Gallo, quiero comprar una gift card:",
    "",
    `Monto: ${monto()}$`,
    `Para: ${campo("para").value.trim()}`,
    `De: ${campo("de").value.trim()}`,
    mensaje ? `Mensaje: ${mensaje}` : null,
    "",
    "¿Cómo hago el pago?"
  ].filter(x => x !== null).join("\n"));
});
