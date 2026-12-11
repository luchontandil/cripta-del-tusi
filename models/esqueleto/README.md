# Esqueleto (Meshy: referencia → 3D → rig → animaciones)

- Fecha: 30/11/2026 · Créditos: 41 (imagen 9 + image-to-3d `meshy-t2.5` con textura `meshy-n1` 2K 15 + rig 5 + 4 animaciones 12).
- Referencia: `referencia.png` (pose A, sin armas), tarea `01a22d6a-1ab5-7273-b0ee-e6ac666b1c90`.
- Malla: `01a22d6b-0742-77f3-ab62-304ba6762f90` · Rig (1,2 m, 24 huesos): `01a22d6b-d595-7207-a904-8be549456a2b` ·
  Animaciones: `01a22d6c-2dfd-7738-9866-fdf15030eaa0` (catálogo: 0 Idle, 219 Right-hand Sword Slash, 178 Hit Reaction, 189 Dying Backwards).
- `esqueleto.glb` (325 KB): malla riggeada + clips `idle`, `walk` (del rig), `attack`, `hit`, `death`; textura 512 px webp,
  ojos brasa como máscara de brillo, meshopt. Original: ~8 MB.
- En el juego (`glbmodels.js`): `AnimationMixer` según el estado (andar, golpe, herido, muerte); la espada y el escudo son
  los del esqueleto procedural (`skeletonGear` en models3d.js) pegados a los huesos `RightHand`/`LeftHand`.
- Reposo propio (11/12/2026, 6 créditos): catálogo 333 Look Around Dumbfounded, animate `01a26587-3456-72ef-96b9-f91acce8255b` (antes 243 Idle 3, se parecía al de la Valkyria); sustituye al clip `idle` con `idle.mjs`.
