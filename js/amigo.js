/* Jugar con un amigo. PRIMERA PARTE, de prueba: los dos caminan por el mismo mapa, sin zombis.
   El enlace lleva la clave de la partida y la misión: ?sala=clave&m=2 */
const amigo = (() => {
  const RETRASO = [110, 400], // ms: se le dibuja un poquito en el pasado, para que camine parejo; más si la red es mala
    CADA = 50; // ms entre avisos de dónde estoy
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
  let clave = invitado || (guardada && guardada.clave), entro = false, pasados = [], desfase = null, enviado = 0, visto = null, avisoPausa = false, seFue = false, busca = 0, tarda = 0, retraso = RETRASO[0];

  // ---- Pantalla para invitar y para entrar
  const texto = (titulo, linea, nota = "") => {
    $("salaTitulo").textContent = titulo;
    $("salaTexto").textContent = linea;
    $("salaNota").textContent = nota;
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
    texto("Invita a un amigo", "Mándale el enlace y regresa aquí. Deja el juego abierto para que pueda entrar.", "Esperando a tu amigo…");
    boton("salaSi", navigator.share && "Enviar enlace", () =>
      navigator.share({ title: "Zombis en Culiacán", text: "Entra a jugar conmigo a Zombis en Culiacán", url: enlace() }).catch(() => {}),
    );
    boton("salaCopiar", "Copiar enlace", copiar);
    boton("salaNo", "Cancelar", salir);
  }
  function invitar() {
    son.iniciar();
    clave = dueto.clave(16);
    try {
      sessionStorage.setItem("culiacan_sala", JSON.stringify({ clave, m: NUMERO }));
    } catch (e) {}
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
  function arrancar() {
    $("sala").hidden = true;
    if (entro) return aviso("¡Tu amigo volvió!");
    entro = true;
    document.body.classList.add("condos");
    portada.ocultar();
    iniciar();
    aviso(`¡Ya están juntos! Sigue la flecha ${dueto.anfitrion ? "morada" : "roja"}`);
  }
  dueto.alCambiar = (e) => {
    if (e === "juntos") {
      desfase = null;
      pasados = [];
      seFue = false;
      if (entro) return arrancar();
      texto("¡Conectados!", "Iniciando partida…");
      boton("salaSi", null);
      boton("salaCopiar", null);
      setTimeout(arrancar, 900);
    } else if (e === "perdido") seFue || aviso("Se cortó la conexión con tu amigo. Reconectando…");
    else if (e === "llena") {
      texto("La partida está llena", "Ya hay alguien jugando con ese enlace. Pide uno nuevo.");
      boton("salaNo", "Volver", salir);
    }
  };
  // Si tarda, explica qué puede estar pasando
  setInterval(() => {
    if (dueto.estado !== "buscando" || dueto.anfitrion || performance.now() - busca < 12000) return;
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
    dueto.enviar({ t: Math.round(t), x: +yo.x.toFixed(2), y: +yo.y.toFixed(2), a: +mira.toFixed(3), p: pausado ? 1 : 0 });
  }
  dueto.alRecibir = (m) => {
    if (m.adios) {
      seFue = true;
      return aviso("Tu amigo salió de la partida");
    }
    if (typeof m.t !== "number" || (pasados.length && m.t <= pasados[pasados.length - 1].t)) return; // llegó tarde
    // Los relojes de los dos celulares no coinciden: se toma el mensaje que menos tardó
    const d = performance.now() - m.t;
    desfase = desfase === null ? d : Math.min(desfase + 0.05, d);
    // Lo que más se han atrasado los mensajes en los últimos segundos
    tarda = Math.max(tarda * 0.985, d - desfase);
    pasados.push(m);
    if (pasados.length > 40) pasados.shift();
  };
  function ubicar() {
    if (!pasados.length) return (visto = null);
    const debe = Math.max(RETRASO[0], Math.min(RETRASO[1], CADA * 1.5 + tarda));
    retraso += (debe - retraso) * 0.04; // poco a poco, para que no se note
    const t = performance.now() - desfase - retraso,
      i = pasados.findIndex((m) => m.t > t),
      ultimo = pasados[pasados.length - 1];
    let x, y, a;
    if (i > 0) {
      const p = pasados[i - 1], q = pasados[i], k = (t - p.t) / (q.t - p.t);
      x = p.x + (q.x - p.x) * k;
      y = p.y + (q.y - p.y) * k;
      a = p.a + diferencia(q.a, p.a) * k;
    } else ({ x, y, a } = i === 0 ? pasados[0] : ultimo);
    const movio = visto ? Math.hypot(x - visto.x, y - visto.y) : 0;
    visto = { x, y, rumbo: a, pasos: (visto ? visto.pasos : 0) + Math.min(movio, 2), pausa: ultimo.p };
    if (visto.pausa && !avisoPausa) aviso("Tu amigo puso pausa");
    avisoPausa = !!visto.pausa;
  }
  return {
    mision,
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
    turno() {
      if (!entro) return;
      avisar();
      ubicar();
    },
    dibuja() {
      if (!visto) return;
      const [x, y] = px(visto.x, visto.y);
      if (x < -60 || x > W + 60 || y < -60 || y > H + 60) return;
      g.globalAlpha = dueto.estado === "juntos" ? 1 : 0.45;
      dibujaHeroe(x, y, { ...suRopa(), rumbo: visto.rumbo, pasos: visto.pasos });
      g.globalAlpha = 1;
    },
    // Va encima de árboles y edificios, para no perderlo de vista
    dibujaDatos() {
      if (!entro) return;
      const juntos = dueto.estado === "juntos";
      if (visto) {
        const [x, y] = px(visto.x, visto.y), t = visto.pausa ? "Amigo (en pausa)" : "Amigo";
        g.font = "700 12px system-ui";
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        g.lineWidth = 4;
        g.strokeStyle = "#14213d";
        g.strokeText(t, x, y - 20 * TAM - 6);
        g.fillStyle = suRopa().letra;
        g.fillText(t, x, y - 20 * TAM - 6);
        dibujaFlecha(visto, suRopa().senal);
      }
      g.font = "700 13px system-ui";
      g.textAlign = "left";
      g.textBaseline = "middle";
      const a = "Con tu amigo · Prueba", b = juntos ? `Conexión: ${dueto.ping} ms${dueto.ruta ? " · " + dueto.ruta : ""}` : seFue ? "Tu amigo salió" : "Reconectando…";
      g.fillStyle = "#14213dd9";
      g.fillRect(8, 8, Math.max(g.measureText(a).width, g.measureText(b).width) + 20, 44);
      g.fillStyle = "#c09bff";
      g.fillText(a, 18, 21);
      g.fillStyle = juntos ? "#fff" : "#ff8f8f";
      g.fillText(b, 18, 39);
    },
    // Se llama cuando el juego ya está listo para mostrar su portada
    preparar() {
      $("invitar").onclick = invitar;
      $("salirSala").onclick = (e) => {
        e.stopPropagation(); // que el toque no quite la pausa
        salir();
      };
      if (invitado) {
        $("sala").hidden = false;
        texto("Te invitaron a jugar", `Tu amigo te espera en ${MISION.nombre}.`, "Por ahora es una prueba: caminan juntos, sin zombis.");
        boton("salaSi", "Entrar", entrar);
        boton("salaCopiar", null);
        boton("salaNo", "Jugar solo", salir);
      } else if (guardada) {
        esperar();
        dueto.abrir(clave, true);
      }
    },
  };
})();
