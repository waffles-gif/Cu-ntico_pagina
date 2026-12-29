// Ondas generativas inspiradas en la portada del PDF.
// La misma semilla siempre da el mismo dibujo: cada actor tiene el suyo.
function azar(semilla) {
  let h = 2166136261;
  for (const c of semilla) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), h | 1);
    h ^= h + Math.imul(h ^ (h >>> 7), h | 61);
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
  };
}

const COLORES = ["236,222,205", "226,122,92", "176,146,180", "240,164,130"];

export function pintarOndas(canvas, semilla) {
  const ctx = canvas.getContext("2d");
  const r = azar(semilla);
  const cintas = Array.from({ length: 5 }, (_, i) => ({
    base: 0.2 + i * 0.17 + (r() - 0.5) * 0.08,
    amp: 0.06 + r() * 0.07,
    largo: 0.8 + r() * 0.8,
    fase: r() * 6.28,
    giro: 1.1 + r() * 1.1,
    faseGiro: r() * 6.28,
    ancho: 0.07 + r() * 0.07,
    color: COLORES[i % COLORES.length],
  }));
  const nodos = cintas.flatMap((c) =>
    [0, 1].map((k) => ({
      c,
      x: 0.3 + k * 0.36 + r() * 0.26,
      ramas: Array.from({ length: 9 }, () => ({ a: r() * 6.28, l: 0.04 + r() * 0.1, d: (r() - 0.5) * 0.8 })),
    })));
  let w = 0, h = 0;

  const centro = (c, x, t) =>
    (c.base + (0.5 - x) * 0.34 + Math.sin(x * 6.28 * c.largo + c.fase + t) * c.amp) * h;

  function dibujar(ms) {
    const t = ms * 0.00009;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineWidth = 0.7;
    const lineas = w < 700 ? 22 : 34;
    for (const c of cintas) {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, `rgba(${c.color},0)`);
      g.addColorStop(0.35, `rgba(${c.color},.14)`);
      g.addColorStop(1, `rgba(${c.color},.42)`);
      ctx.strokeStyle = g;
      for (let i = 0; i < lineas; i++) {
        const u = (i / (lineas - 1)) * 2 - 1;
        ctx.beginPath();
        for (let p = 0; p <= 90; p++) {
          const x = p / 90;
          const torsion = Math.sin(x * 6.28 * c.giro + c.faseGiro - t * 1.4 + u * 0.55);
          const y = centro(c, x, t) + u * torsion * c.ancho * h;
          p ? ctx.lineTo(x * w, y) : ctx.moveTo(0, y);
        }
        ctx.stroke();
      }
    }
    const lado = Math.min(w, h);
    for (const n of nodos) {
      const x = n.x * w, y = centro(n.c, n.x, t);
      ctx.strokeStyle = "rgba(240,190,160,.38)";
      ctx.fillStyle = "rgba(250,224,200,.85)";
      for (const b of n.ramas) {
        const px = x + Math.cos(b.a) * b.l * lado, py = y + Math.sin(b.a) * b.l * lado;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + Math.cos(b.a + b.d) * b.l * lado * 0.6, y + Math.sin(b.a + b.d) * b.l * lado * 0.6, px, py);
        ctx.stroke();
        ctx.beginPath(); ctx.arc(px, py, 1.5, 0, 7); ctx.fill();
      }
      const brillo = ctx.createRadialGradient(x, y, 0, x, y, 24);
      brillo.addColorStop(0, "rgba(255,226,200,.95)");
      brillo.addColorStop(0.16, "rgba(240,130,95,.6)");
      brillo.addColorStop(1, "rgba(240,130,95,0)");
      ctx.fillStyle = brillo;
      ctx.beginPath(); ctx.arc(x, y, 24, 0, 7); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true, cuadro = 0, ultimo = 0;
  function ciclo(ms) {
    cuadro = 0;
    if (ms - ultimo > 32) { dibujar(ms); ultimo = ms; }
    pedir();
  }
  function pedir() {
    if (visible && !quieto.matches && !cuadro) cuadro = requestAnimationFrame(ciclo);
  }
  new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dibujar(performance.now());
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; pedir(); }).observe(canvas);
  quieto.addEventListener("change", pedir);
}
