// Sonidos generados con código (Web Audio): no hay archivos que descargar
const son = (() => {
  let ctx, final, blanco, salida, fondo, viento, tenso, mudo = false, revisado = 0;
  // Volumen de cada canal: tus sonidos mandan, los zombis van debajo y el fondo apenas se nota
  const MEZCLA = { jugador: 1, zombis: 0.65, avisos: 0.75, fondo: 0.5 };
  const FUERZA = 1.5;
  let rafaga = 1,
    ultimoTiro = -1;
  const canales = {};
  const CANAL = {
    disparo: "jugador", golpe: "jugador", muere: "jugador", dano: "jugador",
    grunido: "zombis", chillido: "zombis", salto: "zombis", gargajea: "zombis", escupe: "zombis",
    libre: "avisos", cura: "avisos", victoria: "avisos", derrota: "avisos",
  };
  const BAJA_FONDO = { dano: 0.4, libre: 0.9, victoria: 1.4, derrota: 2.4 }; // segundos
  try {
    mudo = localStorage.getItem("culiacan_mudo") === "1";
  } catch (e) {}
  const al = (a, b) => a + Math.random() * (b - a);

  // Sube rápido hasta vol y se apaga en dur segundos
  function volumen(t, vol, dur, ataque = 0.005) {
    const v = ctx.createGain();
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(vol, t + ataque);
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    v.connect(salida);
    return v;
  }
  function filtro(tipo, f1, f2, t, dur, q = 1) {
    const f = ctx.createBiquadFilter();
    f.type = tipo;
    f.Q.value = q;
    f.frequency.setValueAtTime(f1, t);
    f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    return f;
  }
  // Una nota que va de f1 a f2 hertz
  function tono(tipo, f1, f2, dur, vol, espera = 0) {
    const t = ctx.currentTime + espera,
      o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    o.connect(volumen(t, vol, dur));
    o.start(t);
    o.stop(t + dur);
  }
  // Un golpe de ruido filtrado: estallidos, impactos, salpicaduras
  function ruido(tipo, f1, f2, dur, vol, espera = 0, q = 1) {
    const t = ctx.currentTime + espera,
      s = ctx.createBufferSource();
    s.buffer = blanco;
    s.connect(filtro(tipo, f1, f2, t, dur, q)).connect(volumen(t, vol, dur));
    s.start(t, al(0, 0.4));
    s.stop(t + dur);
  }
  /* Una garganta: un zumbido áspero que tiembla y pasa por dos resonancias,
     como la boca al pasar de "uuh" a "aah" */
  function voz({ f, fin, dur, vol, boca, gorgoteo = 22, espera = 0 }) {
    const t = ctx.currentTime + espera,
      o = ctx.createOscillator(),
      temblor = ctx.createOscillator(),
      cuanto = ctx.createGain(),
      pulso = ctx.createGain(),
      rasposo = ctx.createWaveShaper(),
      aire = ctx.createBufferSource(),
      poco = ctx.createGain(),
      env = volumen(t, vol, dur, dur * 0.2);
    o.type = "sawtooth";
    o.frequency.setValueAtTime(f, t);
    o.frequency.linearRampToValueAtTime(f * al(1.1, 1.35), t + dur * 0.35);
    o.frequency.exponentialRampToValueAtTime(fin, t + dur);
    // El gorgoteo: el volumen y el tono vibran deprisa
    temblor.type = "square";
    temblor.frequency.value = gorgoteo * al(0.8, 1.2);
    pulso.gain.value = 0.75;
    cuanto.gain.value = 0.25;
    temblor.connect(cuanto).connect(pulso.gain);
    const desafina = ctx.createGain();
    desafina.gain.value = f * 0.07;
    temblor.connect(desafina).connect(o.frequency);
    rasposo.curve = Float32Array.from({ length: 256 }, (_, i) => Math.tanh((i / 128 - 1) * 4));
    aire.buffer = blanco;
    poco.gain.value = 0.35;
    o.connect(rasposo);
    aire.connect(poco).connect(rasposo);
    rasposo.connect(pulso);
    for (const [a, b, g] of boca) {
      const r = ctx.createGain();
      r.gain.value = g;
      pulso.connect(filtro("bandpass", a, b, t, dur, 5)).connect(r).connect(env);
    }
    for (const n of [o, temblor, aire]) {
      n.start(t);
      n.stop(t + dur);
    }
  }

  const gemidos = [
    // lamento largo
    (v) => voz({ f: al(110, 140), fin: 80, dur: al(1, 1.3), vol: 0.9 * v, boca: [[380, 750, 1], [850, 1250, 0.8]], gorgoteo: 9 }),
    // gruñido rasposo
    (v) => voz({ f: al(85, 110), fin: 70, dur: al(0.6, 0.8), vol: v, boca: [[650, 500, 1], [1300, 1000, 0.7]], gorgoteo: 31 }),
    // quejido agudo
    (v) => voz({ f: al(170, 210), fin: 100, dur: al(0.7, 0.9), vol: 0.7 * v, boca: [[700, 450, 1], [1700, 1100, 0.6]], gorgoteo: 17 }),
  ];

  const efectos = {
    /* Suena muchas veces seguidas: es corto, sin agudos, nunca igual,
       y en una ráfaga cada tiro baja un poco hasta la mitad */
    disparo() {
      const t = ctx.currentTime;
      rafaga = t - ultimoTiro < 0.5 ? Math.max(0.5, rafaga * 0.88) : 1;
      ultimoTiro = t;
      const v = rafaga * al(0.85, 1);
      ruido("lowpass", al(1100, 1600), 180, al(0.08, 0.11), 0.4 * v);
      tono("triangle", al(140, 185), 55, 0.09, 0.35 * v);
    },
    golpe() {
      ruido("bandpass", 1800, 500, 0.1, 2.4, 0, 1.5);
      tono("sine", 160, 60, 0.1, 0.5);
    },
    muere() {
      ruido("bandpass", 1600, 200, 0.22, 0.9, 0, 1.5);
      ruido("bandpass", 700, 150, 0.2, 0.7, 0.09, 3);
      voz({ f: al(190, 240), fin: 55, dur: 0.55, vol: 0.8, boca: [[750, 300, 1], [1400, 700, 0.6]], gorgoteo: 26 });
    },
    grunido: () => gemidos[(Math.random() * gemidos.length) | 0](1),
    chillido: () => voz({ f: 260, fin: 520, dur: 0.55, vol: 0.8, boca: [[900, 1600, 1], [2000, 3000, 0.8]], gorgoteo: 38 }),
    salto() {
      ruido("bandpass", 400, 2500, 0.3, 0.6, 0, 2);
      voz({ f: 420, fin: 200, dur: 0.35, vol: 0.7, boca: [[1000, 700, 1], [2400, 1600, 0.7]], gorgoteo: 45 });
    },
    // El escupidor junta ácido: gárgaras que suben
    gargajea: () => voz({ f: 95, fin: 190, dur: 0.5, vol: 0.8, boca: [[350, 900, 1], [900, 1600, 0.6]], gorgoteo: 16 }),
    escupe() {
      ruido("bandpass", 2200, 500, 0.18, 1.3, 0, 1.5);
      tono("sine", 420, 130, 0.16, 0.35);
    },
    dano() {
      ruido("bandpass", 1400, 300, 0.18, 1.2);
      tono("sine", 130, 40, 0.28, 0.7);
      voz({ f: 230, fin: 150, dur: 0.22, vol: 0.9, boca: [[700, 500, 1], [1200, 900, 0.6]], gorgoteo: 1, espera: 0.03 });
    },
    cura: () => [440, 660].forEach((f, i) => tono("sine", f, f * 1.01, 0.22, 0.3, i * 0.08)),
    libre: () =>
      [523, 659, 784, 1047].forEach((f, i) => {
        tono("triangle", f, f, 0.45, 0.28, i * 0.09);
        tono("sine", f * 2, f * 2, 0.35, 0.08, i * 0.09);
      }),
    victoria: () =>
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => {
        tono("triangle", f, f, 0.4, 0.3, i * 0.16);
        tono("square", f / 2, f / 2, 0.3, 0.06, i * 0.16);
      }),
    derrota: () => {
      [330, 262, 208, 131].forEach((f, i) => tono("triangle", f, f * 0.94, 0.55, 0.35, i * 0.28));
      voz({ f: 120, fin: 60, dur: 1.4, vol: 0.8, boca: [[400, 700, 1], [900, 1100, 0.7]], gorgoteo: 11, espera: 0.9 });
    },
  };

  /* Coloca un sonido a dx, dy metros del jugador: a la izquierda o a la derecha,
     y mientras más lejos, más bajo y más apagado */
  function colocar(dx, dy, canal) {
    const d = Math.hypot(dx, dy),
      apaga = ctx.createBiquadFilter(),
      v = ctx.createGain();
    apaga.type = "lowpass";
    apaga.frequency.value = Math.max(700, 18000 * Math.pow(0.04, d / 90));
    v.gain.value = Math.max(0.3, 1 - d / 100);
    apaga.connect(v);
    if (ctx.createStereoPanner) {
      const lado = ctx.createStereoPanner();
      lado.pan.value = (0.7 * dx) / Math.max(d, 15); // muy cerca casi no se va a un lado
      v.connect(lado).connect(canal);
    } else v.connect(canal);
    return apaga;
  }

  // Viento que va y viene, y un zumbido grave que crece con el peligro
  function iniciarFondo() {
    const t = ctx.currentTime,
      largo = ctx.sampleRate * 6,
      cruce = ctx.sampleRate,
      crudo = new Float32Array(largo + cruce),
      aire = ctx.createBuffer(1, largo, ctx.sampleRate),
      d = aire.getChannelData(0);
    for (let i = 1; i < crudo.length; i++) crudo[i] = crudo[i - 1] * 0.98 + al(-0.1, 0.1);
    // El final se funde con el principio para que no se note la vuelta
    for (let i = 0; i < largo; i++) {
      const k = Math.min(1, i / cruce);
      d[i] = crudo[i] * Math.sqrt(k) + (k < 1 ? crudo[largo + i] * Math.sqrt(1 - k) : 0);
    }
    const oscila = (hz, cuanto, param) => {
      const o = ctx.createOscillator(),
        c = ctx.createGain();
      o.frequency.value = hz;
      c.gain.value = cuanto;
      o.connect(c).connect(param);
      o.start(t);
    };
    const s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter();
    s.buffer = aire;
    s.loop = true;
    f.type = "bandpass";
    f.frequency.value = 450;
    f.Q.value = 0.8;
    oscila(0.07, 200, f.frequency);
    viento = ctx.createGain();
    viento.gain.value = 0;
    s.connect(f).connect(viento).connect(fondo);
    s.start(t);

    const grave = ctx.createBiquadFilter(),
      late = ctx.createGain();
    grave.type = "lowpass";
    grave.frequency.value = 420;
    late.gain.value = 0.7;
    oscila(1.6, 0.3, late.gain);
    tenso = ctx.createGain();
    tenso.gain.value = 0;
    // Dos notas casi iguales y una tercera que choca con ellas
    for (const hz of [82, 83.1, 116]) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = hz;
      o.connect(grave);
      o.start(t);
    }
    grave.connect(late).connect(tenso).connect(fondo);
  }

  // dx, dy: metros desde el jugador. Sin ellos, el sonido va al centro
  function son(nombre, dx, dy) {
    if (!ctx || mudo || ctx.state !== "running") return;
    const canal = canales[CANAL[nombre]];
    salida = dx === undefined ? canal : colocar(dx, dy, canal);
    efectos[nombre]();
    if (BAJA_FONDO[nombre]) {
      const t = ctx.currentTime,
        v = fondo.gain;
      v.cancelScheduledValues(t);
      v.setTargetAtTime(0.35, t, 0.03);
      v.setTargetAtTime(1, t + BAJA_FONDO[nombre], 0.4);
    }
  }
  // peligro va de 0 a 1; se llama en cada cuadro, pero solo ajusta unas veces por segundo
  son.fondo = (peligro, ya) => {
    if (!ctx || (!ya && ctx.currentTime - revisado < 0.2)) return;
    revisado = ctx.currentTime;
    viento.gain.setTargetAtTime(0.12, revisado, 1);
    tenso.gain.setTargetAtTime(0.035 * peligro, revisado, 0.7);
  };
  // Los navegadores solo dejan sonar después de un toque o una tecla
  son.iniciar = () => {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const junta = ctx.createDynamicsCompressor(); // evita que se sature con muchos sonidos a la vez
        final = ctx.createGain();
        final.gain.value = mudo ? 0 : FUERZA;
        junta.connect(final).connect(ctx.destination);
        for (const n in MEZCLA) {
          canales[n] = ctx.createGain();
          canales[n].gain.value = MEZCLA[n];
          canales[n].connect(junta);
        }
        fondo = ctx.createGain(); // aparte del canal, para bajarlo un momento con los avisos
        fondo.connect(canales.fondo);
        blanco = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = blanco.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        iniciarFondo();
      }
      ctx.resume();
    } catch (e) {}
  };
  let enPausa = false;
  const despierta = () => ctx && !enPausa && !document.hidden && ctx.resume();
  son.pausa = (si) => {
    enPausa = si;
    if (si) ctx && ctx.suspend();
    else despierta();
  };
  addEventListener("pointerdown", despierta);
  addEventListener("keydown", despierta);
  // El fondo no debe seguir sonando en otra pestaña
  document.addEventListener("visibilitychange", () => (document.hidden ? ctx && ctx.suspend() : despierta()));

  const boton = document.getElementById("silencio"),
    pinta = () => (boton.textContent = mudo ? "🔇" : "🔊");
  boton.onclick = () => {
    mudo = !mudo;
    if (ctx) final.gain.setTargetAtTime(mudo ? 0 : FUERZA, ctx.currentTime, 0.02);
    boton.blur();
    pinta();
    try {
      localStorage.setItem("culiacan_mudo", mudo ? "1" : "0");
    } catch (e) {}
  };
  pinta();
  return son;
})();
