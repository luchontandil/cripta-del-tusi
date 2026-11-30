// Junta la Valkyria de Meshy en un GLB para el juego: malla riggeada + clips del primer animate (con Spear Walk como
// «walk»), clips de otros archivos (golpe y muerte del segundo animate; estocada, lanzamiento y guardia generados con
// texto, que sustituyen a los del catálogo), textura a 1024 px webp, resample + meshopt.
// Uso: node valkyria.mjs <anims1.glb> <salida.glb> <extra.glb | nombre=extra.glb>...
//   Con «nombre=» el primer clip del archivo pasa a llamarse así y sustituye al clip de ese nombre.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, dedup, prune, resample } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [,, animsPath, output, ...extras] = process.argv;
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder});
const doc = await io.read(animsPath);
const root = doc.getRoot(), buffer = root.listBuffers()[0];
// Nombre de Meshy (normalizado: minúsculas y sin separadores) → nombre corto del juego.
const names = { idle:'idle', spearwalk:'walk', thrustslash:'thrust', overshoulderthrow:'throw', chargedgroundslam:'slam',
  axespinattack:'sweep', cheerwithonehandup:'raise', twohandedparry:'guard', jumpattack:'leap', basicjump:'leap',
  femalethrowingstancecharge:'charge', hitreaction:'hit', dyingbackwards:'death' };
const key = n => n.toLowerCase().replace(/[^a-z]/g, '');
root.listAnimations().forEach(a => a.setName(names[key(a.getName())] ?? a.getName()));
// Copia clips de otros archivos emparejando huesos por nombre.
const byName = new Map(root.listNodes().map(n => [n.getName(), n]));
const copyAcc = acc => doc.createAccessor().setType(acc.getType()).setArray(acc.getArray().slice()).setBuffer(buffer);
for (const arg of extras) {
  const [forced, file] = arg.includes('=') ? arg.split('=') : [null, arg];
  const srcAnims = (await io.read(file)).getRoot().listAnimations();
  for (const src of forced ? srcAnims.slice(0, 1) : srcAnims) {
    const name = forced ?? names[key(src.getName())] ?? src.getName();
    root.listAnimations().filter(a => a.getName() === name).forEach(a => a.dispose());
    const anim = doc.createAnimation(name);
    for (const ch of src.listChannels()) {
      const target = byName.get(ch.getTargetNode()?.getName()); if (!target) continue;
      const s = ch.getSampler();
      const sampler = doc.createAnimationSampler().setInput(copyAcc(s.getInput())).setOutput(copyAcc(s.getOutput())).setInterpolation(s.getInterpolation());
      anim.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(target).setTargetPath(ch.getTargetPath()).setSampler(sampler));
    }
  }
}
for (const tex of root.listTextures())
  tex.setImage(new Uint8Array(await sharp(Buffer.from(tex.getImage())).resize(1024, 1024).webp({ quality: 85 }).toBuffer())).setMimeType('image/webp');
await doc.transform(resample(), dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(output, doc);
const dur = a => Math.max(...a.listSamplers().map(s => s.getInput().getMax([])[0]));
console.log('clips:', root.listAnimations().map(a => `${a.getName()} ${dur(a).toFixed(2)}s`).join(', '));
