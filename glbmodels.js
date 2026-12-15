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
    loaded.set(kind,kind==='bat'?{mesh,parts:batParts(mesh,BAT_CUT)}:{scene:gltf.scene,clips:gltf.animations,height:new T.Box3().setFromObject(gltf.scene).getSize(new T.Vector3()).y});
  }).catch(err=>console.warn('No se pudo cargar',file,err));
}

/** Parte la malla del murciélago en cuerpo y dos alas según el centro de cada triángulo (X en el espacio de la
 *  malla), para aletear girando las alas como en el modelo procedural. Comparten los atributos de la original. */
/** Corte del murciélago de la Cripta (malla de −1 a 1): alas más allá de |x| > .36 y por encima de y = −.2 (las patas
 *  cuelgan por debajo y se quedan en el cuerpo); el hombro, en (±.33, .15). */
const BAT_CUT={cut:.36,minY:-.2,pivot:[.33,.15]};
function batParts(mesh,{cut=.27,minY=-Infinity}={}){
  const g=mesh.geometry,pos=g.attributes.position;
  const idx=g.index?g.index.array:Array.from({length:pos.count},(_,i)=>i);
  const sets=[[],[],[]];                                      // cuerpo, ala izquierda (−X), ala derecha (+X)
  for(let i=0;i<idx.length;i+=3){
    const x=(pos.getX(idx[i])+pos.getX(idx[i+1])+pos.getX(idx[i+2]))/3;
    const y=(pos.getY(idx[i])+pos.getY(idx[i+1])+pos.getY(idx[i+2]))/3;
    sets[y<minY?0:x<-cut?1:x>cut?2:0].push(idx[i],idx[i+1],idx[i+2]);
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
  // Hombro (donde el ala se une al cuerpo): del espacio de la malla al del modelo con la transformación de su nodo.
  const k=.9,shoulder=new T.Vector3(BAT_CUT.pivot[0],BAT_CUT.pivot[1],0).applyMatrix4(mesh.matrix).multiplyScalar(k);
  const pivotX=Math.abs(shoulder.x-mesh.position.x*k),pivotY=shoulder.y;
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

/** Copia del clip con los giros del tronco (cadera, columna, cuello y cabeza) más calmados: cada fotograma se acerca a la
 *  postura media de ese hueso y queda en `k` de su giro. El reposo de Meshy («Idle») mira a un lado y a otro girando la
 *  cadera y la cabeza unos 50°; con k = 0,25 se queda en ~12°: respira y se balancea, pero no se da la vuelta. */
function calmClip(clip,k,rest=null){
  const c=clip.clone(),q=new T.Quaternion(),mean=new T.Quaternion();
  /** El mismo giro acercado a la media de su pista: queda en `k` de lo que se aparta. */
  const calmed=tr=>{
    const out=tr.clone(),v=out.values,n=v.length/4,s=[0,0,0,0];
    for(let i=0;i<n;i++){const sign=v[i*4]*v[0]+v[i*4+1]*v[1]+v[i*4+2]*v[2]+v[i*4+3]*v[3]<0?-1:1;for(let j=0;j<4;j++)s[j]+=sign*v[i*4+j];}
    mean.set(...s).normalize();
    for(let i=0;i<n;i++){q.fromArray(v,i*4);q.copy(mean.clone().slerp(q,k));q.toArray(v,i*4);}
    return out;
  };
  // De cintura para abajo (cadera, piernas y pies) queda quieto en una postura real del clip: el fotograma cuya cadera
  // está más cerca de su giro medio. Calmar solo la cadera hacía resbalar los pies, y dejarla como en el clip la hacía
  // girar. El primer hueso de la columna recibe el giro de la cadera calmada (Spine02 nueva = cadera fija⁻¹ · cadera
  // calmada · Spine02): el tronco sigue balanceándose un poco, como si la cadera se moviera calmada.
  const hips=c.tracks.find(t=>t.name==='Hips.quaternion');
  if(hips){
    const calmHips=calmed(hips),io=hips.createInterpolant(),ic=calmHips.createInterpolant(),qc=new T.Quaternion();
    // `mean` quedó con la media de la cadera al calmarla: fotograma más parecido.
    let best=0,bd=-1;for(let i=0;i<hips.times.length;i++){const d=Math.abs(q.fromArray(hips.values,i*4).dot(mean));if(d>bd){bd=d;best=i;}}
    const t0=hips.times[best],fixed=new T.Quaternion().fromArray(io.evaluate(t0)).invert();
    const base=c.tracks.find(t=>t.name==='Spine02.quaternion');
    if(base)for(let i=0;i<base.times.length;i++){
      qc.fromArray(ic.evaluate(base.times[i]));
      q.fromArray(base.values,i*4);q.premultiply(qc).premultiply(fixed).normalize();q.toArray(base.values,i*4);
    }
    // Pistas de cintura para abajo: un solo valor, el del fotograma elegido (incluida la posición de la cadera). La cadera
    // además se endereza (sin su giro en vertical): algunos reposos («Combat Idle») plantan al personaje de perfil.
    const hq=new T.Quaternion().fromArray(io.evaluate(t0)),fwd=new T.Vector3(0,0,1).applyQuaternion(hq);
    const face=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.atan2(fwd.x,fwd.z));
    c.tracks=c.tracks.map(tr=>{
      if(!/^(Hips|LeftUpLeg|LeftLeg|LeftFoot|LeftToeBase|RightUpLeg|RightLeg|RightFoot|RightToeBase)\./.test(tr.name))return tr;
      const v=tr.createInterpolant().evaluate(t0).slice(),n=tr.times.length,out=tr.clone();
      if(tr.name==='Hips.quaternion')q.fromArray(v).premultiply(face).normalize().toArray(v);
      // Centrado en su casilla: la cadera, en horizontal, donde está en la postura de reposo del modelo (`rest`).
      if(tr.name==='Hips.position'&&rest){v[0]=rest.x;v[2]=rest.z;}
      for(let i=0;i<n;i++)out.values.set(v,i*v.length);
      return out;
    });
  }
  // Del pecho a la cabeza, cada hueso calmado a su vez (se mueven poco, salvo cuello y cabeza, que giraban ~20° y ~50°).
  c.tracks=c.tracks.map(tr=>/^(Spine01|Spine|neck|Head)\.quaternion$/.test(tr.name)?calmed(tr):tr);
  return c;
}

/** Cuánto se encoge el hueso de la mano para esconder los dedos abiertos bajo el puño. */
const FIST_SHRINK=.3;
/** Puño cerrado de pocos polígonos (dedos en un bloque achaflanado, nudillos más oscuros y el pulgar encima), con su eje
 *  (Y) por donde pasa lo que agarra. Lo usan holdPole y la opción `fists` de riggedCharacter. */
function makeFist(color){
  const mat=new T.MeshStandardMaterial({color,flatShading:true,roughness:.85});
  const dark=new T.MeshStandardMaterial({color:new T.Color(color).multiplyScalar(.8),flatShading:true,roughness:.85});
  const g=new T.Group();
  const fingersM=new T.Mesh(new T.CylinderGeometry(.03,.03,.058,6),mat);fingersM.rotation.y=Math.PI/6;
  const knuckles=new T.Mesh(new T.BoxGeometry(.018,.056,.04),dark);knuckles.position.set(.026,0,0);
  const thumb=new T.Mesh(new T.BoxGeometry(.022,.026,.024),mat);thumb.position.set(-.006,.036,.012);thumb.rotation.z=.4;
  g.add(fingersM,knuckles,thumb);g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return g;
}
/** Geometrías con la mano cerrada ya hechas: {geometría original → {clave → geometría}}. */
const curlCache=new WeakMap();
/** Cierra una mano de un rig de Meshy, que no trae huesos de dedos: dobla la malla de los dedos (lo que pesa en ese
 *  hueso más allá de `y0`, en unidades del hueso, con Y hacia las yemas) en un arco de `angle` radianes alrededor de
 *  su eje X, hacia el lado `sign` del eje Z (la palma), como si cada falange girase. El pulgar (x < `thumbX`) se
 *  dobla `thumbK` veces menos. Cambia la geometría de esa copia (las posiciones pasan a float). */
function curlHand(mesh,boneName,{y0=10,angle=3,sign=-1,zn=0,thumbX=-8,thumbK=.35}={}){
  const bi=mesh.skeleton.bones.findIndex(b=>b.name===boneName);if(bi<0)return;
  const key=boneName+':'+[y0,angle,sign,zn,thumbX,thumbK].join(',');
  let byKey=curlCache.get(mesh.geometry);if(!byKey)curlCache.set(mesh.geometry,byKey=new Map());
  if(byKey.has(key)){mesh.geometry=byKey.get(key);return;}
  // Del espacio de la malla al del hueso en la pose de atar (bindMatrixInverse no siempre es la inversa: se calcula).
  const toBone=mesh.bindMatrix.clone().premultiply(mesh.skeleton.boneInverses[bi]),toMesh=toBone.clone().invert();
  const geo=mesh.geometry.clone(),src=geo.attributes.position,out=new Float32Array(src.count*3);
  for(let i=0;i<src.count;i++){out[i*3]=src.getX(i);out[i*3+1]=src.getY(i);out[i*3+2]=src.getZ(i);}   // cuantizadas → float
  geo.setAttribute('position',new T.BufferAttribute(out,3));
  const pos=geo.attributes.position,si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight,hand=[];let tip=0;
  for(let i=0;i<pos.count;i++){
    let w=0;for(let k=0;k<4;k++)if(si.getComponent(i,k)===bi)w+=sw.getComponent(i,k);
    if(w<.5)continue;const v=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(toBone);hand.push([i,v]);tip=Math.max(tip,v.y);
  }
  for(const [i,v] of hand){
    if(v.y<=y0)continue;
    const R=(tip-y0)/(angle*(v.x<thumbX?thumbK:1)),phi=(v.y-y0)/R,r=R-sign*(v.z-zn);   // arco: el largo del dedo se conserva
    v.y=y0+r*Math.sin(phi);v.z=zn+sign*R-sign*r*Math.cos(phi);v.applyMatrix4(toMesh);pos.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeVertexNormals();byKey.set(key,geo);mesh.geometry=geo;
}
/** Personaje riggeado de Meshy con clips idle/walk/attack/hit/death. Un AnimationMixer elige el clip según el estado
 *  que manda isometric.js ({walking, swing, hurt, dying}); las acciones de una vez vuelven solas al bucle al acabar.
 *  `gear` pega objetos a huesos: {hueso:[objeto, posición, rotación]} en el espacio del modelo (metros).
 *  `moves` asigna un tramo de clip a cada acción del juego (model.action.type: draw, sky, toss, focus, shoot…):
 *  {tipo:{clip, from, release, to, at, yaw}}. Reproduce el clip de `from` a `to` (segundos del clip) a la velocidad que
 *  hace coincidir `release` con `at` ms tras empezar (cuando sale la flecha) y gira la figura `yaw` mientras dura.
 *  `calm` = {clip: k}: calma los giros del tronco de ese clip y lo pone de frente (calmClip); por defecto, el reposo a 0,35. */
/** Ritmo de los ataques de los modelos con esqueleto (1 = el de Meshy) y fracción del clip en la que golpean. */
const ATTACK_PACE=.7,ATTACK_HIT=.45;
function riggedCharacter({scene,clips,height},{size=1.2,head=1.3,gear={},speeds={},drift={},moves={},tint=null,tintBand=TINT_GREEN,calm={idle:.35},fists={},pace=ATTACK_PACE,flinch=1,breathe=0,gearRest={},gearRestWalk=false,lean={},curl={},restPose={}}={}){
  // Enemigos y jefes atacan y conjuran a `pace` de su velocidad (los héroes pasan pace:1: sus efectos van sincronizados).
  moves=Object.fromEntries(Object.entries(moves).map(([k,m])=>[k,{...m,at:Math.round(m.at/pace)}]));
  const root=new T.Group(),figure=new T.Group();root.add(figure);
  const model=cloneSkinned(scene);figure.add(model);applyTint(model,tint,tintBand);
  figure.scale.setScalar(size/height);
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
  // `curl` = {hueso: opciones de curlHand}: manos cerradas (agarre de un objeto de `gear`).
  if(Object.keys(curl).length)model.traverse(o=>{if(o.isSkinnedMesh)for(const [b,opt] of Object.entries(curl))curlHand(o,b,opt);});
  figure.updateMatrixWorld(true);
  // Puños: los rigs de Meshy no tienen dedos y la mano queda abierta; en los huesos de `fists` ({hueso: color}) la mano
  // se encoge (FIST_SHRINK, los dedos se esconden en la muñeca) y se pone un puño cerrado de pocos polígonos que rodea el
  // agarre (eje Z del hueso, como el asta en holdPole). Lo que cuelga de ese hueso compensa el encogido.
  const fistBones=[];
  // `gearRest` = {hueso:[x,y,z]}: giro del objeto de ese hueso mientras reposa (la pala del Sepulturero colgaba torcida
  // en su reposo); al andar o atacar vuelve al de `gear`, que es el que encaja con esos clips. Con `gearRestWalk` también
  // se queda al andar (el arco del arquero esqueleto cuelga del puño en vertical, en vez de cruzarle el cuerpo).
  const restGear=[];
  // Con {color, size} en vez de un color, el puño va dentro del objeto de `gear` de ese hueso (en su eje Y, el mango):
  // así sigue al mango aunque `gearRest` lo gire (la pala del Sepulturero).
  const gearFists=[];
  for(const [bone,spec] of Object.entries(fists)){
    const b=model.getObjectByName(bone);if(!b)continue;
    if(typeof spec==='object'){gearFists.push([bone,spec]);b.scale.setScalar(FIST_SHRINK);fistBones.push(b);continue;}
    const s=b.getWorldScale(new T.Vector3()).x,holder=new T.Group();holder.scale.setScalar(1/(s*FIST_SHRINK));b.add(holder);
    const f=makeFist(spec);f.position.set(0,.03,0);f.rotation.x=Math.PI/2;holder.add(f);
    b.scale.setScalar(FIST_SHRINK);fistBones.push(b);
  }
  for(const [bone,[obj,pos=[0,0,0],rot=[0,0,0]]] of Object.entries(gear)){
    const b=model.getObjectByName(bone);if(!b)continue;
    const s=b.getWorldScale(new T.Vector3()).x;                 // los huesos traen su propia escala: compénsala
    const holder=new T.Group();holder.scale.setScalar(1/s);holder.add(obj);b.add(holder);
    obj.position.set(...pos);obj.rotation.set(...rot);obj.castShadow=true;
    // gearRest: [x,y,z] (giro) o {rot, pos}; se mezcla con el de `gear` por cuaterniones (giros grandes sin saltos).
    const rest=gearRest[bone];
    // `steady` (0–1): al andar, cuánto conserva el objeto la postura que tiene respecto al cuerpo en reposo en vez de
    // seguir el giro de la mano (el arco del esqueleto se cruzaba por delante del cuerpo al balancear el brazo).
    if(rest){const r=Array.isArray(rest)?{rot:rest}:rest,q=new T.Quaternion().setFromEuler(new T.Euler(...r.rot));
      restGear.push([obj,new T.Quaternion().setFromEuler(new T.Euler(...rot)),q.clone(),
        new T.Vector3(...pos),new T.Vector3(...(r.pos||pos)),r.steady?{q,k:r.steady,fig:null}:null]);}
  }
  for(const [bone,{color,size=1,at=0}] of gearFists){
    const obj=gear[bone]?.[0];if(!obj)continue;
    const f=makeFist(color);f.scale.setScalar(size);f.position.y=at;obj.add(f);
  }
  const mixer=new T.AnimationMixer(model),acts={};
  for(let c of clips){
    if(c.name in drift)c=tameRootMotion(c,drift[c.name]);
    if(c.name in calm)c=calmClip(c,calm[c.name],model.getObjectByName('Hips')?.position);
    // Los ataques iban demasiado rápidos para leer quién pega y cuándo.
    const a=mixer.clipAction(c);a.timeScale=(speeds[c.name]??1)*(c.name==='attack'?pace:1);
    if(c.name!=='idle'&&c.name!=='walk'){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;}
    acts[c.name]=a;
  }
  let cur=null,busy=null,last=null,hitSeen=false,dead=false,lastAction=null,move=null,yaw=0,lastWalking=false;
  let poseW=0,lastPose=null;const pq=new T.Quaternion();
  // Variaciones del golpe recibido: el clip `hit` es uno solo y, repetido igual, cansaba. Cada golpe elige ritmo, punto
  // de arranque y un tirón del cuerpo hacia un lado (giro e inclinación que se apagan solos); a veces es solo un respingo
  // mezclado con lo que estaba haciendo. `jolt` = {yaw, tilt, lean, t}: el tirón en curso.
  const hitBase=acts.hit?.timeScale??1;let jolt=null;
  // Respiración por código encima del reposo (`breathe` = fuerza, 0 = nada): para reposos de Meshy casi inmóviles. El
  // pecho sube y baja, los hombros acompañan y la cabeza mira despacio a un lado y a otro. Se apaga al andar o atacar.
  // `lean` = {hueso:[x,y,z]}: giro fijo que se suma a ese hueso en todos los clips menos la muerte (el Sepulturero se
  // quedaba echado hacia atrás: la cabeza por detrás de los pies).
  const leans=Object.entries(lean).map(([n,e])=>[model.getObjectByName(n),new T.Quaternion().setFromEuler(new T.Euler(...e))]).filter(([b])=>b);
  // `restPose` = {hueso:[x,y,z]}: giro que se suma a ese hueso solo en reposo (la muñeca del Sepulturero se dobla para
  // que el puño agarre la pala en vertical).
  const restBones=Object.entries(restPose).map(([n,e])=>[model.getObjectByName(n),new T.Quaternion().setFromEuler(new T.Euler(...e))]).filter(([b])=>b);
  const breath=breathe||restGear.length||restBones.length?['Spine01','Spine02','neck','Head','LeftShoulder','RightShoulder'].map(n=>model.getObjectByName(n)):null;
  let breathW=0,gearW=0,restW=0;const bq=new T.Quaternion(),be=new T.Euler(),uq=new T.Quaternion(),fq=new T.Quaternion();
  // Huesos a los que el código suma giros después del mixer, con su giro limpio (el del clip). El mixer no reescribe un hueso
  // si su clip no cambió entre dos fotogramas, y el giro se sumaba dos veces: la mano daba un salto de un fotograma.
  const turned=[...new Set([...leans.map(([b])=>b),...restBones.map(([b])=>b),...(breath||[]),
    ...Object.values(moves).flatMap(m=>Object.keys(m.pose||{}).map(n=>model.getObjectByName(n)))].filter(Boolean))]
    .map(b=>[b,b.quaternion.clone()]);
  const addTurn=(b,x,y,z)=>{if(b){bq.setFromEuler(be.set(x,y,z));b.quaternion.multiply(bq);}};
  const reactToHit=crit=>{
    const h=acts.hit,r=Math.random(),side=Math.random()<.5?-1:1;
    if(!crit&&r<.3){                                                 // respingo: no corta lo que hace
      hitSeen=true;h.reset();h.clampWhenFinished=false;h.timeScale=hitBase*1.5;h.setEffectiveWeight(.45);h.play();
      jolt={yaw:side*.1,tilt:side*.03,lean:-.03,t:0,len:.3};return;
    }
    hitSeen=true;busy=h;h.setEffectiveWeight(1);h.clampWhenFinished=true;
    h.timeScale=hitBase*(crit?.9:.95+Math.random()*.3);              // los críticos, más largos y pesados
    play('hit',.06);h.time=Math.random()*.15*h.getClip().duration;
    jolt=r<.65?{yaw:side*(.16+Math.random()*.1),tilt:side*.04,lean:0,t:0,len:.45}             // se le va el hombro
      :{yaw:side*.06,tilt:side*(.06+Math.random()*.04),lean:-.07,t:0,len:.5};                   // se dobla hacia atrás
    if(crit){jolt.yaw*=1.25;jolt.tilt*=1.25;jolt.lean-=.04;jolt.len=.6;}
  };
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
  const animate=(t,{swing=0,walking=false,hurt=false,crit=false,dying=false,phase=0,action=null})=>{
    // Cada figura empieza el reposo en otro punto y a otro ritmo (±12 %), para que dos iguales no se muevan a la vez.
    if(last===null&&acts.idle){
      const r=Number.isFinite(phase)?Math.abs(Math.sin(phase*12.9898+7.1)*43758.5453)%1:Math.random();
      acts.idle.time=r*acts.idle.getClip().duration;acts.idle.timeScale*=.88+.24*((r*7.3)%1);
    }
    const dt=last===null?0:Math.min(.1,Math.max(0,t-last));last=t;
    const fresh=action&&action!==lastAction;lastAction=action;lastWalking=walking;
    if(dying){if(!dead){dead=true;move=null;busy=acts.death;play('death',.1);}}
    else if(fresh&&moves[action.type])startMove(moves[action.type]);
    else if(!busy&&!walking&&acts.attack&&Math.abs(swing)>.05){busy=acts.attack;play('attack',.08);}
    // Golpe recibido. Con `flinch` < 1 (jefes) el clip de dolor se mezcla flojo encima del que va, sin cortarlo: apenas
    // se inmutan en vez de echarse atrás como cualquier bicho.
    else if(hurt&&!hitSeen&&flinch<1&&acts.hit){hitSeen=true;const h=acts.hit;h.reset();h.clampWhenFinished=false;h.setEffectiveWeight(flinch);h.play();}
    else if(hurt&&!hitSeen&&!move&&acts.hit&&busy!==acts.attack)reactToHit(crit);
    if(!hurt)hitSeen=false;
    if(!busy)play(walking?'walk':'idle');
    for(const [b,q] of turned)b.quaternion.copy(q);                   // quita los giros del fotograma anterior
    mixer.update(dt);
    for(const [b,q] of turned)q.copy(b.quaternion);
    for(const b of fistBones)b.scale.setScalar(FIST_SHRINK);          // después del mixer: dedos abiertos escondidos
    if(!dead)for(const [b,q] of leans)b.quaternion.multiply(q);
    // `pose` en un tramo de `moves` = {hueso:[x,y,z]}: giro extra de ese hueso mientras dura el tramo, que entra y sale en
    // ~0,1 s (el arquero esqueleto gira la muñeca al disparar para ladear el arco).
    if(move?.pose)lastPose=move._q||(move._q=Object.entries(move.pose).map(([n,r])=>[model.getObjectByName(n),
      new T.Quaternion().setFromEuler(new T.Euler(...r))]).filter(([b])=>b));
    poseW+=((move?.pose&&!dead?1:0)-poseW)*Math.min(1,dt*14);
    if(lastPose&&poseW>.001)for(const [b,q] of lastPose){pq.identity().slerp(q,poseW);b.quaternion.multiply(pq);}
    if(breath){
      breathW+=((cur===acts.idle&&!busy&&!dead?1:0)-breathW)*Math.min(1,dt*4);
      // Sin `gearRestWalk`, el objeto va al mismo ritmo que la muñeca (restPose/breathW): si no, la mano se movía y la
      // pala del Sepulturero se quedaba atrás.
      // La muñeca (restPose) y el objeto llegan juntos y rápido (~0,1 s): con la mezcla lenta de la respiración, a medio
      // camino la pala giraba por fuera de la mano.
      restW+=((!busy&&!dead&&(cur===acts.idle||gearRestWalk&&cur===acts.walk)?1:0)-restW)*Math.min(1,dt*14);
      gearW=restW;
      // Primero la muñeca de reposo: el objeto se calcula sobre la mano ya girada.
      for(const [b,q] of restBones){bq.identity().slerp(q,restW);b.quaternion.multiply(bq);}
      for(const [o,qa,qb,pa,pb,up] of restGear){
        if(up&&gearW>0){o.parent.updateWorldMatrix(true,false);
          const pw=o.parent.getWorldQuaternion(uq),fw=figure.getWorldQuaternion(fq);
          // En reposo se apunta cómo queda el objeto respecto al cuerpo; al andar tiende a esa postura (k) sin dejar la mano.
          if(cur===acts.idle&&!busy&&restW>.95)up.fig=fw.clone().invert().multiply(pw).multiply(up.q);
          if(up.fig&&cur!==acts.idle)qb.copy(up.q).slerp(pw.invert().multiply(fw).multiply(up.fig),up.k);
          else qb.copy(up.q);}
        o.quaternion.slerpQuaternions(qa,qb,gearW);o.position.lerpVectors(pa,pb,gearW);}
      if(breathe&&breathW>.01){
        const ph=Number.isFinite(phase)?phase*3:0,k=breathe*breathW,b=Math.sin(t*1.7+ph),look=Math.sin(t*.37+ph)+.4*Math.sin(t*.91+ph*2);
        const [s1,s2,neck,head,ls,rs]=breath;
        addTurn(s1,.025*b*k,0,0);addTurn(s2,.035*b*k,.04*look*k,0);
        addTurn(neck,-.02*b*k,.06*look*k,0);addTurn(head,.03*Math.sin(t*.53+ph)*k,.12*look*k,.03*Math.sin(t*.29+ph)*k);
        addTurn(ls,0,0,.03*b*k);addTurn(rs,0,0,-.03*b*k);
      }
    }
    if(move&&busy&&busy.time>=move.to){busy=null;move=null;play(walking?'walk':'idle',.2);}
    yaw+=((move?.yaw||0)-yaw)*Math.min(1,dt*10);
    // Tirón del golpe: sube rápido y se apaga suave (curva sen·caída) durante `len` segundos.
    let jy=0,jz=0,jx=0;
    if(jolt&&!dead){jolt.t+=dt;const u=jolt.t/jolt.len;
      if(u>=1)jolt=null;else{const k=1.3*Math.sin(Math.min(1,u*4)*Math.PI/2)*(1-u)*(1-u);jy=jolt.yaw*k;jz=jolt.tilt*k;jx=jolt.lean*k;}}
    figure.rotation.set(jx,yaw+jy,jz);
  };
  // Momento (ms) en que suelta la flecha en cada acción: isometric.js lo usa para lanzar el proyectil a tiempo.
  // Sin `moves`, el golpe del clip `attack` cae hacia la mitad (ATTACK_HIT): ahí salen el daño y los destellos.
  const attackHit=acts.attack?Math.round(acts.attack.getClip().duration/acts.attack.timeScale*ATTACK_HIT*1000):0;
  const release={...(attackHit?{melee:attackHit,cast:attackHit}:{}),...Object.fromEntries(Object.entries(moves).map(([k,m])=>[k,m.at]))};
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
  // Suelta antes (600 → 450 ms al disparar, 700 → 500 al concentrarse): las habilidades del Arquero tardaban en salir.
  const shot={clip:'shoot',from:2.3,release:4.0,to:4.8,at:450,yaw:-Math.PI/2};
  const cast={clip:'cast',from:0,release:1.9,to:2.67,at:500};
  return riggedCharacter(data,{pace:1,size:1.25,head:1.25,tint,
    // Mano izquierda: su Y apunta por los dedos (al objetivo al disparar) y su Z hacia arriba. El arco va a lo largo de Z
    // con la curva (su +X) hacia el objetivo; la empuñadura (x≈.1 en el arco) queda en la palma.
    gear:bowGear?{LeftHand:[bowGear(),[0,-.02,0],[Math.PI/2,Math.PI/2,0]]}:{},
    speeds:{walk:1.4,hit:1.6,death:2.3},drift:{hit:.3},
    moves:{draw:shot,shoot:shot,push:shot,pull:shot,
      sky:{clip:'shootBack',from:5.0,release:6.85,to:7.5,at:500,yaw:-Math.PI/2},
      toss:{clip:'toss',from:1.9,release:3.0,to:4.2,at:400},
      focus:cast,cast,support:cast}});
}

/** Valkyria de Meshy: lanza del procedural (spearGear) en la mano derecha, capa por código (valkyrieCape, con el color
 *  del jugador) en la espalda, y un tramo de clip por pose de lanza de isometric.js (spearPose). `at` coincide con el
 *  momento del golpe de cada pose en skillFx (THRUST, THROW, SLAM, SWEEP, RAISE, LEAP = despegue + vuelo). Estocada, lanzamiento y guardia
 *  son movimientos generados con texto en Meshy; el resto, del catálogo. */
function meshyValkyrie(data,{spearGear,valkyrieCape,tint}={}){
  // La lanza la lleva holdPole; su ángulo en cada acción lo marca `aim` (como spearPose).
  const cape=valkyrieCape?.(tint);
  const m=riggedCharacter(data,{pace:1,size:1.3,head:1.3,fists:{LeftHand:VALKYRIE_GLOVE},   // la derecha la cierra holdPole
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
  if(spearGear){const mesh=spearGear();mesh.scale.setScalar(.9);holdPole(m,mesh,{fist:VALKYRIE_GLOVE});}
  return m;
}

/** Guantelete de la Valkyria (acero gastado) para su puño cerrado sobre la lanza. */
const VALKYRIE_GLOVE='#7d7a78';
/** Arma larga (lanza de la Valkyria, báculo del Mago) en la mano derecha de un personaje de Meshy. No va pegada al
 *  hueso: los clips no saben que la lleva y la girarían a ciegas. Sigue la posición de la mano y su dirección mezcla el eje
 *  del puño (Z del hueso de la mano, por donde pasaría un asta agarrada: se inclina y balancea con la muñeca) con la que
 *  pide la pose: `aim` de cada acción, pares [segundo del clip, ángulo] interpolados (0 = punta arriba, π/2 = al frente,
 *  π = abajo). `w` de cada acción dice cuánto manda la pose sobre el puño (0,55 por defecto); con `grip:'two'` el asta pasa
 *  por las dos manos. `idle`/`walk`: ángulo en reposo y al caminar. El agarre va en la palma, un poco hacia los dedos.
 *  Opcionales: `ground` = altura (negativa) de la punta de abajo respecto al agarre: fuera de las acciones el asta se
 *  desliza dentro del puño hasta apoyarse en el suelo, como un bastón. `fist` = color de piel: los rigs de Meshy no
 *  tienen dedos y la mano queda abierta, así que encoge el hueso de la mano (los dedos se esconden en la muñeca) y pone
 *  un puño cerrado de pocos polígonos alrededor del asta. */
function holdPole(m,mesh,{idle=.18,walk=.3,rest=.72,ground=null,fist:skin=null}={}){
  const pole=new T.Group(),hand=m.figure.getObjectByName('RightHand'),p=new T.Vector3();
  mesh.castShadow=true;pole.add(mesh);m.root.add(pole);
  let fistMesh=null;
  if(skin){fistMesh=makeFist(skin);m.root.add(fistMesh);}
  let slide=0;
  const curve=(keys,t)=>{
    if(t<=keys[0][0])return keys[0][1];
    for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){const [t0,a0]=keys[i-1],[t1,a1]=keys[i];return a0+(a1-a0)*(t-t0)/(t1-t0);}
    return keys[keys.length-1][1];
  };
  let aim=.3,last=null,w=.45,two=0;
  const base=m.animate,q=new T.Quaternion(),rootQ=new T.Quaternion(),fist=new T.Vector3(),fingers=new T.Vector3(),
    want3=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0),grip=new T.Vector3(),
    other=m.figure.getObjectByName('LeftHand'),p2=new T.Vector3(),both=new T.Vector3();
  m.animate=(t,st)=>{
    base(t,st);
    if(skin)hand.scale.setScalar(FIST_SHRINK);                                     // después del mixer: dedos abiertos escondidos
    const dt=last===null?1:Math.min(.1,Math.max(0,t-last));last=t;
    const {move,time,dead,walking}=m.current();
    const want=dead?1.5:move?.aim?curve(move.aim,time):walking?walk:idle;
    const k=Math.min(1,dt*(move?25:8));
    aim+=(want-aim)*k;w+=((move?(move.w??.55):dead?.2:rest)-w)*k;two+=((move?.grip==='two'?1:0)-two)*k;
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
    grip.copy(fingers).multiplyScalar(skin?.03:.045);p.add(grip);
    if(fistMesh){fistMesh.position.copy(p);fistMesh.quaternion.setFromUnitVectors(up,dir);}
    // Bastón: desliza el asta por el puño para que la punta de abajo toque el suelo (y = 0 en root), con tope.
    let want2=0;
    if(ground!==null&&!move&&!dead&&dir.y>.5)want2=Math.max(-.45,Math.min(.55,-p.y/dir.y-ground));
    slide+=(want2-slide)*Math.min(1,dt*(move?20:10));
    pole.position.copy(p).addScaledVector(dir,slide);pole.quaternion.setFromUnitVectors(up,dir);
  };
  return pole;
}

/** Ninja de Meshy: una daga del procedural (daggerGear) en cada mano y un tramo de clip por pose de isometric.js
 *  (ninjaPoses). `at` coincide con el golpe de skillFx: N_HIT (170 ms) en los tajos, la salida del shuriken (120) y del
 *  kunai (100). Lanzar y arrancar son movimientos generados con texto; el resto, del catálogo. La tela morada toma el
 *  color del jugador en multijugador. */
function meshyNinja(data,{daggerGear,tint}={}){
  const throwMove={clip:'throw',from:.15,release:.55,to:1.2,at:120};
  return riggedCharacter(data,{pace:1,size:1.2,head:1.2,tint,tintBand:TINT_PURPLE,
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

/** Sombrero del Mago en solitario: el azul pizarra de siempre (en la textura es verde para poder teñirlo aparte). */
const MAGE_HAT={id:'mago',hex:'#6a7fae',dark:'#2c3650'};
/** Mago de Meshy: báculo del procedural (staffGear) en la derecha llevado por holdPole, y un tramo de clip del catálogo
 *  por pose de isometric.js (magePoses): rayo con un brazo, empujar, alzar y descargar, tormenta y carga. Todas sueltan
 *  en M_CAST (260 ms) salvo la carga, que estalla a los 520 ms como su efecto. El sombrero toma el color del jugador. */
function meshyMage(data,{staffGear,tint}={}){
  const m=riggedCharacter(data,{pace:1,size:1.25,head:1.3,tint:tint||MAGE_HAT,tintBand:TINT_GREEN,
    speeds:{walk:1.2,hit:1.6,death:2.3},
    drift:{bolt:.2,wave:.2,area:.2,storm:.2,charge:.2,sky:.2,burst:.2,throw:.2,chain:.2,hit:.3},
    moves:{
      bolt:{clip:'bolt',from:.3,release:.89,to:1.9,at:260,aim:[[.3,.2],[.89,.9],[1.6,.9],[1.9,.2]]},
      wave:{clip:'wave',from:.6,release:1.11,to:2.75,at:260,aim:[[.6,.3],[1.11,1.2],[2.4,1.2],[2.75,.2]]},
      area:{clip:'area',from:.5,release:1.45,to:2,at:260,aim:[[.5,.2],[1.1,-.1],[1.45,1.3],[1.9,.3]]},
      storm:{clip:'storm',from:.3,release:1,to:2.1,at:260,aim:[[.3,.1],[1,0],[1.4,0],[2.1,.15]]},
      gather:{clip:'charge',from:.6,release:2.07,to:2.6,at:520,aim:[[.6,.6],[1.5,.5],[2.07,0],[2.6,.1]]},
      // Clips añadidos el 12/12/2026 (tools/meshy/clips.mjs): brazo al cielo, brazos abiertos, lanzar y empujar con las dos manos.
      skycast:{clip:'sky',from:.2,release:.76,to:1.5,at:260,aim:[[.2,.2],[.76,0],[1.2,0],[1.5,.2]]},
      burst:{clip:'burst',from:.6,release:1.46,to:2.3,at:260,aim:[[.6,.2],[1.46,.1],[2,.1],[2.3,.2]]},
      hurl:{clip:'throw',from:.1,release:.64,to:1.4,at:260,aim:[[.1,.2],[.64,1.2],[1.1,.8],[1.4,.2]]},
      chain:{clip:'chain',from:0,release:.22,to:1.1,at:260,aim:[[0,.6],[.22,1.2],[.8,1],[1.1,.3]]}}});
  // Punta de abajo del báculo: y = −0,455 en mageStaff, por la escala.
  if(staffGear){const s=staffGear(),k=.8;s.scale.setScalar(k);holdPole(m,s,{idle:.1,walk:.18,rest:.85,ground:-.455*k,fist:'#86604c'});}
  return m;
}

/** Enemigo de Meshy sin rig (espectro, Plañidera, cuervo): la malla entera se anima por código. `hover`: altura a la que
 *  flota (0 = apoyado); `hop`: da saltitos al andar (cuervo) en vez de deslizarse. Al atacar se lanza hacia delante,
 *  al recibir un golpe tiembla y se echa atrás. */
/**
 * Movimiento propio por código de los modelos sin esqueleto (`style` de meshyFloater). Devuelve true si se encarga
 * de todo; `k` es la escala del modelo y `base` su altura de flote (en unidades del modelo).
 *  - jelly (limos): se aplasta y estira al respirar, salta al andar y se estira hacia delante al atacar.
 *  - worm (gusano): se yergue y se mece, culebrea al andar y se echa atrás antes de lanzarse.
 *  - skull (calavera): flota nerviosa, castañetea de vez en cuando y embiste girando.
 *  - wraith (Rey Umbral): flota lento, respira hinchándose y se alza antes de golpear.
 */
function floaterStyle(style,body,t,{swing,walking,hurt,phase,k,base}){
  const shake=hurt?Math.sin(t*60)*.03/k:0;
  if(style==='jelly'){
    const hop=walking?Math.abs(Math.sin(t*8+phase)):0,land=walking?Math.pow(1-hop,4):0;
    const breathe=Math.sin(t*3.2+phase);
    const sy=1+.07*breathe+.2*hop-.22*land+.25*Math.max(0,swing)-(hurt?.2:0);
    const sxz=1/Math.sqrt(Math.max(.4,sy));
    body.scale.set(sxz,sy,sxz*(1+.2*Math.max(0,swing)));
    body.position.set(shake,base+hop*.18/k,swing*.3/k);
    body.rotation.set(walking?.12:0,0,Math.sin(t*2.1+phase)*.03);
    return true;
  }
  if(style==='worm'){
    const rear=Math.sin(t*1.4+phase),wiggle=Math.sin(t*(walking?9:2.6)+phase);
    // swing<0: se echa atrás (anticipación); swing>0: se lanza hacia delante.
    body.rotation.set(-.08+rear*.06-Math.min(0,swing)*.5+Math.max(0,swing)*.55-(hurt?.3:0),wiggle*(walking?.12:.05),wiggle*(walking?.14:.07));
    body.scale.set(1,1+.04*rear,1);
    body.position.set(shake,base+(walking?Math.abs(wiggle)*.04/k:0),swing*.25/k);
    return true;
  }
  if(style==='skull'){
    const bob=Math.sin(t*3.1+phase)*.07+.07,dart=Math.sin(t*.9+phase*3);
    const chatter=Math.max(0,Math.sin(t*.7+phase))>.92?Math.sin(t*40)*.07:0;
    body.position.set(Math.sin(t*1.7+phase)*.04/k+shake+dart*.02/k,base+bob/k,swing*.45/k);
    body.rotation.set(chatter-.1*Math.sin(t*1.3+phase)+swing*.4+(walking?.25:0)-(hurt?.3:0),Math.sin(t*.8+phase)*.25+swing*Math.PI*.5,Math.sin(t*1.9+phase)*.08);
    return true;
  }
  if(style==='wraith'){
    const breathe=Math.sin(t*1.3+phase);
    body.scale.set(1+.025*breathe,1+.04*breathe+.08*Math.max(0,-swing),1+.025*breathe);
    body.position.set(shake,base+(Math.sin(t*1.1+phase)*.08+.08+Math.max(0,-swing)*.15)/k,swing*.3/k);
    body.rotation.set(swing*.3+(walking?.15:0)-(hurt?.2:0),Math.sin(t*.5+phase)*.08,Math.sin(t*.9+phase)*.04);
    return true;
  }
  return false;
}
/** Bicho de Meshy sin esqueleto (flota, salta o se arrastra) animado por código. `recolor` ({tint,band}) pasa los
 *  píxeles de ese matiz de la textura (y del brillo) a otro color: así el Limo colosal no es el limo de siempre en grande. */
function meshyFloater({scene,height},{size=1.2,hover=0,hop=false,sway=.08,style=null,recolor=null}={}){
  const root=new T.Group(),figure=new T.Group(),body=new T.Group();root.add(figure);figure.add(body);
  const model=scene.clone();body.add(model);
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;
    if(recolor&&o.material){o.material=o.material.clone();
      for(const m of ['map','emissiveMap'])if(o.material[m])o.material[m]=tintTexture(o.material[m],recolor.tint,recolor.band);}}});
  const box=new T.Box3().setFromObject(scene),k=size/height;
  model.position.y=-box.min.y;figure.scale.setScalar(k);
  const base=hover/k;
  const animate=(t,{swing=0,walking=false,hurt=false,phase=0})=>{
    if(style&&floaterStyle(style,body,t,{swing,walking,hurt,phase,k,base}))return;
    const bob=hop?(walking?Math.abs(Math.sin(t*11+phase))*.12:0):Math.sin(t*2.4+phase)*.06+.06;
    body.position.y=base+bob/k;
    body.position.z=swing*.35/k-(hurt?.12/k:0);
    body.position.x=hurt?Math.sin(t*60)*.03/k:0;
    body.rotation.x=swing*(hop?.7:.35)+(walking?(hop?.15:.2):0)-(hurt?.25:0);
    body.rotation.z=hop?0:Math.sin(t*1.7+phase)*sway;
    body.rotation.y=hop?0:Math.sin(t*1.1+phase)*sway*.6;
  };
  return {root,figure,legs:[],arms:[],head:size*1.05+hover,animate};
}
/** Zombi: lento, arrastra los pies (andar a menos velocidad). */
const meshyZombie=data=>riggedCharacter(data,{size:1.25,head:1.3,speeds:{walk:.85,attack:1.5,hit:1.6,death:2.2},drift:{hit:.3}});
/** Necrófago: rápido y nervioso. El Gul acorazado es el mismo modelo más grande. */
const meshyGhoul=data=>riggedCharacter(data,{size:1.25,head:1.3,speeds:{walk:1.7,attack:2,hit:1.8,death:2.3},drift:{hit:.3}});
const meshyGul=data=>riggedCharacter(data,{size:1.6,head:1.65,speeds:{walk:1.4,attack:1.7,hit:1.6,death:2.2},drift:{hit:.3}});
/** Pala del Sepulturero (models/sepulturero/pala.glb), con el pivote en el mango: la mano la coge por arriba y la hoja
 *  sigue la dirección de los dedos (en reposo cuelga hacia el suelo, como si la arrastrara; al golpear baja con el brazo). */
function shovelGear(){
  const shovel=glbProp('pala');if(!shovel)return null;
  const grip=new T.Group();shovel.position.y=-propSpecs.pala.height*.72;grip.add(shovel);
  return grip;
}
/** El Sepulturero: grande (jefe), golpe pesado a dos manos con la pala. */
function meshyGravedigger(data){
  const shovel=shovelGear();
  // Palazo: la pala toca abajo a los 1,62 s del clip; el tramo se acelera para que llegue a los 520 ms, y el daño
  // se muestra entonces (isometric.js espera `release.melee`), no al empezar a levantar la pala.
  // Su reposo de Meshy (Idle 12) apenas se mueve: respiración por código encima (`breathe`).
  return riggedCharacter(data,{flinch:.3,breathe:1,size:1.75,head:1.8,speeds:{walk:1.1,attack:1.4,hit:1.5,death:2},drift:{hit:.3,attack:.2},
    // Exhumar y Enterrar (poderes: acciones push/cast): brazos abiertos (catálogo 130, clip `summon`).
    moves:{melee:{clip:'attack',from:.35,release:1.62,to:1.83,at:520},
      push:{clip:'summon',from:.6,release:1.46,to:2.3,at:420},cast:{clip:'summon',from:.6,release:1.46,to:2.3,at:420}},
    gear:shovel?{RightHand:[shovel,[0,.06,0],[Math.PI,0,0]]}:{},// En reposo la muñeca se dobla (restPose) y el mango pasa vertical por dentro del puño cerrado (curl): eje X de la mano.
    // Reposo: el mango vertical pasa por el puño cerrado y la hoja mira hacia delante (antes flotaba junto a la mano, de lado).
    gearRest:{RightHand:{rot:[-Math.PI/2,-.38,Math.PI/2],pos:[0,.09,0]}},restPose:{RightHand:[-.432,.802,1.778]},
    curl:{RightHand:{y0:10,angle:2,sign:-1,thumbK:.6}},
    lean:{Spine02:[.2,0,0],neck:[.1,0,0],Head:[-.12,0,0]}});
}
/** Arco del arquero esqueleto (models/arquero_esqueleto/arco.glb), con el pivote en la empuñadura (mitad del arco). */
function skeletonBow(){
  const bow=glbProp('arco');if(!bow)return null;
  const grip=new T.Group();bow.position.y=-propSpecs.arco.height*.5;grip.add(bow);
  return grip;
}
/** Arquero esqueleto (Cripta): esqueleto con arco en la mano izquierda; el ataque es «Archery Shot» del catálogo. */
function meshySkeletonArcher(data){
  const bow=skeletonBow();
  // Ataque a ×2,4: con ×1,6 tardaba casi medio segundo en soltar la flecha.
  return riggedCharacter(data,{size:1.2,head:1.3,speeds:{walk:1.4,attack:2.4,hit:1.6,death:2.3},drift:{hit:.3,attack:.2},
    // Mano de hueso propia, cerrada en puño (curl) alrededor de la empuñadura: el arco pasa por el hueco del puño, que va
    // por el eje X de la mano, en cualquier postura.
    gear:bow?{LeftHand:[bow,[0,.05,-.03],[0,0,-Math.PI/2]]}:{},
    curl:{LeftHand:{y0:10,angle:2.2,sign:-1,thumbK:.6}},
    // Quieto o andando: la muñeca gira (restPose) para que el arco vaya por el hueco del puño a lo largo del costado,
    // inclinado; al andar se mece con el brazo pero tiende a esa postura (steady) para no cruzarse por delante del cuerpo.
    restPose:{LeftHand:[-.35,-1.05,0]},
    gearRest:{LeftHand:{rot:[0,0,-Math.PI/2],pos:[0,.07,0],steady:.6}},gearRestWalk:true,
    // Disparo: solo el tramo en que tensa y suelta (el clip pasa casi un segundo quieto antes); suelta a los 380 ms.
    // El clip apunta 73° a su izquierda: se gira la figura −73° mientras dispara para que apunte al objetivo,
    // y gira la muñeca 45° (pose): el hueco del puño queda vertical, así que el arco va recto y agarrado por la palma.
    moves:{shoot:{clip:'attack',from:2.2,release:3.2,to:4.3,at:380,yaw:-1.27,pose:{LeftHand:[0,-Math.PI/4,0]}}}});
}
const builders={bat:meshyBat,skelarcher:meshySkeletonArcher,
  necro:data=>riggedCharacter(data,{size:1.3,head:1.35,speeds:{walk:1.2,attack:1.5,hit:1.6,death:2.2},drift:{hit:.3,attack:.2}}),
  // Grito de huesos: un tramo del clip `shout` (dura 7 s; se usa de 0,3 a 2,8 s, acelerado).
  skeletonking:data=>riggedCharacter(data,{flinch:.3,size:2,head:2.05,speeds:{walk:1.1,attack:1.4,hit:1.5,death:2},drift:{hit:.3,attack:.2},
    moves:{shout:{clip:'shout',from:.3,release:1.5,to:2.8,at:700}}}),
  skull:data=>meshyFloater(data,{size:.75,hover:.45,style:'skull'}),
  slime:data=>meshyFloater(data,{size:.85,style:'jelly'}),
  slimelet:data=>meshyFloater(data,{size:.55,style:'jelly'}),
  slimeking:data=>meshyFloater(data,{size:1.9,style:'jelly',recolor:SLIMEKING_COLOR}),
  worm:data=>meshyFloater(data,{size:1.3,style:'worm'}),
  umbralking:data=>meshyFloater(data,{size:2.1,hover:.3,style:'wraith'}),skeleton:meshySkeleton,tirador:meshyArcher,guardia:meshyValkyrie,sombra:meshyNinja,mago:meshyMage,
  zombie:meshyZombie,ghoul:meshyGhoul,gul:meshyGul,gravedigger:meshyGravedigger,
  wraith:data=>meshyFloater(data,{size:1.3,hover:.25}),
  mourner:data=>meshyFloater(data,{size:2,hover:.3,sway:.05}),
  crow:data=>meshyFloater(data,{size:.75,hop:true}),
  // Santuario arcano (Acto 3). Tamaño por rareza: normales ~1,3, élite 1,65, jefe intermedio 1,9 y jefe final 2,15.
  arcwraith:data=>meshyFloater(data,{size:1.3,hover:.25}),
  voideye:data=>meshyFloater(data,{size:.9,hover:.5,sway:.1}),
  voidshade:data=>riggedCharacter(data,{size:1.3,head:1.35,speeds:{walk:1.6,attack:1.8,hit:1.7,death:2.2},drift:{hit:.3,attack:.2}}),
  voidmage:data=>riggedCharacter(data,{size:1.3,head:1.35,speeds:{walk:1.2,attack:1.5,hit:1.6,death:2.2},drift:{hit:.3,attack:.2}}),
  crystalgolem:data=>riggedCharacter(data,{size:1.65,head:1.7,speeds:{walk:1,attack:1.4,hit:1.5,death:2},drift:{hit:.3,attack:.2}}),
  oracle:data=>meshyFloater(data,{size:1.9,hover:.3,sway:.05}),
  archmage:data=>riggedCharacter(data,{flinch:.3,size:2.15,head:2.2,speeds:{walk:1.1,attack:1.4,hit:1.5,death:2},drift:{hit:.3,attack:.2}})};
/** Color del Limo colosal: su gelatina verde azulada pasa a magenta. */
const SLIMEKING_COLOR={tint:{id:'slimeking',hex:'#e04cff',dark:'#2a0638'},band:[120,140,205,225]};
/** Tipos que comparten modelo con otro (mismo GLB, distinto tamaño). */
const sameModel={gul:'ghoul',slimelet:'slime',slimeking:'slime'};
preload('zombie','./models/zombi/zombi.glb');
preload('ghoul','./models/necrofago/necrofago.glb');
preload('gravedigger','./models/sepulturero/sepulturero.glb');
preload('wraith','./models/espectro/espectro.glb');
preload('mourner','./models/planidera/planidera.glb');
preload('crow','./models/cuervo/cuervo.glb');
preload('bat','./models/murcielago_cripta/murcielago_cripta.glb');   // el de la Cripta (el de murcielago5 era del estilo viejo)
preload('skelarcher','./models/arquero_esqueleto/arquero_esqueleto.glb');
preload('necro','./models/nigromante/nigromante.glb');
preload('skeletonking','./models/rey_osario/rey_osario.glb');
preload('umbralking','./models/rey_umbral/rey_umbral.glb');
preload('skull','./models/calavera/calavera.glb');
preload('slime','./models/limo/limo.glb');
preload('worm','./models/gusano/gusano.glb');
preload('skeleton','./models/esqueleto/esqueleto.glb');
preload('tirador','./models/arquero/arquero.glb');
preload('guardia','./models/valkyria/valkyria.glb');
preload('sombra','./models/ninja/ninja.glb');
preload('mago','./models/mago/mago.glb');
preload('arcwraith','./models/espectro_arcano/espectro_arcano.glb');
preload('voideye','./models/ojo_vacio/ojo_vacio.glb');
preload('voidshade','./models/sombra_vacio/sombra_vacio.glb');
preload('voidmage','./models/hechicero_vacio/hechicero_vacio.glb');
preload('crystalgolem','./models/golem_cristal/golem_cristal.glb');
preload('oracle','./models/oraculo_vacio/oraculo_vacio.glb');
preload('archmage','./models/archimago/archimago.glb');

/** Modelo GLB para ese tipo, o null si no hay (o aún no ha cargado). `helpers` trae piezas de models3d.js. */
export function glbCreature(kind,helpers){
  const data=loaded.get(sameModel[kind]||kind);
  return data&&builders[kind]?builders[kind](data,helpers):null;
}

// ───────────────────── Decorado estático (obstáculos y escenario de los biomas abiertos) ─────────────────────
/** Obstáculos y adornos de Meshy (models/<bioma>/, hechos con tools/meshy/props.mjs). `height`: alto en el juego (una
 *  casilla mide 1), salvo los que se miden por lo largo (`length`, p. ej. el tronco caído). `flat` aplasta el modelo a ese alto. */
const propSpecs={
  lapida:{file:'./models/cementerio/lapida.glb',height:.78},
  cruz:{file:'./models/cementerio/cruz.glb',height:.95},
  arbol:{file:'./models/cementerio/arbol.glb',height:2.3},
  tumba:{file:'./models/cementerio/tumba.glb',length:.8,sink:.47},
  arbusto:{file:'./models/cementerio/arbusto.glb',height:.7},
  tronco:{file:'./models/cementerio/tronco.glb',length:1.4},
  banco:{file:'./models/cementerio/banco.glb',length:1.2},
  panteon:{file:'./models/cementerio/panteon.glb',height:2.6},          // a escala real: casi el doble que un héroe
  valla:{file:'./models/cementerio/valla.glb',length:1.3},
  // Trampas: ocupan casi toda la casilla.
  estacas:{file:'./models/cementerio/estacas.glb',length:.9},
  miasma:{file:'./models/cementerio/miasma.glb',length:.9,flat:.1},     // aplastada: fosa a ras de suelo, no caja
  // Arma del Sepulturero (se pega a su mano derecha, ver shovelGear).
  pala:{file:'./models/sepulturero/pala.glb',height:1.3},
  arco:{file:'./models/arquero_esqueleto/arco.glb',height:1.1},
  // Cripta (Acto 2, models/cripta/): obstáculos, piezas de muro, luces y sala del trono. Los tramos de muro miran a +Z.
  sarcofago:{file:'./models/cripta/sarcofago.glb',length:.95},
  columna:{file:'./models/cripta/columna.glb',height:2.3},
  escombros:{file:'./models/cripta/escombros.glb',length:.95},
  huesos:{file:'./models/cripta/huesos.glb',length:.85},
  muroNicho:{file:'./models/cripta/muro_nicho.glb',length:1},
  muroLiso:{file:'./models/cripta/muro_liso.glb',length:1},
  hornacina:{file:'./models/cripta/hornacina.glb',length:1},
  puerta:{file:'./models/cripta/arco.glb',length:1.3},
  estandarte:{file:'./models/cripta/estandarte.glb',height:1.25},
  brasero:{file:'./models/cripta/brasero.glb',height:1.1},
  velas:{file:'./models/cripta/candelabro.glb',length:.5},
  lampara:{file:'./models/cripta/lampara.glb',length:1.2},
  trono:{file:'./models/cripta/trono.glb',height:2},
  pinchosCripta:{file:'./models/cripta/pinchos.glb',length:.9,flat:.14},
  rejilla:{file:'./models/cripta/rejilla.glb',length:.9,flat:.1},
  // Santuario arcano (Acto 3, models/arcano/): templo de columnas. Obstáculos: pebetero, columna y altar; fuera, ruinas.
  arcCristales:{file:'./models/arcano/cristales.glb',height:1.15},
  arcColumna:{file:'./models/arcano/columna.glb',height:1.5},
  arcEstanteria:{file:'./models/arcano/estanteria.glb',height:1.7,bright:2.2},   // madera muy oscura: se aclara
  arcPebetero:{file:'./models/arcano/pebetero.glb',height:1.1},
  arcAltar:{file:'./models/arcano/altar.glb',height:1.35},   // altar de piedra con cuenco de fuego (templo de columnas)
  arcArco:{file:'./models/arcano/arco.glb',height:2.6}
};
const props=new Map();
const propLoads=[];
for(const [name,spec] of Object.entries(propSpecs)){
  propLoads.push(loader.loadAsync(new URL(spec.file,import.meta.url).href).then(gltf=>{
    const scene=gltf.scene;scene.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(scene),size=box.getSize(new T.Vector3());
    const k=spec.length?spec.length/Math.max(size.x,size.z):spec.height/size.y;
    // Pivote abajo y en el centro: se apoya en el suelo de su casilla.
    const center=box.getCenter(new T.Vector3());
    const ky=spec.flat?spec.flat/size.y:k;                            // `flat`: alto final fijo (lo demás, a escala)
    // `sink`: fracción del alto que queda bajo el suelo (p. ej. la tumba: la tierra de la base va enterrada y solo asoman
    // el borde de la fosa, el montón y la lápida).
    scene.position.set(-center.x*k,-box.min.y*ky-(spec.sink||0)*size.y*ky,-center.z*k);scene.scale.set(k,ky,k);
    scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.material.metalness=0;o.material.roughness=.95;if(spec.bright)o.material.color.multiplyScalar(spec.bright);}});
    props.set(name,scene);
  }).catch(err=>console.warn('No se pudo cargar',spec.file,err)));
}
/** Se cumple cuando han terminado de cargar (o fallar) todos los adornos: isometric.js rehace entonces la sala, que pudo
 *  dibujarse antes con las piezas de respaldo. */
