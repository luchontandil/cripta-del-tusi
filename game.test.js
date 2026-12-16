import './test-env.js';   // primero: fija CRIPTA_TEST antes de cargar store.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {server} from './server.js';
import {logEntries,turnOrder,turnMp,comboOf,bleedValue,hiddenUnit,skillCost,sellValue,classWeapons,materials,gearBase,poisonValue,actBiomes,maxBonusText,runPoints,playerColors,cards,defaultLoadout,cleanLoadout,enemyScaling,rollItem,makeRoute,create,join,act,tick,encounter,paths,lineOfSight,hasRange,inRange,spellArea,classes,planEnemy,onBoard,slots,damagePreview,skillFor,trainingChoices,trainingOffer,glyphCells,glyphPower,distance,damageBonus,damagePercent,skillSchool,monsterTraits,monsterSkills,monsterVariants,monsterExtraSkills,forgeCost,forgeModes,socketsOf,runesOf,BASE_AP,BASE_MP,READY_TIME,shopRerollCost,setAway,castsLeft,scaledDamage,hit,_test,setCustomMaps,cleanMap,mapWarnings,testCustomMap,actStart,midBossFloor,labCombat,labEnemyOptions,teamTint,setBaseMapChance,baseMaps,mapWarnings as baseWarnings} from './engine.js';
// Los tests de salas generadas no quieren los mapas hechos a mano (maps.js); el suyo los vuelve a encender.
setBaseMapChance(0);

const rng=()=>.3;
function battle(...classes) {
  const s=create();
  classes.forEach((kind,i)=>join(s,'p'+i,'Jugador '+i,kind));
  act(s,'p0',{type:'start'},rng);
  enterCombat(s);
  // Enemigos «neutros» para las pruebas de daño exacto: sin resistencias ni variantes.
  for(const u of s.units.filter(u=>u.enemy&&!u.boss)){
    const fresh=monsterTraits[u.look]||{};
    if(u.variant){u.variant=null;u.drain=u.hamstring=false;u.lifesteal=0;}
    u.resist={};u.regen=0;
    u.stats.ward=(fresh.ward||0)+(u.elite?2:0);u.stats.movement=fresh.movement||0;
  }
  return s;
}
/** Vota en el mapa un nodo de combate normal para entrar a pelear. */
function enterCombat(s,r=rng){
  for(let i=0;i<16&&s.phase!=='combat';i++){
    if(s.phase==='map'){
      const option=Math.max(0,s.vote.options.findIndex(id=>s.route.rows.flat().find(n=>n.id===id).kind==='combat'));
      for(const p of s.players)if(s.phase==='map')act(s,p.id,{type:'vote',option},r);
    }else if(s.phase==='event'&&s.event.picks){
      for(const p of s.players)if(s.event?.picks?.[p.id]&&!s.event.picks[p.id].done)act(s,p.id,{type:'eventPick',choice:null},r);
    }else if(s.phase==='event'){
      // La última opción suele ser marcharse: no alarga el evento.
      for(const p of s.players)if(s.phase==='event'&&s.vote)act(s,p.id,{type:'vote',option:s.vote.options.length-1},r);
    }
  }
  if(s.phase==='combat'){s.water=[];s.traps=[];}
}
function timeout(s) {
  s.deadline=0;
  tick(s,rng);
}
test('valida turno, ruta, puntos, visibilidad y escalado',()=>{
  const s=battle('tirador','guardia');
  const [archer]=s.units;
  assert.throws(()=>act(s,'p1',{type:'end'}),/turno/);
  assert.throws(()=>act(s,'p0',{type:'move',pos:-1}),/alcance/);
  const to=archer.pos-3;
  assert.deepEqual(paths(s,archer,3).get(to),[to+2,to+1,to]);
  act(s,'p0',{type:'move',pos:to});
  assert.deepEqual(s.events.at(-1).path,[to+2,to+1,to]);
  assert.equal(s.mp,0);
  const enemy=s.units.find(u=>u.enemy);
  enemy.pos=to-3;
  s.walls=[to-1];
  assert.equal(lineOfSight(s,to,enemy.pos),false);
  assert.equal(hasRange(s,archer,enemy.pos,classes.tirador.skills[0]),true);
  assert.equal(inRange(s,archer,enemy.pos,classes.tirador.skills[0]),false);
  assert.throws(()=>act(s,'p0',{type:'skill',skill:0,pos:enemy.pos}),/visión/);
  assert.equal(s.ap,6);
  s.walls=[];
  act(s,'p0',{type:'skill',skill:0,pos:enemy.pos},rng);
  s.ap=1;
  assert.throws(()=>act(s,'p0',{type:'skill',skill:2,pos:enemy.pos}),/puntos/);
  assert.ok(encounter(3,4).length>encounter(3,1).length);
  assert.ok(encounter(5,1)[0].hp>encounter(1,1)[0].hp);
  // El primero del piso 1 es un necrófago (frágil: 80 % de vida).
  assert.ok(encounter(1,2)[0].hp>=12&&encounter(1,2)[0].damage>=4);
  assert.ok(encounter(1,1)[0].hp<encounter(1,2)[0].hp);
});
test('la vulnerabilidad se aplica a otro atacante y el clérigo cura a un aliado',()=>{
  const s=battle('tirador','mistico');
  const archer=s.units.find(u=>u.id==='p0');
  const cleric=s.units.find(u=>u.id==='p1');
  const enemy=s.units.find(u=>u.enemy);
  s.walls=[];
  archer.pos=30;
  cleric.pos=19;
  enemy.pos=34;
  enemy.hp=80;
  archer.hp=16;
  // Vulnerable (+3 a todos los atacantes), como deja el Sello de fragilidad.
  enemy.effects.expose={value:3,turns:2};
  // Turnos intercalados: se pasa directamente al turno del clérigo.
  s.turn=s.units.indexOf(cleric);s.ap=6;s.casts={};
  const hp=enemy.hp;
  act(s,'p1',{type:'skill',skill:0,pos:34},rng);
  assert.equal(hp-enemy.hp,9);
  act(s,'p1',{type:'skill',skill:1,pos:30},rng);
  assert.equal(archer.hp,23);
});
test('los jefes no usan glifos',()=>{
  const s=battle('tirador');
  s.route=makeRoute(rng,1);
  s.floor=7;
  s.phase='reward';
  s.picks=['p0'];
  act(s,'p0',{type:'next'},rng);
  enterCombat(s);
  const boss=s.units.find(u=>u.boss);
  assert.equal(boss.look,'mourner');
  for(let i=0;i<20&&s.units[s.turn].enemy;i++)timeout(s);
  assert.equal(s.glyphs.length,0);
});
test('genera botín con afijos y permite equipar y engarzar runas permanentes',()=>{
  const s=battle('tirador');
  const hero=s.units[s.turn];
  const enemy=s.units.find(u=>u.enemy);
  enemy.hp=1;
  enemy.pos=hero.pos-3;
  s.walls=[];
  let index=0;
  const random=()=>[.3,.3,.9,.1,.8,.2,.4,.7,.03,.6][index++%10];
  act(s,'p0',{type:'skill',skill:0,pos:enemy.pos},random);
  assert.equal(s.phase,'reward');
  const p=s.players[0];
  const available=[...s.offers.p0,...s.stock];
  const gear=available.find(u=>u.kind==='gear');
  assert.ok(Object.keys(gear.stats).length);
  if(s.offers.p0.includes(gear))act(s,'p0',{type:'reward',item:gear.id},rng);
  else {act(s,'p0',{type:'reward',item:null},rng);p.gold=200;act(s,'p0',{type:'buy',item:gear.id},rng);}
  assert.throws(()=>act(s,'p0',{type:'equip',item:gear.id,slot:gear.slot==='weapon'?'armor':'weapon'},rng),/ranura/);
  act(s,'p0',{type:'equip',item:gear.id,slot:gear.slot},rng);
  act(s,'p0',{type:'unequip',slot:gear.slot},rng);
  assert.ok(p.bag.includes(gear));
  act(s,'p0',{type:'equip',item:gear.id},rng);
  // Un hueco: se engarza una runa y ya no cabe otra (son permanentes).
  gear.sockets=1;gear.runes=[];
  const rune={kind:'rune',id:999,stats:{power:2},price:10};
  p.bag.push(rune);
  act(s,'p0',{type:'socket',item:rune.id,slot:gear.slot},rng);
  assert.deepEqual(p.equipment[gear.slot].runes,[rune]);
  // Las runas son permanentes: ni se extraen ni se reemplazan.
  assert.throws(()=>act(s,'p0',{type:'unsocket',slot:gear.slot},rng),/permanentes/);
  const other={kind:'rune',id:998,stats:{power:1},price:10};
  p.bag.push(other);
  assert.throws(()=>act(s,'p0',{type:'socket',item:other.id,slot:gear.slot},rng),/permanente/);
  assert.deepEqual(p.equipment[gear.slot].runes,[rune]);
  assert.throws(()=>act(s,'p0',{type:'sell',item:other.id},rng),/tienda/);
  assert.equal(s.stock.length,0);
  assert.throws(()=>act(s,'p0',{type:'next'},rng),/habilidades/);
  // Combate normal: 3 habilidades que ya tiene, para mejorar.
  const offer=trainingOffer(p);
  assert.equal(offer.length,3);
  assert.equal(offer.filter(o=>o.rank>0).length,3,'tras un combate normal, las tres son mejoras');
  const outside=trainingChoices(p).find(o=>!offer.some(c=>c.index===o.index));
  if(outside)assert.throws(()=>act(s,'p0',{type:'train',skill:outside.index},rng),/cartas/);
  act(s,'p0',{type:'train',skill:offer[0].index},rng);
  assert.throws(()=>act(s,'p0',{type:'train',skill:0},rng),/pendiente/);
  act(s,'p0',{type:'next'},rng);
  enterCombat(s);
  assert.equal(s.floor,2);
  assert.equal(p.level,2);
  const raised=s.units.find(u=>u.id==='p0');
  assert.ok(raised.max>=hero.max+4);
  assert.ok(raised.stats.physical>=1);
  assert.ok(skillFor(raised,offer[0].index));
});
test('la vista previa aplica el crítico ×1,5 y la armadura frena las habilidades físicas',()=>{
  const s=battle('tirador');
  const hero=s.units[0], foe=s.units[1];
  // +20 % de daño físico contra 4 de armadura: base × 1,2 − 2 (mínimo 1).
  hero.stats.physical=20;
  foe.stats.ward=4;foe.resist={};
  const plain=classes.tirador.skills.find(k=>k[0]==='Flecha Repelente');
  const [,,,lo,hi]=plain;
  const net=(b,crit=1)=>Math.max(1,Math.round(Math.floor(b*1.2)*crit)-2);
  assert.deepEqual(damagePreview(hero,foe,plain),{element:'physical',normal:[net(lo),net(hi)],critical:[net(lo,1.5),net(hi,1.5)],chance:.12});
  // Detonadora es física de fuego: media de físico y fuego (20 y 50 → +35 %), y la armadura la frena.
  hero.stats.fire=50;
  const embers=classes.tirador.skills.find(k=>k[0]==='Detonadora');
  const hot=b=>Math.max(1,Math.round(Math.floor(b*1.35))-2);
  assert.deepEqual(damagePreview(hero,foe,embers).normal,[hot(embers[3]),hot(embers[4])]);
});
test('la IA avanza hacia el rival aunque un aliado cierre el único paso',()=>{
  const s=battle('tirador');
  const hero=s.units[0], foe=s.units[1];
  hero.pos=7;
  foe.pos=1;
  s.height=1;
  s.walls=[];
  s.units.push({...foe,id:'ally',pos:5});
  s.mp=3;
  assert.deepEqual(planEnemy(s,foe,[hero]),[2,3,4]);
});
test('el generador solo ofrece PM en botas y PA en amuletos y armas elegibles',()=>{
  const seen=new Set();
  for(let seed=1;seed<=120;seed++){
    let value=seed*Math.imul(seed,2654435761);
    const rand=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};
    const s=battle('guardia');
    const hero=s.units[0], foe=s.units[1];
    foe.pos=hero.pos-1;
    foe.hp=1;
    s.floor=4;
    act(s,'p0',{type:'skill',skill:0,pos:foe.pos},rand);
    for(const item of [...s.offers.p0,...s.stock]){
      if(item.stats.movement){assert.equal(item.slot,'boots');seen.add('PM');}
      if(item.stats.action){
        assert.ok(item.slot==='amulet'||item.slot==='weapon');
        seen.add('PA');
      }
    }
  }
  assert.equal(seen.size,2);
});
test('la IA rodea un muro y publica el trayecto antes de atacar',()=>{
  const s=battle('tirador');
  const hero=s.units[0], foe=s.units[1];
  hero.pos=17;
  foe.pos=13;
  foe.look='slime';foe.stats.movement=0;
  s.walls=[2,3,4,14,15,16,26,27,28];
  act(s,'p0',{type:'end'},rng);
  const route=planEnemy(s,foe,[hero]);
  assert.deepEqual(route,[25,37,38,39],'con 4 PM rodea el muro y se acerca todo lo que puede');
  const hp=hero.hp;
  timeout(s);
  assert.equal(s.units[s.turn],foe);
  assert.equal(hero.hp,hp);
  assert.deepEqual(s.events.at(-1).path,route);
  timeout(s);
  assert.equal(s.units[s.turn],hero);
});
test('el Mago puede lanzar a una casilla vacía y dañar a dos enemigos en cruz',()=>{
  const s=battle('mago','guardia');
  const mage=s.units.find(u=>u.id==='p0');
  const ally=s.units.find(u=>u.id==='p1');
  const [first,second]=s.units.filter(u=>u.enemy);
  const k=classes.mago.skills.findIndex(x=>x[0]==='Bola de fuego');
  mage.skillRanks[k]=1;
  const skill=classes.mago.skills[k];
  s.walls=[];
  mage.pos=29;
  ally.pos=45;
  first.pos=34;
  second.pos=47;
  const center=33;
  assert.equal(inRange(s,mage,center,skill),true);
  assert.ok(spellArea(s,center,skill).includes(first.pos));
  assert.ok(spellArea(s,center,skill).includes(second.pos));
  act(s,'p0',{type:'skill',skill:k,pos:center},rng);
  assert.equal(s.ap,3);
  // Bola de fuego 4–5, y los dos están a una casilla del centro: 80 % del daño.
  assert.equal(first.max-first.hp,3);
  assert.equal(second.max-second.hp,3);
  assert.equal(ally.hp,ally.max);
  assert.deepEqual(s.events.find(event=>event.kind==='spell').area,spellArea(s,center,skill));
});
test('los pisos alternan diseños y todas las casillas libres están conectadas',()=>{
  const names=new Set();
  const shapes=new Set();
  for(let size=1;size<=4;size++){
    const s=battle(...Array(size).fill('tirador'));
    const dimensions=new Set();
    for(let floor=1;floor<=6;floor++){
      names.add(s.layoutName);
      shapes.add(s.shape);
      dimensions.add(s.width+'×'+s.height);
      assert.equal(s.floor===1,s.voids.length===0);
      const start=Array.from({length:s.width*s.height},(_,i)=>i).find(i=>onBoard(s,i)&&!s.walls.includes(i));
      assert.equal(paths({...s,units:[]},{pos:start},s.width*s.height).size,s.width*s.height-s.walls.length-s.voids.length-s.water.length-1);
      assert.equal(new Set(s.units.map(u=>u.pos)).size,s.units.length);
      assert.ok(s.units.every(u=>onBoard(s,u.pos)&&!s.walls.includes(u.pos)));
      const heroes=s.units.filter(u=>!u.enemy);
      const enemies=s.units.filter(u=>u.enemy);
      assert.ok(Math.min(...heroes.map(u=>u.pos%s.width))>Math.max(...enemies.map(u=>u.pos%s.width)));
      if(floor===6)break;
      const previous=s.layoutName;
      const previousSize=[s.width,s.height];
      s.phase='reward';
      s.picks=s.players.map(p=>p.id);
      const varied=()=>((size*17+floor*13)%97)/97;
      act(s,'p0',{type:'next'},varied);
      enterCombat(s,varied);
      assert.notEqual(s.layoutName,previous);
      assert.notDeepEqual([s.width,s.height],previousSize);
    }
    assert.ok(dimensions.size>=2);
  }
  assert.ok(names.size>=4);
  assert.ok(shapes.size>=4);
});
test('el botín se puede equipar al elegirlo y devuelve la pieza anterior a la mochila',()=>{
  const s=battle('guardia');
  const p=s.players[0];
  const old={id:500,slot:'gloves',kind:'gear',stats:{power:1}};
  const item={id:501,slot:'gloves',kind:'gear',stats:{power:2}};
  assert.equal(Object.keys(slots).length,8,'sin talismán');
  p.equipment.gloves=old;
  s.phase='reward';
  s.offers.p0=[item];
  act(s,'p0',{type:'reward',item:item.id,equip:true},rng);
  assert.equal(p.equipment.gloves,item);
  assert.deepEqual(p.bag,[old]);
  assert.deepEqual(s.picks,['p0']);
});
test('la victoria conserva el daño crítico del último golpe y amplía el tiempo para elegir botín',()=>{
  const s=battle('sombra');
  const hero=s.units.find(u=>!u.enemy);
  const enemy=s.units.find(u=>u.enemy);
  for(const other of s.units.filter(u=>u.enemy&&u!==enemy))other.hp=0;
  enemy.pos=hero.pos-1;
  enemy.hp=4;enemy.stats.ward=0;enemy.resist={};
  act(s,'p0',{type:'skill',skill:0,pos:enemy.pos},()=>.01);
  assert.equal(s.phase,'reward');
  assert.equal(s.events.at(-1).kind,'damage');
  assert.equal(s.events.at(-1).amount,4);
  assert.equal(s.events.at(-1).critical,true);
  assert.equal(s.deadline-s.turnStarted,62500);
});
test('dos clientes reciben la misma trayectoria completa y el cambio de turno', {timeout:10000}, async t=>{
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  assert.match(await (await fetch(base)).text(),/Cripta del tusi/);
  assert.equal((await fetch(base+'/art.js')).status,200);
  assert.equal((await fetch(base+'/music.js')).status,200);
  for(const file of ['isometric.js','models3d.js','three.module.js','three.core.js']){
    assert.match((await fetch(base+'/'+file)).headers.get('content-type'),/^text\/javascript/);
  }
  async function request(path,body,key){
    const response=await fetch(base+path,{
      method:body?'POST':'GET',
      headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},
      body:body?JSON.stringify(body):undefined
    });
    return {status:response.status,...await response.json()};
  }
  const host=await request('/api/rooms',{name:'Uno',classId:'tirador'});
  assert.equal(host.status,200);
  const path='/api/'+host.code;
  const peer=await request(path+'/join',{name:'Dos',classId:'mistico'});
  assert.equal(peer.status,200);
  assert.equal((await request(path)).status,401);
  assert.equal((await request(path+'/action',{type:'start'},peer.key)).status,400);
  const map=await request(path+'/action',{type:'start'},host.key);
  assert.equal(map.state.phase,'map');
  assert.equal(map.state.deadline,null);
  const option=map.state.vote.options.findIndex(id=>map.state.route.rows[0].find(n=>n.id===id).kind==='combat');
  assert.equal((await request(path+'/action',{type:'vote',option},host.key)).state.phase,'map');
  const started=await request(path+'/action',{type:'vote',option},peer.key);
  assert.equal(started.state.phase,'combat');
  const me=started.state.units.find(u=>u.id===host.id);
  // Un destino a 2 pasos que de verdad sea alcanzable (el mapa es aleatorio).
  const [goal,route]=[...paths(started.state,me,2)].find(([,r])=>r.length===2&&!started.state.traps?.some(t=>r.includes(t.pos)));
  const moved=await request(path+'/action',{type:'move',pos:goal},host.key);
  const next=await request(path,null,peer.key);
  const event=next.state.events.find(e=>e.kind==='move');
  assert.deepEqual(event.path,route);
  assert.deepEqual(event,moved.state.events.at(-1));
  assert.equal(next.state.mp,1);
  assert.ok(!JSON.stringify(next).includes(host.key));
  assert.equal((await request(path+'/action',{type:'end'},host.key)).status,200);
  const active=await request(path,null,peer.key);
  // Turnos intercalados: tras el anfitrión va quien le sigue en el orden (un enemigo, si lo hay).
  const order=active.state.units.map(u=>u.id),after=order[(order.indexOf(host.id)+1)%order.length];
  assert.equal(active.state.units[active.state.turn].id,after);
});

