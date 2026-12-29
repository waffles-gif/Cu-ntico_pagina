import { tipoVisible, enlaceFicha, crear } from "./datos.js";

// Centro de cada ciudad. Si un actor solo dice "Lima, Perú", se agrupa aquí.
// Cuando tenga latitud y longitud confirmadas, sale en su punto exacto.
const CIUDADES = {
  "Lima": [-12.0464, -77.0428],
  "Arequipa": [-16.409, -71.5375],
  "Cusco": [-13.5319, -71.9675],
  "Trujillo": [-8.1116, -79.0288],
  "Piura": [-5.1945, -80.6328],
  "Iquitos": [-3.7437, -73.2516],
  "Puno": [-15.8402, -70.0219],
};
const PERU = [[-18.4, -81.4], [0.1, -68.6]];
const MAX_RAMAS = 8; // con más actores en una ciudad se muestra solo el número

const ciudadDe = (a) => (a.ubicacion ?? "").split(",")[0].trim();
const esExacto = (a) => Number.isFinite(a.latitud) && Number.isFinite(a.longitud);
const ubicado = (a) => esExacto(a) || ciudadDe(a) in CIUDADES;

export function iniciarMapa(actores, slugInicial) {
  const detalle = document.getElementById("mapa-detalle");
  const lista = document.getElementById("mapa-lista");
  let mapa = null;

  function elegir(actor, mover = true) {
    document.querySelectorAll("[data-actor]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.actor === actor.slug)));
    detalle.replaceChildren(
      crear("p", { class: "mapa-tipo" }, `${tipoVisible(actor.tipo)}, ${ubicado(actor) ? ciudadDe(actor) : "ubicación por confirmar"}`),
      crear("h3", {}, actor.nombre),
      crear("p", {}, actor.resumen_corto),
      crear("a", { class: "enlace", href: enlaceFicha(actor) }, "Ver ficha"));
    if (mapa && mover && esExacto(actor)) {
      const zoom = Math.max(mapa.getZoom(), 11);
      const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
      mapa.flyTo([actor.latitud, actor.longitud], zoom, { animate: !quieto });
    }
  }

  function boton(actor, texto, props = {}) {
    const b = crear("button", { type: "button", "data-actor": actor.slug, "aria-pressed": "false", ...props }, texto);
    b.addEventListener("click", () => elegir(actor));
    return b;
  }

  const grupo = (titulo, items) => items.length
    ? crear("div", {}, crear("h4", {}, titulo), crear("ul", {},
        ...items.map((a) => crear("li", {}, boton(a, a.sigla, { title: a.nombre })))))
    : null;

  const conLugar = actores.filter(ubicado);
  const ciudades = [...new Set(conLugar.map(ciudadDe))];
  lista.replaceChildren(...[
    ...ciudades.map((c) => grupo(c, conLugar.filter((a) => ciudadDe(a) === c))),
    grupo("Ubicación por confirmar", actores.filter((a) => !ubicado(a))),
  ].filter(Boolean));

  if (window.L) mapa = dibujarMapa(conLugar, boton);
  else document.getElementById("mapa").append(crear("p", { class: "mapa-error" }, "No se pudo cargar el mapa. Puedes usar la lista."));

  const primero = actores.find((a) => a.slug === slugInicial) ?? conLugar[0] ?? actores[0];
  if (primero) elegir(primero, false);
}

function dibujarMapa(actores, boton) {
  const L = window.L;
  const mapa = L.map("mapa", {
    zoomControl: false, scrollWheelZoom: false, dragging: !L.Browser.mobile,
    zoomSnap: 0.25, minZoom: 4, maxZoom: 15, maxBounds: [[-32, -105], [14, -45]],
  });
  L.control.zoom({ position: "bottomleft", zoomInTitle: "Acercar", zoomOutTitle: "Alejar" }).addTo(mapa);
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    { attribution: "Mapa © Esri" }).addTo(mapa);

  const ancho = matchMedia("(min-width: 801px)");
  const encuadrar = () => mapa.fitBounds(PERU, ancho.matches
    ? { paddingTopLeft: [270, 30], paddingBottomRight: [400, 30], animate: false }
    : { paddingTopLeft: [50, 16], paddingBottomRight: [0, 16], animate: false });
  encuadrar();
  ancho.addEventListener("change", () => { mapa.invalidateSize(); encuadrar(); });

  const poner = (punto, contenido) => {
    L.DomEvent.disableClickPropagation(contenido);
    L.marker(punto, { icon: L.divIcon({ className: "nodo", html: contenido, iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(mapa);
  };

  const porCiudad = Map.groupBy
    ? Map.groupBy(actores.filter((a) => !esExacto(a)), ciudadDe)
    : actores.filter((a) => !esExacto(a)).reduce((m, a) => m.set(ciudadDe(a), [...(m.get(ciudadDe(a)) ?? []), a]), new Map());

  for (const [ciudad, punto] of Object.entries(CIUDADES)) {
    const grupo = porCiudad.get(ciudad) ?? [];
    if (grupo.length) poner(punto, constelacion(ciudad, grupo, boton));
    else poner(punto, crear("div", { class: "ciudad", "data-ciudad": ciudad }, ciudad));
  }
  for (const a of actores.filter(esExacto)) {
    const n = crear("div", { class: "nodo-exacto" }, crear("i", { class: "brillo" }), boton(a, a.sigla));
    poner([a.latitud, a.longitud], n);
  }
  return mapa;
}

// Un punto brillante con una rama por actor, abierta hacia el mar.
function constelacion(ciudad, grupo, boton) {
  const raiz = crear("div", { class: "constelacion" });
  const conRamas = grupo.length <= MAX_RAMAS;
  if (conRamas) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "-150 -150 300 300");
    svg.setAttribute("aria-hidden", "true");
    raiz.append(svg);
    grupo.forEach((actor, i) => {
      const angulo = ((grupo.length === 1 ? 180 : 118 + (i * 124) / (grupo.length - 1)) * Math.PI) / 180;
      const largo = i % 2 ? 84 : 100;
      const x = Math.cos(angulo) * largo, y = -Math.sin(angulo) * largo;
      const rama = document.createElementNS(NS, "path");
      rama.setAttribute("d", `M0 0Q${x * 0.35 - y * 0.2} ${y * 0.35 + x * 0.2} ${x} ${y}`);
      svg.append(rama);
      const b = boton(actor, actor.sigla);
      b.style.left = `${x}px`;
      b.style.top = `${y}px`;
      raiz.append(b);
    });
  }
  raiz.append(crear("i", { class: "brillo" }),
    crear("span", { class: "ciudad-activa" }, conRamas ? ciudad : `${ciudad}, ${grupo.length} actores`));
  return raiz;
}
