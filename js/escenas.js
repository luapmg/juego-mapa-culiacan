// Pantallas de misión: presentación, resultados y derrota
const escenas = (() => {
const { azar, nitidez, lienzo, medir, escribir, gastar, placa, zombi, NOCHE, ALBA } = dibujo;
const $ = (id) => document.getElementById(id), caja = $("mision"), cv = $("vista"), g = cv.getContext("2d");
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
let W, H, R, ancha, cx, suelo, u, S, p = null, desde = 0, visible = false, turno, apagar, contadores = [], cielo, lejos, cerca, horda = [], foco = 0, fija = false;
/* Rótulos con las letras del juego */
function rotulo(c, texto, alto, color, gasto = 0, semilla = 3) {
  const w = medir(texto) * alto / 10, arriba = /[ÁÓ]/.test(texto) ? alto * 0.25 : 2;
  const [q, k] = lienzo(w + 8, alto + arriba + 8);
  if (Array.isArray(color)) { const d = k.createLinearGradient(0, arriba, 0, arriba + alto); color.forEach((x, i) => d.addColorStop(i / (color.length - 1), x)); k.fillStyle = d; }
  else k.fillStyle = color;
  const [m, l] = lienzo(w + 8, alto + arriba + 8);
  escribir(l, texto, 2, arriba, alto, "#fff");
  if (gasto) gastar(l, 0, arriba, w, alto, gasto, alto * 0.09, semilla);
  l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = "source-in"; k.save(); k.fillRect(0, 0, w + 8, alto + arriba + 8); k.restore();
  l.drawImage(q, 0, 0);
  c.width = q.width; c.height = q.height; c.style.width = w + 8 + "px"; c.style.height = alto + arriba + 8 + "px";
  const f = c.getContext("2d"); f.shadowColor = "#04080cdd"; f.shadowBlur = 4 * R; f.shadowOffsetY = 2 * R; f.drawImage(m, 0, 0);
  c.setAttribute("role", "img"); c.setAttribute("aria-label", texto);
  return c;
}
const nuevo = (t, clase) => { const e = document.createElement(t); if (clase) e.className = clase; return e; };
function marca(lista) {
  const [c, k] = lienzo(26, 26); c.style.width = c.style.height = "26px"; k.lineWidth = 3; k.strokeStyle = lista ? "#b8f34a" : "#fca311"; k.beginPath();
  if (lista) { k.lineWidth = 5; k.moveTo(4, 14); k.lineTo(11, 21); k.lineTo(23, 5); }
  else { k.arc(13, 13, 8, 0, 7); for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { k.moveTo(13 + x * 5, 13 + y * 5); k.lineTo(13 + x * 12.5, 13 + y * 12.5); } }
  k.stroke(); return c;
}

function hacerEscena() {
  const n = p.escena * 2, dia = p.tipo === "logro", c = dia ? ALBA : NOCHE, a = azar(11 + n), alto = suelo + 2;
  let k; [cielo, k] = lienzo(W, H);
  const d = k.createLinearGradient(0, 0, 0, suelo); c.cielo.forEach((x, i) => d.addColorStop([0, 0.4, 0.75, 1][i], x)); k.fillStyle = d; k.fillRect(0, 0, W, H);
  if (!dia) for (let i = 0; i < 70; i++) { k.fillStyle = `rgba(255,240,200,${a() * 0.55})`; k.fillRect(a() * W, a() * suelo * 0.6, 1.4, 1.4); }
  const ly = suelo - u * (dia ? 0.2 : 0.55), lr = u * (dia ? 0.3 : 0.34), h = k.createRadialGradient(cx, ly, lr * 0.8, cx, ly, lr * 2.6);
  h.addColorStop(0, dia ? "#fff0b8cc" : "#ffca6a88"); h.addColorStop(1, "#ffca6a00"); k.fillStyle = h; k.fillRect(0, 0, W, suelo);
  const l = k.createRadialGradient(cx - lr * 0.3, ly - lr * 0.3, 0, cx, ly, lr); l.addColorStop(0, c.luna[0]); l.addColorStop(1, c.luna[1]); k.fillStyle = l; k.beginPath(); k.arc(cx, ly, lr, 0, 7); k.fill();
  const t = k.createLinearGradient(0, suelo, 0, H); t.addColorStop(0, c.tierra); t.addColorStop(0.16, dia ? "#241c22" : "#141a1c"); t.addColorStop(1, "#070d14"); k.fillStyle = t; k.fillRect(0, suelo, W, H - suelo);
  const wl = W + S * 0.35 + 40; [lejos, k] = lienzo(wl, alto);
  c.casas.forEach((color, j) => { for (let x = -20; x < wl; ) { const w = u * (0.09 + a() * 0.1), al = u * ((j ? 0.1 : 0.17) + a() * 0.1), q = u * 0.026; k.fillStyle = color; k.fillRect(x, suelo - al, w + 1, al + 2); if (a() < 0.5) { k.beginPath(); k.roundRect(x + w * 0.3, suelo - al - q * 1.7, q * 1.5, q * 1.8, q * 0.4); k.fill(); } x += w; } });
  [cerca, k] = lienzo(W + S, alto);
  const pareja = [[dibujo.santuario, dibujo.rosales], [dibujo.catedral, dibujo.obregon], [dibujo.escalinata]][p.escena], e = u * 0.0088;
  pareja.forEach((f, i) => { k.save(); k.translate(cx + (p.escena === 1 ? 1 - i : i) * S - (i ? 0 : u * 0.06), suelo + 1); k.scale(e, e); f(k, c); k.restore(); });
  fija = pareja.length < 2;
  // Postes con cables entre los dos lugares
  if (!fija) {
  k.strokeStyle = k.fillStyle = c.muro; k.lineWidth = Math.max(1, u * 0.0035); const y = suelo - u * 0.4, x0 = cx + S * 0.5 - u * 0.02;
  k.fillRect(x0, y - u * 0.02, u * 0.012, u * 0.43); k.fillRect(x0 - u * 0.05, y, u * 0.11, u * 0.008);
  for (let j = 0; j < 3; j++) for (const s of [-1, 1]) { const x = x0 + (j - 1) * u * 0.045; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + s * S * 0.4, y + u * (0.13 + j * 0.02), x + s * S * 0.9, y - u * 0.1); k.stroke(); }
  }
  horda = []; const b = azar(31 + n);
  if (!dia) for (const [m, al, baja, v] of [[7, 0.14, 0.012, 1], [5, 0.22, 0.045, 1.12], [3, 0.33, 0.085, 1.35]]) for (let i = 0; i < m; i++) horda.push({ x: ((i + 0.25 + b() * 0.5) / m) * (W + 160), y: suelo + u * baja + b() * u * 0.012, h: u * al * (0.92 + b() * 0.16), d: b() < 0.6 ? 1 : -1, f: b() * 6, v: 0.7 + b() * 0.5, p: v, tipo: Math.floor(b() * 3) });
}
function medidas() {
  R = nitidez(); W = innerWidth; H = innerHeight; cv.width = W * R; cv.height = H * R;
  ancha = W > H; cx = ancha ? W * 0.72 : W / 2; suelo = H * (ancha ? 0.8 : H < 700 ? 0.53 : 0.6);
  u = ancha ? Math.min(W * 0.55, H * 0.78) : Math.min(W * 1.02, H * (H < 700 ? 0.4 : 0.47)); S = Math.max(W * 1.05, u * 1.4);
}
// Pone los textos de cada pantalla; "nueva" repite las animaciones de entrada
function ficha(nueva) {
  const fw = $("ficha").clientWidth, entra = (e, s) => { if (nueva) { e.classList.add("entra"); e.style.animationDelay = s + "s"; } return e; };
  const tw = ancha ? fw * 0.8 : Math.min(W * 0.74, H * 0.36), a1 = tw / medir(p.titulo) * 10 * (p.segundo ? 0.62 : 1);
  const t = rotulo(nuevo("canvas"), p.titulo, a1, p.segundo ? "#fff0c9" : ["#ffcf5a", "#fca311", "#c9340a"], p.segundo ? 24 : 110, 9);
  const titulos = [t]; if (p.segundo) titulos.push(rotulo(nuevo("canvas"), p.segundo, tw / medir(p.segundo) * 10, p.tipo === "logro" ? ["#e4ff9a", "#b8f34a", "#5c9a1c"] : ["#ff9a6a", "#e8421c", "#8f1208"], 90, 15));
  titulos.forEach((x, i) => { if (nueva) { x.classList.add("golpe"); x.style.animationDelay = 0.35 + i * 0.35 + "s"; } }); $("titulo").replaceChildren(...titulos);
  const al = Math.min(24, H * 0.032, (fw - 48) / medir("PLAZUELA OBREGÓN") * 10); contadores = [];
  $("filas").replaceChildren(...(p.lugares || p.datos).map((x, i) => {
    const li = nuevo("li");
    if (p.lugares) { li.append(marca(), rotulo(nuevo("canvas"), x, al, "#fff0c9")); entra(li, [0.9, 3][i]); }
    else { const v = rotulo(nuevo("canvas", "valor"), x[2] ? "0:00" : "0", al, "#fca311"); li.append(marca(p.tipo === "logro"), rotulo(nuevo("canvas"), x[0], al, "#fff0c9"), v); contadores.push({ v, n: x[1], tiempo: x[2], al, t: 1.1 + i * 0.35, visto: -1 }); entra(li, 0.9 + i * 0.35); }
    return li;
  }));
  $("historia").textContent = p.historia; entra($("historia"), p.lugares ? 1.3 : 2);
  const b = $("seguir"); placa(b, p.boton); b.setAttribute("aria-label", p.boton[0] + p.boton.slice(1).toLowerCase()); entra(b, 0.6);
  $("otro").textContent = p.otro ? p.otro.texto : ""; $("otro").hidden = !p.otro;
}
const suave = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// La cámara ve el primer lugar, viaja al segundo y luego va y viene despacio
function camara(t) {
  if (fija) return 0; // un solo lugar: no hay a dónde viajar
  if (quieto) return Math.floor(t / 4) % 2;
  if (t < 7) return suave((t - 2.3) / 1.5);
  const c = (t - 7) % 10; return c < 5 ? 1 - suave(c / 1.8) : suave((c - 5) / 1.8);
}
function cuadro(ms) {
  if (!visible) return;
  turno = requestAnimationFrame(cuadro);
  const t = (ms - desde) / 1000, m = camara(t), x0 = (p.escena === 1 ? 1 - m : m) * S; g.setTransform(R, 0, 0, R, 0, 0);
  g.drawImage(cielo, 0, 0, W, H); g.drawImage(lejos, -x0 * 0.35, 0, lejos.width / R, lejos.height / R); g.drawImage(cerca, -x0, 0, cerca.width / R, cerca.height / R);
  const dia = p.tipo === "logro";
  const niebla = (y, alto, v, op) => { for (let i = 0; i < 4; i++) { const an = W * 0.9 + 200, z = W + an, x = ((((i * an) / 2.2 + t * v - x0) % z) + z) % z - an / 2; g.save(); g.translate(x, y); g.scale(an / 2, alto); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(226,170,96,${op})`); q.addColorStop(1, "rgba(226,170,96,0)"); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); } };
  niebla(suelo - H * 0.025, H * 0.055, 9, dia ? 0.14 : 0.28);
  horda.forEach((z, i) => { if (i === 7 || i === 12) niebla(suelo + H * 0.012, H * 0.04, 13, 0.18); const an = W + 160, x = (((z.x + (quieto ? 0 : z.d * t * z.h * 0.075 * z.v) - x0 * z.p) % an) + an) % an - 80; zombi(g, cx, x, z.y, z.h, z.d, z.f + (quieto ? 0 : t * 1.9 * z.v), z.tipo); });
  if (dia) for (let i = 0; i < 6; i++) { // aves de la mañana
    const x = ((i * 53 + t * (16 + i)) % (W + 60)) - 30, y = suelo * 0.5 + i * 13 + Math.sin(t + i) * 5, a = Math.sin(t * 7 + i) * 4; g.strokeStyle = "#2b2430"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 7, y - a); g.quadraticCurveTo(x - 3, y - 3, x, y); g.quadraticCurveTo(x + 3, y - 3, x + 7, y - a); g.stroke(); }
  else for (let i = 0; i < 18; i++) { const y = suelo - ((i * 97 + t * (14 + (i % 5) * 6)) % (suelo * 0.8)), x = (i * 137.5 + Math.sin(t * 0.8 + i) * 14) % W; g.fillStyle = `rgba(255,150,40,${0.25 + 0.4 * Math.abs(Math.sin(t * 2 + i))})`; g.fillRect(x, y, 1.8, 1.8); }
  if (ancha) { const s = g.createLinearGradient(0, 0, W * 0.56, 0); s.addColorStop(0, "#070d14f2"); s.addColorStop(0.7, "#070d14b0"); s.addColorStop(1, "#070d1400"); g.fillStyle = s; g.fillRect(0, 0, W * 0.56, H); }
  else { const s = g.createLinearGradient(0, suelo + H * 0.015, 0, suelo + H * 0.085); s.addColorStop(0, "#070d1400"); s.addColorStop(1, "#070d14"); g.fillStyle = s; g.fillRect(0, suelo + H * 0.015, W, H); }
  // Resalta el lugar que está viendo la cámara
  const f = m > 0.5 ? 1 : 0; if (f !== foco && p.lugares) { foco = f; [...$("filas").children].forEach((li, i) => li.classList.toggle("lejos", p.lugares.length > 1 && i !== f)); }
  for (const c of contadores) { const n = Math.round(c.n * (quieto ? 1 : suave((t - c.t) / 0.9))); if (n !== c.visto) { c.visto = n; rotulo(c.v, c.tiempo ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}` : String(n), c.al, "#fca311"); } }
}
function armar(nueva) {
  medidas();
  ficha(nueva);
  if (!ancha) {
    // Los zombis quedan arriba de los textos, aunque la pantalla sea chica
    const cabe = Math.min(suelo, $("ficha").offsetTop - H * 0.05);
    u *= cabe / suelo;
    suelo = cabe;
  }
  hacerEscena();
  foco = -1;
}
addEventListener("resize", () => visible && armar(false));
$("seguir").onclick = () => { $("seguir").blur(); if (visible) p.accion(); };
$("otro").onclick = () => { $("otro").blur(); if (visible) p.otro.accion(); };
return {
  /* datos: tipo ("mision", "logro" o "derrota"), escena (0 Santuario, 1 Catedral, 2 La Lomita), titulo, segundo,
     lugares o datos [nombre, número, ¿es tiempo?], historia, boton, accion y otro { texto, accion } */
  mostrar(datos) {
    clearTimeout(apagar);
    cancelAnimationFrame(turno);
    p = datos;
    visible = true;
    caja.hidden = false;
    caja.classList.remove("fuera");
    for (const id of ["historia", "seguir"]) $(id).classList.remove("entra");
    void caja.offsetWidth; // para que las animaciones de entrada empiecen de nuevo
    armar(true);
    desde = performance.now();
    turno = requestAnimationFrame(cuadro);
  },
  // Cambia textos o botones sin repetir las animaciones
  cambiar(datos) {
    if (!visible) return;
    Object.assign(p, datos);
    armar(false);
  },
  ocultar() {
    visible = false;
    caja.classList.add("fuera");
    apagar = setTimeout(() => (caja.hidden = true), 450);
  },
  get visible() {
    return visible;
  },
};
})();
