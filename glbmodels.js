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
 *  `gear` pega objetos a huesos: {hueso:[objeto, posición, rotación]} en el espacio del modelo (metros).
 *  `moves` asigna un tramo de clip a cada acción del juego (model.action.type: draw, sky, toss, focus, shoot…):
 *  {tipo:{clip, from, release, to, at, yaw}}. Reproduce el clip de `from` a `to` (segundos del clip) a la velocidad que
 *  hace coincidir `release` con `at` ms tras empezar (cuando sale la flecha) y gira la figura `yaw` mientras dura. */
function riggedCharacter({scene,clips,height},{size=1.2,head=1.3,gear={},speeds={},drift={},moves={},tint=null}={}){
  const root=new T.Group(),figure=new T.Group();root.add(figure);
  const model=cloneSkinned(scene);figure.add(model);applyTint(model,tint);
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
  let cur=null,busy=null,last=null,hitSeen=false,dead=false,lastAction=null,move=null,yaw=0;
  const play=(name,fade=.15)=>{
    const a=acts[name];if(!a||a===cur)return;
    a.reset().play();if(cur)a.crossFadeFrom(cur,fade,false);cur=a;
  };
  mixer.addEventListener('finished',e=>{if(e.action===busy&&!dead)busy=null;});
  play('idle',0);
  /** Empieza el tramo de clip de una acción (ver `moves`). */
  const startMove=m=>{
    const a=acts[m.clip];if(!a)return;
    a.reset();a.timeScale=(m.release-m.from)/(m.at/1000);a.time=m.from;a.play();
    if(cur&&cur!==a)a.crossFadeFrom(cur,.12,false);cur=a;busy=a;move=m;
  };
  const animate=(t,{swing=0,walking=false,hurt=false,dying=false,phase=0,action=null})=>{
    if(last===null&&acts.idle)acts.idle.time=(phase*.37)%acts.idle.getClip().duration;
    const dt=last===null?0:Math.min(.1,Math.max(0,t-last));last=t;
    const fresh=action&&action!==lastAction;lastAction=action;
    if(dying){if(!dead){dead=true;move=null;busy=acts.death;play('death',.1);}}
    else if(fresh&&moves[action.type])startMove(moves[action.type]);
    else if(!busy&&!walking&&acts.attack&&Math.abs(swing)>.05){busy=acts.attack;play('attack',.08);}
    else if(hurt&&!hitSeen&&!move&&acts.hit&&busy!==acts.attack){hitSeen=true;busy=acts.hit;play('hit',.06);}
    if(!hurt)hitSeen=false;
    if(!busy)play(walking?'walk':'idle');
    mixer.update(dt);
    if(move&&busy&&busy.time>=move.to){busy=null;move=null;play(walking?'walk':'idle',.2);}
    yaw+=((move?.yaw||0)-yaw)*Math.min(1,dt*10);figure.rotation.y=yaw;
  };
  // Momento (ms) en que suelta la flecha en cada acción: isometric.js lo usa para lanzar el proyectil a tiempo.
  const release=Object.fromEntries(Object.entries(moves).map(([k,m])=>[k,m.at]));
  return {root,figure,legs:[],arms:[],head,animate,ownDeath:true,release};
}

/** Esqueleto de Meshy con la espada y el escudo del procedural (skeletonGear de models3d.js) en las manos. */
function meshySkeleton(data,{skeletonGear}={}){
  const gear=skeletonGear?.();
  return riggedCharacter(data,{size:1.2,head:1.3,
    gear:gear?{RightHand:[gear.sword,[0,.07,.02],[Math.PI/2,0,.45]],LeftHand:[gear.shield,[.04,.06,0],[0,0,Math.PI/2]]}:{},
    speeds:{walk:1.5,attack:2,hit:1.6,death:2.3},drift:{hit:.3}});
}

/** Texturas recoloreadas ya hechas, por textura original y color de jugador. */
const tintCache=new WeakMap();
/** Copia de una textura con la tela verde (capa, capucha, faldones) pasada al color del jugador. Mantiene el sombreado
 *  pintado: la luminosidad del píxel elige entre el tono oscuro y el claro del jugador. Solo toca píxeles de matiz verde
 *  con algo de saturación, así el cuero, la piel y el metal quedan igual. */
