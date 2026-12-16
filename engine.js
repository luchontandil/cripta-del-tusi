import {builtinMaps} from './maps.js?v=330';
/*
 * Habilidades: [nombre, PA, alcance, mín, máx, tipo, símbolo, alcance mínimo, opciones].
 * Opciones: element (elemento), area ('cross'|'circle'|'cone'|'line') y size, push/pull (casillas),
 * value (valor del efecto), los:false (sin línea de visión), teleport, self (sobre sí mismo),
 * max: bonificación al llegar a rango 3 → {range:1}|{modifiable:true}|{crit:10}|{cost:-1}|{value:1}|{push:1}|{size:1}.
 */
export const classes = {
  // Valkyria (antes Guardián/Lancero). Las tres primeras son las de inicio. Física: escala con daño físico + su elemento.
  // Valkyria: sus rangos dan un 25 % más de daño (cuerpo a cuerpo y pocos golpes repetibles; se quedaba atrás al subir).
  guardia: {name:'Valkyria', hp:58, initiative:10, rankBonus:1.25, skills:[
    ['Estocada',3,2,4,6,'push','➶',1,{element:'fire',inLine:true,burnChance:0,area:'line',size:2,push:2,los:false,casts:2,modifiable:false}],
    ['Lanza del lago',3,5,2,7,'pull','↢',1,{element:'lightning',area:'trident',inLine:true,pull:1,casts:1,cooldown:1,modifiable:true}],
    ['En guardia!',3,0,2,2,'guard','⛨',0,{area:'circle',size:2,los:false,casts:1,cooldown:2,modifiable:false,perRank:0,endsTurn:true,shieldPct:10,guardPush:2,rangos:{2:{shieldPct:15},3:{shieldPct:20,guardPush:3}}}],
    ['Punzón',2,4,4,6,'damage','✧',1,{element:'physical',casts:2,lifesteal:25,modifiable:true}],
    ['Liberación',3,0,3,6,'push','✹',0,{element:'fire',burnChance:0,area:'circle',size:2,push:2,los:false,casts:1,modifiable:false}],
    ['Pies ligeros',2,0,0,0,'sprint','➝',0,{value:2,los:false,casts:1,cooldown:2,modifiable:false,rangos:{2:{cost:1},3:{value:3}}}],
    ['Balestra',3,6,2,9,'lunge','⇥',1,{element:'lightning',inLine:true,clearPath:true,anyTarget:true,casts:1,cooldown:1,modifiable:false}],
    ['Salto valiente',4,4,5,8,'leap','⤒',2,{element:'fire',burnChance:0,area:'circle',size:2,lifesteal:10,los:false,casts:1,cooldown:3,modifiable:false}],
    ['Carga heroica',3,5,2,8,'charge','⇶',1,{element:'lightning',inLine:true,clearPath:true,anyTarget:true,casts:1,cooldown:1,modifiable:false}],
    ['Abrir las aguas',3,5,3,6,'push','⊥',0,{element:'ice',area:'tee',size:2,push:1,pushFrom:'center',inLine:true,casts:1,cooldown:2,modifiable:false}],
    ['Lanza cargada',3,7,1,6,'damage','➹',1,{element:'lightning',inLine:'diagonal',crit:15,casts:2,stack:{value:1,turns:2,max:3},modifiable:false}],
    ['Barrido',3,5,4,5,'slow','⟷',1,{element:'ice',inLine:true,area:'wave',width:3,size:1,value:1,slowChance:30,casts:1,modifiable:false}],
    ['Lanza abisal',3,3,6,9,'damage','◆',1,{element:'ice',los:false,meleeBonus:35,casts:1,modifiable:false}],
    ['Eclipse',2,0,0,0,'eclipse','◐',0,{mpCost:2,value:6,los:false,casts:1,cooldown:5,modifiable:false,rangos:{2:{cooldown:4},3:{cooldown:3,mpCost:0}}}],
    ['Furia',2,0,0,0,'fury','✹',0,{element:'fire',burnChance:0,value:20,turns:2,los:false,casts:1,cooldown:4,modifiable:false,rangos:{2:{value:25},3:{value:30}}}]
  ]},
  // Arquero: hoja nueva (docs/skills-arquero.md). «Veneno» = escala con daño caótico.
  tirador: {name:'Arquero', hp:36, initiative:14, skills:[
    ['Flecha helada',2,8,3,4,'slow','❄',2,{element:'ice',value:1,slowBonus:{chance:25,value:2},casts:2,modifiable:true,perRank:1}],
    ['Flecha Flamígera',3,9,5,7,'damage','➵',1,{element:'fire',burnChance:0,area:'line',size:3,inLine:true,friendly:true,recoil:1,casts:1,modifiable:false}],
    ['Detonadora',2,8,3,5,'detonate','✺',1,{element:'fire',burnChance:0,detonate:[2,3],perTarget:1,casts:2,modifiable:true}],
    ['Flecha Repelente',3,6,2,4,'push','➶',1,{element:'physical',push:2,perTarget:1,casts:2,modifiable:false}],
    ['Ojo de águila',2,0,0,0,'reach','◉',0,{value:3,turns:2,los:false,casts:1,cooldown:3,modifiable:false,rangos:{2:{cost:1},3:{value:5,turns:3}}}],
    ['Flecha venenosa',2,8,1,4,'curse','☠',1,{element:'chaos',value:1,casts:2,modifiable:true}],
    ['Dardo pestilente',2,8,2,4,'corrode','✣',1,{element:'chaos',value:25,poison:2,perTarget:1,casts:2,modifiable:true,perRank:1}],
    ['Congelación prematura',4,8,4,6,'damage','✳',1,{element:'ice',area:'cross',size:1,freeze:true,casts:1,cooldown:1,modifiable:false}],
    ['Ramo helado',3,8,3,5,'damage','❆',1,{element:'ice',area:'cone',size:2,inLine:true,casts:1,modifiable:false,perRank:1}],
    ['Tramposa',4,8,5,8,'snare','⌗',1,{element:'ice',area:'cross',size:1,trigger:1,blast:3,freeze:true,casts:1,cooldown:4,modifiable:false}],
    ['Expansión de dominio',2,0,0,0,'domain','◎',0,{value:1,turns:2,los:false,casts:1,cooldown:3,modifiable:false,rangos:{2:{turns:3},3:{cost:1,value:2}}}],
    ['Contagio',5,8,5,7,'contagion','☣',1,{element:'chaos',value:2,feeble:25,poison:2,poisonTurns:2,spread:2,casts:1,cooldown:3,modifiable:true}],
    ['Trampita',2,4,3,5,'snare','▣',1,{element:'chaos',trigger:0,anyone:true,visible:true,poison:2,poisonTurns:2,slowChance:30,value:1,maxTraps:3,los:false,casts:1,modifiable:false}],
    ['Flecha Explosiva',3,7,5,7,'damage','✹',1,{element:'fire',burnChance:0,area:'circle',size:2,blastSight:true,casts:1,modifiable:true}],
    ['Flecha Rastreadora',4,8,6,8,'track','⌖',1,{element:'fire',burnChance:0,turns:2,casts:1,cooldown:3,modifiable:true}]
  ]},
  mistico: {name:'Paladín', hp:36, initiative:12, skills:[
    ['Luz ardiente',2,4,5,8,'damage','✦',0,{element:'magic',max:{range:1}}],
    ['Restaurar',2,5,6,10,'heal','✚',0,{max:{range:1}}],
    ['Sello de fragilidad',1,4,1,3,'expose','✷',0,{element:'magic',value:3,max:{value:2}}],
    ['Purificar',2,3,3,6,'cleanse','❖',0,{max:{range:2}}],
    ['Escudo sagrado',2,4,0,0,'shield','⛨',0,{value:8,max:{value:4}}],
    ['Celeridad divina',2,4,0,0,'haste','➝',0,{value:2,max:{range:2}}],
    ['Juicio',3,5,5,8,'blast','✹',2,{element:'fire',area:'cross',max:{crit:15}}],
    ['Alba radiante',3,4,8,12,'heal','✚',0,{area:'cross',max:{cost:-1}}]
  ]},
  // Mago (rework): tres hechizos de inicio. Daños base bajos a propósito: escalan con el daño mágico
  // y su elemento (el Misil, con mágico y físico). Cada rango suma +1.
  mago: {name:'Mago', hp:33, initiative:13, skills:[
    // Hoja del usuario (02-12-2026, docs/skills-mago.md). Poco alcance, buena área, sin defensas. Efectos de relleno.
    ['Témpano',2,6,2,4,'slow','❅',1,{element:'ice',value:1,slowChance:30,casts:2,perRank:1}],
    ['Chispa',2,6,2,5,'damage','ϟ',1,{element:'lightning',shock:20,casts:2}],
    ['Llamilla',2,6,3,6,'damage','✹',1,{element:'fire',burnChance:20,casts:2}],
    ['Misil mágico',2,5,2,4,'damage','✦',1,{element:'magic',inLine:true,casts:2,scales:['magic','physical'],perRank:2,max:{crit:10}}],
    ['Carga mágica',1,0,0,0,'arcane','✧',0,{value:15,max:3,casts:3,lateCooldown:2,los:false,modifiable:false,rangos:{2:{value:20},3:{value:25}}}],
    ['Escarcha',3,1,2,5,'slow','❄',1,{element:'ice',area:'wave',size:4,width:3,value:1,slowChance:50,casts:1,perRank:1,modifiable:false,max:{slowChance:25}}],
    ['Glaciación',4,5,4,6,'slow','✳',1,{element:'ice',area:'cross',size:2,value:1,slowChance:50,casts:1}],
    ['Invierno gélido',5,0,0,0,'storm','❆',0,{element:'ice',pct:[4,4],repeat:true,casts:1,cooldown:5,los:false,modifiable:false,rangos:{2:{pct:[5,5]},3:{pct:[6,6],cooldown:4}}}],
    ['Trueno',3,7,3,11,'damage','ϟ',1,{element:'lightning',casts:1}],
    ['Rayo en cadena',4,6,2,9,'damage','ϟ',1,{element:'lightning',bounce:{count:2,radius:3,pct:75,chain:true},casts:1,cooldown:1}],
    ['Tormenta',5,0,0,0,'storm','☈',0,{element:'lightning',pct:[4,8],casts:1,cooldown:5,los:false,modifiable:false,rangos:{2:{pct:[5,9]},3:{pct:[6,10],cooldown:4}}}],
    ['Bola de fuego',3,5,4,5,'blast','✹',2,{element:'fire',area:'cross',burnChance:20,casts:1,perRank:1,max:{burnChance:20}}],
    ['Meteorito',4,6,4,8,'blast','☄',1,{element:'fire',area:'circle',size:3,burnChance:60,casts:1,cooldown:1,modifiable:false}],
    ['Tierra quemada',5,6,8,10,'blast','♨',1,{element:'fire',area:'circle',size:2,scorch:2,burnChance:0,casts:1,cooldown:5,los:false,modifiable:false}]
  ]},
  sombra: {name:'Ninja', hp:35, initiative:15, skills:[
    // Hoja del usuario (29-11-2026, docs/skills-ninja.md). Puntos de combo (máx. 5), sangrado e invisibilidad.
    ['Viscerar',3,1,4,6,'damage','✧',1,{element:'physical',combo:{per:3,spend:true},bleed:true,casts:2,modifiable:false,max:{crit:15}}],
    ['Capa de invisibilidad',2,0,0,0,'cloak','◐',0,{turns:3,value:2,casts:1,cooldown:4,los:false,modifiable:false,rangos:{2:{cooldown:3},3:{value:3}}}],
    ['Paso Kinkou',2,6,0,0,'dash','↢',1,{teleport:true,kinkou:true,gainCombo:3,cooldown:1,modifiable:true}],
    ['Concentración',1,0,0,0,'focus','◎',0,{gainCombo:2,casts:1,modifiable:false,rangos:{2:{gainCombo:3},3:{casts:2}}}],
    ['Dagazo',3,1,2,4,'damage','⚔',1,{element:'physical',combo:{per:1},poison:2,bleed:true,casts:2,modifiable:false}],
    ['Shuriken',3,6,5,7,'damage','✧',1,{element:'physical',bleed:true,casts:2,modifiable:false,max:{crit:10}}],
    ['Danza de las hojas',4,0,4,6,'damage','❋',0,{element:'physical',area:'circle',size:2,bleed:true,refundOnKill:3,casts:3,los:false,modifiable:false,perRank:1}],
    ['Kunai voltaico',3,5,3,5,'damage','ϟ',1,{element:'lightning',bounce:{count:5,radius:2,pct:50},casts:2,modifiable:false}],
    ['Raikiri',2,1,2,4,'damage','ϟ',1,{element:'lightning',combo:{per:2.4,spend:true},casts:2,modifiable:false}],
    ['Impacto Trueno',3,4,3,4,'dash','ϟ',1,{element:'lightning',teleport:true,thunder:true,inLine:true,los:false,casts:2,freeRepeat:true,lateCooldown:2,modifiable:false}],
    ['Desarme',2,1,0,0,'disarm','✋',1,{value:40,casts:1,cooldown:2,modifiable:false,rangos:{2:{value:50},3:{value:60,range:2}}}],
    ['Golpe mortal',3,1,6,8,'damage','⚔',1,{element:'physical',lowHpBonus:75,casts:2,modifiable:false}],
    ['Golpe de gracia',2,1,4,6,'damage','⚔',1,{element:'physical',execute:15,executeBoss:10,casts:2,modifiable:false}],
    ['Bomba de humo',2,2,0,0,'smoke','☁',0,{area:'circle',size:2,turns:1,casts:1,modifiable:false,rangos:{2:{range:3},3:{size:3}}}],
    ['Huida magistral',3,1,5,7,'damage','⚔',1,{element:'physical',bleed:true,onKill:{invisible:1,mp:2},casts:1,modifiable:false}]
  ]}
};
/** Con cuántas habilidades empieza cada clase (el resto se aprende al subir de nivel). */
const startingSkills=3;
const skillRanks=id=>classes[id].skills.map((_,i)=>i<startingSkills?1:0);
const initialSkills=Object.fromEntries(Object.keys(classes).map(id=>[id,skillRanks(id)]));
export const skillOptions=skill=>skill?.[8]||{};
/** Bonificación de rango máximo, en texto. */
export function maxBonusText(skill){
  const bonus=skillOptions(skill).max||{};
  if(bonus.range)return '+'+bonus.range+' de alcance';
  if(bonus.modifiable)return 'el alcance pasa a ser modificable';
  if(bonus.crit)return '+'+bonus.crit+' % de crítico con esta habilidad';
  if(bonus.cost)return bonus.cost+' PA de coste';
  if(bonus.value)return '+'+bonus.value+' al efecto';
  if(bonus.push)return '+'+bonus.push+' casilla de empuje';
  if(bonus.size)return 'área o línea más grande (+'+bonus.size+')';
  if(bonus.burnChance)return '+'+bonus.burnChance+' % de probabilidad de quemar';
  if(bonus.slowChance)return '+'+bonus.slowChance+' % de probabilidad de ralentizar';
  if(bonus.casts)return '+'+bonus.casts+' lanzamiento por turno';
  return '';
}
export function skillFor(unit,index,preview=false){
  const base=classes[unit.classId]?.skills[index];
  const rank=unit.skillRanks?.[index]??initialSkills[unit.classId]?.[index]??0;
  if(!base||(!rank&&!preview))return null;
  const skill=[...base];
  const opts={...skillOptions(base)};
  skill[8]=opts;
  // Cada rango suma +1 de daño por PA que cuesta (2 PA → +2, 4 PA → +4); en las de área, la mitad (redondeando hacia
  // arriba), que ya golpean a varios. Antes era +2 fijo y las baratas de 2 PA escalaban de más.
  const perRank=opts.perRank??(isAreaDamage(base)?Math.ceil(base[1]/2):base[1]);
  const bonus=Math.round((rank-1)*perRank*(classes[unit.classId]?.rankBonus||1));
  if(rank>1&&skill[4]>0){skill[3]+=bonus;skill[4]+=bonus;}
  if(rank>1&&skill[5]==='dash')skill[2]+=rank-1;
  // Mejoras por nivel de las habilidades sin daño (Furia, Eclipse, Bomba de humo…): `rangos:{2:{…},3:{…}}` con los
  // valores que pasan a tener en ese nivel (se acumulan: el nivel 3 parte del 2). `cost` y `range` tocan la tupla.
  for(let r=2;r<=rank;r++){
    for(const [key,val] of Object.entries(opts.rangos?.[r]||{})){
      if(key==='cost')skill[1]=val;else if(key==='range')skill[2]=val;else opts[key]=val;
    }
  }
  // Cargas (Lanza cargada): +N de daño base por carga activa.
  const stacks=opts.stack?unit.stacks?.[base[0]]?.length||0:0;
  if(stacks){skill[3]+=stacks*opts.stack.value;skill[4]+=stacks*opts.stack.value;}
  // Ninja: +N de daño base por cada punto de combo que tenga (Viscerar, Dagazo, Raikiri).
  const combo=opts.combo?comboOf(unit):0;
  if(combo){const add=Math.round(combo*opts.combo.per);skill[3]+=add;skill[4]+=add;}
  if(rank>=3){
    const bonus=opts.max||{};
    if(bonus.range)skill[2]+=bonus.range;
    if(bonus.modifiable)opts.modifiable=true;
    if(bonus.crit)opts.crit=(opts.crit||0)+bonus.crit;
    if(bonus.cost)skill[1]=Math.max(1,skill[1]+bonus.cost);
    if(bonus.value)opts.value=(opts.value||0)+bonus.value;
    if(bonus.push){if(opts.push)opts.push+=bonus.push;if(opts.pull)opts.pull+=bonus.push;}
    if(bonus.size)opts.size=(opts.size||1)+bonus.size;
    if(bonus.burnChance)opts.burnChance=(opts.burnChance||0)+bonus.burnChance;
    if(bonus.slowChance)opts.slowChance=Math.min(100,(opts.slowChance||0)+bonus.slowChance);
    if(bonus.casts)opts.casts=(opts.casts||1)+bonus.casts;
  }
  return skill;
}
/** Tipos de daño. «Caótico» engloba venenos y magias oscuras. */
export const elements={physical:'Físico',magic:'Mágico',fire:'Fuego',ice:'Hielo',lightning:'Rayo',chaos:'Caótico'};
const damageKeys=Object.keys(elements);
/** Elementos propiamente dichos (los que suman a los hechizos además del daño mágico). */
const elementalKeys=['fire','ice','lightning','chaos'];
export function skillElement(unit,skill){
  const opts=skillOptions(skill);
  if(opts.element)return opts.element;
  if(skill[5]==='blast'||skill[6]==='✹')return 'fire';
  if(unit.classId==='mago'||unit.classId==='mistico')return 'magic';
  return 'physical';
}
/**
 * Escuela de una habilidad: «physical» (flechas, dagas, espadas, mazas…) o «magic» (hechizos).
 * Las de mago y paladín son mágicas; el resto, físicas (aunque tengan un elemento, como Detonadora).
 */
export function skillSchool(unit,skill){
  const opts=skillOptions(skill);
  if(opts.school)return opts.school;
  return unit.classId==='mago'||unit.classId==='mistico'?'magic':'physical';
}
/**
 * Bonus de daño de una habilidad:
 *  - sin elemento propio: solo el % de su escuela (físico o mágico);
 *  - con elemento (fuego, hielo, rayo o caótico): la media del % de su escuela y el de su elemento.
 */
/**
 * Daño al estilo Dofus:
 *   (tirada base + daño plano) × (1 + % de su escuela y elemento / 100)
 * % = el de su escuela, o la media de escuela y elemento si tiene uno (fuego, hielo, rayo o caótico).
 */
export const LEVEL_DAMAGE=8;
export function damagePercent(unit,skill){
  const stats=unit.stats||{};
  // Escalado propio de la habilidad (p. ej. el Misil mágico: mágico + físico).
  const scales=skillOptions(skill).scales;
  // Las bi-escalables usan la MEDIA de sus dos %: si sumaran, cada pieza con dos afijos les daría el doble
  // que a una mono-escalable (Punzón: solo físico) y estas se quedaban muy atrás.
  if(scales)return scales.reduce((sum,key)=>sum+(stats[key]||0),0)/scales.length;
  // Escuela (físico o mágico) + su elemento, si lo tiene: Escarcha = media de mágico y hielo.
  const element=skillElement(unit,skill);
  const school=skillSchool(unit,skill)==='physical'?stats.physical||0:stats.magic||0;
  return elementalKeys.includes(element)?(school+(stats[element]||0))/2:school;
}
/** Daño plano que se suma a la base (raro, de anillos y amuletos). */
export const flatDamage=unit=>unit.stats?.damage||0;
/** Daño de una tirada antes de armaduras y resistencias. */
export function scaledDamage(unit,skill,base,scale=1){
  const pe=passiveEffects(unit);
  const dealt=(pe.dealtAll||0)+(skillSchool(unit,skill)==='magic'?pe.dealtMagic||0:0);
  return Math.max(1,Math.floor((base+flatDamage(unit))*(1+damagePercent(unit,skill)/100)*(1+dealt/100)*furyBonus(unit)*scale));
}
/** Furia: +X % de daño final, multiplicado por (1 + % de fuego). Con +20 % de fuego, Furia 10 % da +12 %. */
export const furyBonus=unit=>unit?.effects?.fury?1+unit.effects.fury.value/100*(1+(unit.stats?.fire||0)/100):1;
/** Compatibilidad: cuánto añade el bonus a la media de la habilidad (para estimaciones). */
export function damageBonus(unit,skill){
  const average=(skill[3]+skill[4])/2;
  return scaledDamage(unit,skill,average)-average;
}
/** La armadura frena las habilidades físicas; los hechizos la atraviesan. */
/**
 * Tipo de daño de una habilidad. Las de arma (escuela física) con elemento hacen «physical:<elemento>»: les resta la
 * armadura Y les afecta la resistencia/debilidad de su elemento. Las mágicas, solo su elemento.
 */
const armorType=(unit,skill)=>{
  const element=skillElement(unit,skill);
  return skillSchool(unit,skill)==='physical'?(element&&element!=='physical'?'physical:'+element:'physical'):element;
};
export const modifiableRange=skill=>skillOptions(skill).modifiable??(skill[2]>1&&!['dash','swap'].includes(skill[5]));
/** Tipos de habilidad que se lanzan sobre aliados. */
export const supportKinds=['heal','cleanse','shield','haste','sprint','fury','eclipse','reach','domain','cloak','focus','arcane'];
/** Veneno de los héroes: daño base (2) que escala con el % de daño caótico de quien lo aplica. */
export const poisonValue=(unit,base=2)=>Math.max(1,Math.round(base*(1+(unit.stats?.chaos||0)/100)));
/** Sangrado (Ninja): como el veneno, pero escala con el % de daño físico. No lo frenan armadura ni resistencias. */
export const bleedValue=(unit,base=2)=>Math.max(1,Math.round(base*(1+(unit.stats?.physical||0)/100)));
/** Puntos de combo del Ninja (máximo 5); se guardan entre turnos y se pierden al acabar el combate. */
export const COMBO_MAX=5;
export const comboOf=unit=>unit?.effects?.combo?.value||0;
function addCombo(s,unit,amount){
  const value=Math.min(COMBO_MAX,comboOf(unit)+amount);
  unit.effects.combo={value,turns:999};
  emit(s,{kind:'buff',tone:'fury',unit:unit.id,pos:unit.pos,text:'Combo '+value});
  logState(s,unit,'combo',value);
}
/**
 * Invisibilidad: los enemigos no pueden elegirlo como objetivo (las áreas sí le alcanzan).
 * Por la Capa / Huida magistral (estado «invisible») o por estar dentro de una Bomba de humo.
 */
export const hiddenUnit=(s,u)=>!u.enemy&&(!!u.effects?.invisible||!!s.smokes?.some(z=>z.cells.includes(u.pos)));
function makeInvisible(s,unit,turns){
  effect(unit,'invisible',1,turns);
  emit(s,{kind:'buff',tone:'blind',unit:unit.id,pos:unit.pos,text:'Invisible'});
  logState(s,unit,'invisible');
}
/** Coste en PA de una habilidad ahora mismo: Impacto Trueno sale gratis la segunda vez del turno. */
export const skillCost=(s,unit,skill)=>skillOptions(skill).freeRepeat&&(s.casts?.[unit.id+':'+skill[0]]||0)>=1?0:skill[1];
/** Alcance extra para hechizos de alcance modificable: equipo + Ojo de águila. */
export const reachBonus=unit=>(unit.stats?.reach||0)+(unit.effects?.reach?.value||0);
/** ¿Se apunta a una casilla (área, teletransporte) en lugar de a una unidad? */
export const castsOnCell=skill=>!!skillOptions(skill).area||['dash','blast','snare','smoke','storm'].includes(skill[5]);
/** Tipos de objeto de equipo (el talismán ya no existe). */
export const slots = {weapon:'Arma',helmet:'Casco',armor:'Peto',gloves:'Guantes',belt:'Cinturón',boots:'Botas',ring:'Anillo',amulet:'Amuleto'};
/** Ranuras del personaje: como el tipo de objeto, pero con dos anillos. */
export const equipSlots = {weapon:'Arma',helmet:'Casco',amulet:'Amuleto',armor:'Peto',gloves:'Guantes',belt:'Cinturón',ring:'Anillo I',ring2:'Anillo II',boots:'Botas'};
/** Tipo de objeto que admite cada ranura. */
export const slotKind = key=>key==='ring2'?'ring':key;
/** Ranura donde se pone un objeto: los anillos van al primer hueco libre (o a la ranura pedida). */
export function equipTarget(p,item,wanted){
  if(item.slot!=='ring')return item.slot;
  if(wanted==='ring'||wanted==='ring2')return wanted;
  return !p.equipment.ring?'ring':!p.equipment.ring2?'ring2':'ring';
}
export const statNames = {...Object.fromEntries(Object.entries(elements).map(([key,name])=>[key,'Daño '+name.toLowerCase()])),
  vitality:'Vida',reach:'Alcance',ward:'Armadura',critical:'Crítico',movement:'PM',action:'PA',
  leech:'Vampirismo',damage:'Daño (todos los tipos)'};
/** Estadísticas que se expresan en %: el daño por tipo, el crítico y el vampirismo (la armadura va en puntos). */
export const percentStats=new Set([...Object.keys(elements),'critical','leech']);
export const rarities = ['Normal','Poco común','Raro','Legendario'];
/** Arma de cada clase: cada héroe solo puede equiparse la suya. */
export const classWeapons = {guardia:'Lanza',tirador:'Arco',mago:'Báculo',mistico:'Maza',sombra:'Dagas'};
/** Tipo de objeto de cada hueco (las armas, según la clase). */
const gearTypes = {helmet:'Yelmo',armor:'Coraza',gloves:'Guantes',belt:'Cinturón',boots:'Botas',ring:'Anillo',amulet:'Amuleto'};
/** Material según la rareza (Normal, Poco común, Raro, Legendario). */
export const materials = {
  weapon:['madera','bronce','hierro','acero'],
  armor:['cuero','bronce','hierro','acero'],     // yelmo, coraza, guantes, cinturón y botas
  jewel:['hueso','cobre','plata','oro']          // anillo y amuleto
};
const materialSet=slot=>slot==='weapon'?'weapon':slot==='ring'||slot==='amulet'?'jewel':'armor';
/** Nombre base de un objeto: tipo + material de su rareza («Yelmo de bronce», «Lanza de acero»). */
export function gearBase(slot,grade,weaponClass){
  const type=slot==='weapon'?classWeapons[weaponClass]:gearTypes[slot];
  return type+' de '+materials[materialSet(slot)][grade];
}
/**
 * Nombre de un objeto normal, poco común o legendario: tipo + material + su primer prefijo
 * («Arco de acero celestial»). Sin sufijo, para que no salga tan largo; los afijos se ven en la lista.
 */
export function gearName(base,affixes=[]){
  const prefix=affixes.find(m=>m.type==='prefix')?.label;
  return [base,prefix?.toLowerCase()].filter(Boolean).join(' ');
}
/** Clases presentes en la partida: solo caen armas de ellas (en solitario, solo la del jugador). */
const partyClasses=s=>{
  const found=[...new Set((s.players||[]).map(p=>p.classId).filter(id=>Object.hasOwn(classWeapons,id)))];
  return found.length?found:Object.keys(classWeapons);
};
/** ¿Puede este héroe equiparse el objeto? (las armas son de una clase). */
export const canWield=(p,item)=>item?.slot!=='weapon'||!item.weaponClass||item.weaponClass===p.classId;
/**
 * Un arma que llega a un héroe de otra clase (botín, compra, regalo) se convierte en la suya:
 * mismo material, rareza, afijos y gemas; solo cambia el tipo (báculo de hierro → arco de hierro).
 */
export function adoptWeapon(p,item){
  if(item?.kind!=='gear'||item.slot!=='weapon'||!Object.hasOwn(classWeapons,p.classId)||item.weaponClass===p.classId)return item;
  const oldBase=item.base;
  item.weaponClass=p.classId;
  item.base=gearBase('weapon',item.grade,p.classId);
  if(item.grade!==2&&oldBase&&item.name?.startsWith(oldBase))item.name=item.base+item.name.slice(oldBase.length);
  return item;
}
/** Armas antiguas (antes de las armas por clase) → clase que las lleva ahora. */
const legacyWeapons={'Arco de tejo':'tirador','Sable de cobre':'sombra','Cetro de ónice':'mago','Lanza de vigía':'guardia'};
/**
 * Convierte un objeto del sistema antiguo (bases con nombre propio) al nuevo: arma de clase y
 * nombre con el material de su rareza. Los raros y legendarios conservan su nombre propio.
 */
function migrateGear(item){
  if(!item||item.kind!=='gear'||item.material)return item;
  if(item.slot==='weapon'&&!item.weaponClass)item.weaponClass=legacyWeapons[item.base]||'guardia';
  const oldBase=item.base;
  item.base=gearBase(item.slot,item.grade,item.weaponClass);
  item.material=materials[materialSet(item.slot)][item.grade];
  if(item.grade<2&&oldBase&&item.name?.startsWith(oldBase))item.name=item.base+item.name.slice(oldBase.length);
  if(item.grade!==2)item.name=gearName(item.base,item.affixes);   // legendarios: sin nombre propio
  return item;
}
/** Pasa todo el equipo de una partida al sistema nuevo (una vez) y desequipa las armas de otra clase. */
function migrateState(s){
  if(s.gearVersion===4)return;
  s.gearVersion=4;
  const all=[...(s.stock||[]),...Object.values(s.offers||{}).flat()];
  for(const p of s.players||[]){
    all.push(...(p.bag||[]),...Object.values(p.equipment||{}));
  }
  all.forEach(migrateGear);
  // Nombres cortos (sin sufijo) para todo lo que no es raro.
  for(const item of all)if(item?.kind==='gear'&&item.grade!==2&&item.base)item.name=gearName(item.base,item.affixes||[]);
  // El arma del Mago pasó de «Cetro» a «Báculo».
  for(const item of all)if(item?.slot==='weapon'&&item.base?.startsWith('Cetro de ')){
    const old=item.base;item.base='Báculo'+old.slice(5);
    if(item.name?.startsWith(old))item.name=item.base+item.name.slice(old.length);
  }
  // Cada arma pasa a ser de la clase de quien la lleva.
  for(const p of s.players||[])for(const item of [...(p.bag||[]),...Object.values(p.equipment||{})])adoptWeapon(p,item);
}
/**
 * Modificadores al estilo Diablo 2 / Path of Exile.
 * Afijos (prefijos, delante del nombre) y sufijos ("del…"). Cada tier tiene
 * un nivel mínimo de objeto (ilvl), un rango de valores, un nombre y un peso.
 */
export const affixes={
  prefix:{
    physical:[[1,4,6,'Cortante'],[2,6,9,'Brutal'],[3,9,13,'Implacable'],[5,13,17,'Feroz'],[7,17,22,'Letal'],[11,22,28,'Devastador'],[16,28,35,'Aniquilador'],[21,35,44,'Apocalíptico']],
    fire:[[1,4,6,'Humeante'],[2,6,9,'Ardiente'],[3,9,13,'Candente'],[5,13,17,'Infernal'],[7,17,22,'Calcinante'],[11,22,28,'Volcánico'],[16,28,35,'Solar'],[21,35,44,'Primordial']],
    ice:[[1,4,6,'Invernal'],[2,6,9,'Polar'],[3,9,13,'Glacial'],[5,13,17,'Boreal'],[7,17,22,'Hiemal'],[11,22,28,'Ártico'],[16,28,35,'Perpetuo'],[21,35,44,'Absoluto']],
    magic:[[1,4,6,'Brillante'],[2,6,9,'Estelar'],[3,9,13,'Astral'],[5,13,17,'Celestial'],[7,17,22,'Sideral'],[11,22,28,'Cósmico'],[16,28,35,'Divino'],[21,35,44,'Infinito']],
    lightning:[[1,4,6,'Chispeante'],[2,6,9,'Eléctrico'],[3,9,13,'Crepitante'],[5,13,17,'Tormentoso'],[7,17,22,'Fulminante'],[11,22,28,'Tronante'],[16,28,35,'Huracanado'],[21,35,44,'del Trueno Eterno']],
    chaos:[[1,4,6,'Lúgubre'],[2,6,9,'Sepulcral'],[3,9,13,'Umbral'],[5,13,17,'Abisal'],[7,17,22,'Espectral'],[11,22,28,'Abismal'],[16,28,35,'Insondable'],[21,35,44,'Primigenio']],
    // Armadura en puntos (siempre pares): cada 2 puntos, −1 de daño físico por golpe.
    ward:[[1,2,2,'Firme'],[3,2,4,'Resistente'],[5,4,4,'Inquebrantable'],[7,4,6,'Impenetrable'],[13,6,6,'Colosal'],[19,6,8,'Inmortal']],
    // Daño plano pequeño (se suma a la base de cualquier habilidad). Raro: solo anillos y amuletos.
    damage:[[1,1,1,'Afilado'],[9,2,2,'Templado'],[17,3,3,'Magistral']]
  },
  suffix:{
    vitality:[[1,3,5,'del Zorro'],[2,5,8,'del Oso'],[3,8,12,'de la Ballena'],[5,12,16,'del Coloso'],[7,16,22,'del Titán'],[11,22,30,'del Leviatán'],[16,30,40,'del Behemot'],[21,40,52,'de los Dioses']],
    critical:[[1,1,2,'del Halcón'],[2,2,3,'del Cazador'],[4,3,4,'del Asesino'],[6,4,5,'del Verdugo'],[11,5,6,'de la Carnicería'],[17,6,8,'del Apocalipsis']],
    reach:[[3,1,1,'del Vigía'],[9,2,2,'del Horizonte']],
    movement:[[1,1,1,'de la Liebre'],[7,2,2,'del Viento']],
    action:[[3,1,1,'del Erudito']],
    // Vampirismo «omni»: cada golpe que haga daño cura su %, con mínimo de 1 PV (cualquier tipo). Solo en armas.
    leech:[[2,1,1,'del Murciélago'],[6,2,2,'de la Sanguijuela'],[11,3,3,'del Vampiro'],[16,4,4,'del Strigoi'],[21,5,5,'del Nosferatu']]
  }
};
const elementsAll=['physical','magic','fire','ice','lightning','chaos'];
/**
 * Qué puede salir en cada pieza:
 * - Daño (prefijos elementales y físico): solo en armas, anillos y amuletos.
 * - Armadura: solo en casco, guantes, botas y peto.
 * - Las armas nunca llevan armadura ni vida.
 */
const slotAffixes={
  weapon:{prefix:elementsAll,suffix:['critical','action','leech']},
  helmet:{prefix:['ward'],suffix:['vitality','critical','reach']},
  armor:{prefix:['ward'],suffix:['vitality','critical']},
  gloves:{prefix:['ward'],suffix:['critical','vitality']},
  belt:{prefix:[],suffix:['vitality','critical']},
  boots:{prefix:['ward'],suffix:['movement','vitality']},
  ring:{prefix:[...elementsAll,'damage'],suffix:['critical','vitality']},
  amulet:{prefix:[...elementsAll,'damage'],suffix:['action','vitality','critical']},
  charm:{prefix:elementsAll,suffix:['critical','vitality']}   // solo para talismanes antiguos
};
const rareFirst=['Lamento','Colmillo','Susurro','Ruina','Presagio','Garra','Aullido','Eco','Lamento','Fauces','Maldición','Grito'];
const rareSecond=['sombrío','de hueso','carmesí','del ocaso','funesto','de la cripta','errante','voraz','silente','de ceniza','eterno','roto'];
const legendaryNames=['La Última Brasa','Juramento del Umbral','El Ojo Insomne','Lágrima de Tusi','Promesa Rota','Corona del Rey Caído',
  'Fauces del Abismo','Canción de Ceniza','El Vigía Eterno','Pacto de Sangre','Aliento del Oráculo','Silencio del Osario'];
/**
 * Gemas (al estilo de Diablo II): cada tipo da un stat y su calidad sube con el nivel del objeto.
 * Calidades: dañada, astillada, completa, impecable y excelente.
 */
