// Modelos GLB generados con Meshy (carpeta models/). Se precargan al importar el módulo; mientras no han llegado,
// glbCreature() devuelve null y miniature() usa el modelo procedural de siempre.
import * as T from './three.module.js';
import {GLTFLoader} from './vendor/three/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/three/meshopt_decoder.module.js';
import {clone as cloneSkinned} from './vendor/three/SkeletonUtils.js';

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
    loaded.set(kind,kind==='bat'?{mesh,parts:batParts(mesh)}:{scene:gltf.scene,clips:gltf.animations,height:new T.Box3().setFromObject(gltf.scene).getSize(new T.Vector3()).y});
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

/** Copia del clip con menos desplazamiento horizontal de la cadera (Hips): quita el avance neto (acaba donde empezó)
 *  y escala por `k` lo que queda, para que una animación de golpe no arrastre al bicho fuera de su casilla. */
function tameRootMotion(clip,k){
  const c=clip.clone(),tr=c.tracks.find(t=>t.name==='Hips.position');if(!tr)return c;
  const v=tr.values,ts=tr.times,n=ts.length,T0=ts[0],T1=ts[n-1]||1;
  for(const a of [0,2]){
    const first=v[a],end=v[(n-1)*3+a]-first;
    for(let i=0;i<n;i++){const f=(ts[i]-T0)/(T1-T0||1);v[i*3+a]=first+(v[i*3+a]-first-end*f)*k;}
  }
  return c;
}

/** Personaje riggeado de Meshy con clips idle/walk/attack/hit/death. Un AnimationMixer elige el clip según el estado
 *  que manda isometric.js ({walking, swing, hurt, dying}); las acciones de una vez vuelven solas al bucle al acabar.
 *  `gear` pega objetos a huesos: {hueso:[objeto, posición, rotación]} en el espacio del modelo (metros). */
function riggedCharacter({scene,clips,height},{size=1.2,head=1.3,gear={},speeds={},drift={}}={}){
  const root=new T.Group(),figure=new T.Group();root.add(figure);
  const model=cloneSkinned(scene);figure.add(model);
  figure.scale.setScalar(size/height);
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
  figure.updateMatrixWorld(true);
  for(const [bone,[obj,pos=[0,0,0],rot=[0,0,0]]] of Object.entries(gear)){
    const b=model.getObjectByName(bone);if(!b)continue;
    const s=b.getWorldScale(new T.Vector3()).x;                 // los huesos traen su propia escala: compénsala
    const holder=new T.Group();holder.scale.setScalar(1/s);holder.add(obj);b.add(holder);
    obj.position.set(...pos);obj.rotation.set(...rot);obj.castShadow=true;
  }
  const mixer=new T.AnimationMixer(model),acts={};
  for(let c of clips){
    if(c.name in drift)c=tameRootMotion(c,drift[c.name]);
    const a=mixer.clipAction(c);a.timeScale=speeds[c.name]??1;
    if(c.name!=='idle'&&c.name!=='walk'){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;}
    acts[c.name]=a;
  }
  let cur=null,busy=null,last=null,hitSeen=false,dead=false;
  const play=(name,fade=.15)=>{
    const a=acts[name];if(!a||a===cur)return;
    a.reset().play();if(cur)a.crossFadeFrom(cur,fade,false);cur=a;
  };
  mixer.addEventListener('finished',e=>{if(e.action===busy&&!dead)busy=null;});
  play('idle',0);
  const animate=(t,{swing=0,walking=false,hurt=false,dying=false,phase=0})=>{
    if(last===null&&acts.idle)acts.idle.time=(phase*.37)%acts.idle.getClip().duration;
    const dt=last===null?0:Math.min(.1,Math.max(0,t-last));last=t;
    if(dying){if(!dead){dead=true;busy=acts.death;play('death',.1);}}
    else if(!busy&&!walking&&Math.abs(swing)>.05){busy=acts.attack;play('attack',.08);}
    else if(hurt&&!hitSeen&&busy!==acts.attack){hitSeen=true;busy=acts.hit;play('hit',.06);}
    if(!hurt)hitSeen=false;
    if(!busy)play(walking?'walk':'idle');
    mixer.update(dt);
  };
  return {root,figure,legs:[],arms:[],head,animate,ownDeath:true};
}

/** Esqueleto de Meshy con la espada y el escudo del procedural (skeletonGear de models3d.js) en las manos. */
function meshySkeleton(data,{skeletonGear}={}){
  const gear=skeletonGear?.();
  return riggedCharacter(data,{size:1.2,head:1.3,
    gear:gear?{RightHand:[gear.sword,[0,.07,.02],[Math.PI/2,0,.45]],LeftHand:[gear.shield,[.04,.06,0],[0,0,Math.PI/2]]}:{},
    speeds:{walk:1.5,attack:2,hit:1.6,death:2.3},drift:{hit:.3}});
}

const builders={bat:meshyBat,skeleton:meshySkeleton};
preload('bat','./models/murcielago5/murcielago5.glb');
preload('skeleton','./models/esqueleto/esqueleto.glb');

/** Modelo GLB para ese tipo, o null si no hay (o aún no ha cargado). `helpers` trae piezas de models3d.js. */
export function glbCreature(kind,helpers){
  const data=loaded.get(kind);
  return data&&builders[kind]?builders[kind](data,helpers):null;
}
