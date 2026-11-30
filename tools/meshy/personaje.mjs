// Junta el esqueleto de Meshy en un GLB para el juego: malla riggeada + clips (idle, attack, hit, death + walk),
// textura a 512 px webp, ojos brasa como máscara de brillo y malla comprimida con meshopt.
// Uso: node skel.mjs <anims.glb> <walk.glb> <salida.glb> <previa_mascara.png>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, dedup, prune, resample } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

const [,, animsPath, walkPath, output, maskPng] = process.argv;
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(animsPath), walkDoc = await io.read(walkPath);
const root = doc.getRoot(), buffer = root.listBuffers()[0];

// Nombres cortos que usa el juego.
const names = { Idle: 'idle', Right_Hand_Sword_Slash: 'attack', Hit_Reaction: 'hit', dying_backwards: 'death' };
for (const a of root.listAnimations()) a.setName(names[a.getName()] ?? a.getName());

// Copia el clip de caminar emparejando huesos por nombre.
const byName = new Map(root.listNodes().map(n => [n.getName(), n]));
const copyAcc = acc => doc.createAccessor().setType(acc.getType()).setArray(acc.getArray().slice()).setBuffer(buffer);
for (const src of walkDoc.getRoot().listAnimations()) {
  const anim = doc.createAnimation('walk');
  for (const ch of src.listChannels()) {
    const target = byName.get(ch.getTargetNode()?.getName());
    if (!target) continue;
    const s = ch.getSampler();
    const sampler = doc.createAnimationSampler().setInput(copyAcc(s.getInput())).setOutput(copyAcc(s.getOutput())).setInterpolation(s.getInterpolation());
    anim.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(target).setTargetPath(ch.getTargetPath()).setSampler(sampler));
  }
}

let glowPixels = 0;
for (const tex of root.listTextures()) {
  const { data, info } = await sharp(Buffer.from(tex.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // Máscara de brillo: solo el rojo-naranja intenso de las cuencas (no el óxido, que es más apagado).
  const glow = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i+1], b = data[i+2];
    const m = r < 190 ? 0 : Math.max(0, Math.min(1, (r - Math.max(g, b) - 110) / 50));
    if (m > 0) glowPixels++;
    glow[i] = r * m; glow[i+1] = g * m; glow[i+2] = b * m; glow[i+3] = 255;
  }
  await sharp(glow, { raw: info }).resize(512, 512).png().toFile(maskPng);
  tex.setImage(new Uint8Array(await sharp(data, { raw: info }).resize(512, 512).webp({ quality: 85 }).toBuffer())).setMimeType('image/webp');
  const glowTex = doc.createTexture('brillo').setMimeType('image/webp')
    .setImage(new Uint8Array(await sharp(glow, { raw: info }).resize(512, 512).webp({ quality: 85 }).toBuffer()));
  for (const mat of root.listMaterials()) mat.setEmissiveTexture(glowTex).setEmissiveFactor([2, 2, 2]);
}
await doc.transform(resample(), dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(output, doc);
console.log('clips:', root.listAnimations().map(a => a.getName()).join(', '), '· píxeles de brillo:', glowPixels);