test('actos de 8, 10 y 12 pisos: jefes en 4/8, 5/10 y 6/12, sin élites al principio y todos los nodos alcanzables',()=>{
  const layout={1:[8,4],2:[10,5],3:[12,6]};
  for(let seed=1;seed<30;seed++){
    let x=seed;const random=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
    for(const actNumber of [1,2,3]){
      const route=makeRoute(random,actNumber);
      const [length,mid]=layout[actNumber];
      assert.equal(route.rows.length,length);
      assert.equal(route.rows[mid-1][0].kind,'boss');
      assert.equal(route.rows[length-1][0].kind,'boss');
      assert.equal(route.rows.flat().filter(n=>n.kind==='boss').length,2);
      assert.equal(route.rows[0][0].floor,actStart(actNumber)+1);
      assert.ok(route.rows[0].concat(route.rows[1]).every(n=>n.kind!=='elite'));
      for(let r=1;r<length;r++)for(const node of route.rows[r])assert.ok(route.rows[r-1].some(prev=>prev.next.includes(node.id)));
      for(let r=0;r<length-1;r++)for(const node of route.rows[r])assert.ok(node.next.length>0);
    }
  }
});
/** Pone un evento concreto en curso (paso inicial) desde el mapa. */
function forceEvent(s,id){
  s.route.rows[0]=[{id:'1-0',floor:1,kind:'event',x:.27,next:s.route.rows[1].map(n=>n.id)},{id:'1-1',floor:1,kind:'combat',x:.73,next:s.route.rows[1].map(n=>n.id)}];
  s.vote.options=['1-0','1-1'];
  for(const p of s.players)if(s.phase==='map')act(s,p.id,{type:'vote',option:0},rng);
  assert.equal(s.phase,'event');
  s.route.seen=[id];
  s.event={id,title:'',image:id,data:{}};
  _test.showEvent(s,'start');
}
function party(...ids){
  const s=create();
  ids.forEach((c,i)=>join(s,'p'+i,'J'+i,c));
  act(s,'p0',{type:'start'},rng);
  return s;
}
test('los eventos se votan y el empate lo decide el anfitrión',()=>{
  const s=party('guardia','mago');
  forceEvent(s,'robbers');
  assert.equal(s.floor,1);
  for(const p of s.players)p.gold=500;
  act(s,'p1',{type:'vote',option:2},rng);           // huir
  act(s,'p0',{type:'vote',option:1},rng);           // pagar: empate, gana el anfitrión
  const toll=2*Math.max(25,10+4);
  assert.ok(s.players.every(p=>p.gold===500-toll));
  assert.equal(s.phase,'map');
});
test('eventos: opciones de clase, pasos, emboscadas con premio y elecciones por jugador',()=>{
  // La puerta: solo aparecen las opciones de las clases del grupo.
  let s=party('guardia','mago');
  forceEvent(s,'door');
  const labels=s.event.options.map(o=>o.label);
  assert.ok(labels.some(l=>l.includes('Valkyria'))&&labels.some(l=>l.includes('Mago')));
  assert.ok(!labels.some(l=>l.includes('Ninja')||l.includes('Arquero')||l.includes('Paladín')));
  // Sarcófago: dos pasos; devolver el cetro quita el legendario.
  s=party('guardia');
  forceEvent(s,'sarcophagus');
  act(s,'p0',{type:'vote',option:0},rng);
  assert.equal(s.event.step,'trap');
  const scepter=s.players[0].bag.find(i=>i.grade===3);
  assert.ok(scepter);
  act(s,'p0',{type:'vote',option:2},rng);
  assert.ok(!s.players[0].bag.includes(scepter));
  assert.equal(s.phase,'map');
  // Saqueadores: luchar es una emboscada de élite en el mismo piso y da tusi extra al ganar.
  s=party('guardia');
  forceEvent(s,'robbers');
  act(s,'p0',{type:'vote',option:0},rng);
  assert.equal(s.phase,'combat');
  assert.equal(s.floor,1);
  assert.equal(s.node.kind,'elite');
  const gold=s.players[0].gold;
  for(const u of s.units.filter(u=>u.enemy))u.hp=0;
  _test.finish(s,rng);
  assert.equal(s.phase,'reward');
  assert.ok(s.players[0].gold>=gold+Math.round(25*1.5)+2*25);
  // Misa negra: cada uno elige qué pieza ofrenda; se pierde y da daño permanente según su rareza.
  s=party('guardia','mago');
  forceEvent(s,'blackmass');
  s.players[0].bag.push({id:901,slot:'ring',kind:'gear',stats:{},affixes:[],grade:2,ilvl:1,price:9});
  act(s,'p0',{type:'vote',option:0},rng);act(s,'p1',{type:'vote',option:0},rng);
  assert.equal(s.phase,'event');
  assert.ok(s.event.picks.p0&&!s.event.picks.p1,'quien no tiene equipo no elige');
  assert.throws(()=>act(s,'p0',{type:'vote',option:0},rng));
  act(s,'p0',{type:'eventPick',choice:s.event.picks.p0.choices.findIndex(i=>i.id===901)},rng);
  assert.equal(s.players[0].boons.power,3);
  assert.ok(!s.players[0].bag.some(i=>i.id===901));
  assert.equal(s.phase,'map');
  // Sepulturero: −6 de vida máxima y una habilidad nueva elegida (si nadie elige, la primera).
  s=party('guardia');
  forceEvent(s,'gravedigger');
  const known=s.players[0].skillRanks.filter(r=>r>0).length;
  act(s,'p0',{type:'vote',option:0},rng);
  assert.equal(s.event.picks.p0.kind,'skill');
  timeout(s);
  assert.equal(s.players[0].skillRanks.filter(r=>r>0).length,known+1);
  assert.equal(s.players[0].boons.vitality,-6);
  assert.equal(s.phase,'map');
});
test('cada acto saca sus propios eventos',async()=>{
  const {events}=await import('./engine.js');
  for(const act of [1,2,3])assert.ok(Object.values(events).filter(e=>e.act===act).length>=4,'acto '+act);
});
test('mapa, eventos, tienda y forja: sin reloj hasta que la mitad del grupo está lista',()=>{
  const s=create();
  join(s,'p0','Uno','guardia');join(s,'p1','Dos','mago');join(s,'p2','Tres','tirador');
  act(s,'p0',{type:'start'},rng);
  assert.equal(s.phase,'map');
  assert.equal(s.deadline,null);
  assert.equal(tick(s,rng),false);                 // sin reloj no pasa nada
  assert.equal(s.phase,'map');
  act(s,'p1',{type:'vote',option:0},rng);          // 1 de 3: aún no es mayoría
  assert.equal(s.deadline,null);
  act(s,'p2',{type:'vote',option:0},rng);          // 2 de 3: empieza la cuenta atrás
  assert.equal(s.deadline-s.turnStarted,READY_TIME);
  timeout(s);
  assert.notEqual(s.phase,'map');
  // Tienda: listos uno a uno; con todos, se sigue al instante.
  const t=create();
  join(t,'p0','Uno','guardia');join(t,'p1','Dos','mago');
  act(t,'p0',{type:'start'},rng);
  t.phase='shop';t.ready=[];t.deadline=null;
  act(t,'p0',{type:'ready'},rng);                  // 1 de 2 = la mitad: cuenta atrás
  assert.ok(t.deadline!=null);
  act(t,'p0',{type:'ready'},rng);                  // se arrepiente: se para
  assert.equal(t.deadline,null);
  act(t,'p0',{type:'ready'},rng);act(t,'p1',{type:'ready'},rng);
  assert.notEqual(t.phase,'shop');
});
test('el combate de élite trae un enemigo extra y mejor botín',()=>{
  const normal=encounter(2,2),elite=encounter(2,2,true);
  assert.equal(elite.length,normal.length+1);
  assert.equal(encounter(2,1,true).length,encounter(2,1).length);
  assert.ok(elite[0].hp>normal[0].hp);
});
test('el agua bloquea el paso pero no la visión y los pinchos dañan al pisarlos',()=>{
  const s=battle('tirador');
  const hero=s.units[s.turn];
  s.walls=[];
  s.water=[hero.pos-1];
  assert.equal(paths(s,hero,3).has(hero.pos-1),false);
  assert.equal(lineOfSight(s,hero.pos,hero.pos-2),true);
  s.water=[];
  s.traps=[{pos:hero.pos-1,kind:'spikes'}];
  const hp=hero.hp;
  act(s,'p0',{type:'move',pos:hero.pos-1},rng);
  assert.equal(hero.hp,hp-(3+s.floor));
});

test('la tienda es una sala del mapa: se compra y vende allí y se sigue cuando todos están listos',()=>{
  for(let seed=1;seed<20;seed++){
    let x=seed;const random=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
    const route=makeRoute(random);
    assert.ok(route.rows[2].some(n=>n.kind==='shop'));
    assert.ok(route.rows[6].some(n=>n.kind==='shop'));
  }
  const s=create();
  join(s,'p0','Uno','guardia');join(s,'p1','Dos','mago');
  act(s,'p0',{type:'start'},rng);
  s.route.rows[0]=[{id:'1-0',floor:1,kind:'shop',x:.27,next:s.route.rows[1].map(n=>n.id)},{id:'1-1',floor:1,kind:'combat',x:.73,next:s.route.rows[1].map(n=>n.id)}];
  s.vote.options=['1-0','1-1'];
  act(s,'p0',{type:'vote',option:0},rng);
  act(s,'p1',{type:'vote',option:0},rng);
  assert.equal(s.phase,'shop');
  assert.equal(s.stock.length,8);
  const p=s.players[0];
  p.gold=500;
  const item=s.stock[0];
  // Ranura ocupada: lo comprado va a la mochila (con la ranura vacía se equiparía solo).
  if(item.kind==='gear'){const key=item.slot==='ring'?'ring':item.slot;p.equipment[key]={...item,id:'old'};if(item.slot==='ring')p.equipment.ring2={...item,id:'old2'};}
  act(s,'p0',{type:'buy',item:item.id},rng);
  assert.ok(p.bag.includes(item));
  const before=p.gold;
  act(s,'p0',{type:'sell',item:item.id},rng);
  assert.equal(p.gold,before+Math.floor(item.price/2));
  act(s,'p0',{type:'ready'},rng);
  assert.equal(s.phase,'shop');
  act(s,'p1',{type:'ready'},rng);
  assert.equal(s.phase,'map');
  assert.equal(s.stock.length,0);
});
test('los jugadores pueden darse objetos y tusi fuera del combate',()=>{
  const s=create();
  join(s,'p0','Uno','guardia');join(s,'p1','Dos','mago');
  act(s,'p0',{type:'start'},rng);
  const [a,b]=s.players;
  a.gold=30;
  const gem={id:777,kind:'rune',name:'Runa',stats:{fire:2},price:10};
  a.bag.push(gem);
  act(s,'p0',{type:'give',to:'p1',gold:12},rng);
  assert.equal(a.gold,18);assert.equal(b.gold,12);
  act(s,'p0',{type:'give',to:'p1',item:777},rng);
  assert.ok(b.bag.includes(gem));assert.ok(!a.bag.includes(gem));
  assert.throws(()=>act(s,'p0',{type:'give',to:'p1',gold:100},rng),/suficiente/);
  assert.throws(()=>act(s,'p0',{type:'give',to:'p0',gold:1},rng),/otro jugador/);
  enterCombat(s);
  assert.throws(()=>act(s,s.units[s.turn].id,{type:'give',to:'p1',gold:1},rng),/fuera del combate/);
});

test('los objetos siguen las reglas de rareza, afijos/sufijos y tiers por nivel',()=>{
  const sample=(floor,n=600)=>{
    let x=floor*977;const random=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
    const s=create();s.floor=floor;
    return Array.from({length:n},()=>rollItem(s,random,{gear:true}));
  };
  const rules=[[1,0,1,0],[1,1,1,1],[3,3,1,2],[2,2,2,2]];
  const damage=new Set(['physical','magic','fire','ice','lightning','chaos']);
  for(const item of [...sample(3),...sample(12,900)]){
    const total=item.affixes.length;
    // Normal 1 modificador, poco común 2, raro 3, legendario 4 (menos si la pieza no admite tantos).
    assert.ok(total<=item.grade+1&&total>=Math.min(item.grade+1,2),item.slot+' '+item.grade+' '+total);
    assert.equal(new Set(item.affixes.map(a=>a.stat)).size,item.affixes.length);
    for(const mod of item.affixes){
      if(damage.has(mod.stat))assert.ok(['weapon','ring','amulet'].includes(item.slot),'daño en '+item.slot);
      if(mod.stat==='ward')assert.ok(['helmet','gloves','boots','armor'].includes(item.slot),'armadura en '+item.slot);
      if(mod.stat==='leech'){assert.equal(item.slot,'weapon');assert.ok(mod.value>=1&&mod.value<=5);}
    }
    if(item.slot==='weapon')assert.ok(!item.affixes.some(a=>a.stat==='ward'||a.stat==='vitality'),'arma con armadura o vida');
    assert.notEqual(item.slot,'charm');
    assert.ok(item.affixes.filter(a=>a.type==='prefix').length<=2&&item.affixes.filter(a=>a.type==='suffix').length<=2,'máximo 2 y 2');
  }
  const avgTier=items=>{const t=items.flatMap(i=>i.affixes.map(a=>a.tier));return t.reduce((a,b)=>a+b,0)/t.length;};
  const early=sample(1),late=sample(6);
  assert.ok(avgTier(late)>avgTier(early)+.8);
  assert.ok(early.every(i=>i.affixes.every(a=>a.tier<=2||a.ascended)));
  assert.ok(late.filter(i=>i.grade>=2).length>early.filter(i=>i.grade>=2).length);
});

test('armadura en puntos (pares), tope de resistencias y sin gemas al principio',()=>{
  const s=battle('mago');
  const hero=s.units.find(u=>!u.enemy),foe=s.units.find(u=>u.enemy);
  const fireball=classes.mago.skills.find(k=>k[0]==='Bola de fuego');
  foe.stats.ward=0;foe.resist={fire:0};
  const base=damagePreview(hero,foe,fireball).normal;
  foe.resist={fire:90};
  assert.deepEqual(damagePreview(hero,foe,fireball).normal,base.map(v=>Math.max(1,Math.round(v*.5))),'resistencia con tope del 50 %');
  foe.resist={fire:0};foe.stats.ward=10;
  assert.deepEqual(damagePreview(hero,foe,fireball).normal,base,'la armadura no frena el fuego');
  for(let i=0;i<300;i++){
    const item=rollItem(s,Math.random,{gear:true,ilvl:20});
    for(const m of item.affixes)if(m.stat==='ward')assert.equal(m.value%2,0,'armadura par');
  }
  s.floor=1;
  for(let i=0;i<200;i++)assert.notEqual(rollItem(s,Math.random).kind,'rune','sin gemas en el piso 1');
});
test('los enemigos se adaptan al poder real del grupo',()=>{
  const hero=(extra={})=>({classId:'guardia',level:3,skillRanks:[3,1,1,1],max:classes.guardia.hp+8+(extra.vitality||0),
    stats:{physical:1,fire:1,ice:1,magic:1,lightning:1,chaos:1,ward:0,critical:0,action:0,...extra}});
  const weak=enemyScaling(3,[hero()]);
  const strong=enemyScaling(3,[hero({physical:8,critical:25,ward:3,vitality:25})]);
  assert.ok(strong.hp>weak.hp);
  assert.ok(strong.damage>weak.damage);
  assert.ok(strong.hp<=2.2&&weak.hp>=.7);
  const s=battle('guardia');
  assert.ok(s.scaling&&s.scaling.hp>0);
});

test('cada jefe usa sus poderes sin romper el combate',()=>{
  for(const [boss,floor] of [['skeletonking',4],['umbralking',8],['oracle',20]]){
    const s=battle('guardia','mago');
    s.walls=[];s.water=[];s.traps=[];
    s.floor=floor;
    const foe=encounter(floor,2,{boss})[0];
    foe.max=foe.hp;
    const heroes=s.units.filter(u=>!u.enemy);
    for(const h of heroes){h.hp=h.max=999;}
    foe.pos=heroes[0].pos-4;
    s.units=[...heroes,foe];
    s.turn=s.units.indexOf(foe);
    s.deadline=0;s.enemyPlan=null;
    for(let i=0;i<12&&s.phase==='combat';i++){
      if(s.units[s.turn].enemy){timeout(s);if(s.units[s.turn]?.enemy)timeout(s);}
      else act(s,s.units[s.turn].id,{type:'end'},rng);
    }
    assert.equal(s.phase,'combat',boss);
    if(boss==='skeletonking')assert.ok(s.units.some(u=>u.minion),'el Rey Osario invoca');
  }
});
test('una partida completa recorre los 3 actos y termina en victoria',()=>{
  const s=create();
  join(s,'p0','Uno','guardia');join(s,'p1','Dos','mago');
  act(s,'p0',{type:'start'},rng);
  let guard=0,acts=new Set();
  while(s.phase!=='won'&&guard++<400){
    acts.add(s.route.act);
    if(s.phase==='map'||s.phase==='event'){for(const p of s.players)if(s.phase==='map'||s.phase==='event')act(s,p.id,{type:'vote',option:0},rng);}
    else if(s.phase==='shop'){for(const p of s.players)if(s.phase==='shop')act(s,p.id,{type:'ready'},rng);}
    else if(s.phase==='combat'){
      for(const u of s.units)if(u.enemy)u.hp=0;
      const hero=s.units.find(u=>!u.enemy&&u.hp>0);
      hero.hp=Math.max(hero.hp,1);
      s.turn=s.units.indexOf(hero);
      act(s,hero.id,{type:'end'},rng);
    }else if(s.phase==='reward'){
      for(const p of s.players){
        if(!s.picks.includes(p.id))act(s,p.id,{type:'reward',item:null},rng);
        if(s.training&&!p.trained)act(s,p.id,{type:'train',skill:trainingOffer(p)[0].index},rng);
      }
      act(s,'p0',{type:'next'},rng);
    }else assert.fail('fase inesperada '+s.phase);
  }
  assert.equal(s.phase,'won');
  assert.equal(s.floor,30);
  assert.deepEqual([...acts],[1,2,3]);
  assert.equal(s.bossKills,6);
});

test('colores fijos por puesto y mazo de cartas aplicado a la partida',()=>{
  const s=create();
  // Mazo del tirador: 2 de inicio + una comprada, y la pasiva Ojo de halcón (+1 alcance, −15 % de vida).
  const deck={actives:['tirador.flecha-helada','tirador.detonadora','tirador.flecha-repelente'],passive:'tirador.ojo-de-halcon'};
  join(s,'a','Uno','tirador',{loadouts:{tirador:cleanLoadout('tirador',deck,['tirador.flecha-repelente','tirador.ojo-de-halcon'])}});
  join(s,'b','Dos','tirador');
  assert.deepEqual(s.players.map(p=>p.color),['red','blue']);
  const [a0,b0]=s.players;
  assert.equal(a0.gold,0);
  const names=p=>classes.tirador.skills.filter((_,i)=>p.skillRanks[i]>0).map(sk=>sk[0]);
  assert.deepEqual(names(a0),['Flecha helada','Detonadora','Flecha Repelente']);
  assert.deepEqual(names(b0),['Flecha helada','Flecha Flamígera','Detonadora'],'sin cuenta: las de inicio');
  act(s,'a',{type:'start'},rng);
  enterCombat(s);
  const [a,b]=['a','b'].map(id=>s.units.find(u=>u.id===id));
  assert.equal(a.stats.reach-b.stats.reach,1);
  assert.equal(a.max,Math.round(b.max*.85));
  assert.equal(a.color,'red');
  // Un mazo con cartas que no se tienen se limpia: quedan las de inicio.
  assert.deepEqual(cleanLoadout('mago',{actives:['mago.tempano'],passives:['mago.furia-magica']},[]),{actives:['mago.tempano'],passives:[]});
  assert.deepEqual(cleanLoadout('mago',{actives:['mago.tempano'],passive:'mago.furia-magica'},['mago.furia-magica']).passives,['mago.furia-magica'],'formato antiguo');
  assert.deepEqual(cleanLoadout('mago',{actives:[]},[]),defaultLoadout('mago'));
  assert.equal(cleanLoadout('guardia',{actives:Object.values(cards).filter(c=>c.classId==='guardia'&&c.kind==='active').map(c=>c.id)},null).actives.length,3,'sin cuenta: solo las de inicio, hasta 3');
});
test('Esquirlas: crecen con lo lejos que se llega',()=>{
  assert.ok(runPoints({floor:3})<runPoints({floor:9,bossKills:2}));
  assert.ok(runPoints({floor:30,bossKills:6,won:true})>runPoints({floor:30,bossKills:5}));
  assert.equal(runPoints({floor:999,bossKills:99,won:true}),300+240+300+300);
});
test('pasiva Furia mágica: recibe más daño físico y hace más daño mágico',async()=>{
  const {scaledDamage}=await import('./engine.js');
  const mage={classId:'mago',stats:{},passives:['mago.furia-magica'],effects:{}};
  const plain={classId:'mago',stats:{},effects:{}};
  const missile=classes.mago.skills[0];
  assert.equal(scaledDamage(mage,missile,20),23);
  assert.equal(scaledDamage(plain,missile,20),20);
  const hit=(target)=>damagePreview({classId:'guardia',stats:{},effects:{}},target,classes.guardia.skills[0]).normal[0];
  assert.equal(hit({...mage,stats:{ward:0}}),Math.round(hit({...plain,stats:{ward:0}})*1.3));
});
test('cuentas: registro, cartas, mazos, amigos, invitaciones y Esquirlas al terminar la partida en sala', {timeout:10000}, async t=>{
  const {server:app}=await import('./server.js');
  if(!app.listening){app.listen(0,'127.0.0.1');await once(app,'listening');}
  t.after(()=>app.close());
  const base='http://127.0.0.1:'+app.address().port;
  const call=async(path,body,account,key)=>{
    const response=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(account?{'X-Account':account}:{}),...(key?{Authorization:'Bearer '+key}:{})},body:body?JSON.stringify(body):undefined});
    return {status:response.status,...await response.json()};
  };
  const ana=await call('/api/account/register',{nick:'Ana',password:'secreto1'});
  assert.equal(ana.status,200);
  assert.equal((await call('/api/account/register',{nick:'ana',password:'otraclave'})).status,400);
  assert.equal((await call('/api/account/login',{nick:'Ana',password:'mala'})).status,400);
  const bob=await call('/api/account/register',{nick:'Bob',password:'secreto2'});
  const login=await call('/api/account/login',{nick:'ANA',password:'secreto1'});
  assert.equal(login.user.nick,'Ana');
  const friends=await call('/api/account/friend',{nick:'bob'},ana.token);
  assert.deepEqual(friends.user.friends,['Bob']);
  assert.equal(friends.friends[0].online,true);
  assert.equal(ana.user.shards,0,'las cuentas nuevas empiezan sin Esquirlas');
  const solo=await call('/api/account/award',{floor:9,bossKills:2,won:false},ana.token);
  assert.equal(solo.points,90+80+100);
  assert.equal((await call('/api/account/award',{floor:9},ana.token)).status,400);
  // Comprar una carta y equiparla
  const bought=await call('/api/account/buy-card',{card:'guardia.punzon'},ana.token);
  assert.equal(bought.status,200);
  assert.equal(bought.user.shards,270-250);
  assert.ok(bought.user.cards.includes('guardia.punzon'));
  assert.equal((await call('/api/account/buy-card',{card:'guardia.liberacion'},ana.token)).status,400,'sin Esquirlas suficientes');
  assert.equal((await call('/api/account/buy-slot',{classId:'guardia'},ana.token)).status,400,'el hueco extra cuesta 1000');
  assert.equal((await call('/api/account/loadout',{classId:'guardia',loadout:{actives:[]}},ana.token)).status,400,'al menos una activa');
  const saved=await call('/api/account/loadout',{classId:'guardia',loadout:{actives:['guardia.estocada','guardia.punzon','guardia.liberacion']}},ana.token);
  assert.deepEqual(saved.user.loadouts.guardia.actives,['guardia.estocada','guardia.punzon'],'Liberación no se tiene: se descarta');
  const room=await call('/api/rooms',{classId:'guardia'},ana.token);
  assert.equal(room.state.players[0].name,'Ana');
  const ranks=room.state.players[0].skillRanks;
  assert.deepEqual(classes.guardia.skills.filter((_,i)=>ranks[i]>0).map(sk=>sk[0]),['Estocada','Punzón']);
  assert.equal((await call('/api/account/invite',{nick:'Bob',code:room.code},ana.token)).status,200);
  const bobMe=await call('/api/account/me',null,bob.token);
  assert.equal(bobMe.user.invites[0].code,room.code);
  // Bob compra un talento y lo equipa: debe llegar a su héroe dentro del combate.
  await call('/api/account/award',{floor:30,bossKills:6,won:true},bob.token);
  await call('/api/account/buy-card',{card:'talento.escalofrio'},bob.token);
  await call('/api/account/loadout',{classId:'mago',loadout:{...defaultLoadout('mago'),passives:['talento.escalofrio']}},bob.token);
  const joined=await call('/api/'+room.code+'/join',{classId:'mago'},bob.token);
  assert.deepEqual(joined.state.players.map(p=>p.color),['red','blue']);
  const before=(await call('/api/account/me',null,bob.token)).user.shards;
  const {rooms}=await import('./server.js');
  await call('/api/'+room.code+'/action',{type:'start'},null,room.key);
  const live=rooms.get(room.code);
  _test.openFloor(live.state,rng);
  assert.deepEqual(live.state.units.find(u=>u.classId==='mago').passives,['talento.escalofrio'],'el talento llega al combate en sala');
  live.state.floor=5;live.state.bossKills=1;live.state.phase='lost';
  await call('/api/'+room.code,null,null,room.key);
  await call('/api/'+room.code,null,null,joined.key);
  const after=(await call('/api/account/me',null,bob.token)).user.shards;
  assert.equal(after-before,50+40);
  assert.ok(before>=0);
});

test('habilidades estilo Dofus: Ninja con shuriken, cono, línea, empuje con choque, atracción, intercambio y bonus de rango máximo',()=>{
  assert.equal(classes.sombra.name,'Ninja');
  assert.equal(classes.sombra.skills[0][0],'Viscerar');
  for(const [id,cls] of Object.entries(classes)){
    // El Mago y la Valkyria tienen kits nuevos (sin bonus fijo de rango máximo).
    if(id==='mago'||id==='guardia'||id==='tirador'||id==='sombra')continue;
    assert.ok(cls.skills.length>=8,cls.name);
    const elementsUsed=new Set(cls.skills.map(sk=>sk[8]?.element).filter(Boolean));
    assert.ok(elementsUsed.size>=2,cls.name);
    for(const sk of cls.skills)assert.ok(maxBonusText(sk),sk[0]);
  }
  const s=battle('sombra','mago');
  s.walls=[];s.water=[];s.traps=[];
  const m=s.units.find(u=>u.id==='p1');
  const w=s.width;
  // Escarcha del Mago: rectángulo de 3 de ancho por 4 de largo delante de él.
  m.pos=4*w+8;
  const fk=classes.mago.skills.findIndex(k=>k[0]==='Escarcha');
  const wave=spellArea(s,4*w+7,skillFor({...m,skillRanks:classes.mago.skills.map(()=>1)},fk),m);
  assert.deepEqual(new Set(wave),new Set([4*w+7,3*w+7,5*w+7,4*w+6,3*w+6,5*w+6,4*w+5,3*w+5,5*w+5,4*w+4,3*w+4,5*w+4]));
  assert.equal(skillFor({classId:'mistico',skillRanks:[1,1,1,1,1,1,1,3]},7)[1],2);
});

