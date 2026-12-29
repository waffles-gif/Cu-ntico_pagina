import { obtenerActores, tipoPlural, tipoVisible, enlaceFicha, normalizar, crear } from "./datos.js";
import { pintarOndas } from "./arte.js";
import { iniciarMapa } from "./mapa.js";
import { usuarioActual, listarPublicaciones, listarTemas } from "./comunidad.js";
import { tarjeta } from "./piezas.js";

const $ = (id) => document.getElementById(id);
let actores = [];
let tipoActivo = null;

// Al salir se guarda dónde estaba la persona, para que "Volver" la deje en el mismo lugar.
const CLAVE = "cuantico-lugar";
const linea = document.querySelector(".linea");
const volviendo = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
const lugar = volviendo ? JSON.parse(sessionStorage.getItem(CLAVE) ?? "null") : null;

addEventListener("pagehide", () => sessionStorage.setItem(CLAVE, JSON.stringify({
  y: scrollY,
  linea: linea.scrollLeft,
  tipo: tipoActivo,
  busqueda: $("buscar").value,
  actor: document.querySelector('#mapa-lista [aria-pressed="true"]')?.dataset.actor,
})));

pintarOndas($("arte-portada"), "edicion-01");
pintarOndas($("arte-evolucion"), "evolucion");

function mostrarFiltros() {
  const tipos = [...new Set(actores.map((a) => a.tipo))];
  $("filtros").replaceChildren(...[null, ...tipos].map((tipo) => {
    const total = tipo ? actores.filter((a) => a.tipo === tipo).length : actores.length;
    const boton = crear("button", { type: "button", "aria-pressed": String(tipo === tipoActivo) },
      tipo ? tipoPlural(tipo) : "Todos", crear("span", {}, String(total)));
    boton.addEventListener("click", () => {
      tipoActivo = tipo;
      [...$("filtros").children].forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
      mostrarIndice();
    });
    return boton;
  }));
}

function mostrarIndice() {
  const busqueda = normalizar($("buscar").value.trim());
  const lista = actores.filter((a) =>
    (!tipoActivo || a.tipo === tipoActivo) &&
    normalizar([a.nombre, a.sigla, a.tipo, a.ubicacion, a.afiliacion, a.actividadCuantica].join(" ")).includes(busqueda));

  $("conteo").textContent = `${lista.length} ${lista.length === 1 ? "resultado" : "resultados"}`;
  $("indice").replaceChildren(...(lista.length
    ? lista.map((a) => crear("li", {}, crear("a", { href: enlaceFicha(a) },
        crear("span", { class: "indice-nombre" }, a.nombre),
        crear("span", { class: "indice-resumen" }, a.resumen_corto),
        crear("span", { class: "indice-meta" }, crear("span", {}, tipoVisible(a.tipo)), crear("span", {}, a.ubicacion ?? "Ubicación por confirmar")))))
    : [crear("li", { class: "vacio" }, "No hay actores con esa búsqueda. Prueba con otro nombre o elige Todos.")]));
}

// Publicaciones de la comunidad. Mientras no haya ninguna se ve el "FALTA INFO".
async function mostrarComunidad() {
  const usuario = await usuarioActual();
  for (const caja of document.querySelectorAll(".tarjetas[data-tipo]")) {
    const lista = await listarPublicaciones(caja.dataset.tipo);
    caja.replaceChildren(...lista.map((p) => tarjeta(p, usuario, mostrarComunidad)));
    caja.previousElementSibling.hidden = lista.length > 0;
  }
  const temas = (await listarTemas()).slice(0, 3);
  $("foro-ultimos").replaceChildren(...temas.map((t) =>
    crear("li", {}, crear("a", { href: `foro.html?tema=${t.id}` }, t.titulo))));
}

try {
  await mostrarComunidad();
} catch (error) {
  console.error(error);
}

try {
  actores = await obtenerActores();
  if (lugar) {
    tipoActivo = lugar.tipo;
    $("buscar").value = lugar.busqueda;
  }
  mostrarFiltros();
  mostrarIndice();
  $("buscar").addEventListener("input", mostrarIndice);
  iniciarMapa(actores, lugar?.actor);
  // El directorio carga después y mueve la página: se vuelve a ubicar la sección pedida.
  if (lugar) {
    linea.scrollLeft = lugar.linea;
    scrollTo({ top: lugar.y, behavior: "instant" });
  } else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
} catch (error) {
  console.error(error);
  $("indice").replaceChildren(crear("li", { class: "vacio" }, "No se pudo cargar el directorio. Vuelve a cargar la página."));
}
