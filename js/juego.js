/* Cada misión tiene su propio mapa, centrado en su edificio principal:
   radio     metros del centro a la orilla; el minimapa muestra justo esto
   inicio    metros desde el centro (derecha, abajo) donde empieza el personaje
   lugares   los que hay que liberar, con los zombis que cuida cada uno
   sueltos   zombis repartidos por las calles; estorban, pero no cuentan para ganar */
const MISIONES = [
  {
    nombre: "El Santuario",
    rotulos: ["EL SANTUARIO", "PLAZUELA ROSALES"],
    historia: "Los zombis tomaron el centro. Libera estos dos lugares para abrirte paso.",
    lat: 24.808215,
    lon: -107.400559,
    radio: 300,
    inicio: [271, 258],
    lugares: [
      { nombre: "el Santuario", lat: 24.808201, lon: -107.400579, zombis: 15 },
      { nombre: "la Plazuela Rosales", lat: 24.809443, lon: -107.401689, zombis: 15 },
    ],
    sueltos: 25,
    mapa: "datos/santuario/map.osm",
    edificios: "datos/santuario/edificios.geojson",
  },
  {
    nombre: "La Catedral",
    rotulos: ["LA CATEDRAL", "PLAZUELA OBREGÓN"],
    historia: "La horda se juntó en la Catedral. En la plazuela te pueden rodear por todos lados.",
    lat: 24.808711,
    lon: -107.394109,
    radio: 300,
    inicio: [-281, 252],
    lugares: [
      { nombre: "la Catedral", lat: 24.808711, lon: -107.394109, zombis: 15 },
      // Al final, porque es abierta y te rodean por todos lados
      { nombre: "la Plazuela Obregón", lat: 24.809408, lon: -107.394393, zombis: 22 },
    ],
    sueltos: 30,
    mapa: "datos/map.osm",
    edificios: "datos/culiacan.geojson",
  },
  {
    nombre: "La Lomita",
    rotulos: ["LA LOMITA"],
    historia: "Queda la horda más grande. Libera La Lomita para salvar Culiacán.",
    lat: 24.78954,
    lon: -107.393502,
    radio: 300,
    inicio: [-269, -267],
    lugares: [
      // La escalinata y el templo: dos zonas, pero para el jugador es un solo lugar
      { nombre: "La Lomita", lat: 24.790309, lon: -107.393532, zombis: 15 },
      { nombre: "La Lomita", lat: 24.78954, lon: -107.393502, zombis: 20 },
    ],
    sueltos: 35,
    // Por dónde puede salir el jefe final
    jefe: [[-22, 38], [20, 0], [-26, -30], [-2, -90]],
    parque: true, // el terreno del templo se dibuja en lomita.js
    mapa: "datos/lomita/map.osm",
    edificios: "datos/lomita/edificios.geojson",
  },
];
// Avance guardado en el navegador: misión elegida y última desbloqueada (empiezan en 0)
const guardado = (clave) => {
  try {
    return Math.max(0, Math.min(MISIONES.length - 1, +localStorage.getItem(clave) || 0));
  } catch (e) {
    return 0;
  }
};
const guarda = (clave, valor) => {
  try {
    localStorage.setItem(clave, valor);
  } catch (e) {}
};
// TEMPORAL, para probar: al abrir el juego entra directo a esta misión. Con 0 se juega normal
const PRUEBA = 0;
let probando = PRUEBA > 0;
try {
  if (sessionStorage.getItem("culiacan_directo")) probando = false; // elegiste otra en MISIONES
} catch (e) {}
let desbloqueada = Math.max(guardado("culiacan_desbloqueada"), PRUEBA - 1);
// Quien llega invitado juega la misión de su amigo, aunque no la haya desbloqueado
const NUMERO = amigo.mision !== null
    ? Math.max(0, Math.min(amigo.mision, MISIONES.length - 1))
    : probando ? PRUEBA - 1 : Math.min(guardado("culiacan_mision"), desbloqueada),
  MISION = MISIONES[NUMERO];
// Cambiar de misión carga la página de nuevo, con el otro mapa
function irAMision(n) {
  if (amigo.juntos) return amigo.pasarA(n); // no mueve la misión en la que te quedaste jugando solo
  guarda("culiacan_mision", n);
  try {
    sessionStorage.setItem("culiacan_directo", 1); // al volver, sin pasar por la portada
  } catch (e) {}
  location.reload();
}
const LAT = MISION.lat,
  LON = MISION.lon,
  RADIO = MISION.radio,
  D = (RADIO + 60) / 110540,
  BB = [LAT - D, LON - D, LAT + D, LON + D];
const $ = (id) => document.getElementById(id),
  cv = $("c"),
  g = cv.getContext("2d"),
  mi = $("mini").getContext("2d");
const KX = 111320 * Math.cos((LAT * Math.PI) / 180),
  KY = 110540,
  xy = (la, lo) => [(lo - LON) * KX, -(la - LAT) * KY];
let calles = [],
  casas = [],
  verdes = [],
  aguas = [],
  lugares = [],
  yo = { x: 0, y: 0 },
  W,
  H,
  listo = false,
  teclas = {},
  dedo = null,
  halladas = new Set(),
  msgT;
try {
  halladas = new Set(JSON.parse(localStorage.getItem("culiacan") || "[]"));
} catch (e) {}
let tactil = false;
function resize() {
  const r = devicePixelRatio || 1;
  // Solo en pantallas táctiles el juego termina arriba de la botonera
  tactil = matchMedia("(pointer: coarse)").matches;
  const botonera = tactil ? (innerHeight <= 500 ? 120 : 180) : 0;
  document.body.classList.toggle("tactil", tactil);
  document.body.style.setProperty("--botonera", botonera + "px");
  document.body.style.setProperty("--palanca", Math.min(botonera - 30, innerWidth * 0.38) + "px");
  W = innerWidth;
  H = innerHeight - botonera;
  cv.width = W * r;
  cv.height = H * r;
  cv.style.width = W + "px";
  cv.style.height = H + "px";
  g.setTransform(r, 0, 0, r, 0, 0);
}
addEventListener("resize", resize);
resize();