test('Valkyria: Estocada empuja la línea, Liberación aparta alrededor, choques, Punzón roba vida, recargas, Furia y escudo',()=>{
  assert.equal(classes.guardia.name,'Valkyria');
  const names=classes.guardia.skills.map(k=>k[0]);
  assert.deepEqual(names.slice(0,3),['Estocada','Lanza del lago','En guardia!'],'las tres de inicio');
  const idx=name=>names.indexOf(name);
  const setup=()=>{
    const s=battle('guardia');
    s.walls=[];s.water=[];s.traps=[];
    const v=s.units.find(u=>!u.enemy);
    v.skillRanks=names.map(()=>1);
    const foes=s.units.filter(u=>u.enemy);
    for(const f of foes){f.pos=-99;f.hp=f.max=300;f.stats.ward=0;f.resist={};}
    s.turn=s.units.indexOf(v);s.ap=20;s.mp=3;s.casts={};
    v.pos=3*s.width+8;
    return {s,v,foes,w:s.width};
  };
  // Estocada: línea de 3 desde la casilla elegida; empuja 2 alejando; los de atrás primero.
  {const {s,v,foes}=setup();
    foes[0].pos=v.pos-1;foes[1]&&(foes[1].pos=v.pos-3);
    act(s,v.id,{type:'skill',skill:idx('Estocada'),pos:v.pos-1},rng);
    assert.equal(foes[0].pos,v.pos-3,'el primero retrocede 2');
    if(foes[1])assert.equal(foes[1].pos,v.pos-5);
    assert.ok(foes[0].hp<300);}
  // Choque: empujado contra un muro → 2 × casillas que faltan + nivel/2, sin elemento.
  {const {s,v,foes}=setup();
    foes[0].pos=v.pos-1;s.walls=[v.pos-2];v.level=6;
    const events=s.events.length;
    act(s,v.id,{type:'skill',skill:idx('Estocada'),pos:v.pos-1},()=>.5);
    assert.equal(foes[0].pos,v.pos-1,'no se mueve');
    const crash=s.events.slice(events).find(e=>e.kind==='damage'&&e.element==='neutral');
    assert.equal(crash.amount,2*2+3);}
  // Liberación: círculo de 2 a tu alrededor; aparta a todos.
  {const {s,v,foes,w}=setup();
    foes[0].pos=v.pos+w;
    act(s,v.id,{type:'skill',skill:idx('Liberación'),pos:v.pos},rng);
    assert.equal(foes[0].pos,v.pos+3*w);}
  // Punzón: se cura el 25 % del daño hecho.
  {const {s,v,foes}=setup();
    foes[0].pos=v.pos-2;v.hp=10;
    act(s,v.id,{type:'skill',skill:idx('Punzón'),pos:foes[0].pos},()=>.5);
    const dealt=300-foes[0].hp;
    assert.equal(v.hp,10+Math.round(dealt*.25));}
  // Pies ligeros: +2 PM al momento y 2 turnos de recarga (usada en el turno 1, lista en el 4).
  {const {s,v}=setup();
    const k=idx('Pies ligeros'),skill=skillFor(v,k);
    act(s,v.id,{type:'skill',skill:k,pos:v.pos},rng);
    assert.equal(s.mp,5);
    const endTurn=()=>{act(s,v.id,{type:'end'},rng);s.turn=s.units.indexOf(v);s.casts={};s.ap=20;s.phase='combat';};
    assert.equal(castsLeft(s,v,skill),0);
    endTurn();assert.equal(castsLeft(s,v,skill),0,'turno 2: en recarga');
    endTurn();assert.equal(castsLeft(s,v,skill),0,'turno 3: en recarga');
    endTurn();assert.ok(castsLeft(s,v,skill)>0,'turno 4: lista');}
  // Furia: +20 % de daño final × (1 + % de fuego).
  {const {s,v}=setup();
    v.stats.fire=20;
    const est=skillFor(v,idx('Estocada'));
    const before=scaledDamage(v,est,100);
    act(s,v.id,{type:'skill',skill:idx('Furia'),pos:v.pos},rng);
    assert.equal(v.effects.fury.turns,2);
    assert.equal(scaledDamage(v,est,100),Math.floor(before*1.24)||scaledDamage(v,est,100));
    assert.ok(Math.abs(scaledDamage(v,est,100)/before-1.24)<.02);}
  // En guardia!: escudo del 10 % de la vida + nivel hasta su próximo turno; al terminar el turno, zona (radio 2) que
  // daña y empuja 2 a cada enemigo que entre (una vez por enemigo).
  {const {s,v,foes,w}=setup();
    v.level=5;
    act(s,v.id,{type:'skill',skill:idx('En guardia!'),pos:v.pos},rng);
    const shield=Math.round(v.max*.1)+5;
    assert.equal(v.effects.barrier.value,shield);
    assert.equal(s.guardZones.length,1,'pasa el turno y la zona aparece');
    assert.notEqual(s.units[s.turn],v,'ya no es su turno');
    const hp=v.hp;
    hit(s,foes[0],v,4,'damage',false,'neutral');
    assert.equal(v.hp,hp,'el escudo absorbe primero');
    const foe=foes[0];foe.pos=v.pos-4;
    const before=foe.hp;
    // El enemigo camina hacia ella: al entrar (distancia 2) recibe daño y sale despedido 2.
    _test.move(s,foe,[v.pos-3,v.pos-2,v.pos-1],false);
    assert.ok(foe.hp<before,'recibe daño');
    assert.equal(foe.pos,v.pos-4,'empujado 2 desde donde entró');
    // Una sola vez por enemigo.
    const hp2=foe.hp;
    _test.move(s,foe,[v.pos-3,v.pos-2,v.pos-1],false);
    assert.equal(foe.hp,hp2);assert.equal(foe.pos,v.pos-1);
    // En su próximo turno desaparecen escudo y zona.
    s.turn=s.units.indexOf(v);_test.beginTurn(s);
    assert.ok(!v.effects.barrier&&!s.guardZones.length);}
  // Nivel 3: escudo del 20 % y empuje de 3.
  {const {s,v}=setup();
    v.level=5;v.skillRanks[idx('En guardia!')]=3;
    act(s,v.id,{type:'skill',skill:idx('En guardia!'),pos:v.pos},rng);
    assert.equal(v.effects.barrier.value,Math.round(v.max*.2)+5);
    assert.equal(s.guardZones[0].push,3);}
  // Lanza del lago: tridente y atrae 1 hacia ti.
  {const {s,v,foes,w}=setup();
    const lance=skillFor(v,idx('Lanza del lago'));
    const area=new Set(spellArea(s,v.pos-2,lance,v));
    assert.deepEqual(area,new Set([v.pos-2,v.pos-3-w,v.pos-3,v.pos-3+w,v.pos-4-2*w,v.pos-4,v.pos-4+2*w]));
    foes[0].pos=v.pos-3;
    act(s,v.id,{type:'skill',skill:idx('Lanza del lago'),pos:v.pos-2},rng);
    assert.equal(foes[0].pos,v.pos-2);}
});

test('cada acto tiene su ambientación, su fauna y salas generadas al azar',()=>{
  // docs/actos.md: Cementerio, Cripta y Santuario arcano.
  assert.deepEqual(actBiomes,['graveyard','crypt','arcane']);
  const looks=act=>new Set(Array.from({length:8},(_,i)=>encounter(actStart(act)+1+i,4,{elite:i%3===0})).flat().map(u=>u.look));
  const [graveyard,crypt,arcane]=[looks(1),looks(2),looks(3)];
  for(const look of ['zombie','ghoul','skeleton','wraith','gul','crow'])assert.ok(graveyard.has(look),look);
  assert.ok(crypt.has('skeleton')&&crypt.has('slime'));
  for(const look of ['arcwraith','voidshade','voideye','voidmage','crystalgolem'])assert.ok(arcane.has(look),look);
  // Nada de la Jungla ni del Infierno (eliminados).
  for(const set of [graveyard,crypt,arcane])for(const gone of ['slug','plant','lavaslime','vampire','imp','succubus'])assert.ok(!set.has(gone),gone);
  // Una partida real: cada sala nueva sale distinta (obstáculos, contorno, estilo y nombre).
  let r=7;
  const seq=()=>{r=(r*16807)%2147483647;return r/2147483647;};
  const s=create();join(s,'p0','A','guardia');act(s,'p0',{type:'start'},seq);
  const seen=new Set(),styles=new Set(),names=new Set();
  let rooms=0;
  while(s.floor<23){
    for(let k=0;k<8&&s.phase!=='combat';k++){
      if(s.phase==='map'){const o=Math.max(0,s.vote.options.findIndex(id=>s.route.rows.flat().find(n=>n.id===id).kind==='combat'));act(s,'p0',{type:'vote',option:o},seq);}
      else if(s.phase==='event'&&s.event.picks)act(s,'p0',{type:'eventPick',choice:null},seq);
      else if(s.phase==='event')act(s,'p0',{type:'vote',option:s.vote.options.length-1},seq);
      else if(s.phase==='shop'||s.phase==='forge')act(s,'p0',{type:'ready'},seq);
    }
    assert.equal(s.phase,'combat');
    assert.equal(s.biome,actBiomes[s.act-1]);
    seen.add(s.walls.join(',')+'|'+s.voids.join(','));styles.add(s.layoutStyle);names.add(s.layoutName);
    rooms++;
    s.phase='reward';s.picks=['p0'];act(s,'p0',{type:'next'},seq);
  }
  assert.ok(rooms>=15);
  assert.ok(seen.size>=rooms-1,'salas casi siempre distintas: '+seen.size+' de '+rooms);
  assert.ok(styles.size>=5&&names.size>=rooms-3,styles.size+' estilos, '+names.size+' nombres');
});

test('el árbol de pisos tiene ramas: cada elección cierra caminos',()=>{
  let closed=0,edges=0,nodes=0;
  for(let seed=1;seed<=40;seed++){
    let r=seed;const seq=()=>{r=(r*16807)%2147483647;return r/2147483647;};
    for(let act=1;act<=3;act++){
      const route=makeRoute(seq,act);
      route.rows.forEach((row,i)=>{
        const next=route.rows[i+1];
        if(!next)return;
        for(const node of row){
          assert.ok(node.next.length>=1,'cada sala lleva a algún sitio');
          edges+=node.next.length;nodes++;
          if(row.length>1&&next.length>1&&node.next.length<next.length)closed++;
        }
        for(const other of next)assert.ok(row.some(n=>n.next.includes(other.id)),'todas las salas son alcanzables');
      });
    }
  }
  assert.ok(edges/nodes<2,'pocas conexiones por sala: '+(edges/nodes).toFixed(2));
  assert.ok(closed>nodes*.4,'la mayoría de elecciones cierran salas');
});

test('las invocaciones mueren cuando cae su invocador',()=>{
  const s=battle('guardia');
  const boss=s.units.find(u=>u.enemy);
  boss.look='skeletonking';boss.boss=true;
  boss.pos=s.units[0].pos-1;
  const before=s.units.length;
  for(let i=0;i<3;i++){const p=s.units.find(u=>u.enemy);p.cycle=0;}
  s.units.push({...structuredClone(boss),id:'minion1',minion:boss.id,boss:false,look:'skeleton',hp:10,max:10,pos:boss.pos-1});
  const hero=s.units.find(u=>!u.enemy);
  s.turn=s.units.indexOf(hero);s.ap=6;boss.hp=1;boss.stats.ward=0;
  act(s,hero.id,{type:'skill',skill:0,pos:boss.pos},()=>.5);
  assert.equal(boss.hp,0);
  assert.equal(s.units.find(u=>u.id==='minion1').hp,0);
  assert.ok(s.units.length>=before);
});

test('las trampas no se amontonan ni se ponen en pasillos',()=>{
  let r=11;const seq=()=>{r=(r*16807)%2147483647;return r/2147483647;};
  const s=create();join(s,'p0','A','guardia');act(s,'p0',{type:'start'},seq);
  let rooms=0;
  while(s.floor<23){
    for(let k=0;k<8&&s.phase!=='combat';k++){
      if(s.phase==='map'){const o=Math.max(0,s.vote.options.findIndex(id=>s.route.rows.flat().find(n=>n.id===id).kind==='combat'));act(s,'p0',{type:'vote',option:o},seq);}
      else if(s.phase==='event'&&s.event.picks)act(s,'p0',{type:'eventPick',choice:null},seq);
      else if(s.phase==='event')act(s,'p0',{type:'vote',option:s.vote.options.length-1},seq);
      else if(s.phase==='shop')act(s,'p0',{type:'ready'},seq);
    }
    const free=pos=>onBoard(s,pos)&&!s.walls.includes(pos)&&!s.water.includes(pos);
    for(const t of s.traps){
      const near=[t.pos-1,t.pos+1,t.pos-s.width,t.pos+s.width].filter(p=>free(p)&&Math.abs(p%s.width-t.pos%s.width)+Math.abs(Math.floor(p/s.width)-Math.floor(t.pos/s.width))===1);
      assert.ok(near.length>=3,'trampa en pasillo');
      for(const o of s.traps)if(o!==t)assert.ok(Math.abs(o.pos%s.width-t.pos%s.width)+Math.abs(Math.floor(o.pos/s.width)-Math.floor(t.pos/s.width))>2,'trampas pegadas');
    }
    assert.ok(s.traps.length<=5);
    rooms++;
    s.phase='reward';s.picks=['p0'];act(s,'p0',{type:'next'},seq);
  }
  assert.ok(rooms>10);
});

test('los glifos de jefe se pueden lanzar pegados a un muro y escalan con el piso',()=>{
  const s=battle('guardia');
  s.walls=[];s.water=[];
  const corner=s.width+1;
  s.walls=[corner-1,corner-s.width];
  const cells=glyphCells(s,corner);
  assert.equal(cells[0],corner);
  assert.ok(cells.every(pos=>!s.walls.includes(pos)));
  assert.ok(glyphPower('damage',20).damage>glyphPower('damage',1).damage);
});
test('cada monstruo tiene una habilidad propia: el esqueleto empuja con el escudo y la calavera maldice',()=>{
  const s=battle('guardia');
  s.walls=[];s.water=[];s.traps=[];
  const hero=s.units.find(u=>!u.enemy);
  for(const u of s.units.filter(u=>u.enemy))u.hp=0;
  const imp=s.units.find(u=>u.enemy);
  Object.assign(imp,{hp:30,max:30,look:'skeleton',name:'Esqueleto',range:1,cd:1,damage:4,effects:{},stats:{ward:0,movement:0}});
  hero.pos=3*s.width+5;imp.pos=3*s.width+6;
  s.turn=s.units.indexOf(imp);s.enemyPlan=null;s.mp=3;s.ap=4;
  const before=hero.hp;
  timeout(s);while(s.units[s.turn]===imp)timeout(s);
  assert.ok(hero.hp<before);
  assert.equal(imp.cd,3);
  Object.assign(imp,{look:'skull',name:'Calavera',range:6,cd:0});
  hero.effects={};
  s.turn=s.units.indexOf(imp);s.enemyPlan=null;
  timeout(s);while(s.units[s.turn]===imp)timeout(s);
  assert.ok(hero.effects.weak);
});
test('daño: las bi-escalables usan la media de escuela y elemento (Punzón, solo físico); la armadura solo frena lo físico',()=>{
  const stats={physical:3,magic:5,fire:7,ice:11,lightning:13,chaos:17};
  const archer={classId:'tirador',stats},mage={classId:'mago',stats};
  const skill=(cls,name)=>classes[cls].skills.find(sk=>sk[0]===name);
  assert.equal(damagePercent(archer,skill('tirador','Detonadora')),(3+7)/2,'física de fuego: media de físico y fuego');
  assert.equal(damagePercent({classId:'guardia',stats},skill('guardia','Punzón')),3,'Punzón: solo físico, entero');
  assert.equal(damagePercent(mage,skill('mago','Bola de fuego')),(5+7)/2);
  assert.equal(damagePercent(mage,skill('mago','Escarcha')),(5+11)/2);
  assert.equal(damagePercent(mage,skill('mago','Misil mágico')),(5+3)/2,'el Misil escala con la media de mágico y físico');
  assert.equal(skillSchool(archer,skill('tirador','Detonadora')),'physical');
  // La armadura (en puntos: −1 por cada 2) solo frena lo físico.
  const target={stats:{ward:4},effects:{}};
  const phys=damagePreview(archer,target,skill('tirador','Detonadora')).normal[0];
  const magic=damagePreview(mage,target,skill('mago','Bola de fuego')).normal[0];
  assert.equal(phys,Math.max(1,Math.floor(skill('tirador','Detonadora')[3]*1.05)-2));
  assert.equal(magic,Math.floor(skill('mago','Bola de fuego')[3]*1.06));
});

test('resistencias, debilidades, drenaje de PA/PM y variantes',()=>{
  const s=battle('mago');
  const hero=s.units.find(u=>!u.enemy);
  const foe=s.units.find(u=>u.enemy);
  foe.stats.ward=0;
  const fireball=classes.mago.skills.find(sk=>sk[0]==='Bola de fuego');
  const base=damagePreview(hero,foe,fireball).normal;
  foe.resist={fire:50};
  assert.deepEqual(damagePreview(hero,foe,fireball).normal,base.map(v=>Math.round(v*.5)));
  foe.resist={fire:-50};
  assert.deepEqual(damagePreview(hero,foe,fireball).normal,base.map(v=>Math.round(v*1.5)));
  // Cada especie normal tiene al menos una resistencia o debilidad.
  for(const [species,t] of Object.entries(monsterTraits))assert.ok(Object.keys(t.resist||{}).length,species);
  assert.ok(Object.keys(monsterVariants).length>=8);
  // Un monstruo «maldito» drena PA y un murciélago quita PM.
  for(const [look,key] of [['skeleton','weak'],['bat','slow']]){
    const t=battle('guardia');
    const h=t.units.find(u=>!u.enemy);
    for(const u of t.units.filter(u=>u.enemy))u.hp=0;
    const m=t.units.find(u=>u.enemy);
    Object.assign(m,{hp:30,max:30,look,range:1,cd:5,damage:2,effects:{},resist:{},stats:{ward:0,movement:0},drain:look==='skeleton'});
    t.walls=[];t.water=[];t.traps=[];
    m.pos=h.pos-1;h.effects={};
    t.turn=t.units.indexOf(m);t.enemyPlan=null;t.mp=0;t.ap=4;
    timeout(t);while(t.units[t.turn]===m)timeout(t);
    assert.ok(h.effects[key],look+' → '+key);
  }
});
test('hay más tipos de sala y cada acto tiene los suyos',()=>{
  const seen=new Set(),byBiome={crypt:new Set()};
  let seed=12345;const rng=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let actNo=1;actNo<=3;actNo++)for(let i=0;i<25;i++){
    const s=battle('guardia');
    s.route=makeRoute(rng,actNo);
    s.floor=actStart(actNo)+1+(i%3);
    s.phase='reward';s.picks=['p0'];
    act(s,'p0',{type:'next'},rng);
    for(let k=0;k<6&&s.phase!=='combat';k++){
      if(s.phase==='map')act(s,'p0',{type:'vote',option:0},rng);
      else if(s.phase==='event')act(s,'p0',{type:'vote',option:0},rng);
      else timeout(s);
    }
    if(s.phase!=='combat')continue;
    seen.add(s.layoutStyle);byBiome[s.biome]?.add(s.layoutStyle);
  }
  assert.ok(seen.size>=10,'estilos: '+[...seen].join(','));
  assert.ok(byBiome.crypt.size,JSON.stringify(Object.fromEntries(Object.entries(byBiome).map(([k,v])=>[k,[...v]]))));
});


test('forja: re-tirar todo, solo afijos o solo sufijos y mejorar rareza, cobrando tusi',()=>{
  let seed=99;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const s=battle('guardia');
  const p=s.players[0];
  s.phase='forge';s.ready=[];
  let item;
  do{item=rollItem(s,random,{gear:true,ilvl:10});}while(item.grade!==1||item.slot!=='weapon');
  p.bag.push(item);
  p.gold=1000;
  // Re-tirar solo sufijos: los afijos (prefijos) no cambian.
  const prefixes=JSON.stringify(item.affixes.filter(m=>m.type==='prefix'));
  let gold=p.gold;
  act(s,'p0',{type:'forge',item:item.id,mode:'suffix'},random);
  assert.equal(JSON.stringify(item.affixes.filter(m=>m.type==='prefix')),prefixes);
  assert.equal(p.gold,gold-forgeCost({...item,grade:1},'suffix'));
  // Mejorar rareza: poco común (1+1) → raro (2+1 o 1+2) → legendario (2+2).
  act(s,'p0',{type:'forge',item:item.id,mode:'upgrade'},random);
  assert.equal(item.grade,2);assert.equal(item.affixes.length,3);
  act(s,'p0',{type:'forge',item:item.id,mode:'upgrade'},random);
  assert.equal(item.grade,3);assert.equal(item.affixes.length,4);
  assert.equal(item.affixes.filter(m=>m.type==='prefix').length,2);
  assert.throws(()=>act(s,'p0',{type:'forge',item:item.id,mode:'upgrade'},random),/legendario/);
  // Re-tirar todo mantiene rareza y número de modificadores; sin tusi no se puede.
  act(s,'p0',{type:'forge',item:item.id,mode:'reroll'},random);
  assert.equal(item.grade,3);assert.equal(item.affixes.length,4);
  assert.equal(new Set(item.affixes.map(m=>m.stat)).size,4,'sin stats repetidos');
  p.gold=0;
  assert.throws(()=>act(s,'p0',{type:'forge',item:item.id,mode:'reroll'},random),/tusi/);
  // Precios: mejorar es lo más caro, re-tirar parte un poco más caro que todo.
  assert.ok(forgeCost(item,'upgrade')>forgeCost(item,'prefix')&&forgeCost(item,'prefix')>forgeCost(item,'reroll'));
});
test('la forja aparece en el mapa de cada acto',()=>{
  for(let actNo=1;actNo<=3;actNo++){
    const route=makeRoute(rng,actNo);
    assert.ok(route.rows[midBossFloor(actNo)].some(n=>n.kind==='forge'),'justo después del jefe intermedio del acto '+actNo);
  }
});
test('no hay forja en el piso 2 del primer acto (aún no hay equipo)',()=>{
  let seed=7;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let i=0;i<200;i++)assert.ok(!makeRoute(random,1).rows[1].some(n=>n.kind==='forge'));
});

