// Bombas incendiarias (botón C): se lanzan hacia donde miras y dejan fuego en el suelo
const BOMBAS_INICIO = 3, // cada jugador lleva las suyas
  BOMBAS_MAX = 5,
  BOMBAS_SUELTAS = 2, // las que hay tiradas en el mapa; cada una da 1
  ALCANCE_BOMBA = 28, // metros
  RADIO_FUEGO = 13,
  DURA_FUEGO = 4,
  CADA_QUEMADA = 0.5, // segundos entre cada punto de vida que quita
  QUEMADAS = 3, // puntos que quita cada bomba a un zombi, aunque se salga del fuego
  QUEMADAS_JEFE = 6,
  LENTO_QUEMADO = 0.5, // velocidad mientras arde; al jefe no lo frena
  DURA_CAIDO = 1.6, // segundos que se ve tirado el que murió quemado
  DANO_FUEGO = 10, // a ti, si te metes en el tuyo
  SUELTA_BOMBA = 0.3, // segundos desde que tocas hasta que sale de la mano
  DURA_LANZAR = 0.48; // mientras tanto no disparas
let bombas = 0,
  tirando = null, // tu lanzamiento en curso
  brazoAmigo = 9, // segundos desde que tu amigo empezó a lanzar
  vuelos = [],
  fuegos = [],
  caidos = [];