function leer(texto) {
  if (texto.trim()[0] === "{")
    return JSON.parse(texto).elements.map((e) => ({
      t: e.type,
      tags: e.tags || {},
      pts:
        e.type === "way" && e.geometry
          ? e.geometry.map((p) => xy(p.lat, p.lon))
          : e.type === "node"
            ? [xy(e.lat, e.lon)]
            : [],
    }));
  const doc = new DOMParser().parseFromString(texto, "text/xml"),
    nodos = {},
    out = [];
  const tags = (el) =>
    Object.fromEntries(
      [...el.getElementsByTagName("tag")].map((t) => [t.getAttribute("k"), t.getAttribute("v")]),
    );
  for (const n of doc.getElementsByTagName("node")) {
    const p = xy(+n.getAttribute("lat"), +n.getAttribute("lon"));
    nodos[n.getAttribute("id")] = p;
    const t = tags(n);
    if (t.name) out.push({ t: "node", tags: t, pts: [p] });
  }
  for (const w of doc.getElementsByTagName("way"))
    out.push({
      t: "way",
      tags: tags(w),
      pts: [...w.getElementsByTagName("nd")].map((n) => nodos[n.getAttribute("ref")]).filter(Boolean),
    });
  return out;
}
const caja = (p) => {
  const x = p.map((q) => q[0]),
    y = p.map((q) => q[1]);
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
};
function armar(els) {
  calles = [];
  casas = [];
  verdes = [];
  aguas = [];
  lugares = [];
  const vistos = new Set();
  for (const e of els) {
    const t = e.tags,
      p = e.pts;
    if (!p.length) continue;
    const o = { p, b: caja(p), n: t.name };
    if (e.t === "way") {
      if (t.highway)
        calles.push({
          ...o,
          a: /primary|secondary|trunk/.test(t.highway)
            ? 13
            : /footway|path|steps|cycleway|pedestrian/.test(t.highway)
              ? 4
              : 8,
          peaton: /footway|path|pedestrian/.test(t.highway),
          escalera: t.highway === "steps",
          servicio: t.highway === "service",
        });
      else if (t.building) casas.push(o);
      else if (t.leisure || t.landuse === "grass") verdes.push(o);
      else if (t.waterway || t.natural === "water")
        aguas.push({ ...o, area: t.natural === "water" || t.waterway === "riverbank" });
    }
    if (
      t.name &&
      !t.highway &&
      !t.waterway &&
      !t.boundary &&
      !t.place &&
      (t.amenity || t.shop || t.tourism || t.historic || t.leisure || t.building || t.office) &&
      !vistos.has(t.name)
    ) {
      vistos.add(t.name);
      const x = p.reduce((s, q) => s + q[0], 0) / p.length,
        y = p.reduce((s, q) => s + q[1], 0) / p.length;
      if (adentro(x, y, 5)) lugares.push({ n: t.name, x, y });
    }
  }
  for (const c of calles) if (!c.peaton) c.a *= ANCHO_CALLES;
  if (!calles.length) throw Error("el archivo no contiene calles");
  let mejor = 1e9;
  for (const c of calles)
    for (const [x, y] of c.p) {
      const d = x * x + y * y;
      if (d < mejor) {
        mejor = d;
        yo = { x, y };
      }
    }
  preparar();
  irAlInicio();
  listo = true;
  contar();
}
// Pone al personaje en la calle más cercana al inicio de la misión, mirando hacia el centro
function irAlInicio() {
  const lejos = (p) => Math.hypot(p.x - MISION.inicio[0], p.y - MISION.inicio[1]),
    s = red.reduce((a, b) => (lejos(b) < lejos(a) ? b : a));
  yo = { x: s.x, y: s.y };
  // El invitado empieza a unos pasos, para que no salgan encimados
  if (amigo.juntos && !dueto.anfitrion) {
    for (let a = 0; a < 6.28; a += 0.39) {
      const x = s.x + Math.cos(a) * 6,
        y = s.y + Math.sin(a) * 6;
      if (!enAsfalto(x, y) || !libre(x, y)) continue;
      yo = { x, y };
      break;
    }
  }
  mira = Math.atan2(-yo.y, -yo.x);
}
function contar() {
  const n = lugares.filter((l) => halladas.has(l.n)).length;
  $("cont").textContent = `Lugares descubiertos: ${n} de ${lugares.length}`;
}
function dentro(x, y, c) {
  const b = c.b;
  if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return false;
  let s = false;
  const p = c.p;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (
      p[i][1] > y !== p[j][1] > y &&
      x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
    )
      s = !s;
  return s;
}
function enCalle(x, y) {
  let r = null,
    m = 1e9;
  for (const c of calles) {
    const b = c.b;
    if (x < b[0] - 12 || x > b[2] + 12 || y < b[1] - 12 || y > b[3] + 12) continue;
    for (let i = 1; i < c.p.length; i++) {
      const [ax, ay] = c.p[i - 1],
        [bx, by] = c.p[i],
        dx = bx - ax,
        dy = by - ay,
        t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))),
        d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
      if (d < m) {
        m = d;
        r = c;
      }
    }
  }
  return m < 12 ? r : null;
}
// Las calles siempre se pueden cruzar, aunque un edificio las cubra
// ¿Está dentro de las barricadas, a más de "margen" metros de ellas?
const adentro = (x, y, margen) => Math.max(Math.abs(x), Math.abs(y)) < RADIO - margen;
function libre(x, y) {
  if (!adentro(x, y, 3)) return false;
  const c = enCalle(x, y);
  if (c && cerca(x, y, c) < c.a / 2) return true;
  return !casas.some((h) => dentro(x, y, h));
}
function cerca(x, y, c) {
  let m = 1e9;
  for (let i = 1; i < c.p.length; i++) {
    const [ax, ay] = c.p[i - 1],
      [bx, by] = c.p[i],
      dx = bx - ax,
      dy = by - ay,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return m;
}

// Zoom y tamaño de personajes según la pantalla: en celular se aleja un poco la cámara
let E, TAM;
function ajustarZoom() {
  E = Math.max(3.1, Math.min(5, Math.min(innerWidth, innerHeight) / 120));
  TAM = Math.max(0.7, E * 0.22);
}
addEventListener("resize", ajustarZoom);
ajustarZoom();
let arboles = [],
  zombis = [],
  balas = [],
  raton = null,
  cursor = null,
  vida = 100,
  recarga = 0,
  herido = 0,
  jugando = false,
  puntos = 0,
  tiempo = 0, // segundos jugados en esta partida
  alInicio = 0, // zombis con los que empezó
  andar = 0,
  mira = 0,
  proximoGrunido = 0,
  record = 0,
  reloj = 0;
try {
  record = +localStorage.getItem("culiacan_record_mision" + (NUMERO + 1)) || 0;
} catch (e) {}
const azar = (a) => a[(Math.random() * a.length) | 0];
function aviso(t) {
  $("msg").textContent = t;
  $("msg").style.display = "block";
  clearTimeout(msgT);
  msgT = setTimeout(() => ($("msg").style.display = "none"), 2500);
}
function puntosCalle() {
  const r = [];
  for (const c of calles)
    for (let i = 1; i < c.p.length; i++) {
      const [a, b] = [c.p[i - 1], c.p[i]],
        n = Math.max(1, (Math.hypot(b[0] - a[0], b[1] - a[1]) / 25) | 0);
      for (let k = 0; k < n; k++)
        r.push({
          x: a[0] + ((b[0] - a[0]) * k) / n,
          y: a[1] + ((b[1] - a[1]) * k) / n,
          a: c.a,
          dx: b[0] - a[0],
          dy: b[1] - a[1],
        });
    }
  return r;
}
let red = [];
// Sube o baja este número para cambiar el ancho de las calles
const ANCHO_CALLES = 2.4;
// Recorre hacia afuera las esquinas de los edificios que invaden una calle
function despejarCalles() {
  const area = (p) =>
    Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
  const largo = (p) =>
    p.reduce((s, [x, y], i) => s + Math.hypot(p[(i + 1) % p.length][0] - x, p[(i + 1) % p.length][1] - y), 0);
  for (const h of casas) {
    const antes = area(h.p);
    h.p = h.p.map(([x, y]) => {
      for (const c of calles) {
        const m = c.a / 2 + 1,
          b = c.b;
        if (c.peaton || x < b[0] - m || x > b[2] + m || y < b[1] - m || y > b[3] + m) continue;
        for (let i = 1; i < c.p.length; i++) {
          const [ax, ay] = c.p[i - 1],
            [bx, by] = c.p[i],
            dx = bx - ax,
            dy = by - ay,
            t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))),
            qx = ax + t * dx,
            qy = ay + t * dy,
            d = Math.hypot(x - qx, y - qy);
          if (d > 0 && d < m) {
            x = qx + ((x - qx) / d) * m;
            y = qy + ((y - qy) / d) * m;
          }
        }
      }
      return [x, y];
    });
    h.b = caja(h.p);
    delete h.em;
    // Los edificios que quedan aplastados o estirados al ensanchar la calle se quitan
    const despues = area(h.p);
    h.roto =
      Math.abs(despues - antes) > 0.5 &&
      (despues < antes * 0.45 || despues > antes * 1.4 || (despues < antes * 0.8 && (2 * despues) / largo(h.p) < 2));
  }
  casas = casas.filter((h) => !h.roto);
}
function nombresDeCalles() {
  const puestos = [];
  g.font = "700 14px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  for (const c of calles) {
    if (!c.n || c.peaton || !ve(c.b)) continue;
    for (let i = 1; i < c.p.length; i++) {
      const [x1, y1] = px(...c.p[i - 1]),
        [x2, y2] = px(...c.p[i]),
        x = (x1 + x2) / 2,
        y = (y1 + y2) / 2;
      if (Math.hypot(x2 - x1, y2 - y1) < g.measureText(c.n).width * 0.8) continue;
      if (puestos.some((p) => p.n === c.n && Math.hypot(p.x - x, p.y - y) < 450)) continue;
      puestos.push({ n: c.n, x, y });
      let a = Math.atan2(y2 - y1, x2 - x1);
      if (Math.abs(a) > Math.PI / 2) a += Math.PI;
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillText(c.n, 0, -12);
      g.restore();
    }
  }
  g.textBaseline = "alphabetic";
}
function preparar() {
  if (MISION.parque) ponerParque();
  despejarCalles();
  red = puntosCalle().filter((p) => adentro(p.x, p.y, 10));
  arboles = [];
  for (const p of red)
    if (Math.random() < 0.3) {
      const l = Math.hypot(p.dx, p.dy) || 1,
        l2 = Math.random() < 0.5 ? 1 : -1,
        x = p.x - (p.dy / l) * (p.a / 2 + 2) * l2,
        y = p.y + (p.dx / l) * (p.a / 2 + 2) * l2;
      if (!casas.some((h) => dentro(x, y, h)) && !enAsfalto(x, y)) arboles.push([x, y, 1.5 + Math.random()]);
    }
  for (const v of verdes)
    for (let i = 0; i < 60; i++) {
      const x = v.b[0] + Math.random() * (v.b[2] - v.b[0]),
        y = v.b[1] + Math.random() * (v.b[3] - v.b[1]);
      if (dentro(x, y, v)) arboles.push([x, y, 2 + Math.random() * 1.5]);
    }
  if (MISION.parque) sembrarParque();
}
function enAsfalto(x, y) {
  const c = enCalle(x, y);
  return c && cerca(x, y, c) < c.a / 2 + 0.5;
}
// Ponlo en false para pasear sin zombis
const CON_ZOMBIS = true;
// Objetivo: liberar los lugares de la misión. Todos los zombis aparecen al empezar y no salen más
const VIDA_VERDE = 3, // tiros que aguanta cada tipo
  VIDA_BRINCADOR = 4, // el más resistente
  VIDA_ESCUPIDOR = 3,
  ALCANCE_BALA = 60, // metros que llega tu disparo; la línea de mira no cambia
  VELOCIDAD_BALA = 70,
  VELOCIDAD_CORRER = 28, // la tuya; caminas a 14
  VELOCIDAD_BRINCADOR = VELOCIDAD_CORRER, // te alcanza aunque corras si te detienes o chocas
  VELOCIDAD_SALTO = 30,
  DISTANCIA_ALERTA = 55, // metros a los que un zombi te descubre
  DISTANCIA_AVISO = 20, // al herir a uno, despiertan los que estén así de cerca de él
  ALCANCE_ACIDO = 45, // metros desde los que escupe
  VELOCIDAD_ACIDO = 24, // tú caminas a 14: alcanzas a hacerte a un lado
  DANO_ACIDO = 12,
  ESPERA_SALTO = 0.4, // segundos agazapado antes de saltar: tu tiempo para esquivarlo
  RADIO_SEGURO = 45, // tamaño del círculo de cada lugar
  BOTIQUINES_SUELTOS = 1, // además de uno cerca de cada lugar
  CURA_BOTIQUIN = 40,
  // Cuando juegan dos: cuántas veces más zombis en las calles y en los lugares, y más vida del jefe
  PARA_DOS = { sueltos: 2, lugares: 1.25, jefe: 1.5, separacion: 15 };
let zonas = [];
// Dos zonas con el mismo nombre cuentan como un solo lugar
const nombresDe = (l) => [...new Set(l.map((z) => z.nombre))];
const liberadas = () => nombresDe(zonas).filter((n) => zonas.every((l) => l.nombre !== n || l.libre)).length;
const hacerZonas = () =>
  MISION.lugares.map((l) => {
    const [x, y] = xy(l.lat, l.lon);
    return { ...l, x, y, libre: false };
  });
