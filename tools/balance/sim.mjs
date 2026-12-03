// Simulación de equilibrio: daño por turno de cada clase en los pisos 1, 10, 20 y 30.
// Uso: node tools/balance/sim.mjs  (opción --antes para el Arquero sin el ajuste de A/B)
// Supuestos (aproximados, para comparar clases entre sí, no para predecir combates exactos):
//  · Nivel del héroe = piso (+8 % de daño y +4 PV por nivel, como en el juego).
//  · Equipo: una pieza por hueco, de nivel = piso; rareza normal (1–9), poco común (10–19), rara (20–29), legendaria (30).
//    Se promedia sobre 40 tiradas de equipo.
//  · Habilidades: piso 1 → las 3 iniciales a rango 1; piso 10 → 9 habilidades; piso 20+ → las 15.
//    Rango: 1 (piso 1), 2 (piso 10–19), 3 (piso 20+).
//  · Enemigo: el primero cuerpo a cuerpo de un encuentro de ese piso (armadura y vida reales del juego).
//  · Turno: la mejor combinación de habilidades con 6 PA (+PA del equipo), respetando usos por turno.
//    Las que tienen recarga cuentan su daño repartido entre sus turnos (1/(recarga+1)).
//    Venenos y sangrados: su daño de 2 turnos se suma al golpe. Golpe mortal: ×1,375 (media).
//  · Grupo de 3 enemigos juntos: las áreas golpean ~2,2–2,6 «enemigos completos» (con la caída por distancia).
import {percentScale,classes,skillFor,heroStats,rollItem,encounter,damagePreview,skillOptions,create,slots,adoptWeapon,poisonValue,bleedValue} from '../../engine.js';

const before=process.argv.includes('--antes');
// Variantes para H: --nivel=N (% de daño por nivel, hoy 8) y --vida=K (vida enemiga ×(1+K·(piso−1)), hoy 0).
const arg=(name,def)=>Number((process.argv.find(a=>a.startsWith('--'+name+'='))||'').split('=')[1]??def)||def;
const LEVEL=arg('nivel',8),HPK=Number((process.argv.find(a=>a.startsWith('--vida='))||'--vida=0').split('=')[1]);
const DMGK=Number((process.argv.find(a=>a.startsWith('--golpe='))||'--golpe=0').split('=')[1]);
if(before){
  classes.tirador.hp=31;
  const set=(name,lo,hi)=>{const k=classes.tirador.skills.find(x=>x[0]===name);k[3]=lo;k[4]=hi;};
  set('Flecha helada',2,3);set('Detonadora',2,4);
}
const FLOORS=[1,10,20,30];
const CLASSES=['guardia','tirador','sombra','mago'];
let seed=1;const rng=()=>((seed=(seed*16807)%2147483647)/2147483647);