function reiniciarBombas() {
  bombas = BOMBAS_INICIO;
  tirando = null;
  brazoAmigo = 9;
  vuelos = [];
  fuegos = [];
  caidos = [];
  pintaBotonBomba();
}
function pintaBotonBomba() {
  $("bomba").classList.toggle("vacia", bombas <= 0);
  $("bomba").setAttribute("aria-disabled", bombas <= 0);
}
function lanzarBomba() {
  if (!jugando || pausado || amigo.detenido || vida <= 0 || bombas <= 0 || tirando) return;
  bombas--;
  tirando = { t: 0, fuera: false };
  pintaBotonBomba();
  amigo.avisaBrazo();
}
function soltarBomba() {
  // Si hay un zombi enfrente, cae sobre el más cercano, no tan cerca que te queme. Primero los brincadores:
  // como corren hacia ti, a ellos se las tira donde van a estar cuando caiga
  let lejos = ALCANCE_BOMBA,
    brinca = false;
  for (const z of zombis) {
    const viene = z.tipo === "brincador" && z.alerta;
    if (z.vida <= 0 || (brinca && !viene)) continue;
    const d = Math.hypot(z.x - yo.x, z.y - yo.y) / (viene ? 1.6 : 1),
      a = Math.atan2(z.y - yo.y, z.x - yo.x) - mira;
    if (d >= (viene && !brinca ? ALCANCE_BOMBA : lejos) || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 0.35) continue;
    lejos = Math.max(RADIO_FUEGO + 4, d);
    brinca = viene;
  }
  // Los edificios la detienen
  const dx = Math.cos(mira),
    dy = Math.sin(mira);
  let m = 0;
  while (m < lejos && libre(yo.x + dx * (m + 1), yo.y + dy * (m + 1))) m++;
  const v = { x0: yo.x, y0: yo.y, x1: yo.x + dx * m, y1: yo.y + dy * m, dura: Math.max(0.2, (0.6 * m) / ALCANCE_BOMBA) };
  vuelos.push({ ...v, t: 0 });
  amigo.avisaBomba(v);
  son("lanza");
}
function moverBombas(dt) {
  brazoAmigo += dt;
  if (tirando) {
    tirando.t += dt;
    if (!tirando.fuera && vida <= 0) {
      // Te derribaron antes de soltarla: no la pierdes
      bombas++;
      tirando = null;
      pintaBotonBomba();
    } else if (!tirando.fuera && tirando.t >= SUELTA_BOMBA) {
      tirando.fuera = true;
      soltarBomba();
    } else if (tirando.t >= DURA_LANZAR) tirando = null;
  }
  for (const v of vuelos) {
    v.t += dt;
    if (v.t < v.dura) continue;
    fuegos.push({ x: v.x1, y: v.y1, t: 0, ajena: v.ajena, prendidos: new Set() });
    son("explota", v.x1 - yo.x, v.y1 - yo.y);
  }
  vuelos = vuelos.filter((v) => v.t < v.dura);
  for (const f of fuegos) {
    f.t += dt;
    for (const z of zombis) {
      if (z.vida <= 0 || Math.hypot(z.x - f.x, z.y - f.y) > RADIO_FUEGO + (z === jefe ? 4 : 0)) continue;
      // Cada bomba prende a cada zombi una sola vez
      if (f.prendidos.has(z)) continue;
      f.prendidos.add(z);
      // De la bomba ajena solo se ve arder: el daño lo cuenta el celular de quien la lanzó
      const cuantas = z === jefe ? QUEMADAS_JEFE : QUEMADAS;
      if (!z.fuego) z.fuego = { t: 0, mias: 0, dura: 0 };
      if (!f.ajena) z.fuego.mias += cuantas;
      z.fuego.dura = Math.max(z.fuego.dura, z.fuego.t + (f.ajena ? cuantas : z.fuego.mias) * CADA_QUEMADA);
    }
    // La de tu amigo no te lastima
    if (!f.ajena && f.t > 0.35 && vida > 0 && Math.hypot(yo.x - f.x, yo.y - f.y) < RADIO_FUEGO - 1) lastimar(DANO_FUEGO);
  }
  fuegos = fuegos.filter((f) => f.t < DURA_FUEGO);
  for (const z of zombis) if (z.fuego && z.vida > 0) arder(z, dt);
  // Los muertos se quitan aquí mismo: si su amigo los recibiera ya sin vida, no los vería caer
  zombis = zombis.filter((z) => z.vida > 0);
  caidos = caidos.filter((c) => reloj - c.t < DURA_CAIDO);
}
// Sigue ardiendo aunque se salga del fuego: un punto de vida cada medio segundo
function arder(z, dt) {
  const f = z.fuego;
  z.ardio = reloj;
  f.t += dt;
  f.pasa = (f.pasa || 0) + dt;
  if (f.pasa >= CADA_QUEMADA) {
    f.pasa -= CADA_QUEMADA;
    if (f.mias > 0) {
      f.mias--;
      golpear(z);
    }
  }
  if (f.t >= f.dura && f.mias <= 0) z.fuego = null;
}
const frena = (z) => (z.fuego && z !== jefe ? LENTO_QUEMADO : 1);
// Murió ardiendo: queda chamuscado en el suelo y se borra poco a poco
function dejarCaido(z) {
  // Con un amigo el aviso de su muerte llega tarde, cuando aquí ya se apagó
  if (z !== jefe && (z.fuego || reloj - z.ardio < 0.6)) caidos.push({ z: { ...z, vida: 99, alerta: true, caido: true, fuego: { t: 1, dura: 1 } }, t: reloj });
}
// ---- Dibujo
// El brazo libre: descansa en el arma, saca la bomba, toma impulso, la lanza y regresa
const POSES_LANZAR = [
  [0, [8, 9.5], [10, 3.5]],
  [0.09, [-2.5, 17], [4, 21]],
  [0.21, [-9, 13], [-20, 13]],
  [SUELTA_BOMBA, [5, 14.5], [15, 16]],
  [0.38, [7, 13.5], [17.5, 12]],
  [DURA_LANZAR, [8, 9.5], [10, 3.5]],
];
function brazoLanzando(t) {
  const i = Math.max(1, POSES_LANZAR.findIndex((p) => p[0] >= t)),
    [t0, c0, m0] = POSES_LANZAR[i - 1],
    [t1, c1, m1] = POSES_LANZAR[i],
    k = Math.max(0, Math.min(1, (t - t0) / (t1 - t0))),
    entre = (a, b) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  return { codo: entre(c0, c1), mano: entre(m0, m1) };
}
// Bote rojo con tapas verdes y la mecha encendida, centrado en 0,0
function dibujaBote(encendido = true) {
  g.fillStyle = "#101a30";
  g.beginPath();
  g.roundRect(-5.6, -4.2, 11.2, 8.4, 1.8);
  g.fill();
  g.fillStyle = "#3f7d3a";
  g.fillRect(-4.4, -3, 8.8, 6);
  g.fillStyle = "#e63946";
  g.fillRect(-2.4, -3, 4.8, 6);
  g.fillStyle = "#ff8089";
  g.fillRect(-2.4, -2.4, 4.8, 1.2);
  linea([[5, 0], [7.6, 0], [8.4, -2]], "#101a30", 1.4);
  if (!encendido) return;
  const r = 2.6 + Math.sin(reloj * 40) * 0.8;
  disco(8.6, -2.6, r + 1.4, "#ff7b0099");
  disco(8.6, -2.6, r, "#ffd60a");
  disco(8.6, -2.6, r * 0.45, "#fff");
}
function dibujaVuelos() {
  for (const v of vuelos) {
    const k = v.t / v.dura,
      [x, y] = px(v.x0 + (v.x1 - v.x0) * k, v.y0 + (v.y1 - v.y0) * k),
      sube = Math.sin(k * Math.PI);
    disco(x + 4, y + 6, 5 * TAM, "#0005");
    for (let i = 3; i > 0; i--) {
      const a = Math.max(0, k - i * 0.05),
        [ax, ay] = px(v.x0 + (v.x1 - v.x0) * a, v.y0 + (v.y1 - v.y0) * a);
      disco(ax, ay - Math.sin(a * Math.PI) * 26 * TAM, (6 - i * 1.4) * TAM, i > 1 ? "#ff7b0088" : "#ffd60aaa");
    }
    g.save();
    g.translate(x, y - sube * 26 * TAM);
    g.rotate(v.t * 16);
    g.scale(TAM * (1.2 + sube * 0.5), TAM * (1.2 + sube * 0.5));
    dibujaBote();
    g.restore();
  }
}
function llama(x, y, alto, color) {
  const ancho = alto * 0.34,
    ladeo = Math.sin(reloj * 9 + x) * ancho * 0.6;
  g.beginPath();
  g.moveTo(x - ancho, y);
  g.quadraticCurveTo(x - ancho * 0.9, y - alto * 0.5, x + ladeo, y - alto);
  g.quadraticCurveTo(x + ancho * 0.9, y - alto * 0.5, x + ancho, y);
  g.quadraticCurveTo(x, y + ancho * 0.9, x - ancho, y);
  g.fillStyle = color;
  g.fill();
}
function llamarada(x, y, alto) {
  llama(x, y, alto, "#e8420c");
  llama(x, y, alto * 0.7, "#ff9d1c");
  llama(x, y, alto * 0.38, "#ffe66d");
}
const LLAMAS = 28;
// Primero el suelo encendido, debajo de todos; "encima" pone unas llamas delante de los personajes
function dibujaFuegos(encima) {
  for (const f of fuegos) {
    const [x, y] = px(f.x, f.y),
      r = RADIO_FUEGO * E;
    if (x < -r * 2 || x > W + r * 2 || y < -r * 2 || y > H + r * 2) continue;
    const fuerza = Math.min(1, f.t / 0.18, (DURA_FUEGO - f.t) / 0.7);
    if (!encima) {
      disco(x, y, r * 0.95, `rgba(28,14,8,${0.6 * Math.min(1, fuerza * 1.5)})`);
      const brillo = g.createRadialGradient(x, y, 0, x, y, r * 1.35);
      brillo.addColorStop(0, `rgba(255,190,60,${0.75 * fuerza})`);
      brillo.addColorStop(0.6, `rgba(255,100,20,${0.45 * fuerza})`);
      brillo.addColorStop(1, "rgba(255,80,10,0)");
      disco(x, y, r * 1.35, brillo);
      if (f.t < 0.25) disco(x, y, r * (0.4 + f.t * 3.2), `rgba(255,240,190,${0.9 - f.t * 3.6})`); // el estallido
    }
    for (let i = 0; i < LLAMAS; i++) {
      if (encima && i % 4) continue;
      const lejos = r * 0.88 * Math.sqrt((i + 0.5) / LLAMAS),
        a = i * 2.4 + f.x;
      llamarada(x + Math.cos(a) * lejos, y + Math.sin(a) * lejos + (encima ? 4 : 0), (15 + 6 * Math.sin(reloj * 7 + i * 1.7)) * TAM * 1.25 * fuerza);
    }
  }
}
/* Hojas de los zombis ardiendo: la misma cuadrícula que las normales, con 32 de margen en cada celda
   para que quepan las llamas */
