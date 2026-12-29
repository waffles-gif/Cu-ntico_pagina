import { crear } from "./datos.js";
import { pintarOndas } from "./arte.js";
import { usuarioActual, entrar, salir, listarPublicaciones, listarTemas } from "./comunidad.js";
import { crearFormulario, tarjeta, boton } from "./piezas.js";

pintarOndas(document.getElementById("arte-pagina"), "cuenta");
const zona = document.getElementById("contenido");

// Solo se permite volver a páginas de este sitio.
const pedido = new URLSearchParams(location.search).get("volver") ?? "";
const volver = /^(foro|publicar|cuenta)\.html(\?[\w=&-]*)?$/.test(pedido) ? pedido : null;

async function mostrar() {
  const usuario = await usuarioActual();
  document.getElementById("titulo").textContent = usuario ? `Hola, ${usuario.nombre}` : "Tu cuenta";
  if (!usuario) {
    zona.replaceChildren(crear("div", { class: "columna" },
      crear("p", { class: "entrada" }, "Con tu cuenta puedes opinar en el foro y publicar proyectos, oportunidades y eventos."),
      crearFormulario([
        { id: "nombre", etiqueta: "Tu nombre", max: 60, requerido: true, auto: "name", ayuda: "Así te verán los demás." },
        { id: "perfil", etiqueta: "¿Qué te describe mejor?", opciones: ["Estudio", "Investigo o enseño", "Trabajo en una empresa", "Me interesa el tema"] },
      ], "Entrar", async (datos) => {
        await entrar(datos);
        if (volver) location.replace(volver);
        else mostrar();
      })));
    return;
  }
  const mias = (await listarPublicaciones()).filter((p) => p.autorId === usuario.id);
  const temas = (await listarTemas()).filter((t) => t.autorId === usuario.id);
  zona.replaceChildren(
    crear("div", { class: "acciones" },
      crear("a", { class: "boton", href: "publicar.html" }, "Publicar algo"),
      crear("a", { class: "enlace", href: "foro.html" }, "Ir al foro"),
      boton("Cerrar sesión", async () => { await salir(); mostrar(); })),
    crear("h2", {}, "Tus publicaciones"),
    mias.length ? crear("div", { class: "tarjetas" }, ...mias.map((p) => tarjeta(p, usuario, mostrar)))
      : crear("p", {}, "Todavía no publicaste nada."),
    crear("h2", {}, "Tus temas en el foro"),
    temas.length ? crear("ul", { class: "lista-simple" }, ...temas.map((t) =>
      crear("li", {}, crear("a", { class: "enlace", href: `foro.html?tema=${t.id}` }, t.titulo))))
      : crear("p", {}, "Todavía no abriste ningún tema."));
}
mostrar();
