// ÚNICO lugar de donde salen los datos.
// Cuando exista Supabase, solo hay que cambiar obtenerActores().
export async function obtenerActores() {
  const respuesta = await fetch("datos/actores.json");
  if (!respuesta.ok) throw new Error("No se pudo cargar datos/actores.json");
  return respuesta.json();
}

const PLURALES = {
  "Universidad": "Universidades",
  "Grupo de investigación": "Grupos de investigación",
  "Grupo / comunidad": "Comunidades",
};

export const tipoPlural = (tipo) => PLURALES[tipo] ?? tipo;
export const tipoVisible = (tipo) => (tipo === "Grupo / comunidad" ? "Comunidad" : tipo);
export const enlaceFicha = (actor) => `actor.html?id=${encodeURIComponent(actor.slug)}`;

// Para buscar sin que importen tildes ni mayúsculas.
export const normalizar = (texto) =>
  (texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Crea elementos con texto seguro (sin innerHTML).
export function crear(etiqueta, props = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(props)) {
    if (valor == null) continue;
    if (clave === "class") el.className = valor;
    else el.setAttribute(clave, valor);
  }
  el.append(...hijos.filter((h) => h != null));
  return el;
}
