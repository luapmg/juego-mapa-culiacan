// Portada del juego: todo se dibuja con código, sin imágenes
const portada = (() => {
const { azar, nitidez, lienzo, medir, escribir, gastar, placa, zombi } = dibujo;
const caja = document.getElementById("portada"), cv = document.getElementById("escena"), g = cv.getContext("2d");
let visible = false, turno, apagar;
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
let W, H, R, ancha, cx, suelo, fondo, titulo, tx, ty;
function hacerTitulo(ancho) {
  const e1 = ancho / medir("ZOMBIS"), a1 = e1 * 10 * 1.12, e2 = ancho / medir("EN CULIACÁN"), a2 = e2 * 10, sep = a2 * 0.36;
  const alto = a1 + sep + a2;
  const [c, k] = lienzo(ancho + 20, alto + 30), [m, l] = lienzo(ancho + 20, alto + 30);
  const grad = l.createLinearGradient(0, 10, 0, 10 + a1);
  grad.addColorStop(0, "#ffcf5a"); grad.addColorStop(0.5, "#fca311"); grad.addColorStop(1, "#c9340a");
  l.save(); l.translate(10, 10); l.scale(1, 1.12); escribir(l, "ZOMBIS", 0, 0, e1 * 10, "#fff"); l.restore();
  // Escurridos bajo ZOMBIS, cortos para no tapar la segunda línea
  const a = azar(77); l.fillStyle = "#fff";
  for (const p of [0.05, 0.12, 0.3, 0.45, 0.49, 0.67, 0.93]) {
    const w = e1 * (0.28 + a() * 0.3), h = sep * (0.35 + a() * 0.6);
    l.beginPath(); l.roundRect(10 + ancho * p, 8 + a1, w, h, w / 2); l.fill();
  }
  gastar(l, 10, 10, ancho, a1, 230, e1 * 0.8, 9);
  l.globalCompositeOperation = "source-in"; l.fillStyle = grad; l.fillRect(0, 0, ancho + 20, 12 + a1 + sep);
  const [m2, l2] = lienzo(ancho + 20, alto + 30);
  escribir(l2, "EN CULIACÁN", 10, 10 + a1 + sep, a2, "#fff0c9");
  gastar(l2, 10, 10 + a1 + sep, ancho, a2, 150, e2 * 0.75, 21);
  k.shadowColor = "#05090ee6"; k.shadowOffsetY = 4 * R; k.shadowBlur = 5 * R;
  for (const q of [m, m2]) k.drawImage(q, 0, 0, ancho + 20, alto + 30);
  return { c, w: ancho + 20, h: alto + 30 };
}

/* Escena fija: cielo, luna, ciudad y catedral */
function palma(k, x, y, h, inclina, color) {
  k.save(); k.strokeStyle = k.fillStyle = color; k.lineCap = "round";
  const px = x + inclina, py = y - h;
  k.lineWidth = h * 0.035; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x, y - h * 0.6, px, py); k.stroke();
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI + (i / 8) * Math.PI * 1.0, l = h * (0.3 + 0.05 * Math.sin(i * 2.3)), ex = px + Math.cos(a) * l * 1.05, ey = py + Math.sin(a) * l * 0.55 + l * 0.42;
    const mx = px + Math.cos(a) * l * 0.6, my = py + Math.sin(a) * l * 0.95 - l * 0.12;
    k.beginPath(); k.moveTo(px, py); k.quadraticCurveTo(mx, my, ex, ey); k.quadraticCurveTo(mx, my + l * 0.3, px, py + l * 0.04); k.fill();
  }
  k.restore();
}
function hacerFondo() {
  const [c, k] = lienzo(W, H), a = azar(5);
  // La catedral cabe siempre entre el título y el suelo
  const u = Math.max(W * 0.25, Math.min(W, H * 0.62, ancha ? 1e9 : (suelo - ty - titulo.h + 14) / 0.86));
  const cielo = k.createLinearGradient(0, 0, 0, suelo);
  for (const [p, q] of [[0, "#07131a"], [0.4, "#113036"], [0.72, "#5b4a2c"], [1, "#c2601c"]]) cielo.addColorStop(p, q);
  k.fillStyle = cielo; k.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { k.fillStyle = `rgba(255,240,200,${a() * 0.55})`; k.fillRect(a() * W, a() * suelo * 0.5, 1.4, 1.4); }
  const ly = suelo - u * 0.62, lr = u * 0.36, halo = k.createRadialGradient(cx, ly, lr * 0.8, cx, ly, lr * 2.3);
  halo.addColorStop(0, "#ffca6a88"); halo.addColorStop(1, "#ffca6a00"); k.fillStyle = halo; k.fillRect(0, 0, W, suelo);
  const luna = k.createRadialGradient(cx - lr * 0.3, ly - lr * 0.3, 0, cx, ly, lr);
  luna.addColorStop(0, "#fff1c4"); luna.addColorStop(1, "#f0b04f");
  k.fillStyle = luna; k.beginPath(); k.arc(cx, ly, lr, 0, 7); k.fill();
  k.fillStyle = "#c98a3a40"; for (const [x, y, r] of [[-.4, -.35, .17], [.3, -.55, .11], [.5, -.05, .15], [-.1, -.7, .08], [-.6, .1, .1]]) { k.beginPath(); k.arc(cx + x * lr, ly + y * lr, r * lr, 0, 7); k.fill(); }
  // Casas del centro, con sus tinacos en la azotea
  for (const [color, base, var_] of [["#4b3a26", 0.2, 0.13], ["#1b2a30", 0.12, 0.1]])
    for (let x = -20; x < W + 20; ) {
      const w = u * (0.09 + a() * 0.1), h = u * (base + a() * var_);
      k.fillStyle = color; k.fillRect(x, suelo - h, w + 1, h + 2);
      if (a() < 0.5) { const t = u * 0.026; k.beginPath(); k.roundRect(x + w * 0.3, suelo - h - t * 1.7, t * 1.5, t * 1.8, t * 0.4); k.fill(); }
      if (base < 0.15 && a() < 0.45) { k.fillStyle = "#e2902c"; k.fillRect(x + w * 0.35, suelo - h * 0.7, u * 0.016, u * 0.024); }
      x += w;
    }
  k.save(); k.translate(cx - u * 0.03, suelo + 1); k.scale(u * 0.0087, u * 0.0087); dibujo.catedral(k, dibujo.NOCHE); k.restore();
  palma(k, cx - u * 0.47, suelo, u * 0.52, -u * 0.03, "#0a131b"); palma(k, cx + u * 0.49, suelo, u * 0.43, u * 0.03, "#0a131b");
  // Postes y cables de luz
  k.strokeStyle = "#0a131b"; k.lineWidth = Math.max(1, u * 0.0035);
  const postes = [cx - u * 1.25, cx - u * 0.6, cx + u * 0.62, cx + u * 1.3], py = suelo - u * 0.36;
  for (let i = 1; i < postes.length; i++) if (i !== 2) for (let j = 0; j < 3; j++) { k.beginPath(); k.moveTo(postes[i - 1], py + j * u * 0.022); k.quadraticCurveTo((postes[i - 1] + postes[i]) / 2, py + u * (0.07 + j * 0.026), postes[i], py + j * u * 0.022); k.stroke(); }
  const tierra = k.createLinearGradient(0, suelo, 0, H);
  tierra.addColorStop(0, "#33261a"); tierra.addColorStop(0.18, "#141a1c"); tierra.addColorStop(1, "#070d14");
  k.fillStyle = tierra; k.fillRect(0, suelo, W, H - suelo);
  return c;
}

