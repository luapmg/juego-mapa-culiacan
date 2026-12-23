// Dibujos que comparten la portada y las pantallas de misión: letras, zombis y edificios
const dibujo = (() => {
// Azar con semilla: el dibujo sale igual siempre
const azar = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const nitidez = () => Math.min(devicePixelRatio || 1, 2);
const lienzo = (w, h) => {
  const R = nitidez();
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
  V: { w: 6.3, p: [[0,0,2.2,0,3.15,6.4,4.1,0,6.3,0,4.35,10,1.95,10]] },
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
Object.assign(LETRAS, {
  T: { w: 5.6, t: [[0,1.1,5.6,1.1],[2.8,1.1,2.8,10]] },
  "Ó": { ...LETRAS.O, p: LETRAS["Á"].p },
  0: LETRAS.O,
  1: { w: 3.6, p: [[0,1.8,1.6,0,3.6,0,3.6,10,1.4,10,1.4,2.8,0,3.6]] },
  2: { w: 6, t: [[1.1,3.3,1.1,2.1,2.1,1.1,3.9,1.1,4.9,2.1,4.9,4.2,1.1,7.4,1.1,8.9,6,8.9]] },
  3: { w: 6, t: [[1.1,2.9,1.1,2.1,2.1,1.1,3.9,1.1,4.9,2.1,4.9,4,3.9,5,2.4,5],[3.7,4.9,4.9,6,4.9,7.9,3.9,8.9,2.1,8.9,1.1,7.9,1.1,7.1]] },
  4: { w: 6, t: [[1.1,0,1.1,6.4,6,6.4],[4.4,2.5,4.4,10]] },
  5: { w: 6, t: [[5.6,1.1,1.1,1.1,1.1,4.6,3.9,4.6,4.9,5.6,4.9,7.9,3.9,8.9,2.1,8.9,1.1,7.9,1.1,7]] },
  6: { w: 6, t: [[4.9,2.7,4.9,2.1,3.9,1.1,2.1,1.1,1.1,2.1,1.1,7.9,2.1,8.9,3.9,8.9,4.9,7.9,4.9,5.6,3.9,4.7,1.1,4.7]] },
  7: { w: 6, t: [[0,1.1,4.9,1.1,4.9,2.4,2.4,10]] },
  8: { w: 6, t: [[2.1,1.1,3.9,1.1,4.9,2.1,4.9,4,3.9,5,2.1,5,1.1,4,1.1,2.1,2.1,1.1,3.9,1.1],[2.1,5,3.9,5,4.9,6,4.9,7.9,3.9,8.9,2.1,8.9,1.1,7.9,1.1,6,2.1,5]] },
  9: { w: 6, t: [[1.1,7.3,1.1,7.9,2.1,8.9,3.9,8.9,4.9,7.9,4.9,2.1,3.9,1.1,2.1,1.1,1.1,2.1,1.1,4.4,2.1,5.3,4.9,5.3]] },
  ":": { w: 2.2, p: [[0,2.4,2.2,2.4,2.2,4.6,0,4.6],[0,6.4,2.2,6.4,2.2,8.6,0,8.6]] },
});


// Placa gastada con texto, para los botones; "hueca" es la secundaria
function placa(b, texto, hueca) {
  const c = b.firstElementChild, w = b.clientWidth, h = b.clientHeight, [q, k] = lienzo(w, h), al = Math.min(h * (hueca ? 0.34 : 0.45), ((w - 28) / medir(texto)) * 10);
  k.beginPath();
  for (const z of [[4,3],[w*.3,0],[w*.72,3],[w-2,1],[w,h*.55],[w-5,h-2],[w*.6,h],[w*.22,h-3],[2,h],[0,h*.4]]) k.lineTo(...z);
  k.closePath();
  if (hueca) { k.fillStyle = "#0b161de6"; k.fill(); k.strokeStyle = "#fca311"; k.lineWidth = 5; k.save(); k.clip(); k.stroke(); k.restore(); }
  else { const d = k.createLinearGradient(0, 0, 0, h); d.addColorStop(0, "#fca311"); d.addColorStop(1, "#dd5a10"); k.fillStyle = d; k.fill(); }
  gastar(k, 0, 0, w, 3, 26, 5, 3); gastar(k, 0, h - 4, w, 5, 34, 6, 8);
  const alto = /[ÁÓ]/.test(texto) ? al * 0.12 : 0;
  escribir(k, texto, (w - (medir(texto) * al) / 10) / 2, (h - al) / 2 + alto, al, hueca ? "#fff0c9" : "#0d1820");
  c.width = q.width; c.height = q.height; c.getContext("2d").drawImage(q, 0, 0);
}
/* Zombi de perfil: g = lienzo, cx = de dónde viene la luz, d = hacia dónde camina, f = momento del paso, tipo = postura */
function zombi(g, cx, x, y, h, d, f, tipo) {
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
/* Edificios. c: colores { muro, atras, hueco, luz } */
const caja = (k, a, b, w, h) => k.fillRect(a, -b - h, w, h);
const arco = (k, x, y, w, h, c) => { k.fillStyle = c; k.beginPath(); k.moveTo(x - w / 2, -y); k.lineTo(x - w / 2, -y - h + w / 2); k.arc(x, -y - h + w / 2, w / 2, Math.PI, 0); k.lineTo(x + w / 2, -y); k.fill(); };
function cupula(k, x, y, r, alto) {
  k.beginPath(); k.ellipse(x, -y, r, alto, 0, Math.PI, 0); k.fill();
  caja(k, x - r * 0.25, y + alto - 0.6, r * 0.5, r * 0.55);
  const c = y + alto + r * 0.45; caja(k, x - 0.35, c, 0.7, 5.5); caja(k, x - 1.5, c + 3.2, 3, 0.7);
}
// Dos torres altas y delgadas, reloj en medio y la cúpula al fondo
function catedral(k, c) {
  k.fillStyle = c.atras; caja(k, 24, 0, 46, 27); caja(k, 23, 26, 48, 2); caja(k, 38, 27, 20, 9); cupula(k, 48, 36, 11, 13);
  k.fillStyle = c.muro; caja(k, -34, 0, 62, 42); caja(k, -36, 41, 66, 2.2);
  k.beginPath(); k.moveTo(-14, -43); k.quadraticCurveTo(-13, -53, -3, -57); k.quadraticCurveTo(7, -53, 8, -43); k.fill();
  for (const t of [-24, 18]) {
    caja(k, t - 9, 0, 18, 46); caja(k, t - 10.5, 45, 21, 2);
    caja(k, t - 7.4, 47, 14.8, 17); caja(k, t - 8.8, 63, 17.6, 1.8);
    caja(k, t - 5.6, 64, 11.2, 14); caja(k, t - 6.8, 77, 13.6, 1.6); caja(k, t - 4.2, 78, 8.4, 5); cupula(k, t, 83, 4.6, 6);
    arco(k, t, 49, 6, 12, c.luz); arco(k, t, 66, 4.6, 9.5, c.luz); arco(k, t, 26, 5, 11, c.hueco); arco(k, t, 6, 5.5, 13, c.hueco); k.fillStyle = c.muro;
  }
  k.fillStyle = c.luz; k.beginPath(); k.arc(-3, -48.5, 3.6, 0, 7); k.fill();
  k.strokeStyle = c.muro; k.lineWidth = 0.8; k.beginPath(); k.moveTo(-3, -51); k.lineTo(-3, -48.5); k.lineTo(-1.2, -47.6); k.stroke();
  arco(k, -3, 25, 7, 11, c.hueco); arco(k, -3, 0, 12, 21, c.puerta[0]); arco(k, -3, 0, 8, 17, c.puerta[1]);
}
// Una torre al frente, dos torrecitas y la nave con remates
function santuario(k, c) {
  k.fillStyle = c.atras; caja(k, 8, 0, 60, 37); caja(k, 7, 36, 62, 2.4);
  for (let x = 12; x < 68; x += 11) { caja(k, x - 0.9, 38, 1.8, 3); k.beginPath(); k.arc(x, -42.4, 1.5, 0, 7); k.fill(); }
  for (let x = 28; x < 66; x += 12) arco(k, x, 19, 5, 10, c.hueco);
  k.fillStyle = c.muro; caja(k, -34, 0, 48, 36); caja(k, -36, 35, 52, 2.2);
  for (const t of [-27, 7]) { caja(k, t - 5, 36, 10, 10); caja(k, t - 6, 45, 12, 1.6); k.fillStyle = c.muro; cupula(k, t, 46, 5.4, 6.5); arco(k, t, 38, 3.4, 6, c.luz); arco(k, t, 6, 5.5, 13, c.hueco); k.fillStyle = c.muro; }
  caja(k, -19, 0, 18, 50); caja(k, -20.5, 49, 21, 2);
  caja(k, -17.5, 51, 15, 15); caja(k, -19, 65, 18, 1.8);
  caja(k, -16, 66, 12, 12); caja(k, -17.4, 77, 14.8, 1.8); cupula(k, -10, 78.6, 6.6, 9.5);
  k.strokeStyle = c.luz; k.lineWidth = 0.9; // la cúpula rayada
  for (const d of [-0.55, 0, 0.55]) { k.beginPath(); k.ellipse(-10, -78.6, Math.abs(6.6 * d) || 0.01, 9, 0, d < 0 ? Math.PI : Math.PI * 1.5, d < 0 ? Math.PI * 1.5 : Math.PI * 2); k.stroke(); }
  arco(k, -10, 53, 6.5, 11, c.luz); arco(k, -10, 68, 5, 8, c.luz); arco(k, -10, 30, 6, 11, c.hueco);
  arco(k, -10, 0, 11, 21, c.puerta[0]); arco(k, -10, 0, 7.4, 17, c.puerta[1]);
}
function arbol(k, x, h, r, color) {
  k.fillStyle = k.strokeStyle = color; k.lineWidth = r * 0.2; k.beginPath(); k.moveTo(x, 0); k.lineTo(x, -h); k.moveTo(x, -h * 0.55); k.lineTo(x - r * 0.5, -h); k.stroke();
  for (const [a, b, q] of [[-0.62, 0.05, 0.6], [0.6, 0, 0.62], [0, 0.42, 0.72], [-0.3, -0.2, 0.55], [0.34, -0.22, 0.5]]) { k.beginPath(); k.arc(x + a * r, -h - b * r, q * r, 0, 7); k.fill(); }
}
function farol(k, x, h, c) {
  const l = k.createRadialGradient(x, -h, 0, x, -h, 15); l.addColorStop(0, c.halo); l.addColorStop(1, c.halo.slice(0, 7) + "00"); k.fillStyle = l; k.fillRect(x - 15, -h - 15, 30, 30);
  k.fillStyle = c.muro; caja(k, x - 0.5, 0, 1, h - 1); caja(k, x - 1.7, 0, 3.4, 2); k.fillStyle = c.luz; k.beginPath(); k.arc(x, -h, 2.2, 0, 7); k.fill();
}
const banca = (k, x, c) => { k.fillStyle = c.muro; caja(k, x - 7, 3.4, 14, 1.4); caja(k, x - 7, 6, 14, 2.6); caja(k, x - 6, 0, 1.2, 8); caja(k, x + 4.8, 0, 1.2, 8); };
// Árboles grandes, faroles y al fondo un edificio de arcos
function rosales(k, c) {
  k.fillStyle = c.atras; caja(k, -50, 0, 100, 30); caja(k, -52, 29, 104, 2.4); caja(k, -9, 31, 18, 6); 
  for (let x = -44; x <= 44; x += 11) { arco(k, x, 3, 6, 11, c.hueco); arco(k, x, 18, 4, 8, c.hueco); }
  arbol(k, -36, 24, 19, c.muro); arbol(k, 39, 27, 21, c.muro); arbol(k, 6, 32, 15, c.muro);
  farol(k, -14, 24, c); farol(k, 22, 24, c); banca(k, -22, c); banca(k, 14, c);
}
// La plazuela con su quiosco al centro
function obregon(k, c) {
  arbol(k, -43, 26, 18, c.atras); arbol(k, 44, 28, 19, c.atras);
  k.fillStyle = c.muro; caja(k, -23, 0, 46, 7); caja(k, -25, 6.4, 50, 1.6);
  for (const x of [-20, -12, -4, 4, 12, 20]) caja(k, x - 0.8, 8, 1.6, 22);
  for (let x = -20; x <= 20; x += 2) caja(k, x - 0.25, 8, 0.5, 6); caja(k, -20, 13.6, 40, 0.9);
  k.fillStyle = c.puerta[1]; k.globalAlpha = 0.35; caja(k, -19, 14, 38, 15); k.globalAlpha = 1; k.fillStyle = c.muro;
  for (const x of [-20, -12, -4, 4, 12, 20]) caja(k, x - 0.8, 8, 1.6, 22);
  caja(k, -24, 29, 48, 2); k.beginPath(); k.moveTo(-26, -31); k.quadraticCurveTo(-9, -35, -6, -46); k.lineTo(6, -46); k.quadraticCurveTo(9, -35, 26, -31); k.fill();
  k.beginPath(); k.ellipse(0, -46, 6, 6, 0, Math.PI, 0); k.fill(); caja(k, -0.4, 51, 0.8, 5); k.beginPath(); k.arc(0, -57, 1.4, 0, 7); k.fill(); farol(k, -34, 23, c); farol(k, 33, 23, c); banca(k, -35, c); banca(k, 34, c);
}
// Vitral de La Lomita: un triángulo de vidrios de colores
function vitral(k, y0, y1, ancho, colores) {
  const n = 6, alto = (y1 - y0) / n, a = azar(17);
  k.save(); k.beginPath(); k.moveTo(-ancho, -y0); k.lineTo(ancho, -y0); k.lineTo(0, -y1); k.clip();
  for (let i = 0; i < n; i++) for (let x = -ancho; x < ancho; x += ancho / 4) {
    k.fillStyle = colores[Math.floor(a() * colores.length)]; k.beginPath(); k.moveTo(x, -y0 - i * alto); k.lineTo(x + ancho / 4, -y0 - i * alto); k.lineTo(x + ancho / 8, -y0 - (i + 1) * alto); k.fill();
    k.fillStyle = colores[Math.floor(a() * colores.length)]; k.beginPath(); k.moveTo(x + ancho / 8, -y0 - (i + 1) * alto); k.lineTo(x + (ancho * 3) / 8, -y0 - (i + 1) * alto); k.lineTo(x + ancho / 4, -y0 - i * alto); k.fill();
  }
  k.restore();
}
// Fachada triangular con vitral, techos en pico y la cruz a la derecha
function templo(k, c) {
  const poligono = (color, ...q) => { k.fillStyle = color; k.beginPath(); for (let i = 0; i < q.length; i += 2) k.lineTo(q[i], -q[i + 1]); k.fill(); };
  k.save(); k.translate(-9, 0);
  poligono(c.atras, -44, 0, -44, 27, 0, 42, 44, 27, 44, 0);
  poligono(c.muro, -38, 0, 0, 68, 38, 0);
  k.save(); k.shadowColor = c.halo; k.shadowBlur = 14; poligono(c.luz, -23, 17, 0, 59, 23, 17); k.restore();
  vitral(k, 17, 59, 23, c.vitral);
  k.fillStyle = c.puerta[0]; caja(k, -16, 0, 32, 9); k.fillStyle = c.puerta[1]; caja(k, -14, 0, 28, 7); k.fillStyle = c.muro; for (const x of [-6, 5]) caja(k, x, 0, 1.2, 7);
  // La cruz: dos columnas que se juntan arriba, con la campana en medio
  for (const s of [-1, 1]) poligono(c.muro, 58 + s * 5.5, 0, 58 + s * 2.4, 0, 58 + s * 0.2, 96, 58 + s * 1.5, 96);
  k.beginPath(); k.moveTo(39, -69); k.quadraticCurveTo(58, -74, 77, -69); k.quadraticCurveTo(58, -63, 39, -69); k.fill();
  k.fillStyle = c.luz; k.beginPath(); k.arc(58, -40, 1.5, Math.PI, 0); k.lineTo(60, -37.6); k.lineTo(56, -37.6); k.fill();
  k.restore();
}
// La loma con la escalinata al centro y el templo en lo alto
function escalinata(k, c) {
  k.fillStyle = c.atras; k.beginPath(); k.moveTo(-78, 0); k.bezierCurveTo(-58, -6, -48, -42, -30, -43); k.lineTo(34, -43); k.bezierCurveTo(50, -42, 60, -6, 82, 0); k.fill();
  k.save(); k.translate(2, -42.5); k.scale(0.5, 0.5); templo(k, c); k.restore();
  for (const [x, y, r] of [[-40, 14, 9], [-27, 25, 7.5], [-24, 6, 9], [40, 16, 9], [28, 26, 7], [27, 6, 9], [-56, 3, 8], [58, 3, 8]]) { k.save(); k.translate(x, -y); arbol(k, 0, 6, r, c.muro); k.restore(); }
  const n = 16;
  for (let i = 0; i < n; i++) { const w = 13 - (i * 6) / n; k.fillStyle = i % 2 ? c.escalon[0] : c.escalon[1]; caja(k, -w - 2, (i * 43) / n, w * 2, 43 / n + 0.3); }
  for (const f of [0.06, 0.4, 0.74]) for (const s of [-1, 1]) { k.save(); k.translate(-2 + s * (15.5 - 6 * f), -43 * f); k.scale(0.55, 0.55); farol(k, 0, 17, c); k.restore(); }
}
const NOCHE = { vitral: ["#ffb52e", "#f08a24", "#2f9e8f", "#d9480f", "#ffe08a", "#3f7fb5"], escalon: ["#6d5a3c", "#8d7146"], muro: "#0a131b", atras: "#13232c", hueco: "#1c303a", luz: "#f0b552", halo: "#ffc45a66", puerta: ["#d9480f", "#ffb52e"], cielo: ["#07131a", "#113036", "#5b4a2c", "#c2601c"], casas: ["#4b3a26", "#1b2a30"], tierra: "#33261a", luna: ["#fff1c4", "#f0b04f"] };
const ALBA = { vitral: ["#e8b45a", "#5fa79a", "#c9705a", "#f3d9a0", "#6f93b0"], escalon: ["#b79a86", "#d6b99f"], muro: "#2b2430", atras: "#5b4650", hueco: "#80606a", luz: "#ffe9b8", halo: "#ffe9b800", puerta: ["#6b4a45", "#40303a"], cielo: ["#2c5f78", "#7fa6a0", "#f2c98a", "#ffb067"], casas: ["#b98d78", "#7d6068"], tierra: "#5e463c", luna: ["#fffbe6", "#ffe08a"] };
return { azar, nitidez, lienzo, medir, escribir, gastar, placa, zombi, catedral, santuario, rosales, obregon, escalinata, NOCHE, ALBA };
})();
