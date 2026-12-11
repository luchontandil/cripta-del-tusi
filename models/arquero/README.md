# Arquero (Meshy: ilustración → referencia → 3D → rig → animaciones)

- Fecha: 30/11/2026 · Créditos: 53 (imagen a imagen 12 + image-to-3d `meshy-t2.5`, 8.000 triángulos, textura `meshy-n1` 2K 15
  + rig 5 + 7 animaciones 21).
- Referencia: `referencia.png`, generada con imagen a imagen desde `tiles/card_tirador.jpg` (pose A, sin arco),
  tarea `01a22dfc-5cb2-707a-9071-ac9c8eb4736c`.
- Malla: `01a22dfe-1255-73ea-b612-df174334d75a` · Rig (1,7 m, 24 huesos): `01a22dfe-c3a6-7176-bd02-6205701c2221` ·
  Animaciones: `01a22dff-1c81-70a3-897c-422ae8a89d2c` (catálogo: 0 Idle, 224 Archery Shot, 222 Draw and Shoot from Back,
  239 Crouch Pull and Throw, 125 Charged Spell Cast, 150 Hit Reaction with Bow, 189 Dying Backwards).
- `arquero.glb` (626 KB): malla riggeada + clips `idle`, `walk` (del rig), `shoot`, `shootBack`, `toss`, `cast`, `hit`,
  `death`; textura 1024 px webp, meshopt. Hecho con `tools/meshy/arquero.mjs`.
- En el juego (`meshyArcher` en `glbmodels.js`): cada pose de `bowPoses` (isometric.js) reproduce un tramo de clip
  (draw → shoot, sky → shootBack, toss → toss, focus → cast) a la velocidad que hace coincidir la suelta con la flecha;
  al disparar gira la figura −90° porque el clip apunta a su izquierda. El arco es el del procedural (`bowGear`).
- Color del jugador (solo multijugador): `tintTexture` en glbmodels.js recolorea en el navegador los píxeles verdes
  (capucha, capa, faldones) con el tono oscuro→claro del jugador; caché por textura y color.
- Reposo propio (11/12/2026, 3 créditos): catálogo 338 Short Breathe and Look Around, animate `01a26580-239b-736b-8b86-c5b9dad7b533`; sustituye al clip `idle` («0 Idle») con `idle.mjs`.
