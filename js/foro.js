import { crear } from "./datos.js";
import { pintarOndas } from "./arte.js";
import { usuarioActual, listarTemas, obtenerTema, crearTema, responder, borrarTema, borrarRespuesta } from "./comunidad.js";
import { crearFormulario, pedirCuenta, boton, botonBorrar, enlaceVolver, fechaHora } from "./piezas.js";

const CATEGORIAS = ["Preguntas", "Opinión", "Proyectos", "Presentaciones"];
pintarOndas(document.getElementById("arte-pagina"), "foro");
const zona = document.getElementById("contenido");
const titulo = document.getElementById("titulo");
const usuario = await usuarioActual();
const temaId = new URLSearchParams(location.search).get("tema");
let categoria = null;
let escribiendo = false;

const cuantas = (n) => (n === 1 ? "1 respuesta" : `${n} respuestas`);

async function mostrarLista() {
  const temas = await listarTemas();
  const visibles = temas.filter((t) => !categoria || t.categoria === categoria);

  const filtros = crear("div", { class: "filtros", role: "group", "aria-label": "Filtrar por categoría" },
    ...[null, ...CATEGORIAS].map((c) => {
      const b = boton(c ?? "Todo", () => { categoria = c; mostrarLista(); }, "");
      b.setAttribute("aria-pressed", String(c === categoria));
      return b;
    }));

  const nuevo = !escribiendo
    ? null
    : usuario
      ? crear("div", { class: "columna nuevo-tema" }, crearFormulario([
          { id: "titulo", etiqueta: "Título", max: 120, requerido: true },
          { id: "categoria", etiqueta: "Categoría", opciones: CATEGORIAS, requerido: true },
          { id: "texto", etiqueta: "¿Qué quieres contar o preguntar?", tipo: "textarea", max: 3000, requerido: true },
        ], "Publicar tema", async (datos) => {
          const tema = await crearTema(datos);
          location.href = `foro.html?tema=${tema.id}`;
        }))
      : pedirCuenta("Para abrir un tema necesitas una cuenta.");

  zona.replaceChildren(...[
    crear("div", { class: "controles" }, filtros,
      boton(escribiendo ? "Cancelar" : "Abrir un tema", () => {
        escribiendo = !escribiendo;
        mostrarLista().then(() => zona.querySelector(".nuevo-tema input")?.focus());
      }, escribiendo ? "boton-texto" : "boton")),
    nuevo,
    crear("ul", { class: "indice" }, ...(visibles.length
      ? visibles.map((t) => crear("li", {}, crear("a", { href: `foro.html?tema=${t.id}` },
          crear("span", { class: "indice-nombre" }, t.titulo),
          crear("span", { class: "indice-resumen" }, `${t.categoria}, ${cuantas(t.respuestas.length)}`),
          crear("span", { class: "indice-meta" }, crear("span", {}, t.autor), crear("span", {}, fechaHora(t.creado))))))
      : [crear("li", { class: "vacio" }, temas.length ? "No hay temas en esta categoría." : "Todavía no hay temas. Abre el primero.")])),
  ].filter(Boolean));
}

const mensaje = (m, borrar) => crear("article", { class: "mensaje" },
  crear("p", { class: "mensaje-autor" }, crear("strong", {}, m.autor), crear("span", {}, fechaHora(m.creado))),
  crear("div", {}, crear("p", { class: "texto-libre" }, m.texto),
    usuario?.id === m.autorId ? botonBorrar(borrar) : null));

async function mostrarTema() {
  const tema = await obtenerTema(temaId);
  if (!tema) {
    titulo.textContent = "No encontramos ese tema";
    zona.replaceChildren(crear("a", { class: "enlace", href: "foro.html" }, "Ir al foro"));
    return;
  }
  document.title = `${tema.titulo} | Foro cuántico`;
  titulo.textContent = tema.titulo;
  titulo.classList.add("titulo-tema");
  zona.replaceChildren(
    mensaje(tema, async () => { await borrarTema(tema.id); location.replace("foro.html"); }),
    crear("h2", {}, tema.respuestas.length ? cuantas(tema.respuestas.length) : "Sin respuestas todavía"),
    ...tema.respuestas.map((r) => mensaje(r, async () => { await borrarRespuesta(tema.id, r.id); mostrarTema(); })),
    crear("div", { class: "columna" }, usuario
      ? crearFormulario([{ id: "texto", etiqueta: "Tu respuesta", tipo: "textarea", max: 3000, requerido: true }], "Responder",
          async ({ texto }) => { await responder(tema.id, texto); await mostrarTema(); })
      : pedirCuenta("Para responder necesitas una cuenta.")),
    crear("p", { class: "volver-tema" }, enlaceVolver("foro.html")));
}

if (temaId) mostrarTema();
else mostrarLista();
