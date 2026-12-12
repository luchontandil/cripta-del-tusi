# Mago (Meshy: ilustración → referencia → 3D → rig → animaciones)

- Fecha: 03/12/2026 · Créditos: 56 (imagen a imagen 12 + image-to-3d `meshy-t2.5`, 8.000 triángulos, textura `meshy-n1` 2K 15
  + rig 5 + 8 animaciones del catálogo 24).
- Referencia: `referencia.png`, imagen a imagen desde `tiles/card_mago.jpg` (pose A, sin báculo ni llama), tarea
  `01a2392e-1fbf-71cf-8386-a1dd5aa76ba8`. **El sombrero es verde a propósito**: así se tiñe sin tocar el abrigo, que es del
  mismo azul. En el juego nunca se ve verde: en solitario se pinta azul pizarra (`MAGE_HAT`) y en multijugador del color
  del jugador.
- Malla: `01a2392f-6905-7217-ae69-eceb0eb7624a` · Rig (1,7 m): `01a23930-5a31-74e6-8d7f-6a66fe478932` (su caminar, gratis).
- Catálogo (animate `01a23930-99c5-77ab-835f-f82c07496862`), elegidas mirando sus GIF de vista previa: 0 Idle,
  136 Mage Spell Cast 7 (rayo), 132 Mage Spell Cast 3 (empujar), 135 Mage Spell Cast 6 (alzar y descargar),
  131 Mage Spell Cast 2 (tormenta), 125 Charged Spell Cast (carga), 178 Hit Reaction, 189 Dying Backwards.
- `mago.glb` (577 KB): clips `idle`, `walk`, `bolt`, `wave`, `area`, `storm`, `charge`, `hit`, `death`; textura 1024 px webp,
  meshopt. Hecho con `tools/meshy/mago.mjs`: `node mago.mjs anims.glb mago.glb walk=walking_armature.glb`.
- En el juego (`meshyMage` en `glbmodels.js`): `magePoses` (isometric.js) da a cada hechizo un tramo de clip que suelta en
  `M_CAST` (260 ms); la Carga mágica estalla a los 520 ms. El báculo es el del procedural (`mageStaff` de models3d.js) y lo
  lleva `holdPole`, el mismo sistema que la lanza de la Valkyria.
- Reposo propio (11/12/2026, 3 créditos): catálogo 336 Long Breathe and Look Around, animate `01a26580-27a1-7343-baa8-67d9f21e009d`; sustituye al clip `idle` («0 Idle») con `idle.mjs`.
- Conjuros nuevos (12/12/2026, 12 créditos): catálogo 129, 130, 133 y 137, animate `01a267df-38f2-76c8-9541-1e175f2a1bda`; añadidos como `sky` (Trueno, Meteorito), `burst` (Glaciación, Tierra quemada), `throw` (Bola de fuego) y `chain` (Rayo en cadena) con `tools/meshy/clips.mjs`.
