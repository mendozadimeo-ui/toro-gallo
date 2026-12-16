import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, deleteDoc, addDoc, getDocs, query, orderBy, limit, serverTimestamp, writeBatch }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const app = initializeApp({
  apiKey: "AIzaSyBcEOVCU3mNLjyrWQJcyWvc-8Nah-FPeEs",
  authDomain: "ingles-9abaa.firebaseapp.com",
  projectId: "ingles-9abaa",
  appId: "1:222001591034:web:9c9d2b6c1d6a37f5498f43"
});
const auth = getAuth(app), db = getFirestore(app);
const platosCol = collection(db, "torogallo_platos");
const fotosCol = collection(db, "torogallo_fotos"), registroCol = collection(db, "torogallo_registro");

const $id = id => document.getElementById(id);
let reales = new Map();      // clave -> data URL de la foto real
let platoActual = null;
let cambios = {};          // clave -> cambios guardados de ese plato
const dinero = n => Number(n).toFixed(2).replace(".", ",") + "$";

function fotoBase(nombre) {
  const r = FOTOS.find(([p]) => p.test(nombre));
  return r ? r[1] : "logo.png";
}
function aviso(texto, mal) {
  const e = $id("estado-subida");
  e.textContent = texto; e.hidden = !texto; e.className = "aviso-admin" + (mal ? " mal" : "");
  if (texto && !mal) setTimeout(() => { if (e.textContent === texto) e.hidden = true; }, 3500);
}

/* ---------- Entrada ---------- */
$id("entrar").onclick = async () => {
  $id("error").textContent = "";
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) { $id("error").textContent = e.code === "auth/popup-closed-by-user" ? "" : "No se pudo entrar (" + (e.code || e.message) + ")."; }
};
$id("salir").onclick = () => signOut(auth);

onAuthStateChanged(auth, async user => {
  $id("quien").textContent = user?.email ?? "";
  $id("entrada").hidden = !!user; $id("panel").hidden = !user;
  if (!user) return;
  try { await cargarFotos(); pintarLista(); }
  catch (e) {
    $id("panel").hidden = true; $id("entrada").hidden = false;
    $id("error").textContent = "Esta cuenta (" + user.email + ") no tiene permiso para administrar las fotos.";
    signOut(auth);
  }
});

async function cargarFotos() {
  reales = new Map();
  const [fotos, platos] = await Promise.all([getDocs(fotosCol), getDocs(platosCol)]);
  // Comprueba de paso que la cuenta sea de administrador: solo ellos pueden leer el registro
  await getDocs(query(registroCol, limit(1)));
  fotos.forEach(d => reales.set(d.id, d.data().img));
  cambios = {};
  platos.forEach(d => cambios[d.id] = d.data());
}

/* ---------- Lista de platos ---------- */
function boton(texto, clase, accion) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = texto; b.className = clase; b.onclick = accion;
  return b;
}
function pintarLista() {
  const filtro = claveDe($id("buscar").value);
  const lista = $id("lista"); lista.replaceChildren();
  for (const cat of menuConCambios(cambios)) {
    const filas = [];
    for (const g of cat.grupos) for (const p of g.platos) {
      if (filtro && !claveDe(p.nombre).includes(filtro)) continue;
      const real = reales.get(p.clave);
      const fila = document.createElement("div"); fila.className = "fila"; fila.dataset.k = p.clave;
      fila.innerHTML = `<img alt=""><div class="datos"><b></b><span class="precio"></span><span class="etiqueta"></span></div><div class="acciones"></div>`;
      fila.querySelector("img").src = real || fotoBase(p.original);
      fila.querySelector("b").textContent = p.nombre;
      fila.querySelector(".precio").textContent = p.tamanos ? p.tamanos.map(dinero).join(" · ") : dinero(p.precio);
      const et = fila.querySelector(".etiqueta");
      et.textContent = [p.oculto && "Oculto", p.agotado && "Agotado", real ? "Foto real" : "Imagen referencial"].filter(Boolean).join(" · ");
      if (real) et.classList.add("real");
      if (p.agotado || p.oculto) fila.classList.add("apagada");
      const acciones = fila.querySelector(".acciones");
      acciones.append(
        boton("Editar", "", () => abrirEditor(p)),
        boton("Cambiar foto", "", () => { platoActual = p; $id("archivo").value = ""; $id("archivo").click(); }),
        boton(p.agotado ? "Ya hay" : "Agotado", "quitar", () =>
          guardar(p.clave, { agotado: !p.agotado }, p.nombre, p.agotado ? "Marcó como disponible" : "Marcó como agotado")));
      if (real) acciones.append(boton("Quitar foto", "quitar", () => quitar(p)));
      filas.push(fila);
    }
    if (filas.length) { const h = document.createElement("h3"); h.className = "cat"; h.textContent = cat.nombre; lista.append(h, ...filas); }
  }
}
$id("buscar").oninput = pintarLista;

