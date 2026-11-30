# Análisis de la referencia — murciélago (img2threejs, capas 1–6)

Referencia: `ref_bat.jpg` (1024×1024, vista frontal levemente desde arriba). Escala de lectura: envergadura 940 px.

1. **Identificación**: criatura voladora pequeña (murciélago vampiro), estilizada low-poly facetada. Dominio: objeto/criatura
   (`hybrid`), confianza 0,95. Una sola vista: espalda, perfil y parte de abajo de las alas son inferencia.
2. **Forma**: simetría bilateral. Envergadura ≈ 4× el ancho del cuerpo; alto (punta de oreja a garras) ≈ 0,53× envergadura.
   Cabeza ≈ 0,24 de la envergadura de ancho, casi tan grande como el torso.
3. **Partes** — macro: cabeza, torso, 2 alas, 2 patas. Meso: orejas (2), hocico, ojos (2), colmillos (2), hueso de ataque,
   muñeca con garra, 3 dedos por ala, membrana festoneada. Micro: fosas nasales, borde cian del ala, 3 garras por pata.
4. **Relaciones**: cabeza sobre el torso (solape); orejas nacen de la parte superior-lateral de la cabeza, inclinadas
   hacia fuera; alas nacen del hombro (lateral alto del torso), el hueso sube a la muñeca (por encima de la cabeza) y baja
   a la punta; los 3 dedos salen de la muñeca hacia el borde de fuga; patas cortas bajo el torso.
5. **Materiales** (todos dieléctricos, rugosidad alta, sin textura fina): pelaje/cuero gris violáceo muy oscuro; membrana
   violeta medio; interior de oreja rosa; huesos casi negros; colmillos marfil; ojos magenta **emisivos**; borde de fuga
   cian **emisivo** fino.
6. **Color**: cuerpo #3b3240 (valor bajo), membrana #5e3f66, oreja interior #c48a9e, hueso #2a2230, ojos #ff40ff,
   borde #5fd8ff, colmillo #efe6d6, hocico #4a3a48.

**Rasgos de identidad**: orejas grandes con interior rosa, ojos magenta brillantes, hocico chato con dos fosas, dos
colmillos, alas con 3 dedos y borde festoneado con brillo cian, cuerpo redondo compacto sin cola.

**Adaptación al canon (CLAUDE.md §5)**: se construye con piezas `lp`/`fuse` (color de vértice, facetado) en
`models3d.js`, no con el generador TypeScript del pipeline; lo emisivo con `glowMat`.