export function tintTexture(tex,tint){
  let byTint=tintCache.get(tex);if(!byTint)tintCache.set(tex,byTint=new Map());
  if(byTint.has(tint.id))return byTint.get(tint.id);
  const img=tex.image,w=img.width,h=img.height;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
  const data=ctx.getImageData(0,0,w,h),px=data.data;
  const lo=new T.Color(tint.dark),hi=new T.Color(tint.hex);
  const step=(a,b,x)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
  for(let i=0;i<px.length;i+=4){
    const r=px[i]/255,g=px[i+1]/255,b=px[i+2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
    if(d<.04||max!==g)continue;                                        // gris o no dominante en verde
    const hue=60*((b-r)/d+2),sat=d/max;                                // 120 = verde puro
    const k=step(62,78,hue)*(1-step(165,185,hue))*step(.18,.32,sat);
    if(k<=0)continue;
    const v=step(.04,.62,max);                                        // claridad dentro de la tela
    const tr=lo.r+(hi.r-lo.r)*v,tg=lo.g+(hi.g-lo.g)*v,tb=lo.b+(hi.b-lo.b)*v;
    px[i]=(r+(tr-r)*k)*255;px[i+1]=(g+(tg-g)*k)*255;px[i+2]=(b+(tb-b)*k)*255;
  }
  ctx.putImageData(data,0,0);
  // Fuente propia: tex.clone() comparte la imagen (source) con la original y cambiarla pisaría la de todos.
  const out=tex.clone();out.source=new T.Source(canvas);out.needsUpdate=true;
  byTint.set(tint.id,out);return out;
}
/** Pone el color del jugador en la ropa de un modelo ya clonado (materiales propios, textura recoloreada). */
function applyTint(model,tint){
  if(!tint)return;
  model.traverse(o=>{
    if(!o.isMesh||!o.material?.map)return;
    o.material=o.material.clone();o.material.map=tintTexture(o.material.map,tint);
  });
}

/** Arquero de Meshy: arco del procedural (bowGear de models3d.js) en la mano izquierda y un tramo de clip por pose
 *  de isometric.js (draw: disparo directo, sky: al cielo, toss: lanzar trampa, focus: concentrarse). El clip apunta
 *  hacia su izquierda, así que gira la figura −90° mientras dispara. */
function meshyArcher(data,{bowGear,tint}={}){
  const shot={clip:'shoot',from:2.3,release:4.0,to:4.8,at:600,yaw:-Math.PI/2};
  const cast={clip:'cast',from:0,release:1.9,to:2.67,at:700};
  return riggedCharacter(data,{size:1.25,head:1.25,tint,
    // Mano izquierda: su Y apunta por los dedos (al objetivo al disparar) y su Z hacia arriba. El arco va a lo largo de Z
    // con la curva (su +X) hacia el objetivo; la empuñadura (x≈.1 en el arco) queda en la palma.
    gear:bowGear?{LeftHand:[bowGear(),[0,-.02,0],[Math.PI/2,Math.PI/2,0]]}:{},
    speeds:{walk:1.4,hit:1.6,death:2.3},drift:{hit:.3},
    moves:{draw:shot,shoot:shot,push:shot,pull:shot,
      sky:{clip:'shootBack',from:5.0,release:6.85,to:7.5,at:650,yaw:-Math.PI/2},
      toss:{clip:'toss',from:1.9,release:3.0,to:4.2,at:400},
      focus:cast,cast,support:cast}});
}

const builders={bat:meshyBat,skeleton:meshySkeleton,tirador:meshyArcher};
preload('bat','./models/murcielago5/murcielago5.glb');
preload('skeleton','./models/esqueleto/esqueleto.glb');
preload('tirador','./models/arquero/arquero.glb');

/** Modelo GLB para ese tipo, o null si no hay (o aún no ha cargado). `helpers` trae piezas de models3d.js. */
export function glbCreature(kind,helpers){
  const data=loaded.get(kind);
  return data&&builders[kind]?builders[kind](data,helpers):null;
}