/* ---------- Guardar cambios de un plato (siempre junto con su línea en el registro) ---------- */
async function guardar(clave, datos, plato, accion) {
  try {
    const lote = writeBatch(db), por = auth.currentUser.email;
    lote.set(doc(platosCol, clave), datos, { merge: true });
    lote.set(doc(registroCol), { plato, accion, por, cuando: serverTimestamp() });
    await lote.commit();
    cambios[clave] = { ...cambios[clave], ...datos };
    aviso("Guardado: " + plato);
    pintarLista();
    return true;
  } catch (err) { aviso("No se pudo guardar: " + (err.code || err.message), true); return false; }
}

/* ---------- Editar o agregar ---------- */
const form = $id("form-editor"), campo = n => form.elements[n];
let editando = null; // null = plato nuevo
for (const cat of MENU) for (const g of cat.grupos)
  campo("seccion").add(new Option(`${cat.nombre} · ${g.titulo}`, JSON.stringify([cat.id, g.titulo])));

function abrirEditor(p) {
  editando = p;
  form.reset(); $id("ed-error").textContent = "";
  $id("ed-titulo").textContent = p ? "Editar plato" : "Agregar plato";
  $id("ed-campo-seccion").hidden = !!p;
  const porTamano = !!p?.tamanos;
  $id("ed-campo-precio").hidden = porTamano; campo("precio").required = !porTamano;
  $id("ed-campo-tamanos").hidden = !porTamano;
  if (p) {
    campo("nombre").value = p.nombre; campo("desc").value = p.desc; campo("oculto").checked = p.oculto;
    if (porTamano) p.tamanos.forEach((v, i) => campo("t" + i).value = v.toFixed(2));
    else campo("precio").value = p.precio.toFixed(2);
  }
  $id("editor").showModal();
}
$id("nuevo").onclick = () => abrirEditor(null);
$id("ed-cancelar").onclick = () => $id("editor").close();

const leerPrecio = texto => {
  const n = Number(String(texto).trim().replace(",", ".").replace("$", ""));
  return n > 0 && n < 1000 ? Math.round(n * 100) / 100 : null;
};

form.onsubmit = async e => {
  e.preventDefault();
  const p = editando, nombre = campo("nombre").value.trim(), desc = campo("desc").value.trim(), oculto = campo("oculto").checked;
  const precios = p?.tamanos ? [0, 1, 2].map(i => leerPrecio(campo("t" + i).value)) : [leerPrecio(campo("precio").value)];
  const error = t => $id("ed-error").textContent = t;
  if (!nombre) return error("Escribe el nombre.");
  if (precios.includes(null)) return error("Escribe el precio con números, por ejemplo 3,50.");
  const repetido = menuConCambios(cambios).some(c => c.grupos.some(g => g.platos.some(x => x.clave !== p?.clave && claveDe(x.nombre) === claveDe(nombre))));
  if (repetido) return error("Ya hay un plato con ese nombre.");

  let datos, clave, accion;
  if (!p) {
    const [cat, grupo] = JSON.parse(campo("seccion").value);
    clave = "n-" + doc(platosCol).id;
    datos = { nuevo: true, cat, grupo, nombre, desc, oculto, precio: precios[0] };
    accion = `Agregó el plato (${dinero(precios[0])})`;
  } else {
    clave = p.clave; datos = {};
    const hechos = [];
    if (nombre !== p.nombre) { datos.nombre = nombre; hechos.push(`cambió el nombre de «${p.nombre}»`); }
    if (desc !== p.desc) { datos.desc = desc; hechos.push("cambió la descripción"); }
    if (oculto !== p.oculto) { datos.oculto = oculto; hechos.push(oculto ? "lo ocultó" : "lo volvió a mostrar"); }
    const antes = p.tamanos ?? [p.precio];
    if (precios.some((v, i) => v !== antes[i])) {
      if (p.tamanos) datos.tamanos = precios; else datos.precio = precios[0];
      hechos.push(`cambió el precio de ${antes.map(dinero).join(" / ")} a ${precios.map(dinero).join(" / ")}`);
    }
    if (!hechos.length) return $id("editor").close();
    accion = hechos.join(", ");
    accion = accion[0].toUpperCase() + accion.slice(1);
  }
  if (await guardar(clave, datos, nombre, accion)) $id("editor").close();
  else error("No se pudo guardar. Revisa la conexión.");
};

