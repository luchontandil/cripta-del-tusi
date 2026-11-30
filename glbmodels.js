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
  // `k` puede ser [kHorizontal, kVertical] para escalar también la altura (saltos cuyo vuelo ya hace el juego).
  const ky=Array.isArray(k)?k[1]:1;if(Array.isArray(k))k=k[0];
  const c=clip.clone(),tr=c.tracks.find(t=>t.name==='Hips.position');if(!tr)return c;
  const v=tr.values,ts=tr.times,n=ts.length,T0=ts[0],T1=ts[n-1]||1;
  for(const a of [0,2]){
    const first=v[a],end=v[(n-1)*3+a]-first;
    for(let i=0;i<n;i++){const f=(ts[i]-T0)/(T1-T0||1);v[i*3+a]=first+(v[i*3+a]-first-end*f)*k;}
  }
  if(ky!==1){const y0=v[1];for(let i=0;i<n;i++)v[i*3+1]=y0+(v[i*3+1]-y0)*ky;}
  return c;
}

/** Personaje riggeado de Meshy con clips idle/walk/attack/hit/death. Un AnimationMixer elige el clip según el estado
 *  que manda isometric.js ({walking, swing, hurt, dying}); las acciones de una vez vuelven solas al bucle al acabar.
 *  `gear` pega objetos a huesos: {hueso:[objeto, posición, rotación]} en el espacio del modelo (metros).
 *  `moves` asigna un tramo de clip a cada acción del juego (model.action.type: draw, sky, toss, focus, shoot…):
 *  {tipo:{clip, from, release, to, at, yaw}}. Reproduce el clip de `from` a `to` (segundos del clip) a la velocidad que
 *  hace coincidir `release` con `at` ms tras empezar (cuando sale la flecha) y gira la figura `yaw` mientras dura. */
