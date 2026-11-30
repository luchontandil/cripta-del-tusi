# Murciélago (Meshy, ruta del tutorial: imagen de referencia → 3D)

- Fecha: 30/11/2026 · Créditos: 24 (texto a imagen `gpt-image-2` 9 + image-to-3d smart topology `meshy-t2` con textura `meshy-n1` 2K 15).
- Imagen de referencia: `referencia.png`, tarea `01a22d58-af4e-74a4-8023-1c56b8f9e325` (generada desde texto, no captura).
- Modelo: tarea `01a22d59-bfa2-7011-84fd-79bb3b1a10a9`, 1.567 triángulos.
- Retoque local (gratis): se quitó el filo cian de las alas (repintado al violeta de la membrana), textura a 512 px webp,
  ojos magenta como máscara de brillo (emissive) y malla comprimida con meshopt: 3 MB → **57 KB** (`murcielago5.glb`).
- En el juego: `glbmodels.js` lo carga y parte las alas por el centro de cada triángulo para aletear por código
  (Meshy solo riggea humanoides). Si el GLB no ha cargado, sale el `ps1Bat` procedural.