let horda = [];
function medidas() {
  R = nitidez(); W = innerWidth; H = innerHeight;
  cv.width = W * R; cv.height = H * R;
  ancha = W > H; cx = ancha ? W * 0.72 : W / 2; suelo = ancha ? H * 0.8 : Math.min(H * 0.69, document.getElementById("menu").offsetTop - H * 0.075); // los zombis quedan arriba de los botones
  const at = ancha ? Math.min(W * 0.42, H * 0.95) : Math.min(W * 0.88, H * 0.52);
  titulo = hacerTitulo(at); tx = ancha ? W * 0.05 - 10 : W / 2 - titulo.w / 2; ty = H * (ancha ? 0.09 : 0.055);
  fondo = hacerFondo();
  const u = Math.min(W, H * 0.62), a = azar(31);
  horda = [];
  // De atrás para adelante: cada fila es más grande y está más abajo
  for (const [n, alto, baja] of [[7, 0.15, 0.015], [5, 0.24, 0.05], [3, 0.36, 0.09]])
    for (let i = 0; i < n; i++)
      horda.push({ x: ((i + 0.25 + a() * 0.5) / n) * (W + 120) - 60, y: suelo + u * baja + a() * u * 0.012, h: u * alto * (0.92 + a() * 0.16), d: a() < 0.72 ? 1 : -1, f: a() * 6, v: 0.7 + a() * 0.5, tipo: Math.floor(a() * 3) });
  // Botones, con las mismas letras
  for (const b of document.querySelectorAll("#menu button[data-texto]")) if (b.clientWidth) placa(b, b.dataset.texto, "hueca" in b.dataset);
}
function cuadro(ms) {
  if (!visible) return;
  const t = quieto ? 2 : ms / 1000;
  g.setTransform(R, 0, 0, R, 0, 0);
  g.drawImage(fondo, 0, 0, W, H);
  const niebla = (y, alto, v, op) => {
    for (let i = 0; i < 4; i++) {
      const an = W * 0.9 + 200, x = ((((i * an) / 2.2 + t * v) % (W + an)) + W + an) % (W + an) - an / 2;
      g.save(); g.translate(x, y); g.scale(an / 2, alto);
      const n = g.createRadialGradient(0, 0, 0, 0, 0, 1); n.addColorStop(0, `rgba(226,170,96,${op})`); n.addColorStop(1, "rgba(226,170,96,0)");
      g.fillStyle = n; g.fillRect(-1, -1, 2, 2); g.restore();
    }
  };
  niebla(suelo - H * 0.03, H * 0.07, 9, 0.3);
  horda.forEach((z, i) => {
    if (i === 7 || i === 12) niebla(suelo + H * 0.015, H * 0.045, i === 7 ? -13 : 17, 0.2);
    const an = W + 160, x = (((z.x + 80 + z.d * t * z.h * 0.075 * z.v) % an) + an) % an - 80;
    zombi(g, cx, x, z.y, z.h, z.d, z.f + t * 1.9 * z.v, z.tipo);
  });
  // Se oscurece hacia abajo para que resalten los botones
  if (!ancha) { const s = g.createLinearGradient(0, suelo + H * 0.03, 0, suelo + H * 0.12); s.addColorStop(0, "#070d1400"); s.addColorStop(1, "#070d14"); g.fillStyle = s; g.fillRect(0, suelo + H * 0.03, W, H); }
  for (let i = 0; i < 22; i++) { // chispas
    const y = suelo - ((i * 97 + t * (14 + (i % 5) * 6)) % (suelo * 0.8)), x = (i * 137.5 + Math.sin(t * 0.8 + i) * 14) % W;
    g.fillStyle = `rgba(255,150,40,${0.25 + 0.4 * Math.abs(Math.sin(t * 2 + i))})`; g.fillRect(x, y, 1.8, 1.8);
  }
  g.drawImage(titulo.c, tx, ty, titulo.w, titulo.h);
  if (!quieto) turno = requestAnimationFrame(cuadro);
}
addEventListener("resize", () => {
  if (!visible) return;
  medidas();
  if (quieto) cuadro(0);
});
return {
  mostrar() {
    clearTimeout(apagar);
    cancelAnimationFrame(turno);
    visible = true;
    caja.hidden = false;
    caja.classList.remove("fuera");
    medidas();
    turno = requestAnimationFrame(cuadro);
  },
  // Deja de dibujarse para no gastar batería y se desvanece
  ocultar() {
    visible = false;
    caja.classList.add("fuera");
    apagar = setTimeout(() => (caja.hidden = true), 450);
  },
  redibujar: medidas,
  get visible() {
    return visible;
  },
};
})();