function gearFor(p,floor){
  const s=create();s.floor=floor;s.players=[p];
  const grade=floor>=30?3:floor>=20?2:floor>=10?1:0;
  const eq={};
  for(const slot of ['weapon','helmet','armor','gloves','belt','boots','ring','amulet']){
    for(let i=0;i<400;i++){
      const it=rollItem(s,rng,{gear:true,ilvl:floor,minGrade:grade});
      if(it.slot===slot&&it.grade===grade){eq[slot]=adoptWeapon(p,it);break;}
    }
  }
  return eq;
}
function ownedSkills(classId,floor){
  const n=classes[classId].skills.length;
  const count=floor<10?3:floor<20?9:n;
  const rank=floor<10?1:floor<20?2:3;
  return Array.from({length:n},(_,i)=>i<count?rank:0);
}
const areaHits={circle:2.6,cross:2.6,cone:2.4,line:2.4,trident:2.4,wave:2.4,tee:2.4};
/** Daño esperado de un lanzamiento contra un objetivo (con críticos) y contra un grupo de 3. */
function castValue(hero,skill,target){
  const o=skillOptions(skill),kind=skill[5];
  // Invierno gélido / Tormenta: % de la vida máxima de cada enemigo (Invierno, dos veces).
  if(kind==='storm'){const v=target.max*(o.pct[0]+o.pct[1])/200*(o.repeat?2:1)*percentScale(hero,skill);return {one:v,pack:v*3};}
  const pv=damagePreview(hero,target,skill);
  let one=0;
  if(pv){
    const avg=r=>(r[0]+r[1])/2;
    one=avg(pv.normal)*(1-pv.chance)+avg(pv.critical)*pv.chance;
  }
  if(o.lowHpBonus)one*=1+o.lowHpBonus/200;
  let dot=0;
  if(o.poison)dot+=poisonValue(hero,o.poison)*2;
  if(kind==='curse'||kind==='corrode')dot+=poisonValue(hero,o.poison||o.value||1)*2;
  if(o.bleed)dot+=bleedValue(hero)*2;
  let pack=one+dot;
  const hits=o.area?areaHits[o.area]||2.4:1;
  if(o.area)pack=(one+dot)*hits;
  if(o.bounce)pack+=o.bounce.chain?one*(o.bounce.pct/100+(o.bounce.pct/100)**2):one*(o.bounce.pct/100)*2;
  if(o.shock){one*=1;pack+=one*o.shock/100;}
  if(kind==='detonate'){const [lo,hi]=o.detonate||[3,5];const blast=Math.max(1,(lo+hi)/2*(1+((hero.stats.fire||0))/100));pack+=blast*2;}
  if(kind==='contagion')pack+=dot*2;
  return {one:one+dot+(o.shock?one*o.shock/100:0),pack};
}
function bestTurn(hero,skills,target,mode){
  const ap=6+(hero.stats.action||0);
  let best=0,bestPath=[];
  const used={},path=[];
  function dfs(left,total,combo){
    if(total>best){best=total;bestPath=[...path];}
    for(const [k,skill0] of skills){
      hero.effects.combo=combo?{value:combo,turns:999}:undefined;
      const skill=skillFor(hero,k);
      const o=skillOptions(skill);
      const cost=skill[1];if(cost>left)continue;
      const limit=o.cooldown?1:(mode==='one'&&o.perTarget)?o.perTarget:(o.casts||3);
      if((used[k]||0)>=limit)continue;
      const v=castValue(hero,skill,target);
      let gain=mode==='pack'?v.pack:v.one;
      if(o.cooldown)gain/=o.cooldown+1;
      let next=combo;
      if(o.gainCombo)next=Math.min(5,combo+o.gainCombo);
      if(o.combo?.spend)next=0;
      if(!(gain>0)&&!o.gainCombo)continue;
      used[k]=(used[k]||0)+1;path.push(skill[0]);
      dfs(left-cost,total+gain,next);
      used[k]--;path.pop();
    }
  }
  dfs(ap,0,0);
  hero.effects.combo=undefined;
  if(process.argv.includes('--combos'))(globalThis.__combos||=new Map()).set(hero.classId+' '+hero.level+' '+mode,bestPath.join(' + '));
  return best;
}
const rows=[];
for(const floor of FLOORS){
  const foe=encounter(floor,1).find(u=>!u.boss)||encounter(floor,1)[0];
  foe.hp=Math.round(foe.hp*(1+HPK*(floor-1)));
  foe.damage=Math.round(foe.damage*(1+DMGK*(floor-1)));
  const foeHp=foe.hp;
  for(const classId of CLASSES){
    let one=0,pack=0,maxHp=0;const N=40;
    for(let t=0;t<N;t++){
      const p={id:'p0',classId,skillRanks:ownedSkills(classId,floor),boons:{},passives:[],equipment:{}};
      p.equipment=gearFor(p,floor);
      const {stats,max}=heroStats(p,floor);
      for(const key of ['physical','magic','fire','ice','lightning','chaos'])stats[key]+=(LEVEL-8)*(floor-1);
      const hero={id:'p0',classId,level:floor,stats,max,hp:max,skillRanks:p.skillRanks,effects:{},passives:[],enemy:false};
      const target={...foe,effects:{},hp:foe.hp,max:foe.hp};
      const skills=p.skillRanks.map((r,k)=>[k,r]).filter(([,r])=>r>0).map(([k])=>[k,classes[classId].skills[k]]);
      one+=bestTurn(hero,skills,target,'one');pack+=bestTurn(hero,skills,target,'pack');maxHp+=max;
    }
    one/=N;pack/=N;maxHp/=N;
    rows.push({floor,classId,one,pack,maxHp,foeHp,foeArmor:foe.stats.ward,foeDmg:foe.damage});
  }
}
const name={guardia:'Valkyria',tirador:'Arquero',sombra:'Ninja',mago:'Mago'};
console.log('Piso | Clase | Vida | Daño/turno 1 obj. | Turnos para matar 1 | Daño/turno grupo de 3 | Turnos para matar 3 | Golpes que aguanta | Enemigo (vida, armadura, daño)');
for(const r of rows)console.log([r.floor,name[r.classId],Math.round(r.maxHp),r.one.toFixed(1),(r.foeHp/r.one).toFixed(1),r.pack.toFixed(1),(3*r.foeHp/r.pack).toFixed(1),(r.maxHp/r.foeDmg).toFixed(1),`${r.foeHp} PV · ${r.foeArmor} arm. · ${r.foeDmg} daño`].join(' | '));

if(process.argv.includes('--combos'))for(const [k,v] of globalThis.__combos||[])console.log(k,':',v);