export const gemQualities=[
  {name:['dañado','dañada'],ilvl:1},{name:['astillado','astillada'],ilvl:5},{name:['completo','completa'],ilvl:10},
  {name:['impecable','impecable'],ilvl:15},{name:['excelente','excelente'],ilvl:21}
];
export const gems={
  ruby:{name:'Rubí',female:false,stat:'vitality',values:[5,10,16,23,32],colors:['#c8213a','#ff8a9a','#6e0f22']},
  garnet:{name:'Granate',female:false,stat:'fire',values:[4,8,12,16,22],colors:['#d4561e','#ffb27a','#7a2a10']},
  sapphire:{name:'Zafiro',female:false,stat:'ice',values:[4,8,12,16,22],colors:['#2a5fd0','#9cc4ff','#122e70']},
  topaz:{name:'Topacio',female:false,stat:'lightning',values:[4,8,12,16,22],colors:['#e3b422','#fff1a0','#7a5a0e']},
  amethyst:{name:'Amatista',female:true,stat:'magic',values:[4,8,12,16,22],colors:['#8a4fd8','#dcb8ff','#43206e']},
  emerald:{name:'Esmeralda',female:true,stat:'chaos',values:[4,8,12,16,22],colors:['#1f9d55','#8ff0b4','#0c4d28']},
  onyx:{name:'Ónice',female:false,stat:'physical',values:[4,8,12,16,22],colors:['#4a4a55','#b7b7c4','#16161c']},
  diamond:{name:'Diamante',female:false,stat:'ward',values:[2,4,6,8,10],colors:['#cfe6ef','#ffffff','#7b98a6']},
  tigereye:{name:'Ojo de tigre',female:false,stat:'critical',values:[1,2,3,4,5],colors:['#b9782a','#ffd28a','#5a3510']}
};
/** Calidad de gema (0–4) para un nivel de objeto. */
export const gemQuality=ilvl=>gemQualities.reduce((q,info,i)=>ilvl>=info.ilvl?i:q,0);
export function makeGem(id,type,quality){
  const gem=gems[type],q=Math.max(0,Math.min(gemQualities.length-1,quality));
  return {id,name:gem.name+' '+gemQualities[q].name[gem.female?1:0],kind:'rune',gem:type,quality:q,ilvl:gemQualities[q].ilvl,
    price:6+5*q,stats:{[gem.stat]:gem.values[q]}};
}
const pick = (values,rng) => values[Math.floor(rng()*values.length)];
const roll = (low,high,rng) => low+Math.floor(rng()*(high-low+1));
/** Valor de un modificador: la armadura sale siempre par. */
const rollStat=(stat,low,high,rng)=>stat==='ward'?low+2*Math.floor(rng()*(Math.floor((high-low)/2)+1)):roll(low,high,rng);
const randomSeed = rng => (rng()*4294967296)>>>0;
/** Generador del mapa (mulberry32): semillas cercanas dan salas muy distintas. */
function floorRandom(seed) {
  return () => {
    seed=(seed+0x6D2B79F5)>>>0;
    let t=seed;
    t=Math.imul(t^(t>>>15),t|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
/** Elige con pesos: [[valor,peso],...]. */
function weighted(entries,rng){
  const total=entries.reduce((sum,[,w])=>sum+w,0);
  let r=rng()*total;
  for(const [value,w] of entries){if((r-=w)<0)return value;}
  return entries.at(-1)[0];
}
const tierWeights=[100,45,22,11,5,3,2,1];
/**
 * Tier de un modificador: solo los que el ilvl permite. Un tier recién
 * desbloqueado es raro; con cada nivel por encima de su mínimo, los tiers
 * antiguos pierden peso y los altos se vuelven proporcionalmente más comunes.
 */
function rollTier(tiers,ilvl,rng){
  const options=tiers.map((tier,i)=>[i,tier[0]<=ilvl?tierWeights[i]*Math.pow(.62,ilvl-tier[0]):0]).filter(([,w])=>w>0);
  return weighted(options,rng);
}
/** Rareza según el nivel del objeto y la suerte extra (élite, eventos). */
function rollRarity(ilvl,bonus,rng,minGrade=0){
  // Raros y legendarios algo más escasos (~25 % menos que antes).
  const weights=[60,30,6+ilvl*1.65,.7+ilvl*.8].map((w,i)=>i<minGrade?0:w*(i>=2?1+bonus*3:1));
  return weighted(weights.map((w,i)=>[i,w]),rng);
}
export const itemLevel=(s,extra=0)=>Math.max(1,s.floor+extra);
/** Runas engarzadas en un objeto (los objetos antiguos tenían una sola en «socket»). */
export function runesOf(item){return item?.runes||(item?.socket?[item.socket]:[]);}
/** Huecos de runa de un objeto (antiguos: 1). */
export function socketsOf(item){return item?.sockets??1;}
export const MAX_SOCKETS=2;
/** Huecos al generar: 0, 1 o 2 (este último raro); los objetos mejores traen más a menudo. */
function rollSockets(grade,rng){
  const table=[[70,27,3],[55,38,7],[42,47,11],[28,54,18]][grade];
  return weighted(table.map((w,i)=>[i,w]),rng);
}
/**
 * Legendarios: muy de vez en cuando un afijo «ascendido» sale con tiers de niveles superiores
 * a los del objeto (aunque sea de nivel bajo).
 */
function tierLevel(grade,level,rng){
  return grade===3&&rng()<.03?level+4+Math.floor(rng()*9):level;
}
/** Afijos (prefijos) y sufijos que puede llevar un objeto concreto. */
function affixPool(slot,base){
  return {prefix:[...slotAffixes[slot].prefix],suffix:slotAffixes[slot].suffix.filter(stat=>stat!=='action'||slot==='amulet'||slot==='weapon')};
}
/**
 * Si una pieza tiene pocos prefijos o sufijos posibles (p. ej. un casco no tiene prefijos),
 * los huecos que no se pueden llenar pasan al otro tipo.
 */
function balanceCounts([pre,suf],pool,level){
  const room=type=>pool[type].filter(stat=>affixes[type][stat].some(tier=>tier[0]<=level)).length;
  // Como mucho 2 prefijos y 2 sufijos.
  const maxPre=Math.min(2,room('prefix')),maxSuf=Math.min(2,room('suffix'));
  let p=Math.min(pre,maxPre),q=Math.min(suf,maxSuf),spare=pre+suf-p-q;
  while(spare>0&&(p<maxPre||q<maxSuf)){if(q<maxSuf)q++;else p++;spare--;}
  return [p,q];
}
/** Tira un modificador nuevo de un tipo, evitando los stats que ya lleva. */
function rollMod(type,slot,base,level,taken,rng,grade=0){
  const available=affixPool(slot,base)[type].filter(stat=>!taken.includes(stat)&&affixes[type][stat].some(tier=>tier[0]<=level));
  if(!available.length)return null;
  const stat=pick(available,rng);
  const reach=tierLevel(grade,level,rng);
  const tierIndex=rollTier(affixes[type][stat],reach,rng);
  const [,low,high,label]=affixes[type][stat][tierIndex];
  return {type,stat,tier:tierIndex+1,tiers:affixes[type][stat].length,value:rollStat(stat,low,high,rng),label,...(affixes[type][stat][tierIndex][0]>level?{ascended:true}:{})};
}
/** Recalcula stats, nombre y precio de un objeto a partir de sus modificadores. */
function refreshItem(item,rng,wasGrade=item.grade){
  const stats={};
  for(const mod of item.affixes)stats[mod.stat]=(stats[mod.stat]||0)+mod.value;
  item.stats=stats;
  item.rarity=rarities[item.grade];
  // El material sigue a la rareza: al mejorarla en la forja, el bronce pasa a hierro, etc.
  migrateGear(item);
  item.base=gearBase(item.slot,item.grade,item.weaponClass);
  item.material=materials[materialSet(item.slot)][item.grade];
  const prefix=item.affixes.find(m=>m.type==='prefix')?.label;
  const suffix=item.affixes.find(m=>m.type==='suffix')?.label;
  // Normales y poco comunes se llaman por sus afijos; raros y legendarios conservan su nombre (uno nuevo al subir de grado).
  // Por ahora los legendarios también se llaman por su tipo, material y afijos (sin nombre propio).
  if(item.grade!==2)item.name=gearName(item.base,item.affixes);
  else if(item.grade!==wasGrade)item.name=pick(rareFirst,rng)+' '+pick(rareSecond,rng);
  item.price=5+item.grade*8+item.affixes.reduce((sum,m)=>sum+m.tier*2,0)+item.ilvl+socketsOf(item)*4;
  return item;
}
export function rollItem(s,rng,{bonus=0,gear=false,ilvl,minGrade=0,maxGrade=3}={}) {
  const itemId = ++s.itemId;
  const level=ilvl??itemLevel(s);
  // Gemas: no en los 2 primeros pisos (aún no hay equipo con engarces donde ponerlas).
  if (!gear&&!minGrade&&(s.floor||1)>2&&rng()<.22) {
    // A veces sale una calidad por debajo de la que toca por nivel.
    const quality=Math.max(0,gemQuality(level)-(rng()<.3?1:0));
    return makeGem(itemId,pick(Object.keys(gems),rng),quality);
  }
  const slot=pick(Object.keys(slots),rng);
  const grade=Math.min(maxGrade,rollRarity(level,bonus,rng,minGrade));
  // Armas: solo de las clases que hay en el grupo.
  const weaponClass=slot==='weapon'?pick(partyClasses(s),rng):undefined;
  const base=gearBase(slot,grade,weaponClass);
  const pool=affixPool(slot,base);
  const counts=balanceCounts([rng()<.5?[1,0]:[0,1],[1,1],rng()<.5?[2,1]:[1,2],[2,2]][grade],pool,level);
  const mods=[];
  for(const [type,count] of [['prefix',counts[0]],['suffix',counts[1]]]){
    for(let i=0;i<count;i++){
      const available=pool[type].filter(stat=>affixes[type][stat].some(tier=>tier[0]<=level));
      if(!available.length)break;
      const stat=pick(available,rng);
      pool[type].splice(pool[type].indexOf(stat),1);
      const tierIndex=rollTier(affixes[type][stat],tierLevel(grade,level,rng),rng);
      const [,low,high,label]=affixes[type][stat][tierIndex];
      mods.push({type,stat,tier:tierIndex+1,tiers:affixes[type][stat].length,value:rollStat(stat,low,high,rng),label,...(affixes[type][stat][tierIndex][0]>level?{ascended:true}:{})});
    }
  }
  const stats={};
  for(const mod of mods)stats[mod.stat]=(stats[mod.stat]||0)+mod.value;
  const prefix=mods.find(m=>m.type==='prefix')?.label;
  const suffix=mods.find(m=>m.type==='suffix')?.label;
  const name=grade===2?pick(rareFirst,rng)+' '+pick(rareSecond,rng):
    gearName(base,mods);
  const price=5+grade*8+mods.reduce((sum,m)=>sum+m.tier*2,0)+level;
  const sockets=rollSockets(grade,rng);
  return {id:itemId,name,base,material:materials[materialSet(slot)][grade],...(weaponClass?{weaponClass}:{}),kind:'gear',slot,rarity:rarities[grade],grade,ilvl:level,affixes:mods,stats,price:price+sockets*4,sockets,runes:[]};
}
// ───────────── Forja ─────────────
/** Operaciones de la forja y su multiplicador de precio. */
export const forgeModes={
  reroll:{name:'Re-tirar todo',text:'Vuelve a tirar todos sus PREFIJOS y SUFIJOS (misma rareza y nivel).',factor:1},
  prefix:{name:'Re-tirar prefijos',text:'Vuelve a tirar solo los PREFIJOS; los sufijos se quedan igual.',factor:1.35},
  suffix:{name:'Re-tirar sufijos',text:'Vuelve a tirar solo los SUFIJOS; los prefijos se quedan igual.',factor:1.35},
  upgrade:{name:'Mejorar rareza',text:'Sube un grado de rareza y añade el prefijo o sufijo que le corresponde.',factor:2.6},
  socket:{name:'Añadir hueco',text:'Abre un hueco más para gemas (máximo 2).',factor:1.8},
  polish:{name:'Pulir',text:'Sube un tier un PREFIJO o SUFIJO al azar (de los que aún pueden mejorar).',factor:1.6}
};
/** Modificadores de un objeto que todavía pueden subir de tier. */
// Como mucho hasta tiers de 6 niveles por encima del objeto (no se puede llevar un objeto de nivel 1 al tier máximo).
export const polishable=item=>(item?.affixes||[]).filter(mod=>{
  const tiers=affixes[mod.type]?.[mod.stat];
  return tiers&&mod.tier<tiers.length&&tiers[mod.tier][0]<=(item.ilvl||1)+6;
});
/** Precio de una operación de forja: crece con el nivel y la rareza del objeto. */
export function forgeCost(item,mode,hero=null){
  const base=12+item.ilvl*3+item.grade*10;
  // Mejorar rareza: subir un objeto normal es barato; cada grado siguiente cuesta bastante más.
  const avgTier=item.affixes?.length?item.affixes.reduce((sum,m)=>sum+m.tier,0)/item.affixes.length:1;
  const factor=mode==='upgrade'?[1.1,2.2,3.2][item.grade]??3.2:mode==='polish'?1.2+.3*avgTier:forgeModes[mode]?.factor||1;
  // Amigo del herrero: descuento del héroe que paga.
  return Math.round(base*factor*(1-(passiveEffects(hero).forgeDiscount||0)/100));
}
/** ¿Se puede hacer esta operación sobre este objeto? Devuelve el motivo si no. */
export function forgeBlock(item,mode){
  if(!item||item.kind!=='gear')return 'Solo se forja equipo.';
  if(mode==='upgrade'&&item.grade>=3)return 'Ya es legendario.';
  if(mode==='socket'&&socketsOf(item)>=MAX_SOCKETS)return 'Ya tiene el máximo de huecos ('+MAX_SOCKETS+').';
  if(mode==='prefix'&&!item.affixes.some(m=>m.type==='prefix'))return 'No tiene prefijos.';
  if(mode==='suffix'&&!item.affixes.some(m=>m.type==='suffix'))return 'No tiene sufijos.';
  if(mode==='polish'&&!polishable(item).length)return 'Todos sus modificadores ya están en su tier máximo.';
  return null;
}
/** Aplica una operación de forja. En «Pulir», deja en info qué modificador cambió y cómo (para el registro). */
function forgeItem(item,mode,rng,info={}){
  const level=item.ilvl,wasGrade=item.grade;
  const reroll=type=>{
    const count=item.affixes.filter(m=>m.type===type).length;
    const kept=item.affixes.filter(m=>m.type!==type);
    const taken=kept.map(m=>m.stat),fresh=[];
    for(let i=0;i<count;i++){const mod=rollMod(type,item.slot,item.base,level,[...taken,...fresh.map(m=>m.stat)],rng,item.grade);if(mod)fresh.push(mod);}
    item.affixes=[...kept,...fresh].sort((a,b)=>a.type===b.type?0:a.type==='prefix'?-1:1);
  };
  if(mode==='socket'){
    item.runes=runesOf(item);delete item.socket;
    item.sockets=Math.min(MAX_SOCKETS,socketsOf(item)+1);
    item.price+=4;
    return item;
  }
  if(mode==='polish'){
    // Pulir: un modificador al azar sube un tier y vuelve a tirar su valor en el rango nuevo. Siempre mejora:
    // como los rangos de tiers vecinos se tocan (y hay objetos de antes con valores viejos), si la tirada no
    // supera el valor que tenía, sube al menos un paso (2 en la armadura, que va en pares).
    const mod=pick(polishable(item),rng);
    const tiers=affixes[mod.type][mod.stat];
    const [need,low,high,label]=tiers[mod.tier];
    const from=mod.value;
    mod.tier++;mod.value=Math.max(rollStat(mod.stat,low,high,rng),from+(mod.stat==='ward'?2:1));mod.label=label;
    if(need>level)mod.ascended=true;
    Object.assign(info,{stat:mod.stat,from,to:mod.value});
  }
  else if(mode==='reroll'){reroll('prefix');reroll('suffix');}
  else if(mode==='prefix')reroll('prefix');
  else if(mode==='suffix')reroll('suffix');
  else if(mode==='upgrade'){
    // Grados: normal 1 mod, poco común 1+1, raro 2+1 (o 1+2), legendario 2+2.
    const count=type=>item.affixes.filter(m=>m.type===type).length;
    item.grade++;
    const types=['prefix','suffix'].filter(type=>count(type)<(item.grade===1?1:2));
    const order=types.sort((a,b)=>count(a)-count(b)||rng()-.5);
    // Si la pieza no admite más de ese tipo (p. ej. un casco no tiene prefijos), se prueba con el otro.
    const fallback=['prefix','suffix'].filter(type=>!order.includes(type)&&count(type)<2);
    for(const type of [...order,...fallback]){
      const mod=rollMod(type,item.slot,item.base,level,item.affixes.map(m=>m.stat),rng,item.grade);
      if(mod){item.affixes.push(mod);break;}
    }
    item.affixes.sort((a,b)=>a.type===b.type?0:a.type==='prefix'?-1:1);
  }
  return refreshItem(item,rng,wasGrade);
}
function startForge(s){
  s.floor++;
  for(const p of s.players)p.level=s.floor;
  s.phase='forge';
  s.vote=null;
  s.event=null;
  s.ready=[];
  noTimer(s);
  note(s,'Piso '+s.floor+' · Forja del herrero.');
}
const legacyStat={arcane:'magic',shadow:'chaos'};
/** Estadísticas de un héroe a partir de su equipo, su pasiva y su nivel (también fuera de combate). */
export function heroStats(p,level=p.level||1){
  const stats=sumStats(p.equipment);
  // Cada nivel: +8 % de daño de todos los tipos (la Valkyria, +10 %: `levelDamage` de su clase).
  for(const key of damageKeys)stats[key]+=(classes[p.classId]?.levelDamage??LEVEL_DAMAGE)*(level-1);
  // Pasiva del mazo.
  const pe=passiveEffects(p);
  stats.critical+=pe.critical||0;stats.ward+=pe.ward||0;stats.reach+=pe.reach||0;stats.movement+=pe.movement||0;stats.action+=pe.action||0;
  // Bendiciones (o maldiciones) permanentes de los eventos.
  const b=p.boons||{};
  for(const key of damageKeys)stats[key]+=5*(b.power||0);   // cada punto de «poder»: +5 % de daño
  stats.vitality+=b.vitality||0;stats.critical+=b.critical||0;stats.ward+=2*(b.ward||0);
  const max=Math.max(1,Math.round((classes[p.classId].hp+stats.vitality+(level-1)*4)*(1+(pe.maxHpPct||0)/100)));
  return {stats,max,initiative:classes[p.classId].initiative};
}
function sumStats(equipment) {
  const totals=Object.fromEntries(Object.keys(statNames).map(key=>[key,0]));
  for (const gear of Object.values(equipment)) {
    for (const stats of [gear.stats,...runesOf(gear).map(r=>r.stats||{})]) {
      for (const [raw,value] of Object.entries(stats)){
        const key=legacyStat[raw]||raw;
        if(!Object.hasOwn(totals,key))continue;
        if(key==='movement'&&gear.slot!=='boots')continue;
        if(key==='reach'&&gear.slot!=='helmet')continue;
        if(key==='action'&&gear.slot!=='amulet'&&gear.slot!=='weapon')continue;
        totals[key]+=value;
      }
    }
  }
  return totals;
}
export function create() {
  return {phase:'lobby', floor:0, rounds:0, width:12,height:8,players:[],units:[],walls:[],voids:[],glyphs:[],
    water:[],traps:[],log:[],logSeq:0,events:[],seq:0,itemId:0,turn:0,deadline:0,turnStarted:0,picks:[],offers:{},stock:[],training:false,
    route:null,node:null,vote:null,event:null,pending:{},mods:{},ready:[]};
}
const alive = unit => unit.hp>0;
const fail = message => {throw new Error(message);};
// ───────────── Registro del combate ─────────────
/**
 * s.log guarda las últimas entradas en orden (la más nueva, al final). Van cortas porque viajan con cada cambio de la
 * sala; el cliente junta las que recibe y hace el historial largo.
 * - Aviso suelto: {i:número, x:texto, f:1 si abre o cierra un piso}.
 * - Acción: {i, r:ronda, a:quién, k:habilidad, e:elemento, l:[filas]}. Cada fila es un afectado {u:quién, p:[partes]} o un texto {x}.
 * «Quién» es [nombre, bando, id]; bando 0 héroe, 1 enemigo, 2 causa sin dueño (trampa, veneno, nube…).
 * Las partes son cortas y el cliente les pone icono, color y texto: {d:daño, e:elemento si no es el de la entrada,
 * b:bloqueado, c:1 crítico, v:vulnerabilidad, k:1 muere, w:causa}, {h:curación,w}, {m:PM}, {a:PA} (con signo) y
 * {s:estado o movimiento, n:valor, t:turnos}. Lo raro va como texto suelto.
 */
const LOG_ROWS=10;
/** Acción que se está apuntando ahora: todo lo que pase mientras dura cuelga de ella. */
let logScope=null;
const logWho=u=>u.id===undefined?[u.name,2]:[u.name,u.enemy?1:0,u.id];
/** Registro en el formato actual; las partidas de antes lo traían en textos sueltos y con lo último primero. */
export const logEntries=log=>(log||[]).some(e=>typeof e==='string')
  ?log.filter(e=>typeof e==='string').reverse().map((x,n)=>({i:n-log.length,x})):log||[];
function pushLog(s,entry){
  s.log=logEntries(s.log);
  s.logSeq=(s.logSeq||0)+1;
  entry={i:s.logSeq,...entry};
  s.log.push(entry);
  let rows=s.log.reduce((n,e)=>n+1+(e.l?.length||0),0);
  while(rows>LOG_ROWS&&s.log.length>1)rows-=1+(s.log.shift().l?.length||0);
  return entry;
}
/** Entrada de la acción abierta (se crea la primera vez que hace falta). */
const logEntry=()=>logScope.entry||=pushLog(logScope.s,logScope.head);
/** Aviso suelto; si hay una acción abierta, cuelga de ella. */
const note=(s,text,floor=false)=>{
  if(logScope?.s===s)logEntry().l.push({x:text});
  else pushLog(s,{x:text,...(floor?{f:1}:{})});
};
/** Apunta como una sola acción de «actor» todo lo que pase en fn. Sin nombre, solo aparece si ocurre algo. */
function logged(s,actor,name,fn){
  const before=logScope,head={...(s.phase==='combat'?{r:s.rounds||1}:{}),a:logWho(actor),...(name?{k:name}:{}),l:[]};
  logScope={s,head,entry:null,cause:null,hazard:null};
  try{if(name)logEntry();return fn();}finally{logScope=before;}
}
/**
 * Algo que salta en mitad de otra cosa (trampa, choque, rebote, guardia). Si lo provoca la acción abierta, cuelga de
 * ella con su causa; si no hay ninguna, o es de otro héroe, va en su propia entrada.
 */
function caused(s,owner,name,fn){
  const own=logScope,unit=owner.id!==undefined;
  if(own?.s!==s||(unit&&own.head.a[2]!==owner.id))return logged(s,owner,unit?name:null,fn);
  const {cause,hazard}=own;
  own.cause=name;if(!unit)own.hazard=name;
  try{return fn();}finally{own.cause=cause;own.hazard=hazard;}
}
/** Añade a la fila de una unidad lo que le ha pasado. Lo repetido no se repite y los números del mismo tipo se suman. */
function logPart(s,unit,part){
  if(logScope?.s!==s)return logged(s,unit,null,()=>logPart(s,unit,part));
  const entry=logEntry(),u=logWho(unit),same=a=>a&&a[0]===u[0]&&a[2]===u[2];
  let row=entry.l.find(r=>same(r.u));
  if(!row){
    row={u,p:[]};
    // Lo que recibe quien actúa (robo de vida, combo…) va al final, tras sus objetivos.
    const at=same(entry.a)?-1:entry.l.findIndex(r=>r.u&&r.u[2]!==undefined&&r.u[2]===entry.a[2]);
    if(at<0)entry.l.push(row);else entry.l.splice(at,0,row);
  }
  if(typeof part==='string'){
    const {hazard}=logScope;
    if(hazard&&hazard!==entry.a[0]&&!row.p.some(p=>p.w===hazard))part=hazard+': '+part;
    if(!row.p.includes(part))row.p.push(part);
    return;
  }
  if(part.s){
    // Un estado que se renueva (combo, quemadura) se queda con su último valor.
    const twin=row.p.findIndex(p=>p.s===part.s),{hazard}=logScope;
    if(hazard&&hazard!==entry.a[0]&&!row.p.some(p=>p.w===hazard))part={...part,w:hazard};
    if(twin<0)row.p.push(part);else row.p[twin]=part;
    return;
  }
  for(const key of ['h','m','a'])if(part[key]!==undefined){
    const twin=row.p.find(p=>p[key]!==undefined&&p.w===part.w&&p[key]>0===part[key]>0);
    if(!twin)break;
    // Los PA que se pierden no se acumulan (cuenta la mayor pérdida); lo demás, sí.
    if(key==='a'&&part.a<0)twin.a=Math.min(twin.a,part.a);else twin[key]+=part[key];
    return;
  }
  row.p.push(part);
}
/** Daño en la fila del objetivo, con su causa si no es la propia habilidad. */
function logDamage(s,actor,target,part){
  if(logScope?.s!==s)return logged(s,actor,null,()=>logDamage(s,actor,target,part));
  const {head,cause}=logScope;
  const why=cause||(actor.id===head.a[2]?null:actor.name),entry=logEntry();
  // El elemento se apunta una vez en la entrada; solo se repite en los golpes que no son del suyo.
  if(!entry.e)entry.e=part.e;
  if(part.e===entry.e)delete part.e;
  logPart(s,target,why&&why!==head.k&&why!==head.a[0]?{...part,w:why}:part);
}
/** Frase de una acción sin objetivo («invoca 2 zombis»). */
function logLine(s,actor,name,text){
  if(logScope?.s===s)note(s,text);else logged(s,actor,name,()=>note(s,text));
}
/** Estado (o empujón) que acaba de sufrir una unidad, con su valor y sus turnos si los tiene. */
const logState=(s,unit,key,n,t)=>logPart(s,unit,{s:key,...(n?{n}:{}),...(t?{t}:{})});
/** Daño por turno recién puesto: el valor que queda tras juntarse con el que ya tuviera. */
const logDot=(s,unit,key)=>{const e=unit.effects[key];if(e)logState(s,unit,key,e.value,e.turns);};
function emit(s,event) {
  s.events.push({...event,seq:++s.seq,floor:s.floor});
  if (s.events.length>96) s.events.shift();
}
// ───────────── Colores de jugador y maestrías ─────────────
/** El color depende del puesto en la sala, no de la clase: J1 rojo, J2 azul, J3 verde, J4 amarillo. */
export const playerColors=[
  {id:'red',name:'Rojo',hex:'#e5484d',dark:'#7a1f24',light:'#ff9a9e'},
  {id:'blue',name:'Azul',hex:'#3e7bfa',dark:'#1b3a80',light:'#9dbcff'},
  {id:'green',name:'Verde',hex:'#46a758',dark:'#1d5a2a',light:'#a3e0ae'},
  {id:'yellow',name:'Amarillo',hex:'#f5c542',dark:'#7a5a10',light:'#ffe49a'}
];
/**
 * Color de equipo de un héroe, o null. Solo hay colores de equipo con más de un jugador en la partida:
 * jugando en solitario los héroes usan su aspecto por defecto.
 */
export const teamTint=(s,u)=>u&&!u.enemy&&(s?.players?.length||0)>1?playerColors.find(c=>c.id===u.color)||null:null;
// ───────────── Cartas (sustituyen a las maestrías) ─────────────
/**
 * Cada clase tiene cartas activas (sus habilidades) y pasivas. Antes de la partida se equipa un mazo:
 * 3 activas y 1 pasiva (+1 hueco de activa que se compra con Esquirlas). Las 3 primeras activas de
 * cada clase vienen de inicio; el resto se compran en la tienda de Esquirlas.
 */
export const ACTIVE_SLOTS=3,MAX_ACTIVE_SLOTS=4,EXTRA_SLOT_PRICE=1000;
/** Huecos de pasiva: 1, y un 2.º muy caro. */
export const PASSIVE_SLOTS=1,MAX_PASSIVE_SLOTS=2,PASSIVE_SLOT_PRICE=2500;
const slug=text=>String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
/** Pasivas por clase: cambian cómo se juega (siempre con un coste). */
export const passiveCards={
  mago:[{id:'mago.furia-magica',name:'Furia mágica',text:'Recibes un 30 % más de daño físico, pero haces un 15 % más de daño mágico.',price:600,effects:{takenPhysical:30,dealtMagic:15}}],
  guardia:[{id:'guardia.baluarte',name:'Baluarte',text:'+15 % de vida máxima, pero −1 PM.',price:500,effects:{maxHpPct:15,movement:-1}}],
  tirador:[{id:'tirador.ojo-de-halcon',name:'Ojo de halcón',text:'+1 de alcance en las habilidades de alcance modificable, pero −15 % de vida máxima.',price:500,effects:{reach:1,maxHpPct:-15}}],
  mistico:[{id:'mistico.fe-ardiente',name:'Fe ardiente',text:'Tus curas curan un 25 % más, pero haces un 10 % menos de daño.',price:500,effects:{healPct:25,dealtAll:-10}}],
  sombra:[{id:'sombra.sombra-letal',name:'Sombra letal',text:'+12 % de crítico, pero −4 de armadura.',price:500,effects:{critical:12,ward:-4}}]
};
/**
 * Talentos: pasivas que puede llevar cualquier héroe (no son de ninguna clase). Se compran una sola vez y valen para
 * todos; ocupan los mismos huecos de pasiva que las de clase. `short` es el resumen para la lista de la tienda. Los efectos los lee passiveEffects:
 * action/movement/reach (estadísticas), startGold y startItems (al empezar la partida), goldPct (tusi de los combates),
 * restHeal (% de la vida que falta, entre salas), forgeDiscount (%), tinker (% de mejorar el equipo recibido) y
 * iceSlow/fireBurn/shockDrain (% por golpe de ese elemento).
 */
export const talentCards=[
  {id:'talento.hiperactivo',name:'Hiperactivo',short:'+1 PA',text:'+1 PA.',price:1200,effects:{action:1}},
  {id:'talento.veloz',name:'Veloz',short:'+1 PM',text:'+1 PM.',price:900,effects:{movement:1}},
  {id:'talento.vista-aguda',name:'Vista aguda',short:'+1 de alcance',text:'+1 de alcance en las habilidades de alcance modificable.',price:800,effects:{reach:1}},
  {id:'talento.cortocircuito',name:'Cortocircuito',short:'Rayo: 10 % de −1 PA',text:'Tu daño de rayo tiene un 10 % de probabilidad de quitar 1 PA al enemigo: en su próximo turno golpea un 25 % menos.',price:600,effects:{shockDrain:10}},
  {id:'talento.acaparador',name:'Acaparador',short:'3 objetos al empezar',text:'Empiezas la partida con 3 objetos, normales o poco comunes, de nivel 1 a 5.',price:600,effects:{startItems:3}},
  {id:'talento.escalofrio',name:'Escalofrío',short:'Hielo: 10 % de −1 PM',text:'Tu daño de hielo tiene un 10 % de probabilidad de quitar 1 PM.',price:500,effects:{iceSlow:10}},
  {id:'talento.piromano',name:'Pirómano',short:'Fuego: 10 % de quemar',text:'Tu daño de fuego tiene un 10 % de probabilidad de quemar.',price:500,effects:{fireBurn:10}},
  {id:'talento.bishusha',name:'Bishusha',short:'+150 de tusi al empezar',text:'Empiezas la partida con 150 de tusi.',price:500,effects:{startGold:150}},
  {id:'talento.mano-de-oro',name:'Mano de oro',short:'+15 % de tusi, −10 % de daño',text:'Ganas un 15 % más de tusi en los combates, pero haces un 10 % menos de daño.',price:450,effects:{goldPct:15,dealtAll:-10}},
  {id:'talento.unguento',name:'Ungüento',short:'Cura entre salas',text:'Entre sala y sala recuperas un 5 % de la vida que te falta.',price:450,effects:{restHeal:5}},
  {id:'talento.amigo-del-herrero',name:'Amigo del herrero',short:'Forja un 25 % más barata',text:'La forja te cuesta un 25 % menos.',price:400,effects:{forgeDiscount:25}},
  {id:'talento.manitas',name:'Manitas',short:'5 % de mejorar tu equipo nuevo',text:'Cada pieza de equipo que recibes tiene un 5 % de probabilidad de subir un grado de rareza.',price:400,effects:{tinker:5}}
];
/** Pasivas que puede llevar una clase: las suyas y los talentos. */
export const passivesFor=classId=>[...(passiveCards[classId]||[]),...talentCards];
/** Catálogo completo de cartas (los talentos llevan classId null). */
export const cards=Object.fromEntries(Object.entries(classes).flatMap(([classId,cls])=>[
  ...cls.skills.map((skill,index)=>{
    const id=classId+'.'+slug(skill[0]);
    return [id,{id,classId,kind:'active',index,name:skill[0],starter:index<ACTIVE_SLOTS,price:index<ACTIVE_SLOTS?0:250+(index-ACTIVE_SLOTS)*75}];
  }),
  ...(passiveCards[classId]||[]).map(card=>[card.id,{...card,classId,kind:'passive',starter:false}])
]).concat(talentCards.map(card=>[card.id,{...card,classId:null,kind:'passive',starter:false}])));
export const starterCards=Object.values(cards).filter(c=>c.starter).map(c=>c.id);
/** Mazo por defecto de una clase: sus 3 activas de inicio, sin pasiva. */
export const defaultLoadout=classId=>({actives:Object.values(cards).filter(c=>c.classId===classId&&c.starter).map(c=>c.id),passives:[]});
/**
 * Mazo válido: solo cartas de esa clase (o talentos) que se tengan, hasta los huecos disponibles y al menos una activa.
 * owned: lista de cartas compradas (las de inicio siempre se tienen); null = sin cuenta (solo las de inicio).
 */
export function cleanLoadout(classId,loadout,owned=null,slots=ACTIVE_SLOTS,passiveSlots=PASSIVE_SLOTS){
  const have=new Set([...starterCards,...(owned||[])]);
  const fit=id=>cards[id]&&(cards[id].classId===classId||cards[id].classId===null)&&have.has(id);
  const actives=[...new Set((loadout?.actives||[]).filter(id=>fit(id)&&cards[id].kind==='active'))].slice(0,Math.min(MAX_ACTIVE_SLOTS,slots));
  // «passive» (una sola) es el formato antiguo; ahora «passives» es una lista.
  const wanted=loadout?.passives||(loadout?.passive?[loadout.passive]:[]);
  const passives=[...new Set(wanted.filter(id=>fit(id)&&cards[id].kind==='passive'))].slice(0,Math.min(MAX_PASSIVE_SLOTS,passiveSlots));
  return actives.length?{actives,passives}:{...defaultLoadout(classId),passives};
}
/** Efectos sumados de las pasivas de un jugador o una unidad. */
export function passiveEffects(unit){
  const total={};
  for(const id of unit?.passives||[])for(const [key,value] of Object.entries(cards[id]?.effects||{}))total[key]=(total[key]||0)+value;
  return total;
}
/** Rangos iniciales según el mazo: las activas equipadas empiezan aprendidas (rango 1). */
function ranksFor(classId,loadout){
  const equipped=new Set(loadout.actives.map(id=>cards[id].index));
  return classes[classId].skills.map((_,i)=>equipped.has(i)?1:0);
}
/**
 * Entrar en la sala. extra.loadouts: mazos por clase ya validados (los pone el servidor desde la cuenta;
 * sin cuenta, los de inicio).
 */
export function join(s,id,name,classId,extra={}) {
  if(s.phase!=='lobby'||s.players.length>=4) fail('La sala no admite más jugadores.');
  if(!Object.hasOwn(classes,classId)) fail('Elige una clase válida.');
  const used=new Set(s.players.map(p=>p.color));
  const color=playerColors.find(c=>!used.has(c.id)).id;
  const player={id,name:String(name||'Aventurero').trim().slice(0,22)||'Aventurero',classId,bag:[],equipment:{},
    gold:0,level:1,xp:0,skillRanks:[],trained:true,color,loadouts:extra.loadouts||{},passives:[],account:extra.account||null};
  lobbyLoadout(player);
  s.players.push(player);
}
/** Saca a un jugador de la sala de espera (se fue, cerró la pestaña o volvió a entrar). */
export function leave(s,id){
  if(s.phase!=='lobby')return false;
  const before=s.players.length;
  s.players=s.players.filter(p=>p.id!==id);
  return s.players.length<before;
}
/** Aplica el mazo de la clase elegida: habilidades iniciales y pasiva. */
function lobbyLoadout(player){
  const loadout=player.loadouts?.[player.classId]||defaultLoadout(player.classId);
  player.skillRanks=ranksFor(player.classId,loadout);
  player.passives=[...(loadout.passives||[])];
  player.gold=0;
}
/** Puntos de cuenta al terminar la partida: según lo lejos que se llegó. */
export function runPoints(summary){
  const floor=Math.max(0,Math.min(TOTAL_FLOORS,Math.floor(Number(summary.floor)||0)));
  const kills=Math.max(0,Math.min(6,Math.floor(Number(summary.bossKills)||0)));
  const acts=Math.max(0,actOf(floor)-1)+(summary.won?1:0);
  // Esquirlas: 10 por piso, 40 por jefe, 100 por acto superado y 300 por ganar.
  return floor*10+kills*40+acts*100+(summary.won?300:0);
}
export const monsterNames={slime:'Limo',bat:'Murciélago',skull:'Calavera flotante',worm:'Gusano de cripta',slimeking:'Limo colosal',
  skeleton:'Esqueleto',zombie:'Zombi',ghoul:'Necrófago',gul:'Gul acorazado',wraith:'Espectro',crow:'Cuervo',
  skelarcher:'Arquero esqueleto',necro:'Nigromante',slimelet:'Limo pequeño',
  arcwraith:'Espectro arcano',voideye:'Ojo del vacío',crystalgolem:'Gólem de cristal',voidmage:'Hechicero del vacío',voidshade:'Sombra del vacío'};
/**
 * Pisos de cada acto. El jefe intermedio está a mitad del acto y el final en el último piso:
 * acto 1 → 4 y 8; acto 2 → 5 y 10 (una sala más antes de cada jefe); acto 3 → 6 y 12 (dos más).
 */
export const ACTS=3,ACT_FLOORS=[8,10,12];
export const TOTAL_FLOORS=ACT_FLOORS.reduce((a,b)=>a+b,0);
/** Último piso del acto anterior (el acto empieza en actStart+1). */
export const actStart=act=>ACT_FLOORS.slice(0,act-1).reduce((a,b)=>a+b,0);
export const actLength=act=>ACT_FLOORS[act-1];
export const midBossFloor=act=>ACT_FLOORS[act-1]/2;
export const actOf=floor=>{let act=1;while(act<ACTS&&Math.max(1,floor)>actStart(act+1))act++;return act;};
export const actFloor=floor=>floor-actStart(actOf(floor));
// Actos (docs/actos.md): Cementerio → Cripta → Santuario arcano. La Jungla y el Infierno se eliminaron (10/12/2026).
export const actNames=['El Cementerio','La Cripta','El Santuario arcano'];
/** Ambientación de cada acto: cementerio, cripta y santuario arcano (plataformas flotando en el vacío). */
export const actBiomes=['graveyard','crypt','arcane'];
/** Fauna de cada acto: cuerpo a cuerpo, a distancia, élite y refuerzo de élite. */
const fauna=[
  // Cementerio (docs/actos.md §3): zombi, necrófago y esqueleto; espectro a distancia; Gul acorazado; cuervos de refuerzo.
  {melee:['zombie','ghoul','skeleton'],ranged:['wraith'],elite:'gul',extra:'crow'},
  // Cripta (docs/actos.md §4): esqueleto, limo y murciélago; arquero esqueleto, calavera y nigromante; gusano de cripta.
  {melee:['skeleton','slime','bat'],ranged:['skelarcher','skull','necro'],elite:'worm',extra:'necro'},
  // Santuario arcano (docs/actos.md §5): espectro arcano y sombra; ojo y hechicero del vacío; gólem de cristal.
  {melee:['arcwraith','voidshade'],ranged:['voideye','voidmage'],elite:'crystalgolem',extra:'voidshade'}
];
/** Jefes: dos por acto (a mitad y al final), con sus poderes. `act`: el acto donde aparecen normalmente. */
export const bosses={
  gravedigger:{name:'El Sepulturero',act:1,range:1,initiative:10,hp:1.1,
    powers:'Enterrar: hunde a un héroe en la tierra (no se mueve en su próximo turno). Exhumar: cada 5 turnos, si no le quedan zombis, levanta 2 de las tumbas abiertas. Junto a una lápida o tumba tiene +4 de armadura.'},
  // closeIn: aunque ataca a distancia, se acerca a los héroes en vez de mantenerse a 4 casillas (parecía huir de lado).
  mourner:{name:'La Plañidera',act:1,range:4,initiative:14,hp:1.2,element:'ice',closeIn:true,
    powers:'Lamento fúnebre: −1 PM a todo el grupo. Posesión: levanta a un zombi, necrófago o esqueleto caído. Incorpórea: atraviesa obstáculos y unidades y recibe la mitad de daño físico.'},
  // Oráculo del Vacío: el antiguo Oráculo de Ceniza rehecho (misma clave para no romper partidas guardadas).
  oracle:{name:'Oráculo del Vacío',act:3,range:4,initiative:16,hp:1.1,element:'magic',
    powers:'Portal: cambia de sitio con el héroe más lejano. Mirada: rayo en línea que atraviesa a todos los héroes. Abre un ojo del vacío cada 4 turnos; los ojos a 3 casillas o menos de él atacan dos veces.'},
  archmage:{name:'El Archimago Caído',act:3,range:5,initiative:14,hp:1.35,element:'magic',
    powers:'Con más de la mitad de vida: invoca gólems de cristal y lanza la Lluvia de estrellas (marca casillas que estallan en su siguiente turno). Con menos: Colapso, hace caer casillas del borde al vacío.'},
  skeletonking:{name:'Rey Osario',act:2,range:1,initiative:12,hp:1.1,powers:'Invoca 2 esqueletos cada 3 turnos y, con el Grito de huesos, actúan enseguida.'},
  umbralking:{name:'Rey del Umbral',act:2,range:4,initiative:16,hp:1,element:'magic',powers:'Incorpóreo. Cadena que arrastra a un héroe hacia él; Sello: marca casillas que estallan en su siguiente turno.'}
};
/** Jefes de cada acto: [opciones a mitad, opciones al final] (provisional hasta tener los jefes nuevos). */
const actBosses=[[['gravedigger'],['mourner']],[['umbralking'],['skeletonking']],[['oracle'],['archmage']]];
/** Rasgos de cada monstruo: elemento de su ataque, robo de vida, encanto, armadura, movimiento. */
export const monsterTraits={
  bat:{movement:1,initiative:9,hamstring:true,resist:{lightning:-30,physical:-15}},
  // Calavera: quita PA solo con su Maldición (cada 3 turnos), no con cada golpe; alcance algo menor.
  skull:{element:'magic',range:5,float:true,resist:{chaos:60,magic:30,physical:20}},
  skeleton:{ward:2,initiative:7,regen:.06,resist:{chaos:50,ice:30,fire:-25}},
  worm:{ward:4,resist:{physical:15,ice:-25}},                    // Coraza quitinosa: +2 sobre los 2 de antes
  skelarcher:{ward:2,initiative:8,range:5,regen:.06,resist:{chaos:50,ice:30,fire:-25}},
  necro:{element:'chaos',range:4,initiative:9,resist:{chaos:50,magic:20,fire:-20}},
  slimelet:{resist:{physical:25,fire:-25}},
  slimeking:{ward:2,resist:{physical:30,lightning:-30}},
  slime:{split:true,resist:{physical:25,fire:-25}},
  // Cementerio. hp: multiplicador de vida; rotten, feast, ethereal y peck: pasivos (monsterPassives).
  zombie:{ward:2,initiative:4,movement:-1,hp:1.25,rotten:true,resist:{chaos:40,fire:-25}},
  ghoul:{movement:1,initiative:10,hp:.8,feast:.5,resist:{chaos:30,fire:-20}},
  gul:{movement:1,initiative:9,ward:2,feast:.5,resist:{chaos:30,physical:15,fire:-20}},
  wraith:{element:'ice',range:4,ethereal:true,resist:{physical:50,ice:40,fire:-25}},
  crow:{range:2,movement:1,initiative:12,hp:.6,peck:true,resist:{lightning:-30}},
  // Santuario arcano. dodge, seeHidden, refract, arcaneWard y voidborn: pasivos (monsterPassives).
  arcwraith:{element:'magic',initiative:10,hp:.9,dodge:4,float:true,resist:{magic:40,physical:15,lightning:-25}},
  voideye:{element:'magic',range:5,initiative:11,hp:.85,float:true,seeHidden:true,resist:{magic:30,ice:-25}},
  crystalgolem:{ward:4,initiative:3,movement:-1,hp:1.35,refract:.25,resist:{physical:20,ice:20,lightning:-30}},
  voidmage:{element:'lightning',range:5,initiative:9,arcaneWard:true,resist:{lightning:40,magic:20,physical:-15}},
  voidshade:{movement:1,initiative:12,hp:.8,voidborn:true,resist:{chaos:40,fire:-25}}
};
/** Rasgos pasivos de los monstruos: siempre activos y visibles en su ficha. */
export const monsterPassives={
  skeleton:{name:'Huesos tercos',text:'Recupera un 6 % de su vida al empezar cada uno de sus turnos.'},
  skelarcher:{name:'Huesos tercos',text:'Recupera un 6 % de su vida al empezar cada uno de sus turnos.'},
  necro:{name:'Vínculo',text:'Los no-muertos a 2 casillas o menos de él hacen un 15 % más de daño.'},
  skull:{name:'Flotar',text:'Pasa por encima de líquidos y trampas sin activarlas (no puede pararse sobre un líquido).'},
  slime:{name:'Dividirse',text:'Al morir se parte en dos limos pequeños.'},
  worm:{name:'Coraza quitinosa',text:'+2 de armadura.'},
  bat:{name:'Picar y huir',text:'Tras morder, se aleja volando con el movimiento que le quede.'},
  zombie:{name:'Carne podrida',text:'Al morir deja una nube durante una ronda: quien la pise o empiece su turno en ella se envenena.'},
  ghoul:{name:'Festín',text:'Se cura la mitad del daño que hace a un héroe por debajo de la mitad de vida.'},
  gul:{name:'Festín',text:'Se cura la mitad del daño que hace a un héroe por debajo de la mitad de vida.'},
  wraith:{name:'Incorpóreo',text:'Atraviesa obstáculos y unidades; recibe la mitad de daño físico.'},
  crow:{name:'Ojos fuera',text:'Sus picotazos quitan 1 de alcance a las habilidades del héroe en su próximo turno.'},
  arcwraith:{name:'Fase',text:'Esquiva uno de cada cuatro golpes que recibe. Flota sobre las trampas.'},
  voideye:{name:'Ve lo oculto',text:'Ve y ataca a los héroes invisibles o escondidos en el humo.'},
  crystalgolem:{name:'Refracción',text:'Devuelve el 25 % del daño mágico que recibe a quien se lo hace.'},
  voidmage:{name:'Escudo arcano',text:'El primer golpe que recibe en cada turno le hace la mitad.'},
  voidshade:{name:'Hija del vacío',text:'+1 PM si empieza su turno junto al vacío.'}
};
/** ¿Atraviesa obstáculos y unidades al moverse? (espectro y Plañidera). */
const ethereal=unit=>!!monsterTraits[unit?.look]?.ethereal||unit?.look==='mourner'||unit?.look==='umbralking';
/** Flotar (calavera): cruza líquidos y trampas sin activarlas. */
const floats=unit=>!!monsterTraits[unit?.look]?.float;
/** No-muertos: los refuerza el Vínculo del nigromante. */
const UNDEAD=new Set(['skeleton','skelarcher','skull','zombie','ghoul','gul','wraith','skeletonking']);
/** Podredumbre (Mordisco infecto): las curas que recibe se quedan en la mitad. */
const rotHeal=(unit,amount)=>unit?.effects?.rot?Math.floor(amount/2):amount;
/** Resistencias de los jefes. */
export const bossResist={gravedigger:{chaos:30,fire:-20},mourner:{physical:50,ice:40,fire:-25},skeletonking:{chaos:50,fire:-20},umbralking:{magic:30,lightning:-20},
  oracle:{magic:40,chaos:-20},archmage:{magic:40,lightning:20,physical:-15}};
/**
 * Variantes de monstruo (campeones): aparecen más a menudo en actos avanzados.
 * Suman armadura, velocidad, daño, resistencias o efectos al golpear (−PA, −PM, robo de vida).
 */
export const monsterVariants={
  acorazado:{name:'acorazado',text:'+2 de armadura',apply:u=>{u.stats.ward+=2;}},
  veloz:{name:'veloz',text:'+1 PM y más iniciativa',apply:u=>{u.stats.movement+=1;u.initiative+=4;}},
  furioso:{name:'furioso',text:'+25 % de daño',apply:u=>{u.damage=Math.ceil(u.damage*1.25);}},
  ignifugo:{name:'ignífugo',text:'Resiste el fuego (+50 %)',apply:u=>{u.resist.fire=(u.resist.fire||0)+50;}},
  escarchado:{name:'escarchado',text:'Resiste el hielo (+50 %)',apply:u=>{u.resist.ice=(u.resist.ice||0)+50;}},
  aislado:{name:'aislado',text:'Resiste el rayo y la magia (+40 %)',apply:u=>{u.resist.lightning=(u.resist.lightning||0)+40;u.resist.magic=(u.resist.magic||0)+40;}},
  maldito:{name:'maldito',text:'Sus golpes quitan 1 PA',apply:u=>{u.drain=true;}},
  pegajoso:{name:'pegajoso',text:'Sus golpes quitan 1 PM',apply:u=>{u.hamstring=true;}},
  sanguinario:{name:'sanguinario',text:'Roba un 30 % del daño',apply:u=>{u.lifesteal=Math.max(u.lifesteal||0,.3);}}
};
/** Convierte a un monstruo en una variante (o no) según el acto. */
function maybeVariant(u,act,rng){
  if(!rng||u.boss||rng()>=.12+.1*act)return u;
  const keys=Object.keys(monsterVariants);
  const key=keys[Math.floor(rng()*keys.length)];
  monsterVariants[key].apply(u);
  u.variant=key;
  u.name=u.name+' '+monsterVariants[key].name;
  u.hp=Math.round(u.hp*1.15);
  return u;
}
/** Habilidad propia de cada monstruo (con recarga en turnos del propio monstruo). */
export const monsterSkills={
  skeleton:{name:'Golpe de escudo',cd:3,text:'Cada 3 turnos golpea con el escudo: empuja 1 casilla y resta 1 PM.'},
  slime:{name:'Salto viscoso',cd:3,text:'Cada 3 turnos salta hasta 5 casillas para caer junto a un héroe.'},
  skull:{name:'Maldición',cd:3,text:'Cada 3 turnos su rayo maldice: −1 PA en el próximo turno del objetivo.'},
  worm:{name:'Excavar',cd:3,text:'Cada 3 turnos se entierra y emerge junto al héroe más débil.'},
  slimeking:{name:'Aplastar',cd:2,text:'Cada 2 turnos se deja caer y golpea a todos los héroes pegados a él.'},
  bat:{name:'Chillido',cd:3,text:'Cada 3 turnos chilla al morder: −1 PA en el próximo turno del objetivo.'},
  skelarcher:{name:'Lluvia de huesos',cd:3,text:'Cada 3 turnos su flecha estalla en huesos: también golpea (60 %) a los héroes pegados al objetivo.'},
  necro:{name:'Alzar muertos',cd:4,text:'Cada 4 turnos levanta un esqueleto donde cayó un enemigo (como mucho 2 a la vez).'},
  zombie:{name:'Mordisco infecto',cd:3,text:'Cada 3 turnos muerde y pudre: el héroe recibe la mitad de curación durante 2 turnos.'},
  ghoul:{name:'Salto al herido',cd:3,text:'Cada 3 turnos salta junto al héroe con menos vida (hasta 6 casillas).'},
  gul:{name:'Salto al herido',cd:3,text:'Cada 3 turnos salta junto al héroe con menos vida (hasta 6 casillas).'},
  wraith:{name:'Lamento',cd:3,text:'Cada 3 turnos su toque helado lamenta: −1 PM al objetivo y a los héroes pegados a él.'},
  crow:{name:'Bandada',cd:4,text:'Cada 4 turnos llama a otro cuervo (como mucho 4).'},
  arcwraith:{name:'Parpadeo',cd:3,text:'Cada 3 turnos se teletransporta junto al héroe más cercano y le araña.'},
  voideye:{name:'Mirada paralizante',cd:3,text:'Cada 3 turnos su rayo paraliza: −2 PM en el próximo turno del objetivo.'},
  crystalgolem:{name:'Estallido de cristal',cd:3,text:'Cada 3 turnos estalla: golpea a todos los héroes pegados a él.'},
  voidmage:{name:'Destierro',cd:4,text:'Cada 4 turnos destierra al objetivo: lo teletransporta lejos, a otra plataforma.'},
  voidshade:{name:'Empujón',cd:3,text:'Cada 3 turnos su desgarro empuja 2 casillas.'}
};
/** Segundas habilidades (con su propia recarga). Vacío desde que se quitó la planta de la Jungla; aquí irán las de los
 *  enemigos nuevos (docs/actos.md). */
export const monsterExtraSkills={};
const skillReady=unit=>!unit.boss&&monsterSkills[unit.look]&&(unit.cd??1)<=0;
function useSkill(s,unit){
  unit.cd=monsterSkills[unit.look].cd;
}
function monster(species,id,floor,{ranged=false,elite=false,solo=false}={}){
  const trait=monsterTraits[species]||{};
  const factor=(ranged?.75:elite?1.15:1)*(solo?.85:1);
  // Vida: (20+6·piso) × (1 + 3,5 % por piso). Antes 12+4·piso: el daño de los héroes crece más rápido que lineal
  // (rangos + % por nivel y equipo) y desde el piso 1 se mataba a cada enemigo en menos de un turno.
  const hp=Math.round((20+6*floor)*(1+.035*(floor-1))*factor*(trait.hp||1));
  return {id,name:monsterNames[species],look:species,boss:false,elite,enemy:true,resist:{...(trait.resist||{})},regen:trait.regen||0,
    initiative:trait.initiative||(ranged?11:6),range:trait.range||(ranged?6:1),hp,
    damage:Math.max(1,Math.round((ranged?3+floor:4+floor)*(solo?.85:1))),   // antes 2/3+piso: pegaban poco al principio
    // Armadura en puntos: la de su especie, +2 si es élite y +2 cada 8 pisos (al principio, casi nada).
    // En los pisos 1–8 no cuenta la armadura de su especie (los golpes pequeños del principio la notaban mucho);
    // los élites siguen con +2 (la armadura va siempre en pares).
    stats:{ward:(floor>8?trait.ward||0:0)+(elite?2:0)+2*Math.floor((floor-1)/8),movement:trait.movement||0},effects:{}};
}
export function encounter(floor,size,options={}) {
  if(typeof options==='boolean')options={elite:options};
  const {elite=false,boss=null,rng=null}=options;
  const act=actOf(floor),local=actFloor(floor);
  const solo=size===1;
  const life=fauna[act-1];
  const count=Math.min(7,size+Math.floor(local/3)+(act-1));
  const lineup=[];
  for(let i=0;i<count;i++){
    if(boss&&i===0){
      const info=bosses[boss];
      lineup.push({id:'enemy0',name:info.name,look:boss,boss:true,elite:false,enemy:true,initiative:info.initiative,range:info.range,
        hp:Math.round((48+floor*6+8*(size-1))*info.hp*(solo?.9:1)),damage:4+floor,element:info.element,
        stats:{ward:4,movement:0},effects:{},cycle:0,resist:{...(bossResist[boss]||{})}});
      continue;
    }
    const ranged=i%2===1&&floor>1;
    const isElite=!ranged&&(elite&&i===0||(local>=5&&i===2));
    const pool=ranged?life.ranged:life.melee;
    const species=isElite?life.elite:pool[rng?Math.floor(rng()*pool.length):(i+floor)%pool.length];
    lineup.push(maybeVariant(monster(species,'enemy'+i,floor,{ranged,elite:isElite,solo}),act,rng));
  }
  if(!elite)return lineup;
  // Combate de élite: enemigos reforzados; en grupo, además, un refuerzo extra.
  for(const u of lineup){u.hp=Math.round(u.hp*(solo?1.1:1.2));u.damage+=1;}
  if(!solo){
    const extra=monster(life.extra,'enemy'+count,floor,{elite:true});
    extra.hp=Math.round(extra.hp*1.3);extra.elite=true;
    lineup.push(extra);
  }
  return lineup;
}
export const distance = (s,a,b) => Math.abs(a%s.width-b%s.width)+Math.abs(Math.floor(a/s.width)-Math.floor(b/s.width));
export const onBoard=(s,pos)=>Number.isInteger(pos)&&pos>=0&&pos<s.width*s.height&&!s.voids?.includes(pos);
export const adjacent = (s,pos) => [pos-s.width,pos+s.width,pos-1,pos+1].filter(n=>onBoard(s,n)&&distance(s,pos,n)===1);
const forms={
  L:(x,y)=>x<.52||y>=.43,
  T:(x,y)=>y<.43||(x>=.28&&x<.73),
  C:(x,y)=>x<.49||y<.31||y>=.69,
  cruz:(x,y)=>(x>=.23&&x<.77)||(y>=.27&&y<.75),
  H:(x,y)=>x<.32||x>=.68||(y>=.36&&y<.64),
  U:(x,y)=>x<.3||x>=.7||y>=.6,
  anillo:(x,y)=>!(x>=.38&&x<.62&&y>=.36&&y<.64),
  rombo:(x,y)=>Math.abs(x-.5)*1.1+Math.abs(y-.5)<.74
};
function contour(s,rng){
  if(actBiomes[actOf(s.floor)-1]==='arcane')return platforms(s,rng);
  if(s.floor===1)return {shape:'rectángulo',voids:[]};
  if(s.shape!=='irregular'&&rng()<.35){
    // Contorno irregular: mordiscos rectangulares al azar en los bordes de arriba y abajo.
    const voids=new Set();
    for(let i=roll(2,4,rng);i>0;i--){
      const width=roll(2,Math.max(2,Math.floor(s.width/4)),rng),depth=roll(1,Math.max(1,Math.floor(s.height/3)),rng);
      const x0=roll(0,s.width-width,rng),top=rng()<.5;
      for(let y=0;y<depth;y++)for(let x=x0;x<x0+width;x++)voids.add((top?y:s.height-1-y)*s.width+x);
    }
    return {shape:'irregular',voids:[...voids]};
  }
  const shape=pick(Object.keys(forms).filter(key=>key!==s.shape),rng);
  const mirror=rng()<.5;
  const heightFlip=rng()<.5;
  const voids=[];
  for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++){
    const u=(x+.5)/s.width,v=(y+.5)/s.height;
    if(!forms[shape](mirror?1-u:u,heightFlip?1-v:v))voids.push(y*s.width+x);
  }
  return {shape,voids};
}
/**
 * Formas de sala. Las pequeñas obligan al cuerpo a cuerpo; las galerías largas y las amplias
 * favorecen a quien ataca a distancia (a veces el grupo, a veces los enemigos).
 */
export function roomForms(extra=0,rng=Math.random){
  const r=(a,b)=>a+Math.floor(rng()*(b-a+1));
  return [
    // Tamaños contenidos (12/12/2026): antes había galerías de hasta 22 de largo y salas de 16×11.
    {key:'estandar',name:'Sala',w:12+Math.min(2*extra,extra+1),h:7+Math.min(1,extra)},
    {key:'pequena',name:'Sala pequeña',w:r(10,11)+extra,h:6+Math.min(1,extra)},
    {key:'larga',name:'Galería larga',w:Math.min(15,r(13,14)+extra),h:6},
    {key:'amplia',name:'Sala amplia',w:Math.min(15,r(12,13)+extra),h:Math.min(9,8+extra)},
    {key:'cuadrada',name:'Sala cuadrada',w:10+extra,h:Math.min(9,8+extra)}
  ];
}
/**
 * Santuario arcano: plataformas flotando en el vacío. Las 3 columnas de salida de cada bando son plataformas enteras;
 * en medio, una o dos plataformas centrales. Entre ellas, grietas de vacío de una casilla cruzadas por pasarelas que
 * dejan al menos 4 caminos separados (como pide makeLayout). Además, alguna esquina de plataforma se desmorona.
 */
function platforms(s,rng){
  const w=s.width,h=s.height,voids=new Set();
  const gaps=[3,w-4];
  // Galerías anchas: una grieta más en medio, que parte la plataforma central en dos.
  if(w>=15)gaps.splice(1,0,Math.floor(w/2));
  const bridgeRows=()=>{
    // Pasarelas: filas por las que se cruza la grieta (4 o más, nunca todas).
    const rows=new Set();
    while(rows.size<Math.min(h-2,Math.max(4,Math.ceil(h*.55))))rows.add(roll(0,h-1,rng));
    return rows;
  };
  for(const x of gaps){
    const rows=bridgeRows();
    for(let y=0;y<h;y++)if(!rows.has(y))voids.add(y*w+x);
  }
  // Esquinas desmoronadas de las plataformas centrales (nunca en las columnas de salida).
  for(let i=roll(1,3,rng);i>0;i--){
    const x=roll(4,w-5,rng);
    if(gaps.includes(x))continue;
    const y=rng()<.5?0:h-1;
    voids.add(y*w+x);
    if(rng()<.5&&!gaps.includes(x+1)&&x+1<w-4)voids.add(y*w+x+1);
  }
  return {shape:'plataformas',voids:[...voids]};
}
/** Nombres de sala por ambientación: se combinan al azar. */
const roomNames={
  crypt:[['Galería','Osario','Capilla','Pasaje','Cámara','Nave','Sepulcro','Calabozo','Cripta','Mazmorra'],
    ['de los ecos','del silencio','de los pilares','de las cadenas','del guardián','de huesos','sin nombre','de la vela negra','del carcelero','del eco roto']],
  graveyard:[['Camposanto','Fosa','Senda','Parcela','Arboleda','Panteón','Osario','Huerto','Claro','Hilera'],
    ['de los cuervos','de la niebla','de los olvidados','del sepulturero','de las cruces','de los sauces muertos','sin lápida','del ángel roto','de la verja','de las hojas secas']],
  arcane:[['Atrio','Puente','Observatorio','Biblioteca','Claustro','Escalinata','Círculo','Mirador','Archivo','Plataforma'],
    ['de las estrellas','del vacío','de los ecos rotos','del archimago','de cristal','de las runas','sin fondo','de la nebulosa','del tiempo quieto','de los libros perdidos']]
};
/** Estilos de sala: cada uno coloca los obstáculos con reglas distintas y al azar. */
const roomStyles={
  // Pilares sueltos, a veces en espejo.
  pilares(cells,area,rng){
    const count=roll(3,6,rng);
    for(let i=0;i<count;i++)cells.push([roll(area.x0,area.x1,rng),roll(area.y0,area.y1,rng)]);
  },
  // Tramos de muro rectos de 2 a 4 casillas.
  muros(cells,area,rng){
    for(let i=roll(2,4,rng);i>0;i--){
      const horizontal=rng()<.5,length=roll(2,4,rng);
      let x=roll(area.x0,area.x1,rng),y=roll(area.y0,area.y1,rng);
      for(let j=0;j<length;j++){cells.push([x,y]);if(horizontal)x++;else y++;}
    }
  },
  // Un muro que parte la sala con uno o dos huecos de paso.
  salas(cells,area,rng){
    const x=roll(area.x0+1,Math.max(area.x0+1,area.x1-1),rng);
    const gaps=new Set([roll(area.y0,area.y1,rng),roll(area.y0,area.y1,rng)]);
    for(let y=area.y0;y<=area.y1;y++)if(!gaps.has(y))cells.push([x,y]);
    for(let i=roll(1,2,rng);i>0;i--)cells.push([roll(area.x0,area.x1,rng),roll(area.y0,area.y1,rng)]);
  },
  // Montones de escombros que crecen como manchas.
  cumulos(cells,area,rng){
    for(let i=roll(2,3,rng);i>0;i--){
      let x=roll(area.x0,area.x1,rng),y=roll(area.y0,area.y1,rng);
      for(let j=roll(2,4,rng);j>0;j--){
        cells.push([x,y]);
        if(rng()<.5)x+=rng()<.5?1:-1;else y+=rng()<.5?1:-1;
      }
    }
  },
  // Esquinas en L, como restos de habitaciones.
  ruinas(cells,area,rng){
    for(let i=roll(2,3,rng);i>0;i--){
      const x=roll(area.x0,area.x1,rng),y=roll(area.y0,area.y1,rng);
      const dx=rng()<.5?1:-1,dy=rng()<.5?1:-1,arm=roll(1,2,rng);
      cells.push([x,y]);
      for(let j=1;j<=arm;j++){cells.push([x+dx*j,y]);cells.push([x,y+dy*j]);}
    }
  },
  // Columnas en rejilla con huecos al azar.
  columnata(cells,area,rng){
    const ox=roll(0,1,rng),oy=roll(0,1,rng);
    for(let y=area.y0+oy;y<=area.y1;y+=2)for(let x=area.x0+ox;x<=area.x1;x+=2)if(rng()<.55)cells.push([x,y]);
  },
  // Anillo alrededor del centro con 2-3 entradas: se pelea dentro y fuera.
  anillo(cells,area,rng){
    const cx=Math.round((area.x0+area.x1)/2),cy=Math.round((area.y0+area.y1)/2),r=Math.max(1,Math.min(2,Math.floor((area.y1-area.y0)/2)));
    const ring=[];
    for(let x=cx-r-1;x<=cx+r+1;x++)for(let y=cy-r;y<=cy+r;y++){
      const edge=x===cx-r-1||x===cx+r+1||y===cy-r||y===cy+r;
      if(edge)ring.push([x,y]);
    }
    const gaps=roll(2,3,rng);
    for(let i=0;i<gaps;i++)ring.splice(roll(0,ring.length-1,rng),2);
    cells.push(...ring);
  },
  // Línea diagonal de obstáculos con algún hueco: divide la sala en dos triángulos.
  diagonal(cells,area,rng){
    const up=rng()<.5,len=area.x1-area.x0;
    for(let i=0;i<=len;i++){
      if(rng()<.22)continue;
      const y=Math.round(area.y0+(area.y1-area.y0)*(up?i/len:1-i/len));
      cells.push([area.x0+i,y]);
    }
  },
  // Islas: bloques de 2×2 separados por pasillos anchos.
  islas(cells,area,rng){
    for(let i=roll(2,3,rng);i>0;i--){
      const x=roll(area.x0,area.x1-1,rng),y=roll(area.y0,area.y1-1,rng);
      cells.push([x,y],[x+1,y],[x,y+1],[x+1,y+1]);
    }
  },
  // Muros escalonados en zigzag: hay que rodearlos para avanzar.
  zigzag(cells,area,rng){
    let top=rng()<.5;
    for(let x=area.x0+1;x<=area.x1;x+=2){
      const len=roll(2,3,rng);
      for(let j=0;j<len;j++)cells.push([x,top?area.y0+j:area.y1-j]);
      top=!top;
    }
  },
  // Cruz central: cuatro brazos cortos que forman cuatro cuadrantes.
  cruz(cells,area,rng){
    const cx=Math.round((area.x0+area.x1)/2),cy=Math.round((area.y0+area.y1)/2),arm=roll(1,2,rng);
    cells.push([cx,cy]);
    for(let j=1;j<=arm;j++)cells.push([cx+j,cy],[cx-j,cy],[cx,cy+j],[cx,cy-j]);
  }
};
/** Estilos propios de cada acto (se suman a los comunes). */
const biomeStyles={
  crypt:{
    // Hileras de sarcófagos con pasillos entre ellas.
    nichos(cells,area,rng){
      for(let y=area.y0+roll(0,1,rng);y<=area.y1;y+=3)for(let x=area.x0;x<=area.x1;x++)if(rng()<.6&&(x-area.x0)%4!==3)cells.push([x,y]);
    }
  }
};
function makeLayout(s,rng){
  const w=s.width;
  const h=s.height;
  const biome=s.biome||'crypt';
  const styles={...roomStyles,...(biomeStyles[biome]||{})};
  const style=pick(Object.keys(styles).filter(key=>key!==s.layoutStyle),rng);
  // Los obstáculos se reparten por casi todo el mapa: quedan libres las 3 columnas de salida de cada bando.
  const area={x0:3,x1:w-4,y0:0,y1:h-1};
  const cells=[];
  styles[style](cells,area,rng);
  // A veces la sala sale simétrica (en espejo arriba/abajo).
  if(rng()<.4)for(const [x,y] of [...cells])cells.push([x,h-1-y]);
  // Densidad: cada sala tiene un tope de obstáculos (de arena diáfana a sala con cobertura).
  // Tope sobre el mapa entero (≈5–14 %): de arena casi diáfana a sala con bastante cobertura.
  const boardCells=Array.from({length:w*h},(_,pos)=>pos).filter(pos=>onBoard(s,pos)).length;
  const density=pick([.03,.05,.06,.08,.10],rng);
  const budget=Math.max(2,Math.round(boardCells*density));
  const walls=[];
  const shuffled=[...cells].map(c=>[rng(),c]).sort((a,b)=>a[0]-b[0]).map(([,c])=>c);
  for(const [x,y] of shuffled){
    const pos=y*w+x;
    if(walls.length>=budget)break;
    if(x>=3&&x<=w-4&&y>=0&&y<h&&onBoard(s,pos)&&!walls.includes(pos))walls.push(pos);
  }
  const [nouns,tails]=roomNames[biome]||roomNames.crypt;
  let name=pick(nouns,rng)+' '+pick(tails,rng);
  if(name===s.layoutName)name=nouns[(nouns.indexOf(name.split(' ')[0])+1)%nouns.length]+' '+pick(tails,rng);
  const boundary=new Set();
  const ground=Array.from({length:w*h},(_,pos)=>pos).filter(pos=>onBoard(s,pos));
  const candidates=ground.filter(pos=>pos%w>=3&&pos%w<=w-4&&!walls.includes(pos));
  function connected(){
    const visited=new Set([ground.find(pos=>!boundary.has(pos))]);
    for(const pos of visited)for(const next of adjacent(s,pos)){
      if(!boundary.has(next))visited.add(next);
    }
    return visited.size+boundary.size===ground.length;
  }
  // Además de estar conectada, la sala debe dejar varios caminos de un bando al otro:
  // al menos 4 rutas que no compartan casillas (nunca un único pasillo).
  const MIN_ROUTES=4;
  function routes(){
    // Flujo máximo con capacidad 1 por casilla (cada casilla partida en entrada 2c y salida 2c+1).
    const free=pos=>onBoard(s,pos)&&!boundary.has(pos);
    const S=-1,T=-2,cap=new Map(),links=new Map();
    const edge=(u,v)=>{
      cap.set(u+','+v,(cap.get(u+','+v)||0)+1);if(!cap.has(v+','+u))cap.set(v+','+u,0);
      for(const [a,b] of [[u,v],[v,u]]){if(!links.has(a))links.set(a,[]);links.get(a).push(b);}
    };
    for(const pos of ground){
      if(!free(pos))continue;
      edge(2*pos,2*pos+1);
      if(pos%w<3)edge(S,2*pos);
      if(pos%w>w-4)edge(2*pos+1,T);
      for(const next of adjacent(s,pos))if(free(next))edge(2*pos+1,2*next);
    }
    let flow=0;
    while(flow<MIN_ROUTES){
      const prev=new Map([[S,null]]),queue=[S];
      for(let i=0;i<queue.length&&!prev.has(T);i++){
        const u=queue[i];
        for(const v of links.get(u)||[])if(!prev.has(v)&&cap.get(u+','+v)>0){prev.set(v,u);queue.push(v);}
      }
      if(!prev.has(T))break;
      for(let v=T;v!==S;v=prev.get(v)){const u=prev.get(v);cap.set(u+','+v,cap.get(u+','+v)-1);cap.set(v+','+u,cap.get(v+','+u)+1);}
      flow++;
    }
    return flow;
  }
  const passable=()=>connected()&&routes()>=MIN_ROUTES;
  for(const pos of walls){
    boundary.add(pos);
    if(!passable())boundary.delete(pos);
  }
  for(let i=0;i<Math.min(3,Math.floor(budget/6))&&candidates.length;i++){
    const pos=candidates.splice(roll(0,candidates.length-1,rng),1)[0];
    boundary.add(pos);
    if(!passable())boundary.delete(pos);
  }
  const blocks=[...boundary];
  // Agua: charcas que bloquean el paso pero no la visión. El mapa sigue conectado.
  const water=[];
  const open=candidates.filter(pos=>!boundary.has(pos));
  // Charcas: una en el primer piso, de 0 a 2 después.
  const pools=biome==='arcane'?0:s.floor===1?1:roll(0,2,rng);
  // El agua (o lava) tampoco puede comerse la sala: como mucho ≈8 % del mapa.
  const waterCap=Math.max(3,Math.round(boardCells*.06))+water.length;
  for(let i=0;i<pools&&open.length&&water.length<waterCap;i++){
    let pos=open[roll(0,open.length-1,rng)];
    const size=roll(2,4,rng);
    for(let j=0;j<size&&pos!==undefined&&water.length<waterCap;j++){
      if(!boundary.has(pos)){
        boundary.add(pos);
        if(passable())water.push(pos);else boundary.delete(pos);
      }
      const next=adjacent(s,pos).filter(n=>open.includes(n)&&!boundary.has(n));
      pos=next.length?pick(next,rng):undefined;
    }
  }
  // Trampas: pinchos en todos los pisos y gas venenoso desde el piso 2.
  // Nunca en pasillos (casillas con 2 o menos vecinas libres) ni pegadas a otra trampa.
  const traps=[];
  const walkable=pos=>onBoard(s,pos)&&!boundary.has(pos);
  const spots=open.filter(pos=>walkable(pos)&&adjacent(s,pos).filter(walkable).length>=3);
  const count=Math.min(5,1+Math.floor(actFloor(s.floor)*.5)+(s.act||1)-1);
  for(let i=0;i<count&&spots.length;i++){
    const pos=spots.splice(roll(0,spots.length-1,rng),1)[0];
    if(traps.some(t=>distance(s,t.pos,pos)<=2)){i--;continue;}
    traps.push({pos,kind:s.floor>=2&&rng()<.4?'gas':'spikes'});
  }
  return {name,style,walls:blocks,water,traps};
}
/** Daño esperado por turno de un héroe con su mejor habilidad ofensiva. */
/** PA y PM base de todos los personajes. */
/**
 * Orden de turnos intercalado (estilo Dofus): cada bando se ordena por iniciativa y se alternan héroe y enemigo,
 * empezando por el bando con la iniciativa más alta (empate: héroes). Los que sobran del bando más numeroso van al final.
 */
export function turnOrder(heroes,foes){
  const byInit=list=>[...list].sort((a,b)=>b.initiative-a.initiative);
  const h=byInit(heroes),f=byInit(foes),out=[];
  let first=(f[0]?.initiative??-Infinity)>(h[0]?.initiative??-Infinity)?f:h,second=first===h?f:h;
  for(let i=0;i<Math.max(h.length,f.length);i++){if(first[i])out.push(first[i]);if(second[i])out.push(second[i]);}
  return out;
}
export const BASE_AP=6,BASE_MP=3,ENEMY_MP=4;
/**
 * PM con los que empieza su turno una unidad: base (héroe 3, enemigo 4, enemigo a distancia 3) + equipo + extra
 * − pérdidas de PM (ralentización, escarcha). La previsualización de movimiento del cliente usa la misma cuenta.
 */
export const turnMp=(u,extra=0)=>u.effects?.buried?0:Math.max(0,(u.enemy?(archetypeOf(u)==='ranged'?ENEMY_MP-1:ENEMY_MP):BASE_MP)+(u.stats?.movement||0)+extra+(u.effects?.haste?.value||0)-(u.effects?.slow?.value||0)-(u.effects?.chill?.value||0));
export function heroOffense(hero){
  const ap=BASE_AP+(hero.stats?.action||0);
  let best=0;
  classes[hero.classId].skills.forEach((_,i)=>{
    const skill=skillFor(hero,i);
    if(!skill||[...supportKinds,'dash','swap'].includes(skill[5])||!(skill[4]>0))return;
    const element=skillElement(hero,skill);
    const average=scaledDamage(hero,skill,(skill[3]+skill[4])/2);
    const area=skillOptions(skill).area?1.6:1;
    best=Math.max(best,average*area*Math.floor(ap/skill[1]));
  });
  return best*(1+critChance(hero)*.5);
}
/** Vida efectiva: la armadura quita 1 por cada 2 puntos a cada golpe físico (contra golpes de ~10). */
export const heroDefense=hero=>hero.max/(1-Math.min(.6,(hero.stats?.ward||0)/2/10));
/** Héroe "esperado" en un piso: nivel, una mejora de habilidad por piso y equipo medio. */
function expectedHero(classId,floor){
  const ranks=skillRanks(classId);
  for(let i=1;i<floor;i++){const k=ranks.findIndex(r=>r<3);if(k>=0)ranks[k]++;}
  const stats={action:0,ward:Math.floor((floor-1)/3)*2,critical:(floor-1)*.6};
  // Equipo medio: +5 % de daño por piso, además del +8 % por nivel.
  for(const key of damageKeys)stats[key]=LEVEL_DAMAGE*(floor-1)+5*(floor-1);
  const max=classes[classId].hp+(floor-1)*4+(floor-1)*3;
  return {classId,level:floor,skillRanks:ranks,stats,max};
}
/**
 * Escalado dinámico: compara el poder real del grupo con el esperado en ese piso.
 * Más daño del grupo → enemigos con más vida; más aguante → enemigos que pegan más.
 */
export function enemyScaling(floor,heroes){
  if(!heroes.length)return {hp:1,damage:1};
  let offense=0,expectedOffense=0,defense=0,expectedDefense=0;
  for(const hero of heroes){
    const base=expectedHero(hero.classId,floor);
    offense+=heroOffense(hero);expectedOffense+=heroOffense(base);
    defense+=heroDefense(hero);expectedDefense+=heroDefense(base);
  }
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  return {
    hp:Number(Math.pow(clamp(offense/expectedOffense,.7,2.2),.9).toFixed(2)),
    damage:Number(Math.pow(clamp(defense/expectedDefense,.7,2.2),.75).toFixed(2))
  };
}
// ───────────── Mapas creados en el editor ─────────────
/**
 * Un mapa creado: tamaño, casillas fuera del mapa (voids), obstáculos (walls, con variante opcional),
 * agua/lava, trampas y puntos de aparición. Pertenece a una zona (acto + tipo de sala) y tiene una
 * frecuencia: el % de veces que sale en lugar de un mapa aleatorio de esa zona.
 */
export const MAP_LIMITS={minW:6,maxW:20,minH:5,maxH:14};
export const ROOM_KINDS={any:'Cualquiera',normal:'Normal',elite:'Élite',boss:'Jefe'};
export const obstacleNames={
  crypt:['Columna rota','Sarcófago con velas','Huesos y escombros'],
  // Modelos de Meshy (isometric.js): lápida o cruz, árbol seco, matorral o tronco. El panteón solo va en el escenario.
  graveyard:['Lápida o cruz','Árbol seco','Matorral o tronco'],
  arcane:['Pebetero','Columna','Altar']
};
let customMaps=[];
/** Lista de mapas creados que usa el juego (el servidor y el modo solitario la cargan al empezar). */
export function setCustomMaps(list){customMaps=(Array.isArray(list)?list:[]).map(m=>{try{return cleanMap(m);}catch{return null;}}).filter(Boolean);}
/** Normaliza y valida un mapa (lanza un error con el motivo si no sirve). */
export function cleanMap(raw){
  const m=raw&&typeof raw==='object'?raw:{};
  const int=(v,lo,hi,def)=>{const n=Math.round(Number(v));return Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):def;};
  const width=int(m.width,MAP_LIMITS.minW,MAP_LIMITS.maxW,12),height=int(m.height,MAP_LIMITS.minH,MAP_LIMITS.maxH,8);
  const size=width*height;
  const cells=list=>[...new Set((Array.isArray(list)?list:[]).map(Number).filter(p=>Number.isInteger(p)&&p>=0&&p<size))].sort((a,b)=>a-b);
  const voids=cells(m.voids);
  const off=new Set(voids);
  const walls=cells(m.walls).filter(p=>!off.has(p));
  const blocked=new Set([...voids,...walls]);
  const water=cells(m.water).filter(p=>!blocked.has(p));
  water.forEach(p=>blocked.add(p));
  const traps=[];
  for(const t of Array.isArray(m.traps)?m.traps:[]){
    const pos=Number(t?.pos);
    if(!Number.isInteger(pos)||pos<0||pos>=size||blocked.has(pos)||traps.some(x=>x.pos===pos))continue;
    traps.push({pos,kind:t.kind==='gas'?'gas':'spikes'});
  }
  const trapSet=new Set(traps.map(t=>t.pos));
  const heroSpawns=cells(m.heroSpawns).filter(p=>!blocked.has(p)&&!trapSet.has(p)).slice(0,8);
  const enemySpawns=cells(m.enemySpawns).filter(p=>!blocked.has(p)&&!trapSet.has(p)&&!heroSpawns.includes(p)).slice(0,24);
  const wallVariants={},wallRotations={};
  for(const [k,v] of Object.entries(m.wallVariants||{})){const p=Number(k),n=Number(v);if(walls.includes(p)&&[0,1,2].includes(n))wallVariants[p]=n;}
  // Giro de cada obstáculo (0–3, en cuartos de vuelta). Sin dato, el juego usa el giro por defecto.
  for(const [k,v] of Object.entries(m.wallRotations||{})){const p=Number(k),n=Number(v);if(walls.includes(p)&&[0,1,2,3].includes(n))wallRotations[p]=n;}
  const name=String(m.name||'').trim().slice(0,40)||'Mapa sin nombre';
  const act=int(m.act,1,ACTS,1);
  const room=Object.hasOwn(ROOM_KINDS,m.room)?m.room:'any';
  const weight=int(m.weight,0,100,30);
  const id=/^[a-z0-9]{6,16}$/.test(m.id||'')?m.id:Math.random().toString(36).slice(2,10);
  return {id,name,act,room,weight,enabled:m.enabled!==false,width,height,voids,walls,wallVariants,wallRotations,water,traps,heroSpawns,enemySpawns,
    ...(m.author?{author:String(m.author).slice(0,24)}:{}),...(m.updated?{updated:Number(m.updated)||0}:{})};
}
/** Avisos de un mapa: no impiden guardarlo, pero el editor los muestra. */
export function mapWarnings(map){
  const m=cleanMap(map);
  const out=[];
  if(m.heroSpawns.length<4)out.push('Faltan puntos de aparición de héroes ('+m.heroSpawns.length+'/4): el juego completará el resto.');
  if(m.enemySpawns.length<8)out.push('Pocos puntos de enemigos ('+m.enemySpawns.length+'/8 recomendados): el juego añadirá casillas libres.');
  // Todas las casillas transitables conectadas (si no, habría zonas imposibles de alcanzar).
  const s={width:m.width,height:m.height,voids:m.voids};
  const blocked=new Set([...m.voids,...m.walls,...m.water]);
  const open=Array.from({length:m.width*m.height},(_,p)=>p).filter(p=>!blocked.has(p));
  if(open.length){
    const seen=new Set([open[0]]);
    for(const p of seen)for(const n of adjacent(s,p))if(!blocked.has(n))seen.add(n);
    if(seen.size<open.length)out.push((open.length-seen.size)+' casillas quedan aisladas: nadie puede llegar a ellas.');
  }else out.push('No hay casillas transitables.');
  if(!m.enabled)out.push('Desactivado: no sale en partidas.');
  else if(!m.weight)out.push('Frecuencia 0 %: no sale en partidas.');
  return out;
}
/** Mapas hechos a mano que trae el juego (maps.js), ya validados. */
const baseMaps=builtinMaps.map(m=>({...cleanMap(m),builtin:true}));
/** Probabilidad de que una sala sin mapa del editor use uno de los hechos a mano (con 20 por acto, siempre; el
 * generador de salas queda de reserva y para los tests). */
let BASE_MAP_CHANCE=1;
/** Cambia esa probabilidad (los tests de salas generadas la ponen a 0). */
export function setBaseMapChance(p){BASE_MAP_CHANCE=p;}
export {baseMaps};
/** Mapa hecho a mano para esta sala (o null): del acto actual y de su tipo de sala, sin repetir el anterior. */
function pickBaseMap(s,room,rng){
  if(rng()>=BASE_MAP_CHANCE)return null;
  const pool=baseMaps.filter(m=>m.act===actOf(s.floor)&&(m.room==='any'?room==='normal':m.room===room)&&m.id!==s.customMap?.id);
  return pool.length?pool[Math.floor(rng()*pool.length)]:null;
}
/** Mapa creado para esta sala (o null): se recorre la zona en orden aleatorio y cada uno se tira con su frecuencia. */
function pickCustomMap(s,room,rng){
  const pool=customMaps.filter(m=>m.enabled&&m.weight>0&&m.act===actOf(s.floor)&&(m.room==='any'||m.room===room));
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  return pool.find(m=>rng()*100<m.weight)||null;
}
// ───────────── Laboratorio de pruebas (editor de mapas) ─────────────
/** Lo que se puede poner de enemigo en el laboratorio: el muñeco, cada monstruo y cada jefe. */
export function labEnemyOptions(){
  const species=[...new Set(fauna.flatMap(f=>[...f.melee,...f.ranged,f.elite,f.extra]))];
  return [{id:'dummy',name:'Muñeco de prueba',group:'Pruebas'},
    ...species.map(id=>({id,name:monsterNames[id],group:'Monstruos'})),
    ...Object.entries(bosses).map(([id,b])=>({id:'boss:'+id,name:b.name,group:'Jefes'}))];
}
function labLineup(s){
  return s.lab.enemies.slice(0,12).map((entry,i)=>{
    const id='enemy'+i;
    if(entry.kind==='dummy'){
      const hp=Math.max(1,Math.min(99999,Math.round(Number(entry.hp)||999)));
      return {id,name:'Muñeco de prueba',look:'skeleton',dummy:true,boss:false,elite:false,enemy:true,resist:{},initiative:0,range:1,hp,damage:0,stats:{ward:0,movement:0},effects:{}};
    }
    if(String(entry.kind).startsWith('boss:')){
      const key=entry.kind.slice(5),info=bosses[key];
      if(!info)fail('Jefe desconocido.');
      return {id,name:info.name,look:key,boss:true,elite:false,enemy:true,initiative:info.initiative,range:info.range,
        hp:Math.round((48+s.floor*6)*info.hp),damage:4+s.floor,element:info.element,stats:{ward:4,movement:0},effects:{},cycle:0,resist:{...(bossResist[key]||{})}};
    }
    if(!monsterNames[entry.kind])fail('Monstruo desconocido.');
    const ranged=fauna.some(f=>f.ranged.includes(entry.kind));
    return monster(entry.kind,id,s.floor,{ranged,elite:!!entry.elite});
  });
}
/**
 * Combate de laboratorio: héroes con la clase, el nivel y las habilidades (y su nivel) que se elijan,
 * los enemigos que se elijan (o los normales de la zona), en un mapa creado o aleatorio, y trucos opcionales.
 * config: {act, room, map|null, heroes:[{classId, level, ranks:[0-3,…], passives:[id]}], enemies:[{kind, elite, hp}], immortal, infinite}
 */
export function labCombat(s,config,rng=Math.random){
  const c=config||{};
  s.lab={immortal:!!c.immortal,infinite:!!c.infinite,enemies:(Array.isArray(c.enemies)?c.enemies:[]).filter(e=>e&&e.kind)};
  s.players.forEach((p,i)=>{
    const h=c.heroes?.[i]||{};
    if(Object.hasOwn(classes,h.classId))p.classId=h.classId;
    p.labLevel=Math.max(1,Math.min(40,Math.round(Number(h.level)||1)));
    const count=classes[p.classId].skills.length;
    const ranks=Array.from({length:count},(_,k)=>Math.max(0,Math.min(3,Math.round(Number(h.ranks?.[k])||0))));
    if(!ranks.some(r=>r>0))ranks[0]=1;
    p.skillRanks=ranks;
    p.passives=(Array.isArray(h.passives)?h.passives:[]).filter(id=>passivesFor(p.classId).some(card=>card.id===id));
  });
  const act=Math.max(1,Math.min(ACTS,Math.round(Number(c.act)||c.map?.act||1)));
  const room=['normal','elite','boss'].includes(c.room)?c.room:'normal';
  const map=c.map?{...cleanMap(c.map),act,room}:null;
  s.route=makeRoute(rng,act);
  s.act=act;s.bossKills=0;
  s.floor=actStart(act)+(room==='boss'?actLength(act):room==='elite'?4:2)-1;
  s.testMap=map;
  openFloor(s,rng,room==='elite',room==='boss'&&!s.lab.enemies.length?actBosses[act-1][1][0]:null);
}
/** Partida de prueba desde el editor: empieza directamente en un combate de esa zona con ese mapa. */
export function testCustomMap(s,raw,rng=Math.random){
  const map=cleanMap(raw);
  s.route=makeRoute(rng,map.act);
  s.act=map.act;s.bossKills=0;
  s.floor=actStart(map.act)+(map.room==='boss'?actLength(map.act):map.room==='elite'?4:2)-1;
  s.testMap=map;
  openFloor(s,rng,map.room==='elite',map.room==='boss'?actBosses[map.act-1][1][0]:null);
}
/** Coloca un mapa creado en el estado (o uno de prueba desde el editor). */
function applyCustomMap(s,map){
  [s.width,s.height]=[map.width,map.height];
  s.voids=[...map.voids];s.shape=map.voids.length?'personalizado':'rectángulo';
  s.roomForm='custom';s.roomFormName=map.builtin?'Mapa del acto':'Mapa del editor';
  return {name:map.name,style:'custom',walls:[...map.walls],water:[...map.water],traps:map.traps.map(t=>({...t}))};
}
function openFloor(s,rng,elite=false,boss=null) {
  // Partidas guardadas con un jefe que ya no existe (Jungla e Infierno, eliminados): el jefe final de su acto.
  if(boss&&!bosses[boss])boss=actBosses[actOf(s.floor+1)-1][1][0];
  s.phase='combat';
  s.vote=null;
  s.event=null;
  s.mods=s.pending||{};
  s.pending={};
  s.training=false;
  s.floor++;
  s.rounds=1;
  s.mapSeed=randomSeed(rng);
  const mapRng=floorRandom(s.mapSeed);
  // Formas de sala: unas ayudan al cuerpo a cuerpo (pequeñas), otras a la distancia (largas, amplias).
  const extra=s.players.length-1;
  // Mapa creado en el editor: el de prueba (s.testMap) o uno de la zona según su frecuencia.
  const roomKind=boss?'boss':elite?'elite':'normal';
  const custom=s.testMap||pickCustomMap(s,roomKind,mapRng)||pickBaseMap(s,roomKind,mapRng);
  s.testMap=null;
  s.customMap=custom?{id:custom.id,name:custom.name}:null;
  s.wallVariants=custom?{...custom.wallVariants}:{};
  s.wallRotations=custom?{...custom.wallRotations}:{};
  let layout;
  if(custom)layout=applyCustomMap(s,custom);
  else{
    const forms=roomForms(extra,mapRng);
    const form=s.floor===1?forms[0]:pick(forms.filter(f=>f.key!==s.roomForm),mapRng);
    s.roomForm=form.key;s.roomFormName=form.name;
    [s.width,s.height]=[form.w,form.h];
    Object.assign(s,contour(s,mapRng));
  }
  s.act=actOf(s.floor);
  s.biome=actBiomes[s.act-1];
  // Nubes de Carne podrida y humos: son de la sala; antes pasaban a la siguiente y salía una nube sin nada debajo.
  s.glyphs=[];s.guardZones=[];s.snares=[];s.rotClouds=[];s.smokes=[];
  const w=s.width;
  const mid=Math.floor(s.height/2);
  layout||=makeLayout(s,mapRng);
  s.layoutName=layout.name;
  s.layoutStyle=layout.style;
  s.walls=layout.walls;
  s.water=layout.water;
  // Sin trampas en el Cementerio (acto 1) ni en el Santuario (acto 3): no pegaban ahí (13/12/2026, se sustituirán por
  // otra cosa). Solo la Cripta las conserva; los mapas que traen ^ o g en esos actos salen sin ellas.
  s.traps=s.act===1||s.act===3?[]:layout.traps;
  const trapCells=new Set(s.traps.map(t=>t.pos));
  const free=Array.from({length:w*s.height},(_,pos)=>pos).filter(pos=>onBoard(s,pos)&&!s.walls.includes(pos)&&!s.water.includes(pos)&&!trapCells.has(pos));
  const rightScore=pos=>(pos%w)*4-Math.abs(Math.floor(pos/w)-mid);
  // Mapa creado: sus puntos de aparición primero; si faltan, las casillas libres más a la derecha.
  const heroPositions=custom?[...custom.heroSpawns.filter(p=>free.includes(p)),...[...free].filter(p=>!custom.heroSpawns.includes(p)&&!custom.enemySpawns.includes(p)).sort((a,b)=>rightScore(b)-rightScore(a))].slice(0,s.players.length):
    s.floor===1?[0,-1,1,-2].map(y=>w*(mid+y)+w-2):
    [...free].sort((a,b)=>rightScore(b)-rightScore(a)).slice(0,s.players.length);
  const heroes=s.players.map((p,i)=>{
    const previous=s.units.find(u=>u.id===p.id);
    const level=s.lab?(p.labLevel||1):s.floor;
    p.level=level;
    p.xp=0;
    p.trained=true;
    const {stats,max}=heroStats(p,level);
    return {id:p.id,name:p.name,classId:p.classId,color:p.color,level,skillRanks:[...p.skillRanks],passives:[...(p.passives||[])],initiative:classes[p.classId].initiative,stats,max,
      // La vida NO se recupera de sala a sala: se conserva la que quedaba (más lo que suba la vida máxima).
      // Quien cayó vuelve con el 10 %.
      hp:!previous?max:previous.hp>0?Math.max(1,Math.min(max,previous.hp+Math.max(0,max-(previous.max||max)))):Math.ceil(max*.1),
      pos:heroPositions[i],effects:{}};
  });
  const lineup=s.lab?.enemies?.length?labLineup(s):encounter(s.floor,s.players.length,{elite,boss,rng:floorRandom((s.mapSeed^0x9e3779b9)>>>0)});
  const scale=s.lab?{hp:1,damage:1}:enemyScaling(s.floor,heroes);
  s.scaling=scale;
  if(s.mods.startHpPct)for(const hero of heroes)hero.hp=Math.max(1,Math.min(hero.hp,Math.ceil(hero.max*s.mods.startHpPct)));
  const spawns=custom?custom.enemySpawns.filter(p=>free.includes(p)&&!heroPositions.includes(p)):
    s.floor===1?Array.from({length:(s.height-2)*2},(_,i)=>w*(1+Math.floor(i/2))+1+i%2):
    free.filter(pos=>!heroPositions.includes(pos)).sort((a,b)=>a%w-b%w).slice(0,Math.max(12,lineup.length*2));
  // Si el mapa creado no tiene bastantes puntos de enemigos, se usan las casillas libres más a la izquierda.
  if(custom&&spawns.length<lineup.length)spawns.push(...free.filter(p=>!heroPositions.includes(p)&&!spawns.includes(p)).sort((a,b)=>a%w-b%w).slice(0,lineup.length-spawns.length));
  const foes=lineup.map(u=>{
    const pos=spawns.splice(roll(0,spawns.length-1,mapRng),1)[0];
    const hp=Math.max(1,Math.round(u.hp*(s.mods.enemyHp||1)*scale.hp));
    return {...u,hp,max:hp,damage:Math.max(1,Math.round(u.damage*scale.damage)),pos};
  });
  s.units=turnOrder(heroes,foes);
  s.turn=0;
  note(s,'Piso '+s.floor+' · '+s.layoutName+' · '+(s.roomFormName||'Sala').toLowerCase()+(s.voids.length&&!s.customMap?' · '+s.shape.toUpperCase():'')+(boss?' · '+bosses[boss].name:elite?' · Combate de élite':''),true);
  if(Math.abs(scale.hp-1)>=.05||Math.abs(scale.damage-1)>=.05)
    note(s,'Los enemigos se adaptan al poder del grupo: vida ×'+scale.hp.toFixed(2)+', daño ×'+scale.damage.toFixed(2)+'.');
  const effects=modText(s.mods);
  if(effects)note(s,'Efectos de este combate: '+effects+'.');
  beginTurn(s);
}
export function lineOfSight(s,from,to,ignoreId) {
  let x=from%s.width,y=Math.floor(from/s.width);
  const tx=to%s.width,ty=Math.floor(to/s.width);
  const dx=Math.abs(tx-x),dy=Math.abs(ty-y);
  const sx=Math.sign(tx-x),sy=Math.sign(ty-y);
  // Los aliados de quien lanza no tapan la visión; los rivales sí.
  const caster=s.units.find(u=>u.id===ignoreId)||s.units.find(u=>alive(u)&&u.pos===from);
  const screens=s.units.filter(u=>alive(u)&&u.id!==ignoreId&&u.pos!==from&&u.pos!==to&&(!caster||!!u.enemy!==!!caster.enemy));
  // El vacío de las salas con contorno tapa la vista; el del Santuario arcano (plataformas flotantes), no.
  const blocked=new Set([...s.walls,...(s.biome==='arcane'?[]:s.voids||[]),...screens.map(u=>u.pos)]);
  let ix=0,iy=0;
  while(ix<dx||iy<dy) {
    const cross=(1+2*ix)*dy-(1+2*iy)*dx;
    if(cross===0) {
      // La línea pasa justo por la esquina: dos bloques en diagonal no la tapan.
      x+=sx;y+=sy;ix++;iy++;
    } else if(cross<0){x+=sx;ix++;}
    else {y+=sy;iy++;}
    if(blocked.has(y*s.width+x))return false;
  }
  return true;
}
/** ¿Pisar esta casilla le hace daño a esta unidad, y lo puede ver? (trampas del mapa, Trampitas y zonas de En guardia!). */
function hazardFor(s,unit,pos){
  if(floats(unit))return 0;
  if(s.traps?.some(t=>t.pos===pos))return 1;
  for(const t of s.snares||[]){
    if(!t.visible||distance(s,t.pos,pos)>(t.trigger??1))continue;
    const owner=s.units.find(u=>u.id===t.owner);
    const skill=owner&&classes[owner.classId]?.skills.find(k=>k[0]===t.skill);
    if(skillOptions(skill||[]).anyone||(owner&&!!owner.enemy!==!!unit.enemy))return 1;
  }
  for(const z of s.guardZones||[]){
    const owner=s.units.find(u=>u.id===z.owner);
    if(owner&&alive(owner)&&!!owner.enemy!==!!unit.enemy&&!z.hit?.includes(unit.id)&&distance(s,owner.pos,pos)<=(z.size||2))return 1;
  }
  return 0;
}
/**
 * Caminos desde la unidad a cada casilla alcanzable en «limit» pasos. Entre los caminos posibles elige el que pisa
 * menos trampas visibles y, a igualdad, el más corto (aunque dé un rodeo, si le llegan los PM).
 */
/** Caminos de una unidad hasta `limit` pasos. `throughAllies`: solo para planear hacia dónde ir (los enemigos no cruzan
 *  a sus aliados al moverse, pero así saben qué hueco buscar aunque un aliado tape el camino más corto). */
export function paths(s,unit,limit,throughAllies=false) {
  if(!onBoard(s,unit.pos))return new Map();
  const occupied=new Set([...s.walls,...(s.water||[]),...s.units.filter(alive).map(u=>u.pos)]);
  // Incorpóreos (espectro, Plañidera): cruzan obstáculos y unidades, pero no pueden acabar encima.
  const ghost=ethereal(unit);
  const crowd=!ghost&&throughAllies,flying=!ghost&&floats(unit);
  const blocked=ghost?new Set():new Set([...s.walls,...(flying?[]:s.water||[]),...s.units.filter(u=>alive(u)&&(!crowd||!u.enemy)).map(u=>u.pos)]);
  const best=new Map([[unit.pos,{h:0,path:[]}]]);
  let frontier=[{pos:unit.pos,h:0,path:[]}];
  for(let step=0;step<limit&&frontier.length;step++){
    const next=new Map();
    for(const node of frontier)for(const to of adjacent(s,node.pos)){
      if(blocked.has(to))continue;
      const h=node.h+hazardFor(s,unit,to);
      const known=best.get(to);
      // Solo sigue un camino si llega antes o pisando menos trampas que cualquiera anterior.
      if(known&&known.h<=h)continue;
      const prev=next.get(to);
      if(prev&&prev.h<=h)continue;
      next.set(to,{pos:to,h,path:[...node.path,to]});
    }
    for(const node of next.values())best.set(node.pos,{h:node.h,path:node.path});
    frontier=[...next.values()];
  }
  best.delete(unit.pos);
  if(ghost||crowd||flying)for(const pos of occupied)best.delete(pos);
  return new Map([...best].map(([pos,{path}])=>[pos,path]));
}
export const reachable=(s,unit,limit)=>new Map([...paths(s,unit,limit)].map(([pos,path])=>[pos,path.length]));
/** Tope de las resistencias elementales (enemigos y, más adelante, héroes). Las debilidades no tienen tope. */
export const RESIST_CAP=50;
/**
 * Armadura (estilo Terraria): cada 2 puntos quitan 1 de daño a cada golpe FÍSICO;
 * el daño elemental solo lo frenan las resistencias.
 */
export const armorPoints=target=>Math.max(0,(target.stats?.ward||0)+(target.effects?.graveWard?.value||0));
export const armorReduction=(target,element)=>element==='physical'?Math.floor(armorPoints(target)/2):0;
function netDamage(target,raw,element,critical,extra=0){
  // «physical:fire» = golpe de arma con elemento: armadura (por ser físico) + resistencia de su elemento.
  const [first,second]=String(element).split(':');
  const physical=first==='physical';
  const resistOf=second||first;
  // Resistencia (o debilidad, si es negativa) al elemento. Dardo pestilente: −N a todas las resistencias.
  const resist=Math.max(-100,Math.min(RESIST_CAP,(target.resist?.[resistOf]||0)-(target.effects?.corrode?.value||0)));
  const taken=physical?passiveEffects(target).takenPhysical||0:0;
  const total=(raw+extra)*(critical?1.5:1)*(1-resist/100)*(1+taken/100);
  // La armadura resta al final, después de multiplicadores; siempre entra al menos 1.
  return Math.max(raw+extra>0?1:0,Math.round(total)-(physical?armorReduction(target,'physical'):0));
}
export const critChance=unit=>Math.min(1,.12+(unit.stats?.critical||0)/100);
export function damagePreview(unit,target,skill,scale=1){
  if([...supportKinds,'dash','swap'].includes(skill[5])||!(skill[4]>0))return null;
  const element=skillElement(unit,skill);
  const armor=armorType(unit,skill);
  const extra=target.effects?.expose?.value||0;
  const range=critical=>[skill[3],skill[4]].map(base=>netDamage(target,scaledDamage(unit,skill,base,scale),armor,critical,extra));
  return {normal:range(false),critical:range(true),chance:Math.min(1,critChance(unit)+(skillOptions(skill).crit||0)/100),element};
}
/** Azar de la acción en curso (lo fijan act y tick): lo usan los talentos, que se tiran dentro de hit. */
let luck=Math.random;
/** Parte del daño que pierde un enemigo por cada PA que le quitan (tienen 4 y un solo ataque por turno). */
export const ENEMY_AP_LOSS=.25;
/** Escalofrío, Pirómano y Cortocircuito: estado extra según el elemento del golpe directo de un héroe. */
function elementTalents(s,actor,target,damage,element){
  if(actor.enemy||!target.enemy||!actor.passives?.length||!s.units.includes(actor))return;
  const pe=passiveEffects(actor);
  const lucky=pct=>pct>0&&luck()*100<pct;
  if(element==='ice'&&lucky(pe.iceSlow)){drainMp(s,target,1,1,'Escalofrío');}
  if(element==='fire'&&lucky(pe.fireBurn))ignite(s,target,damage,'fire');
  // Los PA no se acumulan: si ya le faltan, no se anuncia otro «−1 PA» que no quitaría nada.
  if(element==='lightning'&&lucky(pe.shockDrain)&&!target.effects.weak){
    effect(target,'weak',1,1);
    emit(s,{kind:'buff',tone:'ap',unit:target.id,pos:target.pos,text:'−1 PA'});
    logPart(s,target,{a:-1,w:'Cortocircuito'});
  }
}
export function hit(s,actor,target,raw,kind='damage',critical=false,element='physical',burns=true) {
  // Contagio: quien lo sufre hace un N % menos de daño.
  if(kind==='damage'&&actor?.effects?.feeble)raw=Math.max(1,Math.round(raw*(1-actor.effects.feeble.value/100)));
  // Un enemigo sin todos sus PA golpea más flojo (no los gasta como los héroes: solo ataca una vez).
  // Si ya pega menos por Contagio o Desarme, no se suma: esos ya traen su propia rebaja.
  if(kind==='damage'&&actor?.enemy&&actor.effects?.weak&&!actor.effects.feeble)raw=Math.max(1,Math.round(raw*Math.max(.25,1-ENEMY_AP_LOSS*actor.effects.weak.value)));
  const extra=kind==='damage'?(target.effects.expose?.value||0):0;
  const guard=kind==='damage'&&target.enemy&&actor!==target?monsterTraits[target.look]||{}:{};
  // Fase (espectro arcano): esquiva uno de cada cuatro golpes (sin azar, para que se pueda contar).
  if(guard.dodge&&(target.dodges=(target.dodges||0)+1)%guard.dodge===0){
    emit(s,{kind:'dodge',unit:target.id,pos:target.pos});
    caused(s,actor,null,()=>logState(s,target,'dodge'));
    return;
  }
  // Escudo arcano (hechicero del vacío): el primer golpe que recibe en cada turno hace la mitad.
  let warded=false,blocked=0,revealed=false;
  if(guard.arcaneWard){
    const key=s.rounds+':'+s.turn;
    if(target.wardTurn!==key){target.wardTurn=key;raw=Math.max(1,Math.floor(raw/2));warded=true;}
  }
  let incoming=netDamage(target,raw,element,critical,extra);
  // «physical:fire» cuenta como fuego para los talentos.
  const school=String(element).split(':').at(-1);
  element=String(element).split(':')[0];
  // Escudos (Escudo sagrado y En guardia!): vida extra que se gasta antes que los PV.
  for(const key of ['shield','barrier']){
    const guard=target.effects[key];
    if(!guard||incoming<=0)continue;
    const absorbed=Math.min(guard.value,incoming);
    guard.value-=absorbed;incoming-=absorbed;blocked+=absorbed;
    if(guard.value<=0)delete target.effects[key];
    emit(s,{kind:'block',unit:target.id,pos:target.pos,amount:absorbed});
  }
  const damage=Math.min(target.hp,incoming);
  target.hp-=damage;
  // Quien está invisible se deja ver en cuanto hace daño directo (no por sangrados ni venenos).
  if(kind==='damage'&&actor?.effects?.invisible&&actor!==target&&s.units.includes(actor)){
    delete actor.effects.invisible;revealed=true;
  }
  // Laboratorio: «no morir» deja a los héroes con 1 PV.
  if(s.lab?.immortal&&!target.enemy&&target.hp<=0)target.hp=1;
  if(target.hp>0)target.lastHit=damage;
  emit(s,{kind,unit:target.id,pos:target.pos,from:actor.pos,amount:damage,critical,element});
  logDamage(s,actor,target,{d:damage,e:element==='physical'&&school!=='physical'?school:element,...(critical?{c:1}:{}),...(blocked?{b:blocked}:{}),...(extra?{v:extra}:{}),...(target.hp<=0?{k:1}:{})});
  if(warded)logState(s,target,'half');
  if(revealed)logState(s,actor,'reveal');
  // Vampirismo de los héroes: un % de cada golpe, redondeado y con mínimo de 1 PV por golpe que haga daño.
  const leech=!actor.enemy&&kind==='damage'&&actor!==target?actor.stats?.leech||0:0;
  if(leech>0&&damage>0&&alive(actor)){
    const heal=Math.min(actor.max-actor.hp,rotHeal(actor,Math.max(1,Math.round(damage*leech/100))));
    if(heal>0){actor.hp+=heal;emit(s,{kind:'heal',unit:actor.id,from:actor.pos,pos:actor.pos,amount:heal});logPart(s,actor,{h:heal,w:'vampirismo'});}
  }
  // Refracción (gólem de cristal): devuelve parte del daño mágico (hechizos, no golpes de arma) a quien lo lanzó.
  if(guard.refract&&damage>0&&['magic','fire','ice','lightning'].includes(element)&&s.units.includes(actor)&&alive(actor)&&!actor.enemy){
    const back=Math.max(1,Math.round(damage*guard.refract));
    emit(s,{kind:'spell',effect:'arcane',actor:target.id,from:target.pos,pos:actor.pos,element:'magic',trigger:true});
    const mirror={name:'Refracción',pos:target.pos};
    caused(s,mirror,mirror.name,()=>hit(s,mirror,actor,back,'damage',false,'magic'));
  }
  if(target.hp<=0){releaseMinions(s,target);if(monsterTraits[target.look]?.rotten)rotCloud(s,target);if(target.enemy&&monsterTraits[target.look]?.split)splitSlime(s,target);}
  // Golpes de fuego (monstruos, glifos, hechizos) prenden; el hielo apaga.
  else{
    if((kind==='damage'||kind==='glyph')&&(burns||element!=='fire'))ignite(s,target,damage,element);
    if(kind==='damage'&&damage>0)elementTalents(s,actor,target,damage,school);
  }
}
/** Carne podrida: el zombi deja al morir una nube de una ronda (baja al empezar cada turno). */
function rotCloud(s,unit){
  (s.rotClouds||=[]).push({cells:[unit.pos],left:s.units.filter(alive).length+1,value:2+Math.floor((s.floor||1)/4)});
  emit(s,{kind:'spell',effect:'poison',from:unit.pos,pos:unit.pos,area:[unit.pos],element:'chaos',trigger:true});
  logPart(s,unit,'deja una nube de podredumbre');
}
/** Pisar o empezar el turno en una nube de podredumbre envenena a los héroes. */
function rotCheck(s,unit){
  if(unit.enemy||!alive(unit))return;
  const cloud=s.rotClouds?.find(z=>z.cells.includes(unit.pos));
  if(!cloud)return;
  effect(unit,'poison',cloud.value,2);
  const source={name:'Nube de podredumbre'};
  caused(s,source,source.name,()=>logDot(s,unit,'poison'));
}
/** Sepulturero: +4 de armadura mientras esté pegado a una lápida o tumba (obstáculo o tumba abierta). */
function graveCheck(s,unit){
  if(unit?.look!=='gravedigger')return;
  const near=adjacent(s,unit.pos).some(p=>s.walls.includes(p)||s.water?.includes(p)||s.traps?.some(t=>t.pos===p&&t.kind==='gas'));
  if(near)unit.effects.graveWard={value:4,turns:99};else delete unit.effects.graveWard;
}
/** Al morir un invocador, sus invocaciones se deshacen con él. */
function releaseMinions(s,owner){
  for(const minion of s.units.filter(u=>u.minion===owner.id&&u.hp>0)){
    const amount=minion.hp;
    minion.hp=0;
    emit(s,{kind:'damage',unit:minion.id,pos:minion.pos,from:owner.pos,amount});
    logPart(s,minion,{k:1,w:'cae con '+owner.name});
  }
}
/**
 * Quemadura: un golpe de fuego deja al objetivo ardiendo 2 turnos; al empezar cada uno de sus
 * turnos recibe un cuarto del golpe como daño de fuego. El hielo la apaga.
 */
function ignite(s,target,dealt,element){
  if(!alive(target))return;
  if(element==='ice'&&target.effects.burn){delete target.effects.burn;logState(s,target,'unburn');return;}
  if(element!=='fire'||!(dealt>0))return;
  effect(target,'burn',Math.max(1,Math.ceil(dealt/4)),2);
  logDot(s,target,'burn');
}
function effect(unit,key,value,turns) {
  const previous=unit.effects[key];
  unit.effects[key]={value:Math.max(previous?.value||0,value),turns:Math.max(previous?.turns||0,turns)};
}
/**
 * Apunta una pérdida de PM («slow» o «chill») para el próximo turno de la unidad. Se acumula: −2 y −1 = −3.
 * Si la sufre en su propio turno (p. ej. al pisar una trampa), dura un turno más: los PM de este ya están repartidos y
 * el estado caducaría al acabarlo sin quitar nada. Lo que arrastraba de antes ya lo ha pagado este turno: no se suma.
 */
function loseMp(s,unit,key,value,turns=1){
  const acting=s.units[s.turn]===unit;
  if(acting)turns++;
  let previous=unit.effects[key];
  if(acting&&previous?.turns<=1)previous=null;
  unit.effects[key]={value:(previous?.value||0)+value,turns:Math.max(previous?.turns||0,turns)};
}
/** Quita PM para el próximo turno y lo anuncia (el número «−N PM» sale bajo el daño). */
function drainMp(s,unit,value,turns,cause){
  loseMp(s,unit,'slow',value,turns);
  logPart(s,unit,{m:-value,...(cause?{w:cause}:{})});
  emit(s,{kind:'mp',unit:unit.id,pos:unit.pos,amount:value});
}
/** Fuerza de cada glifo según el piso: crece con la partida para que siga pesando. */
export function glyphPower(kind,floor=1){
  const f=Math.max(1,floor);
  if(kind==='poison')return {damage:3+Math.floor(f/4),element:'chaos',poison:2+Math.floor(f/5),turns:2};
  if(kind==='slow')return {damage:3+Math.floor(f/4),element:'magic',slow:2};
  if(kind==='seal')return {damage:6+Math.floor(f/2),element:'magic',slow:1};
  if(kind==='meteor')return {damage:7+Math.floor(f/2),element:'fire'};
  return {damage:7+Math.floor(f/2),element:'fire'};
}
/** Radio de los glifos de jefe (rombo de 13 casillas). */
export const GLYPH_RADIUS=2;
/** Aplica un glifo activo a un héroe: daño y, según el tipo, veneno o pérdida de PM. */
function triggerGlyph(s,g,unit) {
  const power=glyphPower(g.kind,s.floor);
  const source={name:glyphInfo[g.kind].name,pos:unit.pos};
  caused(s,source,source.name,()=>{
    hit(s,source,unit,power.damage,'glyph',false,power.element);
    if(!alive(unit))return;
    if(power.poison){effect(unit,'poison',power.poison,power.turns);logDot(s,unit,'poison');}
    if(power.slow)drainMp(s,unit,power.slow,1);
  });
}
export const trapInfo={
  spikes:{name:'Trampa de pinchos',description:floor=>'Al pisarla: '+(3+floor)+' de daño físico (la armadura lo reduce).'},
  gas:{name:'Trampa de gas',description:floor=>'Al pisarla: 2 de daño y veneno de '+(2+Math.floor(floor/2))+' PV durante 2 turnos.'}
};
/** Trampa al pisar una casilla: afecta a héroes y monstruos. */
function triggerTrap(s,trap,unit){
  const source={name:trapInfo[trap.kind].name,pos:unit.pos};
  caused(s,source,source.name,()=>{
    if(trap.kind==='spikes')return hit(s,source,unit,3+s.floor,'trap',false,'physical');
    hit(s,source,unit,2,'trap',false,'chaos');
    if(alive(unit)){effect(unit,'poison',2+Math.floor(s.floor/2),2);logDot(s,unit,'poison');}
  });
}
function applyGlyphs(s,unit,oldPos) {
  if(unit.enemy)return;
  for(const g of s.glyphs) {
    // Las cadenas solo se activan en el turno del jefe que las lanza.
    if(g.kind==='slow'||g.warn||!alive(unit)||!g.cells.includes(unit.pos)||g.cells.includes(oldPos))continue;
    triggerGlyph(s,g,unit);
  }
}
function move(s,unit,path,voluntary=true,blink=false,style=null) {
  const from=unit.pos;
  const traveled=[];
  if(!path.length||!alive(unit)||(voluntary&&s.mp===0))return;
  emit(s,{kind:'move',unit:unit.id,look:unit.look||unit.classId,from,path:traveled,...(blink?{blink:true}:{}),...(!voluntary&&!blink?{rush:true}:{}),...(style?{style}:{})});
  for(const pos of path) {
    if(!alive(unit)||(voluntary&&s.mp===0))break;
    if(voluntary)s.mp--;
    const previous=unit.pos;
    unit.pos=pos;
    traveled.push(pos);
    applyGlyphs(s,unit,previous);
    const trap=s.traps?.find(t=>t.pos===pos);
    if(trap&&alive(unit)&&!floats(unit))triggerTrap(s,trap,unit);
    if(s.guardZones?.length&&guardZoneCheck(s,unit,previous))break;
    if(s.snares?.length&&snareCheck(s,unit))break;
    scorchCheck(s,unit);
    if(s.rotClouds?.length)rotCheck(s,unit);
  }
  graveCheck(s,unit);
}
/** ¿Siguen unidas todas las casillas transitables del tablero? (el Colapso no puede partirlo en islas). */
function boardConnected(s){
  const open=Array.from({length:s.width*s.height},(_,pos)=>pos).filter(pos=>onBoard(s,pos)&&!s.walls.includes(pos)&&!s.water?.includes(pos));
  if(!open.length)return true;
  const seen=new Set([open[0]]);
  for(const pos of seen)for(const n of adjacent(s,pos))if(!s.walls.includes(n)&&!s.water?.includes(n))seen.add(n);
  return seen.size===open.length;
}
/** ¿Está la casilla pegada al vacío (fuera del mapa o hueco del contorno)? */
function nearVoid(s,pos){
  const x=pos%s.width,y=Math.floor(pos/s.width);
  return [[x+1,y],[x-1,y],[x,y+1],[x,y-1]].some(([a,b])=>a<0||b<0||a>=s.width||b>=s.height||s.voids?.includes(b*s.width+a));
}
/** Suelo ardiendo (Tierra quemada): un enemigo del lanzador que lo pisa o empieza su turno en él se quema. */
function scorchCheck(s,unit){
  if(!s.scorches?.length||!alive(unit))return;
  for(const z of s.scorches){
    const owner=s.units.find(u=>u.id===z.owner);
    if(!z.cells.includes(unit.pos)||!owner||!!owner.enemy===!!unit.enemy)continue;
    const had=!!unit.effects.burn;
    effect(unit,'burn',z.value,2);
    if(!had){const source={name:'Suelo en llamas'};caused(s,source,source.name,()=>logDot(s,unit,'burn'));}
  }
}
function beginTurn(s) {
  const u=s.units[s.turn];
  s.enemyPlan=null;
  // En guardia!: el escudo y la zona duran hasta el próximo turno del lanzador.
  if(s.guardZones?.length)s.guardZones=s.guardZones.filter(z=>z.owner!==u.id);
  // Bomba de humo: se disipa al empezar el siguiente turno de quien la lanzó.
  if(s.smokes?.length)s.smokes=s.smokes.filter(z=>z.owner!==u.id);
  // Tierra quemada: se apaga tras N turnos de quien la lanzó.
  if(s.scorches?.length){for(const z of s.scorches)if(z.owner===u.id)z.turns--;s.scorches=s.scorches.filter(z=>z.turns>0);}
  if(u.effects.barrier?.untilOwnTurn)delete u.effects.barrier;
  // Efectos que duran «hasta el próximo turno del lanzador» (Dardo pestilente).
  // Expansión de dominio: «skips» alarga esos efectos un turno más del lanzador.
  for(const other of s.units)for(const [key,st] of Object.entries(other.effects||{}))
    if(st.untilTurnOf===u.id){if(st.skips>0)st.skips--;else delete other.effects[key];}
  const bonus=u.enemy?{}:s.mods||{};
  s.casts={};s.castTargets={};
  s.ap=Math.max(1,(u.enemy?4:BASE_AP)+(u.stats?.action||0)+(bonus.ap||0)-(u.effects.weak?.value||0));
  // Los enemigos tienen 4 PM de base (uno más que los héroes).
  // Los de distancia, 3 PM (si no, disparan y huyen sin que se les pueda alcanzar).
  s.mp=turnMp(u,bonus.mp||0);
  if(monsterTraits[u.look]?.voidborn&&s.mp>0&&nearVoid(s,u.pos)){s.mp++;logged(s,{name:'Hija del vacío'},null,()=>logPart(s,u,{m:1}));}
  if(s.lab?.infinite&&!u.enemy){s.ap=99;s.mp=99;}
  s.turnStarted=Date.now();
  s.deadline=u.enemy?s.turnStarted+350:s.lab?null:s.turnStarted+60000;
  if(u.effects.poison)hit(s,{name:'Veneno',pos:u.pos},u,u.effects.poison.value,'poison',false,'chaos');
  if(u.effects.burn&&alive(u))hit(s,{name:'Quemadura',pos:u.pos},u,u.effects.burn.value,'burn',false,'fire');
  if(u.effects.bleed&&alive(u))hit(s,{name:'Sangrado',pos:u.pos},u,u.effects.bleed.value,'bleed',false,'neutral');
  // Invierno gélido: segundo golpe al empezar su turno.
  // Antes del golpe, un aviso visual (sin lanzador ni pose) para que el render dibuje el polvo de hielo sobre él.
  if(u.effects.winter&&alive(u)){const w=u.effects.winter;delete u.effects.winter;
    emit(s,{kind:'spell',effect:'chain',name:'Invierno gélido',from:u.pos,pos:u.pos,element:w.element||'ice',trigger:true,tick:true});
    hit(s,{name:'Invierno gélido',pos:u.pos},u,w.value,'damage',false,w.element||'ice');}
  // Tierra quemada: empezar el turno sobre el suelo ardiendo quema.
  scorchCheck(s,u);
  // Nubes de podredumbre: duran una ronda y envenenan a quien empiece el turno dentro.
  if(s.rotClouds?.length){for(const z of s.rotClouds)z.left--;s.rotClouds=s.rotClouds.filter(z=>z.left>0);rotCheck(s,u);}
  graveCheck(s,u);
  // Huesos tercos (esqueleto): recupera un poco de vida al empezar su turno.
  const regen=u.enemy&&alive(u)&&u.regen;
  if(regen&&u.hp<u.max){
    const amount=Math.min(u.max-u.hp,Math.max(1,Math.round(u.max*regen)));
    u.hp+=amount;emit(s,{kind:'heal',unit:u.id,from:u.pos,pos:u.pos,amount});logged(s,{name:'Huesos tercos'},null,()=>logPart(s,u,{h:amount}));
  }
  applyGlyphs(s,u,-1);
}
/** Congelamiento: dura 2 turnos del lanzador (uno más con Expansión de dominio). */
export const FROZEN_BONUS=35;
function freeze(s,caster,target){
  if(!alive(target))return;
  target.effects.frozen={value:1,turns:99,untilTurnOf:caster.id,skips:1+(caster.effects?.domain?.value||0)};
  logState(s,target,'frozen');
}
/** Golpe de hielo sobre un congelado: +35 % de daño, consume el estado y quita 1 PM extra. */
function frozenHit(target,element){
  if(element!=='ice'||!target.effects?.frozen)return 1;
  delete target.effects.frozen;target.frozenPending=true;
  return 1+FROZEN_BONUS/100;
}
function frozenAfter(s,target){
  if(!target.frozenPending)return;
  delete target.frozenPending;
  if(!alive(target))return;
  loseMp(s,target,'chill',1);
  emit(s,{kind:'mp',unit:target.id,pos:target.pos,amount:1});
  logPart(s,target,{m:-1,w:'hielo roto'});
}
/** Tramposa: al pisar su cruz, estalla y daña a los enemigos a ≤N casillas; luego los congela. */
function snareCheck(s,unit){
  for(const snare of s.snares||[]){
    const owner=s.units.find(u=>u.id===snare.owner);
    if(!owner||!alive(unit))continue;
    const index=classes[owner.classId]?.skills.findIndex(k=>k[0]===snare.skill);
    const skill=index>=0?skillFor(owner,index,true):null;
    const o=skill?skillOptions(skill):{};
    if(!o.anyone&&!!owner.enemy===!!unit.enemy)continue;
    if(distance(s,unit.pos,snare.pos)>(snare.trigger??1))continue;
    s.snares=s.snares.filter(t=>t!==snare);
    if(!skill)return true;
    // Trampita: solo a quien la pisa (aliado o enemigo): daño, veneno y a veces −1 PM.
    if(!o.blast){
      emit(s,{kind:'spell',effect:'poison',actor:owner.id,from:snare.pos,pos:snare.pos,area:[snare.pos],name:snare.skill,element:o.element,trigger:true});
      caused(s,owner,snare.skill,()=>{
        hit(s,owner,unit,scaledDamage(owner,skill,roll(skill[3],skill[4],Math.random)),'damage',false,armorType(owner,skill),false);
        if(alive(unit)&&o.poison){effect(unit,'poison',poisonValue(owner,o.poison),o.poisonTurns||2);logDot(s,unit,'poison');}
        if(alive(unit)&&o.slowChance&&Math.random()*100<o.slowChance)drainMp(s,unit,o.value||1,1);
      });
      return true;
    }
    const radius=o.blast||3;
    const victims=s.units.filter(u=>alive(u)&&!!u.enemy!==!!owner.enemy&&distance(s,u.pos,snare.pos)<=radius);
    emit(s,{kind:'spell',effect:'blast',actor:owner.id,from:snare.pos,pos:snare.pos,area:victims.map(u=>u.pos).concat(snare.pos),name:'Tramposa',element:'ice',trigger:true});
    caused(s,owner,snare.skill,()=>{
      for(const v of victims){
        const fall=Math.max(.6,1-.2*distance(s,v.pos,snare.pos));
        const mult=frozenHit(v,'ice');
        hit(s,owner,v,scaledDamage(owner,skill,roll(skill[3],skill[4],Math.random),fall*mult),'damage',false,armorType(owner,skill),false);
        if(v===unit)logPart(s,v,'pisa la trampa');
        frozenAfter(s,v);
      }
      // Primero el daño y después el Congelamiento (si no, la propia trampa lo consumiría).
      if(o.freeze)for(const v of victims)freeze(s,owner,v);
    });
    return true;
  }
  return false;
}
/** Detonadora: al acabar el turno del objetivo, estalla y quema a sus aliados a 2 casillas o menos. */
function detonate(s,unit){
  const d=unit.effects.detonate;delete unit.effects.detonate;
  const caster=s.units.find(u=>u.id===d.by)||{name:'Detonadora',pos:unit.pos,level:1};
  const victims=s.units.filter(u=>u!==unit&&alive(u)&&!!u.enemy===!!unit.enemy&&distance(s,u.pos,unit.pos)<=2);
  emit(s,{kind:'spell',effect:'blast',actor:caster.id,from:unit.pos,pos:unit.pos,area:victims.map(u=>u.pos).concat(unit.pos),name:'Detonación',element:'fire',trigger:true});
  logged(s,caster,'Detonación',()=>{
    note(s,unit.name+' estalla'+(victims.length?'':', sin nadie cerca'));
    for(const v of victims)hit(s,caster,v,d.value,'damage',false,'fire',false);
  });
}
function endEffects(unit) {
  for(const [name,cd] of Object.entries(unit.lateCooldowns||{}))(unit.cooldowns||={})[name]=cd+1;
  delete unit.lateCooldowns;
  for(const [key,status] of Object.entries(unit.effects)) {
    if(--status.turns<=0)delete unit.effects[key];
  }
  for(const [name,left] of Object.entries(unit.cooldowns||{}))if(left<=1)delete unit.cooldowns[name];else unit.cooldowns[name]=left-1;
  // Cada carga tiene su propia duración.
  for(const [name,list] of Object.entries(unit.stacks||{})){
    const rest=list.map(t=>t-1).filter(t=>t>0);
    if(rest.length)unit.stacks[name]=rest;else delete unit.stacks[name];
  }
}
function finish(s,rng) {
  if(!s.units.some(u=>!u.enemy&&alive(u))){
    s.phase='lost';
    s.result={points:runPoints({floor:s.floor,bossKills:s.bossKills,won:false})};
    return true;
  }
  if(s.units.some(u=>u.enemy&&alive(u)))return false;
  // Laboratorio de pruebas: sin recompensas; el combate termina y se puede reiniciar.
  if(s.lab){s.phase='won';note(s,'Laboratorio: combate terminado.',true);return true;}
  const bossFight=s.node?.kind==='boss';
  if(bossFight){
    s.bossKills=(s.bossKills||0)+1;
    // Respiro tras derrotar a un jefe: el grupo recupera la mitad de su vida.
    healParty(s,.5);
    note(s,'El jefe cae: el grupo recupera la mitad de su vida.');
  }
  s.phase=bossFight&&s.floor===TOTAL_FLOORS?'won':'reward';
  s.mods={};
  s.glyphs=[];
  const elite=s.node?.kind==='elite';
  s.picks=[];
  s.offers={};
  s.stock=[];
  s.turnStarted=Date.now();
  s.deadline=s.turnStarted+62500;
  if(s.phase==='reward'){
    s.training=true;
    for(const p of s.players){
      p.xp=100;
      p.trainOffer=rollTrainingOffer(p,rng,bossFight);
      p.trained=p.trainOffer.length===0;
      // Al principio, al menos 25 de tusi por combate (la tienda y la forja pueden salir en el piso 2 o 3).
      p.gold+=Math.round(Math.max(25,10+s.floor*4)*(elite?1.5:1)*goldGain(p));
      const ilvl=itemLevel(s,(elite?1:0)+(bossFight?2:0));
      const luck=elite?.35:0;
      s.offers[p.id]=Array.from({length:3},(_,i)=>adoptWeapon(p,rollItem(s,rng,{ilvl,bonus:luck,gear:elite&&i===0})));
    }
    s.stock=[];
    ambushBonus(s,rng);
    note(s,elite?'Victoria de élite · Botín mejorado y más tusi.':'Victoria · Elige botín y prepara tu equipo.',true);
  }else{
    for(const p of s.players)p.xp=100;
    s.result={points:runPoints({floor:s.floor,bossKills:s.bossKills,won:true})};
  }
  return true;
}
function advance(s,rng) {
  const ending=s.units[s.turn];
  if(ending?.guardPending&&alive(ending)){
    (s.guardZones||=[]).push({owner:ending.id,...ending.guardPending,hit:[]});
    delete ending.guardPending;
  }
  if(ending?.effects?.detonate&&alive(ending))detonate(s,ending);
  endEffects(ending);
  while(!finish(s,rng)){
    do {
      s.turn=(s.turn+1)%s.units.length;
      if(s.turn===0)s.rounds++;
    }while(!alive(s.units[s.turn]));
    beginTurn(s);
    if(alive(s.units[s.turn]))return;
  }
}
export const glyphInfo={
  damage:{name:'Glifo de brasas'},
  poison:{name:'Glifo de veneno'},
  slow:{name:'Glifo de cadenas'},
  seal:{name:'Sello del Umbral'},
  meteor:{name:'Lluvia de estrellas'}
};
/** Descripción de un glifo con sus valores reales en este piso. */
export function glyphText(kind,floor){
  const p=glyphPower(kind,floor);
  if(kind==='poison')return 'Al activarse en el turno del jefe, y al entrar o empezar el turno encima: '+p.damage+' de daño de sombra y veneno de '+p.poison+' PV durante 2 turnos.';
  if(kind==='seal')return 'Estalla en el siguiente turno del Rey del Umbral: '+p.damage+' de daño arcano y −1 PM a quien esté encima.';
  if(kind==='meteor')return 'Cae en el siguiente turno del Archimago: '+p.damage+' de daño de fuego a quien esté encima.';
  if(kind==='slow')return 'En cada turno del jefe: '+p.damage+' de daño arcano y −'+p.slow+' PM en el próximo turno de quien esté encima.';
  return 'Al activarse en el turno del jefe, y al entrar o empezar el turno encima: '+p.damage+' de daño de fuego.';
}
/** Casillas de un glifo centrado en pos: rombo de radio 2, recortado por muros y líquidos. */
export function glyphCells(s,center,radius=GLYPH_RADIUS){
  const out=[];
  for(let pos=0;pos<s.width*s.height;pos++){
    if(!onBoard(s,pos)||s.walls.includes(pos)||s.water?.includes(pos))continue;
    if(distance(s,center,pos)<=radius)out.push(pos);
  }
  return [center,...out.filter(pos=>pos!==center)];
}
function castGlyph(s,boss,heroes) {
  const existing=s.glyphs.find(g=>g.owner===boss.id);
  if(existing?.warn){
    existing.warn=false;
    logLine(s,boss,glyphInfo[existing.kind].name,'se activa');
    for(const hero of heroes.filter(h=>alive(h)&&existing.cells.includes(h.pos))){
      triggerGlyph(s,existing,hero);
    }
    return;
  }
  s.glyphs=s.glyphs.filter(g=>g.owner!==boss.id);
  const living=heroes.filter(alive);
  if(!living.length)return;
  const target=living.reduce((a,b)=>distance(s,boss.pos,a.pos)<=distance(s,boss.pos,b.pos)?a:b);
  // El centro puede estar pegado a un muro: el área se recorta. Se busca cubrir a más héroes,
  // y a igualdad, al más cercano y con el centro justo encima de alguien.
  let best=null;
  for(let pos=0;pos<s.width*s.height;pos++){
    if(!onBoard(s,pos)||s.walls.includes(pos)||s.water?.includes(pos))continue;
    const covered=living.filter(h=>distance(s,pos,h.pos)<=GLYPH_RADIUS);
    if(!covered.length)continue;
    const score=covered.length*10-distance(s,pos,target.pos)-covered.reduce((n,h)=>n+distance(s,pos,h.pos),0)*.2;
    if(!best||score>best.score)best={pos,score};
  }
  const center=best?.pos;
  if(center===undefined)return;
  const kinds=bosses[boss.look]?.glyphs||['damage'];
  const kind=kinds[(boss.glyphCycle||0)%kinds.length];
  boss.glyphCycle=(boss.glyphCycle||0)+1;
  s.glyphs.push({owner:boss.id,kind,cells:glyphCells(s,center),warn:true});
  emit(s,{kind:'spell',effect:'glyph',actor:boss.id,from:boss.pos,pos:center});
  logLine(s,boss,glyphInfo[kind].name,'marca el suelo');
}
/** Alcance actual de un monstruo (el escupitajo de la babosa llega más lejos cuando está listo). */
const reachOf=unit=>Math.max(1,unit.range-(unit.effects?.blind?.value||0));
/** Qué tan apetecible es un héroe: remata a quien pueda matar, va a por sanadores y frágiles. */
function priority(s,unit,hero,pos){
  const ward=armorPoints(hero);
  const lethal=hero.hp<=Math.max(1,unit.damage-(unit.range>1?0:Math.floor(ward/2)))?40:0;
  const healer=hero.classId==='mistico'?5:0;
  const fragile=Math.max(0,16-ward)*.3;
  return lethal+healer+fragile-hero.hp*.35-distance(s,pos,hero.pos)*.3;
}
function attackOptions(s,unit,heroes,pos){
  const reach=reachOf(unit);
  return heroes.filter(h=>alive(h)&&distance(s,pos,h.pos)<=reach&&lineOfSight(s,pos,h.pos,unit.id))
    .sort((a,b)=>priority(s,unit,b,pos)-priority(s,unit,a,pos));
}
// Trampas del mapa y trampas visibles de los héroes (Trampita); la Tramposa es oculta y no la esquivan.
const trapsOn=(s,path)=>path.filter(pos=>s.traps?.some(t=>t.pos===pos)||s.snares?.some(t=>t.visible&&distance(s,t.pos,pos)<=(t.trigger??1))).length;
/** Casillas peligrosas de un camino: trampas y glifos a punto de estallar. */
const hazardsOn=(s,path)=>trapsOn(s,path)+path.filter(pos=>s.glyphs?.some(g=>g.warn&&g.cells.includes(pos))).length;
/** Arquetipo de IA: los que atacan de lejos mantienen la distancia; el resto va de frente. */
export const archetypeOf=unit=>unit.range>1?'ranged':'melee';
export function planEnemy(s,unit,heroes){
  const routes=paths(s,unit,s.width*s.height);
  // Para elegir destino, como si sus aliados no estorbaran: si un aliado tapa el paso, no se rinde; se acerca por
  // casillas libres hasta donde pueda (los de atrás se atascaban tras los de delante o tras las invocaciones del jefe).
  const plans=paths(s,unit,s.width*s.height,true);
  const closeIn=unit.boss&&bosses[unit.look]?.closeIn;
  const ranged=archetypeOf(unit)==='ranged'&&!closeIn;
  const firing=[];
  for(const [pos,path] of [[unit.pos,[]],...routes]){
    const target=attackOptions(s,unit,heroes,pos)[0];
    if(!target)continue;
    const nearest=Math.min(...heroes.map(h=>distance(s,pos,h.pos)));
    const adjacent=heroes.filter(h=>distance(s,pos,h.pos)===1).length;
    // Distancia: dispara desde lo más lejos que permita su alcance y nunca pegado a un héroe.
    // Cuerpo a cuerpo: va de frente por el camino más corto.
    // Los que se acercan (closeIn) prefieren quedar a 2 casillas del héroe más cercano.
    const stance=ranged?Math.min(nearest,unit.range)*3-adjacent*10-(nearest===2?3:0):closeIn?-Math.abs(nearest-2)*2:-adjacent*.5;
    const score=priority(s,unit,target,pos)+stance-path.length*(ranged?.25:.6)-hazardsOn(s,path)*25;
    firing.push({path,score});
  }
  const local=firing.filter(option=>option.path.length<=s.mp).sort((a,b)=>b.score-a.score);
  if(local.length)return local[0].path;
  // Sin ataque posible este turno: destinos de ataque contando con que los aliados se apartarán.
  if(!firing.length)for(const [pos,path] of plans){
    if(!free(s,pos)||!attackOptions(s,unit,heroes,pos).length)continue;
    firing.push({path,score:0});
  }
  const approach=firing.sort((a,b)=>(a.path.length+hazardsOn(s,a.path)*8)-(b.path.length+hazardsOn(s,b.path)*8)||b.score-a.score)[0];
  if(approach){
    // Avanza sin detenerse sobre una trampa si puede evitarlo.
    let step=approach.path.slice(0,s.mp);
    while(step.length&&hazardsOn(s,[step.at(-1)]))step=step.slice(0,-1);
    if(step.length&&step.every(p=>free(s,p)))return step;
    // Un aliado tapa el camino: va a la casilla libre a su alcance (sin cruzar a nadie) que más le acerque al destino.
    const goal=approach.path.at(-1);
    const best=[...routes].filter(([,path])=>path.length<=s.mp&&!hazardsOn(s,path))
      .sort(([a,pa],[b,pb])=>distance(s,a,goal)-distance(s,b,goal)||pa.length-pb.length)[0];
    return best&&distance(s,best[0],goal)<distance(s,unit.pos,goal)?best[1]:[];
  }
  const nearest=pos=>Math.min(...heroes.map(hero=>distance(s,pos,hero.pos)));
  const available=[...routes].filter(([pos,path])=>path.length<=s.mp&&nearest(pos)<nearest(unit.pos)&&!hazardsOn(s,path));
  available.sort(([a,pa],[b,pb])=>nearest(a)-nearest(b)||pa.length-pb.length);
  return available[0]?.[1]||[];
}
/**
 * Rastro de los héroes que se esconden (invisibilidad, humo): los enemigos van a la última casilla donde los vieron y,
 * una vez allí, los rastrean hasta su posición real. Devuelve el trozo de camino de este turno, o [].
 */
function seekHidden(s,unit){
  const hidden=s.units.filter(u=>!u.enemy&&alive(u)&&hiddenUnit(s,u));
  if(!hidden.length||s.mp<=0)return [];
  const goals=hidden.map(h=>{const seen=s.lastSeen?.[h.id];return seen!=null&&distance(s,unit.pos,seen)>1?seen:h.pos;});
  const near=pos=>Math.min(...goals.map(g=>distance(s,pos,g)));
  const options=[...paths(s,unit,s.mp)].filter(([pos,path])=>near(pos)<near(unit.pos)&&!hazardsOn(s,path));
  options.sort(([a,pa],[b,pb])=>near(a)-near(b)||pa.length-pb.length);
  return options[0]?.[1]||[];
}
/** Apunta dónde se vio por última vez a cada héroe visible (para buscarlo si se esconde). */
function spotHeroes(s){
  for(const h of s.units)if(!h.enemy&&alive(h)&&!hiddenUnit(s,h))(s.lastSeen||={})[h.id]=h.pos;
}
/**
 * Tras atacar, los de distancia (y los murciélagos) se alejan con el movimiento que les quede:
 * buscan quedar fuera del alcance cuerpo a cuerpo, sin pasar por trampas.
 */
function retreat(s,unit,heroes){
  if(s.mp<=0||!alive(unit))return;
  if(archetypeOf(unit)!=='ranged'&&unit.look!=='bat'||unit.boss&&bosses[unit.look]?.closeIn)return;
  const living=heroes.filter(alive);
  if(!living.length)return;
  const nearest=pos=>Math.min(...living.map(h=>distance(s,pos,h.pos)));
  const here=nearest(unit.pos);
  // Solo se aleja si tiene a un héroe encima (a 2 casillas o menos).
  if(here>2)return;
  const options=[...paths(s,unit,s.mp)].filter(([pos,path])=>!hazardsOn(s,path)&&nearest(pos)>here);
  options.sort(([a,pa],[b,pb])=>nearest(b)-nearest(a)||pa.length-pb.length);
  if(options[0])move(s,unit,options[0][1]);
}
// ───────────── Camino entre pisos, eventos y votaciones ─────────────
export const nodeKinds={
  combat:{name:'Combate',description:'Enemigos normales y botín estándar.'},
  elite:{name:'Élite',description:'Enemigos más duros y un limo colosal extra. Botín mejor y 50 % más de tusi.'},
  event:{name:'Evento',description:'Un encuentro sin combate. El grupo vota entre varias opciones.'},
  shop:{name:'Tienda',description:'Un mercader: compra y vende con tusi. Sin combate. Se sigue cuando todos están listos.'},
  forge:{name:'Forja',description:'Un herrero: re-tira los stats de tu equipo o sube su rareza a cambio de tusi. Sin combate.'},
  boss:{name:'Jefe',description:'Cámara del jefe: un enemigo enorme con poderes propios.'}
};
/**
 * Fases sin prisa (mapa, eventos, tienda y forja): no hay reloj al entrar. Cuando al menos la mitad
 * del grupo está lista (o ha votado), empieza una cuenta atrás para el resto; si están todos, se sigue ya.
 */
export const READY_TIME=30000;
const majority=s=>Math.ceil(s.players.length/2);
function noTimer(s){s.turnStarted=Date.now();s.deadline=null;}
function armTimer(s,count){
  if(count>=majority(s)&&count<s.players.length&&s.deadline==null){
    s.turnStarted=Date.now();
    s.deadline=s.turnStarted+READY_TIME;
    note(s,'La mayoría está lista: '+READY_TIME/1000+' s para el resto.');
  }else if(count<majority(s)&&s.deadline!=null){
    s.deadline=null;
    note(s,'Ya no está lista la mayoría: se para la cuenta atrás.');
  }
}
/** Árbol de un acto: 8 pisos, 3-4 caminos por piso, jefe a mitad (piso 4) y al final (piso 8). */
export function makeRoute(rng,act=1){
  const rows=[];
  const [midBoss,endBoss]=actBosses[act-1].map(options=>options.length>1?pick(options,rng):options[0]);
  const length=actLength(act),mid=midBossFloor(act);
  for(let local=1;local<=length;local++){
    const floor=actStart(act)+local;
    if(local===mid||local===length){
      const boss=local===mid?midBoss:endBoss;
      rows.push([{id:act+'-'+local+'-0',floor,kind:'boss',boss,bossName:bosses[boss].name,x:.5,next:[]}]);
      continue;
    }
    const count=local===1?3:rng()<.5?4:3;
    const xs=count===4?[.12,.37,.63,.88]:[.18,.5,.82];
    const kinds=xs.map((_,i)=>{
      if(local<=2)return i===0?'combat':rng()<.4?'event':'combat';
      const r=rng();
      return r<.45?'combat':r<.7?'elite':'event';
    });
    if(local>2&&new Set(kinds).size===1)kinds[kinds.length-1]=kinds[0]==='event'?'combat':'event';
    // Tiendas solo en el mapa: siempre en el piso 3 y en el anterior al jefe final, a veces dos antes.
    if(local===3||local===length-1||(local===length-2&&rng()<.35))kinds[Math.floor(rng()*count)]='shop';
    // Forjas: siempre justo después del jefe intermedio y a veces en el piso 2 (no en el primer acto:
    // al empezar nadie lleva equipo y la forja no serviría de nada).
    if(local===mid+1||(act>1&&local===2&&rng()<.3)){const i=Math.floor(rng()*count);if(kinds[i]!=='shop')kinds[i]='forge';else kinds[(i+1)%count]='forge';}
    if(!kinds.some(kind=>kind==='combat'||kind==='elite'))kinds[['shop','forge'].includes(kinds[0])?count-1:0]='combat';
    rows.push(xs.map((x,i)=>({id:act+'-'+local+'-'+i,floor,kind:kinds[i],x,next:[]})));
  }
  // Ramas: cada sala lleva a la más cercana del piso siguiente y, a veces, se bifurca hacia una vecina.
  // Así cada decisión cierra caminos: no todo está conectado con todo.
  for(let r=0;r<rows.length-1;r++){
    const here=rows[r],next=rows[r+1];
    const nearest=x=>next.reduce((a,b)=>Math.abs(a.x-x)<=Math.abs(b.x-x)?a:b);
    for(const node of here){
      if(here.length===1||next.length===1){node.next=next.map(other=>other.id);continue;}
      const main=nearest(node.x);
      node.next=[main.id];
      if(rng()<.35){
        const side=next.filter(other=>other!==main&&Math.abs(other.x-node.x)<=.4)
          .sort((a,b)=>Math.abs(a.x-node.x)-Math.abs(b.x-node.x))[0];
        if(side)node.next.push(side.id);
      }
    }
    // Ninguna sala queda inalcanzable: la que nadie apunta recibe el camino de la sala más cercana de arriba.
    for(const other of next){
      if(here.some(node=>node.next.includes(other.id)))continue;
      here.reduce((a,b)=>Math.abs(a.x-other.x)<=Math.abs(b.x-other.x)?a:b).next.push(other.id);
    }
    for(const node of here)node.next.sort((a,b)=>next.findIndex(n=>n.id===a)-next.findIndex(n=>n.id===b));
  }
  return {act,rows,path:[],seen:[]};
}
const findNode=(s,id)=>s.route.rows.flat().find(node=>node.id===id);
function routeOptions(s){
  const row=s.route.rows[s.floor-actStart(s.route.act)];
  if(!row)return [];
  const current=s.node&&findNode(s,s.node.id);
  return current&&current.floor===s.floor?current.next:row.map(node=>node.id);
}
/** Pasa al siguiente piso del camino: vota si hay varias rutas, entra directamente si solo hay una. */
function openRoute(s,rng){
  // Ungüento: entre sala y sala recupera parte de la vida que falta (quien cayó no cuenta: vuelve con el 10 %).
  for(const p of s.players){
    const pct=passiveEffects(p).restHeal||0,hero=pct?heroOf(s,p):null;
    if(!hero||hero.hp<=0||hero.hp>=hero.max)continue;
    const amount=Math.max(1,Math.round((hero.max-hero.hp)*pct/100));
    hero.hp+=amount;note(s,p.name+' se aplica el ungüento: +'+amount+' PV.');
  }
  s.training=false;
  s.stock=[];
  s.ready=[];
  // Al vencer al jefe final del acto empieza el siguiente, con un árbol nuevo.
  if(s.floor>=actStart(s.route.act)+actLength(s.route.act)&&s.route.act<ACTS){
    s.route=makeRoute(rng,s.route.act+1);
    s.node=null;
    s.act=s.route.act;
    note(s,'Acto '+s.act+' · '+actNames[s.act-1]+'.');
  }
  const options=routeOptions(s);
  // El mapa se muestra siempre, aunque solo haya un camino.
  s.phase='map';
  s.event=null;
  s.vote={kind:'map',options,votes:{}};
  noTimer(s);
  note(s,'Piso '+(s.floor+1)+' · El grupo vota el camino.');
}
function enterNode(s,node,rng){
  s.node={id:node.id,kind:node.kind};
  s.route.path.push(node.id);
  if(node.kind==='event'){startEvent(s,rng);return;}
  if(node.kind==='shop'){startShop(s,rng);return;}
  if(node.kind==='forge'){startForge(s);return;}
  openFloor(s,rng,node.kind==='elite',node.boss||null);
}
function castVote(s,player,option,rng){
  if(!Number.isInteger(option)||option<0||option>=s.vote.options.length)fail('Opción inválida.');
  s.vote.votes[player.id]=option;
  note(s,player.name+' vota: '+voteLabel(s,option)+'.');
  if(s.players.every(p=>Object.hasOwn(s.vote.votes,p.id)))resolveVote(s,rng);
  else armTimer(s,Object.keys(s.vote.votes).length);
}
function voteLabel(s,option){
  if(s.vote.kind==='map')return nodeKinds[findNode(s,s.vote.options[option]).kind].name;
  return s.event.options[option].label;
}
/** Gana la opción más votada; en empate, la del anfitrión; sin votos, la primera. */
function resolveVote(s,rng){
  const counts=s.vote.options.map((_,i)=>Object.values(s.vote.votes).filter(v=>v===i).length);
  const best=Math.max(...counts);
  const tied=counts.map((c,i)=>c===best?i:-1).filter(i=>i>=0);
  const hostVote=s.vote.votes[s.players[0].id];
  const choice=tied.includes(hostVote)?hostVote:tied[0];
  note(s,'Decisión del grupo: '+voteLabel(s,choice)+'.');
  if(s.vote.kind==='map'){enterNode(s,findNode(s,s.vote.options[choice]),rng);return;}
  runEventOption(s,choice,rng);
}
const heroesOf=s=>s.units.filter(u=>!u.enemy);
const heroOf=(s,p)=>s.units.find(u=>u.id===p.id&&!u.enemy);
function healParty(s,pct){
  for(const hero of heroesOf(s))hero.hp=Math.min(hero.max,Math.max(hero.hp,0)+Math.ceil(hero.max*pct));
}
/** Bendición permanente para todo el grupo (power: daño de todos los tipos). */
function addBoon(s,key,value,players=s.players){
  for(const p of players){p.boons=p.boons||{};p.boons[key]=(p.boons[key]||0)+value;}
}
const weaker=(s,pct)=>{s.pending.startHpPct=Math.min(s.pending.startHpPct||1,pct);};
/** Una gema al azar con una calidad más de la que toca por nivel. */
const fineGem=(s,rng)=>makeGem(++s.itemId,pick(Object.keys(gems),rng),gemQuality(itemLevel(s))+1);
export function modText(mods={}){
  const parts=[];
  if(mods.ap)parts.push((mods.ap>0?'+':'−')+Math.abs(mods.ap)+' PA');
  if(mods.mp)parts.push((mods.mp>0?'+':'−')+Math.abs(mods.mp)+' PM');
  if(mods.enemyHp)parts.push('enemigos +'+Math.round((mods.enemyHp-1)*100)+' % de vida');
  if(mods.startHpPct)parts.push('empezáis con el '+Math.round(mods.startHpPct*100)+' % de vida');
  return parts.join(', ');
}
// ───────────── Eventos (al estilo de las decisiones con coste: sangre, tusi, equipo, apuestas, emboscadas) ─────────────
/** «T» de los eventos: el tusi de un combate normal en este piso, para que las cantidades crezcan con la partida. */
export const eventTusi=s=>Math.max(25,10+Math.max(1,s.floor)*4);
const T=eventTusi;
/** Quita a un jugador un % de su vida máxima (le deja al menos 1). Antes del primer combate, empieza el siguiente con menos. */
function hurtHero(s,p,pct){
  const hero=heroOf(s,p);
  if(hero){if(hero.hp>0)hero.hp=Math.max(1,hero.hp-Math.ceil(hero.max*pct));return;}
  weaker(s,1-pct);
}
function healHero(s,p,pct){const hero=heroOf(s,p);if(hero)hero.hp=Math.min(hero.max,Math.max(hero.hp,0)+Math.ceil(hero.max*pct));}
const giveItem=(s,p,item)=>{p.bag.push(adoptWeapon(p,item));tinker(s,p,item);return item;};
/** Manitas: al recibir una pieza de equipo (botín, tienda, eventos o inicio) a veces sube un grado de rareza. */
function tinker(s,p,item){
  const pct=passiveEffects(p).tinker||0;
  if(!pct||item?.kind!=='gear'||forgeBlock(item,'upgrade')||luck()*100>=pct)return;
  const before=item.name;
  forgeItem(item,'upgrade',luck);
  note(s,'Manitas: '+p.name+' mejora '+before+' → '+item.name+' ('+item.rarity.toLowerCase()+').');
}
/** Bishusha y Acaparador: tusi y objetos con los que se empieza la partida. */
function startingTalents(s,rng){
  for(const p of s.players){
    const pe=passiveEffects(p);
    if(pe.startGold){p.gold+=pe.startGold;note(s,p.name+' empieza con '+pe.startGold+' de tusi.');}
    const used=new Set();
    for(let i=0;i<(pe.startItems||0);i++){
      // Tres huecos distintos, para que no salgan tres cinturones.
      let item;
      for(let k=0;k<20;k++){item=rollItem(s,rng,{gear:true,maxGrade:1,ilvl:roll(1,5,rng)});if(!used.has(item.slot))break;}
      used.add(item.slot);giveItem(s,p,item);
    }
    if(pe.startItems)note(s,p.name+' empieza con '+pe.startItems+' objetos en la mochila.');
  }
}
const rareItem=(s,rng)=>rollItem(s,rng,{gear:true,minGrade:2,ilvl:itemLevel(s,1)});
const legendItem=(s,rng)=>rollItem(s,rng,{gear:true,minGrade:3,ilvl:itemLevel(s,1)});
function legendWeapon(s,rng){for(let i=0;i<60;i++){const item=legendItem(s,rng);if(item.slot==='weapon')return item;}return legendItem(s,rng);}
const hasClass=(s,id)=>s.players.some(p=>p.classId===id);
/** Cobra a un jugador; si no le llega, avisa y no cobra nada. */
function pay(s,p,amount){
  if(p.gold<amount){note(s,p.name+' no tiene '+amount+' de tusi.');return false;}
  p.gold-=amount;return true;
}
const skillName=(p,index)=>classes[p.classId].skills[index][0];
function setRank(s,p,index,rank){
  p.skillRanks[index]=rank;
  const hero=heroOf(s,p);
  if(hero)hero.skillRanks=[...p.skillRanks];
}
/** Mejora al azar una habilidad que ya tiene (máximo 3/3). */
function upgradeSkill(s,p,rng){
  const options=trainingChoices(p).filter(c=>c.rank>0);
  if(!options.length)return;
  const choice=pick(options,rng);
  setRank(s,p,choice.index,choice.rank+1);
  note(s,p.name+' mejora '+choice.name+' a '+(choice.rank+1)+'/3.');
}
/** Cambia una habilidad que tiene por otra de su clase que no tenga, con el mismo nivel. */
function transformSkill(s,p,rng){
  const known=p.skillRanks.map((r,i)=>r>0?i:-1).filter(i=>i>=0);
  const fresh=p.skillRanks.map((r,i)=>r===0?i:-1).filter(i=>i>=0);
  if(!known.length||!fresh.length){note(s,p.name+' no tiene nada que cambiar.');return;}
  const from=pick(known,rng),to=pick(fresh,rng),rank=p.skillRanks[from];
  setRank(s,p,from,0);setRank(s,p,to,rank);
  note(s,p.name+' cambia '+skillName(p,from)+' por '+skillName(p,to)+' ('+rank+'/3).');
}
/** Hasta 3 habilidades de su clase que aún no tiene, al azar. */
function freshSkills(p,rng){
  const fresh=p.skillRanks.map((r,i)=>r===0?i:-1).filter(i=>i>=0);
  for(let i=fresh.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[fresh[i],fresh[j]]=[fresh[j],fresh[i]];}
  return fresh.slice(0,3).map(index=>({index}));
}
/** Todo el equipo de un jugador: el puesto y el de la mochila. */
const allGear=p=>[...Object.values(p.equipment||{}),...p.bag.filter(i=>i.kind==='gear')];
const findOwned=(p,id)=>allGear(p).find(i=>i.id===id)||p.bag.find(i=>i.id===id);
/** Quita un objeto al jugador, esté en la mochila o puesto. */
function takeItem(s,p,id){
  const i=p.bag.findIndex(x=>x.id===id);
  if(i>=0)return p.bag.splice(i,1)[0];
  for(const [slot,item] of Object.entries(p.equipment||{}))if(item?.id===id){delete p.equipment[slot];return item;}
  return null;
}
/** Apuesta de tusi: con probabilidad `chance` multiplica lo apostado por `mult`; si no, lo pierde. */
function gamble(s,p,stake,chance,mult,rng){
  if(stake<=0){note(s,p.name+' no tiene tusi que apostar.');return;}
  if(rng()<chance){p.gold+=stake*(mult-1);note(s,p.name+' gana la apuesta: +'+stake*(mult-1)+' de tusi.');}
  else{p.gold-=stake;note(s,p.name+' pierde '+stake+' de tusi.');}
}
const wake=s=>{note(s,'¡El muerto despierta! Emboscada.');return {fight:'combat',bonus:{item:'rare',text:'El muerto vuelve a su tumba: un objeto raro para cada uno.'}};};
const readPage={label:'Leer una página',detail:'Mejora una habilidad tuya al azar. −4 vida máxima para siempre.',
  apply:(s,rng)=>{s.event.data.pages=(s.event.data.pages||0)+1;addBoon(s,'vitality',-4);for(const p of s.players)upgradeSkill(s,p,rng);return s.event.data.pages<3?{step:'page'}:{};}};
const closeTome={label:'Cerrar el tomo',detail:'No ocurre nada más.'};
const MAX_SPINS=5;
const spin={label:s=>'Tirar ('+T(s)+' de tusi)',
  detail:s=>'Premio al azar: '+3*T(s)+' tusi (25 %), gema buena (20 %), objeto raro (15 %), nada (25 %) o −20 % de vida (15 %).',
  apply:(s,rng)=>{
    for(const p of s.players){
      if(!pay(s,p,T(s)))continue;
      const r=rng();
      if(r<.25){p.gold+=3*T(s);note(s,p.name+': '+3*T(s)+' de tusi.');}
      else if(r<.45){giveItem(s,p,fineGem(s,rng));note(s,p.name+': una gema.');}
      else if(r<.6){giveItem(s,p,rareItem(s,rng));note(s,p.name+': un objeto raro.');}
      else if(r<.85)note(s,p.name+': nada.');
      else{hurtHero(s,p,.2);note(s,p.name+': la esfera le quema.');}
    }
    s.event.data.spins=(s.event.data.spins||0)+1;
    return s.event.data.spins<MAX_SPINS?{step:'again'}:{};
  }};
const standUp={label:'Plantarse',detail:'Os marcháis con lo que tengáis.'};
const leaveEvent={label:'Marcharse',detail:'No ocurre nada.'};
/**
 * Eventos por acto (1 Cementerio, 2 Cripta, 3 Santuario arcano). Cada opción puede:
 * - `when(s)`: solo aparece si se cumple (p. ej. una clase en el grupo);
 * - `apply(s,rng)`: su efecto; devuelve {step} para seguir en otro paso, {fight,bonus} para una emboscada o nada para acabar;
 * - `pick`: tras la votación, cada jugador elige algo suyo (kind gear/gem/item/skill) y `resolve` lo aplica.
 * Textos y detalles pueden ser funciones de s (las cantidades de tusi crecen con el piso). Imagen: tiles/events/<id>.jpg.
 */
export const events={
  gravedigger:{act:1,title:'El sepulturero',text:'Un viejo de manos negras cava una fosa a la luz de un farol. Es justo de tu tamaño. «Alguien tendrá que llenarla», murmura.',options:[
    {label:'Cavar con él',detail:'−6 vida máxima para siempre. Eliges 1 de 3 habilidades nuevas.',apply:s=>addBoon(s,'vitality',-6),
      pick:{kind:'skill',required:true,prompt:'Elige una habilidad nueva',choices:(s,p,rng)=>freshSkills(p,rng),
        resolve:(s,p,c)=>{if(!c)return;setRank(s,p,c.index,1);note(s,p.name+' aprende '+skillName(p,c.index)+'.');}}},
    {label:'Pagarle',detail:s=>'Pagas '+2*T(s)+' tusi: curación completa.',apply:s=>{for(const p of s.players)if(pay(s,p,2*T(s)))healHero(s,p,1);}},
    leaveEvent]},
  grave:{act:1,title:'Tumba sin nombre',text:'Una lápida lisa, sin nombre ni fecha. La tierra de encima está removida, como si alguien hubiera intentado salir… o entrar.',options:[
    {label:'Escarbar',detail:s=>'+'+T(s)+' tusi. 25 %: el muerto despierta y os embosca.',apply:(s,rng)=>{for(const p of s.players)p.gold+=T(s);return rng()<.25?wake(s):{step:'deeper'};}},
    leaveEvent],
    steps:{deeper:{text:'La pala choca con un ataúd de cerrojos oxidados. Dentro, algo araña la madera.',options:[
      {label:'Abrir el ataúd',detail:'Un objeto raro. 50 %: el muerto despierta y os embosca.',apply:(s,rng)=>{for(const p of s.players)giveItem(s,p,rareItem(s,rng));return rng()<.5?wake(s):{};}},
      {label:'Marcharse con lo que hay',detail:'No ocurre nada más.'}]}}},
  dice:{act:1,title:'Los dados del enterrador',text:'Un esqueleto con sombrero de copa agita un cubilete de hueso sobre un ataúd. «Los vivos siempre apuestan… y los muertos siempre cobran.»',options:[
    {label:'Apostar la mitad de tu tusi',detail:'50 %: la doblas. Si no, la pierdes.',apply:(s,rng)=>{for(const p of s.players)gamble(s,p,Math.floor(p.gold/2),.5,2,rng);}},
    {label:'Apostar todo tu tusi',detail:'35 %: lo triplicas. Si no, lo pierdes todo.',apply:(s,rng)=>{for(const p of s.players)gamble(s,p,p.gold,.35,3,rng);}},
    {label:'Apostar una pieza de equipo',detail:'Eliges una pieza no legendaria. 50 %: sube un grado de rareza. Si no, la pierdes.',
      pick:{kind:'gear',prompt:'Elige la pieza que te juegas',choices:(s,p)=>allGear(p).filter(i=>i.grade<3),
        resolve:(s,p,c,rng)=>{
          const item=c&&findOwned(p,c.id);
          if(!item)return;
          if(rng()<.5){forgeItem(item,'upgrade',rng);note(s,p.name+' gana: '+item.name+' sube a '+item.rarity.toLowerCase()+'.');}
          else{takeItem(s,p,item.id);note(s,p.name+' pierde '+item.name+'.');}
        }}},
    {label:'No jugar',detail:'El esqueleto se encoge de hombros.'}]},
  robbers:{act:1,title:'Saqueadores de tumbas',text:'Figuras con palas y cuchillos os cierran el paso entre las lápidas. «El camino tiene peaje, forasteros.»',options:[
    {label:'Luchar',detail:s=>'Combate de élite. Si ganáis: +'+2*T(s)+' tusi extra.',apply:s=>({fight:'elite',bonus:{gold:2*T(s),text:'Los saqueadores llevaban '+2*T(s)+' de tusi para cada uno.'}})},
    {label:'Pagar el peaje',detail:s=>'−'+2*T(s)+' tusi (o todo lo que tengas).',apply:s=>{for(const p of s.players)p.gold=Math.max(0,p.gold-2*T(s));}},
    {label:'Huir',detail:'−20 % de vida.',apply:s=>{for(const p of s.players)hurtHero(s,p,.2);}}]},
  blackmass:{act:1,title:'Misa negra',text:'Encapuchados rodean una vela negra sobre un altar de huesos. Os miran sin dejar de cantar: hay sitio para uno más.',options:[
    {label:'Ofrendar una pieza de equipo',detail:'Pierdes una pieza. Ganas daño para siempre según su rareza: +5 / +10 / +15 / +20 %.',
      pick:{kind:'gear',prompt:'Elige la pieza que ofrendas',choices:(s,p)=>allGear(p),
        resolve:(s,p,c)=>{const item=c&&takeItem(s,p,c.id);if(!item)return;addBoon(s,'power',item.grade+1,[p]);note(s,p.name+' ofrenda '+item.name+': +'+5*(item.grade+1)+' % de daño.');}}},
    {label:'Interrumpir la misa',detail:'Combate. Si ganáis: una gema buena extra.',apply:()=>({fight:'combat',bonus:{gem:true,text:'Entre las túnicas, una gema para cada uno.'}})},
    leaveEvent]},
  sarcophagus:{act:2,title:'Sarcófago de plomo',text:'Un sarcófago abierto guarda a un rey sin cabeza que aún aprieta un cetro contra el pecho. Del techo cuelgan cadenas tensas.',options:[
    {label:'Tomar el cetro',detail:'Un objeto legendario… y algo hace clic en el techo.',apply:(s,rng)=>{s.event.data.scepter={};for(const p of s.players)s.event.data.scepter[p.id]=giveItem(s,p,legendItem(s,rng)).id;return {step:'trap'};}},
    {label:'Dejarlo en paz',detail:'No ocurre nada.'}],
    steps:{trap:{text:'La losa del techo baja entre chirridos de cadenas. La salida se está cerrando.',options:[
      {label:'Sujetar la losa',detail:'−30 % de vida. Te quedas el cetro.',apply:s=>{for(const p of s.players)hurtHero(s,p,.3);}},
      {label:'Atascar el mecanismo con tusi',detail:s=>'−'+3*T(s)+' tusi (o todo lo que tengas). Te quedas el cetro.',apply:s=>{for(const p of s.players)p.gold=Math.max(0,p.gold-3*T(s));}},
      {label:'Devolver el cetro',detail:'Pierdes el objeto legendario.',apply:s=>{for(const p of s.players){const id=s.event.data.scepter?.[p.id];if(id)takeItem(s,p,id);}}}]}}},
  alchemist:{act:2,title:'Alquimista emparedado',text:'Tras un muro de ladrillo recién puesto, una voz ronca pide cosas por una rendija. «Dadme algo… os lo devolveré multiplicado. Casi siempre.»',options:[
    {label:'Pasarle tusi',detail:s=>'Pagas '+T(s)+' tusi. 50 %: te devuelve '+3*T(s)+' tusi.',apply:(s,rng)=>{for(const p of s.players){
      if(!pay(s,p,T(s)))continue;
      if(rng()<.5){p.gold+=3*T(s);note(s,'El alquimista devuelve '+3*T(s)+' de tusi a '+p.name+'.');}else note(s,'El alquimista se queda el tusi de '+p.name+'.');}}},
    {label:'Pasarle una gema',detail:'Das una gema y recibes la misma con una calidad más.',
      pick:{kind:'gem',prompt:'Elige la gema que le das',choices:(s,p)=>p.bag.filter(i=>i.kind==='rune'&&i.quality<gemQualities.length-1),
        resolve:(s,p,c)=>{const gem=c&&takeItem(s,p,c.id);if(!gem)return;const better=makeGem(++s.itemId,gem.gem,gem.quality+1);p.bag.push(better);note(s,p.name+' recibe '+better.name+'.');}}},
    {label:'Marcharse',detail:'La voz os maldice en una lengua muerta.'}]},
  ossuary:{act:2,title:'Osario',text:'Miles de huesos apilados forman una figura con tu postura, tu arma y tu cara. Te devuelve la mirada.',options:[
    {label:'Dejar que te cambie',detail:'Una habilidad tuya al azar se cambia por otra nueva, con el mismo nivel.',apply:(s,rng)=>{for(const p of s.players)transformSkill(s,p,rng);}},
    {label:'Ofrendar una gema',detail:'Das una gema: +4 % de crítico para siempre.',
      pick:{kind:'gem',prompt:'Elige la gema que ofrendas',choices:(s,p)=>p.bag.filter(i=>i.kind==='rune'),
        resolve:(s,p,c)=>{const gem=c&&takeItem(s,p,c.id);if(!gem)return;addBoon(s,'critical',4,[p]);note(s,p.name+' ofrenda '+gem.name+': +4 % de crítico.');}}},
    leaveEvent]},
  smith:{act:2,title:'Herrero sin manos',text:'Un espectro con los antebrazos cortados flota junto a una fragua que no se apaga. «Prestadme vuestras manos… y vuestra sangre.»',options:[
    {label:'Forjar con sangre',detail:'−20 % de vida. Tu arma sube un grado de rareza.',apply:(s,rng)=>{for(const p of s.players){
      const weapon=p.equipment?.weapon;
      if(!weapon||weapon.grade>=3){note(s,p.name+' no tiene arma que mejorar.');continue;}
      hurtHero(s,p,.2);forgeItem(weapon,'upgrade',rng);note(s,p.name+': '+weapon.name+' sube a '+weapon.rarity.toLowerCase()+'.');}}},
    {label:'Fundir una pieza',detail:'Pierdes una pieza. Recibes el triple de su precio de venta en tusi y una gema buena.',
      pick:{kind:'gear',prompt:'Elige la pieza que fundes',choices:(s,p)=>allGear(p),
        resolve:(s,p,c,rng)=>{const item=c&&takeItem(s,p,c.id);if(!item)return;const gold=3*sellValue(item);p.gold+=gold;giveItem(s,p,fineGem(s,rng));note(s,p.name+' funde '+item.name+': '+gold+' de tusi y una gema.');}}},
    leaveEvent]},
  ratking:{act:2,title:'El rey rata',text:'Sobre un trono de basura, una maraña de ratas con las colas anudadas lleva una corona. A sus pies brilla un tesoro.',options:[
    {label:'Comerciar',detail:s=>'Pagas '+2*T(s)+' tusi y eliges 1 de 3 objetos raros.',apply:s=>{s.event.data.payers=s.players.filter(p=>pay(s,p,2*T(s))).map(p=>p.id);},
      pick:{kind:'item',required:true,prompt:'Elige tu objeto',choices:(s,p,rng)=>s.event.data.payers?.includes(p.id)?[0,1,2].map(()=>adoptWeapon(p,rareItem(s,rng))):[],
        resolve:(s,p,c)=>{if(c){note(s,p.name+' se lleva '+c.name+'.');giveItem(s,p,c);}}}},
    {label:'Robarle el tesoro',detail:'Combate. Si ganáis: un objeto legendario extra.',apply:()=>({fight:'combat',bonus:{item:'legend',text:'El tesoro del rey rata: un objeto legendario para cada uno.'}})},
    leaveEvent]},
  door:{act:2,title:'Puerta de cinco cerraduras',text:'Una puerta de hierro con cinco cerraduras distintas: una para ganzúa, una runa, unas bisagras, un contrapeso y un sello sagrado.',options:[
    {label:'Forzar la cerradura (Ninja)',when:s=>hasClass(s,'sombra'),detail:'Un objeto raro.',apply:(s,rng)=>{for(const p of s.players)giveItem(s,p,rareItem(s,rng));}},
    {label:'Leer la runa (Mago)',when:s=>hasClass(s,'mago'),detail:'Una gema buena.',apply:(s,rng)=>{for(const p of s.players)giveItem(s,p,fineGem(s,rng));}},
    {label:'Arrancar las bisagras (Valkyria)',when:s=>hasClass(s,'guardia'),detail:'−10 % de vida y un objeto raro.',apply:(s,rng)=>{for(const p of s.players){hurtHero(s,p,.1);giveItem(s,p,rareItem(s,rng));}}},
    {label:'Disparar al contrapeso (Arquero)',when:s=>hasClass(s,'tirador'),detail:s=>'+'+2*T(s)+' tusi.',apply:s=>{for(const p of s.players)p.gold+=2*T(s);}},
    {label:'Romper el sello (Paladín)',when:s=>hasClass(s,'mistico'),detail:'Recuperáis un 50 % de vida.',apply:s=>healParty(s,.5)},
    {label:'Derribarla',detail:'−30 % de vida y un objeto raro.',apply:(s,rng)=>{for(const p of s.players){hurtHero(s,p,.3);giveItem(s,p,rareItem(s,rng));}}},
    leaveEvent]},
  tome:{act:3,title:'Tomo estelar',text:'Un libro abierto flota sobre un atril de piedra. Sus páginas son cielo nocturno y las letras se mueven como estrellas.',options:[readPage,closeTome],
    steps:{page:{text:s=>'Las estrellas se te meten en los ojos y algo se aclara. Quedan '+(3-(s.event.data.pages||0))+' páginas.',options:[readPage,closeTome]}}},
  scales:{act:3,title:'La balanza de cristal',text:'Una balanza de cristal cian flota sobre el vacío. En un platillo hay una corona; el otro está vacío y espera.',options:[
    {label:'Pesar tu tusi',detail:s=>'Entregas todo tu tusi (mínimo '+4*T(s)+') y eliges 1 de 3 objetos legendarios.',apply:s=>{
      s.event.data.payers=s.players.filter(p=>{if(p.gold<4*T(s)){note(s,p.name+' no tiene bastante tusi.');return false;}p.gold=0;return true;}).map(p=>p.id);},
      pick:{kind:'item',required:true,prompt:'Elige tu objeto legendario',choices:(s,p,rng)=>s.event.data.payers?.includes(p.id)?[0,1,2].map(()=>adoptWeapon(p,legendItem(s,rng))):[],
        resolve:(s,p,c)=>{if(c){note(s,p.name+' se lleva '+c.name+'.');giveItem(s,p,c);}}}},
    {label:'Pesar tu arma',detail:'Tu arma se cambia por un arma legendaria.',apply:(s,rng)=>{for(const p of s.players){
      const weapon=p.equipment?.weapon;
      if(!weapon){note(s,p.name+' no lleva arma.');continue;}
      takeItem(s,p,weapon.id);p.equipment.weapon=adoptWeapon(p,legendWeapon(s,rng));note(s,p.name+' recibe '+p.equipment.weapon.name+'.');}}},
    {label:'Pesar tu vida',detail:'−10 vida máxima para siempre. Un objeto legendario.',apply:(s,rng)=>{addBoon(s,'vitality',-10);for(const p of s.players)giveItem(s,p,legendItem(s,rng));}},
    {label:'Marcharse',detail:'La balanza se queda quieta.'}]},
  orbs:{act:3,title:'Las esferas giratorias',text:'Siete esferas de luz fría giran alrededor de un pebetero. Cada vez que alguien echa una moneda, una se detiene.',options:[spin,standUp],
    steps:{again:{text:s=>'Las esferas siguen girando, esperando más tusi. Quedan '+(MAX_SPINS-(s.event.data.spins||0))+' tiradas como mucho.',options:[spin,standUp]}}},
  echo:{act:3,title:'El guardián del eco',text:'Un doble tuyo hecho de luz cian te cierra el paso. Imita cada gesto un instante antes que tú.',options:[
    {label:'Enfrentarlo',detail:'Combate de élite. Si ganáis: tu mejor habilidad sube a 3/3.',apply:()=>({fight:'elite',bonus:{mastery:true,text:'El eco se deshace en vosotros.'}})},
    {label:'Absorberlo',detail:'−35 % de vida. +4 % de crítico para siempre.',apply:s=>{for(const p of s.players)hurtHero(s,p,.35);addBoon(s,'critical',4);}},
    {label:'Rodearlo',detail:s=>'−'+T(s)+' tusi (o lo que tengas).',apply:s=>{for(const p of s.players)p.gold=Math.max(0,p.gold-T(s));}}]}
};
const textOf=(v,s)=>typeof v==='function'?v(s):v;
/** Paso actual de un evento: el inicial o uno de sus `steps`. */
const eventStep=(s,step=s.event.step)=>step==='start'?events[s.event.id]:events[s.event.id].steps[step];
/** Muestra un paso del evento y abre la votación con las opciones que se cumplen (`when`). */
function showStep(s,step){
  const st=eventStep(s,step);
  const visible=st.options.map((option,i)=>[option,i]).filter(([option])=>!option.when||option.when(s));
  Object.assign(s.event,{step,text:textOf(st.text,s),options:visible.map(([o])=>({label:textOf(o.label,s),detail:textOf(o.detail,s)})),map:visible.map(([,i])=>i),picks:null,chosen:null,after:null});
  s.vote={kind:'event',options:visible.map((_,i)=>i),votes:{}};
  noTimer(s);
}
/** Aplica la opción votada; si pide elegir algo a cada jugador, espera a que elijan. */
function runEventOption(s,choice,rng){
  s.vote=null;
  if(!events[s.event?.id]){openRoute(s,rng);return;}
  const index=s.event.map?.[choice]??choice;
  const option=eventStep(s).options[index];
  const result=option.apply?.(s,rng)||{};
  if(option.pick){
    const picks={};
    for(const p of s.players){
      const list=option.pick.choices(s,p,rng);
      if(list?.length)picks[p.id]={kind:option.pick.kind,prompt:option.pick.prompt,required:!!option.pick.required,choices:list};
    }
    if(Object.keys(picks).length){
      Object.assign(s.event,{picks,chosen:{step:s.event.step,index},after:result});
      noTimer(s);
      return;
    }
  }
  continueEvent(s,result,rng);
}
/** Lo que elige un jugador en un evento (índice de `choices`, o null para no elegir nada). */
function eventPick(s,p,index,rng){
  const pk=s.event?.picks?.[p.id];
  if(!pk||pk.done)fail('No tienes nada que elegir.');
  if(index!==null&&!(Number.isInteger(index)&&index>=0&&index<pk.choices.length))fail('Opción inválida.');
  if(index===null&&pk.required)index=0;
  pk.done=true;
  const option=eventStep(s,s.event.chosen.step).options[s.event.chosen.index];
  option.pick.resolve(s,p,index===null?null:pk.choices[index],rng);
  const waiting=s.players.filter(other=>s.event.picks[other.id]&&!s.event.picks[other.id].done).length;
  if(!waiting)continueEvent(s,s.event.after,rng);
  else armTimer(s,s.players.length-waiting);
}
function continueEvent(s,result={},rng){
  if(result.fight){ambush(s,result,rng);return;}
  if(result.step){showStep(s,result.step);return;}
  openRoute(s,rng);
}
/** Emboscada: el evento acaba en combate (normal o de élite) en este mismo piso, con un premio extra si se gana. */
function ambush(s,{fight,bonus},rng){
  s.floor--;   // startEvent ya contó el piso y openFloor lo vuelve a contar
  s.node={...s.node,kind:fight==='elite'?'elite':'combat'};
  s.ambush=bonus||null;
  note(s,'¡Emboscada!');
  openFloor(s,rng,fight==='elite');
}
/** Mano de oro: multiplicador del tusi que dan los enemigos. */
const goldGain=p=>1+(passiveEffects(p).goldPct||0)/100;
/** Premio extra de una emboscada ganada (lo llama finish, junto al botín normal). */
function ambushBonus(s,rng){
  const bonus=s.ambush;
  s.ambush=null;
  if(!bonus)return;
  for(const p of s.players){
    if(bonus.gold)p.gold+=Math.round(bonus.gold*goldGain(p));
    if(bonus.item==='rare')giveItem(s,p,rareItem(s,rng));
    if(bonus.item==='legend')giveItem(s,p,legendItem(s,rng));
    if(bonus.gem)giveItem(s,p,fineGem(s,rng));
    if(bonus.mastery){
      const best=trainingChoices(p).filter(c=>c.rank>0).sort((a,b)=>b.rank-a.rank)[0];
      if(best){setRank(s,p,best.index,3);note(s,p.name+': '+best.name+' sube a 3/3.');}
    }
  }
  if(bonus.text)note(s,bonus.text);
}
/** Re-tirar el género de la tienda: crece con el piso y con cada re-tirada en la misma tienda. */
export function shopRerollCost(s){return 10+Math.floor(s.floor*1.5)+8*(s.rerolls||0);}
// 8 objetos: 6 piezas de equipo y 2 al azar (equipo o gema).
const stockFor=(s,rng)=>Array.from({length:8},(_,i)=>rollItem(s,rng,{bonus:.12,gear:i<6,ilvl:itemLevel(s)}));
function startShop(s,rng){
  s.floor++;
  for(const p of s.players)p.level=s.floor;
  s.phase='shop';
  s.vote=null;
  s.event=null;
  s.ready=[];
  s.stock=stockFor(s,rng);
  s.rerolls=0;
  noTimer(s);
  note(s,'Piso '+s.floor+' · Tienda del mercader.');
}
/** Dar un objeto de la mochila o tusi a otro jugador (fuera de combate). */
function give(s,p,a){
  const to=s.players.find(other=>other.id===a.to);
  if(!to||to.id===p.id)fail('Elige a otro jugador.');
  if(a.gold!==undefined){
    const amount=Number(a.gold);
    if(!Number.isInteger(amount)||amount<=0)fail('Cantidad inválida.');
    if(amount>p.gold)fail('No tienes suficiente tusi.');
    p.gold-=amount;
    to.gold+=amount;
    note(s,p.name+' da '+amount+' tusi a '+to.name+'.');
    return;
  }
  const index=p.bag.findIndex(item=>item.id===a.item);
  if(index<0)fail('Objeto no encontrado en tu mochila.');
  const [item]=p.bag.splice(index,1);
  to.bag.push(adoptWeapon(to,item));
  note(s,p.name+' da '+item.name+' a '+to.name+'.');
}
/** Entra en un evento del acto actual (sin repetir los ya vistos en este acto si quedan otros). */
function startEvent(s,rng){
  s.floor++;
  for(const p of s.players)p.level=s.floor;
  const ids=Object.keys(events),act=actOf(s.floor);
  const fresh=list=>list.filter(id=>!s.route.seen.includes(id));
  const mine=ids.filter(id=>events[id].act===act);
  const pool=fresh(mine).length?fresh(mine):fresh(ids).length?fresh(ids):mine.length?mine:ids;
  const id=pick(pool,rng);
  s.route.seen.push(id);
  s.ambush=null;
  s.phase='event';
  s.event={id,title:events[id].title,image:id,data:{}};
  showStep(s,'start');
  note(s,'Piso '+s.floor+' · Evento: '+events[id].title+'.');
}
/**
 * Cartas de habilidad tras un combate:
 * - combates normales (y salas élite sueltas): 3 habilidades que ya tienes, para mejorarlas;
 * - jefes (el intermedio y el final de cada acto): 3 habilidades nuevas de la clase que aún no tienes en la partida.
 * Si no hay bastantes del tipo que toca, se completa con el otro.
 */
function rollTrainingOffer(player,rng,learn=false){
  const shuffle=list=>{const out=[...list];for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;};
  const all=trainingChoices(player);
  const upgrades=shuffle(all.filter(c=>c.rank>0)),fresh=shuffle(all.filter(c=>c.rank===0));
  const [first,second]=learn?[fresh,upgrades]:[upgrades,fresh];
  return [...first,...second].slice(0,3).map(c=>c.index);
}
/** Las cartas que tiene un jugador para elegir ahora mismo. */
export function trainingOffer(player){
  const all=trainingChoices(player);
  return (player.trainOffer||[]).map(i=>all.find(c=>c.index===i)).filter(Boolean);
}
export function trainingChoices(player){
  return player.skillRanks.flatMap((rank,index)=>rank<3?[{index,rank,name:classes[player.classId].skills[index][0]}]:[]);
}
export function tick(s,rng=Math.random) {
  luck=rng;
  if(s.paused)return false;
  // Si solo falta gente desconectada, no se la espera: se adelanta el reloj.
  if(awayDue(s)&&(s.deadline==null||s.deadline>Date.now()))s.deadline=Date.now();
  if(s.deadline==null)return false;
  if(Date.now()<s.deadline)return false;
  if(s.phase==='reward'){
    for(const p of s.players.filter(p=>s.training&&!p.trained)){
      const offer=trainingOffer(p);
      const choice=offer.find(choice=>choice.rank>0)||offer[0];
      if(choice)p.skillRanks[choice.index]++;
      p.trained=true;p.trainOffer=[];
    }
    openRoute(s,rng);return true;
  }
  if(s.phase==='event'&&s.event?.picks){for(const p of s.players)if(s.event?.picks?.[p.id]&&!s.event.picks[p.id].done)eventPick(s,p,null,rng);return true;}
  if(s.phase==='map'||s.phase==='event'){resolveVote(s,rng);return true;}
  if(s.phase==='shop'||s.phase==='forge'){openRoute(s,rng);return true;}
  if(s.phase!=='combat')return false;
  const unit=s.units[s.turn];
  if(!alive(unit)){advance(s,rng);return true;}
  if(unit.enemy){
    // Muñeco de prueba: no se mueve ni ataca.
    if(unit.dummy){advance(s,rng);return true;}
    // Los héroes invisibles (Capa, Huida magistral, Bomba de humo) no se pueden elegir como objetivo.
    // Ve lo oculto (ojo del vacío): también elige a los héroes invisibles o escondidos en el humo.
    const heroes=s.units.filter(u=>!u.enemy&&alive(u)&&(!hiddenUnit(s,u)||monsterTraits[unit.look]?.seeHidden));
    spotHeroes(s);
    if(!s.enemyPlan){
      if(unit.boss){
        // Los jefes ya no usan glifos (castGlyph queda sin uso por si se recupera).
        const consumed=bossPower(s,unit,heroes,rng);
        unit.cycle=(unit.cycle||0)+1;
        if(consumed||!heroes.some(alive)){advance(s,rng);return true;}
      }
      if(!unit.boss&&monsterSkills[unit.look])unit.cd=(unit.cd??2)-1;
      const canAttack=[[unit.pos],...paths(s,unit,s.mp)].some(([pos])=>attackOptions(s,unit,heroes,pos).length);
      const leapt=!unit.boss&&monsterLeap(s,unit,heroes,canAttack);
      if(leapt){
        if(alive(unit)&&alive(leapt))monsterAttack(s,unit,leapt,rng);
        advance(s,rng);
        return true;
      }
      const route=planEnemy(s,unit,heroes);
      if(!route.length){
        // Nadie a quien llegar (héroes invisibles o en el humo): va a buscarlos.
        const search=seekHidden(s,unit);
        if(search.length)route.push(...search);
      }
      if(route.length){
        move(s,unit,route);
        s.enemyPlan=unit.id;
        s.deadline=Date.now()+route.length*150+120;
        return true;
      }
    }
    const target=attackOptions(s,unit,heroes.filter(alive),unit.pos)[0];
    if(target&&alive(unit)){
      monsterAttack(s,unit,target,rng);
      // Oráculo del Vacío: los ojos del vacío a 3 casillas o menos de él atacan una segunda vez.
      const again=unit.look==='voideye'&&s.units.some(o=>o.look==='oracle'&&alive(o)&&distance(s,o.pos,unit.pos)<=3)
        ?attackOptions(s,unit,heroes.filter(alive),unit.pos)[0]:null;
      if(again&&alive(unit)){note(s,'El Oráculo abre de nuevo el '+unit.name.toLowerCase()+'.');monsterAttack(s,unit,again,rng);}
      retreat(s,unit,heroes);
    }
  }else note(s,unit.name+(playerOf(s,unit.id)?.away?' no está conectado: pasa el turno.':' se quedó sin tiempo.'));
  advance(s,rng);
  return true;
}
/**
 * Jugadores desconectados (el servidor marca player.away cuando dejan de dar señales). Mientras quede
 * alguien conectado, no se les espera: su héroe pasa el turno y los votos o el «listo» se cierran sin ellos.
 * Si se desconectan todos, la partida espera.
 */
const playerOf=(s,id)=>s.players.find(p=>p.id===id);
function awayDue(s){
  const here=s.players.filter(p=>!p.away);
  if(!here.length||here.length===s.players.length)return false;
  if(s.phase==='combat'){
    const unit=s.units[s.turn];
    return !!(unit&&!unit.enemy&&alive(unit)&&!s.enemyPlan&&playerOf(s,unit.id)?.away);
  }
  if(s.phase==='event'&&s.event?.picks)return here.every(p=>!s.event.picks[p.id]||s.event.picks[p.id].done);
  if((s.phase==='map'||s.phase==='event')&&s.vote)return here.every(p=>Object.hasOwn(s.vote.votes,p.id));
  if(s.phase==='shop'||s.phase==='forge')return here.every(p=>s.ready.includes(p.id));
  if(s.phase==='reward')return here.every(p=>s.picks.includes(p.id)&&(!s.training||p.trained));
  return false;
}
/** El servidor avisa de quién se desconecta o vuelve. Devuelve true si cambió algo. */
export function setAway(s,id,away){
  const player=playerOf(s,id);
  if(!player||!!player.away===away||s.phase==='lobby')return false;
  if(away)player.away=true;else delete player.away;
  note(s,player.name+(away?' se ha desconectado.':' ha vuelto.'));
  return true;
}
/** Ataque de un monstruo con sus rasgos: elemento, robo de vida y encanto. */
function monsterAttack(s,unit,target,rng){
  const trait=monsterTraits[unit.look]||{};
  const element=unit.element||trait.element||'physical';
  const cue=element==='fire'?'blast':element==='chaos'?'venom':element==='magic'||element==='lightning'?'arcane':unit.range>1?'arrow':'slash';
  let special=skillReady(unit)&&!['slime','worm','ghoul','gul','arcwraith'].includes(unit.look)?unit.look:null;
  // Alzar muertos: solo si hay un caído donde levantar el esqueleto y le quedan menos de 2.
  const corpse=special==='necro'&&s.units.filter(u=>alive(u)&&u.minion===unit.id).length<2
    ?s.units.find(u=>u.enemy&&!u.boss&&u.hp<=0&&!u.possessed&&freeCell(s,u.pos)):null;
  if(special==='necro'&&!corpse)special=null;
  if(special)useSkill(s,unit);
  logged(s,unit,special?monsterSkills[unit.look].name:'Ataque',()=>monsterStrike(s,unit,target,rng,{trait,element,cue,special,corpse}));
}
/** El golpe en sí de monsterAttack, con la habilidad ya elegida: todo cuelga de una misma entrada del registro. */
function monsterStrike(s,unit,target,rng,{trait,element,cue,special,corpse}){
  if(corpse){corpse.possessed=true;summon(s,unit,'skeleton',1,[corpse.pos]);}
  // Bandada: el cuervo llama a otro antes de picar (como mucho 4 cuervos vivos).
  if(special==='crow'&&s.units.filter(u=>alive(u)&&u.look==='crow').length<4)summon(s,unit,'crow',1);
  // Golpe en área: aplastar del Limo colosal y Estallido de cristal del gólem.
  if(special==='slimeking'||special==='crystalgolem'){
    const victims=s.units.filter(u=>!u.enemy&&alive(u)&&distance(s,unit.pos,u.pos)===1);
    const cells=[unit.pos,...adjacent(s,unit.pos)];
    emit(s,{kind:'spell',effect:special==='crystalgolem'?'blast':'push',actor:unit.id,from:unit.pos,pos:unit.pos,area:cells,...(special==='crystalgolem'?{element:'magic'}:{})});
    for(const v of victims)hit(s,unit,v,unit.damage+1+roll(0,2,rng),'damage',false,special==='crystalgolem'?'magic':element);
    return;
  }
  const wounded=target.hp<target.max/2;
  emit(s,{kind:'spell',effect:special==='skull'?'arcane':special==='skeleton'||special==='voidshade'?'push':special==='wraith'||special==='voideye'?'slow':cue,actor:unit.id,from:unit.pos,pos:target.pos,...(element!=='physical'?{element}:{})});
  const before=target.hp;
  // Vínculo: un nigromante a 2 casillas o menos refuerza a los no-muertos (+15 %).
  const bond=UNDEAD.has(unit.look)&&s.units.some(n=>n!==unit&&alive(n)&&n.enemy&&n.look==='necro'&&distance(s,n.pos,unit.pos)<=2)?1.15:1;
  const amount=Math.round((unit.damage+roll(0,2,rng)+(special==='skeleton'?1:0))*bond);
  // Lluvia de huesos (arquero esqueleto): los pegados al objetivo reciben el 60 %.
  const splash=special==='skelarcher'?s.units.filter(u=>!u.enemy&&alive(u)&&u!==target&&distance(s,u.pos,target.pos)===1):[];
  if(special==='skelarcher')emit(s,{kind:'spell',effect:'blast',actor:unit.id,from:unit.pos,pos:target.pos,area:[target.pos,...adjacent(s,target.pos)]});
  hit(s,unit,target,amount,'damage',false,element);
  for(const v of splash)if(alive(v))hit(s,unit,v,Math.max(1,Math.round(amount*.6)),'damage',false,element);
  const dealt=before-target.hp;
  if(special&&alive(target)){
    if(special==='skeleton'){
      drainMp(s,target,1,1);
      const to=target.pos+(target.pos-unit.pos);
      if(adjacent(s,target.pos).includes(to)&&freeCell(s,to)){logState(s,target,'push',1);move(s,target,[to],false);}
    }
    if(special==='skull'){effect(target,'weak',1,1);logPart(s,target,{a:-1});}
    if(special==='bat'){effect(target,'weak',1,1);logPart(s,target,{a:-1});}
    if(special==='zombie'){effect(target,'rot',50,2);logState(s,target,'rot',50,2);}
    if(special==='voideye')drainMp(s,target,2,1);
    if(special==='voidshade')shove(s,unit,target,2,false);
    if(special==='voidmage')banish(s,unit,target);
  }
  // Lamento del espectro: −1 PM al objetivo y a los héroes pegados a él.
  if(special==='wraith')for(const v of s.units.filter(u=>!u.enemy&&alive(u)&&distance(s,u.pos,target.pos)<=1))drainMp(s,v,1,1);
  // Festín (necrófago, gul): se cura la mitad del daño hecho a un héroe que ya estaba por debajo de la mitad.
  if(trait.feast&&wounded&&dealt>0&&alive(unit)){
    const amount=Math.min(unit.max-unit.hp,Math.ceil(dealt*trait.feast));
    if(amount>0){unit.hp+=amount;emit(s,{kind:'heal',unit:unit.id,from:unit.pos,pos:unit.pos,amount});logPart(s,unit,{h:amount,w:'festín'});}
  }
  // Ojos fuera (cuervo): −1 de alcance en el próximo turno del héroe.
  if(trait.peck&&alive(target)){effect(target,'peck',1,1);logState(s,target,'peck',1);}
  const steal=Math.max(trait.lifesteal||0,unit.lifesteal||0);
  if(steal&&dealt){
    const amount=Math.min(unit.max-unit.hp,Math.ceil(dealt*steal));
    if(amount>0){
      unit.hp+=amount;
      emit(s,{kind:'heal',unit:unit.id,from:unit.pos,pos:unit.pos,amount});
      logPart(s,unit,{h:amount,w:'robo de vida'});
    }
  }
  if(trait.slime&&alive(target)){
    drainMp(s,target,1,1);
  }
  if(trait.poison&&alive(target)){
    effect(target,'poison',1+Math.floor(s.floor/4),2);
    logDot(s,target,'poison');
  }
  if((trait.drain||unit.drain)&&alive(target)&&!target.effects.weak){
    effect(target,'weak',1,1);
    logPart(s,target,{a:-1});
  }
  if((trait.hamstring||unit.hamstring)&&alive(target)){
    drainMp(s,target,1,1);
  }
  if(trait.charm&&alive(target)){
    drainMp(s,target,1,1);
  }
}
function freeCell(s,pos){
  return onBoard(s,pos)&&!s.walls.includes(pos)&&!s.water?.includes(pos)&&!s.units.some(u=>alive(u)&&u.pos===pos);
}
/** Dividirse (limo): al morir deja dos limos pequeños en las casillas libres de alrededor (no se vuelven a dividir). */
function splitSlime(s,slime){
  const cells=[...adjacent(s,slime.pos),...adjacent(s,slime.pos).flatMap(p=>adjacent(s,p))]
    .filter((pos,i,list)=>list.indexOf(pos)===i&&pos!==slime.pos&&freeCell(s,pos)).slice(0,2);
  for(const pos of cells){
    s.minionId=(s.minionId||0)+1;
    const small=monster('slimelet','split'+s.minionId,s.floor,{solo:s.players.length===1});
    small.hp=small.max=Math.max(1,Math.round(slime.max*.35));
    small.damage=Math.max(1,Math.round(slime.damage*.6));
    small.pos=pos;small.elite=false;
    s.units.push(small);
    emit(s,{kind:'spell',effect:'dash',actor:slime.id,from:slime.pos,pos});
  }
  if(cells.length)logPart(s,slime,'se parte en '+cells.length+(cells.length===1?' limo pequeño':' limos pequeños'));
}
/** Destierro (hechicero del vacío): teletransporta al héroe a la casilla libre más lejana de sus compañeros. */
function banish(s,caster,target){
  const allies=s.units.filter(u=>!u.enemy&&alive(u)&&u!==target);
  const spots=Array.from({length:s.width*s.height},(_,pos)=>pos).filter(pos=>free(s,pos)&&!s.traps?.some(t=>t.pos===pos)&&distance(s,pos,target.pos)>=4);
  if(!spots.length)return;
  const score=pos=>allies.reduce((sum,a)=>sum+Math.min(6,distance(s,pos,a.pos)),0)+distance(s,pos,target.pos)/4;
  const to=spots.sort((a,b)=>score(b)-score(a))[0];
  emit(s,{kind:'spell',effect:'dash',name:'Destierro',actor:caster.id,from:target.pos,pos:to,element:'lightning',trigger:true});
  logPart(s,target,'desterrado lejos');
  move(s,target,[to],false,true);
}
/** Invoca monstruos alrededor del jefe. */
function summon(s,boss,species,count,origins=[boss.pos]){
  const near=origins.flatMap(o=>adjacent(s,o));
  const around=[...origins.filter(o=>o!==boss.pos),...near,...near.flatMap(p=>adjacent(s,p))].filter((pos,i,list)=>list.indexOf(pos)===i&&freeCell(s,pos));
  const made=[];
  for(const pos of around.slice(0,count)){
    s.minionId=(s.minionId||0)+1;
    const minion=monster(species,'minion'+s.minionId,s.floor,{solo:s.players.length===1});
    // Invocación: más floja que su invocador (vida reducida y la mitad de su daño, ya ajustado al grupo).
    minion.hp=minion.max=Math.max(1,Math.round(minion.hp*.6*(s.scaling?.hp||1)));
    minion.damage=Math.max(1,Math.round(boss.damage*.5));
    minion.minion=boss.id;
    minion.pos=pos;
    s.units.push(minion);
    emit(s,{kind:'spell',effect:'dash',actor:boss.id,from:boss.pos,pos,summoned:minion.id,trigger:true});
    made.push(minion);
  }
  if(made.length)logLine(s,boss,'Invocación','invoca '+made.length+' '+monsterNames[species].toLowerCase()+(made.length>1?'s':''));
  return made;
}
/** Arrastra a un héroe hasta n casillas hacia quien lo atrae. */
function drag(s,puller,target,n){
  const steps=[];
  let pos=target.pos;
  for(let i=0;i<n;i++){
    const next=adjacent(s,pos).filter(c=>freeCell(s,c)&&!steps.includes(c)&&distance(s,puller.pos,c)<distance(s,puller.pos,pos)).sort((a,b)=>distance(s,puller.pos,a)-distance(s,puller.pos,b))[0];
    if(next===undefined)break;
    steps.push(next);pos=next;
  }
  if(steps.length){logState(s,target,'pull',steps.length);move(s,target,steps,false);}
}
/**
 * Habilidades de movimiento (salto del limo, excavar del gusano). Devuelve el objetivo junto al que cae, o null.
 */
function monsterLeap(s,unit,heroes,canAttack){
  if(!skillReady(unit)||!['slime','worm','ghoul','gul','arcwraith'].includes(unit.look))return null;
  if(unit.look==='arcwraith'&&canAttack)return null;
  if(unit.look==='slime'&&canAttack)return null;
  const living=heroes.filter(alive);
  const pool=unit.look!=='worm'&&unit.look!=='arcwraith'?living.filter(h=>distance(s,unit.pos,h.pos)<=6):living;
  // Parpadeo: junto al héroe más cercano; los demás saltos, junto al más débil.
  const target=[...pool].sort((a,b)=>unit.look==='arcwraith'?distance(s,unit.pos,a.pos)-distance(s,unit.pos,b.pos):a.hp-b.hp)[0];
  if(!target)return null;
  // Salto al herido: si ya está pegado al más débil, no gasta el salto.
  if(distance(s,unit.pos,target.pos)===1)return null;
  const landing=adjacent(s,target.pos).filter(pos=>freeCell(s,pos)&&!s.traps?.some(t=>t.pos===pos))
    .sort((a,b)=>distance(s,unit.pos,a)-distance(s,unit.pos,b))[0];
  if(landing===undefined)return null;
  useSkill(s,unit);
  emit(s,{kind:'spell',effect:'dash',actor:unit.id,from:unit.pos,pos:landing});
  logged(s,unit,monsterSkills[unit.look].name,()=>{
    logPart(s,unit,'cae junto a '+target.name);
    move(s,unit,[landing],false);
  });
  return target;
}
/**
 * Poderes de los jefes. Devuelve true si el poder consume el turno entero.
 */
function bossPower(s,boss,heroes,rng){
  const alivePlayers=heroes.filter(alive);
  if(!alivePlayers.length)return false;
  const cycle=boss.cycle||0;
  const near=[...alivePlayers].sort((a,b)=>distance(s,boss.pos,a.pos)-distance(s,boss.pos,b.pos));
  if(boss.look==='gravedigger'){
    // Exhumar (ciclos 0, 5, 10…): 2 zombis de las tumbas abiertas (casillas de «líquido» del Cementerio, o tumbas con
    // miasma; si no hay, junto a él), y solo si no le queda ninguno vivo. Antes, cada 3 ciclos: llenaba la sala.
    const minions=s.units.filter(u=>alive(u)&&u.minion===boss.id);
    if(cycle%5===0&&!minions.length){
      const graves=[...(s.water||[]),...(s.traps||[]).filter(t=>t.kind==='gas').map(t=>t.pos)];
      emit(s,{kind:'spell',effect:'push',actor:boss.id,from:boss.pos,pos:boss.pos,area:[boss.pos]});
      logged(s,boss,'Exhumar',()=>summon(s,boss,'zombie',2,graves.length?graves:[boss.pos]));
      return false;
    }
    // Enterrar (ciclos 2, 5…, cuando no exhuma): el héroe más cercano a 3 casillas o menos no se mueve en su próximo turno.
    const target=cycle%3===2&&near.find(h=>distance(s,boss.pos,h.pos)<=3);
    if(target){
      emit(s,{kind:'spell',effect:'slow',actor:boss.id,from:boss.pos,pos:target.pos});
      effect(target,'buried',1,1);
      logged(s,boss,'Enterrar',()=>{
        hit(s,boss,target,2+Math.floor(s.floor/2),'damage',false,'physical');
        logState(s,target,'buried');
      });
    }
    return false;
  }
  if(boss.look==='mourner'){
    // Lamento fúnebre (ciclos pares): −1 PM a todo el grupo.
    if(cycle%2===0){
      emit(s,{kind:'spell',effect:'slow',actor:boss.id,from:boss.pos,pos:boss.pos,area:alivePlayers.map(h=>h.pos),element:'ice'});
      logged(s,boss,'Lamento fúnebre',()=>{for(const h of alivePlayers)drainMp(s,h,1,1);});
    }
    // Posesión (ciclos 1, 4…): levanta a un zombi, necrófago o esqueleto caído; si no hay, un zombi junto a ella.
    if(cycle%3===1&&s.units.filter(u=>alive(u)&&u.minion===boss.id).length<3){
      const corpse=s.units.find(u=>u.enemy&&!u.boss&&u.hp<=0&&!u.possessed&&['zombie','ghoul','gul','skeleton'].includes(u.look)&&freeCell(s,u.pos));
      if(corpse)corpse.possessed=true;
      logged(s,boss,'Posesión',()=>summon(s,boss,corpse&&corpse.look!=='gul'?corpse.look:'zombie',1,corpse?[corpse.pos]:[boss.pos]));
    }
    return false;
  }
  if(boss.look==='skeletonking'){
    const minions=s.units.filter(u=>alive(u)&&u.minion===boss.id);
    // Invoca cada 3 ciclos (antes cada 2).
    if(cycle%3===0&&minions.length<4){
      const made=summon(s,boss,'skeleton',2);
      // Grito de huesos: los recién alzados actúan justo después de él (no al final de la ronda).
      if(made.length){
        s.units=s.units.filter(u=>!made.includes(u));
        s.units.splice(s.units.indexOf(boss)+1,0,...made);
        s.turn=s.units.indexOf(boss);
        emit(s,{kind:'spell',effect:'slow',name:'Grito de huesos',actor:boss.id,from:boss.pos,pos:boss.pos,area:made.map(u=>u.pos)});
        logLine(s,boss,'Grito de huesos','los esqueletos atacan ya');
      }
    }
    return false;
  }
  if(boss.look==='umbralking'){
    // Sello: marca una cruz alrededor de un héroe (donde más héroes pille) y estalla en su siguiente turno.
    const seal=s.glyphs.find(g=>g.owner===boss.id&&g.kind==='seal');
    if(seal){
      s.glyphs=s.glyphs.filter(g=>g!==seal);
      emit(s,{kind:'spell',effect:'arcane',actor:boss.id,from:boss.pos,pos:seal.cells[0],area:seal.cells,element:'magic'});
      logged(s,boss,glyphInfo.seal.name,()=>{
        const caught=alivePlayers.filter(h=>seal.cells.includes(h.pos));
        if(!caught.length)note(s,'estalla sin alcanzar a nadie');
        for(const h of caught)triggerGlyph(s,seal,h);
      });
    }else if(cycle%2===0){
      const cross=pos=>[pos,...adjacent(s,pos)].filter(c=>!s.walls.includes(c)&&!s.water?.includes(c));
      const target=[...alivePlayers].sort((a,b)=>alivePlayers.filter(h=>cross(b.pos).includes(h.pos)).length-alivePlayers.filter(h=>cross(a.pos).includes(h.pos)).length||distance(s,boss.pos,a.pos)-distance(s,boss.pos,b.pos))[0];
      s.glyphs.push({owner:boss.id,kind:'seal',cells:cross(target.pos),warn:true});
      emit(s,{kind:'spell',effect:'glyph',actor:boss.id,from:boss.pos,pos:target.pos});
      logLine(s,boss,glyphInfo.seal.name,'marca el suelo: estalla en su próximo turno');
    }
  }
  if(boss.look==='oracle'){
    // Abre un ojo del vacío cada 4 turnos (como mucho 2 a la vez).
    if(cycle%4===0&&s.units.filter(u=>alive(u)&&u.minion===boss.id).length<2)summon(s,boss,'voideye',1);
    // Portal (ciclos 1, 4, 7…): cambia de sitio con el héroe más lejano, que queda rodeado de enemigos.
    const far=[...alivePlayers].sort((a,b)=>distance(s,boss.pos,b.pos)-distance(s,boss.pos,a.pos))[0];
    if(cycle%3===1&&far&&distance(s,boss.pos,far.pos)>=3){
      const [a,b]=[boss.pos,far.pos];
      emit(s,{kind:'spell',effect:'dash',name:'Portal',actor:boss.id,from:a,pos:b,element:'magic'});
      logged(s,boss,'Portal',()=>logState(s,far,'swap'));
      boss.pos=b;far.pos=a;
      emit(s,{kind:'move',unit:boss.id,look:boss.look,from:a,path:[b],blink:true});
      emit(s,{kind:'move',unit:far.id,look:far.classId,from:b,path:[a],blink:true});
      return false;
    }
    // Mirada (ciclos pares): rayo en línea recta que atraviesa a todos los héroes (los muros lo paran).
    if(cycle%2===0){
      const rays=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>{
        const cells=[];
        for(let p=step(s,boss.pos,dx,dy),i=0;p>=0&&i<7&&!s.walls.includes(p);p=step(s,p,dx,dy),i++)cells.push(p);
        return cells;
      });
      const victims=cells=>alivePlayers.filter(h=>cells.includes(h.pos));
      const ray=rays.sort((a,b)=>victims(b).length-victims(a).length)[0];
      if(ray&&victims(ray).length){
        emit(s,{kind:'spell',effect:'arcane',name:'Mirada',actor:boss.id,from:boss.pos,pos:ray[ray.length-1],area:ray,element:'magic'});
        logged(s,boss,'Mirada',()=>{for(const h of victims(ray))hit(s,boss,h,3+Math.floor(s.floor/2),'damage',false,'magic');});
      }
    }
    return false;
  }
  if(boss.look==='archmage'){
    // Lluvia de estrellas: las marcas del turno anterior caen ahora.
    const stars=s.glyphs.filter(g=>g.owner===boss.id&&g.kind==='meteor');
    if(stars.length){
      s.glyphs=s.glyphs.filter(g=>!stars.includes(g));
      logged(s,boss,glyphInfo.meteor.name,()=>{for(const g of stars){
        emit(s,{kind:'spell',effect:'blast',name:'Lluvia de estrellas',actor:boss.id,from:boss.pos,pos:g.cells[0],area:g.cells,element:'fire',trigger:true});
        for(const h of alivePlayers.filter(h=>alive(h)&&g.cells.includes(h.pos)))triggerGlyph(s,g,h);
      }});
    }
    const enraged=boss.hp<=boss.max/2;
    if(enraged&&!boss.collapse){boss.collapse=true;logLine(s,boss,'Pierde el control','el santuario empieza a derrumbarse');}
    if(!enraged){
      // Primera fase: un gólem de cristal cada 4 turnos (como mucho 2) y Lluvia de estrellas en los turnos impares.
      if(cycle%4===0&&s.units.filter(u=>alive(u)&&u.minion===boss.id).length<2)summon(s,boss,'crystalgolem',1);
      if(cycle%2===1){
        for(const h of alivePlayers)s.glyphs.push({owner:boss.id,kind:'meteor',cells:[h.pos],warn:true});
        emit(s,{kind:'spell',effect:'glyph',actor:boss.id,from:boss.pos,pos:boss.pos,area:alivePlayers.map(h=>h.pos)});
        logLine(s,boss,glyphInfo.meteor.name,'marca el suelo: caen en su próximo turno');
      }
      return false;
    }
    // Segunda fase: Colapso cada 2 turnos. Deja caer al vacío casillas libres del borde.
    if(cycle%2===0){
      const taken=new Set([...s.walls,...(s.water||[]),...(s.traps||[]).map(t=>t.pos),...s.units.filter(alive).map(u=>u.pos)]);
      const loose=Array.from({length:s.width*s.height},(_,pos)=>pos).filter(pos=>onBoard(s,pos)&&!taken.has(pos)&&nearVoid(s,pos));
      const falling=[];
      for(let i=0;i<3&&loose.length;i++){
        const pos=loose.splice(Math.floor(rng()*loose.length),1)[0];
        s.voids.push(pos);
        // Si la caída deja el tablero partido, la casilla vuelve a su sitio.
        if(!boardConnected(s)){s.voids.pop();continue;}
        falling.push(pos);
      }
      emit(s,{kind:'spell',effect:'blast',name:'Colapso',actor:boss.id,from:boss.pos,pos:boss.pos,area:falling,element:'magic'});
      logLine(s,boss,'Colapso',falling.length?falling.length+' casillas caen al vacío':'el suelo tiembla');
    }
    return false;
  }
  if(boss.look==='umbralking'&&cycle%2===1){
    const target=near.find(h=>distance(s,boss.pos,h.pos)<=5&&lineOfSight(s,boss.pos,h.pos,boss.id));
    if(!target)return false;
    emit(s,{kind:'spell',effect:'slow',actor:boss.id,from:boss.pos,pos:target.pos});
    logged(s,boss,'Cadena',()=>{
      drag(s,boss,target,2);
      if(alive(target))hit(s,boss,target,3+Math.floor(s.floor/2),'damage',false,'magic');
    });
    return false;
  }
  return false;
}
const support=kind=>supportKinds.includes(kind);
function spellCue(s,unit,pos,kind,area,skill){
  const effect=kind==='damage'?(unit.classId==='tirador'?'arrow':unit.classId==='mago'||unit.classId==='mistico'?'arcane':'slash'):kind;
  // Elemento de la habilidad (para el sonido de impacto): solo en las que no son de apoyo.
  const element=skill&&!supportKinds.includes(kind)&&kind!=='dash'?skillElement(unit,skill):null;
  emit(s,{kind:'spell',effect,actor:unit.id,from:unit.pos,pos,area,...(skill?{name:skill[0]}:{}),...(element&&element!=='physical'?{element}:{})});
}
export function hasRange(s,unit,pos,skill) {
  const [,cost,range,,,,,min=0]=skill;
  if(!onBoard(s,pos)||s.walls.includes(pos)||skillCost(s,unit,skill)>s.ap||(skillOptions(skill).mpCost||0)>s.mp||castsLeft(s,unit,skill)<=0)return false;
  const d=distance(s,unit.pos,pos);
  // Hechizos en línea recta: solo en la misma fila o columna que el lanzador.
  const line=skillOptions(skill).inLine;
  if(line){
    const dx=Math.abs(pos%s.width-unit.pos%s.width),dy=Math.abs(Math.floor(pos/s.width)-Math.floor(unit.pos/s.width));
    if(dx&&dy&&!(line==='diagonal'&&dx===dy))return false;
  }
  // Cargas (Balestra, Carga heroica): nada en medio de la recta (las trampas no cuentan).
  if(skillOptions(skill).clearPath&&!clearLine(s,unit.pos,pos))return false;
  // Ojos fuera (cuervo): −N de alcance a las habilidades que llegan a más de 1 casilla.
  const pecked=range>1?Math.min(range-1,unit.effects?.peck?.value||0):0;
  return d>=min&&d<=range-pecked+(modifiableRange(skill)?reachBonus(unit):0);
}
/** Lanzamientos que le quedan este turno a una habilidad con límite (Infinity si no tiene). */
export function castsLeft(s,unit,skill){
  // Tiempo de recarga: tras usarla, no se puede volver a usar durante sus N turnos siguientes.
  if(unit.cooldowns?.[skill[0]]>0)return 0;
  const limit=skillOptions(skill).casts;
  if(!limit)return Infinity;
  return limit-(s.casts?.[unit.id+':'+skill[0]]||0);
}
/** Turnos de recarga que le quedan a una habilidad (0 si está lista). */
export const cooldownLeft=(unit,skill)=>Math.max(0,(unit.cooldowns?.[skill[0]]||0)-1);
function countCast(s,unit,skill,target=null){
  // Una vez por objetivo y turno (Detonadora, Dardo pestilente).
  if(target&&skillOptions(skill).perTarget)((s.castTargets||={})[skill[0]]||=[]).push(target.id);
  const cooldown=skillOptions(skill).cooldown;
  // Habilidades que además cuestan PM (Eclipse).
  if(skillOptions(skill).mpCost)s.mp=Math.max(0,s.mp-skillOptions(skill).mpCost);
  // Se guarda N+1: baja 1 al terminar cada turno propio, y con 0 vuelve a estar lista (N turnos después).
  if(cooldown)(unit.cooldowns||={})[skill[0]]=cooldown+1;
  // Impacto Trueno: la recarga empieza al acabar el turno (así puede repetirse en el mismo turno).
  if(skillOptions(skill).lateCooldown)(unit.lateCooldowns||={})[skill[0]]=skillOptions(skill).lateCooldown;
  // Lanza cargada: suma una carga (máximo N; con el máximo, la más vieja se sustituye por la nueva).
  const stack=skillOptions(skill).stack;
  if(stack){
    const list=((unit.stacks||={})[skill[0]]||=[]);
    if(list.length<(stack.max||3))list.push(stack.turns||2);
    else{list.sort((a,b)=>a-b);list[0]=stack.turns||2;}
  }
  if(!skillOptions(skill).casts)return;
  s.casts=s.casts||{};
  const key=unit.id+':'+skill[0];
  s.casts[key]=(s.casts[key]||0)+1;
}
export function inRange(s,unit,pos,skill) {
  // Flecha Rastreadora: contra un objetivo rastreado, el arquero no necesita línea de visión.
  const tracked=s.units.find(u=>u.pos===pos&&alive(u)&&u.effects?.tracked?.by===unit.id);
  return hasRange(s,unit,pos,skill)&&(skillOptions(skill).los===false||!!tracked||lineOfSight(s,unit.pos,pos));
}
/** ¿Están libres (sin muros, agua, vacío ni unidades) todas las casillas entre dos de la misma recta? */
function clearLine(s,from,to){
  const {dx,dy}=direction(s,from,to);
  for(let p=step(s,from,dx,dy);p>=0&&p!==to;p=step(s,p,dx,dy))if(!free(s,p))return false;
  return true;
}
const free=(s,pos)=>onBoard(s,pos)&&!s.walls.includes(pos)&&!s.water?.includes(pos)&&!s.units.some(u=>alive(u)&&u.pos===pos);
export function castableCell(s,unit,pos,skill){
  if(!inRange(s,unit,pos,skill))return false;
  if(skill[5]==='dash'){
    // Paso Kinkou: también sobre una unidad (aterriza pegado a ella).
    if(skillOptions(skill).kinkou&&!free(s,pos))return kinkouLanding(s,unit,pos)!=null;
    if(!free(s,pos))return false;
    // Impacto Trueno: en línea recta y sin muros en medio (las unidades no frenan: las atraviesa).
    if(skillOptions(skill).thunder)return lineCells(s,unit.pos,pos).every(p=>!s.walls.includes(p));
    return skillOptions(skill).teleport||paths(s,unit,skill[2]).has(pos);
  }
  if((skill[5]==='leap'||skill[5]==='snare')&&!free(s,pos))return false;
  return castsOnCell(skill);
}
/** Casillas entre dos de la misma recta (sin incluirlas). */
function lineCells(s,from,to){
  const {dx,dy}=direction(s,from,to),out=[];
  for(let p=step(s,from,dx,dy);p>=0&&p!==to;p=step(s,p,dx,dy))out.push(p);
  return out;
}
/** Paso Kinkou sobre una unidad: la casilla libre pegada a ella más cercana al lanzador. */
function kinkouLanding(s,unit,pos){
  const target=s.units.find(u=>alive(u)&&u.pos===pos);
  if(!target||target===unit)return null;
  return adjacent(s,pos).filter(p=>free(s,p)).sort((a,b)=>distance(s,unit.pos,a)-distance(s,unit.pos,b))[0]??null;
}
/** Dirección (una de las 4) desde el lanzador hacia la casilla objetivo. */
function direction(s,from,to){
  const dx=to%s.width-from%s.width,dy=Math.floor(to/s.width)-Math.floor(from/s.width);
  if(!dx&&!dy)return {dx:0,dy:-1};
  return Math.abs(dx)>=Math.abs(dy)?{dx:Math.sign(dx),dy:0}:{dx:0,dy:Math.sign(dy)};
}
const step=(s,pos,dx,dy)=>{
  const x=pos%s.width+dx,y=Math.floor(pos/s.width)+dy;
  return x<0||y<0||x>=s.width||y>=s.height?-1:y*s.width+x;
};
/** Casillas afectadas: cruz, círculo, cono (abre hacia delante) o línea, según la habilidad. */
export function spellArea(s,pos,skill,caster=null) {
  const opts=skillOptions(skill);
  const area=opts.area||(skill[5]==='blast'?'cross':null);
  const size=opts.size||1;
  const cells=new Set([pos]);
  if(area==='cross'||area==='circle'){
    for(let p=0;p<s.width*s.height;p++)if(onBoard(s,p)&&distance(s,pos,p)<=size)cells.add(p);
  }else if(area==='wave'&&caster){
    // Rectángulo delante del lanzador: «size» casillas de largo y «width» de ancho, empezando en la casilla elegida.
    const {dx,dy}=direction(s,caster.pos,pos);
    const half=Math.floor((opts.width||3)/2);
    let center=pos;
    for(let depth=0;depth<size&&center>=0;depth++){
      for(let k=-half;k<=half;k++){const c=k?step(s,center,dy*k,dx*k):center;if(c>=0&&onBoard(s,c))cells.add(c);}
      center=step(s,center,dx,dy);
    }
  }else if(area==='trident'&&caster){
    // Tridente: la casilla elegida es la base y se abre alejándose del lanzador.
    //   X . X . X     (2 casillas más allá)
    //   . X X X .     (1 más allá)
    //   . . X . .     (casilla elegida)
    const {dx,dy}=direction(s,caster.pos,pos);
    const at=(forward,side)=>{
      const x=pos%s.width+dx*forward+dy*side,y=Math.floor(pos/s.width)+dy*forward+dx*side;
      return x<0||y<0||x>=s.width||y>=s.height?-1:y*s.width+x;
    };
    for(const [f,l] of [[1,-1],[1,0],[1,1],[2,-2],[2,0],[2,2]]){const c=at(f,l);if(c>=0)cells.add(c);}
  }else if(area==='tee'&&caster){
    // T invertida: la casilla elegida es el centro de la barra y el palo se aleja del lanzador.
    //   . . X . .     (2 más allá)
    //   . . X . .     (1 más allá)
    //   X X X X X     (casilla elegida en el centro)
    const {dx,dy}=direction(s,caster.pos,pos);
    const at=(forward,side)=>{
      const x=pos%s.width+dx*forward+dy*side,y=Math.floor(pos/s.width)+dy*forward+dx*side;
      return x<0||y<0||x>=s.width||y>=s.height?-1:y*s.width+x;
    };
    for(const [f,l] of [[0,-2],[0,-1],[0,1],[0,2],[1,0],[2,0]]){const c=at(f,l);if(c>=0)cells.add(c);}
  }else if((area==='cone'||area==='line')&&caster){
    const {dx,dy}=direction(s,caster.pos,pos);
    let row=[pos];
    for(let depth=1;depth<=size+(area==='line'?0:0);depth++){
      const next=[];
      for(const c of row){const n=step(s,c,dx,dy);if(n>=0)next.push(n);}
      if(area==='cone'){
        const center=next[Math.floor(next.length/2)]??-1;
        if(center>=0)for(let k=1;k<=depth;k++)for(const sign of [-1,1]){const side=step(s,center,dy*sign*k,dx*sign*k);if(side>=0)next.push(side);}
      }
      for(const c of next)if(onBoard(s,c))cells.add(c);
      row=area==='line'?next.slice(0,1):next.slice(0,1);
      if(!row.length)break;
    }
  }
  return [...cells].filter(c=>onBoard(s,c)&&!s.walls.includes(c));
}
export function targetable(s,unit,target,skill) {
  if(skillOptions(skill).perTarget&&target&&s.castTargets?.[skill[0]]?.includes(target.id))return false;
  if(!target||!alive(target)||!inRange(s,unit,target.pos,skill))return false;
  if(skill[5]==='swap'||skillOptions(skill).anyTarget)return target!==unit;
  return !!target.enemy!==supportKinds.includes(skill[5]);
}
/** Empuja (o atrae) a una unidad casilla a casilla; si choca, recibe daño por cada casilla que faltaba. */
function shove(s,actor,target,cells,toward,origin=actor.pos,crash=true){
  // Desde un punto (el centro de un área): quien está justo encima sale en la dirección del lanzamiento.
  const {dx,dy}=origin===target.pos?direction(s,actor.pos,origin):direction(s,origin,target.pos);
  const sx=toward?-dx:dx,sy=toward?-dy:dy;
  const path=[];
  let pos=target.pos;
  for(let i=0;i<cells;i++){
    const next=step(s,pos,sx,sy);
    if(next<0||!free(s,next)||(toward&&next===actor.pos))break;
    path.push(next);pos=next;
  }
  if(path.length){
    logState(s,target,target===actor?'recoil':toward?'pull':'push',path.length);
    move(s,target,path,false);
  }
  const missing=cells-path.length;
  if(!toward&&crash&&missing>0&&alive(target)){
    // Choque: daño sin elemento ni escalado = 2 × casillas que faltaban + mitad del nivel del que empuja.
    const amount=2*missing+Math.floor((actor.level||s.floor||0)/2);
    caused(s,actor,'choque',()=>hit(s,actor,target,amount,'damage',false,'neutral'));
  }
}
/**
 * En guardia!: escudo del 10 % (15/20 % en los niveles 2/3) de la vida máxima + el nivel hasta el próximo turno del lanzador.
 * Al terminar su turno se crea una zona (círculo de 3 a su alrededor) que dura hasta su próximo turno:
 * cada enemigo que entre recibe el daño de la habilidad y es empujado 2 casillas (una vez por enemigo).
 */