/* ---------- Subir foto ---------- */
function reducir(archivo) {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo), img = new Image();
    img.onload = () => {
      const W = 600, H = 450, c = document.createElement("canvas"); c.width = W; c.height = H;
      const esc = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * esc, h = img.naturalHeight * esc;
      c.getContext("2d").drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      URL.revokeObjectURL(url);
      let q = .8, d = c.toDataURL("image/jpeg", q);
      while (d.length > 300000 && q > .4) d = c.toDataURL("image/jpeg", q -= .1);
      ok(d);
    };
    img.onerror = () => mal(new Error("No se pudo leer la imagen"));
    img.src = url;
  });
}
$id("archivo").onchange = async e => {
  const archivo = e.target.files[0], plato = platoActual;
  if (!archivo || !plato) return;
  const { nombre, clave } = plato;
  const fila = document.querySelector(`.fila[data-k="${clave}"]`); fila?.classList.add("ocupada");
  aviso("Subiendo foto de " + nombre + "…");
  try {
    const img = await reducir(archivo), por = auth.currentUser.email;
    await setDoc(doc(fotosCol, clave), { img, nombre, por, cuando: serverTimestamp() });
    await addDoc(registroCol, { plato: nombre, accion: "Puso una foto real", por, cuando: serverTimestamp() });
    reales.set(clave, img); aviso("Listo: foto de " + nombre + " publicada.");
  } catch (err) { aviso("No se pudo subir: " + (err.code || err.message), true); }
  pintarLista();
};
async function quitar({ nombre, clave }) {
  if (!confirm("¿Quitar la foto real de «" + nombre + "» y volver a la imagen referencial?")) return;
  try {
    await deleteDoc(doc(fotosCol, clave));
    await addDoc(registroCol, { plato: nombre, accion: "Quitó la foto real", por: auth.currentUser.email, cuando: serverTimestamp() });
    reales.delete(clave); aviso("Foto real de " + nombre + " quitada.");
  } catch (err) { aviso("No se pudo quitar: " + (err.code || err.message), true); }
  pintarLista();
}

/* ---------- Pestañas y registro ---------- */
async function pintarRegistro() {
  const ul = $id("registro"); ul.replaceChildren();
  const snap = await getDocs(query(registroCol, orderBy("cuando", "desc"), limit(60)));
  if (snap.empty) ul.innerHTML = "<li>Todavía no hay cambios registrados.</li>";
  snap.forEach(d => {
    const r = d.data(), li = document.createElement("li"), s = document.createElement("small");
    li.textContent = `${r.accion}: ${r.plato}`;
    s.textContent = `${r.por} · ${r.cuando?.toDate().toLocaleString("es-VE", { dateStyle: "medium", timeStyle: "short" }) ?? "ahora"}`;
    li.append(s); ul.append(li);
  });
}
function pestana(registro) {
  $id("vista-fotos").hidden = registro; $id("vista-registro").hidden = !registro;
  $id("p-fotos").classList.toggle("activa", !registro); $id("p-registro").classList.toggle("activa", registro);
  if (registro) pintarRegistro().catch(e => aviso("No se pudo leer el registro: " + (e.code || e.message), true));
}
$id("p-fotos").onclick = () => pestana(false);
$id("p-registro").onclick = () => pestana(true);
