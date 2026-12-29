// Cuentas, publicaciones y foro.
// MODO DE PRUEBA: todo se guarda en este navegador (localStorage) y nadie más lo ve.
// Al conectar Supabase se reescribe solo este archivo, con las mismas funciones.
// Las contraseñas las debe manejar Supabase Auth: nunca guardarlas aquí.
const CLAVE = "cuantico-prueba";
const VACIO = { usuarios: [], sesion: null, publicaciones: [], temas: [] };

const leer = () => ({ ...VACIO, ...JSON.parse(localStorage.getItem(CLAVE) ?? "{}") });
const guardar = (datos) => localStorage.setItem(CLAVE, JSON.stringify(datos));
const nuevo = (usuario, extra) => ({
  id: crypto.randomUUID(), autorId: usuario.id, autor: usuario.nombre, creado: new Date().toISOString(), ...extra,
});

function conSesion(datos) {
  const usuario = datos.usuarios.find((u) => u.id === datos.sesion);
  if (!usuario) throw new Error("Necesitas entrar con tu cuenta.");
  return usuario;
}

/* Cuenta */
export async function usuarioActual() {
  const d = leer();
  return d.usuarios.find((u) => u.id === d.sesion) ?? null;
}

export async function entrar({ nombre, perfil }) {
  const d = leer();
  let usuario = d.usuarios.find((u) => u.nombre.toLowerCase() === nombre.toLowerCase());
  if (!usuario) {
    usuario = { id: crypto.randomUUID(), nombre, perfil };
    d.usuarios.push(usuario);
  }
  d.sesion = usuario.id;
  guardar(d);
  return usuario;
}

export async function salir() {
  guardar({ ...leer(), sesion: null });
}

/* Proyectos, oportunidades y eventos */
// Lo nuevo entra como "pendiente": solo lo ve quien lo escribió hasta que el equipo lo apruebe.
export async function publicar(tipo, contenido) {
  const d = leer();
  d.publicaciones.push(nuevo(conSesion(d), { tipo, estado: "pendiente", contenido }));
  guardar(d);
}

export async function listarPublicaciones(tipo) {
  const d = leer();
  return d.publicaciones
    .filter((p) => (!tipo || p.tipo === tipo) && (p.estado === "publicado" || p.autorId === d.sesion))
    .sort((a, b) => (a.contenido.fecha ?? "").localeCompare(b.contenido.fecha ?? "") || b.creado.localeCompare(a.creado));
}

export async function borrarPublicacion(id) {
  const d = leer();
  const yo = conSesion(d);
  d.publicaciones = d.publicaciones.filter((p) => p.id !== id || p.autorId !== yo.id);
  guardar(d);
}

/* Foro */
const ultimaActividad = (t) => t.respuestas.at(-1)?.creado ?? t.creado;

export async function listarTemas() {
  return leer().temas.sort((a, b) => ultimaActividad(b).localeCompare(ultimaActividad(a)));
}

export async function obtenerTema(id) {
  return leer().temas.find((t) => t.id === id) ?? null;
}

export async function crearTema({ titulo, categoria, texto }) {
  const d = leer();
  const tema = nuevo(conSesion(d), { titulo, categoria, texto, respuestas: [] });
  d.temas.push(tema);
  guardar(d);
  return tema;
}

export async function responder(temaId, texto) {
  const d = leer();
  const yo = conSesion(d);
  d.temas.find((t) => t.id === temaId).respuestas.push(nuevo(yo, { texto }));
  guardar(d);
}

export async function borrarTema(id) {
  const d = leer();
  const yo = conSesion(d);
  d.temas = d.temas.filter((t) => t.id !== id || t.autorId !== yo.id);
  guardar(d);
}

export async function borrarRespuesta(temaId, id) {
  const d = leer();
  const yo = conSesion(d);
  const tema = d.temas.find((t) => t.id === temaId);
  tema.respuestas = tema.respuestas.filter((r) => r.id !== id || r.autorId !== yo.id);
  guardar(d);
}
