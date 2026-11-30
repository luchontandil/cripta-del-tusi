// Quita el filo cian de la textura del murciélago, la baja a 512 px webp y comprime la malla con meshopt.
// Uso: node bat.mjs <entrada.glb> <salida.glb> <previa_textura.png>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { meshopt, dedup, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

const [,, input, output, previewPng] = process.argv;
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(input);

let changed = 0;
for (const tex of doc.getRoot().listTextures()) {
  const { data, info } = await sharp(Buffer.from(tex.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i+1], b = data[i+2];
    // «Cianidad»: verde y azul muy por encima del rojo. 0 = nada, 1 = cian puro.
    const t = Math.max(0, Math.min(1, (Math.min(g, b) - r - 3) / 30));
    if (t <= 0) continue;
    // Violeta oscuro de la membrana, con algo de la luz original para no dejar un borde plano.
    const l = (r + g + b) / 765;
    const k = .55 + .45 * l;
    const tr = 74 * k, tg = 56 * k, tb = 92 * k;
    data[i] = r + (tr - r) * t; data[i+1] = g + (tg - g) * t; data[i+2] = b + (tb - b) * t;
    changed++;
  }
  const img = sharp(data, { raw: info }).resize(512, 512);
  await img.clone().png().toFile(previewPng);
  tex.setImage(new Uint8Array(await img.clone().webp({ quality: 85 }).toBuffer())).setMimeType('image/webp');
  // Máscara de brillo: solo los píxeles magenta (ojos) emiten luz; el resto, negro.
  const glow = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i+1], b = data[i+2];
    const m = Math.max(0, Math.min(1, (Math.min(r, b) - g - 70) / 60));
    glow[i] = r * m; glow[i+1] = g * m; glow[i+2] = b * m; glow[i+3] = 255;
  }
  const glowTex = doc.createTexture('brillo').setMimeType('image/webp')
    .setImage(new Uint8Array(await sharp(glow, { raw: info }).resize(512, 512).webp({ quality: 85 }).toBuffer()));
  for (const mat of doc.getRoot().listMaterials()) mat.setEmissiveTexture(glowTex).setEmissiveFactor([1.6, 1.6, 1.6]);
}
await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(output, doc);
console.log('píxeles cian repintados:', changed);
