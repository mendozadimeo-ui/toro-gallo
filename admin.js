import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, deleteDoc, addDoc, getDocs, query, orderBy, limit, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const app = initializeApp({
  apiKey: "AIzaSyBcEOVCU3mNLjyrWQJcyWvc-8Nah-FPeEs",
  authDomain: "ingles-9abaa.firebaseapp.com",
  projectId: "ingles-9abaa",
  appId: "1:222001591034:web:9c9d2b6c1d6a37f5498f43"
});
const auth = getAuth(app), db = getFirestore(app);
const fotosCol = collection(db, "torogallo_fotos"), registroCol = collection(db, "torogallo_registro");

const $id = id => document.getElementById(id);
const clave = nombre => nombre.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
let reales = new Map();      // clave -> data URL de la foto real
let platoActual = null;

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
  (await getDocs(fotosCol)).forEach(d => reales.set(d.id, d.data().img));
}

/* ---------- Lista de platos ---------- */
function pintarLista() {
  const filtro = $id("buscar").value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const lista = $id("lista"); lista.replaceChildren();
  for (const cat of MENU) {
    const filas = [];
    for (const g of cat.grupos) for (const [nombre] of g.platos) {
      if (filtro && !clave(nombre).includes(clave(filtro))) continue;
      const k = clave(nombre), real = reales.get(k);
      const fila = document.createElement("div"); fila.className = "fila"; fila.dataset.k = k;
      fila.innerHTML = `<img alt=""><div class="datos"><b></b><span class="etiqueta"></span></div><div class="acciones"></div>`;
      fila.querySelector("img").src = real || fotoBase(nombre);
      fila.querySelector("b").textContent = nombre;
      const et = fila.querySelector(".etiqueta");
      et.textContent = real ? "Foto real" : "Imagen referencial"; if (real) et.classList.add("real");
      const b = document.createElement("button"); b.textContent = "Cambiar foto";
      b.onclick = () => { platoActual = nombre; $id("archivo").value = ""; $id("archivo").click(); };
      fila.querySelector(".acciones").append(b);
      if (real) {
        const q = document.createElement("button"); q.className = "quitar"; q.textContent = "Quitar foto real";
        q.onclick = () => quitar(nombre);
        fila.querySelector(".acciones").append(q);
      }
      filas.push(fila);
    }
    if (filas.length) { const h = document.createElement("h3"); h.className = "cat"; h.textContent = cat.nombre; lista.append(h, ...filas); }
  }
}
$id("buscar").oninput = pintarLista;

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
  const archivo = e.target.files[0], nombre = platoActual;
  if (!archivo || !nombre) return;
  const fila = document.querySelector(`.fila[data-k="${clave(nombre)}"]`); fila?.classList.add("ocupada");
  aviso("Subiendo foto de " + nombre + "…");
  try {
    const img = await reducir(archivo), por = auth.currentUser.email;
    await setDoc(doc(fotosCol, clave(nombre)), { img, nombre, por, cuando: serverTimestamp() });
    await addDoc(registroCol, { plato: nombre, accion: "Puso una foto real", por, cuando: serverTimestamp() });
    reales.set(clave(nombre), img); aviso("Listo: foto de " + nombre + " publicada.");
  } catch (err) { aviso("No se pudo subir: " + (err.code || err.message), true); }
  pintarLista();
};
async function quitar(nombre) {
  if (!confirm("¿Quitar la foto real de «" + nombre + "» y volver a la imagen referencial?")) return;
  try {
    await deleteDoc(doc(fotosCol, clave(nombre)));
    await addDoc(registroCol, { plato: nombre, accion: "Quitó la foto real", por: auth.currentUser.email, cuando: serverTimestamp() });
    reales.delete(clave(nombre)); aviso("Foto real de " + nombre + " quitada.");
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
