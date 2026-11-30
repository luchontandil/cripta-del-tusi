# Optimizar GLB de Meshy para el juego

Scripts de gltf-transform usados con el murciélago y el esqueleto. Necesitan sus dependencias **fuera del repo**:

```
mkdir -p ~/ext/gltf && cd ~/ext/gltf && npm init -y && npm i @gltf-transform/core@4 @gltf-transform/functions@4 @gltf-transform/extensions@4 meshoptimizer sharp
cp <repo>/tools/meshy/*.mjs ~/ext/gltf/ && cd ~/ext/gltf
```

- `personaje.mjs <anims.glb> <walk.glb> <salida.glb> <mascara.png>`: humanoide riggeado. Junta los clips del `animate`
  (renombra Idle/Slash/Hit/Dying a idle/attack/hit/death; ajusta el mapa `names` a tus acciones) con el
  `walking_armature` del rig, textura 512 px webp, ojos rojo brasa como brillo, `resample` + meshopt.
- `murcielago.mjs <entrada.glb> <salida.glb> <previa.png>`: sin rig. Quita el cian de la textura, ojos magenta como
  brillo, 512 px webp + meshopt. Ajusta los umbrales de color a cada modelo.
