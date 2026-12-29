// Todo lo interactivo de "¿Qué es lo cuántico?"
import { crear } from "./datos.js";

const $ = (id) => document.getElementById(id);
const quieto = matchMedia("(prefers-reduced-motion: reduce)");
const alAzar = () => (Math.random() < 0.5 ? 0 : 1);

/* 1. Cúbit gigante: un clic en cualquier parte lo mide */
const cubit = $("cubit");
const historial = [];

cubit.addEventListener("pointermove", (e) => {
  const caja = cubit.getBoundingClientRect();
  cubit.style.setProperty("--x", ((e.clientX - caja.left) / caja.width - 0.5).toFixed(3));
  cubit.style.setProperty("--y", ((e.clientY - caja.top) / caja.height - 0.5).toFixed(3));
});

cubit.addEventListener("click", () => {
  if (cubit.dataset.valor) {
    delete cubit.dataset.valor;
    $("cubit-texto").textContent = "Es 0 y 1 a la vez. Hasta que lo miras.";
    $("cubit-boton").textContent = "Mirar";
    return;
  }
  const valor = alAzar();
  historial.push(valor);
  cubit.dataset.valor = valor;
  $("cubit-texto").textContent = `Lo miraste y se volvió ${valor}. Nadie podía saberlo antes.`;
  $("cubit-boton").textContent = "Empezar de nuevo";
  $("cubit-historial").textContent = `Tus resultados: ${historial.slice(-12).join(" ")}`;
});

/* 2. Superposición: la moneda */
const moneda = $("moneda");
moneda.addEventListener("click", () => {
  if (moneda.dataset.lado) {
    delete moneda.dataset.lado;
    $("moneda-texto").textContent = "Mientras gira, no es cara ni cruz. Tócala.";
    return;
  }
  moneda.dataset.lado = alAzar() ? "cara" : "cruz";
  $("moneda-texto").textContent = `Salió ${moneda.dataset.lado}. Tócala para que vuelva a girar.`;
});

/* 3. Entrelazamiento: tocas un nodo y el otro sale al revés */
const par = $("par");
const nodos = [...par.querySelectorAll("button")];
let espera = 0;
nodos.forEach((nodo, i) => nodo.addEventListener("click", () => {
  clearTimeout(espera);
  const arriba = alAzar();
  const flecha = (v) => (v ? "↑" : "↓");
  nodo.textContent = flecha(arriba);
  nodos[1 - i].textContent = flecha(1 - arriba);
  delete par.dataset.medido;
  void par.offsetWidth; // reinicia la animación
  par.dataset.medido = i;
  $("par-texto").textContent = `Tocaste una y salió ${flecha(arriba)}. La otra salió ${flecha(1 - arriba)}. Siempre al revés.`;
  espera = setTimeout(() => {
    delete par.dataset.medido;
    nodos.forEach((n) => { n.textContent = "?"; });
  }, 3500);
}));

/* 4. Interferencia: dos ondas que se suman o se cancelan */
const lienzo = $("ondas");
const distancia = $("distancia");
const ctx = lienzo.getContext("2d");
const W = (lienzo.width = 150), H = (lienzo.height = 150);
const imagen = ctx.createImageData(W, H);

function dibujarOndas(ms) {
  const t = quieto.matches ? 0 : ms * 0.005;
  const d = (distancia.value / 100) * W * 0.42;
  for (let y = 0, p = 0; y < H; y++) {
    for (let x = 0; x < W; x++, p += 4) {
      const dy = y - H / 2;
      const r1 = Math.hypot(x - W / 2 + d, dy), r2 = Math.hypot(x - W / 2 - d, dy);
      const v = (Math.sin(r1 * 0.55 - t) + Math.sin(r2 * 0.55 - t)) / 2;
      const k = v > 0 ? v : 0;
      // de ciruela a coral y crema
      imagen.data[p] = 52 + k * 200;
      imagen.data[p + 1] = 28 + k * k * 190;
      imagen.data[p + 2] = 60 + k * k * 140;
      imagen.data[p + 3] = 255;
    }
  }
  ctx.putImageData(imagen, 0, 0);
}

let ondasVisibles = false, cuadro = 0;
function ciclo(ms) {
  cuadro = 0;
  dibujarOndas(ms);
  if (ondasVisibles && !quieto.matches) cuadro = requestAnimationFrame(ciclo);
}
const pedir = () => { if (!cuadro) cuadro = requestAnimationFrame(ciclo); };
new IntersectionObserver(([e]) => { ondasVisibles = e.isIntersecting; if (ondasVisibles) pedir(); }).observe(lienzo);
distancia.addEventListener("input", pedir);
lienzo.addEventListener("pointermove", (e) => {
  const caja = lienzo.getBoundingClientRect();
  distancia.value = Math.abs((e.clientX - caja.left) / caja.width - 0.5) * 200;
  pedir();
});

