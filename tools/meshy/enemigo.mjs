// Optimiza un enemigo de Meshy para el juego (Cementerio, 11/12/2026): textura 512 px webp, solo color (sin mapas PBR),
// ojos como brillo (máscara por matiz), weld/dedup/prune y meshopt. Con rig, junta los clips del `animate`
// (renombrados a idle/attack/hit/death) con el clip de andar del rig (walking_armature) y hace `resample`.
// Uso: node enemigo.mjs <entrada.glb> <salida.glb> <matizMín> <matizMáx> [walk.glb]
//   El matiz en grados (0-360; si mín > máx, da la vuelta por el 0, p. ej. 340 20 para el rojo brasa).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, dedup, prune, weld, resample } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [,, input, output, hueMin, hueMax, walkPath] = process.argv;
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder});
const doc = await io.read(input), root = doc.getRoot(), buffer = root.listBuffers()[0];
// Clips del catálogo (Idle, Left Slash / Heavy Hammer Swing, Hit Reaction, Dying Backwards) → nombres del juego.
const rename = n => /idle/i.test(n) ? 'idle' : /shout/i.test(n) ? 'shout' : /slash|swing|attack|shot|cast|spell/i.test(n) ? 'attack' : /hit/i.test(n) ? 'hit' : /dying|death/i.test(n) ? 'death' : n;
for (const a of root.listAnimations()) a.setName(rename(a.getName()));
if (walkPath) {
  const walkDoc = await io.read(walkPath);
  const byName = new Map(root.listNodes().map(n => [n.getName(), n]));
  const copy = acc => doc.createAccessor().setType(acc.getType()).setArray(acc.getArray().slice()).setBuffer(buffer);
  for (const src of walkDoc.getRoot().listAnimations()) {
    const anim = doc.createAnimation('walk');
    for (const ch of src.listChannels()) {
      const target = byName.get(ch.getTargetNode()?.getName()); if (!target) continue;
      const s = ch.getSampler();
      const sampler = doc.createAnimationSampler().setInput(copy(s.getInput())).setOutput(copy(s.getOutput())).setInterpolation(s.getInterpolation());
      anim.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(target).setTargetPath(ch.getTargetPath()).setSampler(sampler));
    }
  }
}
const minD = +(process.env.SAT || .25);   // SAT: saturación mínima (más baja para ojos claros, como el cian del espectro)
const lo = +hueMin, hi = +hueMax, inBand = h => lo <= hi ? h >= lo && h <= hi : h >= lo || h <= hi;
let glowPixels = 0;
for (const mat of root.listMaterials()) {
  mat.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
  mat.setMetallicFactor(0).setRoughnessFactor(.9);
  const tex = mat.getBaseColorTexture(); if (!tex) continue;
  const { data, info } = await sharp(Buffer.from(tex.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const glow = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255, g = data[i+1] / 255, b = data[i+2] / 255, max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    if (d < minD || max < .55) { glow[i+3] = 255; continue; }       // solo colores vivos y claros (ojos, farol)
    const h = max === r ? 60 * (((g - b) / d + 6) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
    const m = inBand(h) ? Math.min(1, (d / max - minD - .1) / .3) : 0;
    if (m > 0) glowPixels++;
    glow[i] = data[i] * Math.max(0, m); glow[i+1] = data[i+1] * Math.max(0, m); glow[i+2] = data[i+2] * Math.max(0, m); glow[i+3] = 255;
  }
  tex.setImage(new Uint8Array(await sharp(data, { raw: info }).resize(512, 512).webp({ quality: 85 }).toBuffer())).setMimeType('image/webp');
  const glowTex = doc.createTexture('brillo').setMimeType('image/webp')
    .setImage(new Uint8Array(await sharp(glow, { raw: info }).resize(512, 512).webp({ quality: 85 }).toBuffer()));
  mat.setEmissiveTexture(glowTex).setEmissiveFactor([2, 2, 2]);
}
await doc.transform(...(walkPath ? [resample()] : []), dedup(), ...(walkPath ? [] : [weld()]), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(output, doc);
console.log(output.split(/[\\/]/).pop(), '· clips:', root.listAnimations().map(a => a.getName()).join(', ') || '—', '· brillo:', glowPixels, 'px');