test('huecos de runa: 0, 1 o 2 (2 es raro), dos runas caben en dos huecos y la forja abre hasta 2',()=>{
  let seed=321;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const s=battle('guardia');
  const counts=[0,0,0];
  for(let i=0;i<3000;i++){const it=rollItem(s,random,{gear:true,ilvl:6});counts[it.sockets]++;}
  assert.ok(counts[0]>0&&counts[1]>0&&counts[2]>0);
  assert.ok(counts[2]<counts[1]&&counts[2]<counts[0],'2 huecos es lo más raro: '+counts);
  const p=s.players[0];
  const gear=rollItem(s,random,{gear:true,ilvl:5});
  gear.sockets=0;gear.runes=[];
  p.equipment[gear.slot]=gear;
  const r1={kind:'rune',id:9001,stats:{physical:1},price:8},r2={kind:'rune',id:9002,stats:{fire:1},price:8};
  p.bag.push(r1,r2);
  s.phase='shop';
  assert.throws(()=>act(s,'p0',{type:'socket',item:r1.id,slot:gear.slot},random),/huecos/);
  s.phase='forge';p.gold=999;
  act(s,'p0',{type:'forge',item:gear.id,mode:'socket'},random);
  act(s,'p0',{type:'forge',item:gear.id,mode:'socket'},random);
  assert.equal(socketsOf(gear),2);
  assert.throws(()=>act(s,'p0',{type:'forge',item:gear.id,mode:'socket'},random),/máximo/);
  s.phase='shop';
  act(s,'p0',{type:'socket',item:r1.id,slot:gear.slot},random);
  act(s,'p0',{type:'socket',item:r2.id,slot:gear.slot},random);
  assert.deepEqual(runesOf(gear).map(r=>r.id),[9001,9002]);
});
test('legendarios de nivel bajo pueden traer (muy rara vez) afijos de nivel superior',()=>{
  let seed=77;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const s=battle('guardia');
  let legend=0,ascended=0;
  for(let i=0;i<4000;i++){
    const it=rollItem(s,random,{gear:true,ilvl:2,minGrade:3});
    legend++;ascended+=it.affixes.filter(m=>m.ascended).length?1:0;
  }
  assert.ok(ascended>0,'aparece alguno');
  assert.ok(ascended/legend<.4,'pero es poco frecuente: '+ascended+'/'+legend);
});
test('todos empiezan con '+6+' PA y 3 PM',()=>{
  assert.equal(BASE_AP,6);assert.equal(BASE_MP,3);
});
test('quemadura: un golpe de fuego prende, quema al empezar el turno y el hielo la apaga',()=>{
  const s=battle('mago');
  const hero=s.units.find(u=>!u.enemy);
  const foe=s.units.find(u=>u.enemy);
  s.walls=[];s.water=[];s.traps=[];
  for(const u of s.units.filter(u=>u.enemy&&u!==foe))u.hp=0;
  foe.hp=foe.max=200;foe.stats.ward=0;foe.resist={};foe.effects={};
  foe.pos=hero.pos-3;
  s.turn=s.units.indexOf(hero);s.ap=6;
  const fireball=classes.mago.skills.findIndex(sk=>sk[0]==='Bola de fuego');
  hero.skillRanks[fireball]=Math.max(1,hero.skillRanks[fireball]||0);
  // La Bola de fuego quema con un 20 % de probabilidad: con una tirada baja, prende.
  act(s,'p0',{type:'skill',skill:fireball,pos:foe.pos},()=>.1);
  assert.ok(foe.effects.burn,'arde');
  const before=foe.hp;
  act(s,'p0',{type:'end'},rng);          // empieza el turno del enemigo: le quema
  assert.ok(s.events.some(e=>e.kind==='burn'&&e.unit===foe.id));
  assert.ok(foe.hp<before);
});
test('pausa: congela el reloj, bloquea acciones y devuelve el tiempo al reanudar',()=>{
  const s=battle('guardia');
  const left=s.deadline-Date.now();
  act(s,'p0',{type:'pause'},rng);
  assert.ok(s.paused);
  assert.throws(()=>act(s,'p0',{type:'end'},rng),/pausa/);
  s.deadline=0;                          // aunque se agote el reloj, no avanza
  assert.equal(tick(s,rng),false);
  act(s,'p0',{type:'pause'},rng);
  assert.ok(!s.paused);
  assert.ok(Math.abs((s.deadline-Date.now())-left)<1500);
});
test('tienda: se puede re-tirar pagando tusi y cada vez cuesta más',()=>{
  let seed=55;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const s=battle('guardia');
  s.phase='shop';s.ready=[];s.stock=[];s.rerolls=0;s.deadline=null;
  const p=s.players[0];p.gold=100;
  const first=shopRerollCost(s);
  act(s,'p0',{type:'reroll-shop'},random);
  assert.equal(p.gold,100-first);
  assert.equal(s.stock.length,8);
  const before=s.stock.map(i=>i.id).join();
  assert.ok(shopRerollCost(s)>first);
  act(s,'p0',{type:'reroll-shop'},random);
  assert.notEqual(s.stock.map(i=>i.id).join(),before);
  p.gold=0;
  assert.throws(()=>act(s,'p0',{type:'reroll-shop'},random),/tusi/);
});
test('sala: cambiar de clase, maestrías desde la cuenta, salir y no duplicar al volver a entrar', {timeout:10000}, async t=>{
  const {server:app}=await import('./server.js');
  if(!app.listening){app.listen(0,'127.0.0.1');await once(app,'listening');}
  t.after(()=>app.close());
  const base='http://127.0.0.1:'+app.address().port;
  const call=async(path,body,account,key)=>{
    const response=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(account?{'X-Account':account}:{}),...(key?{Authorization:'Bearer '+key}:{})},body:body?JSON.stringify(body):undefined});
    return {status:response.status,...await response.json()};
  };
  const carla=await call('/api/account/register',{nick:'Carla',password:'secreto3'});
  const room=await call('/api/rooms',{name:'Anfi',classId:'guardia'});
  const first=await call('/api/'+room.code+'/join',{classId:'mago'},carla.token);
  assert.equal(first.state.players.length,2);
  // Cambia de clase en la sala
  const changed=await call('/api/'+room.code+'/action',{type:'class',classId:'sombra'},carla.token,first.key);
  assert.equal(changed.state.players.find(p=>p.id===first.id).classId,'sombra');
  assert.equal((await call('/api/'+room.code+'/action',{type:'class',classId:'dragón'},carla.token,first.key)).status,400);
  // Las maestrías salen de la cuenta: lo que mande el cliente no cuenta
  // Las cartas salen de la cuenta: lo que mande el cliente no cuenta
  const cheat=await call('/api/'+room.code+'/action',{type:'loadout',loadouts:{sombra:{actives:['sombra.corte-glacial'],passive:'sombra.sombra-letal'}},trusted:true},carla.token,first.key);
  assert.deepEqual(cheat.state.players.find(p=>p.id===first.id).passives,[]);
  assert.equal((await call('/api/'+room.code+'/action',{type:'loadout'},null,room.key)).status,400);
  // Volver a entrar con la misma cuenta sustituye el hueco anterior
  const again=await call('/api/'+room.code+'/join',{classId:'tirador'},carla.token);
  assert.equal(again.state.players.length,2);
  assert.equal(again.state.players.filter(p=>p.account==='carla'||p.name==='Carla').length,1);
  assert.equal((await call('/api/'+room.code,null,null,first.key)).status,401);
  // Salir libera el hueco
  assert.equal((await call('/api/'+room.code+'/leave',{},null,again.key)).status,200);
  const after=await call('/api/'+room.code,null,null,room.key);
  assert.equal(after.state.players.length,1);
});
test('visión: los aliados no tapan, los enemigos sí, y dos bloques en diagonal no tapan',()=>{
  const s=battle('tirador','guardia');
  s.walls=[];s.water=[];s.voids=[];
  const [archer,guard]=s.units.filter(u=>!u.enemy);
  const enemy=s.units.find(u=>u.enemy);
  const others=s.units.filter(u=>u.enemy&&u!==enemy);
  for(const o of others)o.pos=s.width*s.height-1-others.indexOf(o);
  const w=s.width;
  archer.pos=2*w+1;enemy.pos=2*w+6;guard.pos=2*w+3;
  assert.equal(lineOfSight(s,archer.pos,enemy.pos),true,'el aliado en medio no tapa');
  const blocker=others[0];blocker.pos=2*w+4;
  assert.equal(lineOfSight(s,archer.pos,enemy.pos),false,'otro enemigo en medio sí tapa');
  blocker.pos=s.width*s.height-1;
  // Diagonal exacta pasando entre dos bloques que se tocan por la esquina.
  archer.pos=1*w+1;enemy.pos=3*w+3;guard.pos=7*w+7;
  s.walls=[1*w+2,2*w+1];
  assert.equal(lineOfSight(s,archer.pos,enemy.pos),true);
  s.walls=[2*w+2];
  assert.equal(lineOfSight(s,archer.pos,enemy.pos),false,'un muro en la propia diagonal sí tapa');
});
test('paso de sombra: se teletransporta (sin camino) y la forja sube rarezas normales barato',()=>{
  const s=battle('sombra');
  s.walls=[];s.water=[];s.traps=[];
  const ninja=s.units.find(u=>!u.enemy);
  s.turn=s.units.indexOf(ninja);s.ap=6;s.mp=3;
  const w=s.width;
  for(const u of s.units.filter(u=>u.enemy))u.pos=7*w+11-s.units.indexOf(u);
  ninja.pos=3*w+3;
  // Una trampa en medio: andando la pisaría; teletransportado, no.
  s.traps=[{pos:3*w+4,kind:'spikes'}];
  const hp=ninja.hp;
  const index=classes.sombra.skills.findIndex(k=>k[0]==='Paso Kinkou');
  const target=3*w+5;
  act(s,'p0',{type:'skill',skill:index,pos:target});
  assert.equal(ninja.pos,target);
  assert.equal(ninja.hp,hp);
  const moveEvent=s.events.filter(e=>e.kind==='move').at(-1);
  assert.equal(moveEvent.blink,true);
  assert.deepEqual(moveEvent.path,[target]);
  const item=rollItem(s,()=>.4,{gear:true,ilvl:3});
  const normal=forgeCost({...item,grade:0},'upgrade'),uncommon=forgeCost({...item,grade:1},'upgrade'),rare=forgeCost({...item,grade:2},'upgrade');
  assert.ok(normal<uncommon&&uncommon<rare);
  assert.ok(normal<=forgeCost({...item,grade:0},'reroll')*1.2);
});
test('gemas: tipo y calidad según el nivel; el daño en área cae lejos del centro',async()=>{
  const E=await import('./engine.js');
  assert.equal(E.gemQuality(1),0);assert.equal(E.gemQuality(11),2);assert.equal(E.gemQuality(30),4);assert.equal(E.gemQualities.length,5);
  const ruby=E.makeGem(1,'ruby',0),best=E.makeGem(2,'ruby',4),amethyst=E.makeGem(3,'amethyst',2);
  assert.equal(ruby.name,'Rubí dañado');assert.equal(best.name,'Rubí excelente');assert.equal(amethyst.name,'Amatista completa');
  assert.ok(best.stats.vitality>ruby.stats.vitality);
  assert.ok(E.makeGem(4,'tigereye',4).stats.critical<=10,'el crítico de las gemas está acotado');
  // Las gemas salen del botín normal con su calidad
  const s=create();join(s,'p0','A','mago');s.floor=12;
  let gem;for(let i=0;i<400&&!gem;i++){const it=rollItem(s,Math.random);if(it.kind==='rune')gem=it;}
  assert.ok(gem&&gem.gem&&gem.quality>=1&&gem.quality<=2);
  // Caída en área: pleno en el centro, menos al lado
  const b=battle('mago');b.walls=[];
  const bm=b.units.find(u=>!u.enemy),bk=classes.mago.skills.findIndex(k=>k[0]==='Bola de fuego');bm.skillRanks[bk]=1;
  const fire=skillFor(bm,bk);
  const w=b.width;
  assert.equal(E.areaFalloff(b,3*w+5,3*w+5,fire),1);
  assert.equal(E.areaFalloff(b,3*w+5,3*w+6,fire),.8);
  assert.equal(E.areaFalloff(b,3*w+5,3*w+6,classes.mago.skills[0]),1,'un solo objetivo no cae');
});
test('la vida no se recupera de sala a sala; los caídos vuelven con el 10 %',()=>{
  const s=battle('guardia','mago');
  const [guard,mage]=s.units.filter(u=>!u.enemy);
  guard.hp=20;mage.hp=0;
  s.phase='reward';s.picks=['p0','p1'];s.training=false;
  for(const p of s.players)p.trained=true;
  act(s,'p0',{type:'next'},rng);
  enterCombat(s);
  assert.equal(s.phase,'combat');
  const [g2,m2]=s.units.filter(u=>!u.enemy);
  assert.equal(g2.hp,Math.min(g2.max,20+Math.max(0,g2.max-guard.max)),'el guardián conserva su vida');
  assert.equal(m2.hp,Math.ceil(m2.max*.1));
});
test('todos los eventos y sus opciones se aplican sin errores',async()=>{
  const E=await import('./engine.js');
  for(const [id,event] of Object.entries(E.events)){
    const steps=['start',...Object.keys(event.steps||{})];
    for(const step of steps){
      const count=(step==='start'?event:event.steps[step]).options.length;
      for(let i=0;i<count;i++){
        const s=party('guardia','mistico','sombra');
        forceEvent(s,id);
        s.players.forEach(p=>{p.gold=400;p.bag.push(rollItem(s,rng,{gear:true}),{id:9000+i,name:'Rubí',kind:'rune',gem:'ruby',quality:1,stats:{vitality:10},price:11});});
        if(step!=='start')_test.showEvent(s,step);
        if(i>=s.vote.options.length)continue;
        for(const p of s.players)if(s.phase==='event'&&s.vote)act(s,p.id,{type:'vote',option:i},rng);
        if(s.phase==='event'&&s.event.picks)for(const p of s.players)if(s.event?.picks?.[p.id]&&!s.event.picks[p.id].done)act(s,p.id,{type:'eventPick',choice:0},rng);
        assert.ok(['map','event','combat'].includes(s.phase),id+' '+step+' '+i+' '+s.phase);
        for(const p of s.players){assert.ok(p.gold>=0,id+' '+i);const {max}=E.heroStats(p,s.floor);assert.ok(max>0);}
        for(const u of s.units.filter(u=>!u.enemy))assert.ok(u.hp>=1&&u.hp<=u.max,id+' '+i+' vida '+u.hp+'/'+u.max);
      }
    }
  }
  assert.ok(Object.keys(E.events).length>=15);
});

test('dos anillos: el segundo va al hueco libre y se puede elegir cuál reemplazar',async()=>{
  const {heroStats:heroStatsOf}=await import('./engine.js');
  const s=battle('guardia');
  const p=s.players[0];
  s.phase='map';
  const ring=id=>({id,slot:'ring',kind:'gear',stats:{critical:1},affixes:[],grade:0,ilvl:1,price:5});
  p.bag=[ring(601),ring(602),ring(603)];
  act(s,'p0',{type:'equip',item:601},rng);
  act(s,'p0',{type:'equip',item:602},rng);
  assert.equal(p.equipment.ring.id,601);assert.equal(p.equipment.ring2.id,602);
  act(s,'p0',{type:'equip',item:603,slot:'ring2'},rng);
  assert.equal(p.equipment.ring2.id,603);
  assert.deepEqual(p.bag.map(i=>i.id),[602]);
  assert.throws(()=>act(s,'p0',{type:'equip',item:602,slot:'boots'},rng),/no encaja/);
  assert.equal(heroStatsOf(p).stats.critical,2,'los dos anillos suman');
});

test('vampirismo: el héroe recupera un % del daño que hace; pulir sube un tier',async()=>{
  const E=await import('./engine.js');
  const s=battle('guardia');
  s.walls=[];s.water=[];s.traps=[];
  const hero=s.units.find(u=>!u.enemy);
  const foe=s.units.find(u=>u.enemy);
  hero.stats.leech=5;hero.hp=10;
  foe.pos=hero.pos-1;foe.hp=foe.max=200;foe.resist={};
  s.turn=s.units.indexOf(hero);s.ap=6;
  const seq=s.seq;
  for(let i=0;i<3;i++){try{act(s,'p0',{type:'skill',skill:0,pos:foe.pos},rng);}catch{}}
  // Cada golpe cura su 5 %, redondeado y con mínimo 1.
  const hits=s.events.filter(e=>e.seq>seq&&e.kind==='damage'&&e.unit===foe.id&&e.amount>0).map(e=>e.amount);
  assert.ok(hits.length>0);
  const expected=hits.reduce((t,d)=>t+Math.max(1,Math.round(d*.05)),0);
  assert.equal(hero.hp,Math.min(hero.max,10+expected),'cura '+expected+' de '+hits.join('+'));
  // Pulir
  const item={id:900,kind:'gear',slot:'ring',base:'Anillo de obsidiana',grade:1,ilvl:6,sockets:0,runes:[],
    affixes:[{type:'prefix',stat:'fire',tier:2,tiers:8,value:2,label:'Ardiente'},{type:'suffix',stat:'critical',tier:6,tiers:6,value:20,label:'del Apocalipsis'}]};
  assert.deepEqual(E.polishable(item).map(m=>m.stat),['fire'],'el crítico ya está al máximo');
  s.players[0].gold=999;s.players[0].bag=[item];s.phase='forge';
  act(s,'p0',{type:'forge',item:900,mode:'polish'},rng);
  const fire=item.affixes.find(m=>m.stat==='fire');
  assert.equal(fire.tier,3);assert.equal(fire.label,'Candente');assert.ok(fire.value>=9&&fire.value<=13,'T3 de fuego: 9–13 %');
  assert.ok(E.forgeBlock({...item,ilvl:1,affixes:[{type:'prefix',stat:'fire',tier:5,tiers:8,value:8,label:'Calcinante'}]},'polish'),'no se pule más allá de nivel+6');
});

test('Mago nuevo: misil en línea 2 veces por turno, bola con alcance mínimo y escarcha que ralentiza con probabilidad',()=>{
  const s=battle('mago');
  s.walls=[];s.water=[];s.traps=[];
  const mage=s.units.find(u=>!u.enemy),w=s.width;
  const foes=s.units.filter(u=>u.enemy);
  for(const u of foes)u.hp=0;
  const foe=foes[0];Object.assign(foe,{hp:300,max:300,resist:{},effects:{}});foe.stats.ward=0;
  mage.pos=4*w+8;s.turn=s.units.indexOf(mage);s.ap=6;s.casts={};
  const ids=['Misil mágico','Bola de fuego','Escarcha'].map(n=>classes.mago.skills.findIndex(k=>k[0]===n));
  for(const i of ids)mage.skillRanks[i]=1;
  const [missile,fire,frost]=ids.map(i=>skillFor(mage,i));
  const [M,,F]=ids;
  assert.deepEqual([missile[0],fire[0],frost[0]],['Misil mágico','Bola de fuego','Escarcha']);
  // En línea: misma fila o columna; en diagonal no.
  foe.pos=4*w+5;assert.ok(inRange(s,mage,foe.pos,missile));
  assert.equal(inRange(s,mage,3*w+6,missile),false,'diagonal no');
  act(s,'p0',{type:'skill',skill:M,pos:foe.pos},rng);
  act(s,'p0',{type:'skill',skill:M,pos:foe.pos},rng);
  assert.equal(s.ap,2);
  assert.throws(()=>act(s,'p0',{type:'skill',skill:M,pos:foe.pos},rng),/todas las veces|puntos de acción/);
  // Bola de fuego: alcance mínimo 2.
  s.ap=6;
  assert.equal(inRange(s,mage,4*w+7,fire),false,'pegado no');
  assert.ok(inRange(s,mage,4*w+6,fire));
  // Escarcha: con tirada alta no ralentiza; con baja, sí.
  foe.pos=4*w+6;foe.effects={};
  act(s,'p0',{type:'skill',skill:F,pos:4*w+7},()=>.9);
  assert.ok(!foe.effects.slow);
  s.turn=s.units.indexOf(mage);s.ap=6;s.casts={};
  act(s,'p0',{type:'skill',skill:F,pos:4*w+7},()=>.1);
  assert.equal(foe.effects.slow?.value,1);
});
test('sala: «nada nuevo» si el estado no cambió y respuestas comprimidas',{timeout:10000},async t=>{
  const {server:app}=await import('./server.js');
  if(!app.listening){app.listen(0,'127.0.0.1');await once(app,'listening');}
  t.after(()=>app.close());
  const base='http://127.0.0.1:'+app.address().port;
  const call=async(path,body,key)=>{
    const response=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','Accept-Encoding':'gzip',...(key?{Authorization:'Bearer '+key}:{})},body:body?JSON.stringify(body):undefined});
    return {status:response.status,encoding:response.headers.get('content-encoding'),...await response.json()};
  };
  const room=await call('/api/rooms',{name:'Ana',classId:'guardia'});
  assert.ok(room.version>0);
  const full=await call('/api/'+room.code,null,room.key);
  assert.ok(full.state);
  const same=await call('/api/'+room.code+'?since='+full.version,null,room.key);
  assert.equal(same.same,true);assert.equal(same.state,undefined);
  const after=await call('/api/'+room.code+'/action',{type:'class',classId:'mago'},room.key);
  assert.ok(after.version>full.version);
  const fresh=await call('/api/'+room.code+'?since='+full.version,null,room.key);
  assert.equal(fresh.state.players[0].classId,'mago');
  assert.equal(fresh.encoding,'gzip','el estado va comprimido');
});
test('desconectados: su héroe pasa el turno al momento y el voto se cierra sin ellos; si se van todos, se espera',()=>{
  const s=battle('guardia','mago');
  const hero=s.units.find(u=>u.id==='p1');
  s.turn=s.units.indexOf(hero);s.deadline=Date.now()+60000;s.enemyPlan=null;
  assert.equal(tick(s,rng),false,'conectado: se espera a que juegue');
  assert.equal(setAway(s,'p1',true),true);
  assert.equal(s.players[1].away,true);
  assert.equal(tick(s,rng),true,'desconectado: pasa el turno');
  assert.notEqual(s.units[s.turn],hero);
  assert.ok(s.log.some(e=>e.x?.includes('no está conectado')));
  // Si se desconectan todos, no se adelanta nada.
  setAway(s,'p0',true);
  s.turn=s.units.indexOf(hero);s.deadline=Date.now()+60000;s.enemyPlan=null;
  assert.equal(tick(s,rng),false);
  // Voto en el mapa: basta con el voto de quien sigue conectado.
  const m=create();join(m,'a','A','guardia');join(m,'b','B','mago');
  act(m,'a',{type:'start'},rng);
  setAway(m,'b',true);
  act(m,'a',{type:'vote',option:0},rng);
  assert.equal(m.phase,'map','con un voto de dos no se resuelve solo');
  tick(m,rng);
  assert.notEqual(m.phase,'map','el desconectado no bloquea el voto');
  assert.equal(setAway(m,'b',false),true);
  assert.equal(m.players[1].away,undefined);
});
test('sala: la cuenta con héroe en una partida empezada vuelve a él',{timeout:10000},async t=>{
  const {server:app}=await import('./server.js');
  if(!app.listening){app.listen(0,'127.0.0.1');await once(app,'listening');}
  t.after(()=>app.close());
  const base='http://127.0.0.1:'+app.address().port;
  const call=async(path,body,key,account)=>{
    const response=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{}),...(account?{'X-Account':account}:{})},body:body?JSON.stringify(body):undefined});
    return {status:response.status,...await response.json()};
  };
  const nick='Vuelta'+Date.now().toString(36).slice(-5);
  const reg=await call('/api/account/register',{nick,password:'secreto123'});
  const room=await call('/api/rooms',{classId:'guardia'},null,reg.token);
  await call('/api/'+room.code+'/action',{type:'start'},room.key);
  const ping=await call('/api/account/ping',null,null,reg.token);
  assert.equal(ping.room?.code,room.code,'el ping avisa de la partida en curso');
  const back=await call('/api/'+room.code+'/join',{classId:'mago'},null,reg.token);
  assert.equal(back.status,200);
  assert.equal(back.id,room.id,'vuelve al mismo héroe');
  assert.equal(back.state.players.length,1,'no se duplica');
  const other=await call('/api/'+room.code+'/join',{name:'Intruso',classId:'mago'});
  assert.equal(other.status,400,'sin héroe en la partida no se puede entrar');
});
test('mapas creados: se limpian, salen en su zona según la frecuencia y usan sus puntos de aparición',()=>{
  const w=10,h=6;
  const raw={name:'  Sala de prueba  ',act:1,room:'normal',weight:100,width:w,height:h,
    voids:[0,9],walls:[22,23,0],water:[44],traps:[{pos:45,kind:'gas'},{pos:22,kind:'spikes'}],
    heroSpawns:[18,28,38,48,22],enemySpawns:[11,21,31,41,51,18],wallVariants:{22:2,23:7},wallRotations:{22:3,23:9,44:1}};
  const m=cleanMap(raw);
  assert.equal(m.name,'Sala de prueba');
  assert.deepEqual(m.walls,[22,23],'un obstáculo no puede estar en el vacío');
  assert.deepEqual(m.traps,[{pos:45,kind:'gas'}],'ni una trampa sobre un obstáculo');
  assert.deepEqual(m.heroSpawns,[18,28,38,48]);
  assert.deepEqual(m.enemySpawns,[11,21,31,41,51],'un punto no puede ser de héroe y de enemigo');
  assert.deepEqual(m.wallVariants,{22:2});
  assert.deepEqual(m.wallRotations,{22:3},'giros solo de 0 a 3 y solo en obstáculos');
  assert.ok(mapWarnings(m).some(t=>t.includes('enemigos')));
  setCustomMaps([m]);
  try{
    const s=create();join(s,'a','A','guardia');
    act(s,'a',{type:'start'},rng);
    act(s,'a',{type:'vote',option:0},rng);tick(s,rng);
    assert.equal(s.phase,'combat');
    assert.equal(s.customMap?.name,'Sala de prueba','frecuencia 100 %: sale el mapa creado');
    assert.deepEqual([s.width,s.height],[w,h]);
    assert.deepEqual(s.walls,[22,23]);
    assert.deepEqual(s.wallVariants,{22:2});
    assert.deepEqual(s.wallRotations,{22:3});
    const hero=s.units.find(u=>!u.enemy);
    assert.equal(hero.pos,18,'el héroe empieza en su punto de aparición');
    for(const foe of s.units.filter(u=>u.enemy))assert.ok(!s.walls.includes(foe.pos)&&!s.voids.includes(foe.pos));
    // Otra zona (acto 2) o frecuencia 0: no sale.
    setCustomMaps([{...m,act:2}]);
    const t=create();join(t,'a','A','guardia');act(t,'a',{type:'start'},rng);act(t,'a',{type:'vote',option:0},rng);tick(t,rng);
    assert.equal(t.customMap,null);
    // Prueba desde el editor: combate de jefe del acto 2 con ese mapa.
    const u=create();join(u,'a','A','guardia');
    testCustomMap(u,{...m,act:2,room:'boss'},rng);
    assert.equal(u.phase,'combat');assert.equal(u.act,2);
    assert.equal(u.customMap.name,'Sala de prueba');
    assert.ok(u.units.some(x=>x.enemy&&x.boss),'hay jefe');
  }finally{setCustomMaps([]);}
});
test('mapas creados en el servidor: solo el administrador guarda y borra; la lista es pública',{timeout:10000},async t=>{
  const {server:app}=await import('./server.js');
  if(!app.listening){app.listen(0,'127.0.0.1');await once(app,'listening');}
  t.after(()=>{app.close();setCustomMaps([]);});
  const base='http://127.0.0.1:'+app.address().port;
  const call=async(path,body,account)=>{
    const response=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(account?{'X-Account':account}:{})},body:body?JSON.stringify(body):undefined});
    return {status:response.status,...await response.json()};
  };
  const map={name:'Pasillo',act:1,room:'any',weight:50,width:8,height:6,walls:[20]};
  const someone=await call('/api/account/register',{nick:'Cartógrafo'+Date.now().toString(36).slice(-4),password:'secreto123'});
  assert.equal((await call('/api/account/map-save',{map},someone.token)).status,403);
  const admin=(await call('/api/account/login',{nick:'passa',password:'secreto123'})).token||(await call('/api/account/register',{nick:'passa',password:'secreto123'})).token;
  const saved=await call('/api/account/map-save',{map},admin);
  assert.equal(saved.status,200);
  assert.equal(saved.map.author,'passa');
  const list=await call('/api/maps');
  assert.ok(list.maps.some(m=>m.id===saved.map.id&&m.name==='Pasillo'));
  const gone=await call('/api/account/map-delete',{id:saved.map.id},admin);
  assert.ok(!gone.maps.some(m=>m.id===saved.map.id));
});