function guard(s,unit,skill){
  const o=skillOptions(skill);
  const amount=Math.round(unit.max*(o.shieldPct||10)/100)+(unit.level||0);
  unit.effects.barrier={value:amount,turns:99,untilOwnTurn:true};
  unit.guardPending={skill:skill[0],size:o.size||3,push:o.guardPush||2};
  emit(s,{kind:'buff',tone:'shield',unit:unit.id,pos:unit.pos,text:'⛨ '+amount});
  logState(s,unit,'barrier',amount);
  logPart(s,unit,'rechaza a quien se acerque');
}
/** Zona de En guardia!: se activa cuando un enemigo entra en ella (una vez por enemigo). */
function guardZoneCheck(s,unit,previous){
  for(const zone of s.guardZones||[]){
    const owner=s.units.find(u=>u.id===zone.owner);
    if(!owner||!alive(owner)||!alive(unit)||!!owner.enemy===!!unit.enemy||zone.hit.includes(unit.id))continue;
    const inside=p=>p>=0&&distance(s,owner.pos,p)<=zone.size;
    if(!inside(unit.pos)||inside(previous))continue;
    zone.hit.push(unit.id);
    const index=classes[owner.classId]?.skills.findIndex(k=>k[0]===zone.skill);
    const skill=index>=0?skillFor(owner,index,true):null;
    caused(s,owner,zone.skill,()=>{
      if(skill&&skill[4]>0)hit(s,owner,unit,scaledDamage(owner,skill,roll(skill[3],skill[4],Math.random)),'damage',false,armorType(owner,skill),false);
      if(alive(unit))shove(s,owner,unit,zone.push,false);
    });
    return true;
  }
  return false;
}
/** Aplica una habilidad a una unidad concreta (daño, efectos, empuje...). */
/** ¿Es una habilidad de daño en área? */
export function isAreaDamage(skill){
  const o=skillOptions(skill);
  return (skill[5]==='blast'||!!o.area)&&skill[4]>0&&!supportKinds.includes(skill[5]);
}
/** Daño en área: pleno en la casilla central y −20 % por cada casilla de distancia (mínimo 60 %). */
export function areaFalloff(s,center,pos,skill){
  if(!isAreaDamage(skill)||center==null||pos==null)return 1;
  return Math.max(.6,1-.2*distance(s,center,pos));
}
/** Carga mágica: la gasta la primera habilidad que hace daño (área incluida) tras lanzarla. */
function spendCharges(s,unit,skill){
  if(unit.effects?.arcane&&skill[4]>0&&skill[5]!=='arcane'){delete unit.effects.arcane;logState(s,unit,'uncharge');}
}
/** Multiplicador de daño de una habilidad sin el daño plano: % de daño (mágico + su elemento, nivel incluido), pasivas y Furia. */
export const percentScale=(unit,skill)=>{
  const pe=passiveEffects(unit);
  const dealt=(pe.dealtAll||0)+(skillSchool(unit,skill)==='magic'?pe.dealtMagic||0:0);
  return (1+damagePercent(unit,skill)/100)*(1+dealt/100)*furyBonus(unit);
};
/**
 * Invierno gélido y Tormenta: golpean a todos los enemigos del mapa con un % de su vida máxima (jefes, la mitad),
 * escalado por el % de daño mágico y de su elemento del lanzador; luego cuenta la resistencia del enemigo.
 * Invierno gélido repite el golpe al empezar el turno de cada uno.
 */
