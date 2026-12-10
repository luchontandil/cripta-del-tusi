// Optimiza los obstáculos de Meshy para el juego: textura de color a 512 px webp, quita los mapas PBR extra
// (normal/metal/rugosidad: a este tamaño no se notan y pesan), dedup, prune, weld y meshopt.
// Uso: node props.mjs <entrada.glb> <salida.glb>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, dedup, prune, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [,, input, output] = process.argv;
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder});
const doc = await io.read(input), root = doc.getRoot();
for (const mat of root.listMaterials()) {
  mat.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
  mat.setMetallicFactor(0).setRoughnessFactor(.95);
}
await doc.transform(prune());
for (const tex of root.listTextures())
  tex.setImage(new Uint8Array(await sharp(Buffer.from(tex.getImage())).resize(512, 512).webp({ quality: 82 }).toBuffer())).setMimeType('image/webp');
await doc.transform(dedup(), weld(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(output, doc);
let tris = 0; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3;
console.log(output.split(/[\\/]/).pop(), Math.round(tris), 'triángulos');