function riggedCharacter({scene,clips,height},{size=1.2,head=1.3,gear={},speeds={},drift={},moves={},tint=null,tintBand=TINT_GREEN}={}){
  const root=new T.Group(),figure=new T.Group();root.add(figure);
  const model=cloneSkinned(scene);figure.add(model);applyTint(model,tint,tintBand);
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
  let cur=null,busy=null,last=null,hitSeen=false,dead=false,lastAction=null,move=null,yaw=0,lastWalking=false;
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
    const fresh=action&&action!==lastAction;lastAction=action;lastWalking=walking;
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
  // Acción en curso y segundo del clip: lo usan los constructores que mueven piezas por código (lanza de la Valkyria).
  const current=()=>({move,time:busy?.time??0,dead,walking:lastWalking});
  return {root,figure,legs:[],arms:[],head,animate,ownDeath:true,release,current};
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
/** Bandas de matiz (grados) de la tela que toma el color del jugador: [empieza, lleno, deja de estar lleno, acaba]. */
export const TINT_GREEN=[62,78,165,185],TINT_PURPLE=[238,252,320,338];
/** Copia de una textura con la tela de un matiz (verde por defecto: capa, capucha y faldones del Arquero; morado en el
 *  Ninja) pasada al color del jugador. Mantiene el sombreado pintado: la luminosidad del píxel elige entre el tono oscuro
 *  y el claro del jugador. Solo toca píxeles de ese matiz con algo de saturación, así el cuero, la piel y el metal quedan
 *  igual. */
export function tintTexture(tex,tint,band=TINT_GREEN){
  let byTint=tintCache.get(tex);if(!byTint)tintCache.set(tex,byTint=new Map());
  const id=tint.id+':'+band.join(',');
  if(byTint.has(id))return byTint.get(id);
  const img=tex.image,w=img.width,h=img.height;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
  const data=ctx.getImageData(0,0,w,h),px=data.data;
  const lo=new T.Color(tint.dark),hi=new T.Color(tint.hex);
  const step=(a,b,x)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
  for(let i=0;i<px.length;i+=4){
    const r=px[i]/255,g=px[i+1]/255,b=px[i+2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
    if(d<.04)continue;                                                 // gris
    const hue=(max===r?60*(((g-b)/d+6)%6):max===g?60*((b-r)/d+2):60*((r-g)/d+4)),sat=d/max;  // 0..360
    const k=step(band[0],band[1],hue)*(1-step(band[2],band[3],hue))*step(.18,.32,sat);
    if(k<=0)continue;
    const v=step(.04,.62,max);                                        // claridad dentro de la tela
    const tr=lo.r+(hi.r-lo.r)*v,tg=lo.g+(hi.g-lo.g)*v,tb=lo.b+(hi.b-lo.b)*v;
    px[i]=(r+(tr-r)*k)*255;px[i+1]=(g+(tg-g)*k)*255;px[i+2]=(b+(tb-b)*k)*255;
  }
  ctx.putImageData(data,0,0);
  // Fuente propia: tex.clone() comparte la imagen (source) con la original y cambiarla pisaría la de todos.
  const out=tex.clone();out.source=new T.Source(canvas);out.needsUpdate=true;
  byTint.set(id,out);return out;
}
/** Pone el color del jugador en la ropa de un modelo ya clonado (materiales propios, textura recoloreada). */
function applyTint(model,tint,band){
  if(!tint)return;
  model.traverse(o=>{
    if(!o.isMesh||!o.material?.map)return;
    o.material=o.material.clone();o.material.map=tintTexture(o.material.map,tint,band);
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

/** Valkyria de Meshy: lanza del procedural (spearGear) en la mano derecha, capa por código (valkyrieCape, con el color
 *  del jugador) en la espalda, y un tramo de clip por pose de lanza de isometric.js (spearPose). `at` coincide con el
 *  momento del golpe de cada pose en skillFx (THRUST, THROW, SLAM, SWEEP, RAISE, LEAP = despegue + vuelo). Estocada, lanzamiento y guardia
 *  son movimientos generados con texto en Meshy; el resto, del catálogo. */
function meshyValkyrie(data,{spearGear,valkyrieCape,tint}={}){
  // La lanza no va pegada al hueso: los clips no saben que lleva una y la girarían a ciegas. Sigue la posición de la mano
  // derecha y su ángulo lo marca `aim` de cada acción (como spearPose: 0 = punta arriba, π/2 = al frente, π = abajo),
  // con pares [segundo del clip, ángulo] interpolados.
  const cape=valkyrieCape?.(tint);
  const m=riggedCharacter(data,{size:1.3,head:1.3,
    speeds:{walk:1.3,hit:1.6,death:2.3},
    drift:{thrust:.12,throw:.2,slam:.3,sweep:.3,guard:.3,charge:0,leap:[0,.35],hit:.3},
    moves:{
      thrust:{clip:'thrust',from:.45,release:.95,to:1.85,at:200,grip:'two',aim:[[.45,1.2],[.95,1.57],[1.6,1.57],[1.85,.3]]},
      throw:{clip:'throw',from:.7,release:1.5,to:2.3,at:250,aim:[[.7,1.25],[1.5,1.45],[2.3,.4]]},
      slam:{clip:'slam',from:.9,release:1.75,to:2.6,at:320,aim:[[.9,.2],[1.5,.5],[1.75,2.5],[2.4,2.5],[2.6,.4]]},
      sweep:{clip:'sweep',from:.15,release:1.1,to:1.9,at:260,aim:[[.15,1],[1.1,1.57],[1.7,1.5],[1.9,.4]]},
      raise:{clip:'raise',from:.1,release:.56,to:1.2,at:290,aim:[[.1,.25],[.56,0],[1,0],[1.2,.25]]},
      guard:{clip:'guard',from:0,release:.55,to:1.9,at:300,w:.88,aim:[[0,.6],[.55,1.15],[1.7,1.15],[1.9,.4]]},
      leap:{clip:'leap',from:1.3,release:2.67,to:3.3,at:620,aim:[[1.3,.3],[2.1,-.2],[2.6,2.6],[3.1,2.4],[3.3,.4]]},
      charge:{clip:'charge',from:0,release:.53,to:.53,at:330,aim:[[0,1.5],[.53,1.5]]}}});
  if(cape){
    // La capa no va pegada al hueso Spine (viene girado y la animación de reposo lo inclina hacia atrás: la capa salía
    // como una cometa). Va en el espacio del personaje, sujeta a los hombros (posición del hueso) y copiando solo la mitad
    // de lo que gira el torso respecto a la pose de reposo; la caída y el balanceo los pone valkyrieCape.
    const spineB=m.figure.getObjectByName('Spine'),sp=new T.Vector3(),rq=new T.Quaternion(),now=new T.Quaternion(),
      rel=new T.Quaternion(),id=new T.Quaternion(),off=new T.Vector3();
    m.root.add(cape);m.root.updateMatrixWorld(true);
    const rootQ=()=>m.root.getWorldQuaternion(rq).invert();
    const bind=spineB.getWorldQuaternion(new T.Quaternion()).premultiply(rootQ()).invert();
    const inner=m.animate;let lastC=null;
    m.animate=(t,st)=>{
      inner(t,st);const dt=lastC===null?0:Math.min(.1,Math.max(0,t-lastC));lastC=t;
      m.root.updateMatrixWorld(true);
      rel.copy(spineB.getWorldQuaternion(now).premultiply(rootQ())).multiply(bind);           // giro del torso desde el reposo
      cape.quaternion.copy(id).slerp(rel,.5);
      spineB.getWorldPosition(sp);m.root.worldToLocal(sp);
      cape.position.copy(sp).add(off.set(0,.12,-.12).applyQuaternion(rel));
      cape.userData.update(t,dt);
    };
  }
  if(!spearGear)return m;
  const spear=new T.Group(),hand=m.figure.getObjectByName('RightHand'),p=new T.Vector3();
  const mesh=spearGear();mesh.scale.setScalar(.9);mesh.castShadow=true;spear.add(mesh);m.root.add(spear);
  const curve=(keys,t)=>{
    if(t<=keys[0][0])return keys[0][1];
    for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){const [t0,a0]=keys[i-1],[t1,a1]=keys[i];return a0+(a1-a0)*(t-t0)/(t1-t0);}
    return keys[keys.length-1][1];
  };
  // Dirección final del asta: mezcla del eje del puño (Z del hueso de la mano, por donde pasaría un asta agarrada; así la
  // lanza se inclina y balancea con la muñeca) con la dirección que pide la pose (`aim`), que manda más en los golpes.
  // El agarre va en la palma, un poco hacia los dedos desde la muñeca.
  // En las acciones con `grip:'two'` (estocada: las manos quedan a la distancia de un agarre) el asta pasa por
  // las dos manos. `w` de cada acción: cuánto manda la pose sobre el puño (0,55 por defecto).
  let aim=.3,last=null,w=.45,two=0;
  const base=m.animate,q=new T.Quaternion(),rootQ=new T.Quaternion(),fist=new T.Vector3(),fingers=new T.Vector3(),
    want3=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0),grip=new T.Vector3(),
    other=m.figure.getObjectByName('LeftHand'),p2=new T.Vector3(),both=new T.Vector3();
  m.animate=(t,st)=>{
    base(t,st);
    const dt=last===null?1:Math.min(.1,Math.max(0,t-last));last=t;
    const {move,time,dead,walking}=m.current();
    const want=dead?1.5:move?.aim?curve(move.aim,time):walking?.3:.18;
    const k=Math.min(1,dt*(move?25:8));
    aim+=(want-aim)*k;w+=((move?(move.w??.55):dead?.2:.72)-w)*k;two+=((move?.grip==='two'?1:0)-two)*k;
    m.root.updateMatrixWorld(true);
    hand.getWorldQuaternion(q);m.root.getWorldQuaternion(rootQ).invert();q.premultiply(rootQ);   // giro de la mano en root
    fist.set(0,0,1).applyQuaternion(q);fingers.set(0,1,0).applyQuaternion(q);
    want3.set(0,Math.cos(aim),Math.sin(aim));
    if(fist.dot(want3)<0)fist.negate();                                                        // la punta, del lado de la pose
    dir.copy(fist).multiplyScalar(1-w).addScaledVector(want3,w).normalize();
    if(two>.01){
      // A dos manos: el asta va de la mano derecha a la izquierda (pasa por los dos puños); la punta, hacia la pose.
      hand.getWorldPosition(p);other.getWorldPosition(p2);m.root.worldToLocal(p);m.root.worldToLocal(p2);
      both.copy(p2).sub(p).normalize();if(both.dot(want3)<0)both.negate();
      dir.lerp(both,two).normalize();
    }
    hand.getWorldPosition(p);m.root.worldToLocal(p);
    grip.copy(fingers).multiplyScalar(.045);
    spear.position.copy(p).add(grip);spear.quaternion.setFromUnitVectors(up,dir);
  };
  return m;
}

/** Ninja de Meshy: una daga del procedural (daggerGear) en cada mano y un tramo de clip por pose de isometric.js
 *  (ninjaPoses). `at` coincide con el golpe de skillFx: N_HIT (170 ms) en los tajos, la salida del shuriken (120) y del
 *  kunai (100). Lanzar y arrancar son movimientos generados con texto; el resto, del catálogo. La tela morada toma el
 *  color del jugador en multijugador. */
function meshyNinja(data,{daggerGear,tint}={}){
  const throwMove={clip:'throw',from:.15,release:.55,to:1.2,at:120};
  return riggedCharacter(data,{size:1.2,head:1.2,tint,tintBand:TINT_PURPLE,
    gear:daggerGear?{RightHand:[daggerGear(),[0,.06,0],[Math.PI/2,0,0]],LeftHand:[daggerGear(),[0,.06,0],[Math.PI/2,0,0]]}:{},
    // El clip de caminar trae avance propio (la cadera se adelanta ~1,7 m por ciclo): se le quita (drift walk:1) para
    // que el movimiento lo ponga solo el juego, y va a ×2,2 para que los pasos acompañen el avance sin patinar.
    speeds:{walk:2.2,hit:1.6,death:2.3},
    drift:{walk:1,combo:.2,stab:.25,heavy:.25,spin:[0,.4],throw:.2,dash:0,kneel:.3,hit:.3},
    moves:{
      combo:{clip:'combo',from:.3,release:.9,to:1.45,at:170},
      stab:{clip:'stab',from:.55,release:1.3,to:2.1,at:170},
      heavy:{clip:'heavy',from:.2,release:.75,to:1.7,at:170},
      spin:{clip:'spin',from:.4,release:1.55,to:2.2,at:170},
      throw:throwMove,bomb:{...throwMove,at:60},
      kneel:{clip:'kneel',from:0,release:.45,to:1.75,at:300},
      dash:{clip:'dash',from:.5,release:.9,to:1.5,at:60}}});
}

const builders={bat:meshyBat,skeleton:meshySkeleton,tirador:meshyArcher,guardia:meshyValkyrie,sombra:meshyNinja};
preload('bat','./models/murcielago5/murcielago5.glb');
preload('skeleton','./models/esqueleto/esqueleto.glb');
preload('tirador','./models/arquero/arquero.glb');
preload('guardia','./models/valkyria/valkyria.glb');
preload('sombra','./models/ninja/ninja.glb');

/** Modelo GLB para ese tipo, o null si no hay (o aún no ha cargado). `helpers` trae piezas de models3d.js. */
export function glbCreature(kind,helpers){
  const data=loaded.get(kind);
  return data&&builders[kind]?builders[kind](data,helpers):null;
}