function storm(s,unit,skill,rng){
  const o=skillOptions(skill),[lo,hi]=o.pct,mult=percentScale(unit,skill);
  for(const foe of s.units.filter(u=>alive(u)&&!!u.enemy!==!!unit.enemy)){
    const pct=lo+rng()*(hi-lo);
    const amount=Math.max(1,Math.round(foe.max*pct/100*(foe.boss?.5:1)*mult));
    emit(s,{kind:'spell',effect:'chain',actor:unit.id,from:foe.pos,pos:foe.pos,name:skill[0],element:o.element,trigger:true});
    hit(s,unit,foe,amount,'damage',false,o.element,false);
    if(o.repeat&&alive(foe))foe.effects.winter={value:amount,turns:99,element:o.element};
  }
}
/** Ejecución (Golpe de gracia): el objetivo muere en el acto. */
function execute(s,unit,target){
  const amount=target.hp;
  target.hp=0;
  emit(s,{kind:'damage',unit:target.id,pos:target.pos,from:unit.pos,amount,critical:true,element:'physical'});
  logDamage(s,unit,target,{d:amount,e:'physical',k:1,w:'ejecución'});
  releaseMinions(s,target);
}
/** Kunai voltaico: el rayo salta a los enemigos cercanos al objetivo, cada uno una vez. */
function bounce(s,unit,target,skill,rng){
  const {count=5,radius=2,pct=50,chain=false}=skillOptions(skill).bounce;
  // Rayo en cadena: salta de enemigo en enemigo (≤radio del anterior, sin repetir) y pierde un % en cada salto.
  if(chain){
    const hitSet=new Set([target]);let from=target,factor=1;
    for(let i=0;i<count;i++){
      const next=s.units.filter(u=>alive(u)&&!hitSet.has(u)&&!!u.enemy===!!target.enemy&&distance(s,u.pos,from.pos)<=radius)
        .sort((a,b)=>distance(s,a.pos,from.pos)-distance(s,b.pos,from.pos))[0];
      if(!next)break;
      factor*=pct/100;hitSet.add(next);
      emit(s,{kind:'spell',effect:'chain',actor:unit.id,from:from.pos,pos:next.pos,name:skill[0],element:skillOptions(skill).element,trigger:true});
      caused(s,unit,'rebote',()=>hit(s,unit,next,scaledDamage(unit,skill,roll(skill[3],skill[4],rng),factor),'damage',false,armorType(unit,skill),false));
      from=next;
    }
    return;
  }
  const near=s.units.filter(u=>alive(u)&&u!==target&&!!u.enemy===!!target.enemy&&distance(s,u.pos,target.pos)<=radius)
    .sort((a,b)=>distance(s,a.pos,target.pos)-distance(s,b.pos,target.pos)).slice(0,count);
  let from=target.pos;
  for(const other of near){
    emit(s,{kind:'spell',effect:'chain',actor:unit.id,from,pos:other.pos,name:skill[0],element:'lightning',trigger:true});
    caused(s,unit,'rebote',()=>hit(s,unit,other,scaledDamage(unit,skill,roll(skill[3],skill[4],rng),pct/100),'damage',false,armorType(unit,skill),false));
    from=other.pos;
  }
}
function applySkill(s,unit,target,skill,rng,scale=1,origin){
  const [name,,,min,max,kind]=skill;
  const opts=skillOptions(skill);
  const value=opts.value;
  if(supportKinds.includes(kind)){
    if(kind==='shield'){effect(target,'shield',value||8,2);logState(s,target,'shield',value||8,2);emit(s,{kind:'buff',tone:'shield',unit:target.id,pos:target.pos,text:'⛨ '+(value||8)});return;}
    if(kind==='domain'){
      effect(target,'domain',value||1,opts.turns||2);
      const extra=value||1;
      logState(s,target,'domain',extra,opts.turns||2);
      emit(s,{kind:'buff',tone:'blind',unit:target.id,pos:target.pos,text:'Dominio +'+extra});
      return;
    }
    if(kind==='reach'){
      effect(target,'reach',value||3,opts.turns||2);
      logState(s,target,'reach',value||3,opts.turns||2);
      emit(s,{kind:'buff',tone:'mp',unit:target.id,pos:target.pos,text:'+'+(value||3)+' alcance'});
      return;
    }
    if(kind==='eclipse'){
      const foes=s.units.filter(u=>alive(u)&&!!u.enemy!==!!unit.enemy);
      for(const foe of foes){effect(foe,'blind',value||6,1);emit(s,{kind:'buff',tone:'blind',unit:foe.id,pos:foe.pos,text:'−'+(value||6)+' alcance'});}
      note(s,'todos los enemigos: −'+(value||6)+' de alcance');
      return;
    }
    if(kind==='cloak'){
      // Capa de invisibilidad: invisible y +PM ahora mismo.
      makeInvisible(s,target,opts.turns||3);
      s.mp+=value||2;emit(s,{kind:'mp',gain:true,unit:target.id,pos:target.pos,amount:value||2});
      logPart(s,target,{m:value||2});
      return;
    }
    if(kind==='focus'){addCombo(s,target,opts.gainCombo||2);return;}
    if(kind==='arcane'){
      // Carga mágica: +N % de daño a la siguiente habilidad que haga daño (máx. 3 cargas; se pierden al acabar el turno).
      const charges=Math.min(opts.max||3,(target.effects.arcane?.value||0)+1);
      target.effects.arcane={value:charges,turns:1,pct:value||10};
      emit(s,{kind:'buff',tone:'fury',unit:target.id,pos:target.pos,text:'Carga '+charges});
      logState(s,target,'arcane',charges);
      return;
    }
    if(kind==='sprint'){s.mp+=value||2;logPart(s,target,{m:value||2});emit(s,{kind:'mp',gain:true,unit:target.id,pos:target.pos,amount:value||2});return;}
    if(kind==='fury'){effect(target,'fury',value||10,opts.turns||2);logState(s,target,'fury',value||10,opts.turns||2);emit(s,{kind:'buff',tone:'fury',unit:target.id,pos:target.pos,text:'+'+Math.round((furyBonus(target)-1)*100)+' % daño'});return;}
    if(kind==='haste'){effect(target,'haste',value||2,target===unit?2:1);logPart(s,target,{m:value||2,w:'próximo turno'});emit(s,{kind:'buff',tone:'mp',unit:target.id,pos:target.pos,text:'+'+(value||2)+' PM'});return;}
    const amount=Math.min(target.max-target.hp,rotHeal(target,Math.round((roll(min,max,rng)+Math.floor(unit.level/2))*(1+(passiveEffects(unit).healPct||0)/100))));
    target.hp+=amount;
    if(kind==='cleanse')for(const key of ['poison','burn','slow','expose','weak'])delete target.effects[key];
    emit(s,{kind:'heal',unit:target.id,from:unit.pos,pos:target.pos,amount});
    logPart(s,target,{h:amount});
    if(kind==='cleanse')logState(s,target,'cleanse');
    return;
  }
  if(kind==='swap'){
    const a=unit.pos,b=target.pos;
    unit.pos=b;target.pos=a;
    emit(s,{kind:'move',unit:unit.id,look:unit.look||unit.classId,from:a,path:[b]});
    emit(s,{kind:'move',unit:target.id,look:target.look||target.classId,from:b,path:[a]});
    logState(s,target,'swap');
    return;
  }
  // Cargas (Balestra, Carga heroica): primero corre en línea recta hasta quedar pegado al objetivo.
  let dir=null,traveled=0;
  if(kind==='lunge'||kind==='charge'){
    dir=direction(s,unit.pos,target.pos);
    const start=unit.pos,route=[];
    for(let p=step(s,unit.pos,dir.dx,dir.dy);p>=0&&p!==target.pos;p=step(s,p,dir.dx,dir.dy))route.push(p);
    if(route.length)move(s,unit,route,false,false,'charge');
    traveled=distance(s,start,unit.pos);
    if(!alive(unit))return;
  }
  // Los hechizos que pueden apuntar a aliados (como el Gancho) no les hacen daño; los «friendly» sí.
  if(max>0&&(opts.friendly||!!target.enemy!==!!unit.enemy)){
    const element=skillElement(unit,skill);
    const critical=rng()<Math.min(1,critChance(unit)+(opts.crit||0)/100);
    const before=target.hp;
    // Con «burnChance», el fuego solo quema con esa probabilidad (si no, siempre).
    const burns=opts.burnChance===undefined||rng()*100<opts.burnChance;
    // Lanza abisal: más daño si el objetivo está pegado.
    const melee=opts.meleeBonus&&distance(s,unit.pos,target.pos)===1?1+opts.meleeBonus/100:1;
    const cold=frozenHit(target,element);
    // Golpe mortal: +N % si el objetivo tiene la mitad de la vida o menos.
    const finisher=opts.lowHpBonus&&target.hp<=target.max/2?1+opts.lowHpBonus/100:1;
    // Carga mágica del lanzador (se gasta al acabar el lanzamiento, ver act) y Chispa: +20 % al siguiente golpe del Mago.
    const charged=unit.effects?.arcane?1+unit.effects.arcane.value*(unit.effects.arcane.pct||10)/100:1;
    const shocked=target.effects?.shock&&target.effects.shock.source===unit.id?1+target.effects.shock.value/100:1;
    if(shocked>1){delete target.effects.shock;logState(s,target,'unshock');}
    hit(s,unit,target,scaledDamage(unit,skill,roll(min,max,rng),scale*melee*cold*finisher*charged*shocked),'damage',critical,armorType(unit,skill),burns);
    frozenAfter(s,target);
    if(burns)ignite(s,target,before-target.hp,element);
    // Robo de vida de la habilidad (Punzón): un % del daño hecho de verdad.
    if(opts.lifesteal&&alive(unit)){
      const heal=Math.min(unit.max-unit.hp,rotHeal(unit,Math.round((before-target.hp)*opts.lifesteal/100)));
      if(heal>0){unit.hp+=heal;emit(s,{kind:'heal',unit:unit.id,from:target.pos,pos:unit.pos,amount:heal});logPart(s,unit,{h:heal,w:'robo de vida'});}
    }
  }
  // Viscerar y Raikiri gastan todos los puntos de combo (el daño extra ya iba en la tirada).
  if(opts.combo?.spend&&unit.effects?.combo){delete unit.effects.combo;logState(s,unit,'uncombo');}
  if(max>0&&!!target.enemy!==!!unit.enemy){
    // Golpe de gracia: si le deja al 15 % de su vida o menos (jefes: 10 %), lo ejecuta.
    if(opts.execute&&alive(target)&&target.hp<=target.max*(target.boss?opts.executeBoss??opts.execute:opts.execute)/100)execute(s,unit,target);
    // Kunai voltaico: rebota a los enemigos a ≤N casillas del objetivo (hasta M), con un % del daño.
    if(opts.bounce&&scale===1)bounce(s,unit,target,skill,rng);
    // Chispa: electrifica; el siguiente golpe de este lanzador a este enemigo hace +N % (hasta el final de su próximo turno).
    if(alive(target)&&opts.shock){target.effects.shock={value:opts.shock,turns:99,source:unit.id,untilTurnOf:unit.id,skips:1};logState(s,target,'shock',opts.shock);}
    if(alive(target)&&opts.bleed){effect(target,'bleed',bleedValue(unit,opts.bleedBase||2),2);logDot(s,target,'bleed');}
    if(alive(target)&&opts.poison&&kind==='damage'){effect(target,'poison',poisonValue(unit,opts.poison),2);logDot(s,target,'poison');}
    // Huida magistral: si lo mata, invisible y +PM.
    if(opts.onKill&&!alive(target)&&alive(unit)){
      makeInvisible(s,unit,(opts.onKill.invisible||1)+1);
      if(opts.onKill.mp){s.mp+=opts.onKill.mp;emit(s,{kind:'mp',gain:true,unit:unit.id,pos:unit.pos,amount:opts.onKill.mp});logPart(s,unit,{m:opts.onKill.mp});}
    }
  }
  if(kind==='disarm'&&alive(target)&&!!target.enemy!==!!unit.enemy){
    // Desarme: −N % de daño hasta el próximo turno del lanzador.
    target.effects.feeble={value:value||40,turns:99,untilTurnOf:unit.id};
    emit(s,{kind:'buff',tone:'blind',unit:target.id,pos:target.pos,text:'−'+(value||40)+' % daño'});
    logState(s,target,'feeble',value||40);
  }
  // Balestra: se teletransporta detrás del objetivo (si esa casilla está ocupada, se queda pegado).
  if(kind==='lunge'&&alive(unit)){
    const behind=step(s,target.pos,dir.dx,dir.dy);
    if(behind>=0&&free(s,behind))move(s,unit,[behind],false,true,'bolt');
  }
  if(!alive(target))return;
  // Carga heroica: empuja tantas casillas como recorrió + 1 (a un aliado sin daño por choque).
  if(kind==='charge')shove(s,unit,target,traveled+1,false,unit.pos,!!target.enemy!==!!unit.enemy);
  if(kind==='expose'){effect(target,'expose',value||3,2);logState(s,target,'expose',value||3,2);}
  if(kind==='slow'&&(opts.slowChance===undefined||rng()*100<opts.slowChance)){
    // Flecha helada: siempre −1 PM y a veces −2.
    const amount=opts.slowBonus&&rng()*100<opts.slowBonus.chance?opts.slowBonus.value:value||2;
    drainMp(s,target,amount,1);
  }
  if(kind==='venom'){effect(target,'poison',poisonValue(unit,value||2),2);logDot(s,target,'poison');}
  if(kind==='detonate'&&!!target.enemy!==!!unit.enemy){
    const [lo,hi]=opts.detonate||[3,5];
    target.effects.detonate={value:scaledDamage(unit,skill,roll(lo,hi,rng)),turns:1,by:unit.id};
    logState(s,target,'detonate');
  }
  if(opts.freeze&&kind!=='snare'&&!!target.enemy!==!!unit.enemy)freeze(s,unit,target);
  if(kind==='contagion'&&!!target.enemy!==!!unit.enemy){
    // Contagio: al objetivo y a sus aliados a ≤N casillas: −PA y −25 % de daño 1 turno (+1 con Expansión) y veneno.
    const turns=1+(unit.effects?.domain?.value||0);
    const sick=s.units.filter(u=>alive(u)&&!!u.enemy===!!target.enemy&&distance(s,u.pos,target.pos)<=(opts.spread||2));
    for(const u of sick){
      effect(u,'weak',value||2,turns);effect(u,'feeble',opts.feeble||25,turns);
      logPart(s,u,{a:-(value||2)});logState(s,u,'feeble',opts.feeble||25,turns);
      if(opts.poison){effect(u,'poison',poisonValue(unit,opts.poison),opts.poisonTurns||2);logDot(s,u,'poison');}
    }
  }
  if(kind==='track'&&alive(target)){target.effects.tracked={value:1,turns:opts.turns||2,by:unit.id};logState(s,target,'tracked',0,opts.turns||2);}
  if(kind==='curse'){effect(target,'weak',value||1,1);logPart(s,target,{a:-(value||1)});}
  if(kind==='corrode'){
    // Dura hasta el próximo turno del lanzador.
    effect(target,'corrode',value||25,99);target.effects.corrode.untilTurnOf=unit.id;
    logState(s,target,'corrode',value||25);
    if(opts.poison){effect(target,'poison',poisonValue(unit,opts.poison),1);logDot(s,target,'poison');}
  }
  if(kind==='push')shove(s,unit,target,opts.push||1,false,origin??unit.pos);
  if(kind==='pull')shove(s,unit,target,opts.pull==='melee'?Math.max(0,distance(s,unit.pos,target.pos)-1):opts.pull||1,true);
}
/** Lo que paga la tienda por un objeto: la mitad de su precio y de las gemas engastadas. */
export const sellValue=item=>Math.floor(item.price/2)+runesOf(item).reduce((sum,r)=>sum+Math.floor(r.price/2),0);
function gearAction(s,p,a,rng) {
  const bagIndex=p.bag.findIndex(item=>item.id===a.item);
  const item=p.bag[bagIndex];
  if(a.type==='train'){
    if(!s.training||p.trained)fail('No tienes una mejora pendiente.');
    const choice=trainingOffer(p).find(option=>option.index===a.skill);
    if(!choice)fail('Esa habilidad no está entre las cartas ofrecidas.');
    p.skillRanks[choice.index]++;
    p.trained=true;
    p.trainOffer=[];
  }else if(a.type==='reward'){
    const choices=s.offers[p.id];
    if(s.picks.includes(p.id)||!choices)fail('Ya elegiste botín.');
    const loot=choices.find(choice=>choice.id===a.item);
    if(!loot&&a.item!==null)fail('Botín inválido.');
    if(loot){adoptWeapon(p,loot);tinker(s,p,loot);}
    if(loot&&a.equip===true&&loot.kind==='gear'){
      if(!canWield(p,loot))fail('Esa arma es de otra clase: guárdala o pásasela a quien la use.');
      const key=equipTarget(p,loot,a.slot);
      if(p.equipment[key])p.bag.push(p.equipment[key]);
      p.equipment[key]=loot;
    }else if(loot)p.bag.push(loot);
    s.picks.push(p.id);
  }else if(a.type==='buy'){
    if(s.phase!=='shop')fail('Solo puedes comprar en la tienda.');
    const i=s.stock.findIndex(listing=>listing.id===a.item);
    if(i<0)fail('Ya no está a la venta.');
    if(p.gold<s.stock[i].price)fail('No tienes suficiente tusi.');
    const [bought]=s.stock.splice(i,1);
    p.gold-=bought.price;
    adoptWeapon(p,bought);tinker(s,p,bought);
    // Equipo para una ranura vacía: se pone directamente (los anillos, en el primer anillo libre).
    const key=bought.kind==='gear'?equipTarget(p,bought):null;
    if(key&&!p.equipment[key]&&canWield(p,bought)){p.equipment[key]=bought;note(s,p.name+' compra y se equipa '+bought.name+'.');}
    else p.bag.push(bought);
  }else if(a.type==='sell'&&a.slot!==undefined){
    // Vender una pieza equipada (solo en la tienda).
    if(s.phase!=='shop')fail('Solo puedes vender en la tienda.');
    const gear=p.equipment[a.slot];
    if(!Object.hasOwn(equipSlots,a.slot)||!gear)fail('Ranura vacía.');
    delete p.equipment[a.slot];
    const earned=sellValue(gear);
    p.gold+=earned;
    note(s,p.name+' vende '+gear.name+' por '+earned+' tusi.');
  }else if(a.type==='unequip'){
    if(!Object.hasOwn(p.equipment,a.slot))fail('Ranura vacía.');
    p.bag.push(p.equipment[a.slot]);
    delete p.equipment[a.slot];
  }else if(a.type==='unsocket'){
    fail('Las gemas engastadas son permanentes: no se pueden extraer.');
  }else if(a.type==='next'){
    if(s.players[0].id!==p.id)fail('Solo el anfitrión puede continuar.');
    if(s.picks.length!==s.players.length)fail('Falta elegir botín.');
    if(s.training&&s.players.some(p=>!p.trained))fail('Falta elegir habilidades.');
    openRoute(s,rng);
  }else{
    if(!item)fail('Objeto no encontrado.');
    if(a.type==='equip'&&item.kind==='gear'){
      if(a.slot!==undefined&&slotKind(a.slot)!==item.slot)fail('Ese objeto no encaja en la ranura.');
      if(!canWield(p,item))fail('Esa arma es de otra clase: solo '+classes[item.weaponClass].name+' puede usarla.');
      const key=equipTarget(p,item,a.slot);
      p.bag.splice(bagIndex,1);
      if(p.equipment[key])p.bag.push(p.equipment[key]);
      p.equipment[key]=item;
    }else if(a.type==='socket'&&item.kind==='rune'&&Object.hasOwn(p.equipment,a.slot)){
      const gear=p.equipment[a.slot];
      const set=runesOf(gear);
      if(socketsOf(gear)===0)fail('Ese equipo no tiene huecos para gemas (la forja puede abrirle uno).');
      if(set.length>=socketsOf(gear))fail('Ese equipo no tiene huecos libres: las gemas engastadas son permanentes y no se pueden reemplazar.');
      p.bag.splice(bagIndex,1);
      gear.runes=[...set,item];delete gear.socket;
    }else if(a.type==='sell'){
      if(s.phase!=='shop')fail('Solo puedes vender en la tienda.');
      p.bag.splice(bagIndex,1);
      const earned=sellValue(item);
      p.gold+=earned;
      note(s,p.name+' vende '+item.name+' por '+earned+' tusi.');
    }else fail('Acción de inventario inválida.');
  }
}
export function act(s,id,a,rng=Math.random) {
  luck=rng;
  const player=s.players.find(p=>p.id===id);
  if(!player)fail('Jugador desconocido.');
  migrateState(s);
  const host=s.players[0].id===id;
  // En la sala, antes de empezar: cada jugador puede cambiar de clase y de maestrías.
  // (Las maestrías las pone el servidor desde la cuenta, nunca el propio cliente.)
  if(a.type==='class'&&s.phase==='lobby'){
    if(!Object.hasOwn(classes,a.classId))fail('Elige una clase válida.');
    player.classId=a.classId;
    lobbyLoadout(player);
    return;
  }
  if(a.type==='loadout'&&s.phase==='lobby'){
    if(!a.trusted)fail('Las cartas se cargan desde tu cuenta.');
    player.loadouts=a.loadouts||{};
    lobbyLoadout(player);
    return;
  }
  if(a.type==='start'&&s.phase==='lobby'&&host){
    s.route=makeRoute(rng,1);
    s.act=1;
    s.bossKills=0;
    startingTalents(s,rng);
    openRoute(s,rng);
    return;
  }
  // Pausa: congela el reloj (turno, voto, tienda...) y a los enemigos; cualquiera puede pausar o reanudar.
  if(a.type==='pause'){
    if(['lobby','over'].includes(s.phase))fail('No hay nada que pausar.');
    if(!s.paused){
      s.paused={by:player.name,at:Date.now(),left:s.deadline==null?null:Math.max(0,s.deadline-Date.now())};
      note(s,player.name+' pausa la partida.');
    }else{
      const gone=Date.now()-s.paused.at;
      s.deadline=s.paused.left==null?null:Date.now()+s.paused.left;
      if(s.turnStarted)s.turnStarted+=gone;
      note(s,player.name+' reanuda la partida.');
      s.paused=null;
    }
    return;
  }
  if(s.paused)fail('La partida está en pausa.');
  const calm=['reward','shop','forge','map','event'].includes(s.phase);
  if(a.type==='give'){
    if(!calm)fail('Solo podéis intercambiar fuera del combate.');
    give(s,player,a);
    return;
  }
  if(calm&&['equip','unequip','socket','unsocket'].includes(a.type)){gearAction(s,player,a,rng);return;}
  if(s.phase==='event'&&a.type==='eventPick'){eventPick(s,player,a.choice??null,rng);return;}
  if(s.phase==='map'||s.phase==='event'){
    if(a.type!=='vote')fail('Ahora toca votar.');
    if(!s.vote)fail('Esperando a que el grupo elija.');
    castVote(s,player,a.option,rng);
    return;
  }
  if(s.phase==='forge'){
    if(a.type==='ready'){
      if(!s.ready.includes(player.id))s.ready.push(player.id);
      else s.ready=s.ready.filter(id=>id!==player.id);
      if(s.players.every(p=>s.ready.includes(p.id)))openRoute(s,rng);
      else armTimer(s,s.ready.length);
      return;
    }
    if(a.type!=='forge')fail('Acción no disponible en la forja.');
    const item=player.bag.find(i=>i.id===a.item)||Object.values(player.equipment).find(i=>i.id===a.item);
    if(!forgeModes[a.mode])fail('Operación de forja desconocida.');
    const blocked=forgeBlock(item,a.mode);
    if(blocked)fail(blocked);
    const cost=forgeCost(item,a.mode,player);
    if(player.gold<cost)fail('No tienes suficiente tusi.');
    player.gold-=cost;
    const before=item.rarity;
    const result={};
    forgeItem(item,a.mode,rng,result);
    const detail=result.stat?': '+statNames[result.stat]+' '+result.from+' → '+result.to:'';
    note(s,player.name+' forja '+item.name+' ('+forgeModes[a.mode].name.toLowerCase()+(before!==item.rarity?' → '+item.rarity.toLowerCase():'')+detail+') por '+cost+' tusi.');
    return;
  }
  if(s.phase==='shop'&&a.type==='reroll-shop'){
    const cost=shopRerollCost(s);
    if(player.gold<cost)fail('No tienes suficiente tusi para re-tirar la tienda.');
    player.gold-=cost;
    s.stock=stockFor(s,rng);
    s.rerolls=(s.rerolls||0)+1;
    note(s,player.name+' paga '+cost+' tusi y el mercader saca género nuevo.');
    return;
  }
  if(s.phase==='shop'){
    if(a.type==='ready'){
      if(!s.ready.includes(player.id))s.ready.push(player.id);
      else s.ready=s.ready.filter(id=>id!==player.id);
      if(s.players.every(p=>s.ready.includes(p.id)))openRoute(s,rng);
      else armTimer(s,s.ready.length);
      return;
    }
    if(!['buy','sell'].includes(a.type))fail('Acción no disponible en la tienda.');
    gearAction(s,player,a,rng);
    return;
  }
  if(a.type==='restart'&&['won','lost'].includes(s.phase)&&host){
    Object.assign(s,create(),{players:s.players.map(p=>{
      const fresh={...p,equipment:{},bag:[],level:1,xp:0,trained:true,boons:{}};
      lobbyLoadout(fresh);
      return fresh;
    }),seq:s.seq});
    return;
  }
  if(s.phase==='reward'){gearAction(s,player,a,rng);return;}
  if(s.phase!=='combat'||s.units[s.turn].id!==id||(s.deadline!=null&&Date.now()>=s.deadline))fail('No es tu turno.');
  const unit=s.units[s.turn];
  if(a.type==='end'){advance(s,rng);return;}
  if(a.type==='move'){
    const path=paths(s,unit,s.mp).get(a.pos);
    if(!path)fail('Casilla fuera de alcance.');
    move(s,unit,path);
    if(!alive(unit))advance(s,rng);
    return;
  }
  const skill=skillFor(unit,a.skill);
  if(a.type!=='skill'||!Number.isInteger(a.skill)||!skill)fail('Acción inválida.');
  const [,,,,,kind]=skill;
  const cost=skillCost(s,unit,skill);
  if(cost>s.ap)fail('No te quedan suficientes puntos de acción.');
  if(castsLeft(s,unit,skill)<=0)fail('Ya usaste '+skill[0]+' todas las veces que permite este turno.');
  const target=s.units.find(u=>alive(u)&&u.pos===a.pos);
  if(kind==='dash'){
    if(!castableCell(s,unit,a.pos,skill))fail('No hay una ruta libre a esa casilla.');
    s.ap-=cost;countCast(s,unit,skill);
    spellCue(s,unit,a.pos,kind);
    const o=skillOptions(skill);
    const teleport=!!o.teleport;
    // Paso Kinkou sobre una unidad: aterriza en la casilla libre pegada a ella.
    const landing=o.kinkou&&!free(s,a.pos)?kinkouLanding(s,unit,a.pos):a.pos;
    const crossed=o.thunder?lineCells(s,unit.pos,a.pos):[];
    const route=teleport?[landing]:paths(s,unit,skill[2]).get(a.pos);
    logged(s,unit,skill[0],()=>{
    move(s,unit,route,false,teleport,o.thunder?'bolt':null);
    // Impacto Trueno: daño de rayo a los enemigos que había en medio.
    if(o.thunder&&alive(unit))for(const victim of s.units.filter(u=>alive(u)&&u.enemy!==unit.enemy&&crossed.includes(u.pos)))
      applySkill(s,unit,victim,skill,rng);
    if(o.gainCombo&&alive(unit))addCombo(s,unit,o.gainCombo);
    });
    finish(s,rng);
    if(s.phase==='combat'&&!alive(unit))advance(s,rng);
    return;
  }
  if(castsOnCell(skill)){
    if(!castableCell(s,unit,a.pos,skill))fail('Casilla fuera de alcance o sin línea de visión.');
    s.ap-=cost;countCast(s,unit,skill);
    const area=spellArea(s,a.pos,skill,unit);
    spellCue(s,unit,a.pos,kind,area,skill);
    logged(s,unit,skill[0],()=>{
    // Salto valiente: se teletransporta a la casilla y golpea alrededor.
    if(kind==='leap')move(s,unit,[a.pos],false,false,'leap');
    const support=supportKinds.includes(kind);
    // Empujes en área: primero los más lejanos, para que no se bloqueen entre ellos.
    const origin=skillOptions(skill).pushFrom==='center'?a.pos:unit.pos;
    // «friendly»: golpea a todo lo que haya en el área, aliados incluidos (Flecha Flamígera).
    const hits=s.units.filter(u=>alive(u)&&area.includes(u.pos)&&(skillOptions(skill).friendly?u!==unit:support?!u.enemy:u.enemy)
      // Flecha Explosiva: solo lo que se ve desde la casilla del impacto (tras un muro, a salvo).
      &&(!skillOptions(skill).blastSight||u.pos===a.pos||lineOfSight(s,a.pos,u.pos,u.id)))
      .sort((a,b)=>kind==='push'?distance(s,origin,b.pos)-distance(s,origin,a.pos):kind==='pull'?distance(s,unit.pos,a.pos)-distance(s,unit.pos,b.pos):0);
    if(kind==='snare'){
      // Una sola Tramposa por arquero: la nueva sustituye a la anterior. Dura hasta el final del combate.
      const o=skillOptions(skill),limit=o.maxTraps||1;
      const mine=(s.snares||[]).filter(t=>t.owner===unit.id&&t.skill===skill[0]);
      const drop=new Set(mine.slice(0,Math.max(0,mine.length-limit+1)));
      s.snares=(s.snares||[]).filter(t=>!drop.has(t)&&t.pos!==a.pos);
      s.snares.push({owner:unit.id,pos:a.pos,skill:skill[0],trigger:o.trigger??1,visible:!!o.visible});
      note(s,o.visible?'coloca una trampa':'coloca una trampa oculta');
    }
    else if(kind==='guard')guard(s,unit,skill);
    else if(kind==='storm')storm(s,unit,skill,rng);
    else if(kind==='smoke'){
      // Bomba de humo: los héroes dentro son invisibles hasta el próximo turno del lanzador.
      s.smokes=(s.smokes||[]).filter(z=>z.owner!==unit.id);
      s.smokes.push({owner:unit.id,cells:area});
      note(s,'el humo oculta a quien esté dentro');
    }
    else if(alive(unit)){
      for(const other of hits)applySkill(s,unit,other,skill,rng,areaFalloff(s,a.pos,other.pos,skill),origin);
      // Danza de las hojas: si mata a alguien, devuelve PA (una vez por lanzamiento).
      const refund=skillOptions(skill).refundOnKill;
      if(refund&&hits.some(u=>!alive(u))&&alive(unit)){s.ap+=refund;emit(s,{kind:'buff',tone:'mp',unit:unit.id,pos:unit.pos,text:'+'+refund+' PA'});logPart(s,unit,{a:refund});}
      // Tierra quemada: el suelo arde N turnos del lanzador; quien entre o empiece su turno ahí, se quema.
      const scorch=skillOptions(skill).scorch;
      if(scorch){
        s.scorches=(s.scorches||[]).filter(z=>z.owner!==unit.id);
        s.scorches.push({owner:unit.id,cells:area,turns:scorch,value:Math.max(1,Math.round(scaledDamage(unit,skill,(skill[3]+skill[4])/2)/4))});
        note(s,'el suelo arde '+scorch+(scorch===1?' turno':' turnos'));
      }
    }
    spendCharges(s,unit,skill);
    // Retroceso del lanzador (Flecha Flamígera): se aleja de la casilla elegida; si choca, se hace daño.
    if(skillOptions(skill).recoil&&alive(unit))shove(s,unit,unit,skillOptions(skill).recoil,false,a.pos);
    });
    finish(s,rng);
    // Habilidades que pasan el turno al lanzarse (En guardia!).
    if(s.phase==='combat'&&(!alive(unit)||skillOptions(skill).endsTurn))advance(s,rng);
    return;
  }
  if(!targetable(s,unit,target,skill))fail('Objetivo inválido, fuera de alcance o sin línea de visión.');
  s.ap-=cost;countCast(s,unit,skill,target);
  spellCue(s,unit,target.pos,kind,undefined,skill);
  logged(s,unit,skill[0],()=>{
    applySkill(s,unit,target,skill,rng);
    spendCharges(s,unit,skill);
  });
  finish(s,rng);
  if(s.phase==='combat'&&!alive(unit))advance(s,rng);
}

/** Solo para los tests: mover unidades y empezar turnos a mano. */
export const _test={showEvent:(...a)=>showStep(...a),finish:(...a)=>finish(...a),openFloor:(...a)=>openFloor(...a),move:(...a)=>move(...a),beginTurn:(...a)=>beginTurn(...a),summon:(...a)=>summon(...a),drainMp:(...a)=>drainMp(...a)};