const hojaFuego = (n) => Object.assign(new Image(), { src: `img/fuego_${n}.webp` }),
  HOJAS_FUEGO = { verde: hojaFuego("verde"), brincador: hojaFuego("patas"), escupidor: hojaFuego("escupidor"), jefe: hojaFuego("jefe") },
  MARGEN_FUEGO = 32;
/* Cuadro según lo que lleva ardiendo: prende con el 0, alterna los de en medio y al final se apaga.
   Al verde y al brincador el fuego fuerte les toca en 1 y 2, con 3 casi apagado; al escupidor en 2 y 3 */
function cuadroFuego(z) {
  const { t, dura } = z.fuego,
    fuerte = z.tipo === "escupidor" ? [2, 3] : [1, 2];
  if (t < 0.15 || (z.tipo === "escupidor" && dura - t < 0.2)) return 0;
  return fuerte[((reloj * 8 + (z.fase || 0)) | 0) % 2];
}
// Dibuja la celda como la hoja normal: ancho y alto son los de la celda sin margen. false si todavía no carga
function pintaFuego(tipo, col, fila, ancho, alto, x, y, k) {
  const h = HOJAS_FUEGO[tipo],
    w = ancho + 2 * MARGEN_FUEGO,
    l = alto + 2 * MARGEN_FUEGO;
  if (!h.complete || !h.naturalWidth) return false;
  g.drawImage(h, col * w, fila * l, w, l, x - MARGEN_FUEGO * k, y - MARGEN_FUEGO * k, w * k, l * k);
  return true;
}
function dibujaCaidos() {
  for (const { z, t } of caidos) {
    const [x, y] = px(z.x, z.y),
      e = (reloj - t) / DURA_CAIDO;
    if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
    g.save();
    g.globalAlpha = Math.min(1, Math.max(0, (1 - e) * 1.6));
    g.translate(x, y);
    const cae = Math.min(1, e * 5);
    g.scale(1 + 0.1 * cae, 1 - 0.18 * cae); // se aplasta contra el suelo
    disco(0, 0, 13 * TAM, "#140c0899"); // mancha de quemado
    dibujaZombi(z, 0, 0);
    g.restore();
  }
}
// Cuántas te quedan, debajo del marcador de la misión y no sobre el botón
function dibujaContadorBombas() {
  if (!jugando) return;
  const y = amigo.juntos ? 84 : 56;
  g.fillStyle = "#14213dd9";
  g.fillRect(8, y, 58, 28);
  g.save();
  g.translate(25, y + 15);
  g.rotate(-0.5);
  g.scale(1.15, 1.15);
  dibujaBote(bombas > 0);
  g.restore();
  g.font = "800 17px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = bombas ? "#fff" : "#ff5a5a";
  g.fillText(bombas, 52, y + 15);
}
function dibujaBombaSuelta(x, y) {
  disco(x, y, (17 + Math.sin(reloj * 4) * 3) * TAM * 1.1, "#ff9d1c55");
  disco(x + 3, y + 5, 9 * TAM, "#0005");
  g.save();
  g.translate(x, y);
  g.rotate(-0.5);
  g.scale(TAM * 1.7, TAM * 1.7);
  dibujaBote(false);
  g.restore();
}
