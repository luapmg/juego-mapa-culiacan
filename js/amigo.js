/* Jugar con un amigo.
   El celular de quien invita (el anfitrión) mueve a los zombis y decide cuándo termina la misión.
   El del invitado los muestra donde están, y le avisa a cuáles les dio.
   Cada celular lleva la vida de su propio jugador: revisa si lo tocan con lo que se ve en su pantalla.
   El enlace lleva la clave de la partida y la misión: ?sala=clave&m=2 */
const amigo = (() => {
  const RETRASO = [110, 400], // ms: se le dibuja un poquito en el pasado, para que camine parejo; más si la red es mala
    CADA = 50, // ms entre avisos de dónde estoy
    ESPERA = 15000, // si se corta la conexión, el juego se detiene hasta este tiempo antes de que el anfitrión siga solo
    CERCA = 5, // metros para levantar al amigo
    LEVANTAR = 2.5, // segundos que hay que quedarse junto a él
    VIDA_AL_LEVANTARSE = 40;
  // Los estados de los zombis viajan como número
  const ESTADOS = ["anda", "corre", "agazapado", "salta", "carga", "escupe", "golpea", "descansa", "junta", "lanza"],
    TIPOS = [undefined, "brincador", "escupidor"];
  // Cada quien tiene su color, el mismo en los dos celulares: rojo quien invita (y quien juega solo), morado quien entra
  const ROJO = { chamarra: "#e63946", brillo: "#ff8089", manga: "#c92a37", gorra: "#2667b0", visera: "#1d4e89", insignia: "#ffd60a", senal: "#ff4d5a", letra: "#ffc2c6" },
    MORADO = { chamarra: "#8338ec", brillo: "#c09bff", manga: "#6a24cf", gorra: "#ffb703", visera: "#c98a00", insignia: "#14213d", senal: "#a66bff", letra: "#d9c2ff" };
  const miRopa = () => (entro && !dueto.anfitrion ? MORADO : ROJO),
    suRopa = () => (dueto.anfitrion ? MORADO : ROJO);
  const $ = (id) => document.getElementById(id);
  const url = new URLSearchParams(location.search);
  let guardada = null;
  try {
    // Si el celular recargó la página del anfitrión al ir a WhatsApp, su partida sigue
    guardada = JSON.parse(sessionStorage.getItem("culiacan_sala"));
  } catch (e) {}
  const invitado = url.get("sala"),
    mision = invitado ? +url.get("m") - 1 || 0 : guardada ? guardada.m : null;
  let clave = invitado || (guardada && guardada.clave), entro = false, pasados = [], desfase = null, enviado = 0, visto = null, seFue = false, busca = 0, tarda = 0, retraso = RETRASO[0];
  let ultimo = null, // lo último que se supo de él, sin suavizar
    cortado = 0, cola = [], todo = null, partida = 0, rescate = 0, solo = false,
    previa = false, yoListo = false, suListo = false; // portada de la misión: empieza cuando los dos tocan INICIAR
  const invitadoEs = () => entro && !dueto.anfitrion,
    contigo = () => entro && !seFue && dueto.estado === "juntos",
    enPie = () => contigo() && (!ultimo || ultimo.v > 0),
    seguro = (o) => entro && dueto.enviar({ ...o, t: Math.round(performance.now()) }, true);

  // ---- Pantalla para invitar y para entrar
  const texto = (titulo, linea, nota = "") => {
    $("salaTitulo").textContent = titulo;
    $("salaTexto").textContent = linea;
    $("salaNota").textContent = nota;
    $("salaMisiones").hidden = true;
  };
  const boton = (id, t, f) => {
    $(id).hidden = !t;
    if (t) $(id).textContent = t;
    $(id).onclick = f;
  };
  const enlace = () => `${location.origin}${location.pathname}?sala=${clave}&m=${mision === null ? NUMERO + 1 : mision + 1}`;
  async function copiar() {
    try {
      await navigator.clipboard.writeText(enlace());
      $("salaCopiar").textContent = "¡Copiado!";
    } catch (e) {
      prompt("Copia este enlace:", enlace()); // en http el navegador no deja copiar solo
    }
  }
  function esperar() {
    $("sala").hidden = false;
    texto(`Misión ${NUMERO + 1}: ${MISION.nombre}`, "Mándale el enlace y regresa aquí. Deja el juego abierto para que pueda entrar.", "Esperando a tu amigo…");
    boton("salaSi", navigator.share && "Enviar enlace", () =>
      navigator.share({ title: "Zombis en Culiacán", text: "Entra a jugar conmigo a Zombis en Culiacán", url: enlace() }).catch(() => {}),
    );
    boton("salaCopiar", "Copiar enlace", copiar);
    boton("salaNo", "Cancelar", salir);
  }
  // Lista de las misiones que ya desbloqueó quien invita
  function elegirMision(titulo, linea, alElegir) {
    $("sala").hidden = false;
    texto(titulo, linea);
    boton("salaSi", null);
    boton("salaCopiar", null);
    $("salaMisiones").replaceChildren(
      ...MISIONES.slice(0, desbloqueada + 1).map((m, n) => {
        const b = document.createElement("button");
        b.textContent = `${n + 1}. ${m.nombre}`;
        b.onclick = () => alElegir(n);
        return b;
      }),
    );
    $("salaMisiones").hidden = false;
  }
  function invitar() {
    son.iniciar();
    if (!desbloqueada) return invitarA(NUMERO);
    elegirMision("Invita a un amigo", "¿En qué misión quieren empezar?", invitarA);
    boton("salaNo", "Cancelar", () => ($("sala").hidden = true));
  }
  function invitarA(n) {
    clave = dueto.clave(16);
    try {
      sessionStorage.setItem("culiacan_sala", JSON.stringify({ clave, m: n }));
    } catch (e) {}
    if (n !== NUMERO) return location.reload(); // carga el otro mapa y ahí muestra el enlace
    esperar();
    dueto.abrir(clave, true);
  }
  function entrar() {
    son.iniciar(); // el navegador solo permite el sonido después de un toque
    boton("salaSi", null);
    boton("salaNo", "Cancelar", salir);
    texto("Entrando…", "Buscando a tu amigo. Pídele que tenga el juego abierto.");
    busca = performance.now();
    dueto.abrir(clave, false);
  }
  function salir() {
    dueto.enviar({ adios: 1 });
    try {
      sessionStorage.removeItem("culiacan_sala");
    } catch (e) {}
    // Un momento para que el aviso alcance a salir
    setTimeout(() => {
      dueto.cerrar();
      location.href = location.pathname;
    }, 150);
  }
  // Pregunta antes de salir, para que nadie se desconecte sin querer
  function confirmarSalida(alQuedarse) {
    $("sala").hidden = false;
    texto("¿Abandonar la partida?", "Te vas a desconectar de tu amigo.");
    boton("salaSi", "Quedarme", alQuedarse || (() => ($("sala").hidden = true)));
    boton("salaCopiar", "Desconectar", salir);
    boton("salaNo", null);
  }
  // Los dos llegan juntos a otra misión: ven su portada mientras se vuelven a conectar
  function verPortada() {
    previa = true;
    $("sala").hidden = true;
    escenas.mostrar({
      tipo: "mision",
      escena: NUMERO,
      titulo: "MISIÓN " + (NUMERO + 1),
      lugares: MISION.rotulos,
      historia: MISION.historia,
      boton: "INICIAR",
      accion() {
        if (yoListo) return;
        son.iniciar();
        yoListo = true;
        escenas.cambiar({ boton: "ESPERANDO", historia: "Esperando a tu amigo…" });
        avisarListo();
      },
      otro: { texto: "Desconectar", accion: () => confirmarSalida() },
    });
    portada.ocultar();
  }
  function avisarListo() {
    dueto.enviar({ e: "listo" }, true);
    siListos();
  }
  function siListos() {
    if (previa && dueto.anfitrion && yoListo && suListo && dueto.estado === "juntos") arrancar();
  }
  function arrancar() {
    previa = false;
    $("sala").hidden = true;
    entro = true;
    document.body.classList.add("condos");
    portada.ocultar();
    iniciar();
  }
  // El anfitrión manda la partida completa: al empezar y cada vez que su amigo se vuelve a conectar
  function anunciar(nueva) {
    if (nueva) partida = dueto.clave(6);
    seguro({
      e: "todo", k: partida, inicio: alInicio, tiempo, puntos,
      zombis: zombis.filter((z) => z !== jefe).map((z) => [z.n, +z.x.toFixed(1), +z.y.toFixed(1), +z.a.toFixed(2), TIPOS.indexOf(z.tipo), z.vida, zonas.indexOf(z.zona), z.alerta ? 1 : 0]),
      libres: zonas.map((l) => l.libre),
      botiquines,
      jefe: jefe && [jefe.x, jefe.y, jefe.vida, jefe.entera],
    });
  }
  function recibeTodo(m) {
    const sigue = entro && jugando && m.k === partida;
    todo = m;
    cola = [];
    partida = m.k;
    if (sigue) return sembrar(); // solo fue un corte: conserva su lugar y su vida
    if (jugando && pausado) pausar(false);
    jugando = false;
    // El mensaje de "¡Conectados!" se alcanza a leer
    if (entro) arrancar();
    else setTimeout(arrancar, previa ? 0 : 900);
  }
  function sembrar() {
    ({ inicio: alInicio, tiempo, puntos } = todo);
    zonas = hacerZonas().map((l, i) => ({ ...l, libre: todo.libres[i] }));
    zombis = todo.zombis.map(([n, x, y, a, tipo, vida, zona, alerta]) => ({ n, x, y, a, tipo: TIPOS[tipo], vida, zona: zonas[zona] || null, alerta: !!alerta, estado: tipo === 1 ? "corre" : "anda", crono: 0 }));
    botiquines = todo.botiquines.map((b) => ({ ...b }));
    acidos = [];
    jefe = null;
    if (todo.jefe) naceJefe(...todo.jefe);
    alInicio = todo.inicio; // ahí ya viene contado el jefe
    if (zonas.some((l) => !l.libre)) aviso("Libera " + nombresDe(zonas).join(" y ") + ". ¡Sigue la flecha!");
  }
  dueto.alCambiar = (e) => {
    if (e === "juntos") {
      desfase = null;
      pasados = [];
      cola = [];
      ultimo = null;
      seFue = false;
      if (entro) {
        aviso("¡Tu amigo volvió!");
        if (dueto.anfitrion && jugando) anunciar();
        return;
      }
      if (previa) {
        // Si el corte fue justo al cambiar de misión, tu amigo sigue en la pantalla anterior
        if (dueto.anfitrion) dueto.enviar({ e: "portada", n: NUMERO }, true);
        return yoListo && avisarListo();
      }
      if (!dueto.anfitrion) dueto.enviar({ e: "listo" }, true); // ya tocó Entrar
      texto("¡Conectados!", "Iniciando partida…");
      boton("salaSi", null);
      boton("salaCopiar", null);
      if (dueto.anfitrion) setTimeout(arrancar, 900); // el invitado empieza cuando le llegan los zombis
    } else if (e === "perdido") {
      cortado = performance.now();
      suListo = false;
      seFue || aviso("Se cortó la conexión con tu amigo. Reconectando…");
    }
    else if (e === "llena") {
      texto("La partida está llena", "Ya hay alguien jugando con ese enlace. Pide uno nuevo.");
      boton("salaNo", "Volver", salir);
    }
  };
  // Si tarda, explica qué puede estar pasando
  setInterval(() => {
    if (previa || dueto.estado !== "buscando" || dueto.anfitrion || performance.now() - busca < 12000) return;
    texto(
      "Entrando…",
      dueto.hallado
        ? "Se encontraron, pero la red no los deja unirse. Prueben con wifi los dos; algunas redes de datos lo bloquean."
        : dueto.conServicio
          ? "Tu amigo todavía no contesta. Pídele que abra el juego y lo deje en pantalla."
          : "No hay conexión con el servicio que los junta. Revisa tu internet.",
      "Seguimos intentando…",
    );
  }, 1000);

  // ---- Lo que se manda y lo que llega
  function avisar(ya) {
    const t = performance.now();
    if (!entro || (!ya && t - enviado < CADA)) return;
    enviado = t;
    const m = { t: Math.round(t), x: +yo.x.toFixed(2), y: +yo.y.toFixed(2), a: +mira.toFixed(3), p: pausado ? 1 : 0, v: Math.max(0, vida), r: +rescate.toFixed(2) };
    if (dueto.anfitrion && jugando) {
      // Solo los que se mueven: los demás siguen donde aparecieron
      m.k = partida;
      m.q = puntos;
      m.z = zombis.filter((z) => z.alerta).map((z) => [z.n, +z.x.toFixed(1), +z.y.toFixed(1), +z.a.toFixed(2), z.vida, ESTADOS.indexOf(z.estado), +(z.crono || 0).toFixed(2)]);
    }
    dueto.enviar(m);
  }
  dueto.alRecibir = (m) => {
    if (m.adios) {
      seFue = true;
      if (invitadoEs() || !entro) return despedida();
      return aviso("Tu amigo salió de la partida. Ahora sigues tú");
    }
    if (m.e === "listo") {
      suListo = true;
      return siListos();
    }
    if (m.e === "todo") return recibeTodo(m);
    if (m.e === "mision" || (m.e === "portada" && entro)) return seguirA(m.n);
    if (m.e === "portada") return;
    if (m.e) {
      // El invitado ve a los zombis un poquito en el pasado: lo demás espera para salir al mismo tiempo
      if (invitadoEs() && desfase !== null) cola.push(m);
      else ocurre(m);
      return;
    }
    if (typeof m.t !== "number" || (ultimo && m.t <= ultimo.t)) return; // llegó tarde
    // Los relojes de los dos celulares no coinciden: se toma el mensaje que menos tardó
    const d = performance.now() - m.t;
    desfase = desfase === null ? d : Math.min(desfase + 0.05, d);
    // Lo que más se han atrasado los mensajes en los últimos segundos
    tarda = Math.max(tarda * 0.985, d - desfase);
    if (m.z) m.z = new Map(m.z.map((z) => [z[0], z]));
    if (jugando && ultimo && ultimo.v > 0 && !m.v) aviso("¡Derribaron a tu amigo! Quédate junto a él para levantarlo");
    if (jugando && ultimo && !ultimo.v && m.v > 0) aviso("¡Tu amigo está de pie otra vez!");
    ultimo = m;
    pasados.push(m);
    if (pasados.length > 40) pasados.shift();
  };
  // Lo que pasó en el otro celular
  function ocurre(m) {
    if (m.e === "fin") {
      if (!jugando || m.k !== partida) return;
      ({ puntos, tiempo } = m);
      return termina(m.gano);
    }
    if (!jugando) return;
    const z = zombis.find((z) => z.n === m.n && z.vida > 0);
    if (m.e === "golpe") {
      if (z && m.k === partida) golpear(z);
    } else if (m.e === "muerte") {
      if (z) cae(z);
    } else if (m.e === "acido") {
      acidos.push(m.a);
      son("escupe", m.a.x - yo.x, m.a.y - yo.y);
    } else if (m.e === "jefe") naceJefe(m.x, m.y, m.vida);
    else if (m.e === "botiquin") botiquines = botiquines.filter((b) => b.n !== m.n);
    else if (m.e === "brazo") brazoAmigo = 0;
    else if (m.e === "bomba") {
      vuelos.push({ ...m.v, t: 0, ajena: true });
      son("lanza", m.v.x0 - yo.x, m.v.y0 - yo.y);
    } else if (m.e === "tiro") {
      balas.push({ x: m.x, y: m.y, dx: Math.cos(m.a), dy: Math.sin(m.a), t: ALCANCE_BALA / VELOCIDAD_BALA, ajena: true });
      son("disparo", m.x - yo.x, m.y - yo.y);
    }
  }
  function despedida() {
    solo = true;
    jugando = false;
    son.fondo(0, true);
    $("pausa").hidden = $("pausar").hidden = true;
    $("sala").hidden = false;
    texto("Tu amigo salió", "La partida terminó. Puedes invitarlo tú o jugar solo.");
    boton("salaSi", null);
    boton("salaCopiar", null);
    boton("salaNo", "Volver", salir);
  }
  // Pasar juntos a otra misión: los dos cargan el mapa nuevo y se vuelven a conectar con la misma clave
  function pasarA(n) {
    seguro({ e: "mision", n });
    try {
      sessionStorage.setItem("culiacan_sala", JSON.stringify({ clave, m: n, sigue: !seFue }));
    } catch (e) {}
    setTimeout(() => location.reload(), 200);
  }
  // Al terminar, quien invitó puede llevar a los dos a cualquier misión
  function otraMision() {
    elegirMision("Elige la misión", seFue ? "Tu amigo salió. Puedes seguir tú y mandarle el enlace otra vez." : "", (n) => {
      texto(`Misión ${n + 1}: ${MISIONES[n].nombre}`, "Preparando la partida…");
      boton("salaCopiar", null);
      boton("salaNo", null);
      pasarA(n);
    });
    boton("salaCopiar", "Salir de la partida", () => confirmarSalida(otraMision));
    boton("salaNo", "Volver", () => ($("sala").hidden = true));
  }
  function seguirA(n) {
    try {
      sessionStorage.setItem("culiacan_entra", clave);
    } catch (e) {}
    location.replace(`${location.pathname}?sala=${clave}&m=${n + 1}`);
  }
  // Los zombis entre dos avisos del anfitrión, para que caminen parejo
  function ubicarZombis(p, q, k, t) {
    if (!q.z || q.k !== partida || !jugando) return;
    puntos = q.q;
    for (const [n, fin] of q.z) {
      const z = zombis.find((z) => z.n === n);
      if (!z) continue;
      const ini = (p.z && p.z.get(n)) || fin,
        estado = ESTADOS[ini[5]] || "anda";
      z.x = ini[1] + (fin[1] - ini[1]) * k;
      z.y = ini[2] + (fin[2] - ini[2]) * k;
      z.a = z.rumbo = ini[3] + diferencia(fin[3], ini[3]) * k;
      z.crono = ini[6] + Math.max(0, t - p.t) / 1000;
      z.vida = Math.min(z.vida, fin[4]);
      z.alerta = true;
      if (z.estado === estado) continue;
      z.estado = estado;
      if (estado === "agazapado") son("chillido", z.x - yo.x, z.y - yo.y);
      else if (estado === "salta") son("salto", z.x - yo.x, z.y - yo.y);
      else if (estado === "carga" && z !== jefe) son("gargajea", z.x - yo.x, z.y - yo.y);
      else if (estado === "golpea") latigazo(z);
    }
  }
  function ubicar() {
    if (!pasados.length) return (visto = null);
    const debe = Math.max(RETRASO[0], Math.min(RETRASO[1], CADA * 1.5 + tarda));
    retraso += (debe - retraso) * 0.04; // poco a poco, para que no se note
    const t = performance.now() - desfase - retraso,
      i = pasados.findIndex((m) => m.t > t),
      final = pasados[pasados.length - 1];
    while (cola.length && cola[0].t <= t) ocurre(cola.shift());
    if (!pasados.length) return; // lo que ocurrió pudo reiniciar todo
    let x, y, a;
    if (i > 0) {
      const p = pasados[i - 1], q = pasados[i], k = (t - p.t) / (q.t - p.t);
      x = p.x + (q.x - p.x) * k;
      y = p.y + (q.y - p.y) * k;
      a = p.a + diferencia(q.a, p.a) * k;
      if (invitadoEs()) ubicarZombis(p, q, k, t);
    } else {
      const m = i === 0 ? pasados[0] : final;
      ({ x, y, a } = m);
      if (invitadoEs()) ubicarZombis(m, m, 0, m.t);
    }
    const movio = visto ? Math.hypot(x - visto.x, y - visto.y) : 0;
    visto = { x, y, rumbo: a, pasos: (visto ? visto.pasos : 0) + Math.min(movio, 2), pausa: final.p };
  }
  // Caído: si tu amigo se queda a tu lado, te levantas
  function levantarse(dt) {
    if (!jugando || vida > 0) return (rescate = 0);
    const ayuda = enPie() && visto && Math.hypot(visto.x - yo.x, visto.y - yo.y) < CERCA;
    rescate = Math.max(0, rescate + (ayuda ? dt : -dt) / LEVANTAR);
    if (rescate < 1) return;
    rescate = 0;
    vida = VIDA_AL_LEVANTARSE;
    herido = 2; // un respiro para escapar
    son("cura");
    aviso("¡Tu amigo te levantó!");
    avisar(true);
  }
  function detenido() {
    if (!entro || seFue || !jugando) return false;
    if (dueto.estado === "juntos") return !!(ultimo && ultimo.p);
    return invitadoEs() || performance.now() - cortado < ESPERA;
  }
  // Aro en el suelo de quien está caído; el verde es lo que falta para levantarse
  function aro(x, y, avance) {
    const radio = 24 * TAM;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(x, y, radio, 0, 7);
    g.strokeStyle = `rgba(255, 70, 70, ${0.6 + 0.35 * Math.sin(reloj * 6)})`;
    g.stroke();
    if (avance <= 0) return;
    g.beginPath();
    g.arc(x, y, radio, -Math.PI / 2, -Math.PI / 2 + Math.min(1, avance) * Math.PI * 2);
    g.strokeStyle = "#52d160";
    g.lineWidth = 6;
    g.stroke();
  }
  return {
    mision,
    anunciar,
    sembrar,
    pasarA,
    // Es quien entró con el enlace
    get invitado() {
      return invitadoEs();
    },
    get contigo() {
      return contigo();
    },
    get enPie() {
      return enPie();
    },
    get detenido() {
      return detenido();
    },
    get solo() {
      return solo;
    },
    presaDe(z) {
      if (!enPie() || !ultimo) return yo;
      const lejos = (p) => Math.hypot(p.x - z.x, p.y - z.y);
      return vida <= 0 || lejos(ultimo) < lejos(yo) ? ultimo : yo;
    },
    // ---- Avisos al otro celular
    avisaGolpe: (z) => seguro({ e: "golpe", n: z.n, k: partida }),
    avisaMuerte: (z) => seguro({ e: "muerte", n: z.n }),
    avisaAcido: (a) => seguro({ e: "acido", a: { ...a } }),
    avisaJefe: (x, y, vida) => seguro({ e: "jefe", x, y, vida }),
    avisaFin: (gano) => dueto.anfitrion && seguro({ e: "fin", gano: !!gano, k: partida, puntos, tiempo }),
    recogi: (b) => seguro({ e: "botiquin", n: b.n }),
    dispare: (a) => entro && dueto.enviar({ e: "tiro", t: Math.round(performance.now()), x: +yo.x.toFixed(1), y: +yo.y.toFixed(1), a: +a.toFixed(3) }),
    // Cada quien usa sus bombas: aquí solo se avisa para que el otro vea el lanzamiento y el fuego
    avisaBrazo: () => entro && dueto.enviar({ e: "brazo", t: Math.round(performance.now()) }),
    avisaBomba: (v) => seguro({ e: "bomba", v }),
    // Quien invitó decide cómo seguir; el otro espera o sale
    ajustaFinal(p) {
      // Repetir o reintentar también pasa por la portada, para que los dos estén listos
      const accion = p.accion === iniciar ? () => (seFue ? iniciar() : pasarA(NUMERO)) : p.accion;
      if (dueto.anfitrion) return { ...p, accion, otro: desbloqueada ? { texto: "Elegir misión o salir", accion: otraMision } : { texto: "Salir de la partida", accion: () => confirmarSalida() } };
      return { ...p, historia: "El anfitrión está seleccionando la siguiente misión.", boton: "DESCONECTAR", accion: () => confirmarSalida(), otro: null };
    },
    avisar,
    get miRopa() {
      return miRopa();
    },
    get color() {
      return suRopa().senal;
    },
    get juntos() {
      return entro;
    },
    get donde() {
      return visto;
    },
    turno(dt) {
      if (!entro) return;
      avisar();
      ubicar();
      if (!pausado && !detenido()) levantarse(dt);
    },
    dibuja() {
      if (!visto) return;
      const [x, y] = px(visto.x, visto.y);
      if (x < -60 || x > W + 60 || y < -60 || y > H + 60) return;
      const caido = ultimo && ultimo.v <= 0;
      if (caido) aro(x, y, ultimo.r);
      g.globalAlpha = dueto.estado !== "juntos" ? 0.45 : caido ? 0.6 : 1;
      dibujaHeroe(x, y, { ...suRopa(), rumbo: visto.rumbo, pasos: visto.pasos, lanza: brazoAmigo });
      g.globalAlpha = 1;
    },
    // Va encima de árboles y edificios, para no perderlo de vista
    dibujaDatos() {
      if (!entro) return;
      const juntos = dueto.estado === "juntos",
        suVida = ultimo ? ultimo.v : 100;
      if (vida <= 0 && jugando) aro(W / 2, H / 2, rescate);
      if (visto && !seFue) {
        const [x, y] = px(visto.x, visto.y), t = visto.pausa ? "Amigo (en pausa)" : suVida <= 0 ? "¡Ayúdame!" : "Amigo";
        g.font = "700 12px system-ui";
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        g.lineWidth = 4;
        g.strokeStyle = "#14213d";
        g.strokeText(t, x, y - 24);
        g.fillStyle = suRopa().letra;
        g.fillText(t, x, y - 24);
        g.fillStyle = "#14213d";
        g.fillRect(x - 13, y - 19, 26, 5);
        g.fillStyle = suVida > 35 ? "#52d160" : "#ff3b3b";
        g.fillRect(x - 12, y - 18, suVida * 0.24, 3);
        dibujaFlecha(visto, suRopa().senal, 0.44);
      }
      // Debajo del marcador de la misión
      const b = seFue ? "Tu amigo salió" : juntos ? `Amigo · ${dueto.ping} ms${dueto.ruta === "servidor" ? " · por servidor" : ""}` : "Reconectando…";
      g.font = "700 12px system-ui";
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.fillStyle = "#14213dd9";
      g.fillRect(8, 56, g.measureText(b).width + 20, 24);
      g.fillStyle = juntos ? suRopa().letra : "#ff8f8f";
      g.fillText(b, 18, 68);
      if (detenido() && !pausado) {
        g.fillStyle = "#14213dcc";
        g.fillRect(0, H * 0.3 - 34, W, 68);
        g.textAlign = "center";
        g.fillStyle = "#fca311";
        g.font = "800 20px system-ui";
        g.fillText(juntos ? "Tu amigo puso pausa" : "Se cortó la conexión", W / 2, H * 0.3 - 10);
        g.fillStyle = "#fff";
        g.font = "600 14px system-ui";
        g.fillText(juntos ? "Sigue en cuanto regrese" : "Reconectando…", W / 2, H * 0.3 + 14);
      }
    },
    // Se llama cuando el juego ya está listo para mostrar su portada
    preparar() {
      $("invitar").onclick = invitar;
      $("salirSala").onclick = (e) => {
        e.stopPropagation(); // que el toque no quite la pausa
        confirmarSalida();
      };
      if (invitado) {
        $("sala").hidden = false;
        texto("Te invitaron a jugar", `Tu amigo te espera en ${MISION.nombre}.`, "Acaben juntos con los zombis. Si uno cae, el otro lo puede levantar.");
        boton("salaSi", "Entrar", entrar);
        boton("salaCopiar", null);
        boton("salaNo", "Jugar solo", salir);
        // Viene de la misión anterior: entra sin preguntar
        let sigue = false;
        try {
          sigue = sessionStorage.getItem("culiacan_entra") === clave;
          sessionStorage.removeItem("culiacan_entra");
        } catch (e) {}
        if (sigue) {
          entrar();
          verPortada();
        }
      } else if (guardada) {
        esperar();
        if (guardada.sigue) {
          verPortada();
          try {
            sessionStorage.setItem("culiacan_sala", JSON.stringify({ clave, m: NUMERO }));
          } catch (e) {}
        }
        dueto.abrir(clave, true);
      }
    },
  };
})();
