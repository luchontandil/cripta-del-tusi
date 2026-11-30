// Junta el Arquero de Meshy en un GLB para el juego: malla riggeada + 7 clips del animate + walk del rig,
// textura a 1024 px webp, resample + meshopt. Uso: node arquero.mjs <anims.glb> <walk.glb> <salida.glb>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, dedup, prune, resample } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [,, animsPath, walkPath, output] = process.argv;
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder});
const doc = await io.read(animsPath), walkDoc = await io.read(walkPath);
const root = doc.getRoot(), buffer = root.listBuffers()[0];
const names = { Idle:'idle', Archery_Shot:'shoot', Draw_and_Shoot_from_Back:'shootBack', Crouch_Pull_and_Throw:'toss',
  Charged_Spell_Cast:'cast', Hit_Reaction_with_Bow:'hit', dying_backwards:'death' };
for (const a of root.listAnimations()) a.setName(names[a.getName()] ?? a.getName());
const byName = new Map(root.listNodes().map(n => [n.getName(), n]));
const copyAcc = acc => doc.createAccessor().setType(acc.getType()).setArray(acc.getArray().slice()).setBuffer(buffer);
for (const src of walkDoc.getRoot().listAnimations()) {
  const anim = doc.createAnimation('walk');
  for (const ch of src.listChannels()) {
    const target = byName.get(ch.getTargetNode()?.getName()); if (!target) continue;
    const s = ch.getSampler();
    const sampler = doc.createAnimationSampler().setInput(copyAcc(s.getInput())).setOutput(copyAcc(s.getOutput())).setInterpolation(s.getInterpolation());
    anim.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(target).setTargetPath(ch.getTargetPath()).setSampler(sampler));
  }
}
for (const tex of root.listTextures())
  tex.setImage(new Uint8Array(await sharp(Buffer.from(tex.getImage())).resize(1024, 1024).webp({ quality: 85 }).toBuffer())).setMimeType('image/webp');
await doc.transform(resample(), dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(output, doc);
console.log('clips:', root.listAnimations().map(a => a.getName()).join(', '));
