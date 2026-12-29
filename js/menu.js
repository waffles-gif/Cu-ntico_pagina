// Menú lateral, igual en todas las páginas. Para cambiar opciones, edita estas listas.
import { crear } from "./datos.js";

const inicio = document.body.hasAttribute("data-inicio") ? "" : "index.html";
const SECCIONES = [
  [`${inicio}#contexto`, "¿Qué es lo cuántico?"],
  [`${inicio}#evolucion`, "Evolución"],
  [`${inicio}#directorio`, "Directorio"],
  [`${inicio}#seccion-mapa`, "Mapa"],
  [`${inicio}#proyectos`, "Proyectos e iniciativas"],
  [`${inicio}#oportunidades`, "Oportunidades"],
  [`${inicio}#eventos`, "Eventos"],
  ["foro.html", "Foro"],
];
const ACCIONES = [["publicar.html", "Publicar"], ["cuenta.html", "Tu cuenta"]];
const pagina = location.pathname.split("/").pop();
const enlaces = (lista) => lista.map(([href, texto]) =>
  crear("a", { href, "aria-current": href === pagina ? "page" : null }, texto));

// Las acciones también se ven siempre arriba, al lado del botón Menú.
const abrir = document.getElementById("abrir-menu");
const barra = crear("div", { class: "barra-acciones" }, ...enlaces(ACCIONES));
abrir.replaceWith(barra);
barra.append(abrir);

if (inicio) ACCIONES.unshift([inicio, "Portada"]);
const menu = crear("dialog", { class: "menu", id: "menu", "aria-label": "Menú" },
  crear("div", { class: "menu-panel" },
    crear("button", { type: "button", class: "menu-cerrar" }, "Cerrar"),
    crear("nav", { "aria-label": "Principal" }, ...enlaces(SECCIONES)),
    crear("nav", { class: "menu-acciones", "aria-label": "Tu participación" }, ...enlaces(ACCIONES))));
document.body.append(menu);

// <dialog> ya resuelve la tecla Esc y el foco del teclado.
abrir.addEventListener("click", () => menu.showModal());
menu.addEventListener("click", (e) => {
  if (e.target === menu || e.target.closest("a, button")) menu.close();
});