function sembrarZombis() {
  zonas = [];
  if (!CON_ZOMBIS) return;
  zonas = hacerZonas();
  const dos = amigo.contigo;
  const aparte = red.filter((p) => Math.hypot(p.x - yo.x, p.y - yo.y) > DISTANCIA_ALERTA + 15); // que no te vean al empezar
  for (const zona of zonas)
    // En las calles más cercanas al lugar
    repartir(
      aparte
        .map((p) => ({ p, d: Math.hypot(p.x - zona.x, p.y - zona.y) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 60)
        .map((c) => c.p),
      Math.round(zona.zombis * (dos ? PARA_DOS.lugares : 1)),
      9,
      zona,
    );
  // Los sueltos van en el resto de las calles, separados para que salgan de uno en uno
  repartir(
    aparte.filter((p) => zonas.every((l) => Math.hypot(p.x - l.x, p.y - l.y) > RADIO_SEGURO + 25)),
    MISION.sueltos * (dos ? PARA_DOS.sueltos : 1),
    dos ? PARA_DOS.separacion : 25,
    null,
  );
  aviso("Libera " + nombresDe(zonas).join(" y ") + ". ¡Sigue la flecha!");
}
// Pone zombis al azar en esos puntos, separados entre sí mientras haya espacio
function repartir(puntos, cuantos, separacion, zona) {
  const quedan = [...puntos].sort(() => Math.random() - 0.5);
  for (let i = 0; i < cuantos && quedan.length; i++) {
    const lugar = quedan.findIndex((p) => zombis.every((z) => Math.hypot(p.x - z.x, p.y - z.y) > separacion)),
      [p] = quedan.splice(Math.max(0, lugar), 1),
      a = Math.random() * Math.PI * 2,
      z = { n: zombis.length, x: p.x, y: p.y, v: 9 + Math.random() * 3, vida: VIDA_VERDE, a, alerta: false, zona };
    // Los brincadores son los más rápidos y los que más aguantan
    if (i % 3 === 0) Object.assign(z, { tipo: "brincador", vida: VIDA_BRINCADOR, estado: "corre", crono: 0 });
    else if (i % 6 === 1) Object.assign(z, { tipo: "escupidor", v: 8, vida: VIDA_ESCUPIDOR, estado: "anda", crono: 1 });
    zombis.push(z);
  }
}
// Botiquines en las calles: la única forma de recuperar vida
let botiquines = [];
function sembrarBotiquines() {
  botiquines = [];
  const pon = (puntos, bomba) => {
    // Separados entre sí, y no donde empiezas
    const p = azar(
      puntos.filter(
        (p) =>
          libre(p.x, p.y) &&
          Math.hypot(p.x - yo.x, p.y - yo.y) > 30 &&
          botiquines.every((b) => Math.hypot(b.x - p.x, b.y - p.y) > 40),
      ),
    );
    if (p) botiquines.push({ n: botiquines.length, x: p.x, y: p.y, bomba });
  };
  for (const l of zonas) pon(red.filter((p) => Math.hypot(p.x - l.x, p.y - l.y) < 70));
  for (let i = 0; i < BOTIQUINES_SUELTOS; i++) pon(red);
  for (let i = 0; i < BOMBAS_SUELTAS; i++) pon(red, 1); // bombas para recoger, se manejan igual
}
function recogerBotiquines() {
  // Con la vida llena, o con todas las bombas que puedes cargar, se quedan para después
  const b = botiquines.find((b) => (b.bomba ? bombas < BOMBAS_MAX : vida < 100) && Math.hypot(b.x - yo.x, b.y - yo.y) < 4);
  if (!b) return;
  botiquines.splice(botiquines.indexOf(b), 1);
  amigo.recogi(b);
  if (b.bomba) {
    bombas++;
    pintaBotonBomba();
    son("cura");
    return aviso("¡Encontraste una bomba!");
  }
  const antes = vida;
  vida = Math.min(100, vida + CURA_BOTIQUIN);
  son("cura");
  aviso("Botiquín: +" + Math.round(vida - antes) + " de vida");
}
function dibujaBotiquines() {
  for (const b of botiquines) {
    const [x, y] = px(b.x, b.y);
    if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
    if (b.bomba) {
      dibujaBombaSuelta(x, y);
      continue;
    }
    const k = TAM * 1.1;
    disco(x, y, (17 + Math.sin(reloj * 4) * 3) * k, "#ffffff40");
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.fillStyle = "#0005";
    g.fillRect(-9, -5, 22, 17);
    g.fillStyle = "#14213d";
    g.fillRect(-5, -11, 10, 5); // asa
    g.fillRect(-12, -9, 24, 18);
    g.fillStyle = "#fff";
    g.fillRect(-10, -7, 20, 14);
    g.fillStyle = "#1fa34a";
    g.fillRect(-2, -5.5, 4, 11);
    g.fillRect(-5.5, -2, 11, 4);
    g.restore();
  }
}
// Un lugar queda libre cuando caen todos sus zombis
function revisarZonas() {
  for (const l of zonas) {
    if (!l.libre && !zombis.some((z) => z.zona === l)) {
      l.libre = true;
      const total = nombresDe(zonas).length,
        faltaParte = zonas.some((z) => z.nombre === l.nombre && !z.libre);
      if (liberadas() < total) son("libre"); // con el último suena la victoria
      aviso(faltaParte ? `¡Bien! Todavía quedan zombis en ${l.nombre}` : `¡Liberaste ${l.nombre}! (${liberadas()} de ${total})`);
    }
  }
}
// Círculo en el suelo: rojo si falta liberar, verde si ya es seguro
function dibujaZonas() {
  g.setLineDash([10, 8]);
  for (const l of zonas) {
    const [x, y] = px(l.x, l.y);
    g.beginPath();
    g.arc(x, y, RADIO_SEGURO * E, 0, 7);
    g.fillStyle = l.libre ? "#52d16022" : "#ff3b3b14";
    g.fill();
    g.strokeStyle = l.libre ? "#52d160" : "#ff5a5a";
    g.lineWidth = 3;
    g.stroke();
  }
  g.setLineDash([]);
}
// Marcador de avance y flecha hacia el lugar pendiente más cercano
function dibujaObjetivo() {
  if (!jugando) return;
  const lejos = (o) => Math.hypot(o.x - yo.x, o.y - yo.y),
    cercano = (l) => l.sort((a, b) => lejos(a) - lejos(b))[0],
    lugar = cercano(zonas.filter((l) => !l.libre));
  if (!lugar) return;
  const suyos = zombis.filter((z) => z.zona === lugar),
    quedan = zombis.filter((z) => z.zona && z.zona.nombre === lugar.nombre).length,
    total = nombresDe(zonas).length,
    meta = lejos(lugar) < 90 ? cercano([...suyos]) : lugar;
  g.font = "700 13px system-ui";
  g.textAlign = "left";
  g.textBaseline = "middle";
  const lineas = [total > 1 ? `Misión ${NUMERO + 1} · ${liberadas()} de ${total} liberados` : `Misión ${NUMERO + 1}`, `Quedan ${quedan} en ${lugar.nombre}`],
    ancho = Math.max(...lineas.map((t) => g.measureText(t).width)) + 20;
  g.fillStyle = "#14213dd9";
  g.fillRect(8, 8, ancho, 44);
  g.fillStyle = "#fca311";
  g.fillText(lineas[0], 18, 21);
  g.fillStyle = "#fff";
  g.fillText(lineas[1], 18, 39);
  if (meta) dibujaFlecha(meta);
}
function dibujaFlecha(meta, color = "#ffee32", orilla = 0.34) {
  const [x, y] = px(meta.x, meta.y);
  if (x > 30 && x < W - 30 && y > 30 && y < H - 30) return; // ya se ve en pantalla
  const a = Math.atan2(y - H / 2, x - W / 2),
    r = Math.min(W, H) * orilla;
  g.save();
  g.translate(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r);
  g.rotate(a);
  g.beginPath();
  g.moveTo(16, 0);
  g.lineTo(-10, -12);
  g.lineTo(-4, 0);
  g.lineTo(-10, 12);
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = "#14213d";
  g.lineWidth = 3;
  g.stroke();
  g.restore();
}
// Corre en zigzag, se agazapa un momento (ahí puedes esquivarlo) y salta en línea recta
function moverBrincador(z, d, dt) {
  z.crono += dt;
  if (z.estado === "corre") {
    // Solo zigzaguea y salta si te tiene a la vista; si no, corre directo como los verdes
    const veo = aLaVista(z);
    avanzar(z, z.a + (veo ? Math.sin(z.crono * 7) * 0.8 : 0), VELOCIDAD_BRINCADOR, dt);
    if (veo && d < 18 && z.crono > 0.45) {
      Object.assign(z, { estado: "agazapado", crono: 0 });
      son("chillido", z.x - yo.x, z.y - yo.y);
    }
  } else if (z.estado === "agazapado") {
    if (z.crono > ESPERA_SALTO) {
      Object.assign(z, { estado: "salta", crono: 0, rumbo: z.a });
      son("salto", z.x - yo.x, z.y - yo.y);
    }
  } else {
    z.a = z.rumbo;
    avanzar(z, z.rumbo, VELOCIDAD_SALTO, dt);
    if (z.crono > 0.55) Object.assign(z, { estado: "corre", crono: 0 });
  }
}
// Se acerca hasta tenerte a tiro, junta ácido un momento (ahí avisa) y lo escupe hacia donde estás
let acidos = [];
function moverEscupidor(z, d, dt) {
  z.crono += dt;
  if (z.estado === "anda") {
    const aTiro = d < ALCANCE_ACIDO && aLaVista(z);
    if (aTiro && z.crono > 1.6) {
      Object.assign(z, { estado: "carga", crono: 0 });
      son("gargajea", z.x - yo.x, z.y - yo.y);
    } else if (!aTiro || d > ALCANCE_ACIDO * 0.6) avanzar(z, z.a, z.v + zonas.filter((l) => l.libre).length * 0.3, dt);
  } else if (z.estado === "carga") {
    if (z.crono > 0.5) {
      Object.assign(z, { estado: "escupe", crono: 0 });
      const dx = Math.cos(z.a),
        dy = Math.sin(z.a);
      echarAcido({ x: z.x + dx * 2, y: z.y + dy * 2, dx, dy, t: (ALCANCE_ACIDO * 1.3) / VELOCIDAD_ACIDO });
      son("escupe", z.x - yo.x, z.y - yo.y);
    }
  } else if (z.crono > 0.35) Object.assign(z, { estado: "anda", crono: 0 });
}
function echarAcido(a) {
  acidos.push(a);
  amigo.avisaAcido(a);
}
function moverAcidos(dt) {
  for (const a of acidos) {
    a.x += a.dx * VELOCIDAD_ACIDO * dt;
    a.y += a.dy * VELOCIDAD_ACIDO * dt;
    a.t -= dt;
    const toca = (p) => p && Math.hypot(a.x - p.x, a.y - p.y) < (a.radio || 1.9);
    if (amigo.enPie && toca(amigo.donde)) a.t = 0; // su celular le quita la vida
    else if (vida > 0 && toca(yo)) {
      lastimar(a.dano || DANO_ACIDO);
      a.t = 0;
    } else if (!libre(a.x, a.y)) a.t = 0; // los edificios te cubren
    if (a.t <= 0) chispas.push({ x: a.x, y: a.y, t: reloj });
  }
  acidos = acidos.filter((a) => a.t > 0);
}
// Después de cada golpe hay un respiro en el que nada te hace daño
function lastimar(cuanto) {
  if (herido > 0 || vida <= 0) return;
  herido = 0.8;
  vida -= cuanto;
  son("dano");
  if (vida <= 0 && amigo.enPie) aviso("¡Te derribaron! Tu amigo puede levantarte");
}
// A quién persigue el zombi que se está moviendo: a ti, o a tu amigo si le queda más cerca
let presa = yo;
// ¿Hay línea libre de edificios entre el zombi y su presa?
function aLaVista(z) {
  const d = Math.hypot(presa.x - z.x, presa.y - z.y);
  for (let m = 1.5; m < d; m += 1.5)
    if (!libre(z.x + ((presa.x - z.x) * m) / d, z.y + ((presa.y - z.y) * m) / d)) return false;
  return true;
}
function avanzar(z, angulo, v, dt) {
  v *= frena(z);
  const nx = z.x + Math.cos(angulo) * v * dt,
    ny = z.y + Math.sin(angulo) * v * dt;
  if (libre(nx, z.y)) z.x = nx;
  if (libre(z.x, ny)) z.y = ny;
}
function disparar(angulo) {
  if (!jugando || recarga > 0 || vida <= 0 || tirando) return;
  mira = angulo;
  recarga = 0.22;
  balas.push({ x: yo.x, y: yo.y, dx: Math.cos(angulo), dy: Math.sin(angulo), t: ALCANCE_BALA / VELOCIDAD_BALA });
  son("disparo");
  amigo.dispare(angulo);
}
// Ayuda para el celular: corrige el tiro si hay un zombi casi en la mira. Con 0 se apaga
const AYUDA_GRADOS = 25,
  AYUDA_METROS = 50; // alcanza a los escupidores
function conAyuda(angulo) {
  let mejor = (AYUDA_GRADOS * Math.PI) / 180,
    res = angulo;
  for (const z of zombis) {
    if (Math.hypot(z.x - yo.x, z.y - yo.y) > AYUDA_METROS) continue;
    const a = Math.atan2(z.y - yo.y, z.x - yo.x),
      dif = Math.abs(Math.atan2(Math.sin(a - angulo), Math.cos(a - angulo)));
    if (dif < mejor) {
      mejor = dif;
      res = a;
    }
  }
  return res;
}
function empezar() {
  son.iniciar();
  if (MISION.jefe) son.preparar();
  jugando = true;
  puntos = tiempo = 0;
  proximoGrunido = reloj + 0.5;
  vida = 100;
  zombis = [];
  jefe = null;
  balas = [];
  acidos = [];
  dedo = raton = null;
  reiniciarBombas();
  soltarBotones();
  $("pausar").hidden = false;
  irAlInicio();
  if (amigo.invitado) return amigo.sembrar(); // los mismos zombis que tu amigo
  sembrarZombis();
  alInicio = zombis.length;
  sembrarBotiquines();
  amigo.anunciar(true);
}
let pausado = false,
  pausadoDesde = 0;
function pausar(si) {
  if (!jugando || si === pausado) return;
  pausado = si;
  pausadoDesde = performance.now();
  // Suelta todo para que al volver no siga caminando ni disparando
  teclas = {};
  dedo = raton = null;
  soltarBotones();
  soltarPalanca();
  $("pausa").hidden = !si;
  $("pausar").textContent = si ? "▶" : "⏸";
  $("pausar").setAttribute("aria-label", si ? "Continuar" : "Pausa");
  son.pausa(si);
  amigo.avisar(true);
}
const juntos = (l) => nombresDe(l).join(" y "),
  mayuscula = (t) => t[0].toUpperCase() + t.slice(1);
function volverALaPortada() {
  escenas.ocultar();
  abrirPortada();
}
// Animación que explica la misión; INICIAR empieza a jugar
function presentar() {
  escenas.mostrar({
    tipo: "mision",
    escena: NUMERO,
    titulo: "MISIÓN " + (NUMERO + 1),
    lugares: MISION.rotulos,
    historia: MISION.historia,
    boton: "INICIAR",
    accion: iniciar,
    otro: { texto: "Volver a la portada", accion: volverALaPortada },
  });
}
function resultados(gano, esRecord) {
  const ultima = NUMERO + 1 === MISIONES.length,
    faltan = zonas.filter((l) => !l.libre),
    marca = amigo.juntos ? "" : esRecord ? " ¡Nuevo récord de puntos!" : ` Tu récord: ${record} puntos.`;
  const pantalla = {
    tipo: gano ? "logro" : "derrota",
    escena: NUMERO,
    titulo: "MISIÓN " + (NUMERO + 1),
    segundo: gano ? "CUMPLIDA" : amigo.juntos ? "LOS ALCANZARON" : "TE ALCANZARON",
    datos: [
      ["ZOMBIS", alInicio - zombis.length],
      ["TIEMPO", Math.round(tiempo), true],
      ["PUNTOS", puntos],
    ],
    historia: gano
      ? `${mayuscula(juntos(MISION.lugares))} ${nombresDe(MISION.lugares).length > 1 ? "están" : "está"} a salvo.${ultima ? " ¡Completaste todas las misiones!" : ""}${marca}`
      : `${amigo.juntos ? "Les" : "Te"} faltó ${jefe ? "derrotar al jefe" : "liberar " + juntos(faltan)}.${marca}`,
    boton: !gano ? "REINTENTAR" : ultima ? "REPETIR" : "CONTINUAR",
    accion: gano && !ultima ? () => irAMision(NUMERO + 1) : iniciar,
    otro: gano && !ultima ? { texto: "Repetir esta misión", accion: iniciar } : { texto: "Volver a la portada", accion: volverALaPortada },
  };
  escenas.mostrar(amigo.juntos ? amigo.ajustaFinal(pantalla) : pantalla);
}
function termina(gano) {
  if (!jugando) return;
  jugando = false;
  amigo.avisaFin(gano);
  $("pausar").hidden = true;
  // Si cayó el jefe, primero se oye cómo muere y luego la victoria
  const cayoJefe = gano && jefe;
  if (cayoJefe) setTimeout(() => son("victoria"), 2400);
  else son(gano ? "victoria" : "derrota");
  son.fondo(0, true);
  dedo = raton = null;
  const esRecord = !amigo.juntos && puntos > record; // los puntos de dos no cuentan para tu récord
  if (esRecord) {
    record = puntos;
    guarda("culiacan_record_mision" + (NUMERO + 1), record);
  }
  if (gano && NUMERO + 1 < MISIONES.length && desbloqueada <= NUMERO)
    guarda("culiacan_desbloqueada", (desbloqueada = NUMERO + 1));
  // Un momento para ver el final antes de los resultados
  setTimeout(() => jugando || amigo.solo || resultados(gano, esRecord), cayoJefe ? 1900 : 1100);
}
// Un tiro le dio a un zombi. Los del invitado también cuentan: su celular avisa al de quien invitó
function golpear(z) {
  z.golpeado = reloj;
  if (amigo.invitado) {
    amigo.avisaGolpe(z);
    if (z === jefe && z.vida <= 1) return son("golpe", z.x - yo.x, z.y - yo.y); // su muerte la confirma el otro celular
  } else for (const o of zombis) if (Math.hypot(o.x - z.x, o.y - z.y) < DISTANCIA_AVISO) o.alerta = true;
  if (--z.vida <= 0) cae(z);
  else son("golpe", z.x - yo.x, z.y - yo.y);
}
function cae(z) {
  z.vida = 0;
  dejarCaido(z);
  if (!amigo.invitado) {
    puntos += z === jefe ? 200 : 10;
    amigo.avisaMuerte(z);
  }
  if (z === jefe) {
    z.golpeado = reloj;
    z.estado = "muere";
    son("jefeMuere");
  } else son("muere", z.x - yo.x, z.y - yo.y);
  chispas.push({ x: z.x, y: z.y, t: reloj });
}
function mover(dt) {
  reloj += dt;
  if (jugando) tiempo += dt;
  if (!jugando) return;
  recarga -= dt;
  herido -= dt;
  // Espacio, clic o botón rojo: disparan hacia donde mira el personaje
  if (boton || raton || teclas[" "]) disparar(conAyuda(mira));
  for (const b of balas) {
    // En pasos cortos para que la bala no atraviese a nadie
    for (let i = 0; i < 3 && b.t > 0; i++) {
      b.x += (b.dx * VELOCIDAD_BALA * dt) / 3;
      b.y += (b.dy * VELOCIDAD_BALA * dt) / 3;
      const z = zombis.find((z) => z.vida > 0 && Math.hypot(z.x - b.x, z.y - b.y) < (z.radio || 2.2));
      if (z) {
        b.t = 0;
        if (!b.ajena) golpear(z);
      } else if (!libre(b.x, b.y)) b.t = 0;
    }
    b.t -= dt;
  }
  balas = balas.filter((b) => b.t > 0);
  zombis = zombis.filter((z) => z.vida > 0);
  // El invitado solo revisa si lo tocan: el celular de su amigo es el que mueve a los zombis
  if (amigo.invitado) for (const z of zombis) if (z.alerta && z !== jefe && Math.hypot(yo.x - z.x, yo.y - z.y) < 2.6) lastimar(15);
  for (const z of amigo.invitado ? [] : zombis) {
    presa = amigo.presaDe(z);
    const dx = presa.x - z.x,
      dy = presa.y - z.y,
      d = Math.hypot(dx, dy) || 1;
    // Se quedan en su lugar hasta que te acercas o les disparas
    z.alerta ||= d < DISTANCIA_ALERTA + (z.tipo ? 10 : 0); // brincadores y escupidores huelen de más lejos
    if (!z.alerta) continue;
    z.a = Math.atan2(dy, dx);
    if (z.tipo === "jefe") {
      moverJefe(z, d, dt);
      continue;
    }
    if (d < 2.6) {
      if (presa === yo) lastimar(15);
      continue;
    }
    if (z.tipo === "brincador") moverBrincador(z, d, dt);
    else if (z.tipo === "escupidor") moverEscupidor(z, d, dt);
    else avanzar(z, z.a, z.v + zonas.filter((l) => l.libre).length * 0.3, dt); // más rápidos con cada lugar liberado
  }
  moverAcidos(dt);
  moverBombas(dt);
  if (vida > 0) recogerBotiquines();
  // La tensión sube con los zombis que te persiguen: tres encima ya es el máximo
  let peligro = 0;
  for (const z of zombis) if (z.alerta) peligro += Math.max(0, 1 - Math.hypot(z.x - yo.x, z.y - yo.y) / 60);
  son.fondo(Math.min(1, peligro / 3));
  // Gimen los zombis cercanos, aunque no te hayan visto; más fuerte mientras más cerca
  if (reloj > proximoGrunido && zombis.length) {
    const lejos = (z) => Math.hypot(z.x - yo.x, z.y - yo.y),
      z = zombis.reduce((a, b) => (lejos(b) < lejos(a) ? b : a));
    if (lejos(z) < 90) son(z === jefe ? "jefeGrune" : "grunido", z.x - yo.x, z.y - yo.y);
    proximoGrunido = reloj + (z === jefe ? 4 : 0.8) + Math.random() * 1.2;
  }
  // Con un amigo de pie todavía hay esperanza: puede levantarte
  if (vida <= 0 && !amigo.enPie) {
    if (!amigo.invitado) termina();
  } else {
    revisarZonas();
    if (amigo.invitado) return; // el final lo decide el celular de quien invitó
    // Sin zombis (modo de prueba), el jefe sale al acercarte al templo
    const despejado = zonas.length ? zonas.every((l) => l.libre) : MISION.jefe && (jefe || Math.hypot(yo.x, yo.y) < 50);
    if (despejado) {
      if (MISION.jefe && !jefe) sacarJefe();
      else if (!jefe || jefe.vida <= 0) termina(true);
    }
  }
}
const px = (x, y) => [(x - yo.x) * E + W / 2, (y - yo.y) * E + H / 2];
function poli(p, f) {
  g.beginPath();
  p.forEach((q, i) => g[i ? "lineTo" : "moveTo"](q[0], q[1]));
  g.closePath();
  g.fillStyle = f;
  g.fill();
}
function disco(x, y, r, f) {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = f;
  g.fill();
}

function traza(p) {
  g.beginPath();
  p.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"]((x - yo.x) * E + W / 2, (y - yo.y) * E + H / 2));
}
const ve = (b) =>
  b[2] > yo.x - W / E / 2 - 20 &&
  b[0] < yo.x + W / E / 2 + 20 &&
  b[3] > yo.y - H / E / 2 - 20 &&
  b[1] < yo.y + H / E / 2 + 20;
// ---- Detalles gráficos ----
let chispas = [];
function ventana(a, b, ta, tb, t1, t2) {
  // t recorre la pared a lo largo; u va del suelo (0) a la azotea (1)
  const punto = (t, u) =>
    [0, 1].map((i) => (a[i] + (b[i] - a[i]) * t) * (1 - u) + (ta[i] + (tb[i] - ta[i]) * t) * u);
  poli([punto(t1, 0.25), punto(t2, 0.25), punto(t2, 0.7), punto(t1, 0.7)], "#1b2a4a8c");
}
// Sombra de todos los edificios en un solo trazo, para no oscurecer doble
function sombras(lista) {
  g.beginPath();
  for (const { h } of lista) {
    h.p.forEach((q, i) => {
      const [x, y] = px(...q);
      g[i ? "lineTo" : "moveTo"](x + 12, y + 10);
    });
    g.closePath();
  }
  g.fillStyle = "#1b1f3a3d";
  g.fill();
}
// Pretil interior y, en algunas azoteas, un tinaco o un aire acondicionado
function azotea(techo, n, tono) {
  const cx = techo.reduce((t, p) => t + p[0], 0) / techo.length,
    cy = techo.reduce((t, p) => t + p[1], 0) / techo.length,
    ancho = Math.max(...techo.map((p) => p[0])) - Math.min(...techo.map((p) => p[0])),
    alto = Math.max(...techo.map((p) => p[1])) - Math.min(...techo.map((p) => p[1]));
  if (ancho < 45 || alto < 45) return;
  poli(
    techo.map(([x, y]) => [cx + (x - cx) * 0.82, cy + (y - cy) * 0.82]),
    tono(0.93),
  );
  if (n % 3 === 0) {
    disco(cx + 4, cy + 4, 8, "#0004");
    disco(cx, cy, 8, "#2b2d33");
    disco(cx - 2, cy - 2, 3, "#5b5f6b");
  } else if (n % 3 === 1) {
    g.fillStyle = "#0004";
    g.fillRect(cx - 6, cy - 3, 18, 13);
    g.fillStyle = "#d7dbe0";
    g.fillRect(cx - 9, cy - 7, 18, 13);
    disco(cx, cy - 0.5, 4, "#8d99ae");
  }
}
function arbol(x, y, r) {
  disco(x + 7, y + 8, r, "#1b1f3a40");
  disco(x, y, r, "#1f5c43");
  disco(x - r * 0.25, y - r * 0.2, r * 0.7, "#2f855a");
  disco(x + r * 0.3, y - r * 0.3, r * 0.45, "#48a868");
  disco(x - r * 0.35, y - r * 0.4, r * 0.3, "#8fd18a");
}
// Fogonazo, partículas y luz de atardecer
function efectos() {
  if (jugando && recarga > 0.16) {
    const x = W / 2 + Math.cos(mira) * 30 * TAM,
      y = H / 2 + Math.sin(mira) * 30 * TAM;
    disco(x, y, 7, "#ffb70388");
    disco(x, y, 3, "#fff");
  }
  chispas = chispas.filter((c) => reloj - c.t < 0.5);
  for (const c of chispas) {
    const e = reloj - c.t,
      [x, y] = px(c.x, c.y);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.8 + c.x;
      disco(x + Math.cos(a) * e * 70, y + Math.sin(a) * e * 70, 5 * (1 - e * 2), "#8ac926");
    }
  }
  const luz = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  luz.addColorStop(0, "#ff9e4400");
  luz.addColorStop(1, "#1b1f3a4d");
  g.fillStyle = luz;
  g.fillRect(0, 0, W, H);
}
const ROPAS = ["#6d597a", "#8a5a44", "#457b6d", "#9d4348"];
function linea(puntos, color, ancho) {
  g.strokeStyle = color;
  g.lineWidth = ancho;
  g.beginPath();
  puntos.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y));
  g.stroke();
}
function dibujaBrincador(z, x, y) {
  const salta = z.estado === "salta",
    agazapado = z.estado === "agazapado",
    paso = !z.alerta || agazapado ? 0 : salta ? 0 : Math.sin(reloj * 16) * 4,
    piel = "#a9b89a",
    luz = "#c3cfb4",
    sombra = "#75846a",
    borde = "#171c14";
  // figura rellena con contorno grueso, como los verdes
  const forma = (color, trazo) => {
    g.beginPath();
    trazo();
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = borde;
    g.lineWidth = 1.6;
    g.stroke();
  };
  disco(x + 4, y + (salta ? 16 : 6), 12 * TAM, "#0006");
  g.save();
  g.translate(x, y);
  g.rotate(z.a);
  g.scale(TAM * 1.05, TAM * 1.05);
  if (agazapado) g.translate(Math.sin(reloj * 60), 0); // tiembla antes de saltar
  g.scale(salta ? 1.3 : agazapado ? 0.85 : 1, salta ? 0.88 : agazapado ? 1.12 : 1);
  g.lineCap = g.lineJoin = "round";
  if (salta) for (const l of [-8, 0, 8]) linea([[-16, l], [-32, l]], "#e0c3fc99", 2.5);
  // patas en cuatro: avanzan cruzadas, como un animal
  for (const l of [-1, 1]) {
    const d = paso * l;
    for (const [hombro, codo, mano, grueso] of [
      [[-7, l * 5], [-4 - d, l * 13], [salta ? -18 : -13 - d, l * 11], 5.5], // trasera
      [[4, l * 7], [6 + d, l * 14], [salta ? 20 : 14 + d, l * 9], 5.5], // delantera
    ]) {
      linea([hombro, codo, mano], borde, grueso + 2.8);
      linea([hombro, codo, mano], sombra, grueso);
      linea([hombro, codo], piel, grueso - 1.5);
      const dir = mano[0] > 0 ? 1 : -1;
      for (const g2 of [-3.5, 0, 3.5]) {
        linea([mano, [mano[0] + dir * 4.5, mano[1] + g2]], borde, 2.8);
        linea([mano, [mano[0] + dir * 4, mano[1] + g2 * 0.95]], piel, 1.4);
      }
      forma(piel, () => g.arc(mano[0], mano[1], 3.2, 0, 7));
    }
  }
  // cadera con pantalón roto y lomo ancho en los hombros
  forma("#3d5170", () => g.ellipse(-8, 0, 6, 7, 0, 0, 7));
  forma(piel, () => {
    g.moveTo(-7, -5.5);
    g.quadraticCurveTo(2, -12, 8, -7);
    g.quadraticCurveTo(11, 0, 8, 7);
    g.quadraticCurveTo(2, 12, -7, 5.5);
    g.quadraticCurveTo(-4, 0, -7, -5.5);
  });
  disco(1, -5.5, 2.6, luz);
  // camisa hecha jirones, con la columna y una herida a la vista
  forma("#8c2f2b", () => {
    [[-6, -6], [0, -10], [7, -8], [5, -3], [8, 1], [6, 8], [0, 10], [-6, 6], [-3, 2]].forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](a, b));
    g.closePath();
  });
  disco(1, 4.5, 2.8, "#4d0d0d");
  for (const a of [-3, 0, 3]) disco(a, -1, 1.3, "#ece5cf");
  // cabeza calva, orejas normales, unos mechones
  for (const l of [-1, 1]) forma(sombra, () => g.arc(11, l * 7.2, 2, 0, 7));
  forma(piel, () => g.ellipse(12.5, 0, 7.6, 7, 0, 0, 7));
  disco(9.5, 3.2, 2.6, "#7a1f1f");
  disco(10, 3.4, 1.2, "#ece5cf");
  for (const [a, b, d, e] of [[9, -4, 4.5, -6.5], [8, -1, 3.5, -1.5], [9.5, -5, 7, -8]]) linea([[a, b], [d, e]], "#2e2a22", 1);
  // cuencas hundidas, ojos nublados y desiguales, mandíbula caída
  forma("#2b0b0b", () => g.ellipse(19, 0.8, 2.2, 3.2, 0.25, 0, 7));
  for (const a of [-1, 1.6]) disco(20, a, 0.7, "#d9cf9e");
  for (const [l, r] of [[-1, 2.6], [1, 2]]) {
    disco(15, l * 3.3, r, "#2a2f22");
    disco(15.4, l * 3.3, r * 0.55, "#eef0dc");
  }
  g.restore();
}
// Zombi verde hecho con imagen. Ponlo en false para volver al dibujado con código
const ZOMBI_IMAGEN = true;
// Hoja de 4 x 4 cuadros de 240: filas abajo, arriba, izquierda, derecha; la última columna es el ataque
const HOJA_VERDE = Object.assign(new Image(), { src: "img/zombi_verde2.png" });
function dibujaVerde(z, x, y) {
  if (!HOJA_VERDE.complete || !HOJA_VERDE.naturalWidth) return false;
  const dx = Math.cos(z.a),
    dy = Math.sin(z.a),
    fila = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 2) : dy > 0 ? 0 : 1;
  z.fase ??= Math.random() * 4;
  let col = 0; // quieto hasta que te descubre
  if (z.alerta)
    col = Math.hypot(yo.x - z.x, yo.y - z.y) < 6 ? 3 : [0, 1, 0, 2][((reloj * 6 + z.fase) | 0) % 4];
  const lado = 240 * 0.2 * TAM;
  disco(x + 4, y + 6, 11 * TAM, "#0005");
  if (!z.fuego || !pintaFuego("verde", z.caido ? 3 : cuadroFuego(z), fila, 240, 240, x - lado / 2, y - lado / 2, lado / 240)) g.drawImage(HOJA_VERDE, col * 240, fila * 240, 240, 240, x - lado / 2, y - lado / 2, lado, lado);
  // La herida crece con cada tiro
  if (z.vida < VIDA_VERDE) disco(x, y, (1 + 2 * (VIDA_VERDE - z.vida)) * TAM, "#c1121fcc");
  return true;
}
// Zombi a gatas hecho con imagen. Ponlo en false para volver al dibujado con código
const BRINCADOR_IMAGEN = true;
// Misma cuadrícula que la hoja verde, con celdas de 256: abajo, arriba, izquierda, derecha; la 4ª columna es el salto
const HOJA_PATAS = Object.assign(new Image(), { src: "img/zombi_patas.png" });
function dibujaPatas(z, x, y) {
  if (!HOJA_PATAS.complete || !HOJA_PATAS.naturalWidth) return false;
  const dx = Math.cos(z.a),
    dy = Math.sin(z.a),
    fila = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 2) : dy > 0 ? 0 : 1,
    salta = z.estado === "salta" && !z.caido,
    agazapado = z.estado === "agazapado" && !z.caido;
  z.fase ??= Math.random() * 4;
  const col = salta ? 3 : !z.alerta || agazapado ? 1 : [0, 1, 2, 1][((reloj * 10 + z.fase) | 0) % 4],
    lado = ((256 * TAM) / 2.9) * (agazapado ? 0.88 : 1),
    temblor = agazapado ? Math.sin(reloj * 60) * TAM : 0; // tiembla antes de saltar
  disco(x + 4, y + (salta ? 16 : 6), 12 * TAM, "#0006");
  if (salta)
    for (const l of [-8, 0, 8]) {
      const px0 = -dy * l * TAM,
        py0 = dx * l * TAM;
      linea(
        [
          [x + px0 - dx * 22 * TAM, y + py0 - dy * 22 * TAM],
          [x + px0 - dx * 36 * TAM, y + py0 - dy * 36 * TAM],
        ],
        "#e0c3fc99",
        2.5 * TAM,
      );
    }
  // Si salta ardiendo usa el cuadro estirado, el mismo de cuando cae muerto
  if (!z.fuego || !pintaFuego("brincador", salta || z.caido ? 3 : cuadroFuego(z), fila, 256, 256, x - lado / 2 + temblor, y - lado / 2, lado / 256))
    g.drawImage(HOJA_PATAS, col * 256, fila * 256, 256, 256, x - lado / 2 + temblor, y - lado / 2, lado, lado);
  if (z.vida < VIDA_BRINCADOR) disco(x, y, (1 + 1.5 * (VIDA_BRINCADOR - z.vida)) * TAM, "#c1121fcc");
  return true;
}
/* Zombi que escupe: 8 direcciones (una por fila, desde "hacia abajo" en sentido del reloj)
   y 4 cuadros: quieto o juntando ácido, dos pasos y escupiendo */
