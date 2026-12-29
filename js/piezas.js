// Piezas que comparten varias páginas: formularios, tarjetas, fechas y enlaces.
import { crear } from "./datos.js";
import { borrarPublicacion } from "./comunidad.js";

export const TIPOS = {
  proyecto: {
    nombre: "Proyecto", seccion: "proyectos",
    campos: [
      { id: "titulo", etiqueta: "Nombre del proyecto", max: 100, requerido: true },
      { id: "descripcion", etiqueta: "¿Qué busca lograr?", tipo: "textarea", max: 600, requerido: true },
      { id: "participantes", etiqueta: "¿Quiénes participan?", max: 200, requerido: true },
      { id: "enlace", etiqueta: "Enlace o fuente", tipo: "url", ayuda: "Una página donde se pueda verificar." },
    ],
  },
  oportunidad: {
    nombre: "Oportunidad", seccion: "oportunidades",
    campos: [
      { id: "titulo", etiqueta: "Nombre de la oportunidad", max: 100, requerido: true },
      { id: "clase", etiqueta: "Tipo", opciones: ["Beca", "Convocatoria", "Escuela", "Puesto de investigación"], requerido: true },
      { id: "fecha", etiqueta: "Fecha límite", tipo: "date", requerido: true },
      { id: "descripcion", etiqueta: "Requisitos", tipo: "textarea", max: 600, requerido: true },
      { id: "enlace", etiqueta: "Enlace para postular", tipo: "url", requerido: true },
    ],
  },
  evento: {
    nombre: "Evento", seccion: "eventos",
    campos: [
      { id: "titulo", etiqueta: "Nombre del evento", max: 100, requerido: true },
      { id: "fecha", etiqueta: "Fecha", tipo: "date", requerido: true },
      { id: "hora", etiqueta: "Hora", tipo: "time" },
      { id: "lugar", etiqueta: "Lugar", max: 150, requerido: true, ayuda: "Si es virtual, escribe Virtual." },
      { id: "organiza", etiqueta: "¿Quién organiza?", max: 150, requerido: true },
      { id: "descripcion", etiqueta: "¿De qué trata?", tipo: "textarea", max: 600, requerido: true },
      { id: "enlace", etiqueta: "Enlace de inscripción", tipo: "url" },
    ],
  },
};

export function enlaceSeguro(texto) {
  try {
    const u = new URL(texto);
    return ["https:", "http:"].includes(u.protocol) ? u : null;
  } catch {
    return null;
  }
}

export const fechaHora = (iso) =>
  new Date(iso).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" });

// "2027-03-05" se lee como fecha local, para que no se corra un día.
const fechaLocal = (texto) => new Date(`${texto}T00:00`);

export function boton(texto, alTocar, clase = "boton-texto") {
  const b = crear("button", { type: "button", class: clase }, texto);
  b.addEventListener("click", alTocar);
  return b;
}

// Pide un segundo toque antes de borrar.
export function botonBorrar(borrar) {
  const b = boton("Borrar", async () => {
    if (b.dataset.seguro) return borrar();
    b.dataset.seguro = "1";
    b.textContent = "¿Borrar? Toca otra vez";
    setTimeout(() => { delete b.dataset.seguro; b.textContent = "Borrar"; }, 4000);
  });
  return b;
}

export function crearFormulario(campos, textoBoton, alEnviar) {
  const error = crear("p", { class: "form-error", role: "alert" });
  const enviar = crear("button", { type: "submit", class: "boton" }, textoBoton);
  const form = crear("form", { class: "form" }, ...campos.map((c) => {
    const comunes = { id: `campo-${c.id}`, name: c.id, required: c.requerido ? "" : null, maxlength: c.max,
      "aria-describedby": c.ayuda ? `ayuda-${c.id}` : null, autocomplete: c.auto ?? "off" };
    const control = c.opciones
      ? crear("select", comunes, crear("option", { value: "" }, "Elige una opción"), ...c.opciones.map((o) => crear("option", {}, o)))
      : c.tipo === "textarea"
        ? crear("textarea", { ...comunes, rows: 5 })
        : crear("input", { ...comunes, type: c.tipo ?? "text", placeholder: c.tipo === "url" ? "https://" : null });
    return crear("div", { class: "campo" },
      crear("label", { for: comunes.id }, c.etiqueta, c.requerido ? null : crear("span", {}, " (opcional)")),
      control, c.ayuda ? crear("p", { id: `ayuda-${c.id}`, class: "ayuda" }, c.ayuda) : null);
  }), error, enviar);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    error.textContent = "";
    const datos = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
    const vacio = campos.find((c) => c.requerido && !datos[c.id]);
    const malEnlace = campos.find((c) => c.tipo === "url" && datos[c.id] && !enlaceSeguro(datos[c.id]));
    const mal = vacio ?? malEnlace;
    if (mal) {
      error.textContent = vacio ? `Completa "${mal.etiqueta}".` : "El enlace debe empezar con https://";
      form.elements[mal.id].focus();
      return;
    }
    enviar.disabled = true;
    try {
      await alEnviar(datos, form);
    } catch (err) {
      console.error(err);
      error.textContent = "No se pudo guardar. Tu texto sigue aquí: inténtalo otra vez.";
    } finally {
      enviar.disabled = false;
    }
  });
  return form;
}

export function tarjeta(p, usuario, alBorrar) {
  const c = p.contenido;
  const url = enlaceSeguro(c.enlace);
  const dia = c.fecha ? fechaLocal(c.fecha) : null;
  const detalles = {
    proyecto: [c.participantes],
    oportunidad: [c.clase],
    evento: [[c.lugar, c.hora].filter(Boolean).join(", "), `Organiza: ${c.organiza}`],
  }[p.tipo];
  return crear("article", { class: "tarjeta" },
    dia ? crear("p", { class: "tarjeta-fecha" },
      p.tipo === "oportunidad" ? crear("span", {}, "Hasta el ") : null,
      crear("strong", {}, dia.toLocaleDateString("es-PE", { day: "numeric", month: "long" })), crear("span", {}, ` ${dia.getFullYear()}`)) : null,
    crear("h3", {}, c.titulo),
    ...detalles.map((d) => crear("p", { class: "tarjeta-meta" }, d)),
    crear("p", { class: "texto-libre" }, c.descripcion),
    url ? crear("p", {}, crear("a", { class: "enlace", href: url.href, target: "_blank", rel: "noopener noreferrer nofollow" }, url.hostname.replace(/^www\./, ""))) : null,
    crear("p", { class: "tarjeta-pie" },
      p.estado === "publicado" ? `Publicado por ${p.autor}` : "Pendiente de revisión. Solo tú lo ves.",
      usuario?.id === p.autorId ? botonBorrar(async () => { await borrarPublicacion(p.id); alBorrar(); }) : null));
}

// Aviso para quien todavía no entró; después de entrar vuelve a la misma página.
export const pedirCuenta = (texto) => crear("div", { class: "pedir-cuenta" }, crear("p", {}, texto),
  crear("a", { class: "boton", href: `cuenta.html?volver=${encodeURIComponent(location.pathname.split("/").pop() + location.search)}` }, "Crear cuenta o entrar"));

// Regresa a la página anterior. Si alguien abrió el enlace directo, lleva a "respaldo".
export function enlaceVolver(respaldo) {
  const a = crear("a", { class: "enlace", href: respaldo }, "Volver");
  a.addEventListener("click", (e) => {
    const vieneDelSitio = document.referrer && new URL(document.referrer).origin === location.origin;
    if (vieneDelSitio && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  });
  return a;
}