export const propsReady=Promise.allSettled(propLoads);
/** Materiales del escenario fundidos con la niebla, por material original y color de niebla (ver fadeMaterial). */
const fadeCache=new Map();
/**
 * Copia de un material que se funde con la niebla según la distancia al centro del tablero (como el terreno exterior
 * de los biomas abiertos): de `from` a `to` pasa del color propio al de la niebla.
 */
export function fadeMaterial(mat,fog){
  const key=mat.uuid+fog.color+fog.from+fog.to;
  if(fadeCache.has(key))return fadeCache.get(key);
  const m=mat.clone();
  m.onBeforeCompile=sh=>{
    sh.uniforms.fadeColor={value:new T.Color(fog.color)};sh.uniforms.fadeFrom={value:fog.from};sh.uniforms.fadeTo={value:fog.to};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWorld;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWorld;uniform vec3 fadeColor;uniform float fadeFrom,fadeTo;')
      // Además de la niebla por distancia, niebla baja: lo que queda cerca del suelo y fuera del tablero se funde algo más
      // (como los bancos de niebla), para que lápidas y vallas no destaquen encima de ella como si estuvieran delante.
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\nfloat dist=length(vWorld.xz);float low=(1.-smoothstep(0.,.9,vWorld.y))*smoothstep(fadeFrom*1.3,fadeFrom*1.7,dist)*.6;\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fadeColor,max(smoothstep(fadeFrom,fadeTo,dist),low));');
  };
  m.customProgramCacheKey=()=>'fade2';
  fadeCache.set(key,m);return m;
}
/**
 * Copia de un adorno de Meshy lista para colocar (comparte geometría y textura con el original), o null si aún no ha
 * cargado. Con `fog` ({color, from, to}) se funde con la niebla según la distancia al centro, para el escenario de fuera.
 */