/* 5. Mito o verdad. Para agregar cartas, suma líneas aquí. */
const CARTAS = [
  ["Una computadora cuántica es solo una PC más rápida.", false, "Sirve para ciertos problemas, como simular moléculas. Para ver videos o escribir, la tuya es mejor."],
  ["Sin física cuántica no existiría tu celular.", true, "Sus chips se diseñan entendiendo cómo se comportan los electrones dentro del silicio."],
  ["El entrelazamiento permite enviar mensajes más rápido que la luz.", false, "Los resultados están relacionados, pero salen al azar. No se puede escribir un mensaje con eso."],
  ["Ya hay computadoras cuánticas funcionando.", true, "Algunas hasta se usan por internet, aunque todavía cometen muchos errores."],
  ["La física cuántica prueba que puedes cambiar la realidad con la mente.", false, "Medir es usar un aparato que interactúa con la partícula. Los deseos no cambian el resultado."],
  ["Algunos chips cuánticos trabajan a más frío que el espacio.", true, "Los superconductores funcionan a centésimas de grado del cero absoluto."],
];
const mazo = $("mazo");
let turno = 0, aciertos = 0;

function mostrarCarta() {
  if (turno === CARTAS.length) {
    const otra = crear("button", { type: "button", class: "boton-carta" }, "Jugar otra vez");
    otra.addEventListener("click", () => { turno = 0; aciertos = 0; mostrarCarta(); });
    mazo.replaceChildren(crear("div", { class: "carta final" },
      crear("p", { class: "carta-numero" }, "Terminaste"),
      crear("p", { class: "carta-frase" }, `Acertaste ${aciertos} de ${CARTAS.length}`), otra));
    return;
  }
  const [frase, esVerdad, explicacion] = CARTAS[turno];
  const carta = crear("div", { class: "carta" });
  const acciones = crear("div", { class: "carta-acciones" });
  const pie = crear("p", { class: "carta-explicacion" }, "Arrastra la carta o usa los botones.");
  let respondida = false;

  function responder(dijoVerdad) {
    if (respondida) return;
    respondida = true;
    const bien = dijoVerdad === esVerdad;
    if (bien) aciertos++;
    carta.style.transform = "";
    carta.dataset.resultado = esVerdad ? "verdad" : "mito";
    numero.textContent = bien ? "Acertaste" : "No esta vez";
    titulo.textContent = esVerdad ? "Verdad" : "Mito";
    pie.replaceChildren(crear("q", {}, frase), explicacion);
    const sigue = crear("button", { type: "button", class: "boton-carta" }, turno + 1 === CARTAS.length ? "Ver resultado" : "Siguiente");
    sigue.addEventListener("click", () => {
      turno++;
      mostrarCarta();
      mazo.querySelector("button").focus({ preventScroll: true });
    });
    acciones.replaceChildren(sigue);
    sigue.focus({ preventScroll: true });
  }

  const numero = crear("p", { class: "carta-numero" }, `${turno + 1} de ${CARTAS.length}`);
  const titulo = crear("p", { class: "carta-frase" }, frase);
  for (const [texto, valor] of [["Mito", false], ["Verdad", true]]) {
    const b = crear("button", { type: "button", class: "boton-carta" }, texto);
    b.addEventListener("click", () => responder(valor));
    acciones.append(b);
  }
  carta.append(numero, titulo, pie, acciones);

  // Arrastrar: izquierda es mito, derecha es verdad.
  let inicio = null;
  carta.addEventListener("pointerdown", (e) => {
    if (respondida || e.target.closest("button")) return;
    inicio = e.clientX;
    carta.setPointerCapture(e.pointerId);
  });
  carta.addEventListener("pointermove", (e) => {
    if (inicio === null) return;
    const dx = e.clientX - inicio;
    carta.style.transform = `translateX(${dx}px) rotate(${dx / 28}deg)`;
    carta.dataset.hacia = dx < -40 ? "mito" : dx > 40 ? "verdad" : "";
  });
  const soltar = (e) => {
    if (inicio === null) return;
    const dx = e.clientX - inicio;
    inicio = null;
    carta.dataset.hacia = "";
    carta.style.transform = "";
    if (e.type === "pointerup" && Math.abs(dx) > 90) responder(dx > 0);
  };
  carta.addEventListener("pointerup", soltar);
  carta.addEventListener("pointercancel", soltar);
  mazo.replaceChildren(carta);
}
mostrarCarta();
