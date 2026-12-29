import { crear } from "./datos.js";
import { pintarOndas } from "./arte.js";
import { usuarioActual, publicar } from "./comunidad.js";
import { TIPOS, crearFormulario, pedirCuenta } from "./piezas.js";

pintarOndas(document.getElementById("arte-pagina"), "publicar");
const zona = document.getElementById("contenido");
const pedido = new URLSearchParams(location.search).get("tipo");
const tipo = Object.hasOwn(TIPOS, pedido ?? "") ? pedido : "proyecto";

const pestanas = crear("nav", { class: "filtros", "aria-label": "Qué quieres publicar" },
  ...Object.entries(TIPOS).map(([id, t]) =>
    crear("a", { href: `publicar.html?tipo=${id}`, "aria-current": id === tipo ? "page" : null }, t.nombre)));

zona.replaceChildren(crear("div", { class: "columna" }, pestanas,
  await usuarioActual()
    ? crearFormulario(TIPOS[tipo].campos, `Publicar ${TIPOS[tipo].nombre.toLowerCase()}`, async (datos) => {
        await publicar(tipo, datos);
        location.href = `index.html#${TIPOS[tipo].seccion}`;
      })
    : pedirCuenta("Para publicar necesitas una cuenta.")));
