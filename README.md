# 🧟 Zombis en Culiacán

Juego web de zombis tipo *top-down shooter* de supervivencia que usa como escenario las calles de Culiacán, Sinaloa.

**Creado por Paul Millan.**

Los zombis invadieron el centro. Libera los 10 lugares emblemáticos, uno por uno, antes de que te alcancen.

## Cómo se juega

Está pensado para el celular, aunque también funciona en computadora.

| Acción | Celular | Computadora |
|---|---|---|
| Girar | Palanca | Flechas o WASD |
| Avanzar | Un toque en **Avanzar**; otro para detenerte | Mantener flechas o WASD (Shift para correr) |
| Disparar | **Disparar** | Espacio o clic |
| Lanzar bomba | **Bomba** (toque corto) | B |
| Pausar | Tocar el juego o ⏸ | P, Esc o ⏸ |

- Un lugar queda libre cuando caen todos sus zombis.
- La flecha amarilla te guía al siguiente objetivo.
- Los botiquines de las calles son la única forma de recuperar vida.
- Cada jugador empieza con 3 bombas incendiarias y hay más en las calles. Los zombis que tocan el fuego se prenden: arden 1.5 segundos y van a la mitad de su velocidad. El fuego también quema a quien lanzó la bomba.

### Los zombis

- **Verde:** lento, pero nunca viene solo.
- **Brincador:** va en cuatro patas, es el más resistente, corre tan rápido como tú y salta.
- **Escupidor:** lanza ácido desde lejos. Hazte a un lado o cúbrete con un edificio.

## Cómo está hecho

HTML, CSS y JavaScript, sin librerías ni motor de juego. Los gráficos se dibujan en Canvas y todos los sonidos se generan con código (Web Audio).

```
index.html              pantallas y elementos de la interfaz
css/estilos.css         colores y diseño
js/juego.js             mapa, movimiento, zombis y dibujo
js/bomba.js             bombas incendiarias y fuego
js/sonido.js            efectos y ambiente
img/                    imágenes de los zombis
datos/culiacan.geojson  edificios de Overture Maps
datos/map.osm           calles y lugares de OpenStreetMap
datos/emblematicos.json lugares por liberar (editable)
requirements.txt        dependencias de Python para regenerar los edificios
```

## Ejecutar en tu computadora

```bash
python3 -m http.server 5500
```

Abre http://127.0.0.1:5500/

La dificultad (cantidad de zombis, resistencia, velocidades y alcances) se ajusta en las constantes que empiezan con `ZOMBIS_POR_LUGAR`, en `js/juego.js`.

### Regenerar los edificios

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/overturemaps download --bbox=-107.3985,24.8024,-107.3895,24.8114 \
  -f geojson --type=building -o datos/culiacan.geojson
```

## Derechos

© 2026 Paul Millan. Todos los derechos reservados.

Puedes jugarlo y leer el código para aprender. Para copiarlo, modificarlo, publicarlo o usarlo con fines comerciales, pide permiso antes.

Los datos del mapa no son parte de lo anterior: pertenecen a los colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright) y a [Overture Maps](https://overturemaps.org/), y se usan bajo la licencia [ODbL](https://opendatacommons.org/licenses/odbl/).