test('recompensas: tras un combate normal, 3 mejoras; tras un jefe, 3 habilidades nuevas de la clase',()=>{
  const fight=(boss)=>{
    const s=battle('guardia');
    s.node={kind:boss?'boss':'combat'};
    for(const u of s.units)if(u.enemy)u.hp=0;
    const hero=s.units.find(u=>!u.enemy);s.turn=s.units.indexOf(hero);
    act(s,hero.id,{type:'end'},rng);
    return s;
  };
  const normal=fight(false);
  const p=normal.players[0];
  assert.equal(normal.phase,'reward');
  const ups=trainingOffer(p);
  assert.equal(ups.length,Math.min(3,trainingChoices(p).filter(c=>c.rank>0).length));
  assert.ok(ups.every(c=>c.rank>0),'solo mejoras de lo que ya tiene');
  const boss=fight(true);
  const fresh=trainingOffer(boss.players[0]);
  assert.equal(fresh.length,3);
  assert.ok(fresh.every(c=>c.rank===0),'solo habilidades nuevas');
  // Si no quedan habilidades nuevas (aquí, el mago ya las tiene todas), se ofrecen mejoras.
  const mage=battle('mago');
  mage.players[0].skillRanks=classes.mago.skills.map(()=>1);
  mage.node={kind:'boss'};
  for(const u of mage.units)if(u.enemy)u.hp=0;
  const hero=mage.units.find(u=>!u.enemy);mage.turn=mage.units.indexOf(hero);
  act(mage,hero.id,{type:'end'},rng);
  assert.ok(trainingOffer(mage.players[0]).every(c=>c.rank>0));
});
test('laboratorio: héroes, habilidades y enemigos a elegir, muñeco que no ataca y trucos',()=>{
  const s=create();join(s,'lab0','A','guardia');join(s,'lab1','B','mago');
  const ranks=classes.guardia.skills.map((_,i)=>i===5?3:0);
  labCombat(s,{act:2,room:'normal',heroes:[{classId:'sombra',level:7,ranks:classes.sombra.skills.map((_,i)=>i===6?2:0)},{classId:'guardia',level:3,ranks,passives:['guardia.baluarte','x']}],
    enemies:[{kind:'dummy',hp:500},{kind:'skull',elite:true},{kind:'boss:oracle'}],immortal:true,infinite:true},rng);
  assert.equal(s.phase,'combat');assert.equal(s.act,2);
  const [a,b]=['lab0','lab1'].map(id=>s.units.find(u=>u.id===id));
  assert.equal(a.classId,'sombra');assert.equal(a.level,7);assert.equal(a.skillRanks[6],2);assert.equal(a.skillRanks[0],0);
  assert.equal(b.level,3);assert.deepEqual(b.passives,['guardia.baluarte']);
  const foes=s.units.filter(u=>u.enemy);
  assert.equal(foes.length,3);
  const dummy=foes.find(u=>u.dummy);assert.equal(dummy.hp,500);
  assert.ok(foes.some(u=>u.look==='skull'&&u.elite));assert.ok(foes.some(u=>u.boss&&u.look==='oracle'));
  // El muñeco pasa su turno sin hacer nada.
  s.turn=s.units.indexOf(dummy);s.deadline=0;s.enemyPlan=null;const before=s.turn;
  tick(s,rng);assert.notEqual(s.turn,before);
  // PA/PM infinitos en el turno de un héroe y no muere.
  s.turn=s.units.indexOf(a);s.enemyPlan=null;
  a.hp=1;
  const options=labEnemyOptions();
  assert.ok(options.some(o=>o.id==='dummy')&&options.some(o=>o.id==='boss:oracle')&&options.some(o=>o.id==='bat')&&!options.some(o=>o.id==='imp'));
  // Al morir todos los enemigos termina sin recompensas.
  for(const f of foes)f.hp=0;
  act(s,'lab0',{type:'end'},rng);
  assert.equal(s.phase,'won');
});

test('Valkyria tanda 2: Balestra, Salto valiente, Carga heroica, Abrir las aguas',()=>{
  const rng=()=>.5;
  const names=classes.guardia.skills.map(k=>k[0]);
  const idx=n=>names.indexOf(n);
  const setup=()=>{
    const s=battle('guardia');
    s.walls=[];s.water=[];s.traps=[];s.voids=[];
    const v=s.units.find(u=>!u.enemy);
    v.skillRanks=names.map(()=>1);
    const foes=s.units.filter(u=>u.enemy);
    for(const f of foes){f.pos=-99;f.hp=f.max=300;f.stats.ward=0;f.resist={};}
    s.turn=s.units.indexOf(v);s.ap=20;s.mp=3;s.casts={};s.phase='combat';
    v.pos=5*s.width+8;
    return {s,v,foes,w:s.width};
  };
  // Balestra: corre hasta el objetivo, lo daña y aparece detrás.
  {const {s,v,foes,w}=setup();const f=foes[0];f.pos=v.pos-4;
    act(s,v.id,{type:'skill',skill:idx('Balestra'),pos:f.pos},rng);
    assert.ok(f.hp<300,'daña');assert.equal(v.pos,f.pos-1,'queda detrás');
    // Con la casilla de detrás ocupada, se queda pegado.
    const {s:s2,v:v2,foes:g}=setup();g[0].pos=v2.pos-4;s2.walls=[v2.pos-5];
    act(s2,v2.id,{type:'skill',skill:idx('Balestra'),pos:g[0].pos},rng);
    assert.equal(v2.pos,g[0].pos+1,'pegado delante');
    // Con algo en medio de la recta no se puede.
    const {s:s3,v:v3,foes:h}=setup();h[0].pos=v3.pos-4;s3.walls=[v3.pos-2];
    assert.throws(()=>act(s3,v3.id,{type:'skill',skill:idx('Balestra'),pos:h[0].pos},rng));}
  // Carga heroica: recorre 3 y empuja 4.
  {const {s,v,foes}=setup();const f=foes[0];f.pos=v.pos-4;
    act(s,v.id,{type:'skill',skill:idx('Carga heroica'),pos:f.pos},rng);
    assert.equal(v.pos,f.pos+5,'');assert.ok(f.hp<300);}
  // Salto valiente: aterriza y daña en círculo de 3.
  {const {s,v,foes}=setup();foes[0].pos=v.pos-3-3*s.width>=0?v.pos-3:v.pos-3;
    const land=v.pos-3+1;foes[0].pos=land-2;
    act(s,v.id,{type:'skill',skill:idx('Salto valiente'),pos:land},rng);
    assert.equal(v.pos,land);assert.ok(foes[0].hp<300,'daña a 2 casillas');}
  // Abrir las aguas: T invertida, empuja 1 desde el centro.
  {const {s,v,foes,w}=setup();
    const center=v.pos-2*w;           // dos casillas arriba
    foes[0].pos=center-1;              // en la barra, a la izquierda del centro
    foes[1]&&(foes[1].pos=center-2*w); // en el palo, 2 más allá
    act(s,v.id,{type:'skill',skill:idx('Abrir las aguas'),pos:center},rng);
    assert.equal(foes[0].pos,center-2,'empujado a un lado');
    if(foes[1])assert.equal(foes[1].pos,center-3*w,'empujado lejos');}
});

test('Valkyria tanda 3: Lanza cargada, Barrido, Lanza abisal',()=>{
  const rng=()=>.5;
  const names=classes.guardia.skills.map(k=>k[0]);
  const idx=n=>names.indexOf(n);
  const setup=()=>{
    const s=battle('guardia');
    s.walls=[];s.water=[];s.traps=[];s.voids=[];
    const v=s.units.find(u=>!u.enemy);
    v.skillRanks=names.map(()=>1);
    const foes=s.units.filter(u=>u.enemy);
    for(const f of foes){f.pos=-99;f.hp=f.max=300;f.stats.ward=0;f.resist={};}
    s.turn=s.units.indexOf(v);s.ap=20;s.mp=3;s.casts={};s.phase='combat';
    v.pos=5*s.width+8;
    return {s,v,foes,w:s.width};
  };
  // Lanza cargada: diagonal sí, en «L» no; cada uso suma +1 al daño base (máx. 3), cada carga con su duración.
  {const {s,v,foes,w}=setup();const k=idx('Lanza cargada');foes[0].pos=v.pos-3;
    assert.ok(hasRange(s,v,v.pos-2*w-2,skillFor(v,k)),'diagonal');
    assert.ok(!hasRange(s,v,v.pos-2*w-1,skillFor(v,k)),'fuera de línea');
    act(s,v.id,{type:'skill',skill:k,pos:v.pos-3},rng);
    assert.deepEqual(skillFor(v,k).slice(3,5),[2,7]);
    act(s,v.id,{type:'skill',skill:k,pos:v.pos-3},rng);
    assert.deepEqual(skillFor(v,k).slice(3,5),[3,8]);
    const back=()=>{act(s,v.id,{type:'end'},rng);s.turn=s.units.indexOf(v);s.casts={};s.ap=20;s.phase='combat';};
    back();
    assert.deepEqual(skillFor(v,k).slice(3,5),[3,8],'siguen las 2 cargas');
    act(s,v.id,{type:'skill',skill:k,pos:v.pos-3},rng);
    back();
    assert.deepEqual(skillFor(v,k).slice(3,5),[2,7],'las 2 viejas caducan, queda la nueva');
  }
  // Barrido: franja de 3 de lado; se puede lanzar en una casilla vacía.
  {const {s,v,foes,w}=setup();
    foes[0].pos=v.pos-2*w+1;
    act(s,v.id,{type:'skill',skill:idx('Barrido'),pos:v.pos-2*w},rng);
    assert.ok(foes[0].hp<300,'golpea al lado de la casilla elegida');}
  // Lanza abisal: +35 % pegado.
  {const a=setup(),b=setup();
    a.foes[0].pos=a.v.pos-1;b.foes[0].pos=b.v.pos-3;
    act(a.s,a.v.id,{type:'skill',skill:idx('Lanza abisal'),pos:a.foes[0].pos},rng);
    act(b.s,b.v.id,{type:'skill',skill:idx('Lanza abisal'),pos:b.foes[0].pos},rng);
    const near=300-a.foes[0].hp,far=300-b.foes[0].hp;
    assert.ok(near>far,near+' vs '+far);}
});

test('Valkyria: Eclipse',()=>{
  const rng=()=>.5;
  const names=classes.guardia.skills.map(k=>k[0]);
  const s=battle('guardia');
  const v=s.units.find(u=>!u.enemy);
  v.skillRanks=names.map(()=>1);
  s.turn=s.units.indexOf(v);s.ap=20;s.casts={};s.phase='combat';
  const k=names.indexOf('Eclipse');
  s.mp=1;
  assert.throws(()=>act(s,v.id,{type:'skill',skill:k,pos:v.pos},rng),'sin 2 PM no se puede');
  s.mp=3;
  act(s,v.id,{type:'skill',skill:k,pos:v.pos},rng);
  assert.equal(s.mp,1,'gasta 2 PM');assert.equal(s.ap,18);
  for(const f of s.units.filter(u=>u.enemy))assert.equal(f.effects.blind.value,6);
});

test('Arquero tanda 1: helada, flamígera, detonadora, repelente, ojo de águila, venenosa y pestilente',()=>{
  const names=classes.tirador.skills.map(k=>k[0]);
  const idx=n=>names.indexOf(n);
  const setup=(r=()=>.5)=>{
    const s=battle('tirador');
    s.walls=[];s.water=[];s.traps=[];s.voids=[];
    const a=s.units.find(u=>!u.enemy);
    a.skillRanks=names.map(()=>1);
    const foes=s.units.filter(u=>u.enemy);
    for(const f of foes){f.pos=-99;f.hp=f.max=300;f.stats.ward=0;f.resist={};}
    s.turn=s.units.indexOf(a);s.ap=20;s.mp=3;s.casts={};s.castTargets={};s.phase='combat';
    a.pos=5*s.width+8;
    return {s,a,foes,w:s.width,r};
  };
  // Flecha helada: −1 PM (75 %) o −2 (25 %).
  {const {s,a,foes}=setup();foes[0].pos=a.pos-4;
    act(s,a.id,{type:'skill',skill:idx('Flecha helada'),pos:foes[0].pos},()=>.5);
    assert.equal(foes[0].effects.slow.value,1);
    const t=setup();t.foes[0].pos=t.a.pos-4;
    act(t.s,t.a.id,{type:'skill',skill:idx('Flecha helada'),pos:t.foes[0].pos},()=>.1);
    assert.equal(t.foes[0].effects.slow.value,2);}
  // Flecha Flamígera: línea de 4 desde la casilla elegida y el arquero retrocede 1.
  {const {s,a,foes}=setup();const start=a.pos;foes[0].pos=a.pos-5;
    act(s,a.id,{type:'skill',skill:idx('Flecha Flamígera'),pos:a.pos-2},()=>.5);
    assert.ok(foes[0].hp<300,'la 4.ª casilla también');assert.equal(a.pos,start+1,'retrocede');}
  // Detonadora: una vez por objetivo; al acabar su turno, quema a los aliados cercanos.
  {const {s,a,foes}=setup();foes[0].pos=a.pos-4;
    const k=idx('Detonadora');
    act(s,a.id,{type:'skill',skill:k,pos:foes[0].pos},()=>.5);
    assert.ok(foes[0].effects.detonate);
    assert.throws(()=>act(s,a.id,{type:'skill',skill:k,pos:foes[0].pos},()=>.5),'una vez por objetivo');}
  // Flecha Repelente: empuja 2.
  {const {s,a,foes}=setup();foes[0].pos=a.pos-3;
    act(s,a.id,{type:'skill',skill:idx('Flecha Repelente'),pos:foes[0].pos},()=>.5);
    assert.equal(foes[0].pos,a.pos-5);}
  // Ojo de águila: +3 de alcance a las modificables, no a las fijas.
  {const {s,a,foes}=setup();
    act(s,a.id,{type:'skill',skill:idx('Ojo de águila'),pos:a.pos},()=>.5);
    assert.ok(hasRange(s,a,a.pos-8-3,skillFor(a,idx('Flecha helada'))),'modificable: 8+3');
    assert.ok(!hasRange(s,a,a.pos-9-1,skillFor(a,idx('Flecha Flamígera'))),'fija: 9');}
  // Flecha venenosa: −1 PA que no se acumula.
  {const {s,a,foes}=setup();foes[0].pos=a.pos-3;const k=idx('Flecha venenosa');
    act(s,a.id,{type:'skill',skill:k,pos:foes[0].pos},()=>.5);act(s,a.id,{type:'skill',skill:k,pos:foes[0].pos},()=>.5);
    assert.equal(foes[0].effects.weak.value,1);}
  // Dardo pestilente: −25 a todas las resistencias y veneno.
  {const {s,a,foes}=setup();foes[0].pos=a.pos-3;foes[0].resist={fire:30};
    act(s,a.id,{type:'skill',skill:idx('Dardo pestilente'),pos:foes[0].pos},()=>.5);
    assert.equal(foes[0].effects.corrode.value,25);assert.ok(foes[0].effects.poison);}
});

test('Detonadora: estalla al acabar el turno del objetivo y quema a sus aliados cercanos',()=>{
  const s=battle('tirador');
  s.walls=[];s.water=[];s.traps=[];s.voids=[];
  const a=s.units.find(u=>!u.enemy);
  a.skillRanks=classes.tirador.skills.map(()=>1);
  const foe=s.units.find(u=>u.enemy);
  for(const f of s.units.filter(u=>u.enemy&&u!==foe))f.hp=0;
  foe.hp=foe.max=300;foe.resist={};foe.stats.ward=0;foe.stats.movement=-9;
  const buddy={...structuredClone(foe),id:'buddy',hp:300,max:300};
  s.units.push(buddy);
  s.turn=s.units.indexOf(a);s.ap=20;s.casts={};s.castTargets={};
  a.pos=2*s.width+2;foe.pos=a.pos+5;buddy.pos=foe.pos+s.width;
  act(s,a.id,{type:'skill',skill:classes.tirador.skills.findIndex(k=>k[0]==='Detonadora'),pos:foe.pos},()=>.5);
  act(s,a.id,{type:'end'},()=>.5);
  for(let i=0;i<6&&foe.effects.detonate;i++)timeout(s);
  assert.ok(!foe.effects.detonate,'ya estalló');
  assert.ok(buddy.hp<300,'quemó al aliado cercano');
});

test('venenos de héroe: 2 de base que escalan con el daño caótico; Dardo pestilente dura hasta el turno del arquero',()=>{
  assert.equal(poisonValue({stats:{}}),2);
  assert.equal(poisonValue({stats:{chaos:50}}),3);
  const s=battle('tirador');
  s.walls=[];s.water=[];s.traps=[];s.voids=[];
  const a=s.units.find(u=>!u.enemy);a.skillRanks=classes.tirador.skills.map(()=>1);a.stats.chaos=100;
  const foe=s.units.find(u=>u.enemy);
  for(const f of s.units.filter(u=>u.enemy&&u!==foe))f.hp=0;
  foe.hp=foe.max=300;foe.stats.movement=-9;
  s.turn=s.units.indexOf(a);s.ap=20;s.casts={};s.castTargets={};
  a.pos=2*s.width+2;foe.pos=a.pos+4;
  act(s,a.id,{type:'skill',skill:classes.tirador.skills.findIndex(k=>k[0]==='Dardo pestilente'),pos:foe.pos},()=>.5);
  assert.equal(foe.effects.poison.value,4,'2 × (1 + 100 %)');
  act(s,a.id,{type:'end'},()=>.5);
  for(let i=0;i<6&&s.units[s.turn]!==a;i++)timeout(s);
  assert.equal(s.units[s.turn],a,'vuelve a ser su turno');
  assert.ok(!foe.effects.corrode,'se acaba al empezar el turno del arquero');
});

test('Arquero tanda 2: Congelamiento, Ramo helado, Tramposa y Expansión de dominio',()=>{
  const names=classes.tirador.skills.map(k=>k[0]);
  const idx=n=>names.indexOf(n);
  const setup=()=>{
    const s=battle('tirador');
    s.walls=[];s.water=[];s.traps=[];s.voids=[];
    const a=s.units.find(u=>!u.enemy);a.skillRanks=names.map(()=>1);
    const foes=s.units.filter(u=>u.enemy);
    for(const f of foes){f.pos=-99;f.hp=f.max=300;f.stats.ward=0;f.resist={};f.stats.movement=-9;}
    s.turn=s.units.indexOf(a);s.ap=30;s.mp=3;s.casts={};s.castTargets={};s.phase='combat';
    a.pos=5*s.width+8;
    return {s,a,foes,w:s.width};
  };
  // Congelación prematura congela; el siguiente golpe de hielo hace +50 % y quita 1 PM.
  {const {s,a,foes}=setup();const f=foes[0];f.pos=a.pos-4;
    act(s,a.id,{type:'skill',skill:idx('Congelación prematura'),pos:f.pos},()=>.5);
    assert.ok(f.effects.frozen,'congelado');
    const before=f.hp;
    act(s,a.id,{type:'skill',skill:idx('Flecha helada'),pos:f.pos},()=>.5);
    assert.ok(!f.effects.frozen,'se consume');
    assert.equal(f.effects.chill.value,1,'−1 PM extra');
    assert.equal(f.effects.slow.value,1,'más el −1 PM de la flecha');
    const cold=before-f.hp;
    const t=setup();t.foes[0].pos=t.a.pos-4;
    const b2=t.foes[0].hp;act(t.s,t.a.id,{type:'skill',skill:idx('Flecha helada'),pos:t.foes[0].pos},()=>.5);
    assert.ok(cold>b2-t.foes[0].hp,'pega más congelado');}
  // Ramo helado: cono 1-3-5 desde la casilla elegida.
  {const {s,a,foes,w}=setup();foes[0].pos=a.pos-5-w*2;
    act(s,a.id,{type:'skill',skill:idx('Ramo helado'),pos:a.pos-3},()=>.5);
    assert.ok(foes[0].hp<300,'borde del cono');}
  // Tramposa: oculta, salta al pisar la cruz, daña a ≤3 y luego congela.
  {const {s,a,foes,w}=setup();
    act(s,a.id,{type:'skill',skill:idx('Tramposa'),pos:a.pos-4},()=>.5);
    assert.equal(s.snares.length,1);
    foes[0].pos=a.pos-6;foes[0].stats.movement=0;
    _test.move(s,foes[0],[a.pos-5],true);
    assert.equal(s.snares.length,0,'se activa');
    assert.ok(foes[0].hp<300);assert.ok(foes[0].effects.frozen,'congela después del daño');}
  // Expansión de dominio: el Congelamiento dura un turno más del arquero.
  {const {s,a,foes}=setup();const f=foes[0];f.pos=a.pos-4;
    act(s,a.id,{type:'skill',skill:idx('Expansión de dominio'),pos:a.pos},()=>.5);
    act(s,a.id,{type:'skill',skill:idx('Congelación prematura'),pos:f.pos},()=>.5);
    assert.equal(f.effects.frozen.skips,2);}
  // Nivel 3 de Expansión de dominio: +2 turnos y cuesta 1 PA.
  {const {s,a,foes}=setup();const f=foes[0];f.pos=a.pos-4;a.skillRanks[idx('Expansión de dominio')]=3;
    const ap=s.ap;
    act(s,a.id,{type:'skill',skill:idx('Expansión de dominio'),pos:a.pos},()=>.5);
    assert.equal(ap-s.ap,1);
    act(s,a.id,{type:'skill',skill:idx('Congelación prematura'),pos:f.pos},()=>.5);
    assert.equal(f.effects.frozen.skips,3);}
});

test('Arquero tanda 3: Contagio, Trampita, Flecha Explosiva y Flecha Rastreadora',()=>{
  const names=classes.tirador.skills.map(k=>k[0]);
  const idx=n=>names.indexOf(n);
  const setup=()=>{
    const s=battle('tirador');
    s.walls=[];s.water=[];s.traps=[];s.voids=[];
    const a=s.units.find(u=>!u.enemy);a.skillRanks=names.map(()=>1);
    const foes=s.units.filter(u=>u.enemy);
    for(const f of foes){f.pos=-99;f.hp=f.max=300;f.stats.ward=0;f.resist={};f.stats.movement=-9;}
    const buddy={...structuredClone(foes[0]),id:'buddy',pos:-98};s.units.push(buddy);
    s.turn=s.units.indexOf(a);s.ap=30;s.mp=3;s.casts={};s.castTargets={};s.phase='combat';
    a.pos=5*s.width+8;
    return {s,a,foes:[foes[0],buddy],w:s.width};
  };
  {const {s,a,foes,w}=setup();foes[0].pos=a.pos-4;foes[1].pos=foes[0].pos-w;
    act(s,a.id,{type:'skill',skill:idx('Contagio'),pos:foes[0].pos},()=>.5);
    for(const f of foes){assert.equal(f.effects.weak.value,2);assert.equal(f.effects.feeble.value,25);assert.equal(f.effects.poison.turns,2);}
    a.stats.ward=0;a.resist={};const hp=a.hp;hit(s,foes[0],a,20);assert.equal(hp-a.hp,15,'−25 % de daño causado');}
  {const {s,a,foes}=setup();
    act(s,a.id,{type:'skill',skill:idx('Trampita'),pos:a.pos-2},()=>.5);
    assert.equal(s.snares.length,1);
    foes[0].pos=a.pos-3;_test.move(s,foes[0],[a.pos-2],true);
    assert.ok(foes[0].hp<300);assert.ok(foes[0].effects.poison);assert.equal(s.snares.length,0);}
  {const {s,a,foes,w}=setup();const c=a.pos-4;
    foes[0].pos=c-2;foes[1].pos=c+2*w;s.walls=[c+w];
    act(s,a.id,{type:'skill',skill:idx('Flecha Explosiva'),pos:c},()=>.5);
    assert.ok(foes[0].hp<300,'a la vista');assert.equal(foes[1].hp,300,'tras el muro');}
  {const {s,a,foes}=setup();foes[0].pos=a.pos-3;
    act(s,a.id,{type:'skill',skill:idx('Flecha Rastreadora'),pos:foes[0].pos},()=>.5);
    s.walls=[a.pos-1];
    assert.ok(inRange(s,a,foes[0].pos,skillFor(a,idx('Flecha helada'))),'sin línea de visión contra el rastreado');}
});