const HOJA_ESCUPIDOR = Object.assign(new Image(), { src: "img/zombi_escupidor.png" }),
  // Centro del cuerpo en cada fila, para que no brinque al girar
  CENTRO_ESCUPIDOR = [[108, 63], [115, 66], [118, 73], [118, 77], [108, 88], [98, 79], [98, 74], [98, 72]];
function dibujaEscupidor(z, x, y) {
  if (!HOJA_ESCUPIDOR.complete || !HOJA_ESCUPIDOR.naturalWidth) return false;
  z.fase ??= Math.random() * 2;
  const fila = (Math.round(z.a / (Math.PI / 4)) + 14) % 8,
    col = !z.alerta || z.estado === "carga" ? 0 : z.estado === "escupe" ? 3 : 1 + (((reloj * 5 + z.fase) | 0) % 2),
    [cx, cy] = CENTRO_ESCUPIDOR[fila],
    k = 0.4 * TAM;
  disco(x + 4, y + 6, 11 * TAM, "#0005");
  // Brilla mientras junta el ácido: es la señal para moverte
  if (z.estado === "carga") disco(x, y, (14 + z.crono * 20) * TAM, "#7bff3b55");
  if (!z.fuego || !pintaFuego("escupidor", z.caido ? 3 : cuadroFuego(z), fila, 216, 152, x - cx * k, y - cy * k, k)) g.drawImage(HOJA_ESCUPIDOR, col * 216, fila * 152, 216, 152, x - cx * k, y - cy * k, 216 * k, 152 * k);
  if (z.vida < VIDA_ESCUPIDOR) disco(x, y, (1 + 2 * (VIDA_ESCUPIDOR - z.vida)) * TAM, "#c1121fcc");
  return true;
}
function dibujaAcidos() {
  for (const a of acidos) {
    const [x, y] = px(a.x, a.y),
      t = TAM * (a.radio ? 1.6 : 1); // las del jefe son más grandes
    for (let i = 3; i >= 0; i--)
      disco(x - a.dx * i * 6 * t, y - a.dy * i * 6 * t, (6 - i * 1.2) * t, i ? "#7bff3b77" : "#52d130");
    disco(x, y, 3 * t, "#e4ffd0");
  }
}
function dibujaZombi(z, x, y) {
  if (z.tipo === "jefe") return dibujaJefe(z, x, y);
  if (z.tipo === "escupidor" && dibujaEscupidor(z, x, y)) return;
  if (z.tipo === "brincador") {
    if (BRINCADOR_IMAGEN && dibujaPatas(z, x, y)) return;
    return dibujaBrincador(z, x, y);
  }
  if (ZOMBI_IMAGEN && dibujaVerde(z, x, y)) return;
  z.ropa ??= (Math.random() * ROPAS.length) | 0;
  z.fase ??= Math.random() * 7;
  const t = reloj * 6 + z.fase,
    paso = Math.sin(t) * 5,
    herido = z.vida < VIDA_VERDE;
  disco(x + 4, y + 6, 11 * TAM, "#0005");
  g.save();
  g.translate(x, y);
  g.rotate(z.a + Math.sin(t) * 0.14);
  g.scale(TAM * 1.1, TAM * 1.1);
  g.lineCap = g.lineJoin = "round";
  // pies que arrastra
  disco(paso, -5, 4, "#2b2118");
  disco(-paso * 0.6, 6, 4, "#2b2118");
  // brazos estirados, uno más adelantado que el otro
  for (const [lado, largo] of [
    [-1, 15 + paso * 0.5],
    [1, 13 - paso * 0.5],
  ]) {
    linea([[0, lado * 9], [8, lado * 10], [largo, lado * 6]], "#14281d", 6);
    linea([[0, lado * 9], [8, lado * 10], [largo, lado * 6]], "#7fb069", 3.5);
    for (const dedo of [-2.5, 0, 2.5])
      linea([[largo, lado * 6], [largo + 4, lado * 6 + dedo]], "#7fb069", 1.6);
  }
  // torso con la camisa rota
  g.beginPath();
  g.ellipse(-1, 0, 7, 12, 0, 0, 7);
  g.fillStyle = ROPAS[z.ropa];
  g.fill();
  g.strokeStyle = "#14281d";
  g.lineWidth = 1.5;
  g.stroke();
  poli([[-6, -8], [-1, -6], [-5, -3]], "#7fb069");
  poli([[-7, 5], [-2, 7], [-6, 10]], "#7fb069");
  // cabeza
  disco(2, 0, 8.5, "#14281d");
  disco(2, 0, 7.3, herido ? "#b5c99a" : "#8fbc6a");
  disco(-2, -2.5, 2.6, "#4f7a46");
  linea([[-3, 1], [-7, 3]], "#2b2118", 1.4);
  linea([[-2, -3], [-7, -5]], "#2b2118", 1.4);
  // ojos desiguales y brillantes, y boca
  disco(6, -3.2, 2.6, "#ffee32");
  disco(6.3, 3.2, 1.9, "#ffee32");
  disco(6.8, -3.2, 1, "#c1121f");
  disco(6.8, 3.2, 0.8, "#c1121f");
  linea([[8.5, -1.8], [7.3, 0], [8.5, 1.8]], "#14281d", 1.3);
  if (herido) linea([[0, 2], [4, 6]], "#c1121f", 2);
  g.restore();
}
// Héroe visto desde arriba; el ángulo 0 mira a la derecha
// Sin "quien" eres tú; con él, el amigo con el que juegas
function dibujaHeroe(x, y, quien) {
  const { rumbo, pasos, chamarra, brillo, manga, gorra, visera, insignia, lanza } = quien || { ...amigo.miRopa, rumbo: mira, pasos: andar, lanza: tirando && tirando.t };
  const borde = "#101a30",
    piel = "#e8b384",
    paso = Math.sin(pasos) * 6,
    culatazo = !quien && jugando && recarga > 0.16 ? -2 : 0;
  // figura rellena con contorno, para que resalte sobre la calle
  const forma = (color, trazo) => {
    g.beginPath();
    trazo();
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = borde;
    g.lineWidth = 1.4;
    g.stroke();
  };
  disco(x + 4, y + 6, 12 * TAM, "#0005");
  g.save();
  g.translate(x, y);
  g.rotate(rumbo);
  g.scale(TAM * 1.1, TAM * 1.1);
  g.lineCap = g.lineJoin = "round";
  // botas que dan el paso
  for (const [px0, py] of [[paso, -6], [-paso, 6]])
    forma("#3a2a1c", () => g.ellipse(px0, py, 5.5, 3.6, 0, 0, 7));
  // mochila con su bolsa y correa
  forma("#6b7f3a", () => g.roundRect(-13, -8, 9, 16, 3.5));
  forma("#8aa04c", () => g.roundRect(-12, -4.5, 4, 9, 1.5));
  linea([[-12, -6.5], [-6, -6.5]], "#3d4a20", 1.2);
  // chamarra
  forma(chamarra, () => g.ellipse(-1, 0, 7.5, 12.5, 0, 0, 7));
  linea([[-3, -10.5], [-4.5, -6]], brillo, 1.6);
  // arma: culata de madera, cuerpo y cañón
  g.save();
  g.translate(culatazo, 0);
  forma("#8a5a2b", () => g.roundRect(5, -0.5, 9, 5, 1.5));
  forma("#8d99ae", () => g.roundRect(12, -3, 11, 6, 1.4));
  forma("#56607a", () => g.roundRect(22, -1.8, 7, 3.6, 0.9));
  linea([[14, -1.2], [21, -1.2]], "#eef1f6", 1.2);
  // brazos: mangas y manos sobre el arma; al lanzar una bomba, uno la suelta
  const tira = lanza !== null && lanza !== undefined && lanza < DURA_LANZAR ? brazoLanzando(lanza) : { codo: [8, 9.5], mano: [10, 3.5] };
  for (const brazo of [
    [[-1, -10], [10, -10], [18, -3]],
    [[-1, 10], tira.codo, tira.mano],
  ]) {
    linea(brazo, borde, 6.8);
    linea(brazo, manga, 4.4);
  }
  forma(piel, () => g.arc(19, -2.2, 2.7, 0, 7));
  if (lanza > 0.04 && lanza < SUELTA_BOMBA) {
    g.save();
    g.translate(tira.mano[0] + 2, tira.mano[1] + 1.5);
    g.rotate(-0.7);
    dibujaBote();
    g.restore();
  }
  forma(piel, () => g.arc(tira.mano[0] + 0.5, tira.mano[1] - 0.5, 2.7, 0, 7));
  g.restore();
  // cabeza: orejas y gorra con visera hacia donde mira
  forma(piel, () => g.arc(-0.5, -5.8, 1.9, 0, 7));
  forma(piel, () => g.arc(-0.5, 5.8, 1.9, 0, 7));
  forma(visera, () => g.ellipse(4, 0, 4.5, 4.6, 0, -Math.PI / 2, Math.PI / 2));
  forma(gorra, () => g.arc(-0.5, 0, 6.2, 0, 7));
  linea([[-5.5, 0], [4.5, 0]], visera, 1);
  disco(-0.5, 0, 1.3, insignia);
  disco(-2, -2.8, 1.6, "#ffffff40");
  g.restore();
}
// La orilla del mapa: afuera queda oscuro y una valla de franjas cierra el paso
function dibujaBarricadas() {
  const [x0, y0] = px(-RADIO, -RADIO),
    [x1, y1] = px(RADIO, RADIO);
  if (x0 < -20 && y0 < -20 && x1 > W + 20 && y1 > H + 20) return; // no se ve ninguna orilla
  g.fillStyle = "#14213de6";
  g.beginPath();
  g.rect(-10, -10, W + 20, H + 20);
  g.rect(x0, y0, x1 - x0, y1 - y0);
  g.fill("evenodd");
  g.lineCap = "butt";
  for (const [color, ancho, franjas] of [
    ["#14213d", 3.4, []],
    ["#fff", 2.4, []],
    ["#e8590c", 2.4, [3 * E, 3 * E]],
  ]) {
    g.strokeStyle = color;
    g.lineWidth = ancho * E;
    g.setLineDash(franjas);
    g.strokeRect(x0, y0, x1 - x0, y1 - y0);
  }
  g.setLineDash([]);
  g.lineCap = "round";
}
function dibuja() {
  g.fillStyle = "#d9c7a0";
  g.fillRect(0, 0, W, H);
  g.lineCap = g.lineJoin = "round";
  for (const v of verdes)
    if (ve(v.b)) {
      traza(v.p);
      g.fillStyle = "#74b852";
      g.fill();
    }
  for (const a of aguas)
    if (ve(a.b)) {
      traza(a.p);
      if (a.area) {
        g.fillStyle = "#3fa7d6";
        g.fill();
      } else {
        g.strokeStyle = "#3fa7d6";
        g.lineWidth = 14 * E;
        g.stroke();
      }
    }
  if (MISION.parque) dibujaParque();
  const via = (w, col, f) => {
    for (const c of calles)
      if (ve(c.b) && (!f || f(c))) {
        traza(c.p);
        g.strokeStyle = col(c);
        g.lineWidth = w(c) * E;
        g.lineCap = c.escalera ? "butt" : "round";
        g.stroke();
      }
  };
  via(
    (c) => c.a + (c.propio ? 1.2 : 4),
    (c) => (c.propio ? "#a8916b" : "#b9b2a6"),
  );
  via(
    (c) => c.a,
    (c) => (c.color ? c.color : c.escalera ? "#d8cdb8" : c.peaton ? "#e8b98a" : "#4a4e57"),
  );
  g.setLineDash([12, 16]);
  via(
    () => 0.25,
    () => "#ffd60a",
    (c) => !c.peaton && !c.escalera && c.a >= 8,
  );
  // Escalones: rayas delgadas a todo lo ancho
  g.setLineDash([0.4 * E, 1.4 * E]);
  via(
    (c) => c.a,
    () => "#8f8472",
    (c) => c.escalera,
  );
  g.lineCap = "round";
  g.setLineDash([]);
  if (MISION.parque) adornosDelParque();
  nombresDeCalles();
  dibujaZonas();
  dibujaBotiquines();
  dibujaFuegos();
  dibujaCaidos();
  // El jefe derrotado se queda tirado, debajo de todos
  for (const z of jefe && jefe.vida <= 0 ? [jefe, ...zombis] : zombis) {
    const [x, y] = px(z.x, z.y),
      m = z === jefe ? 260 : 40;
    if (x < -m || x > W + m || y < -m || y > H + m) continue;
    dibujaZombi(z, x, y);
  }
  for (const b of balas) {
    const [x, y] = px(b.x, b.y);
    disco(x, y, 4, "#fff3b0");
  }
  dibujaAcidos();
  // personaje
  const cx = W / 2,
    cy = H / 2;
  amigo.dibuja();
  dibujaHeroe(cx, cy);
  dibujaFuegos(true);
  dibujaVuelos();
  for (const [x0, y0, r, tipo] of arboles) {
    const [x, y] = px(x0, y0);
    if (x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
    // Los árboles se transparentan para no tapar al personaje ni a los zombis
    const tapa = [yo, amigo.donde || yo, ...zombis].some((p) => Math.hypot(p.x - x0, p.y - y0) < r + 4);
    g.globalAlpha = tapa ? 0.4 : 1;
    if (tipo) palmera(x, y, r * E);
    else arbol(x, y, r * E * 0.8);
    g.globalAlpha = 1;
  }
  // edificios con volumen: el techo se desplaza según la distancia a la cámara
  const hs = casas
    .filter((h) => !h.plano && ve(h.b))
    .map((h) => ({ h, d: Math.hypot((h.b[0] + h.b[2]) / 2 - yo.x, (h.b[1] + h.b[3]) / 2 - yo.y) }))
    .sort((a, b) => b.d - a.d);
  sombras(hs);
  const cruzAtras = MISION.parque && yo.x > LOMITA.cruz[0] + 14; // el templo queda entre tú y la cruz
  if (cruzAtras) dibujaCruz();
  for (const { h } of hs) {
    if (emblemas.length) h.em ??= emblemas.some((e) => dentro(e.x, e.y, h));
    if (h.templo) {
      dibujaTemplo();
      continue;
    }
    const n = Math.abs((h.b[0] * 7 + h.b[1] * 3) | 0),
      k = 0.035 + (n % 5) * 0.012,
      base = h.p.map((q) => px(...q)),
      techo = base.map(([x, y]) => [x + (x - cx) * k, y + (y - cy) * k - 8]);
    const col = h.color ? h.color : h.em ? [255, 200, 30] : [
        [231, 111, 81],
        [244, 162, 97],
        [233, 196, 106],
        [42, 157, 143],
        [214, 90, 140],
        [106, 153, 190],
        [240, 230, 210],
      ][n % 7],
      tono = (f) => `rgb(${col.map((c) => Math.min(255, c * f) | 0)})`;
    for (let i = 1; i < base.length; i++) {
      const [a, b] = [base[i - 1], base[i]];
      poli([a, b, techo[i], techo[i - 1]], tono(Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? 0.72 : 0.55));
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // Ventanas planas, dentro de la pared y solo si la pared tiene suficiente fondo
      const fondo = Math.hypot(
        (techo[i - 1][0] + techo[i][0] - a[0] - b[0]) / 2,
        (techo[i - 1][1] + techo[i][1] - a[1] - b[1]) / 2,
      );
      if (fondo < 9) continue;
      for (let t = 10; t < l - 14; t += 18) ventana(a, b, techo[i - 1], techo[i], t / l, (t + 8) / l);
    }
    poli(techo, tono(1.05));
    g.strokeStyle = "#fff9";
    g.lineWidth = 2;
    g.stroke();
    azotea(techo, n, tono);
  }
  if (MISION.parque && !cruzAtras) dibujaCruz();
  dibujaBarricadas();
  g.textAlign = "center";
  g.font = "700 12px system-ui";
  g.lineWidth = 4;
  const rotulo = (t, x, y) => {
    g.strokeStyle = "#14213d";
    g.strokeText(t, x, y);
    g.fillStyle = "#fff";
    g.fillText(t, x, y);
  };
  for (const l of lugares) {
    if (emblemas.some((e) => e.osm === l.n)) continue;
    const [x, y] = px(l.x, l.y);
    if (x < 0 || x > W || y < 0 || y > H) continue;
    if (halladas.has(l.n)) rotulo(l.n, x, y - 12);
    else rotulo("?", x, y - 12);
  }
  g.font = "800 15px system-ui";
  for (const e of emblemas) {
    const [x, y] = px(e.x, e.y);
    if (x < -100 || x > W + 100 || y < -30 || y > H + 30) continue;
    const ancho = g.measureText(e.nombre).width + 16;
    g.fillStyle = "#14213d";
    g.fillRect(x - ancho / 2, y - 30, ancho, 22);
    g.fillStyle = "#ffc81e";
    g.fillText(e.nombre, x, y - 14);
  }
  g.font = "700 12px system-ui";
  efectos();
  dibujaObjetivo();
  dibujaVidaJefe();
  amigo.dibujaDatos();
  dibujaContadorBombas();
  mi.clearRect(0, 0, 160, 160);
  const m = (p) => [80 + (p[0] * 80) / RADIO, 80 + (p[1] * 80) / RADIO];
  mi.strokeStyle = "#8d99ae";
  mi.lineWidth = 1;
  for (const c of calles) {
    mi.beginPath();
    c.p.forEach((p, i) => mi[i ? "lineTo" : "moveTo"](...m(p)));
    mi.stroke();
  }
  const punto = (p, c, r) => {
    mi.fillStyle = c;
    mi.beginPath();
    mi.arc(...m(p), r, 0, 7);
    mi.fill();
  };
  // Los zombis no salen en el minimapa: hay que descubrirlos
  for (const l of zonas) punto([l.x, l.y], l.libre ? "#52d160" : "#ffee32", 6);
  for (const b of botiquines) punto([b.x, b.y], b.bomba ? "#ff9d1c" : "#fff", b.bomba ? 3.5 : 2.5);
  if (amigo.donde) punto([amigo.donde.x, amigo.donde.y], amigo.color, 5);
  // Tú: flecha celeste con borde blanco que apunta hacia donde miras, y un aro que late
  const [mx, my] = m([yo.x, yo.y]),
    late = (reloj * 0.8) % 1;
  mi.strokeStyle = `rgba(76, 217, 255, ${1 - late})`;
  mi.lineWidth = 2;
  mi.beginPath();
  mi.arc(mx, my, 5 + late * 8, 0, 7);
  mi.stroke();
  mi.save();
  mi.translate(mx, my);
  mi.rotate(mira);
  mi.scale(0.6, 0.6); // tamaño de la flecha
  mi.beginPath();
  mi.moveTo(16, 0);
  mi.lineTo(-9, -8);
  mi.lineTo(-3, 0);
  mi.lineTo(-9, 8);
  mi.closePath();
  mi.lineJoin = "round";
  mi.strokeStyle = "#fff";
  mi.lineWidth = 4;
  mi.stroke();
  mi.fillStyle = "#0096ff";
  mi.fill();
  mi.restore();
  if (jugando) {
    g.fillStyle = "#14213d";
    g.fillRect(W / 2 - 13, H / 2 - 19, 26, 5);
    g.fillStyle = vida > 35 ? "#52d160" : "#ff3b3b";
    g.fillRect(W / 2 - 12, H / 2 - 18, Math.max(0, vida) * 0.24, 3);
    if (herido > 0.5) {
      g.fillStyle = "#ff000033";
      g.fillRect(0, 0, W, H);
    }
  }
}
let antes = 0;
function paso(t) {
  requestAnimationFrame(paso);
  const dt = Math.min((t - antes) / 1000, 0.05);
  antes = t;
  if (!listo || portada.visible || escenas.visible) return; // esas pantallas tapan el mapa
  amigo.turno(dt);
  if (pausado || amigo.detenido) return dibuja(); // se sigue dibujando por si giran el celular
  mover(dt);
  // Teclado: un toque solo gira; al mantener, camina girando suavemente. El celular usa la palanca
  let dx = 0,
    dy = 0;
  const rumbo = rumboTeclas();
  if (rumbo !== null && performance.now() - teclaDesde > ESPERA_CAMINAR) {
    const falta = diferencia(rumbo, mira);
    mira += Math.sign(falta) * Math.min(Math.abs(falta), GIRO_POR_SEGUNDO * dt);
    dx = Math.cos(mira);
    dy = Math.sin(mira);
  }
  if (dedo) {
    dx = dedo[0] - W / 2;
    dy = dedo[1] - H / 2;
  }
  if (palanca) {
    // Empujón corto: solo gira. Empujón hasta la orilla: camina
    if (palanca.camina) {
      dx = palanca.x;
      dy = palanca.y;
    } else if (jugando) mira = Math.atan2(palanca.y, palanca.x);
  }
  if (vida <= 0 && caminando) soltarBotones(); // si te levantan, no sales caminando solo
  // Botón Avanzar: va hacia donde mira, aunque no se toque la palanca
  if (corriendo && !(palanca && palanca.camina)) {
    dx = Math.cos(mira);
    dy = Math.sin(mira);
  }
  if (!jugando || (vida <= 0 && amigo.juntos)) dx = dy = 0;
  const l = Math.hypot(dx, dy);
  if (l) {
    andar += dt * (teclas.shift ? 22 : 14);
    mira = Math.atan2(dy, dx);
    const v = ((teclas.shift ? VELOCIDAD_CORRER : 14) * dt) / l,
      nx = yo.x + dx * v,
      ny = yo.y + dy * v,
      atrapado = !libre(yo.x, yo.y);
    if (atrapado || libre(nx, yo.y)) yo.x = nx;
    if (atrapado || libre(yo.x, ny)) yo.y = ny;
  }
  for (const p of lugares)
    // Si hay otro mensaje en pantalla, espera a que se quite para no taparlo
    if (!halladas.has(p.n) && $("msg").style.display !== "block" && Math.hypot(p.x - yo.x, p.y - yo.y) < 18) {
      halladas.add(p.n);
      try {
        localStorage.setItem("culiacan", JSON.stringify([...halladas]));
      } catch (e) {}
      $("msg").textContent = "Descubriste: " + p.n;
      $("msg").style.display = "block";
      clearTimeout(msgT);
      msgT = setTimeout(() => ($("msg").style.display = "none"), 3000);
      contar();
    }
  const c = enCalle(yo.x, yo.y);
  $("calle").textContent = (c && c.n) || "Centro de Culiacán";
  $("mis").textContent = jugando && CON_ZOMBIS
    ? `🧟 quedan ${zombis.length} · ❤ ${Math.max(0, vida)} · ★ ${puntos}`
    : "";
  if (jugando && cursor) mira = Math.atan2(cursor[1] - H / 2, cursor[0] - W / 2);
  dibuja();
  if (jugando) {
    // línea de mira
    g.strokeStyle = "#ffffffaa";
    g.lineWidth = 2;
    g.setLineDash([6, 8]);
    g.beginPath();
    g.moveTo(W / 2 + Math.cos(mira) * 30, H / 2 + Math.sin(mira) * 30);
    g.lineTo(W / 2 + Math.cos(mira) * 140, H / 2 + Math.sin(mira) * 140);
    g.stroke();
    g.setLineDash([]);
  }
  if (jugando && cursor) {
    // mira
    const [x, y] = cursor;
    g.strokeStyle = "#fff";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, 10, 0, 7);
    g.moveTo(x - 16, y);
    g.lineTo(x - 5, y);
    g.moveTo(x + 5, y);
    g.lineTo(x + 16, y);
    g.moveTo(x, y - 16);
    g.lineTo(x, y - 5);
    g.moveTo(x, y + 5);
    g.lineTo(x, y + 16);
    g.stroke();
  }
}
requestAnimationFrame(paso);
// Ajustes del teclado (no afectan al celular)
const ESPERA_CAMINAR = 180, // milisegundos: menos que esto cuenta como toque
  GIRO_POR_SEGUNDO = Math.PI * 3;
