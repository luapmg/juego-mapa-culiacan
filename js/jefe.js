// El jefe final: una criatura con tentáculos que sale al liberar el último lugar
const VIDA_JEFE = 60, // tiros que aguanta
  VELOCIDAD_JEFE = 17, // metros por segundo; tú caminas a 14 y corres a 28
  FURIA_JEFE = 6, // lo que gana de velocidad conforme pierde vida
  DANO_JEFE = 30, // el golpe de cerca
  ACIDO_JEFE = { dano: 18, radio: 2.6, cada: 1.5 }, // cada bola de ácido; "cada" son los segundos entre lanzamientos
  ALCANCE_JEFE = 24, // metros que llegan los tentáculos
  ANCHO_JEFE = 1; // radianes hacia cada lado de donde apunta
const SONIDOS_ATAQUE = false; // true: también suenan sus ataques (falta elegir esos sonidos)
const HOJA_JEFE = Object.assign(new Image(), { src: "img/zombi_jefe.png?v=2" });
let jefe = null;
// Sale del punto más lejano a ti, para que lo veas venir
function sacarJefe() {
  const lejos = ([x, y]) => Math.hypot(x - yo.x, y - yo.y),
    [x, y] = MISION.jefe.filter((p) => libre(...p)).sort((a, b) => lejos(b) - lejos(a))[0];
  const aguanta = VIDA_JEFE * (amigo.contigo ? PARA_DOS.jefe : 1);
  naceJefe(x, y, aguanta);
  amigo.avisaJefe(x, y, aguanta);
}
function naceJefe(x, y, vida, entera = vida) {
  jefe = { n: 999, x, y, tipo: "jefe", vida, entera, a: 0, alerta: true, estado: "anda", crono: 0, radio: 7 };
  zombis.push(jefe);
  alInicio++;
  son("rugido");
  proximoGrunido = reloj + 4; // que termine el rugido antes de volver a sonar
  aviso("¡Cuidado! Algo enorme viene por " + (amigo.contigo ? "ustedes" : "ti"));
}
// Camino hasta ti rodeando edificios, sobre una cuadrícula de 3 metros
const PASO_JEFE = 3;
let cuadros = null; // qué cuadros están libres: se averigua una sola vez, conforme se necesitan
function caminoJefe(z) {
  const n = Math.ceil((RADIO * 2) / PASO_JEFE) + 1,
    ind = (v) => Math.max(0, Math.min(n - 1, Math.round((v + RADIO) / PASO_JEFE))),
    lugar = (c) => [((c / n) | 0) * PASO_JEFE - RADIO, (c % n) * PASO_JEFE - RADIO];
  cuadros ??= new Int8Array(n * n);
  const pasa = (c) => (cuadros[c] ||= libre(...lugar(c)) ? 1 : 2) === 1,
    fin = ind(z.x) * n + ind(z.y),
    ini = ind(presa.x) * n + ind(presa.y),
    // Se busca desde ti hacia el jefe: cada cuadro recuerda cuál sigue para llegar
    sigue = new Int32Array(n * n).fill(-1),
    cola = [ini];
  sigue[ini] = ini;
  for (let k = 0; k < cola.length && sigue[fin] < 0; k++) {
    const c = cola[k],
      x = (c / n) | 0,
      y = c % n;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const a = x + dx,
        b = y + dy,
        o = a * n + b;
      if (a < 0 || b < 0 || a >= n || b >= n || sigue[o] >= 0) continue;
      if (o !== fin && !pasa(o)) continue;
      if (dx && dy && !(pasa(a * n + y) && pasa(x * n + b))) continue; // no corta esquinas
      sigue[o] = c;
      cola.push(o);
    }
  }
  const camino = [];
  if (sigue[fin] >= 0) for (let c = sigue[fin]; camino.length < 12; c = sigue[c]) {
    camino.push(lugar(c));
    if (c === ini) break;
  }
  return camino;
}
function perseguir(z, v, dt) {
  if (aLaVista(z)) {
    z.camino = null;
    return avanzar(z, z.a, v, dt);
  }
  if (!z.camino || !z.camino.length || reloj > z.recalcula) Object.assign(z, { camino: caminoJefe(z), recalcula: reloj + 0.6 });
  while (z.camino.length > 1 && Math.hypot(z.camino[0][0] - z.x, z.camino[0][1] - z.y) < 1.2) z.camino.shift();
  if (!z.camino.length) return avanzar(z, z.a, v, dt);
  z.a = Math.atan2(z.camino[0][1] - z.y, z.camino[0][0] - z.x);
  avanzar(z, z.a, v, dt);
}
// ¿Te alcanzó el golpe? Con un amigo, cada celular revisa al suyo
function latigazo(z) {
  presa = yo;
  const d = Math.hypot(yo.x - z.x, yo.y - z.y),
    b = Math.atan2(yo.y - z.y, yo.x - z.x) - z.rumbo;
  if (d < 5 || (d < ALCANCE_JEFE && Math.abs(Math.atan2(Math.sin(b), Math.cos(b))) < ANCHO_JEFE && aLaVista(z))) lastimar(DANO_JEFE);
}
function moverJefe(z, d, dt) {
  const furia = 1 - z.vida / z.entera;
  z.crono += dt;
  if (z.estado === "anda") {
    if (d < ALCANCE_JEFE * 0.68 && aLaVista(z)) {
      Object.assign(z, { estado: "carga", crono: 0, rumbo: z.a });
      if (SONIDOS_ATAQUE) son("jefeAmenaza", z.x - yo.x, z.y - yo.y);
    } else if (z.crono > ACIDO_JEFE.cada - 0.5 * furia && d < ALCANCE_ACIDO && aLaVista(z)) {
      Object.assign(z, { estado: "junta", crono: 0 });
      if (SONIDOS_ATAQUE) son("jefeJunta", z.x - yo.x, z.y - yo.y);
    } else {
      // A tiro se acerca despacio y te llena de ácido; si te escondes, corre a buscarte
      const aTiro = d < ALCANCE_ACIDO && aLaVista(z);
      perseguir(z, (VELOCIDAD_JEFE + FURIA_JEFE * furia) * (aTiro ? 0.5 : 1), dt);
    }
  } else if (z.estado === "carga") {
    // Se detiene y la zona se pinta de rojo: es tu aviso para correr
    z.a = z.rumbo;
    if (z.crono > 0.8 - 0.2 * furia) {
      Object.assign(z, { estado: "golpea", crono: 0 });
      if (SONIDOS_ATAQUE) son("latigazo", z.x - yo.x, z.y - yo.y);
      latigazo(z);
    }
  } else if (z.estado === "junta") {
    // Los tentáculos se encienden de verde: busca dónde cubrirte
    if (z.crono > 0.75 - 0.2 * furia) {
      Object.assign(z, { estado: "lanza", crono: 0, rumbo: z.a });
      lanzarAcido(z);
      if (SONIDOS_ATAQUE) son("jefeLanza", z.x - yo.x, z.y - yo.y);
    }
  } else if (z.estado === "lanza") {
    z.a = z.rumbo;
    if (z.crono > 0.5) Object.assign(z, { estado: "anda", crono: 0 });
  } else {
    z.a = z.rumbo;
    if (z.crono > (z.estado === "golpea" ? 0.35 : 0.9 - 0.3 * furia)) Object.assign(z, { estado: z.estado === "golpea" ? "descansa" : "anda", crono: 0 });
  }
}
// Cuatro bolas en abanico: una va directo a ti y las demás te cierran un lado
function lanzarAcido(z) {
  const lado = Math.random() < 0.5 ? 1 : -1;
  for (const i of [-1, 0, 1, 2]) {
    const a = z.a + i * lado * 0.24,
      dx = Math.cos(a),
      dy = Math.sin(a);
    echarAcido({ x: z.x + dx * 9, y: z.y + dy * 9, dx, dy, t: (ALCANCE_ACIDO * 1.3) / VELOCIDAD_ACIDO, dano: ACIDO_JEFE.dano, radio: ACIDO_JEFE.radio });
  }
}
function dibujaJefe(z, x, y) {
  const dx = Math.cos(z.a),
    dy = Math.sin(z.a),
    fila = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 2) : dy > 0 ? 0 : 1,
    muerto = z.estado === "muere" ? reloj - z.golpeado : 0,
    // Columnas 0 a 5: caminar; 6: junta ácido; 7 y 8: lo lanza; 9: salpica; 10 y 11: se desploma
    col =
      z.estado === "muere" ? (muerto < 0.8 ? 10 : 11)
      : z.estado === "junta" ? 6
      : z.estado === "lanza" ? (z.crono < 0.12 ? 7 : z.crono < 0.28 ? 8 : 9)
      : z.estado === "golpea" ? 3
      : z.estado === "anda" ? ((reloj * 9) | 0) % 6
      : 0,
    k = 1.15 * TAM,
    // Al golpear se echa encima
    salto = z.estado === "golpea" ? Math.sin(Math.min(1, z.crono / 0.35) * Math.PI) * 22 * TAM : 0,
    temblor = z.estado === "carga" || z.estado === "junta" ? Math.sin(reloj * 70) * 1.5 * TAM
      : z.estado === "muere" ? Math.sin(reloj * 45) * 2 * TAM * Math.max(0, 1 - muerto / 0.8) // se estremece hasta quedar quieto
      : 0;
  // La zona del latigazo se llena de rojo mientras lo prepara
  if (z.estado === "carga" || z.estado === "golpea") {
    const listo = z.estado === "golpea" ? 1 : Math.min(1, z.crono / 0.7);
    for (const [r, color] of [[1, "#ff5a2a33"], [listo, "#ff5a2a55"]]) {
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, ALCANCE_JEFE * E * r, z.rumbo - ANCHO_JEFE, z.rumbo + ANCHO_JEFE);
      g.closePath();
      g.fillStyle = color;
      g.fill();
    }
  }
  g.beginPath();
  g.ellipse(x + 3, y + 42 * TAM, 84 * TAM, 24 * TAM, 0, 0, 7);
  g.fillStyle = "#0005";
  g.fill();
  const jx = x - 120 * k + temblor + dx * salto,
    jy = y - 165 * k + dy * salto;
  // Ardiendo, su hoja solo trae los pasos (0 a 5): el fuego fuerte está en 1 a 3 y en 5 ya casi se apaga
  const arde = z.fuego && col < 6 && pintaFuego("jefe", z.fuego.dura - z.fuego.t < 0.4 ? 5 : z.fuego.t < 0.3 ? 0 : 1 + (((reloj * 9) | 0) % 3), fila, 240, 240, jx, jy, k);
  if (arde);
  else if (HOJA_JEFE.complete && HOJA_JEFE.naturalWidth) g.drawImage(HOJA_JEFE, col * 240, fila * 240, 240, 240, jx, jy, 240 * k, 240 * k);
  else disco(x, y, 40 * TAM, "#6b2d3c");
  // Mientras ataca no hay cuadros con fuego: se le ponen las llamas encima
  if (z.fuego && !arde && z.vida > 0) for (const [lx, ly] of [[-38, -10], [0, -30], [36, -8], [-15, 12], [20, 14]]) llamarada(x + lx * TAM, y + ly * TAM, (32 + 6 * Math.sin(reloj * 12 + lx)) * TAM);
  // Tres zarpazos blancos que barren la zona del golpe
  if (z.estado === "golpea") {
    const t = Math.min(1, z.crono / 0.3),
      fin = z.rumbo - ANCHO_JEFE + 2 * ANCHO_JEFE * t;
    g.lineCap = "round";
    for (const m of [0.6, 0.75, 0.9]) {
      g.beginPath();
      g.arc(x, y, ALCANCE_JEFE * E * m, Math.max(z.rumbo - ANCHO_JEFE, fin - 0.9), fin);
      g.strokeStyle = `rgba(255,236,210,${0.9 * (1 - t * 0.7)})`;
      g.lineWidth = 6 * TAM;
      g.stroke();
    }
  }
  if (z.golpeado > reloj - 0.12) disco(x, y, 9 * TAM, "#ffffffaa");
}
// Barra de vida y flecha mientras el jefe está vivo
function dibujaVidaJefe() {
  if (!jugando || !jefe || jefe.vida <= 0) return;
  const ancho = Math.min(230, W - 170),
    parte = jefe.vida / jefe.entera;
  g.fillStyle = "#14213dd9";
  g.fillRect(8, 8, ancho, 44);
  g.font = "700 13px system-ui";
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillStyle = "#fca311";
  g.fillText("Derrota al jefe", 18, 21);
  g.fillStyle = "#00000088";
  g.fillRect(18, 33, ancho - 20, 10);
  g.fillStyle = parte > 0.35 ? "#ff5a2a" : "#ff2a2a";
  g.fillRect(18, 33, (ancho - 20) * parte, 10);
  dibujaFlecha(jefe);
}