test('la IA esquiva las Trampitas visibles',()=>{
  const s=battle('tirador');
  const hero=s.units[0], foe=s.units[1];
  const w=s.width;
  s.height=3;s.walls=[];s.water=[];s.traps=[];s.voids=[];s.mp=4;
  for(const u of s.units.slice(2))u.hp=0;
  hero.pos=w+7;foe.pos=w+1;
  s.snares=[{owner:hero.id,pos:w+3,skill:'Trampita',trigger:0,visible:true}];
  const plan=planEnemy(s,foe,[hero]);
  assert.ok(!plan.includes(w+3),'no pisa la trampa: '+plan);
});

test('los caminos rodean las trampas visibles si llegan los PM',()=>{
  const s=battle('tirador');
  const w=s.width,hero=s.units.find(u=>!u.enemy);
  s.walls=[];s.water=[];s.voids=[];s.snares=[];s.guardZones=[];
  for(const u of s.units)if(u!==hero)u.pos=-50;
  hero.pos=2*w+2;
  s.traps=[{pos:hero.pos+1,kind:'spikes'}];
  const path=paths(s,hero,4).get(hero.pos+2);
  assert.ok(path&&!path.includes(hero.pos+1),'rodea: '+path);
  assert.equal(path.length,4);
  // Sin PM suficientes para rodear, pasa por encima.
  assert.equal(paths(s,hero,2).get(hero.pos+2).length,2);
});
test('las invocaciones del Rey Osario pegan menos que él y solo caen ellas con él',()=>{
  const s=battle('guardia');
  const boss=s.units.find(u=>u.enemy);
  Object.assign(boss,{boss:true,look:'skeletonking',name:'Rey Osario',damage:10,cycle:0});
  const normal=s.units.filter(u=>u.enemy&&u!==boss);
  const made=_test.summon(s,boss,'skeleton',2);
  assert.ok(made.length>0);
  for(const m of made){assert.ok(m.damage<boss.damage);assert.equal(m.minion,boss.id);}
  boss.hp=1;hit(s,s.units.find(u=>!u.enemy),boss,50);
  for(const m of made)assert.equal(m.hp,0);
  for(const u of normal)assert.ok(u.hp>0,'los monstruos normales siguen vivos');
});
test('pulir siempre mejora el modificador elegido',async()=>{
  const E=await import('./engine.js');
  const s=battle('guardia');
  const player=s.players[0];
  for(let i=0;i<40;i++){
    const item=rollItem(s,Math.random,{gear:true,ilvl:20});
    if(!E.polishable(item).length)continue;
    const before=item.affixes.map(m=>m.value).reduce((a,b)=>a+b,0);
    Object.assign(s,{phase:'forge',ready:[]});player.gold=99999;player.bag=[item];
    act(s,player.id,{type:'forge',item:item.id,mode:'polish'});
    const after=item.affixes.map(m=>m.value).reduce((a,b)=>a+b,0);
    assert.ok(after>before,'sube el total de los modificadores');
  }
});
test('el escudo absorbe el daño antes que la vida',()=>{
  const s=battle('mistico');
  const hero=s.units.find(u=>!u.enemy),foe=s.units.find(u=>u.enemy);
  hero.effects.shield={value:8,turns:2};
  const hp=hero.hp;
  hit(s,foe,hero,5,'damage',false,'fire');
  assert.equal(hero.hp,hp,'5 de daño se lo come el escudo');
  assert.equal(hero.effects.shield.value,3);
  hit(s,foe,hero,5,'damage',false,'fire');
  assert.equal(hero.effects.shield,undefined,'el escudo se rompe');
  assert.equal(hero.hp,hp-2);
});
test('golpes de arma con elemento: restan armadura y aplican la debilidad del elemento',()=>{
  const s=battle('tirador');
  const hero=s.units.find(u=>!u.enemy),foe=s.units.find(u=>u.enemy);
  hero.stats={...hero.stats,fire:0,physical:0};
  const detonadora=classes.tirador.skills.find(k=>k[0]==='Detonadora');
  foe.stats.ward=0;foe.resist={};
  const base=damagePreview(hero,foe,detonadora).normal;
  foe.stats.ward=4;foe.resist={fire:-25};
  assert.deepEqual(damagePreview(hero,foe,detonadora).normal,base.map(v=>Math.max(1,Math.round(v*1.25)-2)));
});
test('lo comprado para una ranura vacía se equipa solo',()=>{
  const s=battle('guardia');
  const p=s.players[0];
  const gear=rollItem(s,Math.random,{gear:true,ilvl:3});
  const key=gear.slot==='ring'?'ring':gear.slot;
  delete p.equipment[key];if(gear.slot==='ring')delete p.equipment.ring2;
  Object.assign(s,{phase:'shop',stock:[{...gear,price:1}]});p.gold=10;p.bag=[];
  act(s,p.id,{type:'buy',item:gear.id});
  assert.equal(p.equipment[key]?.id,gear.id);
  assert.equal(p.bag.length,0);
  // Si la ranura está ocupada, va a la mochila.
  const other=rollItem(s,Math.random,{gear:true,ilvl:3,slot:gear.slot});
  s.stock=[{...other,slot:gear.slot,price:1}];
  if(gear.slot==='ring')p.equipment.ring2=gear;
  act(s,p.id,{type:'buy',item:other.id});
  assert.equal(p.bag.length,1);
});

test('colores de equipo: solo con más de un jugador; en solitario, aspecto por defecto',()=>{
  const solo=battle('mago');
  assert.equal(teamTint(solo,solo.units.find(u=>!u.enemy)),null);
  const duo=battle('mago','guardia');
  const [h1,h2]=duo.units.filter(u=>!u.enemy);
  assert.ok(teamTint(duo,h1)&&teamTint(duo,h2));
  assert.notEqual(teamTint(duo,h1).id,teamTint(duo,h2).id);
  assert.equal(teamTint(duo,duo.units.find(u=>u.enemy)),null);
});
test('las pérdidas de PM se acumulan',()=>{
  const s=battle('tirador');
  const foe=s.units.find(u=>u.enemy);
  _test.drainMp(s,foe,2,1);_test.drainMp(s,foe,1,1);
  assert.equal(foe.effects.slow.value,3,'−2 y −1 = −3 PM');
});

/** Tira muchos objetos de equipo y devuelve las armas. */
function rollWeapons(s,n=400){
  let value=7;const rand=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};
  return Array.from({length:n},()=>rollItem(s,rand,{gear:true})).filter(item=>item.slot==='weapon');
}
test('en solitario solo caen armas de la clase del jugador',()=>{
  const s=create();join(s,'p0','Uno','mistico');act(s,'p0',{type:'start'},rng);
  const weapons=rollWeapons(s);
  assert.ok(weapons.length>10);
  for(const w of weapons){assert.equal(w.weaponClass,'mistico');assert.ok(w.base.startsWith('Maza de '));}
});
test('en grupo solo caen armas de las clases presentes',()=>{
  const s=create();join(s,'p0','Uno','guardia');join(s,'p1','Dos','sombra');act(s,'p0',{type:'start'},rng);
  const seen=new Set(rollWeapons(s).map(w=>w.weaponClass));
  assert.deepEqual([...seen].sort(),['guardia','sombra']);
});
test('un arma ajena no se equipa; al darla se convierte en el arma de quien la recibe',()=>{
  const s=create();join(s,'p0','Uno','mago');join(s,'p1','Dos','tirador');act(s,'p0',{type:'start'},rng);
  const p0=s.players[0];
  const bow=rollWeapons(s).find(w=>w.weaponClass==='tirador');
  p0.bag.push(bow);
  assert.throws(()=>act(s,'p0',{type:'equip',item:bow.id},rng),/otra clase/);
  const staff=rollWeapons(s).find(w=>w.weaponClass==='mago'&&w.grade!==2);
  p0.bag.push(staff);
  const material=staff.material,affixes=JSON.stringify(staff.affixes);
  act(s,'p0',{type:'give',to:'p1',item:staff.id},rng);
  assert.equal(staff.weaponClass,'tirador');
  assert.equal(staff.base,'Arco de '+material);
  assert.ok(staff.name.startsWith('Arco de '));
  assert.equal(JSON.stringify(staff.affixes),affixes);
  act(s,'p1',{type:'equip',item:staff.id},rng);
  assert.equal(s.players[1].equipment.weapon.id,staff.id);
});
test('los nombres llevan el material de su rareza',()=>{
  assert.equal(gearBase('helmet',1),'Yelmo de bronce');
  assert.equal(gearBase('ring',2),'Anillo de plata');
  assert.equal(gearBase('weapon',0,'tirador'),'Arco de madera');
  assert.equal(gearBase('weapon',3,'guardia'),'Lanza de acero');
  assert.equal(gearBase('armor',0),'Coraza de cuero');
  const s=create();join(s,'p0','Uno','mago');act(s,'p0',{type:'start'},rng);
  let value=3;const rand=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};
  for(let i=0;i<200;i++){
    const item=rollItem(s,rand,{gear:true});
    const set=item.slot==='weapon'?'weapon':['ring','amulet'].includes(item.slot)?'jewel':'armor';
    assert.equal(item.material,materials[set][item.grade]);
    assert.ok(item.base.endsWith(' de '+item.material));
    if(item.grade!==2){
      const prefix=item.affixes.find(m=>m.type==='prefix');
      assert.equal(item.name,item.base+(prefix?' '+prefix.label.toLowerCase():''));   // sin sufijo
    }
  }
});
test('los objetos antiguos se convierten y el arma pasa a la clase de quien la lleva',()=>{
  const s=create();join(s,'p0','Uno','guardia');act(s,'p0',{type:'start'},rng);
  const p=s.players[0];
  p.equipment.weapon={id:900,kind:'gear',slot:'weapon',base:'Arco de tejo',name:'Arco de tejo afilado',grade:0,affixes:[],stats:{},runes:[]};
  p.bag.push({id:901,kind:'gear',slot:'ring',base:'Sello de cobre',name:'Sello de cobre del zorro',grade:1,affixes:[],stats:{},runes:[]});
  delete s.gearVersion;
  assert.throws(()=>act(s,'p0',{type:'unequip',slot:'helmet'},rng));   // cualquier acción dispara la conversión
  const spear=p.equipment.weapon,ring=p.bag.find(i=>i.id===901);
  assert.equal(spear.weaponClass,'guardia');assert.equal(spear.base,'Lanza de madera');assert.equal(spear.name,'Lanza de madera');
  assert.equal(ring.base,'Anillo de cobre');assert.equal(ring.name,'Anillo de cobre');
});

test('en la tienda se puede vender una pieza equipada',()=>{
  const s=create();join(s,'p0','Uno','guardia');act(s,'p0',{type:'start'},rng);
  const p=s.players[0];
  const helmet=rollItem(s,rng,{gear:true});
  helmet.slot='helmet';p.equipment.helmet=helmet;
  assert.throws(()=>act(s,'p0',{type:'sell',slot:'helmet'},rng));   // fuera de la tienda, no
  s.phase='shop';s.ready=[];
  const gold=p.gold;
  act(s,'p0',{type:'sell',slot:'helmet'},rng);
  assert.equal(p.equipment.helmet,undefined);
  assert.equal(p.gold,gold+sellValue(helmet));
});

test('Ninja: kit nuevo, combo, sangrado, invisibilidad y las 15 habilidades',()=>{
  const names=classes.sombra.skills.map(k=>k[0]);
  assert.equal(names.length,15);
  assert.deepEqual(names.slice(0,3),['Viscerar','Capa de invisibilidad','Paso Kinkou'],'las tres de inicio');
  const idx=name=>names.indexOf(name);
  const setup=()=>{
    const s=battle('sombra');
    s.walls=[];s.water=[];s.traps=[];
    const n=s.units.find(u=>!u.enemy);
    n.skillRanks=names.map(()=>1);
    // Siempre al menos dos enemigos (para rebotes y áreas).
    const first=s.units.find(u=>u.enemy);
    if(s.units.filter(u=>u.enemy).length<2)s.units.push({...structuredClone(first),id:'extra-foe'});
    const foes=s.units.filter(u=>u.enemy);
    for(const f of foes){f.pos=-99;f.hp=f.max=300;f.stats.ward=0;f.resist={};f.boss=false;}
    s.turn=s.units.indexOf(n);s.ap=20;s.mp=3;s.casts={};
    n.pos=4*s.width+8;n.stats.physical=0;n.stats.critical=-100;
    return {s,n,foes,w:s.width};
  };
  const cast=(s,n,name,pos,r=()=>.5)=>act(s,n.id,{type:'skill',skill:idx(name),pos},r);
  // Concentración +2 y Paso Kinkou +3 de combo, con tope de 5.
  {const {s,n}=setup();
    cast(s,n,'Concentración',n.pos);
    assert.equal(comboOf(n),2);
    cast(s,n,'Paso Kinkou',n.pos-3);
    assert.equal(n.pos,4*s.width+5,'se teletransporta a la casilla');
    assert.equal(comboOf(n),5);
    assert.throws(()=>cast(s,n,'Concentración',n.pos),'1 vez por turno');}
  // Paso Kinkou sobre una unidad: aterriza pegado a ella.
  {const {s,n,foes}=setup();
    foes[0].pos=n.pos-4;
    cast(s,n,'Paso Kinkou',foes[0].pos);
    assert.equal(n.pos,foes[0].pos+1);}
  // Viscerar: +3 por punto de combo y los gasta; deja sangrado.
  {const {s,n,foes}=setup();
    foes[0].pos=n.pos-1;
    cast(s,n,'Viscerar',foes[0].pos);
    const plain=300-foes[0].hp;
    assert.equal(plain,5,'4-6 con la tirada media');
    assert.equal(foes[0].effects.bleed.value,bleedValue(n));
    n.effects.combo={value:5,turns:999};
    foes[0].hp=300;
    cast(s,n,'Viscerar',foes[0].pos);
    assert.equal(300-foes[0].hp,5+15);
    assert.equal(comboOf(n),0,'gasta el combo');}
  // Sangrado: daño al empezar el turno de la víctima, sin armadura.
  {const {s,foes}=setup();
    const f=foes[0];f.pos=10;f.stats.ward=8;f.effects.bleed={value:3,turns:2};
    s.turn=s.units.indexOf(f);_test.beginTurn(s);
    assert.equal(f.hp,297);}
  // Raikiri: 2-4 + 2,4 por punto (3 sin combo, 15 con 5) y gasta el combo.
  {const {s,n,foes}=setup();
    foes[0].pos=n.pos+1;n.effects.combo={value:5,turns:999};
    cast(s,n,'Raikiri',foes[0].pos);
    assert.equal(300-foes[0].hp,15);
    assert.equal(comboOf(n),0);}
  // Dagazo: escala con el combo pero no lo gasta; envenena y hace sangrar.
  {const {s,n,foes}=setup();
    foes[0].pos=n.pos+1;n.effects.combo={value:4,turns:999};
    cast(s,n,'Dagazo',foes[0].pos);
    assert.equal(300-foes[0].hp,3+4);
    assert.equal(comboOf(n),4);
    assert.ok(foes[0].effects.poison&&foes[0].effects.bleed);}
  // Capa: invisible (los enemigos no la eligen) y +2 PM; se rompe al hacer daño directo.
  {const {s,n,foes}=setup();
    cast(s,n,'Capa de invisibilidad',n.pos);
    assert.equal(s.mp,5);
    assert.ok(hiddenUnit(s,n));
    foes[0].pos=n.pos-1;
    cast(s,n,'Viscerar',foes[0].pos);
    assert.ok(!hiddenUnit(s,n),'se hace visible al atacar');}
  // Mientras es invisible, un enemigo pegado no le ataca.
  {const {s,n,foes}=setup();
    cast(s,n,'Capa de invisibilidad',n.pos);
    const f=foes[0];f.pos=n.pos+1;f.hp=300;
    const hp=n.hp;
    act(s,n.id,{type:'end'},rng);
    for(let i=0;i<40&&s.units[s.turn]!==n&&s.phase==='combat';i++)timeout(s);
    assert.equal(n.hp,hp,'nadie le pega');}
  // Shuriken a distancia con sangrado.
  {const {s,n,foes}=setup();
    foes[0].pos=n.pos-6;
    cast(s,n,'Shuriken',foes[0].pos);
    assert.equal(300-foes[0].hp,6);
    assert.ok(foes[0].effects.bleed);}
  // Danza de las hojas: todo a ≤2 casillas; si mata, devuelve 3 PA (una vez).
  {const {s,n,foes,w}=setup();
    foes[0].pos=n.pos+1;foes[0].hp=1;
    foes[1].pos=n.pos+2*w;
    s.ap=4;
    cast(s,n,'Danza de las hojas',n.pos);
    assert.equal(foes[0].hp,0);
    assert.equal(s.ap,3,'4 − 4 + 3');
    assert.equal(300-foes[1].hp,Math.floor(5*.6),'a 2 casillas, 60 %');}
  // Kunai voltaico: rebota a los enemigos a ≤2 del objetivo con la mitad del daño.
  {const {s,n,foes,w}=setup();
    foes[0].pos=n.pos-4;foes[1].pos=foes[0].pos-w;
    cast(s,n,'Kunai voltaico',foes[0].pos);
    assert.equal(300-foes[0].hp,4);
    assert.equal(300-foes[1].hp,2);}
  // Impacto Trueno: en línea, atraviesa y daña; la 2.ª vez del turno es gratis; recarga al acabar el turno.
  {const {s,n,foes}=setup();
    foes[0].pos=n.pos-2;
    const k=idx('Impacto Trueno'),skill=skillFor(n,k);
    s.ap=3;
    cast(s,n,'Impacto Trueno',n.pos-4);
    assert.equal(n.pos,4*s.width+4);
    assert.ok(foes[0].hp<300,'daña al que cruza');
    assert.equal(s.ap,0);
    assert.equal(skillCost(s,n,skill),0);
    cast(s,n,'Impacto Trueno',n.pos+3);
    assert.equal(castsLeft(s,n,skill),0);
    act(s,n.id,{type:'end'},rng);
    assert.ok(n.cooldowns['Impacto Trueno']>0,'recarga tras el turno');}
  // Desarme: −40 % de daño hasta el próximo turno del Ninja.
  {const {s,n,foes}=setup();
    foes[0].pos=n.pos+1;
    cast(s,n,'Desarme',foes[0].pos);
    assert.equal(foes[0].effects.feeble.value,40);}
  // Golpe mortal: +75 % a la mitad de vida o menos.
  {const {s,n,foes}=setup();
    foes[0].pos=n.pos+1;
    cast(s,n,'Golpe mortal',foes[0].pos);
    assert.equal(300-foes[0].hp,7);
    foes[0].hp=150;
    cast(s,n,'Golpe mortal',foes[0].pos);
    assert.equal(150-foes[0].hp,Math.floor(7*1.75));}
  // Golpe de gracia: ejecuta al 15 % (jefes, 10 %).
  {const {s,n,foes}=setup();
    foes[0].pos=n.pos+1;foes[0].hp=50;foes[0].max=300;
    cast(s,n,'Golpe de gracia',foes[0].pos);
    assert.equal(foes[0].hp,0,'50−5=45 ≤ 15 % de 300');}
  {const {s,n,foes}=setup();
    foes[0].pos=n.pos+1;foes[0].hp=50;foes[0].max=300;foes[0].boss=true;
    cast(s,n,'Golpe de gracia',foes[0].pos);
    assert.equal(foes[0].hp,45,'al jefe no: 45 > 10 %');}
  // Bomba de humo: los héroes dentro son invisibles hasta el próximo turno del Ninja; los enemigos no.
  {const {s,n,foes}=setup();
    foes[0].pos=n.pos+1;
    cast(s,n,'Bomba de humo',n.pos);
    assert.ok(hiddenUnit(s,n));
    assert.ok(!hiddenUnit(s,foes[0]));}
  // Huida magistral: si mata, invisible y +2 PM.
  {const {s,n,foes}=setup();
    foes[0].pos=n.pos+1;foes[0].hp=3;
    cast(s,n,'Huida magistral',foes[0].pos);
    assert.equal(foes[0].hp,0);
    assert.ok(n.effects.invisible);
    assert.equal(s.mp,5);}
});

test('Detonadora: al estallar no daña a los héroes cercanos',()=>{
  const s=battle('tirador','guardia');
  s.walls=[];s.water=[];s.traps=[];
  const [archer,valk]=s.units.filter(u=>!u.enemy);
  const foe=s.units.find(u=>u.enemy);
  const k=classes.tirador.skills.findIndex(x=>x[0]==='Detonadora');
  archer.skillRanks[k]=1;
  s.turn=s.units.indexOf(archer);s.ap=6;
  archer.pos=30;foe.pos=31;valk.pos=32;foe.hp=foe.max=200;
  foe.skills=[];foe.damage=0;                 // que el enemigo no ataque: solo cuenta la explosión
  const before=[archer.hp,valk.hp];
  act(s,archer.id,{type:'skill',skill:k,pos:foe.pos},rng);
  assert.ok(foe.effects.detonate);
  _test.detonate?.(s,foe);
  for(let i=0;i<20&&foe.effects.detonate;i++)timeout(s);
  assert.deepEqual([archer.hp,valk.hp],before);
});

test('los PM del enemigo en su turno coinciden con la previsualización (turnMp)',()=>{
  const s=battle('tirador');
  const foe=s.units.find(u=>u.enemy);
  foe.effects.slow={value:3,turns:2};
  s.turn=s.units.indexOf(foe);
  _test.beginTurn(s);
  assert.equal(s.mp,turnMp(foe));
  assert.equal(s.mp,Math.max(0,(foe.range>1?3:4)+(foe.stats.movement||0)-3));
});

