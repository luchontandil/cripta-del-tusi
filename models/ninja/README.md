# Ninja (Meshy: ilustración → referencia → 3D → rig → animaciones)

- Fecha: 01/12/2026 · Créditos: 88 (imagen a imagen 12 + image-to-3d `meshy-t2.5`, 8.000 triángulos, textura `meshy-n1` 2K 15
  + rig 5 + 10 animaciones del catálogo 30 + 2 movimientos generados con texto 20 + aplicarlos 6).
- Referencia: `referencia.png`, imagen a imagen desde `tiles/card_sombra.jpg` (pose A, sin dagas),
  tarea `01a22ebe-b624-7591-a75c-c1edb037fe7c`.
- Malla: `01a22ec0-ba8f-721c-b89d-cb3ef082409a` · Rig (1,7 m): `01a22ec1-65db-7097-9c0c-cd2776693bb8`.
- Catálogo (animate `01a22ec1-be65-77db-b393-df0522c0be89`), elegidas mirando sus GIF de vista previa: 250 Idle 10,
  524 Cautious Crouch Walk Forward, 202 Weapon Combo 1, 4 Attack, 221 Charged Upward Slash, 91 Double Blade Spin,
  239 Crouch Pull and Throw (no se usa: empieza arrodillado), 365 Kneel on One Knee and Stand, 178 Hit Reaction,
  189 Dying Backwards.
- Texto a movimiento (`prime`): lanzar shuriken `01a22ec0-c389-754a-a2d1-0f90d577db25` (aplicado
  `01a22ec1-c22a-779d-aa26-72d35b69faa0`), arrancada `01a22ec0-c9f8-74d5-951c-d3811687ce65`
  (`01a22ec1-c78c-7730-8635-caee493e1269`).
- `ninja.glb` (723 KB): clips `idle`, `walk`, `combo`, `stab`, `heavy`, `spin`, `bomb`, `kneel`, `hit`, `death`, `throw`, `dash`;
  textura 1024 px webp, meshopt. Hecho con `tools/meshy/ninja.mjs`:
  `node ninja.mjs a1.glb ninja.glb throw=a2.glb dash=a3.glb`.
- En el juego (`meshyNinja` en `glbmodels.js`): `ninjaPoses` (isometric.js) da a cada habilidad un tramo de clip con el golpe
  en el mismo milisegundo que sus efectos (N_HIT, salida del shuriken/kunai/bomba). Las dagas son las del procedural
  (`ninjaDagger` de models3d.js), una en cada mano, en agarre invertido. La tela morada toma el color del jugador en
  multijugador (`tintTexture` con la banda `TINT_PURPLE`).
- Reposo de pie (12/12/2026, 3 créditos): catálogo 0 Idle, animate `01a267d7-51cd-77bb-9932-d587d942bcb3`; sustituye al clip `idle` (antes 250 Idle 10, agachado) con `idle.mjs`.