export function glbProp(name,fog=null){
  const base=props.get(name);if(!base)return null;
  const copy=base.clone();
  if(fog)copy.traverse(o=>{if(o.isMesh){o.material=fadeMaterial(o.material,fog);o.castShadow=false;}});
  const holder=new T.Group();holder.add(copy);return holder;
}
/** Mallas recortadas ya hechas, por geometría original y altura de corte. */
const cutCache=new WeakMap();
/** Como glbProp, pero sin los triángulos que bajan de `minY` (alto del prop ya escalado, 0 = suelo). Sirve para colgar
 *  del muro el brasero de pie sin sus patas: queda solo la cesta. */
export function glbPropCut(name,minY){
  const holder=glbProp(name);if(!holder)return null;
  holder.updateMatrixWorld(true);
  const v=new T.Vector3();
  holder.traverse(o=>{
    if(!o.isMesh)return;
    let byCut=cutCache.get(o.geometry);if(!byCut)cutCache.set(o.geometry,byCut=new Map());
    if(!byCut.has(minY)){
      const g=o.geometry,pos=g.attributes.position,idx=g.index,n=idx?idx.count:pos.count,keep=[];
      const y=i=>v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).y;
      for(let t=0;t<n;t+=3){
        const a=idx?idx.getX(t):t,b=idx?idx.getX(t+1):t+1,c=idx?idx.getX(t+2):t+2;
        if(Math.min(y(a),y(b),y(c))>=minY)keep.push(a,b,c);
      }
      const out=g.clone();out.setIndex(keep);out.computeBoundingBox();out.computeBoundingSphere();byCut.set(minY,out);
    }
    o.geometry=byCut.get(minY);
  });
  return holder;
}
