# El Sepulturero (jefe) (Meshy, 11/12/2026)

- Créditos: 44. Ruta: image-to-image con `docs/actos/cementerio-1.jpg` de estilo → image-to-3d `meshy-t2.5` + textura `meshy-n1` 2K → rig → animaciones.
- Imagen: `01a2622f-6d06-7663-a87c-f484bbaccebc` · Malla: `01a26231-8858-73ec-b292-f30616118381` · Rig: `01a2652e-d8e8-7745-b0c1-9ba9df1b23b2` · Animaciones: `01a26530-62d4-7641-9150-144be26102d2` (catálogo: 0 Idle, 128 Heavy Hammer Swing, 178 Hit Reaction, 189 Dying Backwards; andar, del rig).
- `sepulturero.glb`: optimizado con `tools/meshy/enemigo.mjs` (textura 512 px webp, ojos como brillo, meshopt).
- Pala: `pala.glb` (824 triángulos, 12 + 15 créditos: imagen `01a26538-edee-71ad-ac9f-6105124556ef` a partir de la referencia del Sepulturero, 3D `01a26539-6a2f-76b2-ac91-b6e8efd3ad18`), optimizada con `tools/meshy/props.mjs` y pegada a la mano derecha (`shovelGear`).
- Reposo propio (11/12/2026, 3 créditos): catálogo 335 Axe Breathe and Look Around, animate `01a26580-3b48-7599-a142-03a94063a8ca`; sustituye al clip `idle` («0 Idle») con `idle.mjs`.
