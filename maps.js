// Mapas hechos a mano para cada acto (12/12/2026). Los usa engine.js como los del editor (cleanMap), pero vienen con el
// juego: salen en la mayoría de las salas; el resto se generan. Cada mapa se dibuja con texto, una fila por línea:
//   .  suelo          ~  líquido (tumba abierta / fosa de huesos)      espacio  vacío (fuera del tablero)
//   A B C  obstáculo de la variante 0, 1 o 2 del acto (Cementerio: lápida o cruz, árbol, matorral o tronco ·
//          Cripta: sarcófago, columna, escombros · Santuario: cristales, columna rota, estantería)
//   ^  pinchos        g  gas venenoso      H  aparición de héroe (a la derecha)      E  aparición de enemigo (a la izquierda)
// room: 'any' (cualquier sala normal), 'elite' o 'boss'. Tamaños de 11 a 14 × 7 a 9: ni salones enormes ni pasillos.

const raw={
  // ───────────── Acto 1 · Cementerio ─────────────
  1:[
    {name:'Hileras de tumbas',room:'any',rows:[
      'EE...........',
      'EE...A.....HH',
      'E........A...',
      'E.....^....H.',
      'E..B........H',
      'E....A.g.....',
      'EE.......A.HH',
      '.............']},
    {name:'Fosas abiertas',room:'any',rows:[
      'E....~~....H',
      'EE.A.....B.H',
      'E....C.^...H',
      'EE..~~..A..H',
      'E.B.....~~.H',
      'EE...^..C...',
      'E.....A.....']},
    {name:'Arboleda seca',room:'any',rows:[
      '..............',
      'EE....C.....HH',
      'E..B..^......H',
      'E.........B...',
      'E.....C...g..H',
      'E..C.........H',
      'EE.....B.....H',
      '..............']},
    {name:'Tapia partida',room:'any',rows:[
      'E...........',
      'EE....A...HH',
      'E..C..A..^.H',
      'E...........',
      'E.^.....B..H',
      'E..B..A.....',
      'EE....A...HH',
      'E...........']},
    {name:'Cruce de caminos',room:'elite',rows:[
      '  E....A..  ',
      ' EE.......H ',
      'EE..B..^..HH',
      'E...C.......',
      'E.......C..H',
      'E..g..B....H',
      ' EE.......H ',
      '  E..A....  ']},
    {name:'Explanada del mausoleo',room:'boss',rows:[
      'E....~...~...',
      'EE..........H',
      'E..A.........',
      'E.....B......',
      'EE..C.......H',
      'E............',
      'E........A..H',
      'EE..........H',
      'E....~...~...']}
  ],
  // ───────────── Acto 2 · Cripta ─────────────
  2:[
    {name:'Nave de columnas',room:'any',rows:[
      'E............',
      'EE.B..B..B.HH',
      'E............',
      'E..A.....A..H',
      'E.......^....',
      'EE.B..B..B.HH',
      'E....g.......',
      '.............']},
    {name:'Galería de nichos',room:'any',rows:[
      'E.A......A.H',
      'EE.........H',
      'E...C......H',
      'E.^......g.H',
      'E......C...H',
      'EE.........H',
      'E.A......A..']},
    {name:'Osario',room:'any',rows:[
      'E.....~......',
      'EE..B...B..HH',
      'E...~~~.....H',
      'E..C....C...H',
      'E.....^.....H',
      'E..~~..B....H',
      'EE.......C..H',
      'E............']},
    {name:'Pasillos de sarcófagos',room:'any',rows:[
      'EE...A....A...',
      'E............H',
      'E.B.....B....H',
      'E....^.......H',
      'E....C.....C.H',
      'E............H',
      'EE...A....A...']},
    {name:'Cripta en cruz',room:'elite',rows:[
      '   E....H   ',
      '  EE.B...H  ',
      'EE....C....H',
      'E..B.^..B..H',
      'E..B..g.B..H',
      'EE....C....H',
      '  EE.B...H  ',
      '   E....H   ']},
    {name:'Antesala del trono',room:'boss',rows:[
      'E....B...B...',
      'EE..........H',
      'E..A.....A..H',
      'E.....C......',
      'EE..~.....~.H',
      'E.....C......',
      'E..A.....A..H',
      'EE..........H',
      'E....B...B...']}
  ],
  // ───────────── Acto 3 · Santuario arcano (el vacío no tapa la vista) ─────────────
  3:[
    {name:'Plataformas gemelas',room:'any',rows:[
      'EE. ..... .HH',
      'EE.........HH',
      'E.. .B.A. ...',
      'E.........^.H',
      'E.. ..C.. ..H',
      'E.....A....H.',
      'EE. ..... .HH',
      'E.. ..B.. ...']},
    {name:'Biblioteca flotante',room:'any',rows:[
      'E..  CC  ..H',
      'EE........HH',
      'E...C..C...H',
      'E. ..^... .H',
      'E. ..A.A. .H',
      'E...C..C...H',
      'EE........HH',
      'E..  CC  ..H']},
    {name:'Puentes rotos',room:'any',rows:[
      'EE.. .... ..HH',
      'E............H',
      'E... .A.. .A.H',
      'E.B..........H',
      'E... .A.. .A.H',
      'E.......^....H',
      'EE.. .... ..HH']},
    {name:'Anillo de cristal',room:'any',rows:[
      'E...........H',
      'EE..AAA.AA.HH',
      'E..A.......H.',
      'E..A..g..A..H',
      'E.......^.A.H',
      'EE..AA.AAA.HH',
      'E...........H']},
    {name:'Islas del vacío',room:'elite',rows:[
      'EE.  ...  .HH',
      'E...........H',
      'E.. .B.B. ..H',
      ' ........... ',
      'E.. .A.A. ..H',
      'E.....^.....H',
      'EE.  ...  .HH']},
    {name:'Observatorio caído',room:'boss',rows:[
      'E....A...A...',
      'EE..........H',
      'E..B. . .B..H',
      'E.....C......',
      'EE.. ... ...H',
      'E.....C......',
      'E..B. . .B..H',
      'EE..........H',
      'E....A...A...']}
  ]
};

/** Convierte el dibujo de texto en un mapa con el formato del editor (cleanMap lo valida después). */
function fromRows(act,i,{name,room,rows}){
  const height=rows.length,width=Math.max(...rows.map(r=>r.length));
  const m={id:'base'+act+'m'+i,name,act,room,weight:100,enabled:true,builtin:true,width,height,
    voids:[],walls:[],wallVariants:{},wallRotations:{},water:[],traps:[],heroSpawns:[],enemySpawns:[]};
  rows.forEach((row,y)=>[...row.padEnd(width,' ')].forEach((ch,x)=>{
    const p=y*width+x;
    if(ch===' ')m.voids.push(p);
    else if('ABC'.includes(ch)){m.walls.push(p);m.wallVariants[p]='ABC'.indexOf(ch);}
    else if(ch==='~')m.water.push(p);
    else if(ch==='^')m.traps.push({pos:p,kind:'spikes'});
    else if(ch==='g')m.traps.push({pos:p,kind:'gas'});
    else if(ch==='H')m.heroSpawns.push(p);
    else if(ch==='E')m.enemySpawns.push(p);
  }));
  return m;
}
/** Todos los mapas hechos a mano, en el formato de los del editor. */
export const builtinMaps=Object.entries(raw).flatMap(([act,list])=>list.map((m,i)=>fromRows(Number(act),i,m)));
