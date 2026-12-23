// Portada del juego: todo se dibuja con código, sin imágenes
const portada = (() => {
const caja = document.getElementById("portada"), cv = document.getElementById("escena"), g = cv.getContext("2d");
let visible = false;
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
let W, H, R, ancha, cx, suelo, fondo, titulo, tx, ty;
// Azar con semilla: el dibujo sale igual siempre
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const lienzo = (w, h) => {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * R); c.height = Math.ceil(h * R);
  const k = c.getContext("2d"); k.scale(R, R); return [c, k];
};

/* Letras propias, sobre una altura de 10: "p" son rellenos y "t" son trazos gruesos */
const LETRAS = {
  Z: { w: 6, p: [[0,0,6,0,6,2.4,2.8,7.8,6,7.8,6,10,0,10,0,7.6,3.2,2.2,0,2.2]] },
  M: { w: 8, p: [[0,10,0,0,2.4,0,4,3.8,5.6,0,8,0,8,10,5.8,10,5.8,4.4,4,8,2.2,4.4,2.2,10]] },
  N: { w: 6.3, p: [[0,10,0,0,2.1,0,4.2,5.2,4.2,0,6.3,0,6.3,10,4.2,10,2.1,4.8,2.1,10]] },
  O: { w: 6, t: [[2.1,1.1,3.9,1.1,4.9,2.1,4.9,7.9,3.9,8.9,2.1,8.9,1.1,7.9,1.1,2.1,2.1,1.1,3.9,1.1]] },
  C: { w: 6, t: [[4.9,3.5,4.9,2.1,3.9,1.1,2.1,1.1,1.1,2.1,1.1,7.9,2.1,8.9,3.9,8.9,4.9,7.9,4.9,6.5]] },
  G: { w: 6, t: [[4.9,3.3,4.9,2.1,3.9,1.1,2.1,1.1,1.1,2.1,1.1,7.9,2.1,8.9,3.9,8.9,4.9,7.9,4.9,5.6,3.1,5.6]] },
  U: { w: 6, t: [[1.1,0,1.1,7.9,2.1,8.9,3.9,8.9,4.9,7.9,4.9,0]] },
  J: { w: 5.8, t: [[4.7,0,4.7,7.9,3.7,8.9,2.1,8.9,1.1,7.9,1.1,6.4]] },
  I: { w: 2.2, t: [[1.1,0,1.1,10]] },
  L: { w: 5.2, t: [[1.1,0,1.1,8.9,5.2,8.9]] },
  E: { w: 5.4, t: [[5.4,1.1,1.1,1.1,1.1,8.9,5.4,8.9],[1.1,5,4.8,5]] },
  S: { w: 6, t: [[4.9,3.3,4.9,2.1,3.9,1.1,2.1,1.1,1.1,2.1,1.1,4,2.1,5,3.9,5,4.9,6,4.9,7.9,3.9,8.9,2.1,8.9,1.1,7.9,1.1,6.7]] },
  B: { w: 6, t: [[3.9,5,1.1,5,1.1,1.1,3.7,1.1,4.7,2.1,4.7,4.1,3.8,5,4.9,6,4.9,7.9,3.9,8.9,1.1,8.9,1.1,4]] },
  D: { w: 6, t: [[3.9,1.1,1.1,1.1,1.1,8.9,3.9,8.9,4.9,7.9,4.9,2.1,3.9,1.1,1.1,1.1]] },
  P: { w: 5.9, t: [[1.1,10,1.1,1.1,3.8,1.1,4.8,2.1,4.8,4.9,3.8,5.9,1.1,5.9]] },
  R: { w: 6, t: [[1.1,10,1.1,1.1,3.8,1.1,4.8,2.1,4.8,4.5,3.8,5.5,1.1,5.5],[3.4,5.5,4.9,7,4.9,10]] },
  A: { w: 6, t: [[1.1,10,1.1,2.1,2.1,1.1,3.9,1.1,4.9,2.1,4.9,10],[1.1,6.3,4.9,6.3]] },
  " ": { w: 2.6 },
};
LETRAS["Á"] = { ...LETRAS.A, p: [[2.4,-.6,3.6,-2.3,5.3,-2.3,3.9,-.6]] };
const medir = (s) => [...s].reduce((n, l) => n + LETRAS[l].w + 0.9, -0.9);
function escribir(k, s, x, y, alto, color) {
  const e = alto / 10;
  k.save(); k.translate(x, y); k.scale(e, e);
  k.fillStyle = k.strokeStyle = color; k.lineWidth = 2.2; k.miterLimit = 3;
  for (const l of s) {
    const o = LETRAS[l];
    for (const [q, trazo] of [...(o.p || []).map((q) => [q, 0]), ...(o.t || []).map((q) => [q, 1])]) {
      k.beginPath();
      for (let i = 0; i < q.length; i += 2) k[i ? "lineTo" : "moveTo"](q[i], q[i + 1]);
      trazo ? k.stroke() : k.fill();
    }
    k.translate(o.w + 0.9, 0);
  }
  k.restore();
}
// Quita pedacitos: así se ven gastadas las letras y los botones
function gastar(k, x, y, w, h, n, tam, semilla) {
  const a = azar(semilla);
  k.save(); k.globalCompositeOperation = "destination-out";
  for (let i = 0; i < n; i++) {
    const px = x + a() * w, py = y + (1 - a() * a()) * h, r = tam * (0.15 + a() * a() * a());
    k.beginPath();
    for (let j = 0, giro = a() * 6; j < 6; j++) {
      const d = r * (0.5 + a());
      k.lineTo(px + Math.cos(giro + j) * d * 1.5, py + Math.sin(giro + j) * d);
    }
    k.fill();
  }
  k.restore();
}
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
function catedral(k, x, y, e) {
  k.save(); k.translate(x, y); k.scale(e, e);
  const caja = (a, b, w, h) => k.fillRect(a, -b - h, w, h);
  const cupula = (x, y, r, alto) => {
    k.beginPath(); k.ellipse(x, -y, r, alto, 0, Math.PI, 0); k.fill();
    caja(x - r * 0.22, y + alto - 0.6, r * 0.44, r * 0.45);
    const c = y + alto + r * 0.4; caja(x - 0.4, c, 0.8, 7); caja(x - 1.9, c + 4, 3.8, 0.8);
  };
  k.fillStyle = "#101c25"; // cúpula del fondo
  caja(-14, 48, 28, 16); cupula(0, 64, 13, 14);
  k.fillStyle = "#0a131b";
  for (const s of [-1, 1]) {
    const t = s * 33;
    caja(t - 11, 0, 22, 52); caja(t - 12.5, 51, 25, 2.5);
    caja(t - 9, 53, 18, 20); caja(t - 10.5, 72, 21, 2);
    caja(t - 6.5, 74, 13, 10); caja(t - 7.6, 83, 15.2, 1.6); cupula(t, 84.4, 6.2, 7.5);
  }
  caja(-23, 0, 46, 48); caja(-24, 47, 48, 2.2);
  k.beginPath(); k.moveTo(-17, -49); k.lineTo(0, -60); k.lineTo(17, -49); k.fill();
  const arco = (x, y, w, h, c) => { k.fillStyle = c; k.beginPath(); k.moveTo(x - w / 2, -y); k.lineTo(x - w / 2, -y - h + w / 2); k.arc(x, -y - h + w / 2, w / 2, Math.PI, 0); k.lineTo(x + w / 2, -y); k.fill(); };
  for (const s of [-1, 1]) {
    for (const d of [-4.2, 4.2]) arco(s * 33 + d, 56, 4.6, 13, "#e8b25a"); // la luna pasa por los campanarios
    arco(s * 33, 76, 4.4, 6.5, "#e8b25a");
    arco(s * 33, 24, 6, 13, "#16262f"); arco(s * 33, 4, 7, 14, "#16262f");
  }
  arco(0, 0, 11, 23, "#d9480f"); arco(0, 0, 7.5, 18, "#ffb52e");
  for (const s of [-1, 1]) arco(s * 14.5, 0, 6, 14, "#16262f");
  k.fillStyle = "#16262f"; k.beginPath(); k.arc(0, -35, 5, 0, 7); k.fill();
  k.fillStyle = "#e2761b"; k.beginPath(); k.arc(0, -35, 3.4, 0, 7); k.fill();
  k.restore();
}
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
  const u = Math.min(W, H * 0.62, ancha ? 1e9 : (suelo - ty - titulo.h + 14) / 0.86);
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
  catedral(k, cx, suelo + 1, u * 0.0083);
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

/* Zombi de perfil: d = hacia dónde camina, f = momento del paso, tipo = postura */
function zombi(x, y, h, d, f, tipo) {
  const e = h / 100, paso = Math.sin(f), cabeceo = Math.sin(f * 2) * 1.2;
  const figura = (color, dx) => {
    g.save(); g.translate(x + dx, y); g.scale(d * e, e);
    g.strokeStyle = g.fillStyle = color; g.lineCap = g.lineJoin = "round";
    const linea = (w, ...q) => { g.lineWidth = w; g.beginPath(); for (let i = 0; i < q.length; i += 2) g[i ? "lineTo" : "moveTo"](q[i], q[i + 1]); g.stroke(); };
    // Piernas: una da el paso y la otra arrastra
    linea(9, -2, -46, 5 + paso * 9, -25, 1 + paso * 15, -3); linea(6, 1 + paso * 15, -3, 8 + paso * 15, -2.5);
    linea(9, -3, -46, -4 - paso * 7, -24, -9 - paso * 12, -3); linea(6, -9 - paso * 12, -3, -2 - paso * 12, -2.5);
    g.translate(0, cabeceo);
    // Torso encorvado con la camisa rota
    g.beginPath(); for (const [a, b] of [[-10,-42],[-9,-62],[-5,-77],[4,-82],[13,-77],[12,-60],[8,-46],[10,-37],[5,-41],[2,-34],[-2,-41],[-7,-35],[-12,-31]]) g.lineTo(a, b); g.closePath(); g.fill();
    linea(5, 4, -80, 11, -87);
    // Cabeza ladeada, quijada caída y pelo tieso
    g.save(); g.translate(14, -91); g.rotate([0.25, -0.2, 0.5][tipo]);
    g.beginPath(); g.ellipse(0, 0, 8, 9, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(1, 5); g.lineTo(9, 7); g.lineTo(7, 12.5); g.lineTo(0, 10); g.fill();
    // Mechones caídos hacia la nuca
    g.beginPath(); for (const [a, b] of [[7,-6],[2,-10.5],[-4,-10],[-9,-6],[-11,1],[-13,9],[-9,6],[-9,13],[-6,7],[-4,10],[-3,0]]) g.lineTo(a, b); g.closePath(); g.fill();
    g.restore();
    // Brazos
    const b = Math.sin(f + 1) * 3;
    if (tipo === 2) { linea(6, 6, -74, 13, -58, 19, -42 + b); linea(6, -2, -74, -7, -58, -4, -41 - b); }
    else { linea(6, 7, -74, 22, -70 + b, 37, -76 + b); linea(6, 4, -73, 17, -62 - b, 32, tipo ? -56 : -65 - b); linea(2.4, 37, -76 + b, 43, -73 + b); linea(2.4, 37, -76 + b, 43, -79 + b); }
    g.restore();
  };
  figura("#e07a22", (cx > x ? 1 : -1) * h * 0.016); // contraluz del lado de la catedral
  figura("#070d12", 0);
  const giro = [0.25, -0.2, 0.5][tipo];
  g.fillStyle = "#b8f34a"; g.beginPath();
  g.arc(x + d * e * (14 + Math.cos(giro) * 4), y + e * (-91 + Math.sin(giro) * 4 - 1.5 + cabeceo), Math.max(1, 1.5 * e), 0, 7); g.fill();
}
let horda = [];
function medidas() {
  R = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  cv.width = W * R; cv.height = H * R;
  ancha = W > H; cx = ancha ? W * 0.72 : W / 2; suelo = H * (ancha ? 0.8 : 0.69);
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
  document.querySelectorAll("#menu button").forEach((b, i) => {
    if (b.hidden) return;
    const w = b.clientWidth, h = b.clientHeight, [c0, k] = lienzo(w, h), s = i ? "APRENDER" : "JUGAR", al = h * (i ? 0.34 : 0.46), c = b.firstElementChild;
    const p = [[4,3],[w*.3,0],[w*.72,3],[w-2,1],[w,h*.55],[w-5,h-2],[w*.6,h],[w*.22,h-3],[2,h],[0,h*.4]];
    k.beginPath(); p.forEach((q) => k.lineTo(...q)); k.closePath();
    if (i) { k.fillStyle = "#0b161de6"; k.fill(); k.strokeStyle = "#fca311"; k.lineWidth = 3; k.save(); k.clip(); k.lineWidth = 5; k.stroke(); k.restore(); }
    else { const q = k.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#fca311"); q.addColorStop(1, "#dd5a10"); k.fillStyle = q; k.fill(); }
    gastar(k, 0, 0, w, 3, 26, 5, 3 + i); gastar(k, 0, h - 4, w, 5, 34, 6, 8 + i);
    escribir(k, s, (w - medir(s) * al / 10) / 2, (h - al) / 2, al, i ? "#fff0c9" : "#0d1820");
    c.width = c0.width; c.height = c0.height; c.getContext("2d").drawImage(c0, 0, 0);
  });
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
    zombi(x, z.y, z.h, z.d, z.f + t * 1.9 * z.v, z.tipo);
  });
  // Se oscurece hacia abajo para que resalten los botones
  if (!ancha) { const s = g.createLinearGradient(0, suelo + H * 0.03, 0, suelo + H * 0.12); s.addColorStop(0, "#070d1400"); s.addColorStop(1, "#070d14"); g.fillStyle = s; g.fillRect(0, suelo + H * 0.03, W, H); }
  for (let i = 0; i < 22; i++) { // chispas
    const y = suelo - ((i * 97 + t * (14 + (i % 5) * 6)) % (suelo * 0.8)), x = (i * 137.5 + Math.sin(t * 0.8 + i) * 14) % W;
    g.fillStyle = `rgba(255,150,40,${0.25 + 0.4 * Math.abs(Math.sin(t * 2 + i))})`; g.fillRect(x, y, 1.8, 1.8);
  }
  g.drawImage(titulo.c, tx, ty, titulo.w, titulo.h);
  if (!quieto) requestAnimationFrame(cuadro);
}
addEventListener("resize", () => {
  if (!visible) return;
  medidas();
  if (quieto) cuadro(0);
});
return {
  mostrar() {
    visible = true;
    caja.hidden = false;
    caja.classList.remove("fuera");
    medidas();
    requestAnimationFrame(cuadro);
  },
  // Se desvanece y luego deja de dibujarse, para no gastar batería durante el juego
  ocultar() {
    caja.classList.add("fuera");
    setTimeout(() => {
      visible = false;
      caja.hidden = true;
    }, 450);
  },
  get visible() {
    return visible;
  },
};
})();
