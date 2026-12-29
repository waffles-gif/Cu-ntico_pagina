import { obtenerActores, tipoVisible, enlaceFicha, crear } from "./datos.js";
import { pintarOndas } from "./arte.js";
import { enlaceVolver } from "./piezas.js";

const ficha = document.getElementById("ficha");

function aviso(titulo, texto) {
  ficha.replaceChildren(crear("div", { class: "aviso" },
    crear("h1", {}, titulo), crear("p", {}, texto),
    crear("a", { class: "enlace", href: "index.html#directorio" }, "Volver al directorio")));
}

function fuente(url) {
  try {
    const u = new URL(url);
    if (!["https:", "http:"].includes(u.protocol)) throw new Error();
    return crear("a", { class: "enlace", href: u.href, target: "_blank", rel: "noopener noreferrer" },
      u.hostname.replace(/^www\./, ""));
  } catch {
    return "Fuente por confirmar";
  }
}

const dato = (nombre, valor) => crear("div", {}, crear("dt", {}, nombre), crear("dd", {}, valor));

function mostrar(actor, actores) {
  document.title = `${actor.nombre} | Observatorio del Ecosistema Cuántico Peruano`;

  const visual = actor.imagen
    ? crear("img", { class: "arte", src: actor.imagen, alt: "" })
    : crear("canvas", { class: "arte", "aria-hidden": "true" });

  const relacionados = (actor.relacionados ?? []).map((s) => actores.find((a) => a.slug === s)).filter(Boolean);

  ficha.replaceChildren(
    crear("header", { class: "ficha-portada" }, visual,
      crear("div", { class: "ficha-titulo" },
        crear("p", {}, tipoVisible(actor.tipo)),
        crear("h1", {}, actor.nombre))),
    crear("article", { class: "ficha-cuerpo" },
      crear("div", { class: "ficha-texto" },
        crear("p", { class: "entrada" }, actor.actividadCuantica),
        actor.frase_destacada ? crear("blockquote", {}, actor.frase_destacada) : null,
        relacionados.length ? crear("section", {}, crear("h2", {}, "Relacionado con"),
          ...relacionados.map((a) => crear("p", {}, crear("a", { class: "enlace", href: enlaceFicha(a) }, a.nombre)))) : null),
      crear("dl", { class: "datos" },
        dato("Afiliación", actor.afiliacion ?? "Por confirmar"),
        dato("Ubicación", actor.ubicacion ?? "Por confirmar"),
        dato("Fuente", fuente(actor.fuentePrincipal)),
        actor.estado !== "publicado" ? dato("Estado", "Información en revisión") : null,
        actor.imagen && actor.credito_imagen ? dato("Imagen", actor.credito_imagen) : null)),
    crear("p", { class: "volver" }, enlaceVolver("index.html#directorio")));

  if (!actor.imagen) pintarOndas(visual, actor.slug);
}

try {
  const actores = await obtenerActores();
  const actor = actores.find((a) => a.slug === new URLSearchParams(location.search).get("id"));
  if (actor) mostrar(actor, actores);
  else aviso("No encontramos esa ficha", "Puede que el enlace haya cambiado.");
} catch (error) {
  console.error(error);
  aviso("No se pudo cargar la ficha", "Vuelve a cargar la página.");
}
