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
    disparo: "jugador", golpe: "jugador", muere: "jugador", dano: "jugador", lanza: "jugador", explota: "jugador",
    grunido: "zombis", chillido: "zombis", salto: "zombis", gargajea: "zombis", escupe: "zombis", latigazo: "zombis",
    jefeGrune: "zombis", jefeAmenaza: "zombis", jefeJunta: "zombis", jefeLanza: "zombis",
    rugido: "avisos", jefeMuere: "avisos",
    libre: "avisos", cura: "avisos", victoria: "avisos", derrota: "avisos",
  };
  const BAJA_FONDO = { rugido: 2.4, jefeMuere: 2.2, dano: 0.4, libre: 0.9, victoria: 1.4, derrota: 2.4 }; // segundos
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

  // Chasquidos secos de hueso, cada vez más separados
  function dientes(cuantos, espera, vol) {
    for (let i = 0; i < cuantos; i++) ruido("bandpass", al(1900, 2900), 1300, 0.035, vol * (1 - i / cuantos / 2), espera + i * (0.05 + i * 0.006), 7);
  }

  /* Un alarido hecho como lo hace una garganta: cuerdas vocales que nunca vibran dos veces igual,
     se quiebran y dejan escapar aire, y una boca que se abre y se va cerrando.
     Devuelve las muestras ya calculadas, porque así de irregular no se puede con osciladores */
  function grito(hz, { tono: base, ronco, aire, largo, traqueteo = 0, altura, dura }) {
    const n = Math.floor(hz * dura),
      seco = new Float32Array(n),
      // Azar que cambia suave: "ritmo" veces por segundo
      vaga = (ritmo) => {
        let a = al(-1, 1), b = al(-1, 1), p = 0;
        return () => {
          p += (ritmo * 32) / hz;
          if (p >= 1) [a, b, p] = [b, al(-1, 1), 0];
          return a + (b - a) * p * p * (3 - 2 * p);
        };
      },
      // Línea que pasa por puntos [parte del grito, valor]
      curva = (puntos, x) => {
        let i = 1;
        while (i < puntos.length - 1 && x > puntos[i][0]) i++;
        const [x0, y0] = puntos[i - 1], [x1, y1] = puntos[i],
          k = Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
        return y0 + (y1 - y0) * k * k * (3 - 2 * k);
      },
      FUERZA_VOZ = [[0, 0], [0.035, 1], [0.4, 0.85], [0.68, 0.4], [0.9, 0.07], [1, 0]],
      FUERZA_AIRE = [[0, 0.25], [0.05, 0.6], [0.45, 0.7], [0.72, 0.6], [0.92, 0.2], [1, 0]],
      ABIERTA = [[0, 0.35], [0.1, 1], [0.45, 0.9], [0.85, 0.25], [1, 0.1]],
      lento = vaga(3), medio = vaga(11), pulso = vaga(6), rasgo = vaga(4), abre = vaga(5),
      traca = vaga(27),
      // Un hocico es un tubo parejo, sin la forma de vocal de una boca humana. "largo" en cm: una persona tiene 17
      tubos = [1, 3, 5, 7, 9, 11].map((m, k) => {
        const f = (8750 / largo) * m;
        return { c: f * 0.8, a: f * 1.12, w: 60 + f * 0.09, v: k ? 0.85 ** (k - 1) : 0.3, y1: 0, y2: 0, mueve: vaga(5) };
      });
    let fase = 0, ciclo = 1, golpe = 1, par = 0, previo = 0, sopla = 0, e1 = 0, e2 = 0,
      roto, paso, fVoz, fAire;
    for (let i = 0; i < n; i++) {
      // Lo que cambia despacio se calcula cada 32 muestras, para que no tarde en un celular
      if (i % 32 === 0) {
        const x = i / n,
          boquea = Math.max(0, Math.min(1, curva(ABIERTA, x) + abre() * 0.13));
        roto = Math.max(0, Math.min(1, ronco + rasgo() * 0.45)); // a ratos se quiebra más
        paso = (base * curva(altura, x) * (1 + lento() * 0.07 + medio() * 0.035)) / hz;
        // El traqueteo corta la voz a golpes disparejos, como un gruñido de animal grande
        fVoz = curva(FUERZA_VOZ, x) * (1 + pulso() * 0.22) * (1 - traqueteo * Math.max(0, 0.5 + traca()));
        fAire = 0.4 * aire * curva(FUERZA_AIRE, x);
        for (const t of tubos) {
          const f = (t.c + (t.a - t.c) * boquea) * (1 + t.mueve() * 0.05),
            r = Math.exp((-Math.PI * t.w * (1 + roto * 0.5)) / hz);
          t.r2 = r * r;
          t.k = 2 * r * Math.cos((2 * Math.PI * f) / hz);
          t.g = ((1 - t.r2) / 2) * t.v;
        }
      }
      fase += paso * ciclo;
      if (fase >= 1) {
        fase -= 1;
        par ^= 1;
        ciclo = 1 + al(-0.05, 0.05) * roto; // cada vibración dura distinto
        golpe = 1 - Math.random() * 0.35 * roto - (par ? 0.5 * roto : 0); // y pega distinto
      }
      // Las cuerdas se abren despacio y se cierran de golpe
      const abierto = fase < 0.62 ? Math.sin(2.534 * fase) ** 2 : fase < 0.78 ? Math.cos(9.817 * (fase - 0.62)) : 0,
        flujo = abierto * golpe;
      sopla += (al(-1, 1) - sopla) * 0.5;
      const entra = ((flujo - previo) / paso / 9) * fVoz + sopla * fAire * (0.35 + abierto * 0.9);
      previo = flujo;
      let sale = 0;
      for (const t of tubos) {
        const y = t.g * (entra - e2) + t.k * t.y1 - t.r2 * t.y2;
        t.y2 = t.y1;
        t.y1 = y;
        sale += y;
      }
      e2 = e1;
      e1 = entra;
      seco[i] = sale;
    }
    return seco;
  }
  // Mezcla varias gargantas, raspa un poco y agrega el eco de la calle
  function mezclaGritos(hz, voces) {
    const largo = Math.max(...voces.map((v) => (v.espera || 0) + v.dura)) + 0.7,
      d = new Float32Array(Math.floor(hz * largo));
    for (const v of voces) {
      const g = grito(hz, v), ini = Math.floor((v.espera || 0) * hz);
      let e = 0;
      for (const m of g) e += m * m;
      const k = v.vol / Math.sqrt(e / g.length);
      for (let i = 0; i < g.length; i++) d[ini + i] += g[i] * k;
    }
    let pico = 0;
    for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 1.1);
    // Eco de la calle: muchos rebotes sueltos al azar, para que no zumbe
    const limpio = d.slice();
    for (let k = 0; k < 36; k++) {
      const s = al(0.02, 0.6),
        v = 0.16 * Math.exp(-s * 5) * (Math.random() < 0.5 ? -1 : 1),
        q = Math.floor(s * hz);
      let opaco = 0;
      for (let i = q; i < d.length; i++) {
        opaco += (limpio[i - q] - opaco) * 0.45;
        d[i] += opaco * v;
      }
    }
    for (const m of d) pico = Math.max(pico, Math.abs(m));
    const fin = hz * 0.15;
    for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, (d.length - i) / fin) / pico;
    return d;
  }
  // tono en hertz; ronco, aire y traqueteo de 0 a 1; largo = centímetros de garganta; espera en segundos
  const CAE = [[0, 0.75], [0.1, 1.25], [0.3, 1.05], [0.55, 0.9], [0.8, 0.6], [1, 0.42]]; // cómo sube y cae el tono
  const GRITO_JEFE = [
    { tono: 56, ronco: 0.6, aire: 0.22, largo: 44, traqueteo: 0.6, altura: CAE, dura: 2.3, vol: 1 },
    { tono: 83, ronco: 0.85, aire: 0.2, largo: 34, traqueteo: 0.75, altura: CAE, dura: 2.2, vol: 0.8, espera: 0.04 },
  ];
  let gritado;
  function gritoFinal() {
    if (!gritado) {
      const hz = 22050,
        d = mezclaGritos(hz, GRITO_JEFE);
      gritado = ctx.createBuffer(1, d.length, hz);
      gritado.getChannelData(0).set(d);
    }
    return gritado;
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
    /* El jefe: toma aire, ruge con tres gargantas a la vez (una honda, una ronca
       y un alarido encima) y termina castañeteando los dientes */
    rugido() {
      ruido("bandpass", 300, 1100, 0.4, 0.5, 0, 1.5);
      voz({ f: 58, fin: 36, dur: 2.1, vol: 1, boca: [[240, 720, 1], [600, 1350, 0.8]], gorgoteo: 11, espera: 0.3 });
      voz({ f: 91, fin: 50, dur: 1.8, vol: 0.75, boca: [[420, 950, 1], [1500, 800, 0.6]], gorgoteo: 21, espera: 0.34 });
      voz({ f: 330, fin: 130, dur: 1.2, vol: 0.4, boca: [[1100, 700, 1], [2600, 1500, 0.8]], gorgoteo: 43, espera: 0.45 });
      tono("sine", 62, 28, 1.8, 0.7, 0.3);
      dientes(9, 2.1, 0.8);
    },
    // Te busca: alarido que se desploma y un golpe en el suelo. Es largo: suena cada varios segundos
    jefeGrune() {
      voz({ f: 260, fin: 45, dur: 2.2, vol: 0.8, boca: [[1000, 300, 1], [2300, 700, 0.7]], gorgoteo: 34 });
      voz({ f: 80, fin: 30, dur: 2.5, vol: 1, boca: [[600, 220, 1], [1200, 450, 0.7]], gorgoteo: 9 });
      ruido("lowpass", 500, 60, 0.7, 1, 1.7);
      tono("sine", 90, 26, 0.9, 0.5, 1.7);
      dientes(12, 2.2, 0.6);
    },
    // Avisa el golpe: toma aire y ruge corto
    jefeAmenaza() {
      ruido("bandpass", 350, 1300, 0.25, 0.6, 0, 1.5);
      voz({ f: 64, fin: 48, dur: 0.95, vol: 1, boca: [[260, 800, 1], [650, 1450, 0.8]], gorgoteo: 13, espera: 0.12 });
      voz({ f: 97, fin: 70, dur: 0.85, vol: 0.7, boca: [[450, 1000, 1], [1500, 900, 0.6]], gorgoteo: 23, espera: 0.14 });
    },
    // Junta ácido: arcadas hondas, con burbujas espesas
    jefeJunta() {
      for (const [f, e] of [[60, 0], [68, 0.27], [78, 0.52]])
        voz({ f, fin: f * 0.8, dur: 0.38, vol: 0.9, boca: [[250, 620, 1], [750, 1200, 0.5]], gorgoteo: 15, espera: e });
      for (let i = 0; i < 9; i++) ruido("bandpass", al(260, 420), al(600, 900), 0.08, 0.7, i * 0.08, 8);
    },
    // Lanza ácido: vomita con un rugido y el ácido sale a chorros
    jefeLanza() {
      voz({ f: 88, fin: 46, dur: 0.9, vol: 1, boca: [[850, 300, 1], [1600, 700, 0.7]], gorgoteo: 20 });
      ruido("bandpass", 1300, 350, 0.5, 0.8, 0.02, 0.8);
      for (let i = 0; i < 4; i++) ruido("bandpass", al(500, 900), 220, 0.14, 0.8, 0.06 + i * 0.07, 3);
    },
    // Muere: un bramido gutural que se extiende, se quiebra y se apaga en puro aire
    jefeMuere() {
      const s = ctx.createBufferSource(),
        v = ctx.createGain();
      s.buffer = gritoFinal();
      v.gain.value = 0.5;
      s.connect(v).connect(salida);
      s.start();
    },
    // Golpea: el tentáculo corta el aire, truena contra el suelo y el jefe ladra
    latigazo() {
      ruido("bandpass", 250, 1500, 0.18, 0.8, 0, 1);
      ruido("lowpass", 900, 70, 0.35, 1.3, 0.12);
      ruido("bandpass", 420, 160, 0.25, 1, 0.13, 1);
      voz({ f: 105, fin: 48, dur: 0.6, vol: 0.9, boca: [[700, 260, 1], [1400, 600, 0.7]], gorgoteo: 24, espera: 0.08 });
    },
    lanza: () => ruido("bandpass", 450, 1700, 0.2, 0.7, 0, 1.5),
    // Estalla, el fuego prende de golpe y sigue tronando mientras arde
    explota() {
      ruido("lowpass", 1500, 90, 0.5, 1.4);
      tono("sine", 130, 32, 0.5, 0.8);
      ruido("bandpass", 350, 1100, 0.55, 0.8, 0.08, 0.8);
      for (let i = 0; i < 22; i++) ruido("bandpass", al(900, 2600), 500, al(0.03, 0.08), al(0.25, 0.7), 0.35 + i * 0.15 + al(0, 0.1), 3);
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
  // Calcula el grito del jefe desde antes, para que no se trabe al derrotarlo
  son.preparar = () => ctx && gritoFinal();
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
