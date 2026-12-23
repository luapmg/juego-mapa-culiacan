// La Lomita: el parque de la misión 3, en metros desde el centro del mapa (y crece hacia el sur)
const LOMITA = (() => {
  const auto = (x, y, color) => ({ color, p: [[-2.3, -1.1], [2.3, -1.1], [2.3, 1.1], [-2.3, 1.1], [-2.3, -1.1]].map(([a, b]) => [x + a, y + b]) }),
    cuadro = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
  return {
    cruz: [-27, -26],
    templo: [[-13, -19], [12, -21], [13.5, 38], [-10, 39]], // esquinas NO, NE, SE y SO
    // Los bordes quedan debajo de las calles, que se dibujan encima
    parque: [[-4, -130], [1, -100], [5, -78], [5, -50], [10, -44], [24, -33], [55, -31], [57, 9], [44, 21], [4, 65], [-13, 79], [-39, 63], [-55, 43], [-66, 21], [-77, -14], [-61, -33], [-45, -63], [-18, -116]],
    explanada: [[10, -43], [-22, -43], [-35, -37], [-39, -20], [-41, 25], [-8, 26], [-8, 0], [12, 0], [19, -8], [20, -28], [11, -30]],
    jardinera: [[-36, -4], [-18, -4], [-18, 21], [-37, 21]],
    anexos: [
      [[14.5, 14], [31, 14], [31, 18], [22, 28.5], [15, 28.5], [14.5, 14]],
      cuadro(-9, 40.5, 5, 49),
    ],
    escalinata: [[-3.6, -110], [-3, -90], [-2, -75], [-1, -42]],
    descansos: [[-3.2, -96], [-2.2, -78], [-1.5, -60]],
    // Estacionamiento en óvalo, con carros en el camellón
    ovalo: [[37, 11], [41, 7], [43, 1], [43, -4], [42, -15], [40, -20], [35, -22], [30, -20.5], [27.5, -16], [27.3, -9], [29, -2], [31.5, 5], [37, 11]],
    salida: [[37, 11], [44, 21]],
    carros: [auto(35, -15, "#e8e8e8"), auto(35.2, -11.5, "#c0392b"), auto(35.4, -8, "#34495e"), auto(35.8, -4.5, "#2f6fb0"), auto(36.2, 2, "#e8e8e8")],
    andadores: [
      [[-2, -72], [-9, -67], [-17, -63], [-23, -57], [-21, -50], [-15, -43]],
      [[-2, -58], [-8, -56], [-14, -52], [-21, -50]],
      [[20, -26], [27, -29], [38, -30], [50, -31]],
    ],
    // Terrazas de la loma: setos que siguen la curva
    setos: [
      [[-5, -76], [-13, -72], [-21, -66], [-27, -59]],
      [[-5, -63], [-12, -61], [-17, -57]],
      [[-6, -51], [-12, -48], [-17, -46.5]],
      [[-44, -22], [-46, 0], [-46, 22], [-38, 38]],
      [[-50, -14], [-52, 6], [-49, 26]],
    ],
  };
})();
// Cambia lo que trae el mapa en ese terreno por el parque
function ponerParque() {
  const P = LOMITA,
    terreno = { p: P.parque, b: caja(P.parque) },
    calle = (p, a, mas) => ({ p, a, b: caja(p), propio: true, peaton: true, ...mas }),
    bloque = (p, mas) => ({ p: p.map((q) => [...q]), b: caja(p), propio: true, ...mas });
  calles = [
    // Primero, para que las avenidas queden encima
    ...P.andadores.map((p) => calle(p, 2.4)),
    calle(P.escalinata, 6, { escalera: true }),
    calle(P.ovalo, 5, { color: "#5a5f69" }),
    calle(P.salida, 5, { color: "#5a5f69" }),
    ...calles.filter((c) => !c.propio && !((c.peaton || c.escalera || c.servicio) && c.p.some((q) => dentro(...q, terreno)))),
  ];
  casas = casas.filter((h) => !h.propio && !dentro((h.b[0] + h.b[2]) / 2, (h.b[1] + h.b[3]) / 2, terreno));
  casas.push(
    bloque([...P.templo, P.templo[0]], { templo: true }),
    ...P.anexos.map((p) => bloque(p, { color: [238, 236, 230] })),
    ...P.carros.map((c) => bloque(c.p, { plano: true })),
  );
}
// Arboleda cerrada, como la real, y puntos de la explanada donde puede haber zombis y botiquines
function sembrarParque() {
  const P = LOMITA,
    zona = (p) => ({ p, b: caja(p) }),
    terreno = zona(P.parque),
    piso = zona(P.explanada),
    camellon = zona(P.ovalo),
    suerte = dibujo.azar(29), // siempre los mismos árboles
    mios = [];
  for (let i = 0; i < 1500 && mios.length < 120; i++) {
    const x = terreno.b[0] + suerte() * (terreno.b[2] - terreno.b[0]),
      y = terreno.b[1] + suerte() * (terreno.b[3] - terreno.b[1]),
      r = 2.3 + suerte() * 1.5,
      c = enCalle(x, y);
    if (!dentro(x, y, terreno) || dentro(x, y, piso) || dentro(x, y, camellon) || enAsfalto(x, y)) continue;
    if (c && cerca(x, y, c) < c.a / 2 + 1.6) continue;
    if ([[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, b]) => casas.some((h) => dentro(x + a, y + b, h)))) continue;
    if (mios.some((m) => Math.hypot(m[0] - x, m[1] - y) < 4.6)) continue;
    mios.push([x, y, r, suerte() < 0.08 ? 1 : 0]);
  }
  // Hileras de árboles de la explanada
  for (const x of [-33.5, -27, -20.5]) for (let y = -1; y < 20; y += 4.6) mios.push([x, y, 2.3, 0]);
  mios.push([-13, -39, 2.8, 0], [-29, -36, 2.4, 0], [15, -24, 2.4, 0], [33.5, -18, 1.8, 0], [35.5, 6, 1.8, 0]);
  arboles = arboles.filter(([x, y]) => !dentro(x, y, terreno)).concat(mios);
  for (let x = piso.b[0]; x < piso.b[2]; x += 5)
    for (let y = piso.b[1]; y < piso.b[3]; y += 5)
      if (dentro(x, y, piso) && [-1.5, 1.5].every((d) => libre(x + d, y) && libre(x, y + d))) red.push({ x, y, a: 4, dx: 1, dy: 0 });
}
// Un punto con altura se aleja del centro de la pantalla, como visto desde arriba del personaje
function alza(x, y, h) {
  const [a, b] = px(x, y),
    k = h / (90 - h);
  return [a + (a - W / 2) * k, b + (b - H / 2) * k];
}
const cercaDelParque = () => yo.x > -80 - W / E && yo.x < 60 + W / E && yo.y > -130 - H / E && yo.y < 80 + H / E;
function tramo(p, color, ancho) {
  traza(p);
  g.strokeStyle = color;
  g.lineWidth = ancho * E;
  g.stroke();
}
// Pasto, setos y pisos: van debajo de las calles
function dibujaParque() {
  if (!cercaDelParque()) return;
  const P = LOMITA,
    piso = (p) => {
      g.save();
      traza(p);
      g.closePath();
      g.fillStyle = "#dccdb4";
      g.fill();
      g.strokeStyle = "#a8916b";
      g.lineWidth = 0.9 * E;
      g.stroke();
      g.clip();
      g.beginPath();
      for (let i = -48; i <= 48; i += 4) {
        g.moveTo(...px(i, -48));
        g.lineTo(...px(i, 48));
        g.moveTo(...px(-48, i));
        g.lineTo(...px(48, i));
      }
      g.strokeStyle = "#cfbb95";
      g.lineWidth = 0.15 * E;
      g.stroke();
      g.restore();
    };
  g.setLineDash([]);
  traza(P.parque);
  g.closePath();
  g.fillStyle = "#74b852";
  g.fill();
  tramo(P.parque, "#d9c7a0", 1.6);
  for (const s of P.setos) {
    tramo(s, "#4c8a3a", 2);
    tramo(s, "#62a548", 1.1);
  }
  piso(P.explanada);
  traza(P.jardinera);
  g.closePath();
  g.fillStyle = "#8a9a5b";
  g.fill();
  g.strokeStyle = "#a8916b";
  g.lineWidth = 0.6 * E;
  g.stroke();
}
// Lo que va encima de los pisos pero debajo de los personajes
function adornosDelParque() {
  if (!cercaDelParque()) return;
  const P = LOMITA;
  // Descansos de la escalinata
  for (const [x, y] of P.descansos) poli([px(x - 3, y - 1.6), px(x + 3, y - 1.6), px(x + 3, y + 1.6), px(x - 3, y + 1.6)], "#dccdb4");
  for (const { p, color } of P.carros) {
    const m = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2],
      chico = (s, h) => p.slice(0, 4).map(([x, y]) => alza(m[0] + (x - m[0]) * s, m[1] + (y - m[1]) * s, h));
    poli(p.map(([x, y]) => px(x + 0.5, y + 0.5)), "#0004");
    poli(chico(1, 0.6), color);
    poli(chico(0.72, 1.3), "#1d2a35");
    poli(chico(0.52, 1.6), color);
  }
  // Sombra de la cruz
  const [x, y] = P.cruz;
  for (const s of [-2.7, 2.7]) poli([[s - 0.8, 0], [s + 0.8, 0], [15.6, 11], [14.4, 11]].map((q) => px(x + q[0], y + q[1])), "#0003");
}
// Palmera vista desde arriba; el árbol común lo dibuja el juego
function palmera(x, y, r) {
  r *= 1.2;
  disco(x + r * 0.35, y + r * 0.35, r * 0.9, "#0003");
  for (let i = 0; i < 9; i++) {
    const t = i * 0.698,
      punta = [x + Math.cos(t) * r * 1.15, y + Math.sin(t) * r * 1.15];
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(t + 0.35) * r * 0.7, y + Math.sin(t + 0.35) * r * 0.7, ...punta);
    g.quadraticCurveTo(x + Math.cos(t - 0.3) * r * 0.6, y + Math.sin(t - 0.3) * r * 0.6, x, y);
    g.fillStyle = i % 2 ? "#2f7d3c" : "#8fd05a";
    g.fill();
  }
  disco(x, y, r * 0.18, "#8a5a34");
}
const VITRAL = ["#ffb52e", "#f08a24", "#2f9e8f", "#d9480f", "#ffe08a", "#3f7fb5"];
// Techos blancos doblados en picos, con cinco vitrales: uno al frente y dos por lado
function dibujaTemplo() {
  const [no, ne, se, so] = LOMITA.templo;
  // a: de lado a lado (-1 a 1), l: del frente al fondo (0 a 1), h: altura en metros
  const punto = (a, l, h) => {
      const m = (i) => ((no[i] + (so[i] - no[i]) * l) * (1 - a) + (ne[i] + (se[i] - ne[i]) * l) * (1 + a)) / 2;
      return [m(0), m(1), h];
    },
    caras = [],
    cara = (vitral, ...p) => {
      const [a, b, c] = p,
        u = [0, 1, 2].map((i) => b[i] - a[i]),
        v = [0, 1, 2].map((i) => c[i] - a[i]),
        n = [u[2] * v[1] - u[1] * v[2], u[0] * v[2] - u[2] * v[0], u[1] * v[0] - u[0] * v[1]], // hacia afuera
        largo = Math.hypot(...n),
        medio = [0, 1, 2].map((i) => (a[i] + b[i] + c[i]) / 3);
      // Solo se dibujan las que miran hacia la cámara
      if (n[0] * (yo.x - medio[0]) + n[1] * (yo.y - medio[1]) + n[2] * (90 - medio[2]) <= 0) return;
      const luz = 0.8 + (0.24 * (-0.5 * n[0] - 0.45 * n[1] + 0.35 * n[2])) / largo;
      caras.push({ p, vitral, luz, d: Math.hypot(medio[0] - yo.x, medio[1] - yo.y) });
    };
  // Tres tramos de techo doblado. Los vitrales se recargan un poco hacia adentro para verse desde arriba
  const TRAMOS = 3,
    frente = punto(0, 0.09, 21),
    fondo = punto(0, 0.98, 16),
    cima = [16, 19, 17].map((h, i) => punto(0, (i + 0.55) / TRAMOS, h));
  cara(1, punto(1, 0, 0), punto(-1, 0, 0), frente);
  cara(0, punto(-1, 1, 0), punto(1, 1, 0), fondo);
  for (const s of [-1, 1]) {
    const t = (v, a, b, c) => (s < 0 ? cara(v, a, b, c) : cara(v, a, c, b));
    for (let i = 0; i < TRAMOS; i++) {
      const e0 = punto(s, i / TRAMOS, 0),
        e1 = punto(s, (i + 1) / TRAMOS, 0),
        pico = punto(s * 0.66, (i + 0.5) / TRAMOS, 12.5);
      t(i < 2 ? 2 : 0, e0, e1, pico);
      t(0, e0, cima[i], i ? cima[i - 1] : frente);
      t(0, e0, pico, cima[i]);
      t(0, e1, cima[i], pico);
      if (i === TRAMOS - 1) t(0, e1, fondo, cima[i]);
    }
  }
  g.lineJoin = "round";
  for (const { p, vitral, luz } of caras.sort((a, b) => b.d - a.d)) {
    const [a, b, c] = p,
      tono = [250, 246, 236].map((v) => Math.min(255, v * luz) | 0);
    poli(p.map((q) => alza(...q)), `rgb(${tono})`);
    g.strokeStyle = "#fffdf6";
    g.lineWidth = 0.35 * E;
    g.stroke();
    if (!vitral) continue;
    // Dentro de la pared: t a lo ancho, f a lo alto
    const en = (t, f) => alza(...[0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t + (c[i] - (a[i] + b[i]) / 2) * f)),
      base = 0.24,
      n = vitral === 1 ? 6 : 4,
      celda = (i, j) => en(0.5 + ((j / n) - (n - i) / n / 2) * 0.62, base + (0.62 * i) / n);
    poli([en(0.17, base - 0.03), en(0.83, base - 0.03), en(0.5, 0.91)], "#1b2a33");
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n - i; j++) {
        poli([celda(i, j), celda(i, j + 1), celda(i + 1, j)], VITRAL[(i * 5 + j * 7 + vitral) % 6]);
        if (j < n - i - 1) poli([celda(i, j + 1), celda(i + 1, j + 1), celda(i + 1, j)], VITRAL[(i * 3 + j * 5 + 2) % 6]);
      }
    if (vitral === 1) poli([en(0.3, 0), en(0.7, 0), en(0.7, 0.16), en(0.3, 0.16)], "#4a2f1e");
  }
}
// La cruz monumental: dos columnas que se juntan arriba y un brazo delgado
function dibujaCruz() {
  const [x, y] = LOMITA.cruz;
  if (Math.abs(x - yo.x) > W / E || Math.abs(y - yo.y) > H / E) return;
  const pieza = (color, ...q) => poli(q.map(([a, b, h]) => alza(x + a, y + b, h)), color);
  for (const [color, d] of [["#73777d", 0.9], ["#cfd2d5", 0]]) {
    for (const s of [-3, 3]) {
      pieza(color, [s - 0.8 + d, d, 0], [s + 0.8 + d, d, 0], [s * 0.1 + 0.6 + d, d, 32], [s * 0.1 - 0.6 + d, d, 32]);
      pieza(color, [s + d, d - 0.8, 0], [s + d, d + 0.8, 0], [s * 0.1 + d, d + 0.6, 32], [s * 0.1 + d, d - 0.6, 32]);
    }
    pieza(color, [-9 + d, d, 23], [d, d - 1.1, 23], [9 + d, d, 23], [d, d + 1.1, 23]);
    pieza(color, [-9 + d, d, 23], [d, d, 24.6], [9 + d, d, 23], [d, d, 21.4]);
  }
}