test('Mago: kit nuevo (14), iniciales, carga mágica, chispa, rayo en cadena, invierno, tormenta y tierra quemada',()=>{
  const names=classes.mago.skills.map(k=>k[0]);
  assert.equal(names.length,14);
  assert.deepEqual(names.slice(0,3),['Témpano','Chispa','Llamilla'],'una básica de cada elemento');
  const idx=name=>names.indexOf(name);
  const setup=()=>{
    const s=battle('mago');
    s.walls=[];s.water=[];s.traps=[];
    const m=s.units.find(u=>!u.enemy);
    m.skillRanks=names.map(()=>1);
    const first=s.units.find(u=>u.enemy);
    while(s.units.filter(u=>u.enemy).length<3)s.units.push({...structuredClone(first),id:'extra'+s.units.length});
    const foes=s.units.filter(u=>u.enemy);
    for(const f of foes){f.pos=-99;f.hp=f.max=300;f.stats.ward=0;f.resist={};f.boss=false;f.effects={};}
    s.turn=s.units.indexOf(m);s.ap=30;s.mp=3;s.casts={};
    m.pos=4*s.width+8;m.stats.magic=0;m.stats.fire=0;m.stats.ice=0;m.stats.lightning=0;m.stats.critical=-100;m.passives=[];
    return {s,m,foes,w:s.width};
  };
  const cast=(s,m,name,pos,r=()=>.5)=>act(s,m.id,{type:'skill',skill:idx(name),pos},r);
  // Chispa: electrifica; el siguiente golpe del Mago a ese enemigo hace +20 % y lo gasta.
  {const {s,m,foes}=setup();
    foes[0].pos=m.pos-3;
    cast(s,m,'Chispa',foes[0].pos);
    assert.ok(foes[0].effects.shock);
    const hp=foes[0].hp;
    cast(s,m,'Trueno',foes[0].pos);
    assert.equal(hp-foes[0].hp,Math.floor(7*1.2));
    assert.ok(!foes[0].effects.shock);}
  // Carga mágica: +15 % por carga (máx. 3) a la siguiente habilidad con daño; luego se pierde. Recarga al acabar el turno.
  {const {s,m,foes}=setup();
    foes[0].pos=m.pos-3;
    for(let i=0;i<3;i++)cast(s,m,'Carga mágica',m.pos);
    assert.equal(m.effects.arcane.value,3);
    assert.throws(()=>cast(s,m,'Carga mágica',m.pos));
    cast(s,m,'Trueno',foes[0].pos);
    assert.equal(300-foes[0].hp,Math.floor(7*1.45));
    assert.ok(!m.effects.arcane);
    act(s,m.id,{type:'end'},rng);
    assert.ok(m.cooldowns['Carga mágica']>0);}
  // Rayo en cadena: 2 saltos a ≤3 del anterior, −25 % cada salto.
  {const {s,m,foes,w}=setup();
    foes[0].pos=m.pos-4;foes[1].pos=foes[0].pos-2;foes[2].pos=foes[1].pos-3*w;
    cast(s,m,'Rayo en cadena',foes[0].pos);
    const [a,b,c]=foes.map(f=>300-f.hp);
    assert.equal(a,6,'2-9 con tirada media');
    assert.ok(b<a&&b>0&&c<b&&c>0,'cada salto pega menos: '+[a,b,c]);}
  // Tormenta: a todos los enemigos un % de su vida máxima (jefes, la mitad). Invierno gélido repite al empezar su turno.
  {const {s,m,foes}=setup();
    foes.forEach((f,i)=>f.pos=10+i*2);foes[2].boss=true;
    cast(s,m,'Tormenta',m.pos);
    assert.equal(300-foes[0].hp,18,'6 % (tirada media de 4-8 %)');
    assert.equal(300-foes[2].hp,9,'jefe: la mitad');}
  // Escalan con la media del % mágico y el de su elemento: +30 % mágico y +70 % rayo → ×1,5.
  {const {s,m,foes}=setup();
    foes.forEach((f,i)=>f.pos=10+i*2);m.stats.magic=30;m.stats.lightning=70;
    cast(s,m,'Tormenta',m.pos);
    assert.equal(300-foes[0].hp,27,'6 % de 300 × 1,5');}
  {const {s,m,foes}=setup();
    foes.forEach((f,i)=>f.pos=10+i*2);
    cast(s,m,'Invierno gélido',m.pos);
    assert.equal(300-foes[0].hp,12);
    s.turn=s.units.indexOf(foes[0]);_test.beginTurn(s);
    assert.equal(300-foes[0].hp,24,'segundo golpe al empezar su turno');}
  // Tierra quemada: daño al caer y suelo ardiendo: quien empiece su turno o entre ahí, arde.
  {const {s,m,foes}=setup();
    const center=m.pos-4;foes[0].pos=center;
    cast(s,m,'Tierra quemada',center);
    assert.ok(foes[0].hp<300);
    delete foes[0].effects.burn;
    s.turn=s.units.indexOf(foes[0]);_test.beginTurn(s);
    assert.ok(foes[0].effects.burn,'empieza su turno en el fuego');}
  // Témpano: 30 % de quitar 1 PM.
  {const {s,m,foes}=setup();
    foes[0].pos=m.pos-5;
    cast(s,m,'Témpano',foes[0].pos,()=>.1);
    assert.equal(foes[0].effects.slow?.value,1);}
});

test('turnos intercalados: héroe, enemigo, héroe, enemigo… empezando por el bando con más iniciativa',()=>{
  const H=(id,i)=>({id,initiative:i,enemy:false}),F=(id,i)=>({id,initiative:i,enemy:true});
  assert.deepEqual(turnOrder([H('a',10),H('b',15)],[F('x',7),F('y',12),F('z',5)]).map(u=>u.id),['b','y','a','x','z']);
  assert.deepEqual(turnOrder([H('a',10)],[F('x',18),F('y',6)]).map(u=>u.id),['x','a','y'],'empieza el enemigo más rápido');
  assert.deepEqual(turnOrder([H('a',10),H('b',9),H('c',8)],[F('x',10)]).map(u=>u.id),['a','x','b','c'],'empate: héroes');
  const s=battle('guardia','tirador');
  const sides=s.units.map(u=>!!u.enemy);
  for(let i=1;i<Math.min(4,sides.length);i++)assert.notEqual(sides[i],sides[i-1],'se alternan los bandos');
});

test('el Rey Osario ya no gana armadura por sus invocaciones',()=>{
  const s=battle('guardia');
  const boss=s.units.find(u=>u.enemy);
  Object.assign(boss,{boss:true,look:'skeletonking',name:'Rey Osario',damage:10,cycle:0,hp:500,max:500});
  boss.stats.ward=4;
  _test.summon(s,boss,'skeleton',2);
  s.turn=s.units.indexOf(boss);
  for(let i=0;i<6&&s.phase==='combat';i++)timeout(s);
  assert.equal(boss.stats.ward,4);
});

test('iconos pintados: cada habilidad de Valkyria, Arquero, Ninja y Mago tiene su PNG en tiles/icons', async()=>{
  const {existsSync}=await import('node:fs');
  const slug=n=>n.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  for(const id of ['guardia','tirador','sombra','mago'])for(const [name] of classes[id].skills)
    assert.ok(existsSync(new URL(`./tiles/icons/${id}/${slug(name)}.png`,import.meta.url)),`${id}: falta el icono de «${name}»`);
  for(const {name} of Object.values(monsterSkills))
    assert.ok(existsSync(new URL(`./tiles/icons/enemigos/${slug(name)}.png`,import.meta.url)),`enemigos: falta el icono de «${name}»`);
});

test('Mejoras por nivel de las habilidades sin daño (rangos)',()=>{
  const at=(classId,name,rank)=>{
    const index=classes[classId].skills.findIndex(k=>k[0]===name);
    const ranks=classes[classId].skills.map(()=>1);ranks[index]=rank;
    return skillFor({classId,skillRanks:ranks},index);
  };
  const o=sk=>sk[8];
  // Ninguna de estas se queda igual al subir de nivel.
  for(const [classId,name] of [['guardia','En guardia!'],['guardia','Pies ligeros'],['guardia','Eclipse'],['guardia','Furia'],
    ['tirador','Ojo de águila'],['tirador','Expansión de dominio'],['mago','Carga mágica'],['mago','Invierno gélido'],['mago','Tormenta'],
    ['sombra','Capa de invisibilidad'],['sombra','Concentración'],['sombra','Desarme'],['sombra','Bomba de humo']])
    for(const r of [2,3])assert.notDeepEqual(at(classId,name,r),at(classId,name,r-1),name+' nivel '+r);
  assert.deepEqual([1,2,3].map(r=>o(at('guardia','Furia',r)).value),[20,25,30]);
  assert.deepEqual([1,2,3].map(r=>[at('guardia','Pies ligeros',r)[1],o(at('guardia','Pies ligeros',r)).value]),[[2,2],[1,2],[1,3]]);
  assert.deepEqual([1,2,3].map(r=>[o(at('guardia','Eclipse',r)).cooldown,o(at('guardia','Eclipse',r)).mpCost]),[[5,2],[4,2],[3,0]]);
  assert.deepEqual([1,2,3].map(r=>o(at('mago','Tormenta',r)).pct),[[4,8],[5,9],[6,10]]);
  assert.deepEqual([1,2,3].map(r=>at('sombra','Desarme',r)[2]),[1,1,2]);
  assert.deepEqual([1,2,3].map(r=>o(at('sombra','Bomba de humo',r)).size),[2,2,3]);
  assert.deepEqual([1,2,3].map(r=>o(at('sombra','Concentración',r)).casts),[1,1,2]);
  // La plantilla de la clase no cambia.
  assert.equal(o(classes.guardia.skills.find(k=>k[0]==='Furia')).value,20);
});

// ───────────── Cementerio (docs/actos.md §3) ─────────────
/** Prepara un duelo: un héroe y un enemigo de la especie dada, en la fila 3, y da el turno al enemigo. */
function graveyardDuel(look,{gap=1,classes:kinds=['guardia']}={}){
  const s=battle(...kinds);
  s.walls=[];s.traps=[];s.water=[];
  const heroes=s.units.filter(u=>!u.enemy);
  const foes=s.units.filter(u=>u.enemy);
  const foe=foes[0];
  for(const other of foes.slice(1))other.hp=0;
  const row=3*s.width;
  heroes.forEach((h,i)=>{h.pos=row+6+i*s.width;});
  foe.look=look;foe.pos=row+6-gap;foe.cd=0;foe.range=monsterTraits[look]?.range||1;
  return {s,hero:heroes[0],foe,heroes};
}
function foeTurn(s,foe){s.turn=s.units.indexOf(foe);_test.beginTurn(s);timeout(s);if(s.enemyPlan===foe.id)timeout(s);}
test('zombi: Mordisco infecto pudre las curas y al morir deja una nube que envenena',()=>{
  const {s,hero,foe}=graveyardDuel('zombie');
  foeTurn(s,foe);
  assert.ok(hero.effects.rot,'queda podrido');
  // Con podredumbre, el robo de vida de una habilidad cura la mitad.
  hero.hp=10;foe.hp=1;foe.max=40;foe.stats.ward=0;
  hit(s,hero,foe,50);
  assert.equal(foe.hp,0);
  assert.deepEqual(s.rotClouds[0].cells,[foe.pos]);
  _test.move(s,hero,[foe.pos],false);
  assert.ok(hero.effects.poison,'la nube envenena al pisarla');
  for(let i=0;i<10&&s.rotClouds.length;i++)_test.beginTurn(s);
  assert.equal(s.rotClouds.length,0,'la nube dura una ronda');
});
test('necrófago: salta junto al héroe más herido y se da un festín si está por debajo de la mitad',()=>{
  const {s,heroes,foe}=graveyardDuel('ghoul',{gap:4,classes:['guardia','tirador']});
  const weak=heroes[1];weak.hp=Math.floor(weak.max/3);
  foe.hp=5;foe.max=40;
  foeTurn(s,foe);
  assert.equal(distance(s,foe.pos,weak.pos),1,'cae junto al más débil');
  assert.ok(foe.hp>5,'se cura con el festín');
});
test('espectro: atraviesa obstáculos, resiste lo físico y su Lamento quita PM a los pegados',()=>{
  const {s,heroes,foe}=graveyardDuel('wraith',{gap:3,classes:['guardia','tirador']});
  // Atraviesa un muro entero (y a otra unidad), pero no acaba encima.
  s.walls=[foe.pos+1,foe.pos+1-s.width,foe.pos+1+s.width];
  const route=paths(s,foe,3);
  assert.ok(route.has(foe.pos+2),'cruza el muro');
  assert.ok(!route.has(foe.pos+1),'no se para en el muro');
  assert.equal(monsterTraits.wraith.resist.physical,50);
  s.walls=[];
  foeTurn(s,foe);
  assert.ok(heroes.every(h=>h.effects.slow?.value>=1),'−1 PM al objetivo y a su vecino');
});
test('cuervo: Ojos fuera quita alcance y Bandada llama a otro cuervo',()=>{
  const {s,hero,foe}=graveyardDuel('crow',{gap:2,classes:['tirador']});
  const before=s.units.filter(u=>u.look==='crow'&&u.hp>0).length;
  foeTurn(s,foe);
  assert.equal(s.units.filter(u=>u.look==='crow'&&u.hp>0).length,before+1);
  assert.equal(hero.effects.peck?.value,1);
  const bow=[...classes.tirador.skills[0]];bow[2]=4;
  const far=hero.pos-4;
  s.walls=[];s.turn=s.units.indexOf(hero);s.ap=6;
  assert.equal(hasRange(s,hero,far,bow),false,'a su alcance máximo ya no llega');
  assert.equal(hasRange(s,hero,far+1,bow),true);
});
test('Sepulturero: exhuma zombis de las tumbas abiertas cada 5 turnos, entierra a un héroe y se acoraza junto a una tumba',()=>{
  const {s,hero,foe:boss}=graveyardDuel('gravedigger',{gap:2});
  boss.boss=true;boss.cycle=0;
  s.water=[boss.pos-2*s.width];
  foeTurn(s,boss);
  const zombies=s.units.filter(u=>u.look==='zombie'&&u.minion===boss.id&&u.hp>0);
  assert.equal(zombies.length,2);
  assert.ok(zombies.some(z=>distance(s,z.pos,s.water[0])<=1),'salen de la tumba abierta');
  // Con zombis vivos no exhuma, ni aunque toque.
  boss.cycle=5;foeTurn(s,boss);
  assert.equal(s.units.filter(u=>u.look==='zombie'&&u.minion===boss.id&&u.hp>0).length,2);
  for(const z of zombies)z.hp=0;
  boss.cycle=2;boss.pos=hero.pos-2;
  foeTurn(s,boss);
  assert.ok(hero.effects.buried);
  assert.equal(turnMp(hero),0,'enterrado no se mueve');
  s.water=[boss.pos-s.width];
  s.turn=s.units.indexOf(boss);_test.beginTurn(s);
  assert.equal(boss.effects.graveWard?.value,4,'junto a una tumba abierta');
});
test('esqueleto: recupera un poco de vida al empezar su turno',()=>{
  const {s,foe}=graveyardDuel('skeleton',{gap:4});
  foe.regen=monsterTraits.skeleton.regen;foe.max=50;foe.hp=20;
  s.turn=s.units.indexOf(foe);_test.beginTurn(s);
  assert.equal(foe.hp,23);
});
test('los enemigos no cruzan a sus aliados: rodean por casillas libres y buscan al héroe invisible',()=>{
  const {s,hero,foe}=graveyardDuel('zombie',{gap:6});
  // Galería de dos filas: un aliado tapa el camino recto, así que baja a la otra fila y sigue avanzando.
  const tall=s.height;s.height=2;const row=0,w=s.width;
  foe.pos=row+2;hero.pos=row+10;
  const ally={...structuredClone(foe),id:'ally',hp:10,pos:row+3};s.units.push(ally);
  s.mp=3;
  const plan=planEnemy(s,foe,[hero]);
  assert.ok(!plan.includes(ally.pos),'no pasa por encima del aliado');
  assert.ok(distance(s,plan.at(-1),hero.pos)<distance(s,foe.pos,hero.pos),'se acerca rodeándolo');
  // Si el aliado cierra el único paso (una sola fila), se queda donde está.
  s.height=1;assert.deepEqual(planEnemy(s,foe,[hero]),[]);
  s.height=tall;ally.hp=0;
  // Invisible: va a la última casilla donde lo vio.
  s.height=tall;ally.hp=0;
  s.lastSeen={[hero.id]:row+8};
  hero.effects.invisible={value:1,turns:2};
  s.turn=s.units.indexOf(foe);_test.beginTurn(s);
  s.lastSeen={[hero.id]:row+8};
  const before=distance(s,foe.pos,row+8);
  timeout(s);if(s.enemyPlan===foe.id)timeout(s);
  assert.ok(distance(s,foe.pos,row+8)<before,'se acerca a donde lo vio');
});
test('Plañidera: el Lamento fúnebre quita PM a todo el grupo y la Posesión levanta a un caído',()=>{
  const {s,heroes,foe:boss}=graveyardDuel('mourner',{gap:3,classes:['guardia','tirador']});
  boss.boss=true;boss.cycle=0;
  foeTurn(s,boss);
  assert.ok(heroes.every(h=>h.effects.slow?.value>=1));
  const corpse=s.units.find(u=>u.enemy&&u!==boss);
  corpse.hp=0;corpse.look='skeleton';corpse.pos=boss.pos-s.width;
  boss.cycle=1;
  foeTurn(s,boss);
  assert.ok(corpse.possessed);
  assert.ok(s.units.some(u=>u.look==='skeleton'&&u.hp>0&&u.minion===boss.id));
});
// ───────────── Cripta (Acto 2): enemigos y jefes nuevos ─────────────
test('arquero esqueleto: Lluvia de huesos también golpea a los pegados al objetivo',()=>{
  const {s,heroes,foe}=graveyardDuel('skelarcher',{gap:3,classes:['guardia','guardia']});
  for(const h of heroes){h.hp=h.max=200;h.stats.ward=0;}
  foeTurn(s,foe);
  assert.ok(heroes.every(h=>h.hp<200),'los dos reciben daño');
  assert.equal(foe.cd,monsterSkills.skelarcher.cd);
});
test('nigromante: Alzar muertos levanta un esqueleto donde cayó un enemigo (como mucho 2)',()=>{
  const {s,foe}=graveyardDuel('necro',{gap:3});
  const dead=[{...structuredClone(foe),id:'caido',look:'skeleton',hp:0,pos:foe.pos-1}];
  s.units.push(dead[0]);
  s.turn=s.units.indexOf(foe);_test.beginTurn(s);
  for(let i=0;i<4&&s.units[s.turn]===foe;i++)timeout(s);
  const raised=s.units.filter(u=>u.hp>0&&u.minion===foe.id);
  assert.equal(raised.length,1);
  assert.equal(raised[0].look,'skeleton');
  assert.ok(dead[0].possessed,'ese cuerpo ya no se levanta otra vez');
});
test('limo: al morir se parte en dos limos pequeños que no se vuelven a partir',()=>{
  const {s,hero,foe}=graveyardDuel('slime',{gap:3});
  foe.max=40;foe.hp=1;foe.stats.ward=0;foe.resist={};
  hit(s,hero,foe,50);
  const small=s.units.filter(u=>u.hp>0&&u.look==='slimelet');
  assert.equal(small.length,2);
  assert.equal(small[0].max,14);
  small[0].resist={};small[0].stats.ward=0;
  hit(s,hero,small[0],99);
  assert.equal(s.units.filter(u=>u.hp>0&&u.look==='slimelet').length,1);
});
test('calavera: Flotar cruza líquidos (sin pararse en ellos) y no activa trampas',()=>{
  const {s,foe}=graveyardDuel('skull',{gap:4});
  s.water=[foe.pos+1];
  const routes=paths(s,foe,3);
  assert.ok(routes.has(foe.pos+2),'pasa por encima del líquido');
  assert.ok(!routes.has(foe.pos+1),'pero no se para en él');
  s.traps=[{pos:foe.pos-1,kind:'spikes'}];
  const before=foe.hp;s.mp=3;
  _test.move(s,foe,[foe.pos-1]);
  assert.equal(foe.hp,before);
});
test('murciélago: Chillido quita 1 PA en el próximo turno',()=>{
  const {s,hero,foe}=graveyardDuel('bat');
  foeTurn(s,foe);
  assert.ok(hero.effects.weak);
});
test('Rey del Umbral: el Sello marca una cruz y estalla en su siguiente turno',()=>{
  const {s,hero,foe:boss}=graveyardDuel('umbralking',{gap:3});
  boss.boss=true;boss.cycle=0;boss.range=4;hero.hp=hero.max=200;hero.stats.ward=0;hero.resist={};
  foeTurn(s,boss);
  const seal=s.glyphs.find(g=>g.kind==='seal');
  assert.ok(seal&&seal.warn&&seal.cells.includes(hero.pos));
  const before=hero.hp;
  boss.pos=hero.pos-6;                        // lejos: que no le pegue ni le encadene
  foeTurn(s,boss);
  assert.ok(!s.glyphs.some(g=>g.kind==='seal'),'el sello desaparece al estallar');
  assert.ok(hero.hp<before);
});
test('Rey Osario: Grito de huesos, los esqueletos invocados actúan justo después de él',()=>{
  const {s,foe:boss}=graveyardDuel('skeletonking',{gap:4});
  boss.boss=true;boss.cycle=0;
  s.turn=s.units.indexOf(boss);_test.beginTurn(s);timeout(s);
  const i=s.units.indexOf(boss);
  const minions=s.units.filter(u=>u.hp>0&&u.minion===boss.id);
  assert.equal(minions.length,2);
  assert.deepEqual(minions.map(m=>s.units.indexOf(m)).sort(),[i+1,i+2]);
});

test('Santuario arcano: plataformas y pasivos de su fauna',()=>{
  const s=create();join(s,'p0','A','mago');
  labCombat(s,{act:3,room:'normal',heroes:[{classId:'mago',level:20}],
    enemies:[{kind:'arcwraith'},{kind:'voidmage'},{kind:'crystalgolem'},{kind:'voideye'}],immortal:true},rng);
  assert.equal(s.biome,'arcane');
  assert.ok(s.voids.length>0,'el Santuario tiene vacío entre plataformas');
  // El vacío del Santuario no tapa la línea de visión.
  const gap=s.voids.find(p=>p%s.width>0&&p%s.width<s.width-1);
  assert.ok(lineOfSight(s,gap-1,gap+1));
  const [wraith,mage,golem,eye]=['arcwraith','voidmage','crystalgolem','voideye'].map(k=>s.units.find(u=>u.look===k));
  const hero=s.units.find(u=>!u.enemy);
  // Fase: el cuarto golpe se esquiva.
  wraith.resist={};
  const hp=[];for(let i=0;i<4;i++){const before=wraith.hp;hit(s,hero,wraith,5,'damage',false,'magic');hp.push(before-wraith.hp);}
  assert.deepEqual(hp.map(d=>d>0),[true,true,true,false]);
  // Escudo arcano: el primer golpe del turno, a la mitad.
  mage.resist={};mage.stats.ward=0;
  let before=mage.hp;hit(s,hero,mage,10,'damage',false,'physical');assert.equal(before-mage.hp,5);
  before=mage.hp;hit(s,hero,mage,10,'damage',false,'physical');assert.equal(before-mage.hp,10);
  // Refracción: devuelve el 25 % del daño mágico, no el físico.
  golem.resist={};golem.stats.ward=0;golem.hp=golem.max=999;
  const life=hero.hp;
  hit(s,hero,golem,20,'damage',false,'fire');
  assert.ok(hero.hp<life,'el fuego se refracta');
  const after=hero.hp;hit(s,hero,golem,20,'damage',false,'physical');assert.equal(hero.hp,after);
  // Ve lo oculto: el ojo ataca a un héroe invisible.
  assert.equal(monsterTraits.voideye.seeHidden,true);
});

test('El Archimago Caído: lluvia de estrellas y colapso sin partir el tablero',()=>{
  const s=create();join(s,'p0','A','guardia');
  labCombat(s,{act:3,room:'boss',heroes:[{classId:'guardia',level:20}],enemies:[{kind:'boss:archmage'}],immortal:true},rng);
  const boss=s.units.find(u=>u.look==='archmage');
  assert.equal(boss.name,'El Archimago Caído');
  // Fuerza turnos del jefe y comprueba las marcas y la caída de casillas.
  const run=()=>{s.turn=s.units.indexOf(boss);_test.beginTurn(s);timeout(s);};
  boss.cycle=1;run();
  assert.ok(s.glyphs.some(g=>g.kind==='meteor'),'marca la lluvia de estrellas');
  boss.hp=Math.floor(boss.max/3);
  const voids=s.voids.length;
  for(let i=0;i<4;i++){boss.cycle=0;run();}
  assert.ok(s.voids.length>voids,'caen casillas al vacío');
  // El tablero sigue de una pieza.
  const open=Array.from({length:s.width*s.height},(_,p)=>p).filter(p=>onBoard(s,p)&&!s.walls.includes(p)&&!s.water.includes(p));
  const seen=new Set([open[0]]);
  for(const p of seen)for(const n of [p-1,p+1,p-s.width,p+s.width])if(open.includes(n)&&distance(s,p,n)===1)seen.add(n);
  assert.equal(seen.size,open.length);
});

test('La Plañidera se acerca a los héroes en vez de mantenerse a 4 casillas',()=>{
  const s=create();join(s,'p0','A','guardia');
  labCombat(s,{act:1,room:'boss',heroes:[{classId:'guardia',level:10}],enemies:[{kind:'boss:mourner'}],immortal:true},rng);
  const boss=s.units.find(u=>u.look==='mourner'),hero=s.units.find(u=>!u.enemy);
  // Sala vacía: héroe y Plañidera en la misma fila, a 4 casillas.
  s.walls=[];s.water=[];s.traps=[];s.voids=[];s.units=[hero,boss];
  const row=Math.floor(s.height/2)*s.width;hero.pos=row+2;boss.pos=row+6;
  s.turn=1;s.mp=3;
  const plan=planEnemy(s,boss,[hero]);
  assert.ok(plan.length>0,'debe moverse');
  assert.ok(distance(s,plan.at(-1),hero.pos)<4,'termina más cerca del héroe');
});

