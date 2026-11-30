// Modelos GLB generados con Meshy (carpeta models/). Se precargan al importar el módulo; mientras no han llegado,
// glbCreature() devuelve null y miniature() usa el modelo procedural de siempre.
import * as T from './three.module.js';
import {GLTFLoader} from './vendor/three/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/three/meshopt_decoder.module.js';

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
/** Mallas ya cargadas, por tipo de criatura. */
const loaded=new Map();

/** Carga un GLB una vez y guarda su primera malla con la transformación de su nodo. */
function preload(kind,file){
  loader.loadAsync(new URL(file,import.meta.url).href).then(gltf=>{
    let mesh=null;gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o;});
    if(!mesh)return;
    const m=mesh.material;m.metalness=0;m.roughness=.85;      // sin brillo metálico: encaja con la luz de la cripta
    loaded.set(kind,{mesh,parts:batParts(mesh)});
  }).catch(err=>console.warn('No se pudo cargar',file,err));
}

/** Parte la malla del murciélago en cuerpo y dos alas según el centro de cada triángulo (X en el espacio de la
 *  malla), para aletear girando las alas como en el modelo procedural. Comparten los atributos de la original. */
function batParts(mesh,cut=.27){
  const g=mesh.geometry,pos=g.attributes.position;
  const idx=g.index?g.index.array:Array.from({length:pos.count},(_,i)=>i);
  const sets=[[],[],[]];                                      // cuerpo, ala izquierda (−X), ala derecha (+X)
  for(let i=0;i<idx.length;i+=3){
    const x=(pos.getX(idx[i])+pos.getX(idx[i+1])+pos.getX(idx[i+2]))/3;
    sets[x<-cut?1:x>cut?2:0].push(idx[i],idx[i+1],idx[i+2]);
  }
  return sets.map(list=>{
    const part=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(g.attributes))part.setAttribute(name,attr);
    part.setIndex(list);return part;
  });
}

/** Murciélago de Meshy con la misma forma de datos que ps1Bat: {root, figure, legs, arms, head, animate}. */
function meshyBat({mesh,parts}){
  const root=new T.Group(),figure=new T.Group(),body=new T.Group();root.add(figure);figure.add(body);
  const k=1.2,pivotX=.135*k,pivotY=.07*k;                     // hombro: donde el ala se une al cuerpo
  const place=(geometry,parent,offset=[0,0,0])=>{
    const part=new T.Mesh(geometry,mesh.material);
    part.position.copy(mesh.position).multiplyScalar(k).sub(new T.Vector3(...offset));
    part.quaternion.copy(mesh.quaternion);part.scale.copy(mesh.scale).multiplyScalar(k);
    part.castShadow=true;part.receiveShadow=true;parent.add(part);return part;
  };
  place(parts[0],body);
  const w=[-1,1].map((s,i)=>{
    const g=new T.Group();g.position.set(s*pivotX,pivotY,0);body.add(g);
    place(parts[i+1],g,[s*pivotX,pivotY,0]);return g;
  });
  body.position.y=.72;figure.scale.setScalar(1.5);
  const animate=(t,{swing,walking,phase})=>{
    const flap=Math.sin(t*(walking?20:13)+phase);
    w[0].rotation.y=flap*.9;w[1].rotation.y=-flap*.9;
    body.position.y=.72+Math.sin(t*4+phase)*.07-swing*.3;body.position.z=swing*.35;body.rotation.x=walking?.35:swing*.6;body.rotation.z=Math.sin(t*2.2+phase)*.12;
  };
  return {root,figure,legs:[],arms:[],head:.92*1.5,animate};
}

const builders={bat:meshyBat};
preload('bat','./models/murcielago5/murcielago5.glb');

/** Modelo GLB para ese tipo, o null si no hay (o aún no ha cargado). */
export function glbCreature(kind){
  const data=loaded.get(kind);
  return data&&builders[kind]?builders[kind](data):null;
}