let teclaDesde = 0;
const diferencia = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function rumboTeclas() {
  const x = (teclas.arrowright || teclas.d ? 1 : 0) - (teclas.arrowleft || teclas.a ? 1 : 0),
    y = (teclas.arrowdown || teclas.s ? 1 : 0) - (teclas.arrowup || teclas.w ? 1 : 0);
  return x || y ? Math.atan2(y, x) : null;
}
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if ((k === "p" || k === "escape") && !e.repeat) pausar(!pausado);
  if (pausado) return;
  teclas[k] = 1;
  if (k === "b" && !e.repeat) lanzarBomba();
  if (jugando && !e.repeat && /^(arrow(up|down|left|right)|[wasd])$/.test(k)) {
    const rumbo = rumboTeclas();
    if (rumbo !== null) {
      // Cada toque recorre la mitad de lo que falta: dos toques completan el giro
      const falta = diferencia(rumbo, mira),
        cerca = Math.abs(falta) <= (50 * Math.PI) / 180;
      // Si ya mira hacia allá, camina sin esperar
      teclaDesde = Math.abs(falta) < 0.1 ? 0 : performance.now();
      mira = cerca ? rumbo : mira + falta / 2;
    }
  }
  if (jugando && (e.key.startsWith("Arrow") || e.key === " ")) e.preventDefault();
});
addEventListener("keyup", (e) => (teclas[e.key.toLowerCase()] = 0));
addEventListener("blur", () => {
  teclas = {};
  dedo = raton = null;
  pausar(true);
});
document.addEventListener("visibilitychange", () => document.hidden && pausar(true));
$("pausar").onclick = () => {
  $("pausar").blur();
  pausar(!pausado);
};
// En el celular, tocar el juego pausa; con ratón no, porque el clic dispara
cv.onpointerup = (e) => {
  if (pausado) pausar(false);
  else if (tactil && e.pointerType !== "mouse") pausar(true);
};
// El mismo toque que pausó no debe quitar la pausa
$("pausa").onclick = () => performance.now() - pausadoDesde > 350 && pausar(false);
cv.onpointerdown = cv.onpointermove = (e) => {
  if (tactil && e.pointerType !== "mouse") return;
  const abajo = e.type === "pointerdown";
  if (e.pointerType === "mouse") {
    if (abajo || raton) raton = [e.clientX, e.clientY];
  } else if (abajo || dedo) dedo = [e.clientX, e.clientY];
};
const soltar = () => (dedo = raton = null);
addEventListener("pointerup", soltar);
addEventListener("pointercancel", soltar);

