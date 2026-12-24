/* Conexión con un amigo, de celular a celular (WebRTC). No sabe nada del juego: solo une a dos y pasa mensajes.
   Para encontrarse usan servicios públicos de mensajería (MQTT); van varios a la vez por si uno falla.
   Ahí solo se cruzan los datos para conectarse, cifrados con la clave que va en el enlace */
const dueto = (() => {
  const SERVICIOS = ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt", "wss://test.mosquitto.org:8081/mqtt"],
    ICE = [
      // STUN: le dicen a cada celular cuál es su dirección en internet
      { urls: ["stun:stun.l.google.com:19302", "stun:stun.relay.metered.ca:80"] },
      // TURN: pasa los mensajes cuando la red no deja que se unan directo (común con datos móviles).
      // El navegador prefiere la conexión directa y solo usa esta si hace falta
      {
        urls: [
          "turn:global.relay.metered.ca:80",
          "turn:global.relay.metered.ca:80?transport=tcp",
          "turn:global.relay.metered.ca:443",
          "turns:global.relay.metered.ca:443?transport=tcp",
        ],
        username: "3ffdf2547cf4aa811cdc3f7a",
        credential: "EqiYPbVo4gSn4vac",
      },
    ],
    SILENCIO = 5000, // sin noticias por este tiempo (ms), se da por perdida la conexión
    INTENTO = 15000; // lo que se espera antes de empezar de nuevo
  const texto = new TextEncoder(),
    letras = new TextDecoder(),
    clave = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");

  // ---- Mensajería: lo mínimo de MQTT para publicar y escuchar un tema
  const campo = (b) => [b.length >> 8, b.length & 255, ...b],
    paquete = (tipo, cuerpo) => {
      const largo = [];
      let n = cuerpo.length;
      do {
        largo.push((n % 128) | (n > 127 ? 128 : 0));
        n >>= 7;
      } while (n);
      return new Uint8Array([tipo, ...largo, ...cuerpo]);
    };
  function abrirServicio(url, tema, alLlegar) {
    let ws, listo = false, cerrado = false, junto = new Uint8Array(0), late, espera;
    const abre = () => {
      if (cerrado) return;
      clearTimeout(espera);
      listo = false;
      junto = new Uint8Array(0);
      const este = (ws = new WebSocket(url, "mqtt"));
      este.binaryType = "arraybuffer";
      este.onopen = () => este.send(paquete(0x10, [...campo(texto.encode("MQTT")), 4, 2, 0, 60, ...campo(texto.encode("zc" + clave(14)))]));
      este.onclose = () => {
        if (este !== ws) return;
        listo = false;
        clearInterval(late);
        if (!cerrado) espera = setTimeout(abre, 3000);
      };
      este.onmessage = (e) => {
        const nuevo = new Uint8Array(e.data),
          todo = new Uint8Array(junto.length + nuevo.length);
        todo.set(junto);
        todo.set(nuevo, junto.length);
        junto = todo;
        // Puede llegar más de un paquete junto, o uno a la mitad
        for (;;) {
          let largo = 0, por = 1, i = 1;
          for (; i < junto.length; i++) {
            largo += (junto[i] & 127) * por;
            por *= 128;
            if (junto[i] < 128) break;
          }
          if (i >= junto.length || junto.length < i + 1 + largo) return;
          const tipo = junto[0] >> 4,
            c = junto.slice(i + 1, i + 1 + largo);
          junto = junto.slice(i + 1 + largo);
          if (tipo === 2 && c[1] === 0) {
            este.send(paquete(0x82, [0, 1, ...campo(texto.encode(tema)), 0]));
            clearInterval(late);
            late = setInterval(() => este.readyState === 1 && este.send(paquete(0xc0, [])), 25000);
          } else if (tipo === 9) listo = true;
          else if (tipo === 3) alLlegar(c.slice(2 + (c[0] << 8) + c[1]));
        }
      };
    };
    abre();
    return {
      publica: (b) => listo && ws.readyState === 1 && ws.send(paquete(0x30, [...campo(texto.encode(tema)), ...b])),
      revive: () => ws.readyState > 1 && abre(),
      get listo() {
        return listo;
      },
      cierra() {
        cerrado = true;
        clearTimeout(espera);
        clearInterval(late);
        ws.close();
      },
    };
  }

  // ---- Cifrado con la clave del enlace. En http (pruebas en casa) el navegador no lo ofrece y va sin cifrar
  let llave, tema;
  async function prepararClave(sala) {
    if (!crypto.subtle) {
      tema = "zombis-culiacan/" + sala;
      return;
    }
    const huella = async (t) => new Uint8Array(await crypto.subtle.digest("SHA-256", texto.encode(t + sala)));
    tema = "zombis-culiacan/" + Array.from((await huella("tema")).slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
    llave = await crypto.subtle.importKey("raw", await huella("llave"), "AES-GCM", false, ["encrypt", "decrypt"]);
  }
  async function cifra(o) {
    const b = texto.encode(JSON.stringify(o));
    if (!llave) return b;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    return new Uint8Array([...iv, ...new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, llave, b))]);
  }
  async function descifra(b) {
    try {
      if (llave) b = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, llave, b.slice(12)));
      return JSON.parse(letras.decode(b));
    } catch (e) {
      return null; // no es para nosotros
    }
  }

  // ---- La conexión
  let servicios = [], sala, anfitrion, yoSoy, reloj, estado = "nada", con = null, ultimo = 0, empezo = 0, ida = 0, tipo = "", hallado = false;
  const cambia = (e) => {
    if (e === estado) return;
    estado = e;
    api.alCambiar(e);
  };
  const manda = async (o) => {
    const b = await cifra({ ...o, de: yoSoy });
    for (const s of servicios) s.publica(b);
  };
  // Junta todas las rutas posibles antes de mandar, para que baste un mensaje de ida y uno de vuelta
  const rutas = (pc) =>
    new Promise((ok) => {
      let fin = setTimeout(ok, 2500);
      // La ruta por el servidor TURN es la última en llegar: con ella ya están todas
      pc.addEventListener("icecandidate", (e) => {
        if (!e.candidate || e.candidate.type !== "relay") return;
        clearTimeout(fin);
        fin = setTimeout(ok, 250);
      });
      pc.addEventListener("icegatheringstatechange", () => {
        if (pc.iceGatheringState !== "complete") return;
        clearTimeout(fin);
        ok();
      });
    });
  function suelta() {
    if (!con) return;
    const c = con;
    con = null;
    c.pc.close();
  }
  /* Dos canales: el rápido lleva posiciones y no espera a las que se pierden;
     el seguro lleva lo que tiene que llegar siempre, y en orden */
  const abierto = (canal) => canal && canal.readyState === "open";
  function usarCanal(c, canal) {
    c[canal.label === "seguro" ? "seguro" : "canal"] = canal;
    canal.onopen = () => {
      if (con !== c || !abierto(c.canal) || !abierto(c.seguro)) return; // hacen falta los dos
      ultimo = performance.now();
      cambia("juntos");
      verRuta(c);
    };
    canal.onclose = () => {
      if (con !== c || estado !== "juntos") return;
      cambia("perdido");
      if (!anfitrion) proponer();
    };
    canal.onmessage = (e) => {
      if (con !== c) return;
      ultimo = performance.now();
      const m = JSON.parse(e.data);
      if (m.eco) canal.send(JSON.stringify({ vuelta: m.eco }));
      else if (m.vuelta) ida = Math.round(ultimo - m.vuelta);
      else api.alRecibir(m);
    };
  }
  async function verRuta(c) {
    try {
      const datos = await c.pc.getStats();
      for (const d of datos.values())
        if (d.type === "candidate-pair" && d.nominated && d.state === "succeeded") {
          const local = datos.get(d.localCandidateId), otro = datos.get(d.remoteCandidateId);
          if (!local || !otro) continue;
          tipo = local.candidateType === "relay" || otro.candidateType === "relay" ? "servidor" : local.candidateType === "host" && otro.candidateType === "host" ? "misma red" : "internet";
        }
    } catch (e) {}
  }
  // El invitado propone; repite su propuesta hasta que el anfitrión tenga el juego abierto y conteste
  async function proponer() {
    suelta();
    empezo = performance.now();
    const c = (con = { pc: new RTCPeerConnection({ iceServers: ICE }), n: clave(8) });
    usarCanal(c, c.pc.createDataChannel("juego", { ordered: false, maxRetransmits: 0 }));
    usarCanal(c, c.pc.createDataChannel("seguro"));
    await c.pc.setLocalDescription(await c.pc.createOffer());
    await rutas(c.pc);
    if (con !== c) return;
    c.oferta = c.pc.localDescription.sdp;
    manda({ t: "oferta", n: c.n, sdp: c.oferta });
  }
  async function contestar(m) {
    // La misma propuesta otra vez: la respuesta se perdió
    if (con && con.n === m.n) return con.respuesta && manda({ t: "respuesta", n: m.n, sdp: con.respuesta });
    // Ya hay alguien jugando
    if (con && con.quien !== m.de && estado === "juntos") return manda({ t: "llena", n: m.n });
    suelta();
    // Tu amigo recargó la página: se avisa el corte para empezar limpio con él
    if (estado === "juntos") cambia("perdido");
    hallado = true;
    const c = (con = { pc: new RTCPeerConnection({ iceServers: ICE }), n: m.n, quien: m.de });
    empezo = performance.now();
    c.pc.ondatachannel = (e) => usarCanal(c, e.channel);
    await c.pc.setRemoteDescription({ type: "offer", sdp: m.sdp });
    await c.pc.setLocalDescription(await c.pc.createAnswer());
    await rutas(c.pc);
    if (con !== c) return;
    c.respuesta = c.pc.localDescription.sdp;
    manda({ t: "respuesta", n: m.n, sdp: c.respuesta });
  }
  async function llega(b) {
    const m = await descifra(b);
    if (!m || m.de === yoSoy) return;
    try {
      if (anfitrion) {
        if (m.t === "oferta") await contestar(m);
      } else if (con && m.n === con.n) {
        if (m.t === "llena") cambia("llena");
        // Puede llegar repetida: una por cada servicio
        else if (m.t === "respuesta" && !con.contestada) {
          con.contestada = hallado = true;
          await con.pc.setRemoteDescription({ type: "answer", sdp: m.sdp });
        }
      }
    } catch (e) {
      console.warn("conexión", e);
    }
  }
  function revisar() {
    const ahora = performance.now();
    if (estado === "juntos") {
      if (con && con.canal && con.canal.readyState === "open") con.canal.send(JSON.stringify({ eco: ahora }));
      if (con) verRuta(con); // puede cambiar a media partida
      if (ahora - ultimo < SILENCIO) return;
      cambia("perdido");
      if (!anfitrion) proponer();
      return;
    }
    if (anfitrion || estado === "llena") return;
    if (!con || ahora - empezo > INTENTO) proponer();
    else if (con.oferta && !con.contestada) manda({ t: "oferta", n: con.n, sdp: con.oferta });
  }
  async function abrir(s, soyAnfitrion) {
    sala = s;
    anfitrion = soyAnfitrion;
    yoSoy = clave(10);
    try {
      // Si recarga la página sigue siendo la misma persona, y se le guarda su lugar
      const k = "culiacan_soy_" + (soyAnfitrion ? "a" : "b") + s;
      yoSoy = sessionStorage.getItem(k) || yoSoy;
      sessionStorage.setItem(k, yoSoy);
    } catch (e) {}
    hallado = false;
    cambia("buscando");
    await prepararClave(s);
    // El mismo mensaje llega por varios servicios; contestar dos veces no estorba
    servicios = SERVICIOS.map((u) => abrirServicio(u, tema, llega));
    if (!anfitrion) proponer();
    reloj = setInterval(revisar, 1500);
  }
  // Al volver de WhatsApp el celular pudo haber cortado todo
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) for (const s of servicios) s.revive();
  });
  const api = {
    clave,
    abrir,
    alCambiar() {},
    alRecibir() {},
    enviar(o, seguro) {
      const canal = estado === "juntos" && con && (seguro ? con.seguro : con.canal);
      if (abierto(canal)) canal.send(JSON.stringify(o));
    },
    cerrar() {
      clearInterval(reloj);
      suelta();
      for (const s of servicios) s.cierra();
      servicios = [];
      cambia("nada");
    },
    get estado() {
      return estado;
    },
    get activo() {
      return estado !== "nada";
    },
    get anfitrion() {
      return anfitrion;
    },
    // Ya se encontraron, aunque la red no los deje unirse
    get hallado() {
      return hallado;
    },
    get conServicio() {
      return servicios.some((s) => s.listo);
    },
    get ping() {
      return ida;
    },
    get ruta() {
      return tipo;
    },
  };
  return api;
})();
