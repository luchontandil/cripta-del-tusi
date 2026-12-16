# CLAUDE.md — Guía para trabajar en «Cripta del tusi»

Este archivo es la referencia viva del proyecto. Léelo entero antes de tocar nada. Si algo de aquí choca con
`README.md` o con los documentos antiguos de `docs/` (AGENT_GUIDE, ASSET_BRIEF, production/, art/STYLE_GUIDE…),
**manda este archivo**: aquellos son de una etapa anterior (estética chibi, Guardián, 6 pisos, jefes con glifos).

Idioma: todo en español (código comentado, textos del juego, commits, respuestas al usuario).

---

## 1. Despliegue (solo con permiso del usuario)

- Repo `luchontandil/cripta-del-tusi`, rama `main`.
- **GitHub Pages** publica la web con cada push (~1 min): https://luchontandil.github.io/cripta-del-tusi/
- **Render** (https://cripta-del-tusi.onrender.com) redespliega el servidor con cada push; su build ejecuta
  `npm test`. Un test roto = deploy fallido + correo «build failed» al usuario. Tarda 5–10 min; mientras, el pie
  de página muestra «servidor en vN-1», es normal.
- Datos (cuentas, cartas, mapas): Upstash. El token lo gestiona el usuario: **nunca** lo pidas ni lo escribas.

**Varios chats/agentes trabajan a la vez sobre `main`.** Por eso:
- **Al empezar** (y antes de tocar un archivo que lleve rato sin mirar): `git pull --rebase origin main`.
- Cambios **pequeños**, y pide permiso para subirlos en cuanto estén listos: nada de acumular trabajo sin subir.
- **Nunca subas nada sin que el usuario lo autorice en ese momento**, tampoco arreglos pequeños ni urgentes.
  Orden obligatorio, siempre:
  1. **Pull**: `git pull --rebase --autostash origin main` para traer lo que hayan subido otros agentes.
  2. **Mergear**: resuelve los conflictos si los hay y comprueba que tu cambio sigue funcionando encima de lo último
     (`npm test` y, si es visual, capturas).
  3. **Preguntar**: dile al usuario qué has hecho y pregúntale si lo subes. No hagas commit ni push todavía.
  4. **Commit + push** solo cuando diga que sí, con el script de abajo. Un «sí» vale para ese cambio, no para los
     siguientes.
- **Para subir, usa siempre el script** (hace pull+rebase, sube la versión de caché a «la más alta + 1», pasa los
  tests, commit y push, y si otro agente subió algo entre medias, reintenta solo):
  ```
  DEPLOY_ATTRIBUTION="<líneas de atribución>" scripts/deploy.sh "<UNA línea corta en español>"
  ```
  Si avisa de conflicto, resuélvelo (`git status`), y vuelve a lanzarlo. Si fallan los tests, no sube nada: arréglalos.
- Mensajes de commit: **una sola línea, corta y en español** (los largos le llegan al usuario por Render).
- Todos los imports llevan `?v=N` (caché del navegador); el script lo gestiona. A mano sería
  `grep -rl "v=N" *.js *.html | grep -v "^three\." | xargs sed -i 's/v=N/v=N+1/g'`.
- Después de subir, responde al usuario en pocas líneas: qué cambió y en qué versión quedó.

En cambios visuales (modelos, iconos, interfaz, estética) enseña capturas antes de preguntar si lo subes.

## 2. Preferencias del usuario (usuario «passa»)

- Directo y práctico. Le gusta ver capturas de las cartas/efectos antes de probar.
- Prueba todo en el **Laboratorio** (editor de mapas → Probar). Admins: `passa` y `maurisho` (accounts.js).
- Colores: PA azul/celeste, PM **verde**. Fuentes sin serifa. Moneda «tusi».
- Cartas de habilidad: sin palabras de relleno; rangos «X-Y» con guion; «Usos por turno» muestra solo el máximo;
  la descripción (lore) dice **qué hace el hechizo**, sin números ni frases poéticas.
- Seguridad: los logins y secretos los pone él; crear cuentas de hosting o poner tarjetas, también.

## 3. Arquitectura

| Archivo | Qué contiene |
|---|---|
| `engine.js` | Lógica autoritativa, compartida por servidor y modo solitario: clases y habilidades, combate, IA, jefes, mapas, botín, actos. Exporta `_test={move,beginTurn,summon}` y `hit` para los tests. |
| `client.js` | Interfaz: barra de habilidades, cartas/tooltips (`skillEffectText`, `skillRows`), lore (`skillLore`), estados (`statusBadge`), reproducción de eventos (`impact`, cola con espera de flechas). |
| `isometric.js` | Render Three.js: tablero, tileset, luces, decorado HD, overlays (movimiento, alcance, glifos, trampas), efectos por habilidad (`skillFx`), poses (`spearPose`, `bowPose`), etiquetas e iconos de estado. |
| `models3d.js` | Modelos low-poly hechos con piezas (`miniature`, `ps1Obstacle`), caras de 16×16 dibujadas por código, textura triplanar de obstáculos. |
| `art.js` | Iconos de habilidades dibujados en canvas (`skillArt`, por nombre) y retratos. |
| `scroll.js` | Scroll suave con inercia para la rueda del ratón (no toca trackpads ni el zoom del tablero). |
| `mapeditor.js` | Editor de mapas + Laboratorio (solo admins). |
| `maps.js` | Mapas hechos a mano: **20 por acto** (10 normales, 6 de élite y 4 de jefe), dibujados con texto, cada uno con su imagen de referencia de Meshy en `docs/referencias/<acto>/` (`lamina.jpg` las junta). Salen siempre que no haya mapa del editor (`pickBaseMap`); el generador de salas (`roomForms`) queda de reserva. |
| `server.js` / `accounts.js` / `store.js` | Servidor HTTP/salas, cuentas y cartas, guardado en Upstash. |
| `three.module.js` / `three.core.js` | three.js **r187** incluido en el repo (sin npm): se importa con ruta relativa. |
| `game.test.js` | Tests (`node:test`). Helpers: `battle(classId)`, `timeout(s)` para avanzar turnos de la IA. |
| `tiles/*.png` | Tileset por bioma y `props.png` (ver §6). |
| `tiles/card_<clase>.jpg` | Ilustraciones de la selección de personaje (las hace el usuario con IA; 3:4; todas con el mismo recorte (36,40)-(828,1096) sobre el original de 864×1152 y escaladas a 480×640, sin cortar pies ni armas). |
| Página de inicio | Fila «Elige tu héroe» a todo el ancho (ilustraciones ampliadas ×1,32 por CSS); debajo cuenta · ficha del héroe (perfil en 5 barras `classProfile`) + «Jugar en solitario» · jugar con amigos. |
| Sala multijugador | `renderLobby`: 4 huecos con ilustración y color del jugador, «Tu héroe» (miniaturas + `heroSheetNodes`), código e invitar amigos; laterales ocultos (`body.in-lobby`). |
| `docs/talentos.md` | Los 12 talentos (pasivas para cualquier héroe): efecto, precio y decisiones. |
| `docs/skills-<clase>.md` | Hoja de habilidades de cada clase con **todas** las decisiones tomadas. Léela antes de tocar esa clase. |

### Registro del combate
- `s.log` guarda entradas con estructura (formato junto a `pushLog` en engine.js): `logged(s,quién,habilidad,fn)` abre una acción y lo que
  pase dentro cuelga de ella; `caused` añade la causa (trampa, choque, rebote); `logState`/`logPart` apuntan estados, PA/PM y curas.
  No escribas textos con `note` para lo que le pasa a una unidad. Viajan solo las últimas (`LOG_ROWS`); el cliente las junta (`paintLog`).
- Un estado nuevo necesita su texto corto en `logStates` (client.js); icono y color, los de siempre. Letra del panel: Tektur estrecha, sin píxeles.
- Al registro solo va el combate (`note` no apunta nada fuera de él). Un ataque a un solo objetivo ocupa **un renglón**: `tightenLog` quita textos si no cabe.
- **La partida cabe en el alto de la ventana** (`body.fit-screen`, final de style.css): nada puede hacer bajar la página; lo que no quepa baja dentro de su panel.

### Habilidades
Tupla: `[nombre, PA, alcance, mín, máx, tipo, símbolo, alcanceMín, {opciones}]`.
- Las 3 primeras de cada clase son las **iniciales**; el resto se compra (precio `250+(i-3)*75`).
- Tipos (`kind`): damage, push, pull, slow, venom, expose, heal, shield, haste, cleanse, dash, swap, blast,
  guard, sprint, fury, eclipse, lunge, leap, charge, reach, domain, curse, corrode, detonate, snare, contagion, track.
  Los de apoyo están en `supportKinds`.
- Opciones frecuentes: `element` (physical, magic, fire, ice, lightning, chaos — «veneno» = chaos), `area`
  (cross, circle, cone, line, wave, trident, tee) + `size`/`width`, `casts` (usos/turno), `perTarget`, `cooldown`,
  `modifiable` (alcance ampliable), `los:false`, `inLine` (`true` o `'diagonal'`), `clearPath`, `push`, `pull`,
  `pushFrom:'center'`, `lifesteal`, `crit`, `stack`, `meleeBonus`, `mpCost`, `friendly`, `recoil`, `freeze`,
  `endsTurn`, `anyTarget`, `burnChance:0` (fuego sin quemadura). `rangos:{2:{…},3:{…}}`: lo que pasa a valer en cada nivel (se acumulan; `cost` y `range` tocan la tupla, el resto son opciones). Así mejoran las habilidades sin daño; ninguna debe quedarse igual al subir. Busca ejemplos en `classes` de engine.js.

### Pasivas: de clase y talentos
- **Pasivas de clase** (`passiveCards`): una por clase. **Talentos** (`talentCards`, las «cartas blancas» de la hoja del
  usuario): 12 pasivas para cualquier héroe, `classId:null`, id `talento.<nombre>`; se compran una vez y valen para todos.
  Comparten los huecos de pasiva (1, y un 2.º de pago). Detalle y decisiones en `docs/talentos.md`.
- Sus efectos se leen con `passiveEffects(unidad o jugador)`; para uno nuevo, añade la clave en `effects` y úsala donde toque.
- Iconos pintados: `tiles/icons/talentos/` y `tiles/icons/<clase>/` (lista en `skillImageSets` de art.js).
- **Tienda de Esquirlas** (`renderShardShop`) y **Mi mazo** (`renderDeck`): misma forma (`.cards-dialog`) y mismas piezas
  (`cardTab`, `cardRow`, `cardList`, `filterBar`, `shopDetail`): clases · cartas · ficha. Se elige con un clic y se compra, se
  equipa o se cambia en la ficha; en el mazo también con doble clic o arrastrando. Las clases de `comingSoon` no salen.

### Reglas de combate (resumen)
- 6 PA y 3 PM base. Crítico base 12 % (×1,5), tope 100 %.
- **Orden de turnos intercalado** (`turnOrder`): cada bando por iniciativa y se alternan héroe y enemigo, empezando
  por el bando con la iniciativa más alta (empate: héroes); los que sobran van al final. Las invocaciones, al final.
- **Armadura en puntos (estilo Terraria), siempre pares**: cada 2 puntos quitan 1 a cada golpe **físico** (mínimo 1 de
  daño), después de los multiplicadores (`armorPoints`/`armorReduction`).
- **Golpes de arma con elemento** (escuela física + `element`, p. ej. Detonadora, Estocada): tipo `physical:<elemento>`
  → restan armadura **y** aplican la resistencia/debilidad de su elemento. Las mágicas, solo su elemento.
- **Escudo** (`effects.shield` del Escudo sagrado, `effects.barrier` de En guardia!): vida extra que absorbe el daño antes
  que los PV; se ve como tramo gris azulado al final de la barra de vida.
- **Resistencias** por elemento, con tope del 50 % (`RESIST_CAP`, enemigos y, cuando existan, héroes); las
  debilidades (negativas) no tienen tope.
- **Equipo por clase y material** (`classWeapons`, `materials`, `gearBase` en engine.js): cada clase solo se equipa
  su arma (Valkyria lanza, Arquero arco, Mago báculo, Paladín maza, Ninja dagas; `item.weaponClass`, `canWield`). En
  solitario solo caen armas de la clase del jugador; en grupo, las de la tienda son de las clases presentes. **Un arma que
  llega a otro héroe (botín, compra, «dar», eventos) se convierte en la de su clase** (`adoptWeapon`: mismo material,
  rareza, afijos y gemas), así todas sirven a todos.
  Tipos: arma de clase, Yelmo, Coraza, Guantes, Cinturón, Botas, Anillo, Amuleto. Material por rareza (N/PC/R/L):
  armas madera/bronce/hierro/acero, armaduras cuero/bronce/hierro/acero, joyas hueso/cobre/plata/oro → `item.base`
  («Yelmo de bronce») y `item.material`; al mejorar la rareza en la forja cambia el material. Los raros siguen con nombre propio;
  los legendarios, **por ahora sin nombre propio**. Nombre de normales, poco comunes y legendarios: tipo + material +
  primer prefijo, **sin sufijo** (`gearName`: «Arco de acero celestial»). **Todas** las armas (y los amuletos) pueden traer +PA. Los objetos antiguos se convierten
  solos (`migrateState`, al primer `act`) y cada arma pasa a la clase de quien la lleva. Iconos: `equipmentIcon(hueco,
  item.base)`; el arte por tipo y material lo pone otro agente.
- **Rangos de habilidad**: cada rango suma +1 de daño por PA que cuesta (las de área, la mitad, redondeando hacia arriba);
  `perRank` en las opciones lo fija a mano. Antes era +2 fijo y las baratas de 2 PA escalaban de más.
  La Valkyria tiene `rankBonus:1.25` en su clase (sus rangos dan un 25 % más): sin él se quedaba atrás al subir.
- **Armadura enemiga**: en los pisos 1–8 no cuenta la de su especie (élites +2 igualmente); desde el 9, la de su
  especie + élite + 2 cada 8 pisos.
- **Simulación de equilibrio**: `node tools/balance/sim.mjs` (daño por turno de cada clase en los pisos 1/10/20/30;
  `--nivel=N`, `--vida=K` y `--golpe=K` prueban variantes de escalado). Pásala tras tocar daños o rangos.
- Tusi: cada combate da al menos 25. Sin gemas como recompensa en los pisos 1–2.
- Daño en área: −20 % por casilla de distancia al centro (mínimo 60 %).
- Empuje que choca: `2 × casillas que faltan + nivel/2`, sin elemento.
- Recarga «N turnos» = no se puede usar en los N turnos siguientes.
- Estados: `effects[key]={value,turns}`; `turns` baja al acabar el turno de quien lo sufre. Los que duran «hasta
  el turno del lanzador» usan `untilTurnOf` (+`skips`). Congelamiento: +35 % al siguiente golpe de hielo y −1 PM.
- **Pérdida de PA de un enemigo** (estado `weak`): no gastan PA, así que cada PA perdido les quita un 25 % de daño en su
  próximo turno (`ENEMY_AP_LOSS`); no se suma a Contagio ni a Desarme.
- **Pérdida de PM** (`drainMp`, estado `slow`): se **acumula** (−2 y luego −1 = −3), y la duración es la mayor.
- Venenos de héroe: 2 de base × (1 + % de daño caótico).
- Actos de 8/10/12 pisos (30 en total). Normal → mejora de habilidad; jefe intermedio («élite») y jefe → 3
  habilidades nuevas. Los jefes **ya no usan glifos** (el código de glifos sigue, sin uso).
- **Actos** (`docs/actos.md`, hechos los tres): Cementerio (`graveyard`) → Cripta (`crypt`) → Santuario arcano (`arcane`),
  cada uno con su fauna, sus jefes (`actBiomes`, `fauna`, `actBosses`) y sus modelos de Meshy. La Jungla y el Infierno se
  eliminaron. **Santuario arcano**: plataformas de piedra gris clara flotando en un vacío negro con estrellas (contorno
  `platforms`; ese vacío no tapa la vista). Nada de runas de teletransporte ni glifos en el suelo: el usuario no los quiere. Es un **templo de columnas** (referencias en
  `docs/referencias/arcano/`): obstáculos pebetero, columna y altar colocados con lógica (hileras, anillos, altar al fondo); magia
  cian y azul frío, **nada de violeta**, ni monolitos ni cristales.
- **Tamaño de los modelos según rareza** (`glbmodels.js`): normales ~1,2–1,3, élites ~1,6, jefe intermedio ~1,75–1,9 y
  jefe final ~2–2,15.
- **Reposos (idle) de los humanoides: de pie y quietos**, distintos para cada uno, sin girar ni agacharse (antes de elegir
  uno del catálogo de Meshy, mira su GIF).

### Checklist para una habilidad nueva
1. Tupla en `classes.<id>.skills` (engine.js) y mecánica en `applySkill`/rama de `act`.
2. Texto de la carta en `skillEffectText`/`skillRows` (client.js) y frase en `skillLore` (qué hace, sin números).
3. Icono en `skillArt` (art.js), 32×32 con fondo del color de su elemento.
4. Animación en `skillFx` y pose en `spearPoses`/`bowPoses` (isometric.js). Las flechas devuelven el tiempo de
   vuelo para que el daño aparezca al impactar.
5. Test en game.test.js. 6. Anotar la decisión en `docs/skills-<clase>.md`.

### Flujo con el usuario para clases nuevas
Él pasa las filas de su hoja → guárdalas en `docs/skills-<clase>.md` → pregunta las mecánicas dudosas (numeradas) →
implementa por tandas → manda captura de las cartas → él prueba en el Laboratorio.
**Equilibrio de referencia: la Valkyria.** Regla: si pega de lejos, en área o quita PA/PM, pega menos.
Referencias: ~1,6–2,6 de daño por PA a un objetivo; área/control ~1,2–1,6.

## 4. Estado de las clases

| id | Nombre | Estado |
|---|---|---|
| `guardia` | Valkyria | 15 habilidades nuevas, iconos, animaciones y poses de lanza. Equilibrada (referencia). |
| `tirador` | Arquero | 15 habilidades nuevas, iconos, animaciones y poses de arco. Ajustado contra la Valkyria. |
| `mago` | Mago | 14 habilidades nuevas (fuego, hielo y rayo; Furia mágica es carta pasiva) con sus efectos. Las animaciones de lanzamiento son de relleno: deben soltar el hechizo a los `M_CAST` (260 ms) de isometric.js. |
| `mistico` | Paladín (antes Clérigo) | Kit antiguo (8). Pendiente; su ilustración es de paladín. |
| `sombra` | Ninja | 15 habilidades nuevas (combo, sangrado, invisibilidad), iconos y efectos. Equilibrado sobre el papel; falta probarlo. |

Backlog conocido: habilidades nuevas del Paladín; animaciones de lanzamiento del Mago; probar en partida los jefes y enemigos del
Santuario arcano y revisar las animaciones de sus modelos; iconos de las habilidades enemigas; reposo de pie para el Ninja;
repasar recargas de todas las habilidades; Amazona (aplazada); legendarios; borrar cuentas de prueba Ana/Bob.

## 5. Estética (canon actual)

- **Tono**: **fantasía medieval oscura** con onda **dark synth**: criptas, mazmorras e infierno de corte medieval
  (piedra, hierro, velas, huesos), en penumbra fría, con acentos de luz saturada (violetas, magentas, cian, rojo
  brasa) en magia, ojos, runas y amenazas. Ni realismo gore ni fantasía luminosa de cuento.
- **Personajes**: low-poly estilo PS1 estilizado, 4–5 cabezas, hechos con piezas en `models3d.js`. Caras de 16×16
  píxeles dibujadas por código. Nada de chibi «de belén».
- **Valkyria**: mujer, según la ilustración de referencia del usuario: acero gastado con ribetes de bronce sobre cota
  de malla, yelmo con alas de plumas y frente en V, dos trenzas rubias, ojos celestes, tiras de tela marrón en la
  cintura, **sin escudo**, lanza alada (golpea siempre con la **punta**). Solo la **capa** toma el color del jugador.
- **Mago**: según su ilustración (`tiles/card_mago.jpg`): viejo de cara de 16×16 curvada sobre cabeza redonda, melena
  y barba blancas largas, sombrero de pico con la punta caída, abrigo largo azul pizarra abierto y roto sobre túnica
  oscura, cinturón con bolsas, bastón retorcido con cristal claro en la derecha, **sin llama** en la mano. El color del
  jugador va en el **sombrero**; el abrigo es siempre azul pizarra.
- **Colores de equipo solo en multijugador** (`teamTint` en engine.js): jugando en solitario los héroes llevan su
  aspecto por defecto.
- **Escenario (HD, por defecto)**: tileset + relieve (bumpMap), ambiente oscuro y frío, antorchas cálidas con
  sombras, velas, luz suave sobre los héroes, muros de ladrillo al fondo, decorado (huesos, cascotes, charcos),
  piedra triplanar en obstáculos, viñeta. `?classic` en la URL vuelve a colores planos.
- **Efectos**: viscerales y con peso: trazos del recorrido, impactos, chispas, púas, ondas y temblor de cámara en
  los golpes fuertes. Cada habilidad tiene los suyos; no reutilizar los del Mago.
- **Iconos de estado** encima del nombre (rojo perjuicio, verde mejora; hielo azul, veneno lima, fuego naranja) con
  ficha al pasar el ratón.

## 6. Tileset (`tiles/<bioma>.png`)

- Cuadrícula **4×4** de casillas de 32×32 (128×128; vale cualquier múltiplo manteniendo la cuadrícula).
- Filas 1–3: **12 suelos**, la misma losa de **más sana (1) a más destruida (12)**; salen con peso decreciente
  (`FLOOR_WEIGHTS`) y giradas al azar. Fila 4: 4 paredes de ladrillo.
- Vista cenital, sin luces ni sombras pintadas, bordes que encajen. Biomas: `crypt` usa este tileset; `graveyard` y
  `arcane` pintan el suelo con texturas continuas (`tiles/graveyard_*.jpg`, `tiles/arcane_floor.jpg`: 4×4 losas lisas).
- `props.png`: 64×64, gris neutro, repetible; se tiñe con el color de cada pieza de los obstáculos.
- Los generadores de prueba eran scripts de Python/PIL; el usuario mejorará los PNG con IA y los reemplazará.

## 7. Probar y capturar

- `npm start` (o `PORT=3000 node server.js`) y abre http://localhost:3000. Tras cambiar archivos, reinicia el
  servidor (cachea archivos estáticos).
- Para capturas: Playwright con Chromium (`--use-angle=swiftshader`), registrar/iniciar sesión como `passa`,
  Editor de mapas → Probar → añadir héroe/enemigos → Empezar prueba. Truco útil: interceptar `client.js` y añadir
  al final `window.__fx=e=>iso.impact(e);window.__mv=e=>iso.move(e);window.__st=()=>state;window.__render=()=>render();`
  para lanzar efectos y mover unidades a mano; ralentizar `performance.now`/`requestAnimationFrame` para ver
  animaciones a cámara lenta.
- Scripts listos en `tools/capture/` (ver su README): página de inicio, sala y Laboratorio con muchos modos.

### Skills para el trabajo 3D
- **threejs-skills**: antes de escribir o revisar código de three.js, carga el skill «threejs-skills» y lee solo el
  SKILL.md que toque (geometría, materiales, luces, shaders, rendimiento…). Describen three.js **r186** y el juego
  usa **r187** (incluido en el repo, `three.module.js` + `three.core.js`): sus APIs valen tal cual. Hoy el juego va con
  `WebGLRenderer`: no migres por tu cuenta a WebGPU/TSL ni a React. Si el usuario decide actualizar three.js o pasar
  a WebGPU, hazlo como tarea propia (subir `three.module.js`/`three.core.js`, revisar shaders y `onBeforeCompile`)
  y entonces sigue las secciones WebGPU/TSL de los skills.
- **img2threejs**: cuando el usuario pase una imagen de referencia de un personaje, enemigo u objeto para modelarlo,
  carga el skill «img2threejs» y sigue su método: analiza la imagen (rasgos de identidad, materiales, lo que no se
  ve), construye por pasadas y compara cada pasada con la referencia con capturas de frente, 3/4, lado y espalda.
  El resultado respeta el canon (§5): low-poly PS1, piezas fusionadas con color de vértice (`lp`/`fuse` en
  `models3d.js`) y caras de 16×16.
- Si alguno no aparece en tu lista de skills, clona su repo en `~/ext` (fuera del proyecto) y sigue su SKILL.md:
  https://github.com/cloudai-x/threejs-skills · https://github.com/img2threejs/img2threejs
- Cambios visuales: capturas y permiso del usuario antes de subir (§1).

## 8. Comentarios en el código

Las funciones clave de engine.js, isometric.js y models3d.js tienen comentario (JSDoc corto en español). client.js
y mapeditor.js están menos comentados. Al tocar una función sin comentario, añádele uno breve: qué hace y por qué.