// Botonera táctil: la palanca solo gira; Avanzar te lleva hacia donde miras.
// Ponlo en false para que la palanca también camine al empujarla a fondo
const PALANCA_SOLO_GIRA = true;
let palanca = null,
  boton = false,
  corriendo = false;
const zona = $("zona"), // también responde al tocar alrededor de la palanca
  base = $("palanca"),
  perilla = $("perilla");
function moverPalanca(e) {
  const r = base.getBoundingClientRect(),
    max = r.width / 2 - 20;
  let x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2;
  const d = Math.hypot(x, y);
  if (d > max) {
    x *= max / d;
    y *= max / d;
  }
  perilla.style.transform = `translate(${x}px, ${y}px)`;
  // Zona muerta al centro para que no camine con solo rozarla
  palanca = d > 8 ? { x, y, camina: !PALANCA_SOLO_GIRA && d > max * 0.6 } : null;
  cursor = null;
}
function soltarPalanca() {
  palanca = null;
  perilla.style.transform = "";
}
zona.onpointerdown = (e) => {
  zona.setPointerCapture(e.pointerId);
  moverPalanca(e);
};
zona.onpointermove = (e) => {
  if (zona.hasPointerCapture(e.pointerId)) moverPalanca(e);
};
zona.onpointerup = zona.onpointercancel = zona.onlostpointercapture = soltarPalanca;
// Botones: qué hace cada dedo según dónde está. Se puede deslizar de uno a otro sin levantarlo
const botones = $("botones"),
  dedos = new Map(),
  TOQUE = 700, // milisegundos: si dejas la mano apoyada en C más que esto, no lanza
  AMBOS = 6; // pixeles de A y de B, junto a su separación, donde también se corre y dispara a la vez
