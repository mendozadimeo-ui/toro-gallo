/* Une el menú de menu.js con los cambios hechos desde admin.html (precios, nombres, agotados, platos nuevos). */
const claveDe = nombre => nombre.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function menuConCambios(cambios, base = MENU) {
  return base.map(cat => ({
    id: cat.id, nombre: cat.nombre,
    grupos: cat.grupos.map(g => ({
      titulo: g.titulo, nota: g.nota,
      platos: [
        ...g.platos.map(([nombre, precio, desc = "", opciones]) => {
          // La clave sale del nombre original: así un plato renombrado conserva su foto
          const clave = claveDe(nombre), c = cambios[clave] ?? {};
          const tam = opciones?.find(o => o.tipo === "tamano");
          let tamanos = tam ? tam.valores.map(v => v[1]) : null;
          if (tam && c.tamanos?.length === tamanos.length) {
            tamanos = c.tamanos;
            opciones = opciones.map(o => o === tam ? { ...o, valores: o.valores.map((v, i) => [v[0], tamanos[i]]) } : o);
          }
          return {
            clave, original: nombre, nombre: c.nombre || nombre, precio: tamanos ? tamanos[0] : c.precio ?? precio,
            desc: c.desc ?? desc, opciones, tamanos, agotado: !!c.agotado, oculto: !!c.oculto
          };
        }),
        ...Object.entries(cambios)
          .filter(([, c]) => c.nuevo && c.cat === cat.id && c.grupo === g.titulo)
          .map(([clave, c]) => ({ clave, original: "", nombre: c.nombre, precio: c.precio, desc: c.desc ?? "", agotado: !!c.agotado, oculto: !!c.oculto, nuevo: true }))
      ]
    }))
  }));
}

// Lectura pública de los cambios. Si la nube no responde, se usa la última copia guardada en el teléfono.
async function leerCambios() {
  const url = "https://firestore.googleapis.com/v1/projects/ingles-9abaa/databases/(default)/documents/torogallo_platos?pageSize=300";
  const valor = v => v.arrayValue ? (v.arrayValue.values ?? []).map(valor)
    : "integerValue" in v ? Number(v.integerValue)
    : v.stringValue ?? v.doubleValue ?? v.booleanValue ?? v.timestampValue ?? null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(6000), cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    const cambios = {};
    for (const d of (await r.json()).documents ?? [])
      cambios[d.name.split("/").pop()] = Object.fromEntries(Object.entries(d.fields ?? {}).map(([k, v]) => [k, valor(v)]));
    try { localStorage.setItem("torogallo-cambios", JSON.stringify(cambios)); } catch {}
    return cambios;
  } catch {
    try { return JSON.parse(localStorage.getItem("torogallo-cambios")) ?? {}; } catch { return {}; }
  }
}