test('mapas hechos a mano: 20 por acto (10 normales, 6 de élite y 4 de jefe), conectados',()=>{
  for(const act of [1,2,3]){
    const list=baseMaps.filter(m=>m.act===act);
    assert.equal(list.length,20);
    assert.deepEqual(['any','elite','boss'].map(r=>list.filter(m=>m.room===r).length),[10,6,4]);
    assert.ok(list.some(m=>m.room==='elite')&&list.some(m=>m.room==='boss'));
  }
  for(const m of baseMaps){
    assert.ok(m.width>=11&&m.width<=14&&m.height>=7&&m.height<=9,m.name+': tamaño '+m.width+'×'+m.height);
    assert.ok(m.heroSpawns.length>=4&&m.enemySpawns.length>=8,m.name+': puntos de aparición');
    assert.deepEqual(baseWarnings(m).filter(w=>/aisladas|transitables/.test(w)),[],m.name);
  }
  // Con la probabilidad al 100 %, una sala normal del acto 2 sale de la lista del acto 2.
  setBaseMapChance(1);
  try{
    const s=create();join(s,'p0','A','guardia');
    s.floor=actStart(2);                       // la siguiente sala es la segunda del acto 2
    _test.openFloor(s,rng);
    assert.match(s.customMap?.id||'',/^base2m/);
    assert.equal(s.biome,'crypt');
  }finally{setBaseMapChance(0);}
});

test('Vampirismo: un % de cada golpe, mínimo 1 PV',()=>{
  const s=battle('guardia');
  const a=s.units.find(u=>!u.enemy),f=s.units.find(u=>u.enemy);
  a.stats.leech=2;a.hp=10;f.hp=f.max=999;f.stats.ward=0;f.resist={};f.effects={};
  hit(s,a,f,10);assert.equal(a.hp,11,'10 de daño al 2 % → mínimo 1');
  a.stats.leech=10;hit(s,a,f,35);assert.equal(a.hp,15,'35 al 10 % → 3,5 → 4');
  a.hp=a.max;hit(s,a,f,10);assert.equal(a.hp,a.max,'con la vida llena no pasa del máximo');
});

test('las nubes de Carne podrida y los humos no pasan a la sala siguiente',()=>{
  let r=7;const seq=()=>{r=(r*16807)%2147483647;return r/2147483647;};
  const s=create();join(s,'p0','A','guardia');act(s,'p0',{type:'start'},seq);
  s.rotClouds=[{cells:[5],left:3,value:2}];s.smokes=[{owner:'x',cells:[6]}];
  s.phase='reward';s.picks=['p0'];act(s,'p0',{type:'next'},seq);
  for(let k=0;k<8&&s.phase!=='combat';k++){
    if(s.phase==='map'){const o=Math.max(0,s.vote.options.findIndex(id=>s.route.rows.flat().find(n=>n.id===id).kind==='combat'));act(s,'p0',{type:'vote',option:o},seq);}
    else if(s.phase==='event'&&s.event.picks)act(s,'p0',{type:'eventPick',choice:null},seq);
    else if(s.phase==='event')act(s,'p0',{type:'vote',option:s.vote.options.length-1},seq);
    else if(s.phase==='shop')act(s,'p0',{type:'ready'},seq);
  }
  assert.equal(s.phase,'combat');
  assert.deepEqual(s.rotClouds,[]);assert.deepEqual(s.smokes,[]);
});

// ───────────── Talentos (pasivas para cualquier héroe) ─────────────
const withTalents=(classId,ids)=>{
  const s=create();
  join(s,'a','Uno',classId,{loadouts:{[classId]:cleanLoadout(classId,{actives:defaultLoadout(classId).actives,passives:ids},ids,3,2)}});
  return s;
};
test('talentos: cualquier clase puede llevarlos y ocupan hueco de pasiva',()=>{
  for(const classId of Object.keys(classes))
    assert.deepEqual(cleanLoadout(classId,{actives:defaultLoadout(classId).actives,passives:['talento.veloz']},['talento.veloz']).passives,['talento.veloz']);
  assert.deepEqual(cleanLoadout('mago',{actives:['mago.tempano'],passives:['talento.veloz']},[]).passives,[],'sin comprarlo, no');
  assert.equal(cleanLoadout('mago',{actives:['mago.tempano'],passives:['talento.veloz','talento.hiperactivo']},['talento.veloz','talento.hiperactivo']).passives.length,1,'un hueco');
  assert.deepEqual(cleanLoadout('mago',{actives:['mago.tempano'],passives:['guardia.baluarte']},['guardia.baluarte']).passives,[],'la pasiva de otra clase, no');
});
test('talentos: Hiperactivo, Veloz y Vista aguda suman PA, PM y alcance',async()=>{
  const {heroStats}=await import('./engine.js');
  const base=heroStats({classId:'mago',equipment:{}},1).stats;
  const with_=id=>heroStats({classId:'mago',equipment:{},passives:['talento.'+id]},1).stats;
  assert.equal(with_('hiperactivo').action-base.action,1);
  assert.equal(with_('veloz').movement-base.movement,1);
  assert.equal(with_('vista-aguda').reach-base.reach,1);
});
test('talentos: Bishusha y Acaparador dan tusi y 3 objetos de nivel 1-5 como mucho poco comunes',()=>{
  for(let i=0;i<40;i++){
    const s=withTalents('sombra',['talento.bishusha','talento.acaparador']);
    act(s,'a',{type:'start'},Math.random);
    const [p]=s.players;
    assert.equal(p.gold,150);
    assert.equal(p.bag.length,3);
    for(const item of p.bag){
      assert.equal(item.kind,'gear');
      assert.ok(item.grade<=1&&item.ilvl>=1&&item.ilvl<=5,item.name);
      if(item.slot==='weapon')assert.equal(item.weaponClass,'sombra');
    }
  }
});
test('talentos: Amigo del herrero rebaja la forja y Mano de oro baja el daño',async()=>{
  const {forgeCost,percentScale}=await import('./engine.js');
  const item={kind:'gear',ilvl:6,grade:1,affixes:[]};
  assert.equal(forgeCost(item,'reroll',{passives:['talento.amigo-del-herrero']}),Math.round((12+18+10)*.75));
  const skill=classes.mago.skills[0],unit=passives=>({classId:'mago',stats:{},effects:{},passives});
  assert.ok(Math.abs(percentScale(unit(['talento.mano-de-oro']),skill)/percentScale(unit([]),skill)-.9)<1e-9);
});
test('talentos: Ungüento cura entre salas el 5 % de lo que falta',()=>{
  const heal=ids=>{
    const s=withTalents('guardia',ids);
    act(s,'a',{type:'start'},rng);enterCombat(s);
    const hero=s.units.find(u=>u.id==='a');hero.max=100;hero.hp=40;
    for(const u of s.units)if(u.enemy)u.hp=0;
    for(let i=0;i<8&&s.phase==='combat';i++)timeout(s);
    s.deadline=Date.now()-1;tick(s,rng);
    assert.equal(s.phase,'map');
    return hero.hp;
  };
  assert.equal(heal(['talento.unguento'])-heal([]),3);
});
test('talentos: Escalofrío, Pirómano y Cortocircuito saltan con su elemento',()=>{
  const strike=(id,element,roll)=>{
    const s=withTalents('mago',['talento.'+id]);
    act(s,'a',{type:'start'},rng);enterCombat(s);
    const hero=s.units.find(u=>u.id==='a'),foe=s.units.find(u=>u.enemy);
    foe.hp=foe.max=500;foe.resist={};foe.effects={};foe.look='dummy';
    try{act(s,'a',{type:'nada'},()=>roll);}catch{}   // fija el azar de la acción
    hit(s,hero,foe,20,'damage',false,element,false);
    return foe.effects;
  };
  assert.equal(strike('escalofrio','ice',.05).slow?.value,1);
  assert.equal(strike('escalofrio','ice',.5).slow,undefined);
  assert.equal(strike('escalofrio','fire',.05).slow,undefined);
  assert.ok(strike('piromano','physical:fire',.05).burn?.value>0,'también los golpes de arma con fuego');
  assert.equal(strike('piromano','fire',.5).burn,undefined);
  assert.equal(strike('cortocircuito','lightning',.05).weak?.value,1);
});
/** Lanza una habilidad con el mazo de talentos dado contra muñecos del Laboratorio; devuelve lo que hace falta para mirar. */
const castWith=(classId,name,passives,roll=.05)=>{
  const s=create();join(s,'a','Uno',classId);
  labCombat(s,{act:1,room:'normal',heroes:[{classId,level:5,ranks:classes[classId].skills.map(()=>1),passives}],
    enemies:Array.from({length:3},()=>({kind:'dummy',hp:9999}))},rng);
  Object.assign(s,{walls:[],water:[],traps:[],voids:[],width:20,height:20,ap:30});
  const hero=s.units.find(u=>!u.enemy),foes=s.units.filter(u=>u.enemy);
  s.turn=s.units.indexOf(hero);hero.pos=10*20+8;
  const index=classes[classId].skills.findIndex(k=>k[0]===name),[,,range,,,kind,,,o]=classes[classId].skills[index];
  // El primero, delante; el segundo, al lado (dentro de las áreas); el tercero, lejos.
  const front=o.pushFrom==='center'||name==='Flecha helada'?2:1;
  foes[0].pos=hero.pos+front;foes[1].pos=foes[0].pos+(o.area==='wave'?20:1);foes[2].pos=19*20;
  act(s,'a',{type:'skill',skill:index,pos:kind==='dash'?hero.pos+3:range?foes[0].pos:hero.pos},()=>roll);
  return {s,hero,foes,drained:foes.map(f=>f.effects.slow?.value||0),hurt:foes.map(f=>f.hp<f.max)};
};
test('Escalofrío: salta con todas las habilidades de hielo de todas las clases, una vez por enemigo',()=>{
  let checked=0;
  for(const [classId,cls] of Object.entries(classes))for(const [name,,,,,kind,,,o] of cls.skills){
    if(o?.element!=='ice'||kind==='snare')continue;   // la Tramposa se prueba aparte: no pega al lanzarla
    const bare=castWith(classId,name,[]),cold=castWith(classId,name,['talento.escalofrio']);
    assert.ok(cold.hurt[0],name+' golpea');
    cold.hurt.forEach((hurt,i)=>assert.equal(cold.drained[i]-bare.drained[i],hurt?1:0,name+', enemigo '+(i+1)));
    const miss=castWith(classId,name,['talento.escalofrio'],.5),plain=castWith(classId,name,[],.5);
    assert.deepEqual(miss.drained,plain.drained,name+': con mala tirada no salta');
    checked++;
  }
  assert.ok(checked>=9);
});
test('Cortocircuito: salta con todas las habilidades de rayo, una vez por enemigo, y lo anuncia',()=>{
  let checked=0;
  for(const [classId,cls] of Object.entries(classes))for(const [name,,,,,,,,o] of cls.skills){
    if(o?.element!=='lightning')continue;
    const {s,foes,hurt}=castWith(classId,name,['talento.cortocircuito']);
    assert.ok(hurt[0],name+' golpea');
    foes.forEach((f,i)=>assert.equal(f.effects.weak?.value||0,hurt[i]?1:0,name+', enemigo '+(i+1)));
    assert.equal(s.events.filter(e=>e.tone==='ap'&&e.text==='−1 PA').length,hurt.filter(Boolean).length,name+': aviso');
    assert.ok(castWith(classId,name,['talento.cortocircuito'],.5).foes.every(f=>!f.effects.weak),name+': con mala tirada no salta');
    checked++;
  }
  assert.ok(checked>=11);
});
test('Cortocircuito: un solo «−1 PA» por enemigo, y el debuff dura hasta que pasa su turno',()=>{
  const {s,hero,foes:[foe]}=castWith('mago','Chispa',['talento.cortocircuito']);
  const notices=()=>s.events.filter(e=>e.tone==='ap').length;
  assert.equal(notices(),1);
  act(s,'a',{type:'skill',skill:classes.mago.skills.findIndex(k=>k[0]==='Chispa'),pos:foe.pos},()=>.05);
  assert.equal(notices(),1,'ya le falta 1 PA: no se repite el aviso');
  assert.equal(foe.effects.weak.value,1);
  act(s,'a',{type:'end'},rng);
  for(let i=0;i<9&&s.units[s.turn]!==foe;i++)timeout(s);
  assert.equal(s.ap,3,'empieza su turno con 1 PA menos');
  assert.ok(foe.effects.weak,'y con el debuff a la vista');
  for(let i=0;i<9&&s.units[s.turn]!==hero;i++)timeout(s);
  assert.equal(foe.effects.weak,undefined);
});
test('Tramposa: los PM que quita (Escalofrío y hielo roto) cuentan aunque la pisen en su propio turno',()=>{
  const nextMp=(passives,frozen)=>{
    const s=battle('tirador');
    Object.assign(s,{walls:[],water:[],traps:[],voids:[]});
    const hero=s.units.find(u=>!u.enemy),foes=s.units.filter(u=>u.enemy),foe=foes[0];
    hero.skillRanks=classes.tirador.skills.map(()=>1);hero.passives=passives;
    for(const f of foes){f.pos=-99;f.hp=f.max=900;}
    s.turn=s.units.indexOf(hero);s.ap=30;s.casts={};s.castTargets={};
    hero.pos=5*s.width+8;foe.pos=hero.pos-6;
    act(s,hero.id,{type:'skill',skill:classes.tirador.skills.findIndex(k=>k[0]==='Tramposa'),pos:hero.pos-4},()=>.05);
    if(frozen)foe.effects.frozen={value:1,turns:99,untilTurnOf:hero.id,skips:5};
    s.turn=s.units.indexOf(foe);_test.beginTurn(s);
    const full=s.mp;
    _test.move(s,foe,[hero.pos-5],true);
    assert.equal(s.snares.length,0,'se activa');
    // Acaba su turno y vuelve a tocarle (el héroe pasa; los demás enemigos no llegan a actuar).
    for(const f of foes)if(f!==foe)f.hp=0;
    s.turn=s.units.indexOf(foe);s.ap=0;s.mp=0;s.enemyPlan=null;
    for(let i=0;i<9&&s.units[s.turn]===foe;i++)timeout(s);
    assert.equal(s.units[s.turn],hero);
    act(s,hero.id,{type:'end'},rng);
    assert.equal(s.units[s.turn],foe);
    const lost=full-s.mp;
    // Y no se arrastra: lo ya pagado no vuelve a contar en el turno siguiente.
    s.ap=0;s.mp=0;s.enemyPlan=null;
    for(let i=0;i<9&&s.units[s.turn]===foe;i++)timeout(s);
    assert.equal(foe.effects.slow,undefined);assert.equal(foe.effects.chill,undefined);
    return lost;
  };
  const chance=Math.random;Math.random=()=>.05;
  try{
    assert.equal(nextMp([],false),0);
    assert.equal(nextMp(['talento.escalofrio'],false),1);
    assert.equal(nextMp([],true),1,'hielo roto');
    assert.equal(nextMp(['talento.escalofrio'],true),2,'los dos a la vez');
  }finally{Math.random=chance;}
});
test('perder PM en tu propio turno no vuelve a cobrar lo que ya arrastrabas',()=>{
  const s=battle('mago'),foe=s.units.find(u=>u.enemy);
  s.turn=s.units.indexOf(foe);foe.effects={slow:{value:2,turns:1}};
  _test.drainMp(s,foe,1,1);_test.drainMp(s,foe,1,1);
  assert.deepEqual(foe.effects.slow,{value:2,turns:2});
  s.turn=s.units.findIndex(u=>!u.enemy);_test.drainMp(s,foe,1,1);
  assert.equal(foe.effects.slow.value,3,'en turno ajeno se acumula como siempre');
});
test('un enemigo con 1 PA menos golpea un 25 % menos',()=>{
  const s=withTalents('mago',[]);
  act(s,'a',{type:'start'},rng);enterCombat(s);
  const hero=s.units.find(u=>u.id==='a'),foe=s.units.find(u=>u.enemy);
  hero.max=hero.hp=500;hero.stats.ward=0;foe.effects={};
  hit(s,foe,hero,20);assert.equal(hero.hp,480);
  foe.effects.weak={value:1,turns:1};
  hit(s,foe,hero,20);assert.equal(hero.hp,465);
});
test('talentos: Manitas sube un grado el equipo que se recibe',()=>{
  const buy=roll=>{
    const s=withTalents('mago',['talento.manitas']);
    act(s,'a',{type:'start'},rng);
    s.phase='shop';s.players[0].gold=999;
    s.stock=[{id:900,name:'Anillo de hueso',base:'Anillo de hueso',kind:'gear',slot:'ring',rarity:'Normal',grade:0,ilvl:3,affixes:[],stats:{},price:10,sockets:0,runes:[]}];
    act(s,'a',{type:'buy',item:900},()=>roll);
    return [...s.players[0].bag,...Object.values(s.players[0].equipment)].find(i=>i.id===900).grade;
  };
  assert.equal(buy(.01),1);
  assert.equal(buy(.5),0);
});
test('iconos pintados: cada pasiva y cada talento tiene su PNG',async()=>{
  const {existsSync}=await import('node:fs');
  for(const card of Object.values(cards).filter(c=>c.kind==='passive')){
    const [group,name]=card.id.split('.');
    assert.ok(existsSync(new URL(`./tiles/icons/${group==='talento'?'talentos':group}/${name}.png`,import.meta.url)),card.name);
  }
});

test('scroll suave: distingue rueda y trackpad, y frena sin pasarse',async()=>{
  const {isMouseWheel,wheelPixels,glide}=await import('./scroll.js');
  assert.ok(isMouseWheel({deltaMode:1,deltaY:3}),'rueda en Firefox');
  assert.ok(isMouseWheel({deltaMode:0,deltaY:100,wheelDeltaY:-120}),'rueda en Chrome');
  assert.ok(!isMouseWheel({deltaMode:0,deltaY:6,wheelDeltaY:-18}),'trackpad');
  assert.equal(wheelPixels({deltaMode:1,deltaY:3},500),102);
  let at=0;const steps=[];
  for(let i=0;i<60;i++){const next=glide(at,100,16);steps.push(next-at);at=next;}
  assert.ok(at>99&&at<=100);
  assert.ok(steps.every((d,i)=>!i||d<=steps[i-1]),'cada paso, más corto');
});
// ───────────── Registro del combate ─────────────
const logOf=(s,name)=>s.log.filter(e=>e.k===name||e.a?.[0]===name).at(-1);
/** Deja tres enemigos en fila y al héroe a tiro de una habilidad que está en su índice 0. */
function logScene(classId,skillName){
  const s=battle(classId),hero=s.units.find(u=>!u.enemy),foes=s.units.filter(u=>u.enemy);
  s.walls=[];s.voids=[];s.turn=s.units.indexOf(hero);s.ap=99;s.mp=9;s.log=[];
  const index=classes[classId].skills.findIndex(k=>k[0]===skillName);
  assert.ok(index>=0,skillName);
  // La habilidad pasa a ser la primera del héroe, sea cual sea su mazo.
  hero.skillRanks=classes[classId].skills.map((_,i)=>i===index?1:hero.skillRanks[i]);
  return {s,hero,foes,index};
}
test('registro: una habilidad de área es una sola entrada con un renglón por objetivo',()=>{
  const {s,hero,foes,index}=logScene('mago','Meteorito');
  while(foes.length<3){const extra={...structuredClone(foes[0]),id:'extra'+foes.length};foes.push(extra);s.units.push(extra);}
  for(const u of s.units)if(u.enemy&&!foes.slice(0,3).includes(u))u.hp=0;
  const at=5+4*s.width;hero.pos=at+3;
  foes.slice(0,3).forEach((u,i)=>{u.pos=at+[0,-1,s.width][i];u.hp=u.max=i===2?1:500;});
  const before=foes.map(u=>u.hp);
  act(s,hero.id,{type:'skill',skill:index,pos:at},rng);
  const entry=logOf(s,'Meteorito');
  assert.deepEqual(entry.a,[hero.name,0,hero.id]);
  assert.deepEqual(entry.l.filter(r=>r.u?.[1]===1).map(r=>r.u[2]).sort(),foes.slice(0,3).map(u=>u.id).sort());
  for(const [i,u] of foes.slice(0,3).entries()){
    const row=entry.l.find(r=>r.u[2]===u.id);
    assert.equal(row.p.find(p=>p.d!==undefined).d,before[i]-u.hp);
    // Lo que provoca el golpe (arder, morir) cuelga de su renglón.
    if(u.hp>0)assert.ok(row.p.some(p=>p.s==='burn'&&p.n>0&&p.t===2));
    else assert.equal(row.p.find(p=>p.d!==undefined).k,1);
  }
  assert.equal(s.log.filter(e=>e.a).length,1);
});
test('registro: la trampa y el daño por turno dicen su causa; empujado a una trampa, cuelga del empujón',()=>{
  const s=battle('guardia'),hero=s.units.find(u=>!u.enemy);
  s.walls=[];s.voids=[];s.log=[];s.turn=s.units.indexOf(hero);s.mp=3;hero.hp=hero.max=200;
  for(const u of s.units)if(u.enemy)u.pos=0;
  hero.pos=5+4*s.width;s.traps=[{pos:hero.pos+1,kind:'gas'}];
  _test.move(s,hero,[hero.pos+1]);
  assert.deepEqual(s.log.map(e=>[e.a,e.l.map(r=>r.u[2])]),[[['Trampa de gas',2],[hero.id]]]);
  assert.equal(s.log[0].l[0].p[0].d,2);
  assert.equal(s.log[0].e,'chaos');
  assert.equal(s.log[0].l[0].p[1].s,'poison');
  _test.beginTurn(s);
  assert.equal(s.log.at(-1).a[0],'Veneno');
  assert.equal(s.log.at(-1).l[0].u[2],hero.id);
  // Escudo de huesos: empuja y quita 1 PM; el héroe cae en unos pinchos.
  const foe=s.units.find(u=>u.enemy);
  Object.assign(foe,{look:'skeleton',name:'Esqueleto',boss:false,cd:0,range:1,pos:hero.pos-1,hp:50,effects:{}});
  for(const u of s.units)if(u.enemy&&u!==foe)u.hp=0;
  s.traps=[{pos:hero.pos+1,kind:'spikes'}];s.log=[];
  s.turn=s.units.indexOf(foe);s.mp=0;timeout(s);
  const entry=s.log.find(e=>e.k==='Golpe de escudo');
  assert.equal(entry.a[1],1);
  assert.equal(entry.l.length,1);
  const parts=entry.l[0].p;
  assert.ok(parts.some(p=>p.m===-1));
  assert.ok(parts.some(p=>p.s==='push'&&p.n===1));
  assert.ok(parts.some(p=>p.d>0&&p.w==='Trampa de pinchos'));
});
test('registro: choque, crítico y escudo cuelgan del golpe y quien actúa va al final',()=>{
  const s=battle('guardia'),hero=s.units.find(u=>!u.enemy),foe=s.units.find(u=>u.enemy);
  s.log=[];foe.hp=foe.max=100;foe.effects.shield={value:4,turns:2};hero.stats.leech=50;hero.hp=1;
  hit(s,hero,foe,20,'damage',true);
  const [entry]=s.log;
  const own=s.log.flatMap(e=>e.l).find(r=>r.p.some(p=>p.w==='vampirismo'));
  assert.equal(entry.l[0].p[0].c,1);assert.equal(entry.l[0].p[0].b,4);
  assert.equal(own.u[2],hero.id);
});
test('registro: pesa poco, numera en orden y admite el formato antiguo de textos',()=>{
  const s=battle('guardia'),hero=s.units.find(u=>!u.enemy),foe=s.units.find(u=>u.enemy);
  s.log=['lo último','lo primero'];
  assert.deepEqual(logEntries(s.log).map(e=>e.x),['lo primero','lo último']);
  foe.hp=foe.max=9999;
  hit(s,hero,foe,3);
  assert.deepEqual(s.log.slice(0,2).map(e=>e.x),['lo primero','lo último']);
  for(let i=0;i<60;i++)hit(s,hero,foe,3);
  assert.ok(s.log.length<=10);
  assert.ok(s.log.every((e,i)=>!i||e.i===s.log[i-1].i+1));
});