// true: un toque en Avanzar te pone a caminar y otro te detiene. false: hay que mantenerlo presionado
const AVANZAR_FIJO = true;
let tocoBomba = 0,
  caminando = false;
function accionDe(e) {
  const a = $("correr").getBoundingClientRect(),
    c = $("bomba").getBoundingClientRect(),
    arriba = e.clientY < c.top; // el hueco entre B y C dispara, para no gastar bombas sin querer
  if (arriba && AVANZAR_FIJO) return e.clientX < (a.right + c.left) / 2 ? "correr" : "disparo";
  if (arriba) return e.clientX < a.right - AMBOS ? "correr" : e.clientX < c.left + AMBOS ? "correr disparo" : "disparo";
  return e.clientX < c.left ? "correr" : "bomba";
}
function aplicarBotones() {
  const hace = [...dedos.values()].join(" ").split(" ");
  teclas.shift = corriendo = AVANZAR_FIJO ? caminando : hace.includes("correr");
  boton = hace.includes("disparo");
  for (const b of botones.children) b.classList.toggle("toca", b.id === "correr" ? corriendo : hace.includes(b.id));
}
function soltarBotones() {
  dedos.clear();
  caminando = false;
  aplicarBotones();
}
botones.onpointerdown = (e) => {
  const accion = accionDe(e);
  botones.setPointerCapture(e.pointerId);
  dedos.set(e.pointerId, accion);
  if (accion === "bomba") tocoBomba = e.timeStamp;
  if (accion === "correr") caminando = !caminando;
  aplicarBotones();
};
botones.onpointermove = (e) => {
  if (!dedos.has(e.pointerId)) return;
  const accion = accionDe(e);
  // La bomba solo cuenta si el dedo empezó ahí; al llegar deslizando sigue lo que venía haciendo
  if (accion === "bomba" || accion === dedos.get(e.pointerId)) return;
  dedos.set(e.pointerId, accion);
  aplicarBotones();
};
botones.onpointerup = (e) => {
  // La bomba sale al soltar C, con un toque corto
  if (dedos.get(e.pointerId) === "bomba" && accionDe(e) === "bomba" && e.timeStamp - tocoBomba < TOQUE) lanzarBomba();
  quitarDedo(e);
};
botones.onpointercancel = botones.onlostpointercapture = quitarDedo;
function quitarDedo(e) {
  if (dedos.delete(e.pointerId)) aplicarBotones();
}
$("botonera").oncontextmenu = (e) => e.preventDefault();

