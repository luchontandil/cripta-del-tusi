// Añade (o sustituye) clips en un GLB del juego con las animaciones de otro GLB de Meshy (mismo rig), en orden: nombre1,nombre2,...
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { resample, prune, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
const [,, target, source, output, list] = process.argv;
const names = list.split(",");
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder});
const doc = await io.read(target), src = await io.read(source), root = doc.getRoot();
const nodes = new Map(root.listNodes().map(n => [n.getName(), n]));
const acc = a => doc.createAccessor().setType(a.getType()).setArray(a.getArray().slice()).setBuffer(root.listBuffers()[0]);
let n = 0, miss = 0;
for (const [i, from] of src.getRoot().listAnimations().entries()) {
  const name = names[i]; if (!name || name === '-') continue;
  const old = root.listAnimations().find(a => a.getName() === name);
  if (old) { for (const c of old.listChannels()) c.dispose(); for (const s of old.listSamplers()) s.dispose(); old.dispose(); }
  const anim = doc.createAnimation(name);
  console.log(from.getName(), '->', name);
  for (const ch of from.listChannels()) {
    const node = nodes.get(ch.getTargetNode()?.getName()); if (!node) { miss++; continue; }
    const sm = ch.getSampler();
    const s = doc.createAnimationSampler().setInput(acc(sm.getInput())).setOutput(acc(sm.getOutput())).setInterpolation(sm.getInterpolation());
    anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(ch.getTargetPath()).setSampler(s)); n++;
  }
}
await doc.transform(resample(), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(output, doc);
console.log(output.split(/[\\/]/).pop(), 'canales', n, 'sin hueso', miss, 'clips', root.listAnimations().map(a => a.getName()).join(','));
