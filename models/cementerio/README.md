# Cementerio: obstáculos y adornos (Meshy)

- Fecha: 10/12/2026 · Créditos: 216 (8 imágenes a imagen 96 + 8 image-to-3d `meshy-t2.5` smart topology 2.500 triángulos,
  textura `meshy-n1` 2K, 120).
- Cada imagen sale del concepto aprobado (`docs/actos/`, día nublado en verdes y grises) para que todos compartan estilo;
  luego imagen → 3D. Optimizados con `tools/meshy/props.mjs`: textura de color a 512 px webp, sin mapas PBR, meshopt
  (82–94 KB cada uno).

| Modelo | Imagen | 3D |
|---|---|---|
| `lapida.glb` | 01a26210-1074-762d-ae97-5e4d032e71f0 | 01a26210-84a3-7574-a1d3-da5f33cd0fd3 |
| `cruz.glb` | 01a26210-1f16-70de-936d-b43ad42930c1 | 01a26210-9395-7623-b353-c491601b8522 |
| `arbol.glb` | 01a26210-2933-76dd-a934-954b34832f47 | 01a26210-a112-77bd-8ea5-f2b4cb330abc |
| `arbusto.glb` | 01a26210-34a2-73aa-afeb-e10ff84a015a | 01a26210-aff2-77dc-9e90-38fbdd747f21 |
| `tronco.glb` | 01a26210-3ed4-76f7-b1f2-44d2e8722c17 | 01a26210-be3e-7710-a085-f159d3e8fa18 |
| `banco.glb` | 01a26210-4958-7549-a7c7-70cb77fa9ad0 | 01a26210-cb87-7155-898f-548246997cc8 |
| `panteon.glb` | 01a26210-53ee-71f5-b985-42ff67271467 | 01a26210-dec2-771e-97d6-796001fda82a |
| `valla.glb` | 01a26210-6053-7332-89f1-7ae177a0e19c | 01a26210-ee25-7396-ab56-14e8957d7ae0 |

- En el juego (`glbProp` en glbmodels.js, `propSpecs` con el alto de cada uno; el panteón, a escala real, 2,6): las 3 variantes de obstáculo del
  cementerio son lápida o cruz, árbol seco, y matorral o tronco; todos (y el panteón, solo fuera: 2 como mucho, mirando al tablero) se reparten por el
  escenario de alrededor, fundidos con la niebla según la distancia (`fadeMaterial`).