const q = `[out:json][timeout:40];(way(${BB});node["name"](${BB}););out body geom;`;
const API = `https://api.openstreetmap.org/api/0.6/map?bbox=${BB[1]},${BB[0]},${BB[3]},${BB[2]}`;
$("enlace").href = API;
// Se juega cuando el mapa ya cargó y el jugador ya tocó INICIAR, en el orden que sea
let mapaCargado = false,
  quiereJugar = false;
function mapaListo() {
  mapaCargado = true;
  $("carga").style.display = "none";
  if (quiereJugar) empezar();
}
function iniciar() {
  son.iniciar(); // el navegador solo permite el sonido después de un toque
  quiereJugar = true;
  escenas.ocultar();
  if (mapaCargado) empezar();
}
// Portada: JUGAR abre tu misión; MISIONES sale cuando ya hay más de una desbloqueada
function abrirPortada() {
  verMisiones(false);
  $("destino").textContent = `Misión ${NUMERO + 1}: ${MISION.nombre}`;
  $("destino").hidden = $("elegir").hidden = !desbloqueada;
  portada.mostrar();
}
function verMisiones(si) {
  $("opciones").hidden = si;
  $("misiones").hidden = !si;
}
function entrarA(n) {
  if (!portada.visible) return;
  son.iniciar();
  if (n !== NUMERO) return irAMision(n);
  presentar();
  portada.ocultar();
}
$("entrar").onclick = () => entrarA(NUMERO);
$("elegir").onclick = () => {
  const volver = document.createElement("button");
  volver.className = "volver";
  volver.textContent = "Volver";
  volver.onclick = () => {
    verMisiones(false);
    portada.redibujar();
  };
  $("misiones").replaceChildren(
    ...MISIONES.slice(0, desbloqueada + 1).map((m, n) => {
      const b = document.createElement("button");
      b.dataset.texto = `${n + 1} ${m.nombre.toUpperCase()}`;
      if (n !== NUMERO) b.dataset.hueca = "";
      b.setAttribute("aria-label", `Misión ${n + 1}: ${m.nombre}`);
      b.append(document.createElement("canvas"));
      b.onclick = () => entrarA(n);
      return b;
    }),
    volver,
  );
  verMisiones(true);
  portada.redibujar();
};
let directo = false;
try {
  directo = probando || sessionStorage.getItem("culiacan_directo");
  sessionStorage.removeItem("culiacan_directo");
} catch (e) {}
if (directo && amigo.mision === null) presentar();
else abrirPortada();
amigo.preparar();
async function bajar() {
  $("estado").textContent = "Cargando el mapa…";
  $("manual").hidden = true;
  // Primero el mapa guardado en el proyecto; internet solo si falta o está dañado
  for (const u of [MISION.mapa, API, "https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(q)]) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(45000) });
      if (!r.ok) throw Error(r.status);
      armar(leer(await r.text()));
      await edificiosLocales();
      mapaListo();
      return;
    } catch (e) {
      console.warn(e);
    }
  }
  if (!listo) {
    $("estado").textContent = "No se pudo cargar el mapa.";
    $("manual").hidden = false;
  }
}
function cargarEdificios(texto) {
  try {
    const nuevas = [];
    for (const f of JSON.parse(texto).features) {
      const q = f.geometry;
      for (const poly of q.type === "Polygon"
        ? [q.coordinates]
        : q.type === "MultiPolygon"
          ? q.coordinates
          : []) {
        const p = poly[0].map(([lo, la]) => xy(la, lo));
        if (p.some(([x, y]) => adentro(x, y, -40))) nuevas.push({ p, b: caja(p) });
      }
    }
    if (!nuevas.length) throw Error("no hay edificios del centro en ese archivo");
    casas = nuevas;
    preparar();
  } catch (x) {
    console.warn("No se pudieron cargar los edificios: " + x.message);
  }
}
// Los edificios de la misión se cargan solos, después del mapa
async function edificiosLocales() {
  try {
    const r = await fetch(MISION.edificios);
    if (r.ok) cargarEdificios(await r.text());
  } catch (e) {}
}
// Lugares emblemáticos: edita datos/emblematicos.json para cambiar nombres o agregar otros
let emblemas = [];
fetch("datos/emblematicos.json")
  .then((r) => r.json())
  .then((l) => {
    // Solo los que caen dentro del mapa de esta misión
    emblemas = l
      .map((e) => {
        const [x, y] = xy(e.lat, e.lon);
        return { ...e, x, y };
      })
      .filter((e) => adentro(e.x, e.y, 15));
    for (const h of casas) delete h.em;
  })
  .catch((e) => console.warn(e));
$("reintentar").onclick = bajar;
$("archivo").onchange = async (e) => {
  try {
    armar(leer(await e.target.files[0].text()));
    await edificiosLocales();
    mapaListo();
  } catch (x) {
    $("estado").textContent = "No pude leer ese archivo: " + x.message;
  }
};
bajar();
