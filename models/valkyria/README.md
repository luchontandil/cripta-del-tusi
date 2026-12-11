# Valkyria (Meshy: ilustración → referencia → 3D → rig → animaciones)

- Fecha: 30/11/2026 · Créditos: 107 (imagen a imagen 12 + image-to-3d `meshy-t2.5`, 8.000 triángulos, textura `meshy-n1` 2K 15
  + rig 5 + 12 animaciones del catálogo 36 + 3 movimientos generados con texto 30 + aplicarlos 9).
- Referencia: `referencia.png`, imagen a imagen desde `tiles/card_guardia.jpg` (pose A, sin escudo ni lanza, capa granate),
  tarea `01a22e75-b0df-7772-84f0-33cae0ba1fec`. Meshy hizo el 3D **sin la capa**: la pone el código.
- Malla: `01a22e76-a50b-71e5-b14d-91b7b13ade41` · Rig (1,7 m, 24 huesos): `01a22e77-dc65-72d8-9a50-0516e7fdd36a`.
- Catálogo (animate `01a22e78-2aa7-7544-ba2c-d8bbc4932f61` y `01a22e78-2eae-75ce-afda-c594a1f0f123`): 0 Idle, 560 Spear Walk,
  127 Charged Ground Slam, 238 Axe Spin Attack, 306 Cheer with One Hand Up, 86 Jump Attack (llega como «Basic_Jump»),
  515 Female Throwing Stance Charge, 178 Hit Reaction, 189 Dying Backwards. Se pidieron también 240 Thrust Slash,
  421 Over Shoulder Throw y 149 Two-handed Parry, pero no servían para lanza y se sustituyeron por:
- Texto a movimiento (`prime`): estocada `01a22e7c-59e7-7488-8100-dd7e1df19689` (aplicada `01a22e7c-e29c-71b1-b9ad-7d87c8164055`),
  lanzamiento `01a22e7c-6042-74e1-bea0-85fe7c3c3ec2` (`01a22e7c-ea57-7445-baf9-b34c276d6bc1`), guardia
  `01a22e7c-65d3-761c-a47b-d1fd57bd766b` (`01a22e7c-f026-73ce-bf97-1e6d2fbb3a09`).
- `valkyria.glb` (864 KB): clips `idle`, `walk`, `thrust`, `throw`, `slam`, `sweep`, `raise`, `guard`, `leap`, `charge`, `hit`,
  `death`; textura 1024 px webp, meshopt. Hecho con `tools/meshy/valkyria.mjs`:
  `node valkyria.mjs anims1.glb valkyria.glb anims2.glb thrust=motion1.glb throw=motion2.glb guard=motion3.glb`.
- En el juego (`meshyValkyrie` en `glbmodels.js`): cada pose de `spearPoses` (isometric.js) reproduce un tramo de clip con el
  golpe en el mismo milisegundo que los efectos (THRUST, SLAM…). La lanza (`valkyrieSpear` de models3d.js) sigue la mano
  derecha pero su ángulo lo marca el código en cada pose (los clips no saben que lleva lanza). La capa (`valkyrieCape`) va
  pegada al hueso `Spine` con el color del jugador en multijugador y granate en solitario. «Pies ligeros» (hop) no tiene clip.
- Reposo propio (11/12/2026, 3 créditos): catálogo 89 Combat Idle, animate `01a26580-1fb0-724e-aaa8-1ecfde684299`; sustituye al clip `idle` («0 Idle») con `idle.mjs`.
