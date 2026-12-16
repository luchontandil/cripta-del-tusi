import * as T from './three.module.js';
import {miniature,ps1Obstacle,piece,solid,useObstacleTexture} from './models3d.js?v=332';
import {teamTint} from './engine.js?v=332';
import {glbProp,glbPropCut,propsReady,fadeMaterial} from './glbmodels.js?v=332';

const clamp=T.MathUtils.clamp;
const ease=t=>t*t*(3-2*t);
const tilesets={
  crypt:['#2f3446','#383c50','#2c3142','#41435a','#343a4c'],
  roots:['#3c524e','#465c50','#384a4a','#4e5f55','#415450'],
  bones:['#4e4840','#5a5246','#474036','#625a4c','#514a3e'],
  arcane:['#8a8a92','#9a99a2','#7c7c86','#a6a5ad','#86868f']
};
// Tileset en archivo (prueba): tiles/<bioma>.png, cuadrícula de 4×4 casillas (32×32 o más):
// filas 1-3 = 12 variantes de suelo ordenadas de más sana a más destruida, fila 4 = 4 variantes de pared.
// Se activa con ?tiles en la URL o localStorage tiles=1; los biomas sin archivo siguen con colores planos.
const query=(()=>{try{return new URLSearchParams(location.search);}catch{return new URLSearchParams();}})();
// Gráficos mejorados por defecto (tileset + relieve + luces cálidas + sombras de antorchas + decorado + muros altos).
// ?classic vuelve al aspecto anterior de colores planos.
const deluxe=!query.has('classic');
/** Color del mortero entre losas, por bioma. */
const groutColor={crypt:'#2e2a38'};
const useTiles=deluxe||query.has('tiles')||(()=>{try{return localStorage.getItem('tiles')==='1';}catch{return false;}})();
const tileFiles={crypt:'tiles/crypt.png'};
const paintedTiles={crypt:true};
let cryptWallTex=null;
/** Material del muro de la cripta (tiles/crypt_wall.jpg: 2×2 casillas de sillares), con un desplazamiento por tramo para
 *  que los tramos seguidos no repitan el mismo dibujo. */
const cryptWallMats=[];
function cryptWallMaterial(i,height){
  const key=i%4+':'+height;
  if(cryptWallMats[key])return cryptWallMats[key];
  cryptWallTex??=Object.assign(new T.TextureLoader().load('tiles/crypt_wall.jpg'),{colorSpace:T.SRGBColorSpace,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy:4});
  const t=cryptWallTex.clone();t.repeat.set(.5,height/2);t.offset.set((i%4)*.25,0);
  return cryptWallMats[key]=new T.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:2.5,roughness:.92,metalness:0});
}
// Se usan las 8 primeras losas (filas 1–2): las 4 de la fila 3 traen huesos pintados, que se veían planos y al usuario no
// le gustan.
const TILE_COLS=4,TILE_ROWS=4,FLOOR_TILES=8,WALL_ROW=3;
const FLOOR_WEIGHTS=[10,9,8,7,6,5,4,3],FLOOR_WEIGHT_TOTAL=FLOOR_WEIGHTS.reduce((a,b)=>a+b,0);
const tileSheets={},tileMats={};
let propTexture=null;
function tileMaterial(mode,col,row){
  const file=tileFiles[mode];if(!useTiles||!file)return null;
  const key=mode+col+'/'+row;
  if(tileMats[key])return tileMats[key];
  const sheet=tileSheets[mode]??=new T.TextureLoader().load(file);
  const t=sheet.clone();
  // La cripta tiene losas pintadas de 128 px (filtrado suave); el resto, píxeles nítidos.
  t.magFilter=t.minFilter=paintedTiles[mode]?T.LinearFilter:T.NearestFilter;t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;
  t.repeat.set(1/TILE_COLS,1/TILE_ROWS);t.offset.set(col/TILE_COLS,1-(row+1)/TILE_ROWS);
  // En HD el propio dibujo hace de relieve: las juntas oscuras quedan hundidas y atrapan sombra.
  return tileMats[key]=new T.MeshStandardMaterial({map:t,roughness:.86,metalness:0,...(deluxe?{bumpMap:t,bumpScale:row===WALL_ROW?3:2.2}:{})});
}
const biomeLight={crypt:'#ffa45a',roots:'#c1f195',bones:'#9dffb8',arcane:'#a8ecff'};
const biomeFog={crypt:'#07060d',roots:'#0d1412',bones:'#12110e',arcane:'#020206'};
const overlayColors={walk:'#62d68e',cast:'#9484b8',aim:'#e9c48a',route:'#bfe6f2',area:'#ff8a4a',blocked:'#b06070',damage:'#ea6a50',poison:'#9abe56',slow:'#9a86ff',seal:'#c46cff',meteor:'#ff9a4a',foe:'#c97a6e',guard:'#d8c27a',snare:'#8fe3ff',snareToxic:'#a6d64a'};
const ink='#121423';
const flatTile=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
/** Medio lado del agujero del suelo en cada tumba abierta: algo menor que la caja del modelo (≈0,35 de medio lado a
 *  0,8 de largo, con paredes algo inclinadas), para que no asome el fondo. */
const GRAVE_HOLE=.31;
/** Giro de todas las tumbas abiertas (todas miran igual, como las lápidas de fuera). */
const GRAVE_TURN=-Math.PI/2;
/** Textura de sombra de contacto: mancha redonda negra que se difumina hacia el borde (64 px, compartida). */
let blobTex=null;
const blobMats=new Map();
/**
 * Sombra barata bajo un adorno: un cuadrado plano con la mancha difusa, sin luces ni mapas de sombra (lo que cuesta es
 * solo un plano transparente). `opacity` ya viene rebajada por la niebla; los materiales se comparten por opacidad.
 */
function blobShadow(parent,x,z,sx,sz,opacity){
  if(opacity<.02)return null;
  if(!blobTex){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0,'rgba(0,0,0,1)');r.addColorStop(.45,'rgba(0,0,0,.7)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);blobTex=new T.CanvasTexture(c);}
  const key=Math.round(opacity*20);
  if(!blobMats.has(key))blobMats.set(key,new T.MeshBasicMaterial({map:blobTex,color:'#000',transparent:true,opacity:key/20,depthWrite:false}));
  const m=new T.Mesh(flatTile,blobMats.get(key));m.position.set(x,.006,z);m.scale.set(sx,1,sz);m.renderOrder=2;parent.add(m);return m;
}
const waterGeometry=new T.PlaneGeometry(1,1,6,6).rotateX(-Math.PI/2);
let waterMaterial=null;
/** Agua animada: olas suaves, reflejos y espuma en los bordes de la casilla. */
/** Colores del líquido por bioma: agua de la cripta y charcos turbios del cementerio. */
const liquids={
  crypt:{deep:[.02,.13,.24],mid:[.06,.36,.52],sky:[.55,.75,.95],foam:[.85,.95,1],glow:0},
  graveyard:{deep:[.05,.07,.05],mid:[.2,.25,.21],sky:[.52,.58,.55],foam:[.68,.71,.64],glow:0}    // charco turbio
};
const waterMaterials={};
function makeWater(clockUniform,mode='crypt'){
  const key=liquids[mode]?mode:'crypt';
  if(waterMaterials[key])return waterMaterials[key];
  const l=liquids[key];
  const v3=a=>new T.Vector3(...a);
  const waterMaterial=waterMaterials[key]=new T.ShaderMaterial({
    uniforms:{time:clockUniform,deepC:{value:v3(l.deep)},midC:{value:v3(l.mid)},skyC:{value:v3(l.sky)},foamC:{value:v3(l.foam)},glow:{value:l.glow}},
    vertexShader:`uniform float time; varying vec2 vUv; varying vec3 vWorld;
      void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);
        w.y+=(sin(w.x*2.6+time*1.6)+sin(w.z*3.1-time*1.2)+sin((w.x+w.z)*4.3+time*2.1)*.5)*.012;
        vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform float time; uniform vec3 deepC,midC,skyC,foamC; uniform float glow; varying vec2 vUv; varying vec3 vWorld;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      float waves(vec2 p){
        return noise(p*3.+vec2(time*.35,time*.22))*.55+noise(p*6.5-vec2(time*.5,-time*.3))*.3+noise(p*13.+time*.8)*.15;
      }
      void main(){
        vec2 p=vWorld.xz;
        float e=.04;
        float h=waves(p);
        vec3 n=normalize(vec3(waves(p-vec2(e,0))-waves(p+vec2(e,0)),.12,waves(p-vec2(0,e))-waves(p+vec2(0,e))));
        vec3 view=normalize(vec3(.62,.64,.66));
        vec3 light=normalize(vec3(-.4,.85,.3));
        float fresnel=pow(1.-max(dot(n,view),0.),3.);
        float spec=pow(max(dot(reflect(-light,n),view),0.),60.);
        vec3 deep=deepC,mid=midC,sky=skyC;
        vec3 c=mix(deep,mid,smoothstep(.25,.85,h));
        c=mix(c,sky,fresnel*.55);
        // Cáusticas: líneas brillantes que se mueven.
        float caustic=pow(1.-abs(sin((noise(p*4.+time*.4)+noise(p*5.-time*.3))*6.2832)),8.);
        c+=caustic*vec3(.25,.45,.5)*.5;
        c+=spec*vec3(1.,.95,.85)*1.4;
        // Destellos.
        float sparkle=step(.985,hash(floor(p*24.)+floor(time*3.)))*smoothstep(.6,.9,h);
        c+=sparkle*.8;
        // Espuma en los bordes de la casilla.
        vec2 q=min(vUv,1.-vUv);float d=min(q.x,q.y);
        float foam=smoothstep(.12,.0,d)*smoothstep(.35,.65,noise(p*14.+time*.6));
        c=mix(c,foamC,foam*.65);
        // Lava: costra oscura que se rompe y brilla.
        if(glow>.5){float crust=smoothstep(.55,.75,noise(p*3.-time*.15));c=mix(c,vec3(.12,.03,.02),crust*.8);c*=1.+.3*sin(time*2.+p.x*3.);}
        gl_FragColor=vec4(c,glow>.5?1.:.9);
      }`,
    transparent:true
  });
  return waterMaterial;
}
const clock={value:0};
const areaCache=new Map();
/** Color del área según el elemento: [forma, marca del impacto]. Veneno = caótico (lima). */
const areaTones={fire:['#ff8a4a','#ffc890'],ice:['#8ad8ff','#d8f4ff'],lightning:['#ffe066','#fff3b0'],chaos:['#a6e04a','#dcff9e'],
  magic:['#c08cff','#e6d0ff'],physical:['#e0d6c4','#fff6e6']};
/**
 * Casilla del área de un hechizo, con el mismo lenguaje que el resto (relleno suave, «L» con latido), pero el área
 * se lee como UNA forma: las «L» solo van en las esquinas exteriores de la forma.
 * edges = lados que dan fuera (+x, −x, +z, −z); corners = «L» en (+x+z, −x+z, +x−z, −x−z). fill baja con la distancia.
 */
function areaMaterial(color,edges,corners,fill){
  const key=color+edges+'/'+corners+'/'+fill;
  if(areaCache.has(key))return areaCache.get(key);
  const material=new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(color)},time:clock,edges:{value:new T.Vector4(...edges)},corners:{value:new T.Vector4(...corners)},fill:{value:fill}},
    vertexShader:`varying vec2 vLocal; varying vec3 vWorld;
      void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;vLocal=position.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform vec3 tint; uniform float time; uniform vec4 edges; uniform vec4 corners; uniform float fill;
      varying vec2 vLocal; varying vec3 vWorld;
      void main(){
        vec2 l=vLocal;
        vec2 q=.5-abs(l);                                // distancia a cada borde de la casilla
        // «L» en las esquinas exteriores de la forma (mismo grosor y latido que las del movimiento).
        float c=l.x>0.?(l.y>0.?corners.x:corners.z):(l.y>0.?corners.y:corners.w);
        float arm=.3;
        float bandX=smoothstep(.05,.065,q.x)*smoothstep(.11,.095,q.x)*step(q.y,arm)*step(.05,q.y);
        float bandZ=smoothstep(.05,.065,q.y)*smoothstep(.11,.095,q.y)*step(q.x,arm)*step(.05,q.x);
        float bracket=c*max(bandX,bandZ);
        // Latido como el de la casilla de destino del movimiento: más rápido y marcado; el contorno late con él.
        float beatT=fract(time/.7);
        float beat=exp(-pow(beatT*11.,2.))+.65*exp(-pow((beatT-.2)*11.,2.));
        float throb=1.-.85*.7+.85*beat;
        bracket*=1.7*2.2*throb;
        float pulse=.94+.06*sin(time*2.4+(vWorld.x+vWorld.z)*.55);
        float alpha=(.20*fill+bracket*.32)*pulse*1.1;
        gl_FragColor=vec4(tint*(1.+bracket*.25),alpha);
      }`,
    transparent:true,depthWrite:false,toneMapped:false
  });
  areaCache.set(key,material);
  return material;
}
const overlayCache=new Map();
/** Material de resaltado: relleno translúcido, borde luminoso y pulso suave. */
/** Material de casilla resaltada. corners=1: en vez de borde completo, solo «L» en las cuatro esquinas. */
function overlayMaterial(color,strength=1,fill=1,corners=0,amp=.38,arm=.19,boost=1,period=1.6){
  const key=color+strength+'/'+fill+'/'+corners+'/'+amp+'/'+arm+'/'+boost+'/'+period;
  if(overlayCache.has(key))return overlayCache.get(key);
  const material=new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(color)},time:clock,strength:{value:strength},fill:{value:fill},corners:{value:corners},amp:{value:amp},arm:{value:arm},boost:{value:boost},period:{value:period}},
    vertexShader:`varying vec2 vUv; varying vec3 vWorld;
      void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform vec3 tint; uniform float time; uniform float strength; uniform float fill; uniform float corners; uniform float amp; uniform float arm; uniform float boost; uniform float period; varying vec2 vUv; varying vec3 vWorld;
      void main(){
        vec2 q=min(vUv,1.-vUv);
        float d=min(q.x,q.y);
        float edge=smoothstep(.045,.0,d);
        // Esquinas en «L»: el borde solo existe a menos de un 19 % del vértice en los dos ejes.
        // (un poco metidas hacia dentro para que las de casillas vecinas no se junten en una cruz).
        float inCorner=step(q.x,arm)*step(q.y,arm)*step(.05,q.x)*step(.05,q.y);
        float band=smoothstep(.05,.065,d)*smoothstep(.11,.095,d);
        // Latido tenue de las esquinas: doble pulso (pum-pum) cada 1,6 s, igual en todas las casillas.
        float beatT=fract(time/period);
        float beat=exp(-pow(beatT*11.,2.))+.65*exp(-pow((beatT-.2)*11.,2.));
        edge=mix(edge,band*inCorner*1.7*boost*(1.-amp*.7+amp*beat),corners);
        float fillNow=fill;
        float pulse=.94+.06*sin(time*2.4+(vWorld.x+vWorld.z)*.55);
        float alpha=(.20*fillNow+edge*.32)*pulse*strength;
        gl_FragColor=vec4(tint*(1.+edge*.25),alpha);
      }`,
    transparent:true,depthWrite:false,toneMapped:false
  });
  overlayCache.set(key,material);
  return material;
}
const logical=(state,pos)=>new T.Vector3(pos%state.width-(state.width-1)/2,0,Math.floor(pos/state.width)-(state.height-1)/2);
const random=(seed,i)=>((Math.imul(i+7,2654435761)^seed)>>>0)/4294967296;
const look=u=>u.look||u.classId;

// ───────────────────────── Cementerio (bioma `graveyard`, Acto 1) ─────────────────────────
// Día nublado en verdes y grises (concepto en docs/actos/). En vez de losetas con juntas, el suelo es una sola malla con
// una textura pintada al cargar la sala: hierba de base, manchas de tierra y un camino de cemento roto, con una
// cuadrícula muy tenue. Alrededor, el terreno sigue y se funde con la niebla, con lápidas, cruces, árboles secos y vallas.
/** Biomas «abiertos»: suelo continuo y escenario alrededor en lugar de muros y fondo negro. */
const openBiomes={graveyard:{
  fog:'#7f877d',                                   // color de la niebla y del fondo
  textures:{grass:'tiles/graveyard_grass.jpg',dirt:'tiles/graveyard_dirt.jpg',cement:'tiles/graveyard_cement.jpg'},
  // Luz de día nublado: cielo, suelo, intensidad; luz principal, intensidad; relleno, intensidad.
  mood:['#dfe6df','#353d31',1.75,'#eef1f2',1.05,'#a9b8b0',.55],
  edge:'#4a4234',                                  // tierra del canto del tablero
  props:{stone:'#8a8f8a',stoneDark:'#5f655f',wood:'#4f4538',woodDark:'#3a3229',bush:'#55614a',iron:'#2e302e'}
}};
const groundImages={};
/** Imagen de una textura de suelo (se carga una vez y se comparte). */
function groundImage(src){
  if(!groundImages[src]){
    const img=new Image();img.decoding='async';
    groundImages[src]={img,ready:new Promise(res=>{img.onload=()=>res(img);img.onerror=()=>res(null);})};
    img.src=src;
  }
  return groundImages[src].ready;
}
const groundTextures={};
/** Textura repetible de three.js para el terreno de fuera del tablero. */
/** Tileset entero como una textura (las casillas eligen su losa por UV): filtrado suave y sin mipmaps, para que no se
 * mezclen las losas vecinas al alejar la cámara. */
function tileAtlas(src){
  if(groundTextures[src])return groundTextures[src];
  const t=new T.TextureLoader().load(src);
  t.colorSpace=T.SRGBColorSpace;t.magFilter=t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.anisotropy=4;
  return groundTextures[src]=t;
}
function groundRepeat(src){
  if(groundTextures[src])return groundTextures[src];
  const t=new T.TextureLoader().load(src);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return groundTextures[src]=t;
}
/** Margen de casillas que el suelo pintado de los biomas abiertos se extiende más allá del tablero. */
const OPEN_MARGIN=6;
/**
 * Caminos de cemento de un bioma abierto, en casillas del tablero (pueden salir de él: de -OPEN_MARGIN a w+OPEN_MARGIN-1).
 * Uno lo cruza de lado a lado y otro de arriba abajo, con desvíos; salen del tablero hasta la valla del camposanto.
 */
function openPaths(state){
  const w=state.width,h=state.height,M=OPEN_MARGIN,seed=state.mapSeed||1,cells=[];
  let y=Math.floor(random(seed,77)*h);
  for(let x=-M;x<w+M;x++){
    if(random(seed,x+300+M)<.28)y=Math.max(0,Math.min(h-1,y+(random(seed,x+400+M)<.5?-1:1)));
    cells.push([x,y]);
    if(random(seed,x+500+M)<.22&&y+1<h)cells.push([x,y+1]);
  }
  let x=Math.floor(random(seed,78)*w);
  for(let z=-M;z<h+M;z++){
    if(random(seed,z+600+M)<.25)x=Math.max(0,Math.min(w-1,x+(random(seed,z+700+M)<.5?-1:1)));
    cells.push([x,z]);
  }
  return cells;
}
/**
 * Pinta el suelo de un bioma abierto en un canvas que cubre el tablero y OPEN_MARGIN casillas alrededor (una casilla =
 * `S` píxeles): hierba de base, tierra en manchas suaves, caminos de cemento que salen del tablero, sombra bajo los
 * obstáculos y una cuadrícula tenue solo en las casillas jugables. El borde del canvas se vuelve transparente para fundirse
 * con el terreno de fuera. Todo sale de la semilla del mapa.
 */
async function paintOpenGround(canvas,state,info){
  const w=state.width,h=state.height,M=OPEN_MARGIN,W=w+2*M,H=h+2*M,S=canvas.width/W,seed=state.mapSeed||1;
  const [grass,dirt,cement]=await Promise.all([info.textures.grass,info.textures.dirt,info.textures.cement].map(groundImage));
  const ctx=canvas.getContext('2d');
  const pattern=(img,cells)=>{
    if(!img)return '#56604a';
    const p=ctx.createPattern(img,'repeat');p.setTransform(new DOMMatrix().scale(cells*S/img.width));return p;
  };
  ctx.fillStyle=pattern(grass,3);ctx.fillRect(0,0,canvas.width,canvas.height);
  /** Capa de una textura recortada por una máscara que dibuja `shape` (en blanco). */
  const layer=(img,cells,shape,blur)=>{
    const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;
    const m=c.getContext('2d');m.filter=blur?`blur(${blur}px)`:'none';shape(m);m.filter='none';
    m.globalCompositeOperation='source-in';
    const p=img?m.createPattern(img,'repeat'):'#5a5040';if(img)p.setTransform(new DOMMatrix().scale(cells*S/img.width));
    m.fillStyle=p;m.fillRect(0,0,c.width,c.height);
    ctx.drawImage(c,0,0);
  };
  const walls=new Set(state.walls||[]),holes=new Set(state.voids||[]),water=new Set(state.water||[]);
  const px=pos=>(pos%w+M+.5)*S,py=pos=>(Math.floor(pos/w)+M+.5)*S;
  // Manchas de tierra, también fuera del tablero.
  layer(dirt,2.5,m=>{
    const n=Math.round(W*H/9)+3;
    for(let i=0;i<n;i++){
      const x=random(seed,i*5+1)*canvas.width,y=random(seed,i*5+2)*canvas.height,r=(.7+random(seed,i*5+3)*1.6)*S;
      const g=m.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.6,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');
      m.fillStyle=g;m.fillRect(x-r,y-r,r*2,r*2);
    }
    // Tierra removida alrededor de los obstáculos y de los charcos.
    for(const pos of [...walls,...water]){
      const x=px(pos),y=py(pos),r=S*1.05;
      const g=m.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');
      m.fillStyle=g;m.fillRect(x-r,y-r,r*2,r*2);
    }
  });
  // Caminos de cemento roto que salen del tablero, y alguna losa suelta dentro.
  const slabs=openPaths(state);
  for(let i=0;i<Math.round(w*h/14);i++){const p=Math.floor(random(seed,i+900)*w*h);slabs.push([p%w,Math.floor(p/w)]);}
  layer(cement,2,m=>{
    m.fillStyle='#fff';
    for(const [x,z] of slabs){
      const inside=x>=0&&x<w&&z>=0&&z<h,pos=z*w+x;
      if(inside&&(walls.has(pos)||holes.has(pos)||water.has(pos)))continue;
      const cx=(x+M+.5)*S,cy=(z+M+.5)*S,k=(x+M)*131+(z+M)*17;
      m.beginPath();
      for(let a=0;a<10;a++){                                 // polígono irregular, más o menos del tamaño de la casilla
        const ang=a/10*Math.PI*2,r=S*(.42+random(seed,k+a)*.2);
        m.lineTo(cx+Math.cos(ang)*r*1.1,cy+Math.sin(ang)*r);
      }
      m.closePath();m.fill();
    }
  },2.5);
  // Sombra suave al pie de los obstáculos.
  for(const pos of walls){
    const x=px(pos),y=py(pos)+S*.12,r=S*.75;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(20,24,18,.45)');g.addColorStop(1,'rgba(20,24,18,0)');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  // Cuadrícula tenue solo en las casillas jugables: marca dónde se puede pisar sin cortar el terreno.
  const floor=(x,z)=>x>=0&&x<w&&z>=0&&z<h&&!holes.has(z*w+x);
  // Fuera de las casillas jugables, el suelo algo más apagado (borde difuso): se lee dónde acaba el tablero.
  const shade=document.createElement('canvas');shade.width=canvas.width;shade.height=canvas.height;
  const sh=shade.getContext('2d');sh.fillStyle='rgba(18,22,16,.34)';sh.fillRect(0,0,shade.width,shade.height);
  sh.globalCompositeOperation='destination-out';sh.filter=`blur(${S*.22}px)`;sh.fillStyle='#000';
  for(let z=0;z<h;z++)for(let x=0;x<w;x++)if(floor(x,z))sh.fillRect((x+M)*S-1,(z+M)*S-1,S+2,S+2);
  ctx.drawImage(shade,0,0);
  ctx.strokeStyle='rgba(24,30,22,.32)';ctx.lineWidth=Math.max(1,S/48);
  ctx.beginPath();
  for(let z=0;z<h;z++)for(let x=0;x<w;x++){
    if(!floor(x,z))continue;
    const X=(x+M)*S,Y=(z+M)*S;
    ctx.moveTo(X,Y);ctx.lineTo(X+S,Y);ctx.moveTo(X,Y);ctx.lineTo(X,Y+S);    // lado de arriba e izquierdo de cada casilla
    if(!floor(x+1,z)){ctx.moveTo(X+S,Y);ctx.lineTo(X+S,Y+S);}
    if(!floor(x,z+1)){ctx.moveTo(X,Y+S);ctx.lineTo(X+S,Y+S);}
  }
  ctx.stroke();
  // Borde transparente y difuso: se funde con el terreno repetido de fuera.
  const mask=document.createElement('canvas');mask.width=canvas.width;mask.height=canvas.height;
  const mm=mask.getContext('2d');mm.filter=`blur(${S*.9}px)`;mm.fillStyle='#fff';mm.fillRect(S*1.8,S*1.8,canvas.width-S*3.6,canvas.height-S*3.6);
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);ctx.globalCompositeOperation='source-over';
}
/**
 * Construye el suelo y el entorno de un bioma abierto: un terreno único a ras del tablero (el suelo pintado cubre el
 * tablero y OPEN_MARGIN casillas alrededor, y se funde con la hierba repetida de fuera, que a su vez se funde con la
 * niebla), el camposanto alrededor y velos de niebla. Devuelve los velos para animarlos.
 */
function buildOpenGround(stage,state,info,mode){
  const w=state.width,h=state.height,holes=new Set(state.voids||[]),water=new Set(state.water||[]);
  const M=OPEN_MARGIN,W=w+2*M,H=h+2*M,S=Math.min(64,Math.floor(2048/Math.max(W,H)));
  const canvas=document.createElement('canvas');canvas.width=W*S;canvas.height=H*S;
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  paintOpenGround(canvas,state,info).then(()=>{tex.needsUpdate=true;});
  const radius=Math.hypot(w,h)/2;
  /** Funde el material con el color de la niebla según la distancia al centro (de `from` a `to`). */
  const fadeToFog=(mat,from,to)=>{
    mat.onBeforeCompile=sh=>{
      sh.uniforms.fadeColor={value:new T.Color(info.fog)};sh.uniforms.fadeFrom={value:from};sh.uniforms.fadeTo={value:to};
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWorld;')
        .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWorld;uniform vec3 fadeColor;uniform float fadeFrom,fadeTo;')
        // Misma niebla baja que los adornos de fuera (fadeMaterial de glbmodels.js): si el suelo no la llevara, las lápidas
        // se verían más claras que la hierba que las rodea.
        .replace('#include <dithering_fragment>','#include <dithering_fragment>\nfloat dist=length(vWorld.xz);float low=smoothstep(fadeFrom*1.3,fadeFrom*1.7,dist)*.6;\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fadeColor,max(smoothstep(fadeFrom,fadeTo,dist),low));');
    };
    return mat;
  };
  // Malla del suelo pintado: un cuadrado por casilla (tablero y margen), sin los charcos, todo a la altura 0.
  const pos=[],uv=[],idx=[];
  for(let ez=0;ez<H;ez++)for(let ex=0;ex<W;ex++){
    const x=ex-M,z=ez-M;
    const cx=x-(w-1)/2,cz=z-(h-1)/2;
    const quad=(x0,z0,x1,z1)=>{const n=pos.length/3;
      for(const [dx,dz] of [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]){pos.push(cx+dx,0,cz+dz);uv.push((ex+dx+.5)/W,1-(ez+dz+.5)/H);}
      idx.push(n,n+2,n+1,n,n+3,n+2);};
    // Fosas (casillas de «agua»): solo un marco alrededor del agujero de la tumba (mismo tamaño que en el plano de fuera),
    // para que el suelo pintado llegue hasta el borde del hoyo sin dejar un cuadrado de otro color.
    if(x>=0&&x<w&&z>=0&&z<h&&water.has(z*w+x)){const q=GRAVE_HOLE;
      quad(-.5,-.5,.5,-q);quad(-.5,q,.5,.5);quad(-.5,-q,-q,q);quad(q,-q,.5,q);continue;}
    quad(-.5,-.5,.5,.5);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  const board=new T.Mesh(geo,fadeToFog(new T.MeshStandardMaterial({map:tex,transparent:true,roughness:.96,metalness:0}),radius*.8,radius+9));
  board.receiveShadow=true;board.renderOrder=1;stage.add(board);
  // Terreno de fuera: la misma hierba repetida (misma escala, 3 casillas por imagen), un pelo por debajo.
  const outer=new T.MeshStandardMaterial({map:groundRepeat(info.textures.grass),roughness:1,metalness:0});
  outer.map=outer.map.clone();outer.map.repeat.set(40,40);outer.map.needsUpdate=true;
  fadeToFog(outer,radius*.8,radius+9);  // misma niebla que los adornos de fuera (si no, parecen flotar)
  // Con un agujero en cada fosa (casillas de agua del cementerio), para que se vea el hoyo de la tumba, que baja del suelo.
  const outline=new T.Shape([new T.Vector2(-60,-60),new T.Vector2(60,-60),new T.Vector2(60,60),new T.Vector2(-60,60)]);
  for(const p of water){const cx=p%w-(w-1)/2,cz=Math.floor(p/w)-(h-1)/2;
    const q=GRAVE_HOLE;
    outline.holes.push(new T.Path([new T.Vector2(cx-q,-cz-q),new T.Vector2(cx-q,-cz+q),new T.Vector2(cx+q,-cz+q),new T.Vector2(cx+q,-cz-q)]));}
  const outerGeo=new T.ShapeGeometry(outline).rotateX(-Math.PI/2);
  // ShapeGeometry da UV = coordenadas: la textura se repite cada 3 casillas, como antes (40 veces en 120).
  outer.map.repeat.set(1/3,1/3);
  const plane=new T.Mesh(outerGeo,outer);
  plane.position.y=-.01;plane.receiveShadow=true;stage.add(plane);
  const fogC=new T.Color(info.fog),tmp=new T.Color();
  const tone=(hex,d)=>'#'+tmp.set(hex).lerp(fogC,Math.min(.92,Math.max(0,(d-radius*.8)/9))).getHexString();
  const P=info.props;
  // Escenario de fuera ordenado como un camposanto (concepto en docs/actos/): junto al tablero, filas de tumbas alineadas
  // y mirando todas al mismo lado (con huecos, alguna torcida y algún árbol grande); una valla de madera que cierra el
  // camposanto; detrás, un bosque espeso de árboles secos y matorrales que se pierde en la niebla.
  const floor=[];
  for(let p=0;p<w*h;p++)if(!holes.has(p))floor.push(logical(state,p));
  /** Distancia del punto al borde de la casilla de suelo más cercana (0 si está encima). */
  const edge=(x,z)=>{let best=1e9;for(const c of floor){const dx=Math.max(0,Math.abs(x-c.x)-.5),dz=Math.max(0,Math.abs(z-c.z)-.5);best=Math.min(best,dx*dx+dz*dz);}return Math.sqrt(best);};
  const R=(i)=>random(state.mapSeed,i);
  const fog={color:info.fog,from:radius*.8,to:radius+9};
  const blocked=[];
  const free=(x,z,r)=>!blocked.some(b=>Math.hypot(b.x-x,b.z-z)<b.r+r);
  /** Pone un adorno de Meshy (o, si aún no cargó, una pieza simple) en (x,z), girado `rot` y escalado `scale`. */
  const place=(pick,x,z,rot,scale=1,tilt=0)=>{
    const g=new T.Group();g.position.set(x,0,z);g.rotation.set(tilt,rot,0);g.scale.setScalar(scale);stage.add(g);
    const model=glbProp(pick,fog);
    // Sombra de contacto (barata), algo más ancha que la base y desplazada hacia donde cae la luz; se apaga con la niebla.
    const shade=(1-Math.min(1,Math.max(0,(Math.hypot(x,z)-fog.from)/(fog.to-fog.from))))*.6;
    let [fx,fz]={arbol:[1.6,1.6],panteon:[3,3.4],valla:[1.4,.5],arbusto:[1.1,1],banco:[1.2,.6],tronco:[1.3,.6]}[pick]||[.8,.6];
    if(Math.abs(Math.sin(rot))>.7)[fx,fz]=[fz,fx];
    blobShadow(stage,x-.12*scale,z-.1*scale,fx*scale,fz*scale,shade);
    if(model){g.add(model);return;}
    const d=Math.hypot(x,z);
    const add=(shape,color,px,py,pz,sx,sy,sz)=>piece(g,shape,tone(color,d),px,py,pz,sx,sy,sz);
    if(pick==='lapida'){add('cube',P.stone,0,.3,0,.42,.6,.12);add('column',P.stoneDark,0,.62,0,.42,.06,.12);}
    else if(pick==='cruz'){add('cube',P.stone,0,.42,0,.09,.84,.09);add('cube',P.stone,0,.62,0,.42,.09,.09);add('cube',P.stoneDark,0,.04,0,.3,.08,.3);}
    else if(pick==='arbol'){add('cone',P.wood,0,1,0,.34,2,.34);add('cone',P.woodDark,0,.12,0,.6,.3,.6);}
    else if(pick==='valla'){for(const px of [-.5,0,.5])add('cube',P.woodDark,px,.3,0,.08,.6,.08);add('cube',P.wood,0,.42,0,1.15,.07,.05);}
    else if(pick==='panteon'){add('cube',P.stone,0,1,0,1.8,2,2.2);add('cube',P.stoneDark,0,2.1,0,2,.25,2.4);}
    else add('orb',P.bush,0,.22,0,.7,.45,.6);
  };
  const minX=Math.min(...floor.map(c=>c.x)),maxX=Math.max(...floor.map(c=>c.x)),minZ=Math.min(...floor.map(c=>c.z)),maxZ=Math.max(...floor.map(c=>c.z));
  const GRAVES=4.2;                                                  // ancho de la franja de tumbas
  // Lado de la cámara (que mira desde +X+Z): ahí nada alto, que taparía el tablero; solo tumbas, matorrales y valla.
  const front=(x,z)=>z>maxZ+.3||x>maxX+.3;
  // Sala de la Plañidera (jefa final del acto): al fondo, la entrada del mausoleo que lleva a la Cripta, más grande que
  // los panteones y con un brillo dorado en la puerta (luz cálida y un velo aditivo).
  if(state.units?.some(u=>u.look==='mourner')){
    const x=(minX+maxX)/2,z=minZ-3.4,k=1.5;
    blocked.push({x,z,r:3.2});
    const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(k);stage.add(g);
    const model=glbProp('panteon');
    // Sin paneles planos: una luz cálida dentro (ilumina el interior y sale por la puerta), un halo suave en el vano
    // (sprite con degradado radial) y un charco de luz en el suelo delante de la puerta.
    const box=model?new T.Box3().setFromObject(model):new T.Box3(new T.Vector3(-.9,0,-1.1),new T.Vector3(.9,2,1.1));
    const size=box.getSize(new T.Vector3()),front=box.max.z;
    if(model)g.add(model);else{piece(g,'cube',P.stone,0,1,0,1.8,2,2.2);piece(g,'cube',P.stoneDark,0,2.1,0,2,.25,2.4);}
    const soft=document.createElement('canvas');soft.width=soft.height=64;
    const sg=soft.getContext('2d'),grad=sg.createRadialGradient(32,32,0,32,32,32);
    grad.addColorStop(0,'rgba(255,214,130,1)');grad.addColorStop(.35,'rgba(255,170,60,.45)');grad.addColorStop(1,'rgba(255,150,40,0)');
    sg.fillStyle=grad;sg.fillRect(0,0,64,64);
    const softTex=new T.CanvasTexture(soft);
    const halo=new T.Sprite(new T.SpriteMaterial({map:softTex,color:'#ffcf7a',transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}));
    halo.scale.set(size.x*.5,size.y*.45,1);halo.position.set(0,size.y*.25,front-.05);g.add(halo);
    const pool=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:softTex,color:'#ffb84d',transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending}));
    pool.scale.set(size.x*.55,1,size.z*.6);pool.position.set(0,.02,front+size.z*.25);g.add(pool);
    const inside=new T.PointLight('#ffb347',5,size.x*2.2,1.4);inside.position.set(0,size.y*.25,front-size.z*.3);g.add(inside);
    const spill=new T.PointLight('#ffbf55',3,4,1.8);spill.position.set(0,size.y*.2,front+.4);g.add(spill);
  }
  // Panteones (1 o 2): al fondo de la franja de tumbas, con la puerta hacia el tablero (girados de 90 en 90°).
  for(let i=0,n=0;i<30&&n<1+(R(3001)<.5?1:0);i++){
    const a=R(3010+i)*Math.PI*2,x=Math.cos(a)*(radius+2.5),z=Math.sin(a)*(radius+2.5);
    const e=edge(x,z);if(e<2.2||e>GRAVES+.5||front(x,z)||!free(x,z,2.6))continue;
    blocked.push({x,z,r:2});n++;
    place('panteon',x,z,Math.round(Math.atan2(-x,-z)/(Math.PI/2))*Math.PI/2);
  }
  // Caminos (casillas del tablero, también fuera): ni tumbas ni valla encima; donde cruzan la valla queda una puerta.
  const road=new Set(openPaths(state).map(([x,z])=>x+','+z));
  const onRoad=(x,z)=>road.has(Math.round(x+(w-1)/2)+','+Math.round(z+(h-1)/2));
  // Filas de tumbas sobre la rejilla de casillas (una por casilla, una fila cada dos), como las lápidas del tablero, todas
  // mirando a +Z. Los huecos de la sala, también con tumba: se ve que ahí no se pisa.
  let k=0;
  for(let z=minZ-2*Math.ceil(GRAVES/2);z<=maxZ+GRAVES;z+=1)for(let x=minX-Math.ceil(GRAVES);x<=maxX+GRAVES;x+=1){
    k++;const e=edge(x,z),hole=e>.4&&e<.6&&x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ;
    if(!hole&&(Math.round(z-minZ)%2!==0||e<.45||e>GRAVES||R(4000+k)>.62))continue;
    if(onRoad(x,z))continue;
    const jx=x+(R(4100+k)-.5)*.2,jz=z+(R(4200+k)-.5)*.15;
    if(!free(jx,jz,.45))continue;
    const r=R(4300+k);
    if(r<.1&&e>1&&!front(jx,jz)&&free(jx,jz,1.4)){blocked.push({x:jx,z:jz,r:1.1});place('arbol',jx,jz,R(4400+k)*6.3,1.2+R(4500+k)*.5);continue;}
    if(r<.17){place('arbusto',jx,jz,R(4400+k)*6.3,.8+R(4500+k)*.4);continue;}
    place(r<.72?'lapida':'cruz',jx,jz,(R(4600+k)-.5)*.25,.9+R(4700+k)*.2,(R(4800+k)-.5)*.14);
  }
  // Valla que cierra el camposanto, con tramos caídos o que faltan.
  const fx0=minX-GRAVES-1,fx1=maxX+GRAVES+1,fz0=minZ-GRAVES-1,fz1=maxZ+GRAVES+1;
  k=0;
  for(let x=fx0;x<=fx1;x+=1.3)for(const z of [fz0,fz1]){k++;if(R(5000+k)<.7&&free(x,z,.5)&&!onRoad(x,z)&&!onRoad(x-.65,z)&&!onRoad(x+.65,z))place('valla',x,z,(R(5100+k)-.5)*.12);}
  for(let z=fz0+.65;z<=fz1;z+=1.3)for(const x of [fx0,fx1]){k++;if(R(5200+k)<.7&&free(x,z,.5)&&!onRoad(x,z)&&!onRoad(x,z-.65)&&!onRoad(x,z+.65))place('valla',x,z,Math.PI/2+(R(5300+k)-.5)*.12);}
  // Un par de bancos y troncos caídos a lo largo de la valla, por dentro.
  for(let i=0;i<4;i++){
    const side=Math.floor(R(5400+i)*4),t=R(5500+i);
    const x=side<2?fx0+1+t*(fx1-fx0-2):(side===2?fx0+.9:fx1-.9),z=side<2?(side===0?fz0+.9:fz1-.9):fz0+1+t*(fz1-fz0-2);
    if(edge(x,z)<.6||onRoad(x,z)||!free(x,z,.8))continue;
    blocked.push({x,z,r:.8});place(i<2?'banco':'tronco',x,z,side<2?(side===0?0:Math.PI):(side===2?Math.PI/2:-Math.PI/2));
  }
  // Bosque de fuera: árboles secos espesos y matorrales, en una rejilla con mucho desorden.
  k=0;
  for(let z=fz0-12;z<=fz1+12;z+=2)for(let x=fx0-12;x<=fx1+12;x+=2){
    k++;const jx=x+(R(6000+k)-.5)*1.4,jz=z+(R(6100+k)-.5)*1.4;
    if(jx>fx0-.6&&jx<fx1+.6&&jz>fz0-.6&&jz<fz1+.6)continue;
    if(Math.hypot(jx,jz)>radius+GRAVES+13)continue;
    const r=R(6200+k);
    if(r<.62&&!(front(jx,jz)&&Math.hypot(jx,jz)<radius+GRAVES+9))place('arbol',jx,jz,R(6300+k)*6.3,.8+R(6400+k)*.7);
    else if(r<.85)place('arbusto',jx,jz,R(6300+k)*6.3,.9+R(6400+k)*.6);
    else if(r<.9)place(R(6500+k)<.6?'lapida':'cruz',jx,jz,(R(6600+k)-.5)*.5,1,(R(6700+k)-.5)*.2);
  }
  // Velos de niebla baja en el borde del tablero (planos con un degradado suave); se mueven en draw().
  const veil=document.createElement('canvas');veil.width=veil.height=128;
  const vg=veil.getContext('2d'),grd=vg.createRadialGradient(64,64,0,64,64,64);
  grd.addColorStop(0,'rgba(235,240,232,.55)');grd.addColorStop(1,'rgba(235,240,232,0)');vg.fillStyle=grd;vg.fillRect(0,0,128,128);
  const veilTex=new T.CanvasTexture(veil),veils=[];
  // Cada banco son 3 capas apiladas (a ras de suelo, a media altura y más arriba, cada vez más tenues y algo más pequeñas):
  // así la niebla tiene altura y se traga el pie de los troncos poco a poco, sin un corte recto que los haga flotar.
  const layers=[[.02,1,1],[.3,.6,.9],[.65,.35,.8]];
  for(let i=0;i<14;i++){
    const a=i/14*Math.PI*2,r=radius*1.15+random(state.mapSeed,i+2000)*3,s=2.2+random(state.mapSeed,i+2100)*2;
    layers.forEach(([y,k,size],j)=>{
      const m=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:veilTex,transparent:true,depthWrite:false,opacity:.3*k}));
      m.scale.set(s*1.6*size,1,s*size);m.position.set(Math.cos(a)*r,y,Math.sin(a)*r);
      m.renderOrder=3;m.userData={x:m.position.x,z:m.position.z,phase:i*1.7+j*.9,k};stage.add(m);veils.push(m);
    });
  }
  return veils;
}

export function createIso(mount,onCell){
  let renderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});}
  catch{return null;}
  renderer.setPixelRatio(1);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.48;
  renderer.shadowMap.enabled=true;
  // Desde three.js r182 PCFSoftShadowMap ya no existe: PCFShadowMap suaviza con shadow.radius de cada luz.
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.domElement.setAttribute('aria-hidden','true');
  let statusRenderer=null;
  let hpOffset=null;
  /**
   * Pinta la barra de vida de una unidad. Suma la vida que el cliente aún no ha mostrado (golpes cuya animación no
   * ha llegado), así la barra baja cuando el golpe impacta y no en cuanto llega el estado del servidor.
   * Si vida + escudo superan el máximo, la barra se reparte entre ambos.
   */
  function paintHp(model,u){
    const hp=Math.max(0,Math.min(u.max,u.hp+(hpOffset?.(u.id)||0)));
    const guard=(u.effects?.shield?.value||0)+(u.effects?.barrier?.value||0);
    const total=Math.max(u.max,hp+guard);
    const ratio=Math.min(1,hp/u.max);
    model.hp.style.setProperty('--hp',(hp/total*100)+'%');
    model.hp.style.setProperty('--sh',(guard/total*100)+'%');
    model.label.classList.toggle('low',ratio>0&&ratio<=.3);
  }
  const labels=document.createElement('div');
  labels.className='iso-labels';
  const badges=document.createElement('div');
  badges.className='iso-labels iso-badges';
  mount.append(renderer.domElement,labels,badges);

  const scene=new T.Scene();
  scene.fog=new T.Fog('#100d1a',24,52);
  const stage=new T.Group();
  const figures=new T.Group();
  const transient=new T.Group();
  scene.add(stage,figures,transient);
  const sky=new T.HemisphereLight('#d9dcff','#2a1a33',2.3);
  scene.add(sky);
  const key=new T.DirectionalLight('#ffd6a8',2.7);
  key.position.set(-5,10,6);
  key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);
  key.shadow.radius=2;
  key.shadow.camera.left=key.shadow.camera.bottom=-12;
  key.shadow.camera.right=key.shadow.camera.top=12;
  key.shadow.camera.far=42;
  key.shadow.normalBias=.025;
  scene.add(key);
  const fill=new T.DirectionalLight('#9fa6ff',1.35);
  fill.position.set(5,6,-7);
  scene.add(fill);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,100);
  // Render a resolución completa con antialiasing (MSAA ×4): bordes suaves, sin el granulado de antes.
  const pixels=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,samples:4});
  const screen=new T.Scene();
  const screenCamera=new T.OrthographicCamera(-1,1,1,-1,0,2);
  screenCamera.position.z=1;
  const pixelMaterial=new T.ShaderMaterial({
    uniforms:{image:{value:pixels.texture},resolution:{value:new T.Vector2(1,1)},time:clock},
    vertexShader:`varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`#define DELUXE ${deluxe?'1.':'0.'}
      uniform sampler2D image; uniform vec2 resolution; uniform float time; varying vec2 tex;
      void main(){
        vec2 p=tex*resolution;
        vec4 base=texture2D(image,tex);
        // Brillo suave: muestras vecinas de las zonas más luminosas.
        vec3 glow=vec3(0.);
        for(int i=0;i<8;i++){
          float a=float(i)*.785398;
          vec2 o=vec2(cos(a),sin(a))*3.5/resolution;
          vec3 c=texture2D(image,tex+o).rgb;
          glow+=max(c-.62,0.);
        }
        gl_FragColor=vec4(base.rgb+glow*(DELUXE>0.?.16:.08),base.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // Gradación: sombras frías, luces cálidas, algo más de contraste.
        vec3 c=gl_FragColor.rgb;
        float l=dot(c,vec3(.299,.587,.114));
        c=mix(c,c*vec3(.92,.95,1.12),1.-smoothstep(.0,.45,l));
        c=mix(c,c*vec3(1.07,1.0,.9),smoothstep(.5,1.,l));
        c=mix(vec3(l),c,1.06);
        c=(c-.5)*1.05+.5;
        // Viñeta suave (sin tramado ni reducción de colores: cansaban la vista).
        vec2 v=tex-.5;
        c*=1.-dot(v,v)*(DELUXE>0.?.9:.3);
        gl_FragColor.rgb=clamp(c,0.,1.);
      }`,
    transparent:true,depthTest:false
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),pixelMaterial));
  const plane=new T.Plane(new T.Vector3(0,1,0),0);
  const ray=new T.Raycaster();
  const mouse=new T.Vector2();
  const world=new T.Vector3();
  const overlays=[];
  const torches=[];
  const torchLights=[];
  const gasPuffs=[];
  // Avisos de trampa en el suelo (aro y brillo del gas) y sus mallas compartidas.
  const trapMarks=[];
  /** Velos de niebla de los biomas abiertos (buildOpenGround), que se mecen en draw(). */
  let fogVeils=[];
  // Casilla bajo el ratón: mismo estilo que las de movimiento (relleno tenue + esquinas en «L» que laten), en blanco.
  const hoverMarker=new T.Mesh(flatTile,overlayMaterial('#ffffff',1,.18,1,.38,.19,1.15));
  hoverMarker.visible=false;
  hoverMarker.renderOrder=3;
  let dust=null;
  const models=new Map();
  const effects=[];
  const heroLamps=[];
  const fxLights=[];   // luces libres para efectos (Bola de fuego…): fijas en la escena y apagadas cuando no se usan
  const steps=new Map();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let stageKey='',state,active=false,hover=null,frame=0,viewWidth=0,viewHeight=0;
  let routeSignature='';
  const destinationPlane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  // Materiales del surco de la ruta.
  const grooveRim=new T.ShaderMaterial({
    uniforms:{time:clock,total:{value:1}},
    vertexShader:`attribute float along; varying float vAlong;
      void main(){vAlong=along;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time; uniform float total; varying float vAlong;
      void main(){
        // Destello que recorre el borde desde el héroe hasta el destino cada 1,4 s.
        float head=fract(time/1.4)*(total+.8)-.4;
        float glint=exp(-pow((vAlong-head)*3.2,2.));
        gl_FragColor=vec4(vec3(.36,.78,.5)*(1.+glint*1.4),.62+glint*.35);
      }`,
    transparent:true,depthWrite:false,side:T.DoubleSide});
  const grooveDeep=new T.MeshBasicMaterial({color:'#060c08',transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide});
  const grooveFloor=new T.MeshStandardMaterial({color:'#1d3a27',roughness:1,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide});
  let previousFrame=0;
  let magnification=1.13;
  // Zoom suave: la rueda cambia el objetivo y cada fotograma se acerca a él, manteniendo quieto el punto señalado.
  let zoomTarget=magnification,zoomFocus=null;
  // Desplazamiento de la cámara (para hacer zoom hacia donde apunta el ratón).
  const pan={x:0,z:0};
  const routeGroup=new T.Group();
  stage.add(routeGroup);
  // Área del hechizo apuntado.
  const areaGroup=new T.Group();
  stage.add(areaGroup);
  let areaSignature='';
  // Zona de En guardia!: misma forma única con «L» exteriores que las áreas de hechizo, en dorado.
  const guardGroup=new T.Group();
  stage.add(guardGroup);
  let guardSignature='';
  // Trampas de los héroes (Tramposa, Trampita): una marca en la casilla, que late.
  const snareGroup=new T.Group();
  stage.add(snareGroup);
  let snareSignature='';
  // Bombas de humo del Ninja: nubes grises sobre sus casillas.
  const smokeGroup=new T.Group();
  stage.add(smokeGroup);
  const smokePlane=new T.PlaneGeometry(1,1);
  // Tierra quemada (Mago): marcas de relleno, naranjas y planas, sobre el suelo que arde (el efecto bueno lo hace otro chat).
  const scorchGroup=new T.Group();
  stage.add(scorchGroup);
  let scorchSignature='';
  let smokeTex=null;
  /** Textura de nube (manchas blancas difusas con borde que se desvanece), hecha una sola vez por código. */
  function smokeTexture(){
    if(smokeTex)return smokeTex;
    const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
    let seed=7;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
    for(let k=0;k<40;k++){
      const x=6+rnd()*116,y=6+rnd()*116,r=18+rnd()*28;
      const grad=g.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,'rgba(255,255,255,.6)');grad.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle=grad;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
    }
    // Borde suave: se desvanece hacia fuera para que las casillas vecinas se fundan.
    g.globalCompositeOperation='destination-in';
    const fade=g.createRadialGradient(64,64,46,64,64,90);fade.addColorStop(0,'rgba(0,0,0,1)');fade.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=fade;g.fillRect(0,0,128,128);
    smokeTex=new T.CanvasTexture(c);smokeTex.colorSpace=T.SRGBColorSpace;
    return smokeTex;
  }
  let smokeSignature='',rotSignature='';
  const rotGroup=new T.Group();
  stage.add(rotGroup);

  function fit(){
    if(!state||!active)return;
    const lastRect=mount.getBoundingClientRect();
    if(!lastRect.width||!lastRect.height)return;
    if(lastRect.width!==viewWidth||lastRect.height!==viewHeight){
      viewWidth=lastRect.width;
      viewHeight=lastRect.height;
      const density=Math.min(2,window.devicePixelRatio||1);
      renderer.setPixelRatio(density);
      renderer.setSize(viewWidth,viewHeight,false);
      pixels.setSize(Math.max(1,Math.round(viewWidth*density)),Math.max(1,Math.round(viewHeight*density)));
      pixelMaterial.uniforms.resolution.value.set(pixels.width,pixels.height);
    }
    // Con la rueda se puede llevar la cámara hasta los bordes del tablero a cualquier zoom (antes, sin zoom, solo media mesa).
    const room=1;
    pan.x=clamp(pan.x,-state.width/2*room,state.width/2*room);
    pan.z=clamp(pan.z,-state.height/2*room,state.height/2*room);
    camera.position.set(17+pan.x,17.5,18+pan.z);
    camera.lookAt(pan.x,.25,pan.z);
    camera.updateMatrixWorld();
    const halfW=state.width/2+.55,halfH=state.height/2+.55;
    let sizeX=0,sizeY=0;
    // El encuadre se mide como si el tablero estuviera centrado: si no, al desplazar la cámara el tablero «se alejaba»
    // y la vista se iba alejando sola mientras se arrastraba con la rueda.
    for(const x of [-halfW,halfW])for(const z of [-halfH,halfH])for(const y of [-.75,1.1]){
      world.set(x+pan.x,y,z+pan.z).applyMatrix4(camera.matrixWorldInverse);
      sizeX=Math.max(sizeX,Math.abs(world.x));
      sizeY=Math.max(sizeY,Math.abs(world.y));
    }
    const aspect=viewWidth/viewHeight;
    const extent=Math.max(sizeY,sizeX/aspect)*1.07/magnification;
    camera.left=-extent*aspect;
    camera.right=extent*aspect;
    camera.top=extent;
    camera.bottom=-extent;
    camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(fit);
  observer.observe(mount);

  /** Cada modelo recibe copias de sus materiales: así puede destellar o desvanecerse solo. */
  function ownMaterials(model){
    const copies=new Map();
    model.materials=[];
    model.root.traverse(mesh=>{
      if(!mesh.isMesh)return;
      if(!copies.has(mesh.material)){const copy=mesh.material.clone();copies.set(mesh.material,copy);model.materials.push(copy);}
      mesh.material=copies.get(mesh.material);
    });
    model.baseEmissive=model.materials.map(m=>m.emissive?{color:m.emissive.clone(),intensity:m.emissiveIntensity}:null);
    // Grupo intermedio para las poses de acción (se reinicia en cada fotograma).
    const layer=new T.Group();
    model.root.remove(model.figure);layer.add(model.figure);model.root.add(layer);
    model.layer=layer;
  }
  /**
   * Aro fino en el suelo bajo enemigos e invocaciones: marca su casilla, para apuntarles sin dudar. Rojo apagado los enemigos,
   * violeta apagado lo invocado por ellos y azul lo invocado por los héroes.
   */
  const footGeometry=new T.RingGeometry(.37,.41,40).rotateX(-Math.PI/2),footMaterials={};
  // Borde oscuro algo más ancho: sin él, el aro se pierde en el suelo iluminado por velas y antorchas.
  const footEdge=new T.RingGeometry(.345,.435,40).rotateX(-Math.PI/2),footEdgeMaterial=new T.MeshBasicMaterial({color:'#000000',transparent:true,opacity:.45,depthWrite:false});
  function footRing(unit,holder){
    const color=!unit.enemy?'#6f9fc4':unit.minion?'#9276b8':'#b8574c';
    const material=footMaterials[color]??=new T.MeshBasicMaterial({color,transparent:true,opacity:.75,depthWrite:false,toneMapped:false});
    const foot=new T.Mesh(footGeometry,material);
    // El soporte está aplastado: se deshace su escala para que el aro salga redondo, justo por encima de las casillas pintadas.
    foot.scale.set(1/holder.scale.x,1/holder.scale.y,1/holder.scale.z);
    foot.position.y=.05/holder.scale.y;
    foot.renderOrder=4;
    const edge=new T.Mesh(footEdge,footEdgeMaterial);
    edge.renderOrder=3;foot.add(edge);
    holder.add(foot);
    return foot;
  }
  function removeModel(id){
    const model=models.get(id);
    if(!model)return;
    model.label.remove();model.fx?.remove();
    model.ring.geometry.dispose();
    model.shadow.parent?.remove(model.shadow);
    figures.remove(model.root);
    models.delete(id);
  }
  /** Poses de acción, golpe recibido y muerte, aplicadas encima de la animación de cada modelo. */
  /**
   * Poses de la Valkyria al usar cada habilidad. S = brazo de la lanza (arms[0]), O = el otro.
   * rotation.x negativo alza el brazo hacia delante/arriba; L es la capa de todo el cuerpo
   * (position.z hacia delante, rotation.x positivo inclina hacia delante).
   */
  /**
   * Arquero. B = brazo del arco (arms[0]), H = mano de la cuerda (arms[1]).
   * El arco se mantiene vertical en el mundo (o inclinado hacia atrás al tirar al cielo).
   */
  function bowPose(model,type,at,B,H,L,ease){
    if(!['draw','sky','toss','focus'].includes(type))return false;
    const seg=(a,b)=>ease(Math.min(1,Math.max(0,(at-a)/(b-a))));
    const holder=model.bowHolder??=B?.getObjectByName('held')||null;
    let tilt=0;
    if(type==='draw'||type==='sky'){
      const rel=type==='draw'?.58:.59;                     // suelta en bowRelease / duración
      const raise=seg(0,.22),pull=seg(.18,rel),snap=seg(rel,rel+.08),rest=seg(.8,1);
      const up=type==='sky'?.85:0;
      const hold=raise*(1-rest);
      B.rotation.x=-(1.5+up)*hold;B.rotation.z=.12*hold;
      // La mano tira de la cuerda hacia la cara y al soltar se abre hacia atrás.
      H.rotation.x=-(1.45+up)*hold+.55*pull*(1-snap)*hold-.2*snap*(1-rest);
      H.rotation.z=-.55*pull*(1-snap)*hold-.9*snap*(1-rest);
      L.rotation.y+=.42*hold;                              // de perfil para tensar
      L.position.z+=-.05*pull*(1-snap)+.07*snap*(1-rest);  // retroceso al soltar
      L.rotation.x+=(type==='sky'?-.16:-.04)*hold+.06*snap*(1-rest);
      L.position.y-=.03*pull*(1-snap);
      tilt=type==='sky'?-.8*hold:0;
    }else if(type==='toss'){
      const crouch=seg(0,.3)*(1-seg(.7,1)),fling=seg(.35,.55)*(1-seg(.75,1));
      L.position.y-=.12*crouch;L.rotation.x+=.35*crouch;
      H.rotation.x=-.4*crouch-1.2*fling;H.rotation.z=.2*crouch;
      B.rotation.x=.3*crouch;
    }else if(type==='focus'){
      const k=seg(0,.25)*(1-seg(.75,1));
      H.rotation.x=-2.5*k;H.rotation.z=.45*k;               // mano a la frente
      B.rotation.x=-.9*k;B.rotation.z=.25*k;
      L.rotation.x-=.08*k;L.position.y+=.04*k;
    }
    if(holder)holder.rotation.x=tilt-B.rotation.x;
    return true;
  }
  function spearPose(model,type,at,S,O,L,ease){
    const seg=(a,b)=>ease((at-a)/(b-a));
    // Ángulo de la lanza en el mundo (0 = vertical con la punta arriba, π/2 = al frente, π = punta abajo):
    // la mano gira para que siempre golpee con la punta, no con el regatón.
    const H=model.spearHolder;let aim=null;
    if(type==='thrust'){                        // recoger y lanzar la estocada
      const back=seg(0,.3),hit=seg(.3,.5),rest=seg(.7,1);
      const k=hit*(1-rest);
      S.rotation.x=-.5*back*(1-hit)-1.6*k;S.rotation.z=.25*back*(1-hit);
      O.rotation.x=.5*back*(1-hit)-.6*k;
      L.rotation.y+=.45*back*(1-hit)-.25*k;
      L.position.z+=-.1*back*(1-hit)+.22*k;L.rotation.x+=.18*k;
      aim=.08+1.25*back*(1-rest)+.25*k;
    }else if(type==='throw'){                   // lanza por encima del hombro y latigazo
      const wind=seg(0,.4),fly=seg(.4,.58),rest=seg(.7,1);
      S.rotation.x=-2.9*wind*(1-fly)-1.3*fly*(1-rest);S.rotation.z=.35*wind*(1-fly);
      O.rotation.x=-1.3*wind*(1-rest);O.rotation.z=-.3*wind*(1-rest);
      L.rotation.y+=.5*wind*(1-fly)-.35*fly*(1-rest);
      L.rotation.x+=-.12*wind*(1-fly)+.22*fly*(1-rest);L.position.z+=.12*fly*(1-rest);
      aim=.08+1.4*wind*(1-rest)+.15*fly*(1-rest);
    }else if(type==='slam'){                    // alzar la lanza con las dos manos y clavarla
      const lift=seg(0,.4),drop=seg(.4,.55),rest=seg(.75,1);
      const up=lift*(1-drop),down=drop*(1-rest);
      S.rotation.x=-2.9*up-1.1*down;O.rotation.x=-2.7*up-1.1*down;O.rotation.z=-.3*up;
      L.position.y+=.12*up-.08*down;L.rotation.x+=-.12*up+.35*down;L.position.z+=.08*down;
      aim=.08+2.3*down;
    }else if(type==='sweep'){                   // barrido de lado a lado
      const wind=seg(0,.3),cut=seg(.3,.65),rest=seg(.75,1);
      S.rotation.x=-1.4*(wind+cut>0?1:0)*(1-rest);
      S.rotation.z=(1.1*wind-2.2*cut)*(1-rest);
      O.rotation.x=-.5*(1-rest)*wind;
      L.rotation.y+=(.8*wind-1.7*cut)*(1-rest);L.rotation.x+=.12*cut*(1-rest);
      aim=.08+1.5*Math.max(wind,cut)*(1-rest);
    }else if(type==='raise'){                   // lanza al cielo (Furia, Eclipse)
      const up=seg(0,.35)*(1-seg(.75,1));
      S.rotation.x=-3.05*up;O.rotation.x=-.6*up;O.rotation.z=-1.1*up;
      L.position.y+=.1*up;L.rotation.x+=-.14*up;
    }else if(type==='guard'){                   // agacharse tras la lanza en guardia
      const k=seg(0,.3)*(1-seg(.75,1));
      S.rotation.x=-1.35*k;S.rotation.z=-.2*k;O.rotation.x=-1.1*k;O.rotation.z=.35*k;
      L.position.y-=.07*k;L.rotation.x+=.14*k;
      aim=.08+1.15*k;
    }else if(type==='leap'){                    // agacharse, volar con la lanza en alto y clavarla al caer
      const crouch=seg(0,.15)*(1-seg(.15,.3)),air=seg(.15,.35)*(1-seg(.62,.72)),stab=seg(.62,.72)*(1-seg(.85,1));
      L.position.y-=.1*crouch;L.rotation.x+=.25*crouch-.15*air+.4*stab;
      S.rotation.x=-.4*crouch-2.8*air-.9*stab;O.rotation.x=-1.6*air-.8*stab;O.rotation.z=-.5*air;
      aim=.08-.08*air+2.6*stab;
    }else if(type==='charge'){                  // lanza en ristre e inclinado hacia delante
      const k=seg(0,.15)*(1-seg(.85,1));
      S.rotation.x=-1.55*k;O.rotation.x=.6*k;
      L.rotation.x+=.32*k;L.position.z+=.08*k;
      aim=.08+1.5*k;
    }else if(type==='hop'){                     // saltito ligero
      const up=Math.sin(Math.min(1,at)*Math.PI);
      L.position.y+=.16*up;S.rotation.x=-.4*up;O.rotation.x=.4*up;
    }else return false;
    if(H&&aim!==null)H.rotation.x=aim-S.rotation.x;
    return true;
  }
  function actionLayer(model,now,type,at,walk){
    const [left,right]=model.arms||[];
    if(model.unit.classId==='tirador'&&left){
      model.bowHolder??=left.getObjectByName('held')||null;
      if(model.bowHolder)model.bowHolder.rotation.x=0;
    }
    if(model.unit.classId==='guardia'&&left){
      model.spearHolder??=left.getObjectByName('held')||null;
      if(model.spearHolder)model.spearHolder.rotation.x=.08;
    }
    const L=model.layer;
    L.position.set(0,0,0);L.rotation.set(0,0,0);L.scale.set(1,1,1);
    const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
    if(type&&left&&right){
      const up=Math.sin(Math.min(1,at)*Math.PI);
      if(type==='shoot'){                      // tensar y soltar
        const draw=ease(at/.6),release=at>.62?ease((at-.62)/.38):0;
        left.rotation.x=-1.45*(1-release*.6);left.rotation.z=-.1;
        right.rotation.x=-1.3*draw*(1-release)+.3*release;right.rotation.z=.5*draw*(1-release);
      }else if(type==='cast'){                 // alzar el báculo y descargar
        const raise=ease(at/.45),thrust=at>.45?ease((at-.45)/.3):0;
        right.rotation.x=-2.6*raise+1.1*thrust*(1-ease((at-.75)/.25));
        left.rotation.x=-1.1*up;left.rotation.z=-.4*up;
        L.position.y+=.06*up;
      }else if(type==='support'){              // báculo al cielo y brazos abiertos
        right.rotation.x=-2.9*up;left.rotation.x=-.5*up;left.rotation.z=-.9*up;
        L.position.y+=.09*up;
      }else if(type==='push'||type==='pull'){   // empujón o tirón con ambos brazos
        const push=type==='push'?Math.sin(at*Math.PI):(at<.4?ease(at/.4):1-ease((at-.4)/.6)*1.3);
        left.rotation.x=-1.5*push;right.rotation.x=-1.5*push;
        L.position.z+=type==='push'?.12*push:-.1*Math.max(0,at-.4);
      }else if(type==='melee'){                // giro del torso acompañando el golpe
        L.rotation.y+=at<.35?.35*ease(at/.35):.35-.8*ease((at-.35)/.4);
        L.position.z+=at>.35?.1*Math.sin((at-.35)/.65*Math.PI):0;
      }else if(type==='dash'){
        L.rotation.y+=Math.PI*2*ease(at);
      }else if(bowPose(model,type,at,left,right,L,ease)){
        // Poses con arco del Arquero (ver bowPose).
      }else if(spearPose(model,type,at,left,right,L,ease)){
        // Poses con lanza de la Valkyria (ver spearPose).
      }
    }else if(type&&!left){                      // criaturas sin brazos: saltito y estirón
      const up=Math.sin(Math.min(1,at)*Math.PI);
      if(type==='cast'||type==='support'){L.position.y+=.12*up;L.scale.y=1+.12*up;}
    }
    // Golpe recibido: retroceso desde el atacante, inclinación y destello.
    const hurt=model.hurt,ht=hurt?(now-hurt.start)/320:2;
    let flash=0;
    if(ht<1){
      // Los duros acusan menos el golpe: jefes un 30 % del retroceso, élites un 60 %.
      const heft=model.unit?.boss?.3:model.unit?.elite?.6:1;
      const k=Math.sin(ht*Math.PI)*heft,len=Math.hypot(hurt.dx,hurt.dz)||1,a=-model.root.rotation.y;
      const wx=hurt.dx/len,wz=hurt.dz/len;
      L.position.x+=(wx*Math.cos(a)-wz*Math.sin(a))*.14*k;
      L.position.z+=(wx*Math.sin(a)+wz*Math.cos(a))*.14*k;
      L.rotation.x-=.25*k;
      flash=(1-ht)*(1-ht)*(hurt.crit?1.4:1);
    }else if(hurt)model.hurt=null;
    // Muerte: cae hacia atrás, se hunde y se desvanece; después se retira.
    let fade=1;
    if(model.deathAt&&!model.dying&&now>=model.deathAt){model.dying=now;model.label.style.opacity='0';model.fx.style.display='none';model.ring.visible=false;if(model.foot)model.foot.visible=false;}
    if(model.dying){
      const dt=(now-model.dying)/950;
      if(dt>=1){removeModel(model.unit.id);return;}
      const fall=ease(dt/.55);
      if(model.ownDeath){}                       // modelos con animación de muerte propia (GLB): solo se desvanecen
      else if(left){L.rotation.x=-Math.PI/2*fall*.95;L.position.y=.1*fall-.25*ease((dt-.6)/.4);}
      // Sin brazos (flotantes, bichos): caen de lado y se hunden sin aplastarse (aplastados parecían un charco de moco).
      else{L.rotation.z=1.2*fall;L.position.y-=.35*fall;}
      fade=1-ease((dt-.45)/.55);
      flash=Math.max(flash,(1-dt)*.25);
    }
    if(model.materials){
      model.materials.forEach((m,i)=>{
        const base=model.baseEmissive[i];
        if(m.emissive&&base){
          if(flash>0){
            const dark=base.color.r+base.color.g+base.color.b<.02;
            m.emissive.setRGB(.9,.12,.08);
            m.emissiveIntensity=(dark?0:base.intensity)+flash*.35;
          }
          else if(model.flashed){m.emissive.copy(base.color);m.emissiveIntensity=base.intensity;}
        }
        const transparent=fade<1||m.userData.wasTransparent;
        if(fade<1&&!m.userData.fading){m.userData.fading=true;m.userData.wasTransparent=m.transparent;m.userData.opacity=m.opacity;m.transparent=true;m.needsUpdate=true;}
        if(m.userData.fading)m.opacity=(m.userData.opacity??1)*fade;
        void transparent;
      });
      model.flashed=flash>0;
    }
  }
  function clearTransient(){
    transient.clear();
    effects.length=0;
    for(const step of steps.values())step.resolve();
    steps.clear();
  }
  /** HD: muros altos de ladrillo al fondo y decorado (huesos, calaveras, velas, cascotes, charcos). */
  function dressStage(palette,mode,walls,holes,w,h,sconces=[]){
    if(openBiomes[mode])return dressOpen(walls,holes,w,h);
    // Cripta con las piezas de Meshy ya cargadas: muros de catacumba que siguen el contorno (cryptWalls).
    const kit=mode==='crypt'&&!!glbProp('columna');
    if(kit)cryptWalls(holes,w,h,sconces);
    const brick=tileMaterial(mode,0,WALL_ROW),brick2=tileMaterial(mode,2,WALL_ROW);
    const tall=(x,z,alongX)=>{
      for(let k=0;k<3;k++){
        const c=piece(stage,'cube','#3a3d50',x,.3+k*.55,z,alongX?1:.3,.55,alongX?.3:1);
        if(brick){c.material=k%2?brick2:brick;c.castShadow=true;}
      }
      const cap=piece(stage,'cube','#2a2c3a',x,1.95,z,alongX?1.04:.38,.12,alongX?.38:1.04);cap.castShadow=true;
    };
    if(!kit&&mode!=='arcane'){
      for(let x=0;x<w;x++){if(!holes.has(x)){const c=logical(state,x);tall(c.x,c.z-.65,true);}}
      for(let z=0;z<h;z++){if(!holes.has(z*w)){const c=logical(state,z*w);tall(c.x-.65,c.z,false);}}
    }
    let candles=0;
    // Siempre el mismo número de luces en escena: si cambia, Three.js recompila TODOS los shaders, y eso
    // congelaba unos segundos la entrada a cada combate (cada mapa traía un número distinto de velas).
    for(let pos=0;pos<w*h;pos++){
      if(walls.has(pos)||holes.has(pos)||state.water?.includes(pos)||state.traps?.some(t=>t.pos===pos))continue;
      const v=random(state.mapSeed,pos+5003),c=logical(state,pos),ox=(random(state.mapSeed,pos+71)-.5)*.5,oz=(random(state.mapSeed,pos+13)-.5)*.5;
      if(v<.05&&mode!=='arcane'){                 // huesos y calavera (en la cripta, el montón de huesos de Meshy)
        const pile=kit&&glbProp('huesos');
        if(pile){pile.position.set(c.x+ox,0,c.z+oz);pile.rotation.y=v*120;stage.add(pile);continue;}
        for(let i=0;i<3;i++){const b=piece(stage,'cube','#d9cfb8',c.x+ox+(i-1)*.1,.03,c.z+oz,.22,.04,.05);b.rotation.y=v*40+i;b.castShadow=true;}
        if(v<.025){const sk=piece(stage,'orb','#e6dcc4',c.x+ox,.09,c.z+oz+.15,.16,.13,.16);sk.castShadow=true;piece(stage,'cube','#201a1a',c.x+ox-.03,.1,c.z+oz+.23,.03,.03,.01);piece(stage,'cube','#201a1a',c.x+ox+.03,.1,c.z+oz+.23,.03,.03,.01);}
      }else if(v<.075&&candles<7&&mode!=='arcane'){ // velas con su propia luz
        candles++;
        const cluster=kit&&glbProp('velas');
        if(cluster){cluster.position.set(c.x+ox,0,c.z+oz);cluster.rotation.y=v*80;stage.add(cluster);}
        else for(const [dx,dz,hh] of [[0,0,.22],[.09,.05,.15],[-.07,.08,.11]]){
          const cdl=piece(stage,'column','#e8dcc0',c.x+ox+dx,hh/2,c.z+oz+dz,.06,hh,.06);cdl.castShadow=true;
          piece(stage,'gem','#ffcf6b',c.x+ox+dx,hh+.04,c.z+oz+dz,.05,.09,.05,true);
        }
        const l=new T.PointLight('#ffb15a',5,3.2,2);l.position.set(c.x+ox,.45,c.z+oz);stage.add(l);torchLights.push(l);
        const halo=piece(stage,'orb','#ffb15a',c.x+ox,.28,c.z+oz,.45,.45,.45,true);
        halo.material=new T.MeshBasicMaterial({color:'#ffb15a',transparent:true,opacity:.12,depthWrite:false,blending:T.AdditiveBlending});
      }else if(v<.11){                             // cascotes
        for(let i=0;i<4;i++){const r=piece(stage,'cube',palette[i%palette.length],c.x+ox+(random(state.mapSeed,pos+i)-.5)*.4,.04,c.z+oz+(random(state.mapSeed,pos+i+9)-.5)*.4,.09+.05*i%2,.07,.08);r.rotation.y=i*1.3;r.castShadow=true;}
      }else if(v<.13&&mode==='crypt'){             // charco que refleja las luces
        const p=piece(stage,'disc','#2a3448',c.x+ox*.5,.006,c.z+oz*.5,.42,.004,.3);
        p.material=new T.MeshStandardMaterial({color:'#3a4660',roughness:.12,metalness:.35,transparent:true,opacity:.7});
      }
    }
    for(;candles<7;candles++){const l=new T.PointLight('#ffb15a',0,3.2,2);l.position.set(0,-6,0);stage.add(l);}
    // Luces de los héroes: un juego fijo de 4 que sigue a cada héroe vivo (ver draw), por el mismo motivo.
    heroLamps.length=0;
    for(let i=0;i<4;i++){const l=new T.PointLight('#ffe6c4',0,2.6,2);l.position.set(0,-6,0);stage.add(l);heroLamps.push(l);}
    fxLights.length=0;
    for(let i=0;i<2;i++){const l=new T.PointLight('#ff8a3a',0,5,2);l.position.set(0,-6,0);stage.add(l);fxLights.push(l);}
  }
  /**
   * Suelo de la cripta: una sola malla de losas bajo el tablero que sigue fuera de él y se pierde en la oscuridad. Por el
   * lado de la cámara (sur y este; el norte y el oeste los cierra el muro), sarcófagos en fila, escombros, velas y
   * tocones de columna rotos: nada alto, que taparía el tablero.
   */
  function buildCryptSurround(stage,state,holes,w,h){
    const a=logical(state,0),b=logical(state,w*h-1);
    const x0=Math.min(a.x,b.x)-.5,x1=Math.max(a.x,b.x)+.5,z0=Math.min(a.z,b.z)-.5,z1=Math.max(a.z,b.z)+.5;
    const radius=Math.hypot(w,h)/2,fog={color:'#05040a',from:radius*.9,to:radius+6};
    // Una sola malla de losas (tiles/crypt_floor.jpg: 8×8 casillas sacadas del tileset) bajo el tablero y alrededor, que se
    // funde con la oscuridad lejos del centro. Las casillas de vacío de la sala, un hoyo negro encima.
    const tex=groundRepeat('tiles/crypt_floor.jpg').clone();tex.needsUpdate=true;
    const cx=(x0+x1)/2,cz=(z0+z1)/2,S=80;
    tex.repeat.set(S/8,S/8);tex.offset.set(((cx-S/2-x0)%8)/8,((z0-cz-S/2)%8)/8);   // juntas alineadas con las casillas
    const ground=new T.Mesh(new T.PlaneGeometry(S,S).rotateX(-Math.PI/2),fadeMaterial(new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:2,roughness:.9,metalness:0}),fog));
    ground.position.set(cx,-.002,cz);ground.receiveShadow=true;stage.add(ground);
    ground.material.color.set('#6c6a78');                               // fuera del tablero, más oscuro
    // Casillas jugables: cada una saca al azar una de las 8 losas sin huesos del tileset (tiles/crypt.png, de la más sana a la más
    // rota, con peso decreciente) y la gira 0/90/180/270°, así el suelo no repite un dibujo fijo. A pleno color y con una
    // cuadrícula tenue, para que se lea dónde se puede pisar.
    const pts=[],uvs=[],idx=[],lines=[],inset=.006;
    for(let p=0;p<w*h;p++){
      if(holes.has(p)||state.water?.includes(p))continue;
      const c=logical(state,p),n=pts.length/3;
      let t=0,acc=random(state.mapSeed,p+9100)*FLOOR_WEIGHT_TOTAL;while(t<FLOOR_TILES-1&&(acc-=FLOOR_WEIGHTS[t])>0)t++;
      const u0=(t%TILE_COLS)/TILE_COLS+inset,u1=(t%TILE_COLS+1)/TILE_COLS-inset;
      const v1=1-Math.floor(t/TILE_COLS)/TILE_ROWS-inset,v0=1-(Math.floor(t/TILE_COLS)+1)/TILE_ROWS+inset;
      const corners=[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],rot=Math.floor(random(state.mapSeed,p+9200)*4);
      [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].forEach(([dx,dz],i)=>{pts.push(c.x+dx,0,c.z+dz);uvs.push(...corners[(i+rot)%4]);});
      idx.push(n,n+3,n+1,n+1,n+3,n+2);
      lines.push(c.x-.5,.004,c.z-.5,c.x+.5,.004,c.z-.5, c.x-.5,.004,c.z-.5,c.x-.5,.004,c.z+.5, c.x+.5,.004,c.z-.5,c.x+.5,.004,c.z+.5, c.x-.5,.004,c.z+.5,c.x+.5,.004,c.z+.5);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    const boardTex=tileAtlas('tiles/crypt.png');
    const board=new T.Mesh(geo,new T.MeshStandardMaterial({map:boardTex,bumpMap:boardTex,bumpScale:2,roughness:.88,metalness:0}));
    board.receiveShadow=true;stage.add(board);
    const grid=new T.BufferGeometry();grid.setAttribute('position',new T.Float32BufferAttribute(lines,3));
    stage.add(new T.LineSegments(grid,new T.LineBasicMaterial({color:'#000000',transparent:true,opacity:.4})));
    for(const pos of holes){const c=logical(state,pos);piece(stage,'cube','#020104',c.x,.0,c.z,1.002,.006,1.002);}
    const R=i=>random(state.mapSeed,i),blocked=[];
    const free=(x,z,r)=>!blocked.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+r);
    const place=(name,x,z,rot,scale=1)=>{const o=glbProp(name,fog);if(!o)return;o.position.set(x,0,z);o.rotation.y=rot;o.scale.setScalar(scale);stage.add(o);};
    // Fila de sarcófagos a lo largo de cada lado, a 2 casillas, con huecos; detrás, tocones de columna rotos.
    let k=0;
    for(let x=x0+.5;x<x1+4;x+=1.4){k++;const z=z1+1.6;if(R(7000+k)<.35)continue;blocked.push({x,z,r:.6});place('sarcofago',x,z,(R(7100+k)-.5)*.1);}
    for(let z=z0+.5;z<z1;z+=1.4){k++;const x=x1+1.6;if(R(7000+k)<.35)continue;blocked.push({x,z,r:.6});place('sarcofago',x,z,Math.PI/2+(R(7100+k)-.5)*.1);}
    for(let x=x0;x<x1+5;x+=2.8){k++;const z=z1+3.4;blocked.push({x,z,r:.5});place('columna',x,z,R(7200+k)*6,.32+R(7300+k)*.12);}
    for(let z=z0;z<z1+3;z+=2.8){k++;const x=x1+3.4;blocked.push({x,z,r:.5});place('columna',x,z,R(7200+k)*6,.32+R(7300+k)*.12);}
    // Escombros con huesos y velas sueltos entre medias.
    for(let i=0;i<24;i++){
      const east=R(7400+i)<.45,t=R(7500+i),d=.8+R(7600+i)*4.5;
      const x=east?x1+d:x0+t*(x1-x0+4),z=east?z0+t*(z1-z0+3):z1+d;
      if(!free(x,z,.5))continue;blocked.push({x,z,r:.5});
      place(R(7700+i)<.6?'escombros':'velas',x,z,R(7800+i)*6.3,.6+R(7900+i)*.4);
    }
  }

  // ───────────────────────── Santuario arcano (bioma `arcane`, Acto 3) ─────────────────────────
  /** Cielo de estrellas: fondo de la escena pintado en un canvas (estrellas y nubes de nebulosa grises muy tenues). */
  let starTexture=null;
  function starSky(){
    if(!starTexture){
      const c=document.createElement('canvas');c.width=1920;c.height=1200;
      const g=c.getContext('2d');g.fillStyle='#010103';g.fillRect(0,0,c.width,c.height);
      // Generador propio (mulberry32): con `random(semilla,i)` las coordenadas x e y salían correladas y las estrellas
      // quedaban en fila.
      let t=4242;
      const next=()=>{t=(t+0x6D2B79F5)|0;let r=Math.imul(t^(t>>>15),1|t);r=(r+Math.imul(r^(r>>>7),61|r))^r;return((r^(r>>>14))>>>0)/4294967296;};
      const R=()=>next();
      // Nebulosa: manchas grandes y suaves, casi grises (un toque frío), para que el vacío no sea un negro plano.
      for(let i=0;i<14;i++){
        const x=R(i)*c.width,y=(.25+R(i+50)*.5)*c.height,r=120+R(i+90)*320;
        const grad=g.createRadialGradient(x,y,0,x,y,r);
        const tone=i%3===0?'120,130,170':i%3===1?'150,150,160':'110,120,150';
        grad.addColorStop(0,'rgba('+tone+','+(.08+R(i+130)*.08)+')');grad.addColorStop(1,'rgba('+tone+',0)');
        g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);
      }
      // Estrellas: muchas diminutas y unas pocas grandes con halo.
      for(let i=0;i<1400;i++){
        // El render baja la resolución (píxel grande): estrellas de 2 a 5 px para que no desaparezcan.
        const x=R(i+1000)*c.width,y=R(i+5000)*c.height,b=R(i+9000),size=b>.985?5:b>.9?3.5:2.2;
        g.fillStyle='rgba('+(200+Math.round(R(i+13000)*55))+','+(210+Math.round(R(i+17000)*45))+',255,'+(.35+b*.65)+')';
        g.fillRect(x,y,size,size);
        if(b>.985){const halo=g.createRadialGradient(x,y,0,x,y,16);halo.addColorStop(0,'rgba(220,230,255,.55)');halo.addColorStop(1,'rgba(220,230,255,0)');g.fillStyle=halo;g.fillRect(x-16,y-16,32,32);}
      }
      starTexture=new T.CanvasTexture(c);starTexture.colorSpace=T.SRGBColorSpace;
    }
    return starTexture;
  }
  /** Escuadra de hierro que sujeta la cesta del brasero al muro (`side` 'w': muro al oeste, 'n': al norte): placa
   *  clavada en la pared, brazo horizontal hasta debajo de la cesta y tirante en diagonal. */
  function wallBracket(stage,side,x,z){
    const iron='#1d1b22',w=side==='w',at=(d,y,sx,sy,sd)=>piece(stage,'cube',iron,w?x+d:x,y,w?z:z+d,w?sd:sx,sy,w?sx:sd);
    at(.02,.98,.11,.36,.04);                                  // placa
    at(.17,1.08,.06,.05,.32);                                 // brazo
    const strut=at(.16,.97,.05,.05,.33);                      // tirante
    if(w)strut.rotation.z=.6;else strut.rotation.x=-.6;
    at(.3,1.1,.2,.03,.2);                                     // bandeja bajo la cesta
  }
  /** Roca flotante: losa de piedra con un pedrusco en punta colgando por debajo (para pebeteros y ruinas de fuera). */
  function rockIsland(group,x,y,z,size,seed,fog=null){
    const stone=fog?'#3a3a44':'#6e6d76',under='#3c3b44';
    const top=piece(group,'cube',stone,x,y,z,size,.3,size);top.receiveShadow=true;top.castShadow=true;
    const cone=piece(group,'cone',under,x,y-.15-size*.55,z,size*.8,size*1.1,size*.8);cone.rotation.x=Math.PI;cone.rotation.y=random(seed,3)*3;
    return top;
  }
  /** Sitios de las tres luces del Santuario: rocas flotantes detrás del tablero (norte), a 1,6 casillas del borde. */
  function arcaneLights(state,w,h){
    const a=logical(state,0),b=logical(state,w*h-1);
    const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),z0=Math.min(a.z,b.z);
    return [.08,.5,.92].map(f=>[x0+(x1-x0)*f,z0-1.7,'float']);
  }
  /**
   * Santuario arcano: plataformas de piedra clara flotando en un vacío negro con estrellas (docs/actos.md §5).
   * Suelo de losas (tiles/arcane_floor.jpg, UV del mundo) con canto de roca; bajo cada casilla cuelgan pedruscos, más
   * largos en los bordes. Las casillas de vacío de la sala son huecos de verdad (se ve el cielo por ellos). Alrededor,
   * rocas a la deriva y ruinas sobre islotes (columnas, arcos, estanterías, cristales).
   */
  function buildArcaneStage(stage,state,holes,w,h){
    const a=logical(state,0),b=logical(state,w*h-1);
    const x0=Math.min(a.x,b.x)-.5,x1=Math.max(a.x,b.x)+.5,z0=Math.min(a.z,b.z)-.5,z1=Math.max(a.z,b.z)+.5;
    const cx=(x0+x1)/2,cz=(z0+z1)/2,R=i=>random(state.mapSeed,i);
    const ground=(x,z)=>x>=0&&x<w&&z>=0&&z<h&&!holes.has(z*w+x);
    // Cielo: un plano enorme detrás del tablero, mirando a la cámara (dentro de su alcance), sin niebla.
    const view=new T.Vector3(17,17.5,18).normalize();
    const sky=new T.Mesh(new T.PlaneGeometry(160,100),new T.MeshBasicMaterial({map:starSky(),fog:false,depthWrite:false}));
    sky.position.set(cx,0,cz).addScaledVector(view,-45);sky.lookAt(sky.position.clone().add(view));sky.renderOrder=-10;
    stage.add(sky);
    // Losas: una malla con UV del mundo y su cuadrícula tenue.
    const pts=[],uvs=[],idx=[],lines=[];
    for(let p=0;p<w*h;p++){
      if(holes.has(p))continue;
      const c=logical(state,p),n=pts.length/3;
      for(const [dx,dz] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){pts.push(c.x+dx,0,c.z+dz);uvs.push((c.x+dx-x0)/4,(z0-c.z-dz)/4);}
      idx.push(n,n+3,n+1,n+1,n+3,n+2);
      lines.push(c.x-.5,.004,c.z-.5,c.x+.5,.004,c.z-.5, c.x-.5,.004,c.z-.5,c.x-.5,.004,c.z+.5, c.x+.5,.004,c.z-.5,c.x+.5,.004,c.z+.5, c.x-.5,.004,c.z+.5,c.x+.5,.004,c.z+.5);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    const tex=groundRepeat('tiles/arcane_floor.jpg');
    // Losas teñidas de gris medio: blancas del todo, el verde del movimiento apenas se veía encima.
    const floor=new T.Mesh(geo,new T.MeshStandardMaterial({color:'#8d8c94',map:tex,bumpMap:tex,bumpScale:2,roughness:.85,metalness:0}));
    floor.receiveShadow=true;stage.add(floor);
    const grid=new T.BufferGeometry();grid.setAttribute('position',new T.Float32BufferAttribute(lines,3));
    stage.add(new T.LineSegments(grid,new T.LineBasicMaterial({color:'#000000',transparent:true,opacity:.3})));
    // Canto de cada casilla y pedruscos colgando (los del borde, más largos).
    const side=new T.MeshStandardMaterial({color:'#77767f',map:tex,roughness:.95,metalness:0});
    const rock=new T.MeshStandardMaterial({color:'#4a4952',roughness:1,metalness:0,flatShading:true});
    const block=new T.BoxGeometry(1,.42,1),spike=new T.ConeGeometry(.5,1,5).rotateX(Math.PI);
    for(let p=0;p<w*h;p++){
      if(holes.has(p))continue;
      const x=p%w,z=Math.floor(p/w),c=logical(state,p);
      const body=new T.Mesh(block,side);body.position.set(c.x,-.215,c.z);body.receiveShadow=true;stage.add(body);
      const edge=!ground(x-1,z)||!ground(x+1,z)||!ground(x,z-1)||!ground(x,z+1);
      const count=edge?1+Math.floor(R(p+300)*2):R(p+300)<.5?1:0;
      for(let i=0;i<count;i++){
        const len=(edge?.9:.5)+R(p*3+i+400)*(edge?1.4:.6),wide=.45+R(p*3+i+700)*.5;
        const m=new T.Mesh(spike,rock);m.scale.set(wide,len,wide);
        m.position.set(c.x+(R(p*5+i+800)-.5)*.5,-.42-len/2,c.z+(R(p*5+i+900)-.5)*.5);m.rotation.y=R(p+i+1000)*6;
        stage.add(m);
      }
    }
    // Alrededor: islotes con ruinas y rocas a la deriva, lejos del tablero (nada encima ni delante de las casillas).
    const fog={color:'#020206',from:Math.hypot(w,h)/2+4,to:Math.hypot(w,h)/2+22};
    const spots=[];
    const clear=(x,z,r)=>x<x0-r-1||x>x1+r+1||z<z0-r-1||z>z1+r+1;
    for(let i=0;i<60&&spots.length<14;i++){
      const ang=R(1200+i)*Math.PI*2,dist=Math.hypot(w,h)/2+3+R(1300+i)*9;
      const x=cx+Math.cos(ang)*dist,z=cz+Math.sin(ang)*dist*.8;
      if(!clear(x,z,1)||spots.some(o=>Math.hypot(o.x-x,o.z-z)<3))continue;
      spots.push({x,z});
      const y=-1.2+R(1400+i)*2.2,size=.9+R(1500+i)*1.4;
      const group=new T.Group();group.position.y=y;stage.add(group);
      rockIsland(group,x,-.15,z,size,state.mapSeed+i,fog);
      const name=['arcColumna','arcArco','arcColumna','arcPebetero','arcColumna'][i%5];
      const prop=glbProp(name,fog);
      if(prop){prop.position.set(x,0,z);prop.rotation.y=R(1600+i)*6.3;prop.scale.setScalar(Math.min(1,size*.8));group.add(prop);}
    }
    for(let i=0;i<40;i++){
      const ang=R(2000+i)*Math.PI*2,dist=Math.hypot(w,h)/2+1.5+R(2100+i)*14;
      const x=cx+Math.cos(ang)*dist,z=cz+Math.sin(ang)*dist*.85;
      if(!clear(x,z,.3))continue;
      const sz=.15+R(2200+i)*.5;
      const m=new T.Mesh(new T.DodecahedronGeometry(sz,0),rock);m.position.set(x,-2.5+R(2300+i)*4.5,z);m.rotation.set(R(2400+i)*3,R(2500+i)*3,0);
      stage.add(m);
    }
  }
  /**
   * Muros de la cripta (catacumbas bajo la catedral) hechos con las piezas de Meshy (models/cripta/). Siguen el contorno
   * del tablero por detrás (lados norte y oeste de cada casilla de suelo que no tiene suelo al lado): altos si no tapan
   * suelo desde la cámara y bajos si lo taparían (un pretil alrededor de los huecos de dentro de la sala).
   * Cuerpo de sillares (tiles/crypt_wall.jpg) con zócalo y cornisa; delante, tramos con nicho de calaveras, hornacina con
   * santo, estandarte o pilastra, una puerta en arco, columnas en las esquinas y cada 3 tramos. `sconces`: tramos con
   * brasero (no llevan otro adorno). En la sala del Rey Osario, el trono en un ábside al fondo con alfombra y lámparas.
   */
  function cryptWalls(holes,w,h,sconces){
    const ground=(x,z)=>x>=0&&x<w&&z>=0&&z<h&&!holes.has(z*w+x);
    const H=2.3,TH=.42,R=i=>random(state.mapSeed,i);
    const add=(name,x,y,z,rot=0,scale=1)=>{const o=glbProp(name);if(!o)return null;o.position.set(x,y,z);o.rotation.y=rot;o.scale.setScalar(scale);stage.add(o);return o;};
    const segs=[];
    for(let z=0;z<h;z++)for(let x=0;x<w;x++){
      if(!ground(x,z))continue;
      const c=logical(state,z*w+x);
      // Alto solo si no tapa suelo: la cámara mira desde +X+Z, así que un muro de 2,3 cubre unas 3 casillas hacia −X−Z.
      const hides=(xa,xb,za,zb)=>{for(let zz=za;zz<=zb;zz++)for(let xx=xa;xx<=xb;xx++)if(ground(xx,zz))return true;return false;};
      if(!ground(x,z-1))segs.push({x,z,c,north:true,tall:!hides(x-3,x,z-3,z-1)});
      if(!ground(x-1,z))segs.push({x,z,c,north:false,tall:!hides(x-3,x-1,z-3,z)});
    }
    // Los braseros van en muros altos: el que caiga en un pretil se muda a un tramo alto (repartidos a lo largo del muro).
    const spot=s=>s.north?[s.c.x,s.c.z-.55,'n']:[s.c.x-.55,s.c.z,'w'];
    const keyOf=([x,z])=>Math.round(x*2)+','+Math.round(z*2);
    const tallSegs=segs.filter(s=>s.tall),tallKeys=new Set(tallSegs.map(s=>keyOf(spot(s))));
    sconces.forEach((p,i)=>{if(p&&!tallKeys.has(keyOf(p))&&tallSegs.length)sconces[i]=spot(tallSegs[Math.floor(tallSegs.length*(i+.5)/sconces.length)]);});
    const lit=new Set(sconces.filter(Boolean).map(keyOf));
    // Sala del trono: ábside de 3 tramos en el centro del muro norte más largo (si hay 5 seguidos).
    const king=state.units?.some(u=>u.look==='skeletonking'&&u.hp>0);
    const row=segs.filter(s=>s.north&&s.tall&&s.z===Math.min(...segs.filter(t=>t.north&&t.tall).map(t=>t.z)));
    const apse=king&&row.length>=5?row[Math.floor(row.length/2)]:null;
    const inApse=s=>apse&&s.north&&s.z===apse.z&&Math.abs(s.x-apse.x)<=1;
    // Puerta: un tramo alto del norte (lejos del ábside), con los de al lado sin adornos.
    const doorList=segs.filter(s=>s.north&&s.tall&&!inApse(s)&&(!apse||Math.abs(s.x-apse.x)>2));
    const door=doorList.length?doorList[Math.floor(R(9100)*doorList.length)]:null;
    segs.forEach((s,i)=>{
      const {c,north,tall}=s,hh=tall?H:.55;
      if(inApse(s))return;
      // Cuerpo del muro, zócalo y cornisa.
      const cx=north?c.x:c.x-.5-TH/2,cz=north?c.z-.5-TH/2:c.z;
      const body=new T.Mesh(new T.BoxGeometry(north?1:TH,hh,north?TH:1),cryptWallMaterial(i,hh));
      body.position.set(cx,hh/2,cz);body.castShadow=body.receiveShadow=true;stage.add(body);
      piece(stage,'cube','#1b1922',cx,hh+.05,cz,north?1.02:TH+.1,.1,north?TH+.1:1.02).castShadow=true;
      piece(stage,'cube','#26232e',cx+(north?0:.04),.08,cz+(north?.04:0),north?1:TH+.08,.16,north?TH+.08:1);
      if(!tall)return;
      // Cara del muro: z = c.z−.5 (norte, mira a +Z) o x = c.x−.5 (oeste, mira a +X).
      const fx=north?c.x:c.x-.5,fz=north?c.z-.5:c.z,rot=north?0:Math.PI/2;
      const key=Math.round((north?c.x:c.x-.55)*2)+','+Math.round((north?c.z-.55:c.z)*2);
      // Pilastra cada 3 tramos y columna en la esquina donde se juntan el muro norte y el oeste.
      if((north?s.x:s.z)%3===0)add('columna',north?c.x-.5:fx+.02,0,north?fz+.02:c.z-.5,rot);
      if(north&&!ground(s.x-1,s.z))add('columna',c.x-.5-TH/2,0,c.z-.5-TH/2,0,1.08);
      if(s===door){add('puerta',fx,0,fz-.02,rot,1.15);return;}
      if(lit.has(key)||(door&&north&&s.z===door.z&&Math.abs(s.x-door.x)===1))return;
      const r=R(9200+i);
      if(r<.2)add('muroNicho',fx,0,fz-.04,rot);
      else if(r<.3)add('hornacina',fx,0,fz-.05,rot);
      else if(r<.42||king&&r<.7)add('estandarte',fx+(north?0:.04),.8,fz+(north?.04:0),rot);
      else if(r<.5)add('muroLiso',fx,0,fz-.03,rot);
    });
    if(apse){
      // Ábside del trono: suelo, muro del fondo, el trono, velas y estandartes; alfombra hasta el centro.
      const {c}=apse,D=1.7,bz=c.z-.5-D;
      const floor=piece(stage,'cube','#2a2733',c.x,-.03,c.z-.5-D/2,3,.06,D);floor.receiveShadow=true;
      const top=tileMaterial('crypt',0,0);if(top)floor.material=top;
      // Solo el muro del fondo: los laterales taparían el trono desde la cámara; en las esquinas, columnas.
      add('columna',c.x-1.5,0,bz+.25,0,1.15);add('columna',c.x+1.5,0,bz+.25,0,1.15);
      for(const [x,z,sx,sz] of [[c.x,bz-TH/2,3+2*TH,TH]]){
        const m=new T.Mesh(new T.BoxGeometry(sx,H+.4,sz),cryptWallMaterial(1,H+.4));m.position.set(x,(H+.4)/2,z);m.castShadow=m.receiveShadow=true;stage.add(m);
        piece(stage,'cube','#1b1922',x,H+.45,z,sx+.06,.1,sz+.06);
      }
      add('trono',c.x,0,bz+.75,0);
      // La antorcha del medio de la sala pasa a ser un brasero delante del trono (mismo número de luces).
      if(sconces.length>1)sconces[1]=[c.x+.95,bz+1.35,'apse'];
      add('velas',c.x-1,0,bz+.55);add('velas',c.x+1,0,bz+.55);
      add('estandarte',c.x-.9,.9,bz+.03);add('estandarte',c.x+.9,.9,bz+.03);
      add('columna',c.x-1.5,0,c.z-.5);add('columna',c.x+1.5,0,c.z-.5);
      add('lampara',c.x-2,2.35,c.z+.8);add('lampara',c.x+2,2.35,c.z+.8);
      const len=Math.min(h-apse.z,Math.ceil(h*.6))+D;
      const rug=document.createElement('canvas');rug.width=64;rug.height=256;
      const g=rug.getContext('2d');g.fillStyle='#4a0f17';g.fillRect(0,0,64,256);g.fillStyle='#6d1a22';g.fillRect(8,0,48,256);
      g.fillStyle='#b08a3e';g.fillRect(5,0,3,256);g.fillRect(56,0,3,256);
      for(let y=16;y<256;y+=48){g.save();g.translate(32,y);g.rotate(Math.PI/4);g.strokeStyle='#8a2b8f';g.lineWidth=2;g.strokeRect(-9,-9,18,18);g.restore();}
      const tex=new T.CanvasTexture(rug);tex.colorSpace=T.SRGBColorSpace;tex.wrapT=T.RepeatWrapping;tex.repeat.set(1,len/4);
      const carpet=new T.Mesh(new T.PlaneGeometry(1.1,len).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:tex,roughness:1}));
      carpet.position.set(c.x,.006,bz+len/2+.3);carpet.receiveShadow=true;stage.add(carpet);
    }
  }
  /** Decorado de un bioma abierto: hojas secas, ramitas, piedras y matas de hierba sueltas. Sin velas, pero con el mismo
   *  juego fijo de luces que dressStage (7 de velas apagadas, 4 de héroes y 2 de efectos) para no recompilar shaders. */
  function dressOpen(walls,holes,w,h){
    for(let pos=0;pos<w*h;pos++){
      if(walls.has(pos)||holes.has(pos)||state.water?.includes(pos)||state.traps?.some(t=>t.pos===pos))continue;
      const v=random(state.mapSeed,pos+5003),c=logical(state,pos),ox=(random(state.mapSeed,pos+71)-.5)*.55,oz=(random(state.mapSeed,pos+13)-.5)*.55;
      if(v<.1){                                    // hojas secas
        for(let i=0;i<4;i++){const l=piece(stage,'cube',['#7a5a32','#8a6a3a','#5e4a2c'][i%3],c.x+ox+(random(state.mapSeed,pos+i*3)-.5)*.35,.008,c.z+oz+(random(state.mapSeed,pos+i*5)-.5)*.35,.09,.01,.06);l.rotation.y=i*1.7+v*20;}
      }else if(v<.16){                             // ramitas secas
        for(let i=0;i<2;i++){const b=piece(stage,'column','#4a3e30',c.x+ox,.02,c.z+oz+i*.08,.025,.34,.025);b.rotation.set(Math.PI/2,v*30+i,0);b.castShadow=true;}
      }else if(v<.22){                             // piedras
        for(let i=0;i<3;i++){const r=piece(stage,'orb',i?'#7c817a':'#6a6f68',c.x+ox+(i-1)*.12,.03,c.z+oz+(i%2)*.1,.12-.02*i,.07,.1);r.castShadow=true;}
      }else if(v<.32){                             // mata de hierba alta
        for(let i=0;i<5;i++){const g=piece(stage,'cone',i%2?'#5d6a46':'#6b7a50',c.x+ox+(i-2)*.05,.09,c.z+oz+((i*7)%3-1)*.05,.05,.18+.06*(i%3),.05);g.rotation.z=(i-2)*.18;}
      }
    }
    for(let i=0;i<7;i++){const l=new T.PointLight('#ffb15a',0,3.2,2);l.position.set(0,-6,0);stage.add(l);}
    heroLamps.length=0;
    for(let i=0;i<4;i++){const l=new T.PointLight('#ffe6c4',0,2.6,2);l.position.set(0,-6,0);stage.add(l);heroLamps.push(l);}
    fxLights.length=0;
    for(let i=0;i<2;i++){const l=new T.PointLight('#ff8a3a',0,5,2);l.position.set(0,-6,0);stage.add(l);fxLights.push(l);}
  }
  function rebuild(){
    if(dust){dust.geometry.dispose();dust.material.dispose();dust=null;}
    for(const id of models.keys())removeModel(id);
    clearTransient();
    stage.clear();
    routeGroup.clear();
    stage.add(routeGroup);
    routeSignature='';
    clearArea();stage.add(areaGroup);
    guardGroup.clear();guardSignature='';stage.add(guardGroup);
    snareGroup.clear();stage.add(snareGroup);snareSignature='';
    smokeGroup.clear();stage.add(smokeGroup);smokeSignature='';rotGroup.clear();stage.add(rotGroup);rotSignature='';
    scorchGroup.clear();stage.add(scorchGroup);scorchSignature='';
    overlays.length=0;
    torches.length=0;
    torchLights.length=0;
    gasPuffs.length=0;trapMarks.length=0;
    fogVeils=[];
    pan.x=pan.z=0;
    const mode=state.biome||'crypt';
    const open=openBiomes[mode]||null;
    scene.fog.color.set(biomeFog[mode]||'#100d1a');
    // Luz de cada acto: cementerio, mazmorra fría y oscura y santuario arcano.
    const mood={crypt:['#9aa2d8','#140c1c',1.6,'#ffc890',2.1,'#7a82e0',1.0],arcane:['#c4ccf0','#0a0814',1.9,'#e4e9ff',2.2,'#8f9fe8',1.0]}[mode]||['#d9dcff','#2a1a33',2.3,'#ffd6a8',2.7,'#9fa6ff',1.35];
    sky.color.set(mood[0]);sky.groundColor.set(mood[1]);sky.intensity=mood[2];
    key.color.set(mood[3]);key.intensity=mood[4];fill.color.set(mood[5]);fill.intensity=mood[6];
    // HD: ambiente oscuro y frío; la luz importante la ponen las antorchas y velas.
    if(deluxe&&!open){sky.intensity*=.55;key.intensity*=.5;key.color.set('#c9d2f2');fill.intensity*=.55;fill.color.set('#8c86b8');scene.fog.color.set('#05040a');}
    // Bioma abierto: luz de día nublado, fondo del color de la niebla y niebla de profundidad apagada (la pone el shader).
    if(open){
      [sky.color,sky.groundColor].forEach((c,i)=>c.set(open.mood[i]));sky.intensity=open.mood[2];
      key.color.set(open.mood[3]);key.intensity=open.mood[4];fill.color.set(open.mood[5]);fill.intensity=open.mood[6];
      scene.fog.color.set(open.fog);scene.fog.near=200;scene.fog.far=400;scene.background=new T.Color(open.fog);
    }else{scene.fog.near=24;scene.fog.far=52;scene.background=null;}
    const palette=tilesets[mode]||tilesets.crypt;
    // HD: piedra con grano en sarcófagos, columnas y escombros (solo biomas de piedra).
    useObstacleTexture(deluxe&&(tileFiles[mode]||open)?(propTexture??=new T.TextureLoader().load('tiles/props.png')):null);
    const walls=new Set(state.walls);
    const holes=new Set(state.voids||[]);
    const w=state.width,h=state.height;
    const ground=(x,z)=>x>=0&&x<w&&z>=0&&z<h&&!holes.has(z*w+x);
    const exposed=[];
    // Cripta con piezas de Meshy: los cantos del norte y del oeste los tapa el muro (cryptWalls); no hace falta el escalón.
    const cryptKit=mode==='crypt'&&deluxe&&!!glbProp('columna');
    // Santuario arcano: plataformas flotantes (buildArcaneStage); sin losas sueltas ni escalón de borde.
    const arcane=mode==='arcane'&&deluxe;
    for(let pos=0;pos<state.width*state.height;pos++){
      if(holes.has(pos)){overlays.push(null);continue;}
      const coord=logical(state,pos);
      const v=random(state.mapSeed,pos);
      const color=palette[Math.floor(v*palette.length)];
      // Cripta con piezas de Meshy: sin losas sueltas; el suelo es una sola malla continua (buildCryptSurround).
      if(!open&&!cryptKit&&!arcane&&!state.water?.includes(pos)){
        // Juntas: antes cada losa era un bloque con una ranura honda alrededor; con una luz baja cerca, las caras
        // laterales se iluminaban y la ranura quedaba negra, como si las losas estuvieran muy separadas.
        // Ahora la ranura es poco profunda: debajo hay una capa de mortero casi a ras del suelo.
        const slab=piece(stage,'cube',color,coord.x,-.057,coord.z,.963,.114,.963);
        piece(stage,'cube',groutColor[mode]||'#2b2633',coord.x,-.03,coord.z,1,.036,1);
        // Con tileset: la losa lleva su dibujo (variante y giro según la semilla).
        const r=random(state.mapSeed,pos+911);
        // De más sana a más rota: las sanas salen mucho más a menudo.
        let n=0,acc=r*FLOOR_WEIGHT_TOTAL;while(n<FLOOR_TILES-1&&(acc-=FLOOR_WEIGHTS[n])>0)n++;
        const top=tileMaterial(mode,n%TILE_COLS,Math.floor(n/TILE_COLS));
        if(top){slab.material=top;slab.rotation.y=Math.floor(random(state.mapSeed,pos+37)*4)*Math.PI/2;}
      }
      const x=pos%w,z=Math.floor(pos/w);
      if(!open&&!arcane&&(!ground(x-1,z)||!ground(x+1,z)||!ground(x,z-1)||!ground(x,z+1))){
        piece(stage,'cube',ink,coord.x,-.24,coord.z,1,.36,1);
        if(!ground(x,z-1)&&cryptKit)exposed.push([coord.x,coord.z-.55,'n']);
        else if(!ground(x,z-1)){
          const side=piece(stage,'cube',palette[(pos+2)%palette.length],coord.x,.21,coord.z-.51,.97,.40,.23);
          const sm=tileMaterial(mode,pos%4,WALL_ROW);if(sm)side.material=sm;
          exposed.push([coord.x,coord.z-.55,'n']);
        }
        if(!ground(x-1,z)&&cryptKit)exposed.push([coord.x-.55,coord.z,'w']);
        else if(!ground(x-1,z)&&pos%4!==2){
          const side=piece(stage,'cube',palette[pos%palette.length],coord.x-.52,.17,coord.z,.22,.34,.96);
          const sm=tileMaterial(mode,(pos+1)%4,WALL_ROW);if(sm)side.material=sm;
          exposed.push([coord.x-.55,coord.z,'w']);
        }
      }
      if(open&&state.water?.includes(pos)){
        // Cementerio: las casillas de «líquido» son tumbas abiertas (no se pisan, no tapan la visión; de ellas exhuma el
        // Sepulturero). Modelo de Meshy (fosa con tierra amontonada, tablones y lápida), girado al azar; si aún no ha
        // cargado, la versión de piezas: fosa oscura con borde de tierra, montón de tierra a un lado y lápida.
        const dug=glbProp('tumba');
        // La fosa baja por debajo del suelo (el suelo tiene un agujero en esta casilla, ver buildOpenGround). Al fondo, tierra
        // oscura por si asoma algo por los bordes del modelo.
        if(dug){dug.position.set(coord.x,0,coord.z);dug.rotation.y=GRAVE_TURN;stage.add(dug);  // todas igual, en filas como en un camposanto de verdad
          const low=new T.Box3().setFromObject(dug).min.y;
          // Forro del agujero del suelo: caja de tierra oscura vista por dentro (paredes y fondo), para que por las esquinas
          // donde no llega el modelo no asome el fondo gris de la escena.
          const depth=-low+.01,liner=new T.Mesh(new T.BoxGeometry(GRAVE_HOLE*2+.01,depth,GRAVE_HOLE*2+.01),new T.MeshStandardMaterial({color:'#2a2219',roughness:1,side:T.BackSide}));
          liner.position.set(coord.x,-depth/2-.002,coord.z);stage.add(liner);}
        else{const grave=new T.Group(),along=random(state.mapSeed,pos+31)<.5;
        grave.position.set(coord.x,0,coord.z);grave.rotation.y=along?0:Math.PI/2;stage.add(grave);
        piece(grave,'cube','#0b0a08',0,.012,0,.5,.02,.82);
        for(const [x,z,sx,sz] of [[-.29,0,.1,.92],[.29,0,.1,.92],[0,-.44,.5,.08],[0,.44,.5,.08]])
          piece(grave,'cube','#3d2f22',x,.03,z,sx,.06,sz).receiveShadow=true;
        const mound=piece(grave,'orb','#4a3a29',.36,.02,.08,.26,.16,.5);mound.castShadow=true;
        const stone=glbProp('lapida');
        if(stone){stone.scale.setScalar(.6);stone.position.set(0,0,-.47);grave.add(stone);}}
      }else if(cryptKit&&state.water?.includes(pos)){
        // Cripta: las casillas de «líquido» son fosas de huesos (no se pisan, no tapan la visión): hoyo oscuro con brocal
        // de piedra y un montón de huesos y calaveras dentro.
        const pit=new T.Group();pit.position.set(coord.x,0,coord.z);pit.rotation.y=Math.floor(v*4)*Math.PI/2;stage.add(pit);
        piece(pit,'cube','#030205',0,.004,0,.86,.008,.86);
        for(const [x,z,sx,sz] of [[-.45,0,.1,1],[.45,0,.1,1],[0,-.45,.8,.1],[0,.45,.8,.1]])
          piece(pit,'cube','#3b3743',x,.05,z,sx,.1,sz).receiveShadow=true;
        const bones=glbProp('escombros');
        if(bones){bones.scale.set(.75,.6,.75);bones.position.y=-.03;pit.add(bones);}
      }else if(state.water?.includes(pos)){
        // Hundimos la losa y ponemos la superficie del agua encima.
        piece(stage,'cube','#08131d',coord.x,-.2,coord.z,1,.1,1);
        piece(stage,'cube','#1f3a44',coord.x,-.12,coord.z,.98,.04,.98);
        const surface=new T.Mesh(waterGeometry,makeWater(clock,mode));
        surface.position.set(coord.x,-.02,coord.z);
        surface.renderOrder=1;
        stage.add(surface);
      }
      const trap=state.traps?.find(t=>t.pos===pos);
      // Cementerio: estacas de hierro en tierra removida y tumba hundida con miasma (modelos de Meshy, alineados con la
      // rejilla); las volutas del gas salen igual. En la cripta, las piezas simples de siempre.
      const trapModel=trap&&(open||mode==='crypt'&&deluxe)?glbProp(open?(trap.kind==='gas'?'miasma':'estacas'):(trap.kind==='gas'?'rejilla':'pinchosCripta')):null;
      if(trapModel){
        trapModel.position.set(coord.x,0,coord.z);trapModel.rotation.y=Math.floor(random(state.mapSeed,pos+83)*4)*Math.PI/2;stage.add(trapModel);
        // Estacas: la malla es una sola pieza (tierra + puntas). Cada una lleva su copia de la geometría y en draw()
        // se encogen solo los vértices de arriba (las puntas); la tierra se queda quieta.
        if(trap.kind==='spikes'&&!open){
          // Cripta: el modelo trae las puntas metidas en los 9 agujeros de la rejilla y casi no se veían. Encima, 9 púas
          // de acero que salen de cada agujero y se hunden bajo el suelo (el tablero las tapa al bajar).
          const spikes=new T.Group();spikes.position.set(coord.x,0,coord.z);spikes.rotation.y=trapModel.rotation.y;stage.add(spikes);
          const steel=new T.MeshStandardMaterial({color:'#e4e0ea',emissive:'#4a4652',metalness:.25,roughness:.4,flatShading:true});
          const cone=new T.ConeGeometry(.055,.34,5).translate(0,.17,0);
          for(const dx of [-.24,0,.24])for(const dz of [-.24,0,.24]){const m=new T.Mesh(cone,steel);m.position.set(dx,0,dz);m.castShadow=true;spikes.add(m);}
          trapMarks.push({spikes:true,group:spikes,phase:random(state.mapSeed,pos+87)});
        }else if(trap.kind==='spikes'){
          trapModel.traverse(o=>{
            if(!o.isMesh)return;
            o.geometry=o.geometry.clone();
            const attr=o.geometry.attributes.position;o.geometry.computeBoundingBox();
            const {min,max}=o.geometry.boundingBox,cut=min.y+(max.y-min.y)*.38;
            const tips=[];for(let i=0;i<attr.count;i++){const y=attr.getY(i);if(y>cut)tips.push(i,y);}
            trapMarks.push({spikes:true,attr,cut,tips,phase:random(state.mapSeed,pos+87)});
          });
        }
      }
      // Gas: nada verde en el suelo (ni aro ni brillo, el usuario no lo quiere): el aviso es solo el humo. Fuera también
      // el brillo que trae el modelo.
      if(trap?.kind==='gas'&&(open||trapModel)){
        trapModel?.traverse(o=>{if(o.isMesh&&o.material?.emissive){o.material.emissive.set(0);o.material.emissiveMap=null;o.material.needsUpdate=true;}});
      }
      if(trap?.kind==='spikes'&&!trapModel){
        piece(stage,'cube','#2a2433',coord.x,.004,coord.z,.7,.02,.7);
        for(const [dx,dz] of [[-.17,-.17],[.17,-.17],[-.17,.17],[.17,.17],[0,0]])
          piece(stage,'cone','#c9c3d6',coord.x+dx,.11,coord.z+dz,.1,.2,.1).castShadow=true;
      }else if(trap?.kind==='gas'){
        // Respiradero de piedra: aro y rejilla; de él salen volutas pequeñas.
        if(!trapModel){
          piece(stage,'disc','#2b2632',coord.x,.008,coord.z,.62,.03,.62);
          for(const d of [-.13,0,.13]){
            piece(stage,'cube','#4a4352',coord.x+d,.03,coord.z,.045,.03,.46);
            piece(stage,'cube','#4a4352',coord.x,.031,coord.z+d,.46,.03,.045);
          }
        }
        // Humo: nubecillas suaves (sprites con degradado) que salen sin parar, giran, crecen y se deshacen.
        for(let i=0;i<5;i++){
          const wisp=new T.Sprite(new T.SpriteMaterial({map:smokeTexture(),color:i%3?'#9fdc55':'#c8f07a',transparent:true,opacity:0,depthWrite:false}));
          wisp.position.set(coord.x,.1,coord.z);wisp.renderOrder=3;stage.add(wisp);
          wisp.userData={x:coord.x,z:coord.z,phase:i/5,angle:i*2.4+pos,spin:(i%2?1:-1)*(.6+i*.07)};
          gasPuffs.push(wisp);
        }
      }
      const overlay=new T.Mesh(flatTile,overlayMaterial(overlayColors.walk));
      overlay.position.set(coord.x,.012,coord.z);
      overlay.renderOrder=2;
      overlay.visible=false;
      stage.add(overlay);
      overlays.push(overlay);
      if(walls.has(pos)){
        const block=new T.Group();
        stage.add(block);
        block.position.copy(coord);
        block.rotation.y=((state.wallRotations?.[pos]??pos%4)*Math.PI)/2;
        const variant=state.wallVariants?.[pos]??Math.floor(v*3);
        // Cementerio: lápida o cruz, árbol seco, matorral o tronco (modelos de Meshy). El panteón no va en el tablero: a
        // escala real ocupa más de una casilla; solo sale en el escenario de alrededor.
        const prop=open?glbProp([['lapida','cruz'],['arbol','arbol'],['arbusto','tronco']][variant]?.[random(state.mapSeed,pos+61)<.5?0:1])
          // Cripta: sarcófago, columna (más baja que las del muro) o escombros con huesos.
          :mode==='crypt'&&deluxe?glbProp(['sarcofago','columna','escombros'][variant])
          // Santuario (templo de columnas): pebetero de fuego cian, columna o altar.
          :arcane?glbProp(['arcPebetero','arcColumna','arcAltar'][variant]):null;
        if(prop&&!open&&variant===1)prop.scale.setScalar(arcane?1.2:.72);
        // Lápidas y cruces alineadas con las filas del camposanto (mirando a +Z, como las de fuera), apenas torcidas.
        if(prop&&variant===0&&!arcane)prop.rotation.y=-block.rotation.y+(random(state.mapSeed,pos+67)-.5)*.25;
        // Santuario: el altar mira a la cámara (al sur o al este).
        if(prop&&arcane&&variant===2)prop.rotation.y=-block.rotation.y+(pos%2)*Math.PI/2;
        // El pebetero lleva su llama cian (sin luz propia: ya hay muchas en el escenario). El altar trae la suya en el modelo.
        if(prop&&arcane&&variant===0){
          const color=biomeLight.arcane,top=1.12;
          const flame=piece(block,'gem',color,0,top,0,.15,.24,.15,true);torches.push(flame);
          const halo=piece(block,'orb',color,0,top+.04,0,.6,.6,.6,true);
          halo.material=new T.MeshBasicMaterial({color,transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending});
        }
        if(prop)block.add(prop);else ps1Obstacle(block,'crypt',variant,pos%7+1);
        // Cementerio: sin mancha de tierra debajo (el disco marrón se veía como un círculo pegado al tronco).
      }else if(!open&&!arcane&&v<.085&&!state.water?.includes(pos)&&!trap){
        const chip=piece(stage,'cube',palette[0],coord.x-.22,.012,coord.z+.21,.22,.022,.035);
        chip.rotation.y=v*12;
      }
    }
    if(open)fogVeils=buildOpenGround(stage,state,open,mode);
    // Santuario: las tres luces van en pebeteros sobre rocas que flotan detrás del tablero (al norte).
    const placement=open?[]:arcane?arcaneLights(state,w,h):[.09,.49,.87].map(f=>exposed[Math.floor(exposed.length*f)]);
    if(deluxe)dressStage(palette,mode,walls,holes,w,h,placement);
    if(deluxe&&mode==='crypt'&&glbProp('columna'))buildCryptSurround(stage,state,holes,w,h);
    if(arcane)buildArcaneStage(stage,state,holes,w,h);
    // Bioma abierto: sin antorchas, pero con las mismas tres luces (apagadas y con sombra) para que el número de luces no
    // cambie entre salas: si cambia, Three.js recompila todos los shaders y la entrada al combate se congela.
    if(open)for(let i=0;i<3;i++){
      const l=new T.PointLight('#ffb46b',0,deluxe?11:6,2);l.position.set(0,-8,0);
      if(deluxe){l.castShadow=true;l.shadow.mapSize.set(512,512);}
      stage.add(l);
    }
    // Cripta con piezas de Meshy: braseros colgados del muro (mismas luces que las antorchas de siempre).
    const sconce=mode==='crypt'&&deluxe&&!!glbProp('brasero');
    placement.forEach(([x,z,side],index)=>{
      if(side==='float'){
        // Pebetero de llama blanca azulada sobre una roca flotante.
        rockIsland(stage,x,-.15,z,.9,state.mapSeed+index);
        const p=glbProp('arcPebetero');
        if(p){p.position.set(x,0,z);stage.add(p);}else piece(stage,'column','#8d8c95',x,.5,z,.3,1,.3);
        const top=p?1.12:1.08;
        const color=biomeLight.arcane;
        const flame=piece(stage,'gem',color,x,top,z,.16,.26,.16,true);torches.push(flame);
        const light=new T.PointLight(color,34,12,2);light.position.set(x,top+.25,z+.2);
        light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.bias=-.004;light.shadow.radius=3;
        stage.add(light);torchLights.push(light);
        const halo=piece(stage,'orb',color,x,top+.04,z,.7,.7,.7,true);
        halo.material=new T.MeshBasicMaterial({color,transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending});
        return;
      }
      if(sconce){
        // Brasero colgado del muro, o de pie delante del trono (`apse`, a 1,1 de alto).
        const floor=side==='apse',bx=side==='w'?x+.3:x,bz=side==='w'?z:side==='n'?z+.3:z,by=floor?0:.72,top=floor?1.02:1.36;
        // En el muro va sin patas (solo la cesta, recortada por debajo de .62) sobre una escuadra de hierro.
        const b=floor?glbProp('brasero'):glbPropCut('brasero',.62);b.position.set(bx,by,bz);b.scale.setScalar(floor?.95:.6);stage.add(b);
        if(!floor)wallBracket(stage,side,x,z);
        const color=biomeLight[mode]||'#ffb46b';
        const flame=piece(stage,'gem',color,bx,top,bz,.16,.26,.16,true);torches.push(flame);
        const light=new T.PointLight(color,30,11,2);light.position.set(bx,top+.2,bz+(side==='n'?.15:0));
        light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.bias=-.004;light.shadow.radius=3;
        stage.add(light);torchLights.push(light);
        const halo=piece(stage,'orb',color,bx,top+.04,bz,.6,.6,.6,true);
        halo.material=new T.MeshBasicMaterial({color,transparent:true,opacity:.14,depthWrite:false,blending:T.AdditiveBlending});
        return;
      }
      piece(stage,'column','#475264',x,.52,z,.34,1.13,.34);
      piece(stage,'column','#b18a65',x,1.13,z,.31,.17,.31);
      const color=biomeLight[mode]||'#ffb46b';
      const flame=piece(stage,'gem',color,x,1.34,z,.22,.37,.22,true);
      torches.push(flame);
      const light=new T.PointLight(color,deluxe?34:14,deluxe?11:6,2);
      light.position.set(x,1.47,z);
      if(deluxe){light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.bias=-.004;light.shadow.radius=3;}
      stage.add(light);
      torchLights.push(light);
      const halo=piece(stage,'orb',color,x,1.36,z,.5,.5,.5,true);
      halo.material=new T.MeshBasicMaterial({color,transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending});
      const crystal=piece(stage,'gem',{roots:'#7da38f',bones:'#c9c0a8'}[mode]||'#8479b5',x+(index===0?.65:-.41),.19,z+.35,.22,.38,.20);
      crystal.rotation.z=.32;
    });
    stage.add(hoverMarker);
    const count=reduced?0:Math.round(w*h*1.4);
    if(count){
      const positions=new Float32Array(count*3);
      const seeds=new Float32Array(count);
      for(let i=0;i<count;i++){
        positions[i*3]=(random(state.mapSeed,i*3+1)-.5)*(w+2);
        positions[i*3+1]=random(state.mapSeed,i*3+2)*2.6;
        positions[i*3+2]=(random(state.mapSeed,i*3+3)-.5)*(h+2);
        seeds[i]=random(state.mapSeed,i*7)*6.283;
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(positions,3));
      geometry.setAttribute('seed',new T.BufferAttribute(seeds,1));
      const material=new T.ShaderMaterial({
        uniforms:{time:clock,tint:{value:new T.Color({roots:'#d4ff9c',bones:'#c9ffd8',graveyard:'#e6ebe0'}[mode]||'#ffc98a')}},
        vertexShader:`attribute float seed; uniform float time; varying float vFade;
          void main(){
            vec3 p=position;
            float t=time*.18+seed;
            p.y=mod(p.y+time*.12,2.6);
            p.x+=sin(t*1.3)*.25; p.z+=cos(t)*.25;
            vFade=sin(p.y/2.6*3.1416)*(.55+.45*sin(time*2.+seed*3.));
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
            gl_PointSize=2.;
          }`,
        fragmentShader:`uniform vec3 tint; varying float vFade; void main(){gl_FragColor=vec4(tint,vFade*.75);}`,
        transparent:true,depthWrite:false,blending:T.AdditiveBlending
      });
      dust=new T.Points(geometry,material);
      stage.add(dust);
    }
    fit();
  }
  /** Carteles de nombre y vida visibles (el botón del tablero los oculta; los iconos de estado bajan a su sitio). */
  let plates=true;
  /** Crea el cartel de nombre y vida de una unidad y su capa de iconos de estado. */
  function makeLabel(u){
    const label=document.createElement('div');
    label.className='iso-label'+(u.enemy?' enemy-label':'')+(u.boss?' boss-label':'')+(u.minion?' minion-label':'');
    const tint=teamTint(state,u);
    if(tint)label.style.setProperty('--player',tint.hex);
    const name=document.createElement('span');
    name.textContent=u.name;
    // Barra de vida: relleno, rastro del daño reciente (se encoge con retraso) y 3 marcas que la parten en cuartos.
    const hp=document.createElement('div');hp.className='np-bar';
    const lag=document.createElement('b');lag.className='np-lag';
    const fill=document.createElement('i');fill.className='np-fill';
    // Escudo: tramo gris azulado justo después de la vida (se gasta antes que ella).
    const guard=document.createElement('u');guard.className='np-shield';
    hp.append(lag,fill,guard);
    // Estados encima del nombre (iconos con ficha al pasar el ratón; los dibuja el cliente).
    // Van en su propia capa, por encima de todos los nombres, para que ningún otro cartel los tape.
    const fx=document.createElement('div');fx.className='iso-effects';
    label.append(name,hp);
    labels.append(label);
    badges.append(fx);
    return {label,hp,fx,fxSig:''};
  }
  // Cuando acaban de cargar los adornos de Meshy, rehace la sala (pudo dibujarse antes con las piezas de respaldo).
  propsReady.then(()=>{if(state){stageKey='';sync(state,false);}});
  function sync(next,shouldAnimate){
    state=next;
    const id=state.floor+':'+state.width+':'+state.height+':'+state.mapSeed+':'+(state.voids?.length||0);
    if(id!==stageKey){
      stageKey=id;
      rebuild();
      warmFx();
    }
    const snareSig=JSON.stringify(state.snares||[]);
    if(snareSig!==snareSignature){
      snareSignature=snareSig;
      snareGroup.clear();
      for(const t of state.snares||[]){
        const p=logical(state,t.pos),ice=t.skill==='Tramposa',col=ice?'#9fe8ff':'#9acb4a';
        const mark=new T.Group();mark.position.set(p.x,0,p.z);mark.userData.snare=true;
        piece(mark,'ring',col,0,.06,0,.42,.42,.1,true).rotation.x=-Math.PI/2;
        piece(mark,'disc',ice?'#2a5a78':'#3a4a1a',0,.035,0,.3,.01,.3);
        // Dientes del cepo / pinchos.
        for(let i=0;i<(ice?8:6);i++){const a=i/(ice?8:6)*Math.PI*2,r=ice?.24:.14;piece(mark,'cone',ice?'#e6fbff':'#c8cdd5',Math.cos(a)*r,.08,Math.sin(a)*r,.05,.14,.05,ice);}
        piece(mark,'gem',col,0,.16,0,.09,.09,.09,true);
        snareGroup.add(mark);
      }
    }
    const scorchSig=JSON.stringify((state.scorches||[]).map(z=>z.cells));
    if(scorchSig!==scorchSignature){
      scorchSignature=scorchSig;
      scorchGroup.clear();
      // Tierra quemada: suelo carbonizado con grietas incandescentes que laten y llamitas que suben (se animan en draw).
      for(const zone of state.scorches||[])for(const cell of zone.cells){
        const p=logical(state,cell);
        const charred=new T.Mesh(smokePlane,new T.MeshBasicMaterial({map:smokeTexture(),color:'#140a06',transparent:true,opacity:.6,depthWrite:false}));
        charred.rotation.set(-Math.PI/2,0,Math.random()*6.3);charred.position.set(p.x,.055,p.z);charred.scale.setScalar(1.15);
        const cracks=new T.Mesh(smokePlane,new T.MeshBasicMaterial({map:emberCrackTex(),color:'#ff6a1a',transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending}));
        cracks.rotation.set(-Math.PI/2,0,Math.random()*6.3);cracks.position.set(p.x,.062,p.z);cracks.scale.setScalar(.95);
        cracks.userData={kind:'cracks',phase:Math.random()*6.3};
        scorchGroup.add(charred,cracks);
        for(let k=0;k<(reduced?1:2);k++){
          const fl=new T.Sprite(new T.SpriteMaterial({map:softTex,color:k?'#ffd36b':'#ff7a2e',transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
          fl.userData={kind:'flame',x:p.x+(Math.random()-.5)*.5,z:p.z+(Math.random()-.5)*.5,phase:Math.random()};
          scorchGroup.add(fl);
        }
      }
    }
    // Carne podrida: donde murió un zombi salen volutas verdes como las de la trampa de gas (antes era una mancha verde
    // plana en el suelo que no gustaba). Se animan junto a las de las trampas.
    const rotSig=JSON.stringify((state.rotClouds||[]).map(z=>z.cells));
    if(rotSig!==rotSignature){
      rotSignature=rotSig;rotGroup.clear();
      for(const zone of state.rotClouds||[])for(const cell of zone.cells){
        const p=logical(state,cell);
        for(let i=0;i<5;i++){
          const wisp=new T.Sprite(new T.SpriteMaterial({map:smokeTexture(),color:i%3?'#9fdc55':'#c8f07a',transparent:true,opacity:0,depthWrite:false}));
          wisp.position.set(p.x,.1,p.z);wisp.renderOrder=3;
          wisp.userData={x:p.x,z:p.z,phase:i/5,angle:i*2.4+cell,spin:(i%2?1:-1)*(.6+i*.07)};
          rotGroup.add(wisp);
        }
      }
    }
    const smokeSig=JSON.stringify(state.smokes||[]);
    if(smokeSig!==smokeSignature){
      smokeSignature=smokeSig;
      smokeGroup.clear();
      // Cada casilla con humo: una nube plana flotante (como un glifo), tenue para que no distraiga (antes eran dos capas
      // densas que tapaban el tablero).
      for(const zone of state.smokes||[])for(const [i,cell] of zone.cells.entries()){
        const p=logical(state,cell);
        for(let layer=0;layer<1;layer++){
          const mat=new T.MeshBasicMaterial({map:smokeTexture(),color:'#a9afbe',transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide});
          const sheet=new T.Mesh(smokePlane,mat);
          sheet.rotation.x=-Math.PI/2;sheet.rotation.z=random(cell,layer+3)*Math.PI*2;
          sheet.position.set(p.x,.32+layer*.16,p.z);
          sheet.scale.setScalar(1.1);
          sheet.renderOrder=3+layer;
          sheet.userData={base:sheet.position.y,phase:random(cell*5+i,layer)*6.28,spin:(layer?-1:1)*.00012};
          smokeGroup.add(sheet);
        }
      }
    }
    for(const u of next.units){
      const moving=shouldAnimate(u.id)||steps.has(u.id);
      if(u.hp<=0&&!moving){
        // La caída empieza tras el golpe que la mata (o, si no llega a verse, al cabo de 1,5 s).
        const dying=models.get(u.id);
        if(!dying)continue;
        if(!active){removeModel(u.id);continue;}
        // Guarda el estado nuevo (vida 0): con el antiguo, la barra sumaba el golpe pendiente a la vida de antes
        // del golpe y «subía» justo antes de morir.
        dying.unit=u;paintHp(dying,u);
        if(!dying.dying&&!dying.deathAt)dying.deathAt=performance.now()+1500;
        continue;
      }
      const coords=logical(next,u.pos);
      if(!models.has(u.id)){
        const tint=teamTint(next,u);                     // sin color de equipo en solitario
        const model=miniature(look(u),tint);
        ownMaterials(model);
        // Invocaciones: figura espectral (translúcida y con brillo violeta) para distinguirlas de los monstruos normales.
        if(u.minion)model.root.traverse(o=>{if(o.isMesh&&o.material){o.material.transparent=true;o.material.opacity=.62;o.material.depthWrite=true;if(o.material.emissive){o.material.emissive.set('#7a4cff');o.material.emissiveIntensity=.55;}}});
        if(u.minion)model.baseEmissive=model.materials.map(m=>m.emissive?{color:m.emissive.clone(),intensity:m.emissiveIntensity}:null);
        model.root.position.copy(coords);
        model.root.rotation.y=u.enemy?-.9:.9;
        figures.add(model.root);
        const shadow=piece(figures,'disc','#212538',coords.x,.016,coords.z,.69,.018,.60);
        // Sin disco oscuro bajo las figuras (el usuario no lo quiere): el disco queda invisible y solo sirve de soporte al aro.
        shadow.material=new T.MeshBasicMaterial({visible:false});
        const ring=piece(shadow,'ring','#ffd895',0,1,0,1.22,1.39,1.36,true);
        ring.geometry=ring.geometry.clone().rotateX(-Math.PI/2);
        model.ring=ring;
        if(u.enemy||u.minion)model.foot=footRing(u,shadow);
        model.shadow=shadow;
        Object.assign(model,makeLabel(u),{unit:u,phase:random(next.mapSeed,u.pos)*Math.PI*2});
        // Invocadas: no se ven hasta que se reproduce su evento (cuando el invocador acaba de invocar).
        if(active&&shouldAnimate.summon?.(u.id)){
          model.appearAt=Infinity;model.root.visible=false;shadow.visible=false;model.label.style.visibility='hidden';
        }
        // Limos pequeños de un limo que se divide: esperan a que acabe la muerte del grande (golpe + caída ≈ 1,2 s).
        if(active&&String(u.id).startsWith('split')){
          model.appearAt=performance.now()+1250;model.root.visible=false;shadow.visible=false;model.label.style.visibility='hidden';
        }
        // HD: cada héroe lleva una luz suave encima para no perderse en la penumbra.
        models.set(u.id,model);
      }
      const model=models.get(u.id);
      model.unit=u;
      // Invisible (Capa, Huida magistral o dentro del humo): semitransparente para sus aliados.
      const hidden=!u.enemy&&(!!u.effects?.invisible||!!next.smokes?.some(z=>z.cells.includes(u.pos)));
      if(hidden!==!!model.hidden){
        model.hidden=hidden;
        for(const m of model.materials||[]){
          if(m.userData.baseOpacity===undefined){m.userData.baseOpacity=m.opacity;m.userData.baseTransparent=m.transparent;}
          m.transparent=hidden||m.userData.baseTransparent;
          m.opacity=hidden?Math.min(m.userData.baseOpacity,.35):m.userData.baseOpacity;
          m.needsUpdate=true;
        }
        model.label.classList.toggle('invisible',hidden);
      }
      model.label.classList.toggle('active',next.phase==='combat'&&next.units[next.turn]?.id===u.id);
      model.ring.visible=next.phase==='combat'&&next.units[next.turn]?.id===u.id;
      // En su turno manda el aro dorado.
      if(model.foot)model.foot.visible=u.hp>0&&!model.ring.visible;
      paintHp(model,u);
      const sig=JSON.stringify(u.effects||{});
      if(sig!==model.fxSig){
        model.fxSig=sig;
        model.fx.replaceChildren(...Object.entries(u.effects||{}).map(([key,st])=>statusRenderer?.(key,st,u)).filter(Boolean));
      }
      if(!moving)model.root.position.copy(coords);
    }
  }
  function projected(x,y,z){
    world.set(x,y,z).project(camera);
    return {x:(world.x*.5+.5)*viewWidth,y:(.5-world.y*.5)*viewHeight};
  }
  function anchor(pos,height){
    const u=state.units.find(candidate=>candidate.hp>0&&candidate.pos===pos);
    const model=u&&models.get(u.id);
    const coords=model?.root.position||logical(state,pos);
    const p=projected(coords.x,height??model?.head??.06,coords.z);
    const rect=mount.getBoundingClientRect();
    return {left:rect.left+p.x-14,top:rect.top+p.y,bottom:rect.top+p.y+18};
  }
  let lastCells=null;
  function highlight(cells){
    lastCells=cells;
    if(!active)return;
    const route=[],area=[],guard=[];
    let areaCenter=null,areaElement='fire';const areaHidden=new Set();
    for(const [i,cell] of [...cells].entries()){
      const o=overlays[i];
      if(!o)continue;
      const c=cell.classList;
      const glyph=['damage','poison','slow','seal','meteor'].find(kind=>c.contains('glyph-'+kind));
      // Los glifos siempre se ven: por encima de la ruta, del movimiento y del alcance (solo el área del hechizo los tapa).
      const type=c.contains('area-preview')?'area':glyph||(c.contains('route')?'route':c.contains('no-sight')?'blocked':null)||(
        c.contains('aim')||c.contains('log-mark')?'aim':c.contains('hero-trap-poison')?'snareToxic':c.contains('hero-trap')?'snare':c.contains('cast-range')?'cast':c.contains('walk')?'walk':c.contains('foe-reach')?'foe':c.contains('guard-zone')?'guard':null);
      // Las casillas a las que puedes moverte: casi transparentes, solo el borde, para ver el suelo y los glifos.
      // La ruta ya la dibuja la flecha: sus casillas se ven como las de movimiento.
      if(c.contains('guard-zone'))guard.push(i);
      if(c.contains('area-preview')){area.push(i);areaElement=cell.dataset.element||areaElement;if(c.contains('area-center'))areaCenter=i;if(c.contains('area-hidden'))areaHidden.add(i);}
      // El área la dibuja su propia capa (una sola forma); la casilla de debajo no se pinta.
      o.visible=!!type&&type!=='area'&&type!=='guard';
      if(type)o.material=type==='walk'||type==='route'?overlayMaterial(overlayColors.walk,1.05,.2,1):
        // Alcance de movimiento de los enemigos: el mismo estilo, en rojo.
        type==='foe'?overlayMaterial('#e0604f',1.05,.2,1):
        // Alcance del hechizo: mismo estilo de esquinas, en celeste (color de los PA); sin línea de visión, gris rojizo.
        type==='cast'?overlayMaterial('#7cc4ff',1.05,.2,1):
        type==='blocked'?overlayMaterial('#a86a78',.8,.12,1,0):
        type==='aim'?overlayMaterial('#9fd8ff',1.15,.26,1):overlayMaterial(overlayColors[type],type==='route'||type==='area'?1.25:glyph?1.6:type.startsWith('snare')?1.5:1,glyph?1.6:type.startsWith('snare')?1.3:1);
      // La casilla entera (los glifos un pelín menos, para que se distingan del suelo resaltado).
      const size=glyph?.96:1;
      o.scale.set(size,1,size);
      if(c.contains('route'))route.push([Number(cell.dataset.step),i]);
    }
    paintAreaShape(area,areaCenter,areaHidden,areaElement);
    paintGuardShape(guard);
    route.sort((a,b)=>a[0]-b[0]);
    const signature=route.map(([,pos])=>pos).join(',');
    if(signature===routeSignature)return;
    routeSignature=signature;
    routeGroup.clear();
    const mover=state.units?.[state.turn];
    if(route.length&&mover)routeArrow([mover.pos,...route.map(([,pos])=>pos)]);
  }
  function clearArea(){
    areaGroup.clear();areaSignature='';
  }
  /** Zona de En guardia! como una sola forma: relleno suave dorado y «L» que laten en las esquinas exteriores. */
  function paintGuardShape(cells){
    const sig=cells.join(',');
    if(sig===guardSignature)return;
    guardGroup.clear();guardSignature=sig;
    if(!cells.length)return;
    const w=state.width,h=state.height,set=new Set(cells);
    const inShape=(x,z)=>x>=0&&x<w&&z>=0&&z<h&&set.has(z*w+x);
    for(const pos of cells){
      const p=logical(state,pos),x=pos%w,z=Math.floor(pos/w);
      const e=[!inShape(x+1,z),!inShape(x-1,z),!inShape(x,z+1),!inShape(x,z-1)].map(Number);
      const corners=[e[0]&&e[2],e[1]&&e[2],e[0]&&e[3],e[1]&&e[3]].map(Number);
      const mesh=new T.Mesh(flatTile,areaMaterial(overlayColors.guard,e,corners,.7));
      mesh.position.set(p.x,.024,p.z);mesh.renderOrder=5;
      guardGroup.add(mesh);
    }
  }
  /** Dibuja el área del hechizo como una sola forma (ver areaMaterial); el impacto, con «L» largas. */
  function paintAreaShape(area,center,hidden=new Set(),element='fire'){
    const sig=area.join(',')+'@'+center+'/'+[...hidden].join(',')+element;
    const tone=areaTones[element]||areaTones.fire;
    if(sig===areaSignature)return;
    clearArea();areaSignature=sig;
    if(!area.length)return;
    const w=state.width,h=state.height;
    const origin=center??area[0];
    // Las casillas tapadas (hechizos que necesitan visión desde el impacto) no forman parte de la forma.
    const shape=new Set(area.filter(pos=>!hidden.has(pos)));
    const inShape=(x,z)=>x>=0&&x<w&&z>=0&&z<h&&shape.has(z*w+x);
    for(const pos of area){
      const p=logical(state,pos),x=pos%w,z=Math.floor(pos/w);
      let material;
      if(hidden.has(pos))material=overlayMaterial('#a86a78',.8,.12,1,0);
      else{
        // Columna → x del mundo, fila → z.
        const e=[!inShape(x+1,z),!inShape(x-1,z),!inShape(x,z+1),!inShape(x,z-1)].map(Number);
        const corners=[e[0]&&e[2],e[1]&&e[2],e[0]&&e[3],e[1]&&e[3]].map(Number);
        const steps=Math.abs(x-origin%w)+Math.abs(z-Math.floor(origin/w));
        // El relleno baja con la distancia al impacto, como el daño (−20 % por casilla, mínimo 60 %).
        material=areaMaterial(tone[0],e,corners,+(Math.max(.6,1-.2*steps)*1.05).toFixed(2));
      }
      const mesh=new T.Mesh(flatTile,material);
      mesh.position.set(p.x,.026,p.z);mesh.renderOrder=6;
      // Impacto: «L» largas con su propio latido, como la casilla de destino del movimiento.
      if(pos===origin&&center!=null){
        const mark=new T.Mesh(flatTile,overlayMaterial(tone[1],1.1,0,1,.85,.3,2.2,.7));
        mark.position.set(p.x,.03,p.z);mark.renderOrder=7;areaGroup.add(mark);
      }
      areaGroup.add(mesh);
    }
  }
  /**
   * Ruta de movimiento: un surco hundido en las losas que sigue el camino, se curva en los giros y acaba en punta
   * en la casilla apuntada. Fondo oscuro + borde fino verde iluminado; un destello recorre el borde hacia el destino.
   */
  function routeArrow(cells){
    const pts=cells.map(pos=>{const p=logical(state,pos);return new T.Vector2(p.x,p.z);});
    pts[0]=pts[0].clone().lerp(pts[1],.42);
    const path=[pts[0]];
    for(let i=1;i<pts.length-1;i++){
      const a=pts[i-1],b=pts[i],c=pts[i+1];
      const straight=Math.abs((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x))<1e-6;
      if(straight){path.push(b);continue;}
      const m1=a.clone().lerp(b,i===1?.4:.5),m2=b.clone().lerp(c,.5);
      for(let k=0;k<=8;k++){const t=k/8,u=1-t;path.push(new T.Vector2(u*u*m1.x+2*u*t*b.x+t*t*m2.x,u*u*m1.y+2*u*t*b.y+t*t*m2.y));}
    }
    const end=pts.at(-1),dir=end.clone().sub(pts.at(-2)).normalize();
    const tipLen=.42,tipBase=end.clone().addScaledVector(dir,.22-tipLen),tip=end.clone().addScaledVector(dir,.24);
    path.push(tipBase);
    const basePath=path;
    const lengths=[0];for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+path[i].distanceTo(path[i-1]));
    const total=lengths.at(-1)+tipLen;
    // Cinta con punta; «along» = distancia recorrida (para el destello que viaja).
    const ribbon=(width,y,material,order,shift=0)=>{
      const pos=[],along=[],idx=[];
      // Las capas interiores se meten un poco en la punta para que no quede una raya verde entre cuerpo y punta.
      const path=[...basePath.slice(0,-1),basePath.at(-1).clone().addScaledVector(dir,(.4-width)*1.4)];
      for(let i=0;i<path.length;i++){
        const p=path[i],q=path[Math.min(path.length-1,i+1)],o=path[Math.max(0,i-1)];
        const t=q.clone().sub(o).normalize(),n=new T.Vector2(-t.y,t.x);
        const c=p.clone().addScaledVector(n,shift);
        pos.push(c.x+n.x*width/2,y,c.y+n.y*width/2,c.x-n.x*width/2,y,c.y-n.y*width/2);along.push(lengths[i],lengths[i]);
        if(i)idx.push((i-1)*2,(i-1)*2+1,i*2,(i-1)*2+1,i*2+1,i*2);
      }
      // Punta: el mismo triángulo para todas las capas, encogido hacia su incentro para que el borde verde
      // tenga el mismo grosor en los tres lados.
      const side=new T.Vector2(-dir.y,dir.x),b=pos.length/3;
      const A=tipBase.clone().addScaledVector(side,.46),B=tipBase.clone().addScaledVector(side,-.46),C=tip.clone();
      const la=B.distanceTo(C),lb=A.distanceTo(C),lc=A.distanceTo(B),per=la+lb+lc;
      const inc=new T.Vector2((A.x*la+B.x*lb+C.x*lc)/per,(A.y*la+B.y*lb+C.y*lc)/per);
      const area=Math.abs((B.x-A.x)*(C.y-A.y)-(C.x-A.x)*(B.y-A.y))/2,r=2*area/per;
      const k=Math.max(.05,(r-(.4-width)/2)/r);
      const [a2,b2,c2]=[A,B,C].map(v=>inc.clone().add(v.clone().sub(inc).multiplyScalar(k)).addScaledVector(side,shift));
      pos.push(a2.x,y,a2.y,b2.x,y,b2.y,c2.x,y,c2.y);
      along.push(lengths.at(-1),lengths.at(-1),total);
      idx.push(b,b+1,b+2);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('along',new T.Float32BufferAttribute(along,1));g.setIndex(idx);
      const m=new T.Mesh(g,material);m.renderOrder=order;routeGroup.add(m);
    };
    grooveRim.uniforms.total.value=total;
    ribbon(.4,.05,grooveRim,3);              // borde verde (lo que asoma alrededor del surco)
    ribbon(.31,.053,grooveDeep,4);           // fondo oscuro del surco
    ribbon(.2,.056,grooveFloor,5,.03);       // fondo algo más claro, desplazado: da sensación de profundidad
    // Casilla de destino: esquinas más largas y brillantes con su propio latido rápido.
    const goal=new T.Mesh(destinationPlane,overlayMaterial('#8dffb4',1.05,0,1,.85,.3,2.2,.7));
    goal.position.set(end.x,.046,end.y);goal.renderOrder=2;routeGroup.add(goal);
  }
  // Con una habilidad elegida se apunta a casillas: las figuras no tapan las casillas de detrás.
  let groundOnly=false;
  function aimAt(event){
    const rect=mount.getBoundingClientRect();
    mouse.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(mouse,camera);
    const visible=groundOnly?[]:[...models.values()].filter(model=>model.unit.hp>0);
    const hit=visible.length?ray.intersectObjects(visible.map(model=>model.root),true)[0]:null;
    if(hit){
      let root=hit.object;
      while(root.parent&&root.parent!==figures)root=root.parent;
      const model=visible.find(candidate=>candidate.root===root);
      if(model)return model.unit.pos;
    }
    if(!ray.ray.intersectPlane(plane,world))return null;
    const x=Math.round(world.x+(state.width-1)/2),z=Math.round(world.z+(state.height-1)/2);
    if(x<0||x>=state.width||z<0||z>=state.height)return null;
    const pos=z*state.width+x;
    return state.voids?.includes(pos)?null:pos;
  }
  function changeHover(pos,event){
    if(hover===pos)return;
    if(pos!==null&&state){
      const p=logical(state,pos);
      hoverMarker.position.set(p.x,.02,p.z);
      hoverMarker.visible=true;
    }else hoverMarker.visible=false;
    if(hover!==null)onCell('leave',hover,event);
    hover=pos;
    if(pos!==null)onCell('enter',pos,event);
    // Cursor encendido sobre las casillas en las que se puede pulsar (moverse o lanzar la habilidad elegida).
    const cell=pos!==null&&lastCells?lastCells[pos]:null;
    renderer.domElement.classList.toggle('hot',!!cell&&(cell.classList.contains('walk')||cell.classList.contains('aim')||cell.classList.contains('area-preview')));
  }
  renderer.domElement.addEventListener('pointermove',e=>{if(active&&state)changeHover(aimAt(e),e);});
  renderer.domElement.addEventListener('pointerleave',e=>changeHover(null,e));
  renderer.domElement.addEventListener('click',e=>{
    if(!active||!state)return;
    const pos=aimAt(e);
    if(pos!==null)onCell('click',pos,e);
  });
  let dragging=null;
  renderer.domElement.addEventListener('wheel',e=>{
    if(!active||e.ctrlKey||e.deltaY===0)return;
    e.preventDefault();
    // Mientras se arrastra con la rueda pulsada no hay zoom (Firefox manda giros de rueda al arrastrar).
    if(dragging||(e.buttons&4))return;
    const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?viewHeight:1);
    zoom(clamp(-pixels*.0012,-.16,.16),e);
  },{passive:false});
  // Arrastrar con la rueda del ratón (botón central) mueve la cámara: el punto agarrado sigue al puntero.
  renderer.domElement.addEventListener('pointerdown',e=>{
    if(e.button!==1||!active||!state)return;
    e.preventDefault();                       // sin el desplazamiento automático del navegador
    dragging={id:e.pointerId,x:e.clientX,y:e.clientY};
    renderer.domElement.setPointerCapture(e.pointerId);
    mount.classList.add('panning');
  });
  renderer.domElement.addEventListener('pointermove',e=>{
    if(!dragging||e.pointerId!==dragging.id)return;
    // Se mide cuánto se ha movido el puntero desde el último evento con la MISMA cámara (antes de moverla): así el
    // suelo sigue a la mano a ritmo constante (antes se usaba un punto fijo y el desplazamiento se aceleraba).
    const before=groundAt({clientX:dragging.x,clientY:dragging.y}),now=groundAt(e);
    dragging.x=e.clientX;dragging.y=e.clientY;
    if(!before||!now)return;
    pan.x+=before.x-now.x;pan.z+=before.z-now.z;
    fit();
  });
  const stopDrag=e=>{
    if(!dragging||e.pointerId!==dragging.id)return;
    dragging=null;mount.classList.remove('panning');
    try{renderer.domElement.releasePointerCapture(e.pointerId);}catch{}
  };
  renderer.domElement.addEventListener('pointerup',stopDrag);
  renderer.domElement.addEventListener('pointercancel',stopDrag);
  renderer.domElement.addEventListener('mousedown',e=>{if(e.button===1){e.preventDefault();e.stopPropagation();}},{capture:true});
  renderer.domElement.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault();});
  renderer.domElement.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    mount.dispatchEvent(new Event('graphicslost'));
  });
  /**
   * Prepara los shaders antes del primer combate: monta en segundo plano un escenario de prueba (con las mismas
   * luces que uno real) y lo compila sin bloquear la página. Sin esto, el primer mapa tardaba unos segundos.
   */
  let warmed=false;
  // Espera a un momento libre del navegador (o, como mucho, timeout ms) para no trabar la página.
  const idle=(timeout=1500)=>new Promise(resolve=>(window.requestIdleCallback||((cb)=>setTimeout(cb,60)))(resolve,{timeout}));
  /**
   * Prepara los shaders en segundo plano, por etapas y en ratos libres (montar escena → compilar → un dibujado
   * de prueba → limpiar), para que la página no se congele de golpe. Devuelve una promesa.
   */
  async function warm(biome='crypt'){
    if(warmed||active||state)return;
    warmed=true;
    const units=['guardia','tirador','mago','mistico','sombra'].map((c,i)=>({id:'w'+i,classId:c,name:'',hp:1,max:1,pos:8+i,effects:{},color:'p1'}))
      .concat(['skeleton','bat','slime'].map((l,i)=>({id:'e'+i,look:l,enemy:true,name:'',hp:1,max:1,pos:20+i,effects:{}})));
    const aborted=()=>active||state?.floor!==-1;
    const cleanup=()=>{if(aborted())return;for(const id of [...models.keys()])removeModel(id);state=null;stageKey='';};
    try{
      await idle();
      if(active||state)return;
      sync({floor:-1,width:6,height:6,mapSeed:7,biome,walls:[14],water:[27],voids:[],traps:[],snares:[],units,phase:'combat',turn:0},()=>false);
      await idle();
      if(aborted())return;
      // Se compila contra el mismo destino que el dibujo real (la textura de píxeles): si no, los shaders salen distintos.
      renderer.setRenderTarget(pixels);
      const job=renderer.compileAsync?renderer.compileAsync(scene,camera):Promise.resolve(renderer.compile(scene,camera));
      renderer.setRenderTarget(null);
      await job.catch(()=>{});
      await idle();
      if(aborted())return;
      // Dibujados de prueba en una textura diminuta (mismo formato que la real, así los shaders sirven):
      // primero sin sombras (sube texturas y termina los shaders) y, en otro rato libre, con sombras.
      const tiny=pixels.clone();tiny.setSize(32,32);
      const draw=withShadows=>{
        const auto=renderer.shadowMap.autoUpdate;
        renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=withShadows;
        try{renderer.setRenderTarget(tiny);renderer.render(scene,camera);}catch{}
        renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=auto;
      };
      // Firefox no compila shaders en paralelo (sin KHR_parallel_shader_compile): ahí cada shader nuevo congela
      // la página mientras se compila. Para que no sea un único parón largo, se dibuja material a material
      // (el resto, oculto), cada uno en su rato libre: muchos tirones mínimos en vez de uno grande.
      if(!renderer.extensions.has('KHR_parallel_shader_compile')){
        const meshes=[];scene.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine||o.isSprite)meshes.push(o);});
        const shown=new Map(meshes.map(o=>[o,o.visible]));
        const groups=new Map();
        for(const o of meshes)for(const m of [].concat(o.material)){const key=m.type+'|'+(m.map?1:0)+(m.bumpMap?1:0)+(m.transparent?1:0)+(m.vertexColors?1:0)+'|'+(m.onBeforeCompile?m.uuid:'');if(!groups.has(key))groups.set(key,o);}
        for(const target of groups.values()){
          if(aborted())break;
          for(const o of meshes)o.visible=o===target||!o.isMesh&&!o.isPoints&&!o.isLine&&!o.isSprite;
          let p=target.parent;while(p){p.visible=true;p=p.parent;}
          draw(false);
          await idle(400);
        }
        for(const [o,v] of shown)o.visible=v;
      }
      if(!aborted())draw(false);
      await idle();
      if(!aborted())draw(true);
      tiny.dispose();
      await idle();
      cleanup();
    }catch{if(!active){state=null;stageKey='';}}
  }
  function show(value){
    if(active===value)return;
    active=value;
    mount.hidden=!value;
    if(value){
      previousFrame=0;
      fit();
      // Primera vez que se ve el 3D: el navegador tiene que preparar los shaders y, en Firefox, eso congela la
      // página unos segundos. Se muestra antes un cartel de carga (y se esperan 2 fotogramas para que se pinte).
      if(!firstShown){
        firstShown=true;
        loading=document.createElement('div');loading.className='iso-loading';
        loading.innerHTML='<i></i><span>Preparando la cripta…</span>';
        mount.append(loading);
        waitFrames=2;
      }
      frame=requestAnimationFrame(draw);
    }else{
      cancelAnimationFrame(frame);
      changeHover(null);
      clearTransient();
    }
  }
  function move(event){
    if(!active)return Promise.resolve();
    const model=models.get(event.unit);
    if(!model)return Promise.resolve();
    const points=[event.from,...event.path].map(pos=>logical(state,pos));
    if(event.blink&&event.style==='bolt'){
      // Balestra: desaparece en un relámpago y reaparece detrás del objetivo.
      const end=points.at(-1),time=performance.now();
      // Impacto Trueno: desaparece en un rayo y reaparece al final con un chispazo.
      for(const [p,d] of [[points[0],0],[end,120]])voltImpact(p,{start:time+d,size:.8,arcs:3});
      {const light=takeFxLight('#bfe0ff',4.5);flash(light,end,{start:time+120,power:40,dur:400});}
      model.root.visible=false;
      return new Promise(resolve=>setTimeout(()=>{model.root.position.copy(end);model.root.visible=true;model.hurt=null;resolve();},150));
    }
    if(event.blink){
      // Teletransporte: nube de sombra en el origen, aparece de golpe en el destino.
      const time=performance.now(),end=points.at(-1);
      for(const [p,delay] of [[points[0],0],[end,140]])smokeBurst(p,{start:time+delay,n:6,size:.7,dur:900,colors:['#5e4e86','#7d6cae','#463a66'],rise:.4});
      model.root.position.copy(points[0]);
      model.root.visible=false;
      return new Promise(resolve=>setTimeout(()=>{model.root.position.copy(end);model.root.visible=true;model.hurt=null;resolve();},170));
    }
    if(event.style==='leap'){
      // Salto valiente: vuela en parábola dejando un reguero de ascuas (baja: la animación del modelo ya salta).
      const a=points[0],b=points.at(-1),start=performance.now(),dur=reduced?260:LEAP_AIR;
      model.root.position.copy(a);
      model.root.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
      return new Promise(resolve=>steps.set(event.unit,{points:[a,b],elapsed:0,first:true,resolve,speed:dur,arc:.9,trail:['#ff7a2e','#ffd36b']}));
    }
    model.root.position.copy(points[0]);
    // Empujones y cargas: deslizamiento rápido (sin pasos) con estela de polvo o de energía.
    // Los empujones y retrocesos (no las cargas) no giran a la unidad: sigue mirando hacia donde miraba.
    const rush=event.rush?{speed:event.style==='charge'?75:95,trail:event.style==='charge'?['#c9d6ff','#ffffff']:['#b8a890','#8a7d6a'],keepFacing:event.style!=='charge'}:{};
    return new Promise(resolve=>steps.set(event.unit,{points,elapsed:0,first:true,resolve,...rush}));
  }

  // ── Efectos propios por habilidad (Valkyria): trazos, impactos, chispas y temblor de cámara. ──
  let shake=null;
  const quake=(power,ms=260)=>{if(!reduced)shake={start:performance.now(),power,ms};};
  /** Pieza brillante con material propio (para poder desvanecerla) y mezcla aditiva. */
  function glowPiece(shape,color,x,y,z,sx,sy,sz,opacity=1,shade=false){
    const mesh=piece(transient,shape,color,x,y,z,sx,sy,sz,true);
    mesh.material=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:shade?T.NormalBlending:T.AdditiveBlending});
    mesh.visible=false;
    return mesh;
  }
  const add=(mesh,start,duration,update)=>effects.push({mesh,start,duration,update});
  const at=(pos,y=0)=>{const p=logical(state,pos);p.y=y;return p;};
  /** Trazo recto de a a b: se dibuja deprisa y luego se apaga (el recorrido del golpe). */
  function streak(a,b,color,{start=performance.now(),dur=320,width=.12,grow=.3,y=null}={}){
    const A=a.clone(),B=b.clone();if(y!==null){A.y=y;B.y=y;}
    const len=A.distanceTo(B)||.01;
    for(const [w,col,o] of [[width*2.6,color,.35],[width,'#ffffff',.95]]){
      const m=glowPiece('cube',col,A.x,A.y,A.z,w,w*.6,len,o);
      m.lookAt(B);
      add(m,start,dur,(t)=>{
        const g=Math.min(1,t/grow);
        m.scale.z=len*g;m.position.lerpVectors(A,B,g/2);
        m.material.opacity=o*(t<grow?1:1-(t-grow)/(1-grow));
        m.scale.x=m.scale.y=w*(1-t*.5);
      });
    }
  }
  /** Onda en el suelo que se abre y se apaga. */
  function shock(p,color,{start=performance.now(),dur=420,size=1,y=.06,thick=1}={}){
    const m=glowPiece('ring',color,p.x,y,p.z,.4,.4,.4*thick,.9);
    m.rotation.x=-Math.PI/2;
    add(m,start,dur,t=>{const k=.3+size*1.9*Math.sin(t*Math.PI/2);m.scale.set(k,k,k*thick);m.material.opacity=.95*(1-t);});
    const d=glowPiece('disc',color,p.x,y-.01,p.z,.2,.01,.2,.35);
    add(d,start,dur*.7,t=>{const k=.2+size*1.6*t;d.scale.set(k,.01,k);d.material.opacity=.4*(1-t);});
  }
  /** Chispas que saltan desde un punto. */
  function sparks(p,colors,{start=performance.now(),n=10,spread=.6,high=.7,dur=420,size=.1,y=.35}={}){
    for(let i=0;i<(reduced?Math.ceil(n/3):n);i++){
      const a=Math.random()*Math.PI*2,r=spread*(.5+Math.random()*.6),h=high*(.5+Math.random()*.7);
      const m=glowPiece('gem',colors[i%colors.length],p.x,y,p.z,size,size,size);
      add(m,start+Math.random()*40,dur*(.7+Math.random()*.5),t=>{
        m.position.set(p.x+Math.cos(a)*r*t,y+Math.sin(t*Math.PI)*h-t*.15,p.z+Math.sin(a)*r*t);
        m.scale.setScalar(size*(1-t));m.rotation.y=t*9;
      });
    }
  }
  /** Rayo quebrado de a a b que parpadea. */
  function bolt(a,b,color='#fff6a8',{start=performance.now(),dur=260,segments=6,jitter=.22}={}){
    const pts=[a.clone()];
    for(let i=1;i<segments;i++){const q=a.clone().lerp(b,i/segments);q.x+=(Math.random()-.5)*jitter*2;q.z+=(Math.random()-.5)*jitter*2;q.y+=(Math.random()-.5)*jitter;pts.push(q);}
    pts.push(b.clone());
    for(let i=0;i<pts.length-1;i++){
      const A=pts[i],B=pts[i+1],len=A.distanceTo(B);
      for(const [w,col,o] of [[.2,color,.55],[.07,'#ffffff',1]]){
        const m=glowPiece('cube',col,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,w,w,len,o);
        m.lookAt(B);
        add(m,start,dur,t=>{m.visible=!(t>.22&&t<.3)&&!(t>.6&&t<.66);m.material.opacity=o*(1-t*.7);});
      }
    }
  }
  /** Púa (hielo, agua) que brota del suelo y se hunde. */
  function spike(p,color,{start=performance.now(),dur=520,h=.9,w=.22,tilt=0}={}){
    const m=glowPiece('cone',color,p.x,0,p.z,w,.01,w,.9);
    m.rotation.z=tilt;
    const core=glowPiece('cone','#ffffff',p.x,0,p.z,w*.35,.01,w*.35,.45);
    add(m,start,dur,t=>{const k=t<.25?t/.25:t<.7?1:1-(t-.7)/.3;m.scale.y=h*Math.max(.01,k);m.position.y=h*k/2;m.material.opacity=.9*Math.min(1,k*1.4);});
    add(core,start,dur,t=>{const k=t<.25?t/.25:t<.7?1:1-(t-.7)/.3;core.scale.y=h*.7*Math.max(.01,k);core.position.y=h*.35*k;});
  }
  /** Lenguas de fuego que suben y se apagan. */
  function flames(p,{start=performance.now(),n=5,radius=.25,h=.7,dur=560}={}){
    for(let i=0;i<(reduced?2:n);i++){
      const a=i/n*Math.PI*2+Math.random(),r=radius*Math.random();
      const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;
      for(const [col,w,k] of [['#ff5a1f',.2,1],['#ffd36b',.1,.6]]){
        const m=glowPiece('cone',col,x,0,z,w,.01,w,.95);
        const d=Math.random()*80;
        add(m,start+d,dur,t=>{const f=Math.sin(t*Math.PI)*(.85+.3*Math.sin(t*40+i));m.scale.y=h*k*Math.max(.01,f);m.position.y=h*k*f/2+.02;m.material.opacity=.95*(1-t*.5);});
      }
    }
  }
  /** Esfera (cúpula) que se hincha y se apaga. */
  function dome(p,color,{start=performance.now(),dur=520,size=1.2,y=.4,opacity=.35}={}){
    const m=glowPiece('orb',color,p.x,y,p.z,.2,.2,.2,opacity);
    add(m,start,dur,t=>{const k=.2+size*Math.sin(t*Math.PI/2);m.scale.set(k,k*.8,k);m.material.opacity=opacity*(1-t);});
  }
  /** Barrido en arco (gemas encendidas en secuencia) alrededor de un centro. */
  function sweep(c,a0,a1,radius,color,{start=performance.now(),dur=360,y=.45,n=14}={}){
    for(let i=0;i<n;i++){
      const a=a0+(a1-a0)*i/(n-1);
      const m=glowPiece('gem',i%3?color:'#ffffff',c.x+Math.cos(a)*radius,y,c.z+Math.sin(a)*radius,.16,.16,.16);
      add(m,start+i*dur*.35/n,dur*.65,t=>{m.scale.setScalar(.2*(1-t));m.position.y=y+t*.1;});
    }
  }
  /** Partículas que viajan de a a b (robo de vida, energía que vuelve). */
  function stream(a,b,color,{start=performance.now(),n=6,dur=420,y=.6,size=.11}={}){
    for(let i=0;i<(reduced?2:n);i++){
      const off=(Math.random()-.5)*.5,m=glowPiece('orb',color,a.x,y,a.z,size,size,size);
      add(m,start+i*45,dur,t=>{m.position.lerpVectors(a,b,t);m.position.y=y+Math.sin(t*Math.PI)*(.35+off);m.position.x+=Math.sin(t*Math.PI)*off;m.scale.setScalar(size*(1-t*.4));});
    }
  }
  /** Lanza que vuela recta y deja estela. */
  function javelin(a,b,color,{start=performance.now(),dur=200,y=.62}={}){
    const A=a.clone(),B=b.clone();A.y=B.y=y;
    const m=glowPiece('cone','#f4f6ff',A.x,y,A.z,.09,.75,.09,1);
    const dir=B.clone().sub(A).normalize();
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);
    let last=0;
    add(m,start,dur,(t,now)=>{m.position.lerpVectors(A,B,t);
      if(now-last>18&&!reduced){last=now;const q=m.position;const sp=glowPiece('gem',color,q.x,q.y,q.z,.12,.12,.12,.9);add(sp,now,240,u=>{sp.scale.setScalar(.12*(1-u));sp.material.opacity=.9*(1-u);});}});
  }
  /** Flecha física: astil, punta y plumas. Vuela recta o en parábola; deja estela. Devuelve cuándo llega (ms). */
  function arrowFlight(a,b,{start=performance.now(),speed=.045,arc=0,curve=0,tip='#e9edf5',trail=null,y=.75,size=1}={}){
    const A=a.clone(),B=b.clone();A.y=y;B.y=.55;
    const dist=A.distanceTo(B),dur=Math.max(120,dist/speed*(arc?1.5:1));
    const g=new T.Group();g.visible=false;transient.add(g);
    piece(g,'cube','#7a5435',0,0,-.18*size,.035*size,.035*size,.62*size);
    piece(g,'cone',tip,0,0,.17*size,.07*size,.16*size,.07*size).rotation.x=Math.PI/2;
    for(const k of [-1,1])piece(g,'cube','#f2ecd8',.03*k*size,0,-.45*size,.012,.07*size,.12*size);
    const side=new T.Vector3(B.z-A.z,0,A.x-B.x).normalize();
    const at=t=>{const p=A.clone().lerp(B,t);p.y+=Math.sin(t*Math.PI)*arc;p.addScaledVector(side,Math.sin(t*Math.PI)*curve);return p;};
    let last=0;
    effects.push({mesh:g,start,duration:dur,update:(t,now)=>{
      const p=at(t),q=at(Math.min(1,t+.02));
      g.position.copy(p);if(q.distanceToSquared(p)>1e-6)g.lookAt(q);
      if(trail&&!reduced&&now-last>16){last=now;const c=trail[Math.floor(Math.random()*trail.length)];
        const sp=glowPiece('gem',c,p.x,p.y,p.z,.11,.11,.11,.9);add(sp,now,300,u=>{sp.scale.setScalar(.12*(1-u));sp.material.opacity=.9*(1-u);sp.position.y-=.002;});}
    }});
    return start+dur;
  }
  /** Flecha que sube recta al cielo desde el arquero y luego cae vertical sobre el objetivo. */
  function skyArrow(a,b,{start=performance.now(),tip='#e9edf5',trail=null}={}){
    const up=a.clone();up.y=.8;const top=a.clone();top.y=6;
    arrowFlight(up,top,{start,speed:.05,tip,trail,y:.8});
    const high=b.clone();high.y=6;
    const fall=start+260;
    const g=new T.Group();g.visible=false;transient.add(g);
    piece(g,'cube','#7a5435',0,0,-.18,.04,.04,.7);piece(g,'cone',tip,0,0,.18,.08,.18,.08).rotation.x=Math.PI/2;
    for(const k of [-1,1])piece(g,'cube','#f2ecd8',.03*k,0,-.47,.012,.08,.13);
    let last=0;
    effects.push({mesh:g,start:fall,duration:220,update:(t,now)=>{
      g.position.set(b.x,6-5.6*t*t,b.z);g.lookAt(b.x,-10,b.z);
      if(trail&&!reduced&&now-last>16){last=now;const sp=glowPiece('gem',trail[0],b.x,g.position.y+.3,b.z,.13,.13,.13);add(sp,now,280,u=>{sp.scale.setScalar(.13*(1-u));});}
    }});
    return fall+220;
  }
  /** Nube tóxica: orbes verdes que suben y se dispersan. */
  function cloud(p,colors,{start=performance.now(),n=10,size=.9,dur=800}={}){
    for(let i=0;i<(reduced?3:n);i++){
      const a=Math.random()*Math.PI*2,r=Math.random()*size*.6;
      const m=glowPiece('orb',colors[i%colors.length],p.x,.3,p.z,.2,.2,.2,.55);
      add(m,start+Math.random()*120,dur,t=>{const k=.15+size*.35*Math.sin(t*Math.PI*.8);m.scale.setScalar(k);
        m.position.set(p.x+Math.cos(a)*(r+t*size*.5),.3+t*.7,p.z+Math.sin(a)*(r+t*size*.5));m.material.opacity=.55*(1-t);});
    }
  }
  const sick=['#9acb4a','#b06ad0','#6a8a2a'];
  /** Cuánto esperar: hasta que la flecha llega (más un respiro para el impacto). */
  const hold=(time,land)=>Math.max(0,land-time)+40;
  const fire=['#ff6a2b','#ffb347','#ffe9a8'],volt=['#fff36b','#9fd8ff','#ffffff'],frost=['#a8f0ff','#4fb6e0','#ffffff'];
  // ── Fuego de verdad (Bola de fuego del Mago): esfera con shader de ruido, partículas suaves y luz que viaja. ──
  /** Textura de partícula suave (degradado radial), generada por código y compartida. */
  const softTex=(()=>{
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
    const r=g.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=r;g.fillRect(0,0,64,64);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
  })();
  /** Partícula de cara a la cámara: fuego (aditiva) o humo (normal). `update(t)` recibe la vida de 0 a 1. */
  function puff(x,y,z,color,size,{start=performance.now(),dur=500,smoke=false,opacity=1,update=null,map=softTex}={}){
    const mat=new T.SpriteMaterial({map,color,transparent:true,opacity,depthWrite:false,
      blending:smoke?T.NormalBlending:T.AdditiveBlending});
    const s=new T.Sprite(mat);s.position.set(x,y,z);s.scale.setScalar(size);s.visible=false;transient.add(s);
    effects.push({mesh:s,start,duration:dur,update:(t,now)=>update?.(t,now,s,mat),end:()=>mat.dispose()});
    return s;
  }
  // Ruido simplex 3D (Ashima/Stefan Gustavson, MIT) y fbm de 4 octavas, para que el fuego se mueva solo.
  const NOISE_GLSL=`vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
i=mod289(i);vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
float fbm(vec3 p){float f=0.,a=.5;for(int i=0;i<4;i++){f+=a*snoise(p);p*=2.03;a*=.5;}return f;}`;
  const fireBallGeo=new T.IcosahedronGeometry(1,4);
  /**
   * Material de fuego: la superficie se deforma con ruido y se estira hacia atrás (contra `uDir`, la dirección de
   * vuelo); el color va del rojo oscuro del borde al blanco amarillento del núcleo, con mezcla aditiva.
   */
  function fireMaterial(){
    return new T.ShaderMaterial({
      uniforms:{uTime:{value:0},uDir:{value:new T.Vector3(1,0,0)},uFade:{value:1},uStretch:{value:.9},uWild:{value:.28}},
      vertexShader:NOISE_GLSL+`
uniform float uTime,uStretch,uWild;uniform vec3 uDir;varying float vN;varying vec3 vNormal,vView;
void main(){
  vec3 p=position;float n=fbm(normal*3.2+uDir*uTime*-5.+vec3(0.,uTime*1.6,0.));
  float back=max(0.,dot(normal,-uDir));
  p+=normal*n*uWild+(-uDir)*back*back*uStretch*(.65+n*.8);
  vN=n;vec4 mv=modelViewMatrix*vec4(p,1.);vNormal=normalize(normalMatrix*normal);vView=normalize(-mv.xyz);
  gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform float uFade;varying float vN;varying vec3 vNormal,vView;
void main(){
  float face=abs(dot(vNormal,vView));
  float heat=clamp(face*.9+vN*.9-.15,0.,1.);
  vec3 c=mix(vec3(.35,.02,.0),vec3(.95,.22,.02),smoothstep(.1,.45,heat));
  c=mix(c,vec3(1.,.55,.1),smoothstep(.45,.75,heat));
  c=mix(c,vec3(1.,.88,.55),smoothstep(.85,1.,heat));
  float a=smoothstep(.05,.5,heat)*uFade;
  gl_FragColor=vec4(c*a*1.15,a);}`,
      transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  }
  /** Luz de efectos libre (las hay fijas en la escena para no recompilar shaders), o null. */
  const takeFxLight=(color='#ff8a3a',distance=5.5)=>{
    const l=fxLights.find(l=>!l.userData.busy)||null;
    if(l){l.userData.busy=true;l.color.set(color);l.distance=distance;}
    return l;
  };
  /** Ejecuta `fn` una vez cuando el reloj de efectos llegue a `at` (p. ej., el temblor justo al impactar). */
  const later=(at,fn)=>{let done=false;effects.push({mesh:new T.Object3D(),start:at,duration:60,update:()=>{if(!done){done=true;fn();}}});};
  /** Fogonazo: la luz salta en `p` y se apaga en `dur` ms; después queda libre. */
  function flash(light,p,{start=performance.now(),power=70,dur=650,y=.6}={}){
    if(!light)return;
    effects.push({mesh:new T.Object3D(),start,duration:dur,update:t=>{
      light.position.set(p.x,y,p.z);light.intensity=(reduced?power*.55:power)*Math.pow(1-t,2);},
      end:()=>{light.intensity=0;light.position.set(0,-6,0);light.userData.busy=false;}});
  }
  /**
   * Estela de fuego para algo que se mueve: devuelve `emit(now,p)`, que suelta llamas que se encogen y enrojecen,
   * humo que sube y se ensancha, y brasas que caen. `size` es el tamaño del foco.
   */
  function fireTrail(size,{smoke=true,embers=true}={}){
    let last=0,lastSmoke=0,lastEmber=0;
    return (now,p)=>{
      if(reduced)return;
      if(now-last>14){last=now;
        for(let k=0;k<2;k++){
          const j=()=>(Math.random()-.5)*size*.8;
          const x=p.x+j(),y=p.y+j(),z=p.z+j(),s0=size*(1.5+Math.random()*.9);
          puff(x,y,z,'#ff8a2a',s0,{start:now,dur:240+Math.random()*160,update:(u,_n,s,m)=>{
            s.scale.setScalar(s0*(1-u*.6));s.position.y=y+u*.12;
            m.color.setRGB(1,.5-.38*u,.14-.12*u);m.opacity=(1-u)*.6;}});
        }
      }
      if(smoke&&now-lastSmoke>38){lastSmoke=now;
        const x=p.x,y=p.y,z=p.z,s0=size*2;
        puff(x,y,z,'#2c2420',s0,{start:now+90,dur:800,smoke:true,opacity:0,update:(u,_n,s,m)=>{
          s.scale.setScalar(s0*(1+u*1.6));s.position.y=y+u*.45;m.opacity=.32*Math.sin(u*Math.PI)*(1-u*.4);}});
      }
      if(embers&&now-lastEmber>45){lastEmber=now;
        const x=p.x,y=p.y,z=p.z,vx=(Math.random()-.5)*.6,vz=(Math.random()-.5)*.6;
        puff(x,y,z,'#ffb347',.09,{start:now,dur:500,update:(u,_n,s,m)=>{
          s.position.set(x+vx*u,y+.2*u-1.1*u*u,z+vz*u);m.opacity=1-u;s.scale.setScalar(.09*(1-u*.5));}});
      }
    };
  }
  /** Lluvia de brasas: saltan desde `p`, caen con gravedad, rebotan una vez en el suelo y se apagan. */
  function embers(p,{start=performance.now(),n=18,spread=1.2,high=1.1,y=.35,dur=900}={}){
    for(let i=0;i<(reduced?Math.ceil(n/4):n);i++){
      const a=Math.random()*Math.PI*2,v=spread*(.35+Math.random()*.75),up=high*(.5+Math.random()*.8);
      const vx=Math.cos(a)*v,vz=Math.sin(a)*v,s0=.06+Math.random()*.06;
      puff(p.x,y,p.z,Math.random()<.5?'#ffb347':'#ff6a2a',s0,{start:start+Math.random()*60,dur:dur*(.6+Math.random()*.5),update:(u,_n,s,m)=>{
        const t=u*1.4;let h=y+up*t*2-2.6*t*t;let k=1;
        if(h<.03){h=.03+Math.abs(Math.sin(t*9))*.05;k=.4;}
        s.position.set(p.x+vx*u,h,p.z+vz*u*k);m.opacity=1-u*u;s.scale.setScalar(s0*(1-u*.4));}});
    }
  }
  /**
   * Explosión de fuego en `p`: bola de llamas con el shader de fuego que se hincha y se apaga, humo que sube y
   * chispas. `scale` es el tamaño (0,6 la de la Bola de fuego).
   */
  function fireBurst(p,{start=performance.now(),scale=.6,smoke=5,dur=520}={}){
    const m=fireMaterial();m.uniforms.uStretch.value=0;m.uniforms.uWild.value=.45;m.uniforms.uDir.value.set(0,-1,0);
    const ball=new T.Mesh(fireBallGeo,m);ball.position.set(p.x,.3,p.z);ball.visible=false;transient.add(ball);
    effects.push({mesh:ball,start,duration:dur,update:(t,now)=>{
      m.uniforms.uTime.value=now/1000;const k=scale*(.25+.75*Math.sin(Math.min(1,t*1.6)*Math.PI/2));
      ball.scale.set(k,k*.8,k);ball.position.y=.25+t*.25;m.uniforms.uFade.value=1-t*t;},end:()=>m.dispose()});
    if(reduced)return;
    for(let i=0;i<smoke;i++){
      const a=Math.random()*Math.PI*2,r=Math.random()*.25*scale/.6,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r,s0=(.5+Math.random()*.3)*scale/.6;
      puff(x,.35,z,'#2a221e',s0,{start:start+180+i*40,dur:1100,smoke:true,opacity:0,update:(u,_n,s,m2)=>{
        s.scale.setScalar(s0*(1+u*1.4));s.position.y=.35+u*1.1;m2.opacity=.4*Math.sin(u*Math.PI);}});
    }
  }
  /** Llama pegada a algo (marca encendida): foco de fuego pequeño que titila en `p` durante `dur` ms. */
  function smolder(p,{start=performance.now(),dur=900,size=.12,y=.75}={}){
    const m=fireMaterial();m.uniforms.uStretch.value=.5;m.uniforms.uDir.value.set(0,-1,0);
    const ball=new T.Mesh(fireBallGeo,m);ball.position.set(p.x,y,p.z);ball.scale.setScalar(size);ball.visible=false;transient.add(ball);
    const trail=fireTrail(size*.8,{embers:false});
    effects.push({mesh:ball,start,duration:dur,update:(t,now)=>{m.uniforms.uTime.value=now/1000;
      ball.scale.setScalar(size*(1+.15*Math.sin(now*.03)));m.uniforms.uFade.value=t<.8?1:1-(t-.8)/.2;
      if(t<.8)trail(now,ball.position);},end:()=>m.dispose()});
  }
  /**
   * Bola de fuego: sale del báculo, vuela casi recta y rápida con lenguas, estela de llamas que pasan a humo,
   * brasas que caen y una luz naranja que ilumina lo que tiene debajo. Devuelve cuándo llega y su luz.
   */
  function fireball(a,b,{start=performance.now(),speed=.011,size=.32}={}){
    const A=a.clone(),B=b.clone();A.y=1.05;B.y=.45;
    const dist=A.distanceTo(B),dur=Math.max(260,dist/speed);
    const dir=B.clone().sub(A).normalize();
    const at=t=>{const p=A.clone().lerp(B,t);p.y+=Math.sin(t*Math.PI)*.35*Math.min(1,dist/4);return p;};
    const g=new T.Group();g.visible=false;transient.add(g);
    const outer=fireMaterial(),inner=fireMaterial();
    outer.uniforms.uDir.value.copy(dir);inner.uniforms.uDir.value.copy(dir);
    inner.uniforms.uStretch.value=.45;inner.uniforms.uWild.value=.15;
    const shell=new T.Mesh(fireBallGeo,outer);shell.scale.setScalar(size);g.add(shell);
    const core=new T.Mesh(fireBallGeo,inner);core.scale.setScalar(size*.6);g.add(core);
    const glow=new T.Sprite(new T.SpriteMaterial({map:softTex,color:'#ff5a14',transparent:true,opacity:.45,depthWrite:false,blending:T.AdditiveBlending}));
    glow.scale.setScalar(size*6);g.add(glow);
    const light=takeFxLight();const trail=fireTrail(size);
    effects.push({mesh:g,start,duration:dur,update:(t,now)=>{
      const p=at(t),q=at(Math.min(1,t+.03));
      g.position.copy(p);
      const d=q.clone().sub(p);if(d.lengthSq()>1e-8){d.normalize();outer.uniforms.uDir.value.copy(d);inner.uniforms.uDir.value.copy(d);}
      const time=now/1000;outer.uniforms.uTime.value=time;inner.uniforms.uTime.value=time+3.1;
      const grow=Math.min(1,t/.12);g.scale.setScalar(.35+.65*grow);
      glow.material.opacity=.42+.1*Math.sin(now*.05);
      if(light){light.position.set(p.x,p.y+.1,p.z);light.intensity=(reduced?18:22+Math.sin(now*.045)*4+Math.sin(now*.11)*2)*grow;}
      trail(now,p);
    },end:()=>{outer.dispose();inner.dispose();glow.material.dispose();}});
    return {land:start+dur,light};
  }
  /** Impacto de la Bola de fuego: fogonazo, bola de llamas central que corre a las casillas del área, humo y temblor. */
  function fireImpact(center,area,{start=performance.now(),light=null}={}){
    quake(.16,280);
    flash(light,center,{start});
    fireBurst(center,{start,scale:.62});
    area.forEach(p=>{if(p.distanceTo(center)>.1)fireBurst(p,{start:start+70+p.distanceTo(center)*60,scale:.42,smoke:3});});
    sparks(center,['#ffcf6a','#ff7a2a','#fff2c0'],{start,n:16,spread:1.1,high:.9,size:.08});
  }
  /**
   * Flecha de fuego (Arquero): la flecha de siempre con la punta envuelta en el shader de fuego, estela de llamas y
   * humo y luz naranja que la sigue. `arc` (caída desde lo alto) y `curve` (desvío lateral) como en arrowFlight.
   * Devuelve cuándo llega y su luz (para el fogonazo del impacto).
   */
  function fireArrow(a,b,{start=performance.now(),speed=.045,arc=0,curve=0,y=.75,size=1,flame=.13}={}){
    const A=a.clone(),B=b.clone();A.y=y;B.y=.55;
    const dist=A.distanceTo(B),dur=Math.max(120,dist/speed*(arc?1.5:1));
    const g=new T.Group();g.visible=false;transient.add(g);
    piece(g,'cube','#3a2416',0,0,-.18*size,.035*size,.035*size,.62*size);              // asta chamuscada
    piece(g,'cone','#ffb347',0,0,.17*size,.07*size,.16*size,.07*size).rotation.x=Math.PI/2;
    for(const k of [-1,1])piece(g,'cube','#c43a2e',.03*k*size,0,-.45*size,.012,.07*size,.12*size);
    const m=fireMaterial();m.uniforms.uStretch.value=1.1;
    const tip=new T.Mesh(fireBallGeo,m);tip.position.z=.16*size;tip.scale.setScalar(flame);g.add(tip);
    const glow=new T.Sprite(new T.SpriteMaterial({map:softTex,color:'#ff5a14',transparent:true,opacity:.4,depthWrite:false,blending:T.AdditiveBlending}));
    glow.position.z=.16*size;glow.scale.setScalar(flame*5);g.add(glow);
    const side=new T.Vector3(B.z-A.z,0,A.x-B.x).normalize();
    const at=t=>{const p=A.clone().lerp(B,t);p.y+=Math.sin(t*Math.PI)*arc;p.addScaledVector(side,Math.sin(t*Math.PI)*curve);return p;};
    const light=takeFxLight();const trail=fireTrail(flame*1.1,{embers:true});
    const w=new T.Vector3();
    effects.push({mesh:g,start,duration:dur,update:(t,now)=>{
      const p=at(t),q=at(Math.min(1,t+.02));
      g.position.copy(p);if(q.distanceToSquared(p)>1e-6){g.lookAt(q);m.uniforms.uDir.value.copy(q.clone().sub(p).normalize());}
      m.uniforms.uTime.value=now/1000;
      tip.getWorldPosition(w);
      if(light){light.position.copy(w);light.intensity=reduced?10:14+Math.sin(now*.05)*3;}
      trail(now,w);
    },end:()=>{m.dispose();glow.material.dispose();}});
    return {land:start+dur,light};
  }
  // ── Hielo de verdad (Arquero y Mago): cristales facetados, escarcha en el suelo, vaho frío y luz azul. ──
  const crystalGeo=(()=>{const g=new T.CylinderGeometry(0,.5,1,5,1);g.translate(0,.5,0);return g.toNonIndexed();})();
  const shardGeo=new T.OctahedronGeometry(.5,0);
  /** Material de cristal de hielo: brillante, facetado y algo translúcido (lo iluminan las luces de la escena). */
  // Lambert y no Standard: con las antorchas con sombra, el shader Standard tardaba tanto en compilarse que congelaba
  // el juego la primera vez que salía un cristal (sobre todo en Windows).
  const iceMaterial=(opacity=.88)=>new T.MeshLambertMaterial({color:'#bfeaff',emissive:'#2a7fb0',emissiveIntensity:.6,
    flatShading:true,transparent:true,opacity,depthWrite:true});
  /** Textura de escarcha (ramas de cristal desde el centro), generada una vez. */
  const frostTex=(()=>{
    const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
    const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(220,245,255,.55)');r.addColorStop(.6,'rgba(160,220,255,.25)');r.addColorStop(1,'rgba(160,220,255,0)');
    g.fillStyle=r;g.fillRect(0,0,128,128);
    let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    const branch=(x,y,a,len,w,depth)=>{
      const x2=x+Math.cos(a)*len,y2=y+Math.sin(a)*len;
      g.strokeStyle=`rgba(235,250,255,${.35+depth*.15})`;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
      if(depth>0)for(let i=1;i<=3;i++){const t=i/4;branch(x+(x2-x)*t,y+(y2-y)*t,a+(rnd()<.5?-1:1)*(.6+rnd()*.4),len*.42,w*.65,depth-1);}
    };
    for(let i=0;i<9;i++)branch(64,64,i/9*Math.PI*2+rnd()*.3,40+rnd()*16,2.2,2);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
  })();
  /** Cristal de hielo que brota en `p` (con un pequeño rebote), aguanta y se hunde resquebrajándose. */
  function iceCrystal(p,{start=performance.now(),h=.8,w=.24,tilt=0,yaw=Math.random()*6,dur=900}={}){
    const m=iceMaterial();const mesh=new T.Mesh(crystalGeo,m);
    mesh.position.set(p.x,0,p.z);mesh.rotation.set(0,yaw,tilt);mesh.scale.set(w,.01,w);mesh.visible=false;transient.add(mesh);
    const core=glowPiece('cone','#e8fbff',p.x,0,p.z,w*.35,.01,w*.35,.5);core.rotation.copy(mesh.rotation);
    effects.push({mesh,start,duration:dur,update:t=>{
      const k=t<.16?1.15*Math.sin(t/.16*Math.PI/2):t<.24?1.15-(t-.16)/.08*.15:t<.72?1:1-(t-.72)/.28;
      mesh.scale.set(w,h*Math.max(.01,k),w);mesh.position.y=t>.72?-(t-.72)*.4:0;
      m.opacity=.88*(t<.72?1:1-(t-.72)/.28);},end:()=>m.dispose()});
    add(core,start,dur*.7,t=>{const k=t<.23?t/.23:1;core.scale.set(w*.35,h*.75*k,w*.35);core.position.y=0;core.material.opacity=.5*(1-t);});
  }
  /** Mancha de escarcha que se extiende por el suelo desde `p` y se derrite. */
  function frostPatch(p,{start=performance.now(),size=1.1,dur=1500,opacity=size>2?.45:.9}={}){
    const mat=new T.MeshBasicMaterial({map:frostTex,transparent:true,opacity:0,depthWrite:false,color:'#dff6ff'});
    const m=new T.Mesh(new T.PlaneGeometry(1,1),mat);m.rotation.x=-Math.PI/2;m.rotation.z=Math.random()*6;
    m.position.set(p.x,.015,p.z);m.visible=false;transient.add(m);
    effects.push({mesh:m,start,duration:dur,update:t=>{const k=size*Math.min(1,.3+t*4);m.scale.set(k,k,1);
      mat.opacity=opacity*(t<.15?t/.15:t<.6?1:1-(t-.6)/.4);},end:()=>{mat.dispose();m.geometry.dispose();}});
  }
  /** Vaho frío: neblina azulada que se arrastra a ras de suelo y se disipa. */
  function coldMist(p,{start=performance.now(),n=6,spread=.7,dur=1100}={}){
    if(reduced)return;
    for(let i=0;i<n;i++){
      const a=Math.random()*Math.PI*2,v=spread*(.4+Math.random()*.6),s0=.45+Math.random()*.3;
      puff(p.x,.12,p.z,'#bfe6ff',s0,{start:start+i*30,dur,smoke:true,opacity:0,update:(u,_n,s,m)=>{
        s.position.set(p.x+Math.cos(a)*v*u,.12+u*.15,p.z+Math.sin(a)*v*u);s.scale.setScalar(s0*(1+u*1.2));m.opacity=.32*Math.sin(u*Math.PI);}});
    }
  }
  /** Esquirlas de hielo que saltan girando desde `p` y caen. */
  function iceShards(p,{start=performance.now(),n=10,spread=1,high=.9,y=.3,dur=700}={}){
    for(let i=0;i<(reduced?Math.ceil(n/3):n);i++){
      const a=Math.random()*Math.PI*2,v=spread*(.4+Math.random()*.6),up=high*(.5+Math.random()*.7),s0=.05+Math.random()*.05;
      const m=iceMaterial(.95);const sh=new T.Mesh(shardGeo,m);sh.scale.set(s0,s0*1.8,s0);sh.visible=false;transient.add(sh);
      const sx=Math.random()*12,sz=Math.random()*12;
      effects.push({mesh:sh,start:start+Math.random()*40,duration:dur*(.7+Math.random()*.4),update:u=>{
        const t=u*1.3;sh.position.set(p.x+Math.cos(a)*v*u,Math.max(.03,y+up*t*2-2.6*t*t),p.z+Math.sin(a)*v*u);
        sh.rotation.set(u*sx,0,u*sz);m.opacity=.95*(1-u*u);},end:()=>m.dispose()});
    }
  }
  /** Golpe de hielo en `p`: racimo de cristales, escarcha, esquirlas, vaho y fogonazo frío (con `light`). */
  function iceImpact(p,{start=performance.now(),size=1,crystals=3,light=null,power=35}={}){
    for(let i=0;i<crystals;i++){
      const a=i/crystals*Math.PI*2+Math.random(),r=i?.12*size:0;
      iceCrystal(new T.Vector3(p.x+Math.cos(a)*r,0,p.z+Math.sin(a)*r),{start:start+i*35,h:(i?.5:.8)*size,w:(i?.17:.24)*size,tilt:i?(Math.random()<.5?-1:1)*(.35+Math.random()*.3):0});
    }
    frostPatch(p,{start,size:1.1*size});iceShards(p,{start,n:Math.round(10*size)});coldMist(p,{start:start+60,n:Math.round(4*size)});
    flash(light,p,{start,power,dur:500,y:.5});
  }
  /** Flecha de hielo: punta de cristal, estela de destellos y vaho, y luz fría que la sigue. Devuelve llegada y luz. */
  function iceArrow(a,b,{start=performance.now(),speed=.045,arc=0,curve=0,y=.75,size=1}={}){
    const A=a.clone(),B=b.clone();A.y=y;B.y=.55;
    const dist=A.distanceTo(B),dur=Math.max(120,dist/speed*(arc?1.5:1));
    const g=new T.Group();g.visible=false;transient.add(g);
    piece(g,'cube','#7a6a5a',0,0,-.18*size,.035*size,.035*size,.62*size);
    for(const k of [-1,1])piece(g,'cube','#dff4ff',.03*k*size,0,-.45*size,.012,.07*size,.12*size);
    const tm=iceMaterial(.95);const tip=new T.Mesh(crystalGeo,tm);tip.rotation.x=Math.PI/2;tip.position.z=.1*size;tip.scale.set(.1*size,.24*size,.1*size);g.add(tip);
    const glow=new T.Sprite(new T.SpriteMaterial({map:softTex,color:'#7fd6ff',transparent:true,opacity:.45,depthWrite:false,blending:T.AdditiveBlending}));
    glow.position.z=.2*size;glow.scale.setScalar(.5*size);g.add(glow);
    const side=new T.Vector3(B.z-A.z,0,A.x-B.x).normalize();
    const at=t=>{const p=A.clone().lerp(B,t);p.y+=Math.sin(t*Math.PI)*arc;p.addScaledVector(side,Math.sin(t*Math.PI)*curve);return p;};
    const light=takeFxLight('#8fd8ff',4);let last=0,lastMist=0;const w=new T.Vector3();
    effects.push({mesh:g,start,duration:dur,update:(t,now)=>{
      const p=at(t),q=at(Math.min(1,t+.02));g.position.copy(p);if(q.distanceToSquared(p)>1e-6)g.lookAt(q);
      tip.getWorldPosition(w);
      if(light){light.position.copy(w);light.intensity=reduced?7:10+Math.sin(now*.04)*2;}
      if(reduced)return;
      if(now-last>16){last=now;const x=w.x+(Math.random()-.5)*.1,yy=w.y+(Math.random()-.5)*.1,z=w.z+(Math.random()-.5)*.1;
        puff(x,yy,z,Math.random()<.5?'#e8fbff':'#8fd8ff',.12,{start:now,dur:320,update:(u,_n,s,m)=>{s.position.y=yy-u*.15;s.scale.setScalar(.12*(1-u));m.opacity=1-u;}});}
      if(now-lastMist>40){lastMist=now;const x=w.x,yy=w.y,z=w.z;
        puff(x,yy,z,'#cfeeff',.3,{start:now,dur:600,smoke:true,opacity:0,update:(u,_n,s,m)=>{s.scale.setScalar(.3*(1+u*1.5));m.opacity=.22*Math.sin(u*Math.PI);}});}
    },end:()=>{tm.dispose();glow.material.dispose();}});
    return {land:start+dur,light};
  }
  let fxSamples=null;
  /**
   * Precompila en segundo plano los materiales de los efectos (cristal de hielo, escarcha, fuego, chispas y humo)
   * con las luces del escenario recién montado: así el primer hechizo no congela el juego mientras el navegador
   * compila su shader. Las muestras no se añaden a la escena.
   */
  function warmFx(){
    try{
      if(!fxSamples){
        fxSamples=new T.Group();
        fxSamples.add(new T.Mesh(crystalGeo,iceMaterial()),new T.Mesh(shardGeo,iceMaterial(.95)),new T.Mesh(fireBallGeo,fireMaterial()));
        const frost=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:frostTex,transparent:true,opacity:.5,depthWrite:false}));
        fxSamples.add(frost);
        fxSamples.add(new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
        for(const blending of [T.AdditiveBlending,T.NormalBlending])
          fxSamples.add(new T.Sprite(new T.SpriteMaterial({map:softTex,transparent:true,opacity:.5,depthWrite:false,blending})));
      }
      renderer.setRenderTarget(pixels);
      const job=renderer.compileAsync?renderer.compileAsync(fxSamples,camera,scene):Promise.resolve(renderer.compile(fxSamples,camera,scene));
      renderer.setRenderTarget(null);
      job.catch(()=>{});
      // Además se dibujan de verdad unos fotogramas, escondidas bajo el suelo del centro del tablero: así los shaders
      // salen con el estado real del render (la compilación sola no siempre acertaba con su clave y el primer rayo
      // o destello aún compilaba). No se liberan: si su material siguiera vivo en otro sitio, el shader queda.
      if(state?.width){
        const c=logical(state,Math.floor(state.height/2)*state.width+Math.floor(state.width/2));
        fxSamples.position.set(c.x,-.8,c.z);fxSamples.scale.setScalar(.3);
        transient.add(fxSamples);
        effects.push({mesh:new T.Object3D(),start:performance.now(),duration:150,update:()=>{},end:()=>transient.remove(fxSamples)});
      }
    }catch{}
  }
  /**
   * Trazo de estocada (Valkyria): una cinta afilada por los dos extremos que solo ocupa el último tramo del recorrido,
   * avanza con la punta de la lanza y se adelgaza y apaga enseguida; con un soplo de aire alrededor. Sustituye al
   * `streak`, que dibujaba un tubo recto de punta a punta. Misma clase de material que los demás destellos (sin tirón).
   */
  function thrustTrail(a,b,{start=performance.now(),dur=200,color='#ffd9b0',core='#fff4e6',width=.13,y=.62,tail=.45,air=true}={}){
    const A=a.clone(),B=b.clone();A.y=B.y=y;
    const dir=B.clone().sub(A),len=dir.length();if(len<1e-3)return;dir.normalize();
    camera.getWorldDirection(_view);
    const side=new T.Vector3().crossVectors(dir,_view);if(side.lengthSq()<1e-6)side.set(1,0,0);side.normalize();
    const seg=10,n=seg+1;
    const mk=(w,col,op)=>{
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*6),3));
      g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*6).map((_,k)=>k%3===1?1:0),3));
      const idx=[];for(let i=0;i<seg;i++){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}g.setIndex(idx);
      const m=new T.Mesh(g,new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending}));
      m.frustumCulled=false;m.visible=false;transient.add(m);return {m,w,op};};
    const layers=[mk(width,color,.38),mk(width*.25,core,.5)];
    const p=new T.Vector3();
    effects.push({mesh:layers[0].m,start,duration:dur,update:t=>{
      // La punta llega al objetivo en el primer 35 % y la cola la persigue; después se encoge hacia la punta.
      const head=Math.min(1,t/.35),back=Math.max(0,head-tail*(1-Math.max(0,t-.35)/.65));
      const fade=t<.35?1:1-(t-.35)/.65;
      for(const L of layers){const arr=L.m.geometry.attributes.position.array;
        for(let i=0;i<n;i++){const u=i/seg,k=back+(head-back)*u;
          // Ancho: nace fino en la cola, máximo cerca de la punta y acaba afilado.
          const h=L.w*fade*Math.pow(u,.8)*Math.pow(1-u,.25)*1.6/2;
          p.copy(A).addScaledVector(dir,len*k);
          arr[i*6]=p.x+side.x*h;arr[i*6+1]=p.y+side.y*h;arr[i*6+2]=p.z+side.z*h;
          arr[i*6+3]=p.x-side.x*h;arr[i*6+4]=p.y-side.y*h;arr[i*6+5]=p.z-side.z*h;}
        L.m.geometry.attributes.position.needsUpdate=true;L.m.visible=true;L.m.material.opacity=L.op*fade;}
    },end:()=>{for(const L of layers){transient.remove(L.m);L.m.geometry.dispose();}}});
    // Soplo: jirones de aire que se abren junto a la punta al llegar.
    if(air&&!reduced)for(let i=0;i<5;i++){const off=(Math.random()-.5)*.35,q=B.clone().addScaledVector(dir,-.35).addScaledVector(side,off),s0=.12+Math.random()*.06;
      puff(q.x,q.y+(Math.random()-.5)*.15,q.z,'#f4efe2',s0,{start:start+dur*.3+i*15,dur:320,update:(u,_n,sp,m)=>{
        sp.position.set(q.x+dir.x*u*.5,q.y,q.z+dir.z*u*.5);sp.scale.set(s0*(1+u*2.2),s0*.45,1);m.opacity=.35*(1-u);}});}
  }
  // ── Magia del Mago: piezas propias (círculos rúnicos, misiles arcanos, carámbanos, ventisca, nubes de tormenta,
  //    llamita, meteorito y suelo en brasas). Todo con texturas de canvas y los mismos shaders que los demás efectos. ──
  const _magicTex={};
  /** Textura de canvas cacheada por nombre (se dibuja una sola vez). */
  function magicTex(name,size,draw){
    if(_magicTex[name])return _magicTex[name];
    const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return _magicTex[name]=t;
  }
  /** Círculo mágico: dos anillos, hexagrama y runas cortas entre los anillos (blanco, se tiñe con el color). */
  const runeTex=()=>magicTex('rune',256,(g)=>{
    g.translate(128,128);g.strokeStyle='#fff';g.lineCap='round';
    g.lineWidth=6;g.beginPath();g.arc(0,0,118,0,Math.PI*2);g.stroke();
    g.lineWidth=3;g.beginPath();g.arc(0,0,98,0,Math.PI*2);g.stroke();g.beginPath();g.arc(0,0,58,0,Math.PI*2);g.stroke();
    for(const off of [0,Math.PI/3]){g.beginPath();for(let i=0;i<=3;i++){const a=off+i*2*Math.PI/3-Math.PI/2;g[i?'lineTo':'moveTo'](Math.cos(a)*98,Math.sin(a)*98);}g.stroke();}
    g.lineWidth=3.5;
    for(let i=0;i<18;i++){g.save();g.rotate(i/18*Math.PI*2);g.beginPath();const k=i%4;
      g.moveTo(-5,-112);g.lineTo(5,-104);if(k!==1){g.moveTo(0,-114);g.lineTo(0,-102);}if(k===2){g.moveTo(-6,-102);g.lineTo(6,-114);}if(k===3){g.moveTo(-6,-108);g.lineTo(6,-108);}
      g.stroke();g.restore();}
  });
  /** Copo de nieve de seis brazos con ramitas. */
  const snowTex=()=>magicTex('snow',64,(g)=>{
    g.translate(32,32);g.strokeStyle='#fff';g.lineWidth=3;g.lineCap='round';
    for(let i=0;i<6;i++){g.save();g.rotate(i*Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-27);g.moveTo(0,-15);g.lineTo(-7,-21);g.moveTo(0,-15);g.lineTo(7,-21);g.stroke();g.restore();}
  });
  /** Grietas incandescentes para el suelo en brasas: vetas quebradas que salen del centro, con un halo suave. */
  const emberCrackTex=()=>magicTex('cracks',128,(g)=>{
    const grd=g.createRadialGradient(64,64,4,64,64,62);grd.addColorStop(0,'rgba(255,255,255,.55)');grd.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=grd;g.fillRect(0,0,128,128);
    g.strokeStyle='#fff';g.lineCap='round';
    let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    for(let i=0;i<9;i++){let x=64,y=64,a=i/9*Math.PI*2+rnd()*.5;g.lineWidth=3.2;g.beginPath();g.moveTo(x,y);
      for(let k=0;k<6;k++){a+=(rnd()-.5)*.9;const l=6+rnd()*7;x+=Math.cos(a)*l;y+=Math.sin(a)*l;g.lineTo(x,y);g.lineWidth*=.8;}g.stroke();}
  });
  /** Círculo rúnico en el suelo (o en vertical con `upright`): aparece creciendo, gira y se apaga. */
  function runeCircle(p,{start=performance.now(),size=1.4,color='#b98cff',dur=900,spin=1.2,y=.05,opacity=.85}={}){
    const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:runeTex(),color,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
    m.rotation.x=-Math.PI/2;m.position.set(p.x,y,p.z);m.visible=false;transient.add(m);
    effects.push({mesh:m,start,duration:dur,update:t=>{const g=Math.min(1,t/.25);m.scale.setScalar(size*(.55+.45*(1-Math.pow(1-g,3))));
      m.rotation.z=t*spin*Math.PI;m.material.opacity=opacity*(t<.2?t/.2:t>.65?1-(t-.65)/.35:1);},end:()=>m.geometry.dispose()});
  }
  /** Misil arcano: núcleo brillante con dos motas que giran en hélice a su alrededor y dejan estela. */
  function arcaneMissile(a,b,{start=performance.now(),speed=.018,color='#c9a6ff',y=.7}={}){
    const A=a.clone(),B=b.clone();A.y=B.y=y;const dir=B.clone().sub(A),len=dir.length();dir.normalize();
    const dur=Math.max(150,len/speed),side=new T.Vector3(dir.z,0,-dir.x),up=new T.Vector3(0,1,0);
    const core=puff(A.x,y,A.z,'#ffffff',.28,{start,dur,update:(t,_n,s)=>{s.position.lerpVectors(A,B,t);}});
    puff(A.x,y,A.z,color,.6,{start,dur,update:(t,_n,s,m)=>{s.position.lerpVectors(A,B,t);m.opacity=.55+.2*Math.sin(t*40);}});
    let last=0;const q=new T.Vector3();
    effects.push({mesh:new T.Object3D(),start,duration:dur,update:(t,now)=>{
      if(reduced||now-last<22)return;last=now;
      for(const k of [0,Math.PI]){const a=t*len*9+k;q.lerpVectors(A,B,t).addScaledVector(side,Math.cos(a)*.16).addScaledVector(up,Math.sin(a)*.16);
        const x=q.x,yy=q.y,z=q.z;puff(x,yy,z,k?color:'#efe2ff',.12,{start:now,dur:300,update:(u,_n2,s,m)=>{s.scale.setScalar(.12*(1-u));m.opacity=1-u;}});}}});
    return start+dur;
  }
  /** Estallido arcano: destello violeta, motas que salen despedidas y un círculo rúnico fugaz en el suelo. */
  function arcaneBurst(p,{start=performance.now(),size=1,color='#b98cff'}={}){
    puff(p.x,.7,p.z,'#ffffff',.5*size,{start,dur:260,update:(u,_n,s,m)=>{s.scale.setScalar(.5*size*(1+u*1.5));m.opacity=1-u;}});
    puff(p.x,.7,p.z,color,1*size,{start,dur:420,update:(u,_n,s,m)=>{s.scale.setScalar(size*(.8+u*1.2));m.opacity=.6*(1-u);}});
    for(let i=0;i<(reduced?4:12);i++){const a=i/12*Math.PI*2+Math.random()*.3,v=(.6+Math.random()*.5)*size,h=(Math.random()-.3)*.6;
      puff(p.x,.7,p.z,i%3?color:'#ffffff',.1,{start,dur:420,update:(u,_n,s,m)=>{const o=1-Math.pow(1-u,2);s.position.set(p.x+Math.cos(a)*v*o,.7+h*o,p.z+Math.sin(a)*v*o);m.opacity=1-u;}});}
    runeCircle(p,{start,size:1.1*size,color,dur:600,spin:2,opacity:.6});
  }
  /**
   * Polvo de hielo (Invierno gélido): una nube de cristalitos brillantes que salta del cuerpo del enemigo, centellea
   * y cae despacio, con vaho frío y algún copo. Para cuando el frío le hace daño.
   */
  function iceDust(p,{start=performance.now(),n=26,size=1,y=.75}={}){
    for(let i=0;i<(reduced?Math.ceil(n/3):n);i++){
      const a=Math.random()*Math.PI*2,v=(.25+Math.random()*.55)*size,up=.15+Math.random()*.45,s0=.045+Math.random()*.05,tw=6+Math.random()*10;
      puff(p.x,y+(Math.random()-.5)*.4,p.z,i%4===0?'#ffffff':i%2?'#bfeaff':'#8fd8ff',s0,{start:start+Math.random()*90,dur:900+Math.random()*500,update:(u,now,s,m)=>{
        const o=1-Math.pow(1-Math.min(1,u*1.6),3);
        s.position.set(p.x+Math.cos(a)*v*o,y+up*o-u*u*.55,p.z+Math.sin(a)*v*o);
        m.opacity=(1-u)*(.55+.45*Math.sin(now*.02*tw/10+i));}});
    }
    puff(p.x,y,p.z,'#cfeeff',.7*size,{start,dur:700,smoke:true,opacity:0,update:(u,_n,s,m)=>{s.scale.setScalar(.7*size*(1+u*.8));s.position.y=y+u*.2;m.opacity=.35*Math.sin(u*Math.PI);}});
    snowfall(p,{start,radius:.45*size,n:6,dur:700,wind:.05,size:.08});
  }
  /**
   * Carga en la punta del báculo (`p`): partículas que llegan en espiral desde fuera y se juntan en un núcleo que crece
   * y late hasta `start+dur` (cuando sale el hechizo). Sirve para cualquier elemento cambiando los colores.
   */
  function gatherAt(p,{start=performance.now(),dur=260,colors=['#ff7a2e','#ffd36b'],core='#ffe2b0',radius=.7,n=14,size=.32}={}){
    for(let i=0;i<(reduced?Math.ceil(n/3):n);i++){const a0=i/n*Math.PI*2,h0=(Math.random()-.5)*.6,s0=.08+Math.random()*.06,t0=Math.random()*dur*.45;
      puff(p.x,p.y,p.z,colors[i%colors.length],s0,{start:start+t0,dur:dur-t0,update:(u,_n,sp,m)=>{const e=u*u,a=a0+u*4,r=radius*(1-e);
        sp.position.set(p.x+Math.cos(a)*r,p.y+h0*(1-e),p.z+Math.sin(a)*r);m.opacity=.4+.6*u;}});}
    puff(p.x,p.y,p.z,core,size,{start,dur,update:(u,now,sp,m)=>{sp.scale.setScalar(size*(.2+.8*u)*(1+.12*Math.sin(now*.06)));m.opacity=.5+.5*u;}});
    puff(p.x,p.y,p.z,colors[0],size*2.2,{start,dur,update:(u,_n,sp,m)=>{sp.scale.setScalar(size*2.2*(.3+.7*u));m.opacity=.35*u;}});
  }
  /** Quemadura temporal en el suelo: mancha carbonizada con grietas incandescentes que se apagan poco a poco. */
  function scorchMark(p,{start=performance.now(),dur=2200,size=1.6}={}){
    const charred=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:softTex,color:'#140a06',transparent:true,opacity:0,depthWrite:false}));
    const cracks=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:emberCrackTex(),color:'#ff6a1a',transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
    for(const [m,y] of [[charred,.05],[cracks,.058]]){m.rotation.set(-Math.PI/2,0,Math.random()*6.3);m.position.set(p.x,y,p.z);m.scale.setScalar(size);m.visible=false;transient.add(m);}
    add(charred,start,dur,t=>{charred.material.opacity=.7*(t<.05?t/.05:1-Math.max(0,(t-.6)/.4));});
    effects.push({mesh:cracks,start,duration:dur*.85,update:(t,now)=>{cracks.material.opacity=(1-t)*(.75+.25*Math.sin(now*.02));},end:()=>{charred.geometry.dispose();cracks.geometry.dispose();}});
  }
  /** Trozos grandes de hielo (el carámbano roto) que saltan girando, rebotan en el suelo y se deshacen. */
  function iceBreak(p,{start=performance.now(),n=7,spread=1.1,y=.6}={}){
    for(let i=0;i<(reduced?3:n);i++){const a=Math.random()*Math.PI*2,v=spread*(.4+Math.random()*.6),up=.5+Math.random()*.6,s=.08+Math.random()*.08;
      const m=new T.Mesh(shardGeo,iceMaterial(.9));m.scale.set(s,s*2.2,s);m.visible=false;transient.add(m);const sx=Math.random()*12,sz=Math.random()*12;
      add(m,start+Math.random()*30,900+Math.random()*300,u=>{const t=u*1.35,h=y+up*t*2-3*t*t;
        m.position.set(p.x+Math.cos(a)*v*Math.min(1,u*1.4),Math.max(.05,h>0?h:.05+Math.abs(Math.sin(u*14))*.04*(1-u)),p.z+Math.sin(a)*v*Math.min(1,u*1.4));
        m.rotation.set(u*sx,0,u*sz);m.scale.setScalar(1);m.scale.set(s*(1-Math.max(0,u-.7)/.3),s*2.2*(1-Math.max(0,u-.7)/.3),s);});}
  }
  /** Copos de nieve que caen sobre `c` en un radio, girando y a la deriva (ventisca). */
  function snowfall(c,{start=performance.now(),radius=4,n=60,dur=1600,wind=.6,size=.14}={}){
    for(let i=0;i<(reduced?Math.ceil(n/4):n);i++){
      const x0=c.x+(Math.random()-.5)*radius*2,z0=c.z+(Math.random()-.5)*radius*2,h=2.4+Math.random()*1.4,t0=Math.random()*dur*.55,s0=size*(.6+Math.random()*.8),sp=(Math.random()-.5)*6;
      const mat=new T.SpriteMaterial({map:snowTex(),color:'#e8f7ff',transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
      const s=new T.Sprite(mat);s.scale.setScalar(s0);s.visible=false;transient.add(s);
      effects.push({mesh:s,start:start+t0,duration:dur*.6,update:t=>{s.position.set(x0+wind*t*1.6+Math.sin(t*6+i)*.15,h*(1-t)+.05,z0+wind*t*.6);mat.rotation=sp*t;mat.opacity=.9*Math.sin(Math.min(1,t*1.1)*Math.PI);},end:()=>mat.dispose()});
    }
  }
  /** Carámbano: estalactita que vuela girando sobre su eje, soltando copos y niebla fría; devuelve cuándo llega. */
  function icicleShot(a,b,{start=performance.now(),speed=.012,size=1}={}){
    const A=a.clone(),B=b.clone();A.y=.75;B.y=.6;const dur=Math.max(160,A.distanceTo(B)/speed);
    const g=new T.Group();g.visible=false;transient.add(g);
    const shard=new T.Mesh(crystalGeo,iceMaterial(.92));shard.scale.set(.13*size,.55*size,.13*size);shard.rotation.x=Math.PI/2;g.add(shard);
    let last=0;
    effects.push({mesh:g,start,duration:dur,update:(t,now)=>{g.position.lerpVectors(A,B,t);g.lookAt(B);shard.rotation.y=t*14;
      if(reduced||now-last<35)return;last=now;const p=g.position.clone();
      puff(p.x,p.y,p.z,'#bfeaff',.26,{start:now,dur:420,smoke:true,opacity:0,update:(u,_n,s,m)=>{s.scale.setScalar(.26*(1+u));m.opacity=.35*(1-u);}});
      const mat=new T.SpriteMaterial({map:snowTex(),color:'#ffffff',transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending});
      const f=new T.Sprite(mat);f.scale.setScalar(.09);f.position.copy(p);transient.add(f);
      effects.push({mesh:f,start:now,duration:500,update:u=>{f.position.y=p.y-u*.5;mat.opacity=.9*(1-u);mat.rotation=u*4;},end:()=>mat.dispose()});
    }});
    return start+dur;
  }
  /** Nube de tormenta que se forma sobre `p`: bocanadas oscuras que se juntan, con fogonazos dentro. */
  function stormCloud(p,{start=performance.now(),dur=900,size=1,h=3.4,flashes=true}={}){
    for(let i=0;i<(reduced?3:9);i++){const a=i/9*Math.PI*2,r=(.3+Math.random()*.5)*size,s0=(.9+Math.random()*.6)*size;
      puff(p.x+Math.cos(a)*r*1.8,h,p.z+Math.sin(a)*r*1.8,i%3===0?'#7d84a0':i%2?'#4e546c':'#636a86',s0,{start:start+i*20,dur,smoke:true,opacity:0,update:(u,_n,s,m)=>{
        const k=Math.min(1,u*2.5);s.position.set(p.x+Math.cos(a)*r*(1.8-.8*k),h+Math.sin(u*9+i)*.05,p.z+Math.sin(a)*r*(1.8-.8*k));s.scale.setScalar(s0*(.6+.4*k));
        m.opacity=.85*(u<.3?u/.3:1-Math.pow((u-.3)/.7,3));}});}
    if(flashes&&!reduced)for(let k=0;k<4;k++)puff(p.x+(Math.random()-.5)*.6*size,h,p.z+(Math.random()-.5)*.6*size,'#bcd8ff',1.1*size,{start:start+dur*(.25+k*.18),dur:120,update:(u,_n,s,m)=>{m.opacity=.7*(1-u);}});
  }
  /** Meteorito: roca en llamas que baja en diagonal desde el cielo con estela de fuego y humo; devuelve cuándo cae. */
  function meteor(p,{start=performance.now(),dur=520,size=1}={}){
    const A=new T.Vector3(p.x+2.6,6,p.z-1.8),B=new T.Vector3(p.x,.4,p.z);
    const g=new T.Group();g.visible=false;transient.add(g);
    const rock=piece(g,'gem','#3a2a22',0,0,0,.42*size,.42*size,.42*size);
    const fire=new T.Mesh(fireBallGeo,fireMaterial());fire.scale.setScalar(.55*size);g.add(fire);
    const light=takeFxLight('#ff7a2e',7);let last=0;
    effects.push({mesh:g,start,duration:dur,update:(t,now)=>{const e=t*t;g.position.lerpVectors(A,B,e);rock.rotation.set(now*.01,now*.013,0);
      fire.material.uniforms.uTime&&(fire.material.uniforms.uTime.value=now/1000);
      if(light){light.position.copy(g.position);light.intensity=8+t*10;}
      if(reduced||now-last<20)return;last=now;const q=g.position.clone();
      puff(q.x,q.y,q.z,'#ff8a3a',.55*size,{start:now,dur:300,update:(u,_n,s,m)=>{s.scale.setScalar(.55*size*(1-u*.5));m.opacity=.9*(1-u);}});
      puff(q.x,q.y,q.z,'#3a3434',.7*size,{start:now,dur:900,smoke:true,opacity:0,update:(u,_n,s,m)=>{s.scale.setScalar(.7*size*(1+u*1.4));s.position.y=q.y+u*.3;m.opacity=.5*Math.sin(u*Math.PI);}});
    },end:()=>{if(light)light.intensity=0;}});
    return {land:start+dur,light};
  }
  /** Rocas incandescentes que saltan desde `p` y caen. */
  function rockDebris(p,{start=performance.now(),n=10,spread=1.4,high=1.2}={}){
    for(let i=0;i<(reduced?3:n);i++){const a=Math.random()*Math.PI*2,v=spread*(.4+Math.random()*.6),up=high*(.5+Math.random()*.7),s=.07+Math.random()*.07;
      const m=piece(transient,'gem',i%3?'#4a3226':'#ff7a2e',p.x,.3,p.z,s,s,s,i%3===0);m.visible=false;const sx=Math.random()*10,sz=Math.random()*10;
      add(m,start+Math.random()*40,700+Math.random()*250,u=>{const t=u*1.3;m.position.set(p.x+Math.cos(a)*v*u,Math.max(.04,.3+up*t*2-2.6*t*t),p.z+Math.sin(a)*v*u);m.rotation.set(u*sx,0,u*sz);});}
  }
  // ── Cortes del Ninja: tajos en media luna, humo que se queda flotando. ──
  /**
   * Tajo en media luna alrededor de `c`: una cinta curva, afilada por los extremos, que barre el arco en `dur` ms
   * (la cola persigue a la punta) y se apaga. `dir` es hacia dónde va el golpe; `tilt` inclina el plano del corte
   * (0 = horizontal, ±0,8 = diagonal) y `flip` invierte el sentido. Material de destello normal (sin tirón).
   */
  function slashArc(c,dir,{start=performance.now(),dur=200,color='#ffffff',core='#ffffff',radius=.6,width=.2,span=2.4,tilt=0,y=.6,flip=false,glow=.75}={}){
    const fwd=dir.clone().setY(0);if(fwd.lengthSq()<1e-6)fwd.set(0,0,1);fwd.normalize();
    const side=new T.Vector3(fwd.z,0,-fwd.x);
    const v=side.clone().multiplyScalar(Math.cos(tilt)).add(new T.Vector3(0,Math.sin(tilt),0)).normalize();
    const C=c.clone();C.y=y;
    const seg=14,n=seg+1,a0=(flip?1:-1)*span/2,a1=-a0;
    const P=a=>C.clone().addScaledVector(fwd,Math.cos(a)*radius-radius*.55).addScaledVector(v,Math.sin(a)*radius);
    const mk=(w,col,op)=>{
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*6),3));
      g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*6).map((_,k)=>k%3===1?1:0),3));
      const idx=[];for(let i=0;i<seg;i++){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}g.setIndex(idx);
      const m=new T.Mesh(g,new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending}));
      m.frustumCulled=false;m.visible=false;transient.add(m);return {m,w,op};};
    const layers=[mk(width,color,glow),mk(width*.3,core,.8)];
    const p=new T.Vector3(),rad=new T.Vector3();
    // La cinta es plana y de una cara: según el sentido del corte quedaría de espaldas a la cámara (y no se vería).
    // Si su normal no mira a la cámara, se intercambian los bordes exterior e interior para darle la vuelta.
    // Se comprueba con el primer triángulo dibujado y, si mira hacia atrás, se rehace con los bordes cambiados.
    let swap=1,checked=false;const e1=new T.Vector3(),e2=new T.Vector3(),q0=new T.Vector3();
    const write=t=>{
      const head=Math.min(1,t/.45),back=Math.max(0,head-.7*(1-Math.max(0,t-.45)/.55)),fade=t<.45?1:1-(t-.45)/.55;
      for(const L of layers){const arr=L.m.geometry.attributes.position.array;
        for(let i=0;i<n;i++){const u=i/seg,k=back+(head-back)*u,a=a0+(a1-a0)*k;
          p.copy(P(a));rad.copy(p).sub(C).normalize();
          const h=swap*L.w*fade*Math.pow(u,.7)*Math.pow(1-u,.3)*1.6/2;
          arr[i*6]=p.x+rad.x*h;arr[i*6+1]=p.y+rad.y*h;arr[i*6+2]=p.z+rad.z*h;
          arr[i*6+3]=p.x-rad.x*h;arr[i*6+4]=p.y-rad.y*h;arr[i*6+5]=p.z-rad.z*h;}
        L.m.geometry.attributes.position.needsUpdate=true;L.m.visible=true;L.m.material.opacity=L.op*fade;}
    };
    effects.push({mesh:layers[0].m,start,duration:dur,update:t=>{
      write(t);
      if(!checked){const a=layers[0].m.geometry.attributes.position.array,k=Math.floor(seg/2)*6;
        q0.fromArray(a,k);e1.fromArray(a,k+3).sub(q0);e2.fromArray(a,k+6).sub(q0);e1.cross(e2);
        if(e1.lengthSq()>1e-12){checked=true;camera.getWorldDirection(_view);if(e1.dot(_view)>0){swap=-1;write(t);}}}
    },end:()=>{for(const L of layers){transient.remove(L.m);L.m.geometry.dispose();}}});
  }
  /** Sangre: salpicadura roja oscura que salta y cae (la de veneno con otros colores). */
  const blood=(p,{start=performance.now(),n=10,spread=.6,high=.5,y=.6}={})=>splash(p,{start,n,spread,high,y,color:'#9a1020',tint:'#e8354a'});
  /** Humo de verdad en `p`: bocanadas grises oscuras que se hinchan, suben un poco y se quedan flotando. */
  function smokeBurst(p,{start=performance.now(),n=8,size=1,dur=1200,spread=.55,rise=.45,colors=['#6e6c7a','#8e8c9a','#55535f'],opacity=.85}={}){
    for(let i=0;i<(reduced?Math.ceil(n/3):n);i++){
      const a=Math.random()*Math.PI*2,r=Math.random()*spread*size,v=(.15+Math.random()*.35)*size,s0=(.45+Math.random()*.3)*size,spin=(Math.random()-.5)*1.5;
      puff(p.x+Math.cos(a)*r,.2,p.z+Math.sin(a)*r,colors[i%colors.length],s0,{start:start+i*20,dur:dur*(.75+Math.random()*.4),smoke:true,opacity:0,update:(u,_n,s,m)=>{
        const o=1-Math.pow(1-u,3);
        s.position.set(p.x+Math.cos(a)*(r+v*o),.2+rise*o+Math.random()*.002,p.z+Math.sin(a)*(r+v*o));s.scale.setScalar(s0*(1+o*1.2));
        m.rotation=spin*u*2;m.opacity=opacity*(u<.12?u/.12:1-Math.pow((u-.12)/.88,2));}});
    }
  }
  // ── Rayo de verdad (Valkyria): cintas eléctricas quebradas que parpadean, chispazos y luz blanca azulada. ──
  const _view=new T.Vector3();
  /**
   * Arco eléctrico de `a` a `b`: una cinta quebrada con halo de color y núcleo blanco que se vuelve a quebrar cada
   * ~45 ms y parpadea. La geometría se reescribe en el sitio (sin crear objetos por fotograma) y se libera al acabar;
   * el material no se libera, para no tirar su shader. La cinta se arma siempre de cara a la cámara, así que basta un
   * material de una sola cara (el mismo shader que los demás destellos, ya compilado: sin tirón la primera vez).
   */
  function arc(a,b,{start=performance.now(),dur=300,color='#8fd0ff',width=.16,seg=10,jitter=.25,rate=45}={}){
    const n=seg+1,pts=Array.from({length:n},()=>new T.Vector3());
    const dir=b.clone().sub(a);camera.getWorldDirection(_view);
    const side=new T.Vector3().crossVectors(dir,_view);if(side.lengthSq()<1e-6)side.set(1,0,0);side.normalize();
    const perp=new T.Vector3().crossVectors(dir,side).normalize();
    const mk=(w,col,op)=>{
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*6),3));
      // Normales aunque el material básico no las use: three.js las cuenta en la clave del shader, y sin ellas el rayo
      // pedía un shader propio (tirón la primera vez). Con ellas comparte el de los demás destellos.
      g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*6).fill(0).map((_,k)=>k%3===1?1:0),3));
      const idx=[];for(let i=0;i<seg;i++){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}g.setIndex(idx);
      const m=new T.Mesh(g,new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending}));
      m.frustumCulled=false;m.visible=false;transient.add(m);return {m,w,op};};
    const layers=[mk(width,color,.6),mk(width*.32,'#ffffff',1)];
    const write=()=>{
      for(let i=0;i<n;i++){const t=i/seg,env=Math.sin(t*Math.PI);
        pts[i].copy(a).lerp(b,t);
        if(i>0&&i<seg)pts[i].addScaledVector(side,(Math.random()-.5)*2*jitter*env).addScaledVector(perp,(Math.random()-.5)*jitter*env);}
      for(const L of layers){const arr=L.m.geometry.attributes.position.array;
        for(let i=0;i<n;i++){const p=pts[i],h=L.w*(.55+.45*Math.sin(i/seg*Math.PI))/2;
          arr[i*6]=p.x+side.x*h;arr[i*6+1]=p.y+side.y*h;arr[i*6+2]=p.z+side.z*h;
          arr[i*6+3]=p.x-side.x*h;arr[i*6+4]=p.y-side.y*h;arr[i*6+5]=p.z-side.z*h;}
        L.m.geometry.attributes.position.needsUpdate=true;}
    };
    let last=-1e9;
    effects.push({mesh:layers[0].m,start,duration:dur,update:(t,now)=>{
      if(now-last>rate){last=now;write();}
      const on=reduced||Math.random()>.12;
      for(const L of layers){L.m.visible=on;L.m.material.opacity=L.op*(1-t*t);}
    },end:()=>{for(const L of layers){transient.remove(L.m);L.m.geometry.dispose();}}});
  }
  /** Chispazo eléctrico en `p`: chispas, arcos cortos que saltan hacia fuera y una mancha de humo oscuro. */
  function voltImpact(p,{start=performance.now(),size=1,arcs=4}={}){
    sparks(p,volt,{start,n:Math.round(14*size),spread:.8*size,high:.9,size:.08});
    const c=p.clone();c.y=.45;
    for(let i=0;i<(reduced?2:arcs);i++){const a=Math.random()*Math.PI*2,r=(.5+Math.random()*.4)*size;
      arc(c,new T.Vector3(p.x+Math.cos(a)*r,.05,p.z+Math.sin(a)*r),{start:start+i*25,dur:170,width:.09,seg:5,jitter:.14});}
    puff(p.x,.12,p.z,'#2a2a34',.5*size,{start:start+40,dur:900,smoke:true,opacity:0,update:(u,_n,s,m)=>{s.scale.setScalar(.5*size*(1+u*1.4));s.position.y=.12+u*.4;m.opacity=.45*Math.sin(u*Math.PI);}});
  }
  /** Rayo que cae del cielo sobre `p` con dos ramas, fogonazo blanco azulado (con `light`) y chispazo en el suelo. */
  function lightningStrike(p,{start=performance.now(),light=null,power=60,size=1}={}){
    const top=new T.Vector3(p.x+.35,4.4,p.z-.25),ground=new T.Vector3(p.x,.04,p.z);
    arc(top,ground,{start,dur:300,width:.3*size,seg:12,jitter:.4,color:'#9fd8ff'});
    if(!reduced)for(const k of [.38,.62]){const q=top.clone().lerp(ground,k);const a=Math.random()*Math.PI*2;
      arc(q,new T.Vector3(p.x+Math.cos(a)*.9,q.y*.35,p.z+Math.sin(a)*.9),{start:start+30,dur:200,width:.12*size,seg:6,jitter:.25});}
    flash(light,p,{start,power,dur:420,y:1.2});
    voltImpact(p,{start:start+20,size});
  }
  /** Electricidad estática alrededor de `c` durante `dur` ms: arcos pequeños que saltan entre puntos al azar. */
  function staticCrawl(c,{start=performance.now(),dur=600,radius=.45,y=.7,every=70}={}){
    if(reduced)return;
    let last=-1e9;
    effects.push({mesh:new T.Object3D(),start,duration:dur,update:(t,now)=>{
      if(now-last<every)return;last=now;
      const p=()=>{const a=Math.random()*Math.PI*2,h=y+(Math.random()-.5)*.8;return new T.Vector3(c.x+Math.cos(a)*radius,h,c.z+Math.sin(a)*radius);};
      arc(p(),p(),{start:now,dur:110,width:.06,seg:4,jitter:.12});}});
  }
  // ── Veneno de verdad (Arquero): gas tóxico con volumen, burbujas, salpicaduras ácidas y luz verde enfermiza. ──
  /** Nube de gas tóxico en `p`: capas que giran despacio, se ensanchan y se arrastran; con un brillo verde dentro. */
  function toxicGas(p,{start=performance.now(),n=8,size=1,dur=1300,rise=.35,colors=['#6fae2a','#9acb4a','#4f7f1e']}={}){
    for(let i=0;i<(reduced?Math.ceil(n/3):n);i++){
      const a=Math.random()*Math.PI*2,r=Math.random()*.35*size,v=size*(.25+Math.random()*.45),s0=(.5+Math.random()*.35)*size,spin=(Math.random()-.5)*2;
      const sp=puff(p.x+Math.cos(a)*r,.2,p.z+Math.sin(a)*r,colors[i%colors.length],s0,{start:start+i*25,dur:dur*(.8+Math.random()*.4),smoke:true,opacity:0,update:(u,_n,s,m)=>{
        s.position.set(p.x+Math.cos(a)*(r+v*u),.2+u*rise,p.z+Math.sin(a)*(r+v*u));s.scale.setScalar(s0*(1+u*1.1));
        m.rotation=spin*u*3;m.opacity=.42*Math.sin(Math.min(1,u*1.2)*Math.PI);}});
      if(i%2===0)puff(p.x+Math.cos(a)*r,.25,p.z+Math.sin(a)*r,'#b8ff6a',s0*.7,{start:start+i*25,dur:dur*.6,update:(u,_n,s,m)=>{
        s.position.set(p.x+Math.cos(a)*(r+v*u*.8),.25+u*rise*.8,p.z+Math.sin(a)*(r+v*u*.8));s.scale.setScalar(s0*.7*(1+u));m.opacity=.22*Math.sin(u*Math.PI);}});
    }
  }
  /** Burbujas de veneno que suben despacio desde `p` y revientan (se hinchan y desaparecen). */
  function bubbles(p,{start=performance.now(),n=7,spread=.35,dur=700,color='#c8ff7a'}={}){
    if(reduced)return;
    for(let i=0;i<n;i++){
      const x=p.x+(Math.random()-.5)*spread*2,z=p.z+(Math.random()-.5)*spread*2,h=.25+Math.random()*.45,s0=.07+Math.random()*.06;
      puff(x,.08,z,color,s0,{start:start+Math.random()*300,dur:dur*(.7+Math.random()*.5),update:(u,_n,s,m)=>{
        s.position.y=.08+u*h;const pop=u>.85?1+(u-.85)/.15*1.4:1;s.scale.setScalar(s0*pop);m.opacity=u>.85?1-(u-.85)/.15:.9;}});
    }
  }
  /** Salpicadura ácida: gotas verdes que saltan desde `p` y caen con gravedad. */
  function splash(p,{start=performance.now(),n=12,spread=.9,high=.7,y=.4,color='#9eff4a',tint='#e4ffb0'}={}){
    for(let i=0;i<(reduced?Math.ceil(n/3):n);i++){
      const a=Math.random()*Math.PI*2,v=spread*(.3+Math.random()*.7),up=high*(.4+Math.random()*.8),s0=.06+Math.random()*.05;
      puff(p.x,y,p.z,i%3?color:tint,s0,{start:start+Math.random()*40,dur:520+Math.random()*200,update:(u,_n,s,m)=>{
        const t=u*1.3;s.position.set(p.x+Math.cos(a)*v*u,Math.max(.03,y+up*t*2-2.8*t*t),p.z+Math.sin(a)*v*u);m.opacity=1-u*u;}});
    }
  }
  /** Golpe de veneno en `p`: salpicadura, gas, burbujas y un destello verde (con `light`). */
  function poisonImpact(p,{start=performance.now(),size=1,light=null,power=25,colors}={}){
    splash(p,{start,n:Math.round(12*size),spread:.9*size});
    toxicGas(p,{start:start+40,n:Math.round(7*size),size,colors});
    bubbles(p,{start:start+150,n:Math.round(6*size),spread:.35*size});
    flash(light,p,{start,power,dur:600,y:.5});
  }
  /**
   * Flecha venenosa: punta verde que gotea, estela de gas y gotas que caen, y luz verde enfermiza que la sigue.
   * Devuelve cuándo llega y su luz.
   */
  function poisonArrow(a,b,{start=performance.now(),speed=.045,arc=0,curve=0,y=.75,size=1,tip='#9eff4a'}={}){
    const A=a.clone(),B=b.clone();A.y=y;B.y=.55;
    const dist=A.distanceTo(B),dur=Math.max(120,dist/speed*(arc?1.5:1));
    const g=new T.Group();g.visible=false;transient.add(g);
    piece(g,'cube','#4a3a2a',0,0,-.18*size,.035*size,.035*size,.62*size);
    piece(g,'cone',tip,0,0,.17*size,.07*size,.16*size,.07*size).rotation.x=Math.PI/2;
    for(const k of [-1,1])piece(g,'cube','#5a7a2a',.03*k*size,0,-.45*size,.012,.07*size,.12*size);
    const glow=new T.Sprite(new T.SpriteMaterial({map:softTex,color:'#7fd63a',transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending}));
    glow.position.z=.17*size;glow.scale.setScalar(.45*size);g.add(glow);
    const side=new T.Vector3(B.z-A.z,0,A.x-B.x).normalize();
    const at=t=>{const p=A.clone().lerp(B,t);p.y+=Math.sin(t*Math.PI)*arc;p.addScaledVector(side,Math.sin(t*Math.PI)*curve);return p;};
    const light=takeFxLight('#8cff5a',3.5);let last=0,lastDrip=0;const w=new T.Vector3();
    effects.push({mesh:g,start,duration:dur,update:(t,now)=>{
      const p=at(t),q=at(Math.min(1,t+.02));g.position.copy(p);if(q.distanceToSquared(p)>1e-6)g.lookAt(q);
      glow.getWorldPosition(w);
      if(light){light.position.copy(w);light.intensity=reduced?5:7+Math.sin(now*.03)*1.5;}
      if(reduced)return;
      if(now-last>30){last=now;const x=w.x,yy=w.y,z=w.z,s0=.22;
        puff(x,yy,z,'#7fae3a',s0,{start:now,dur:520,smoke:true,opacity:0,update:(u,_n,s,m)=>{s.scale.setScalar(s0*(1+u*1.6));s.position.y=yy+u*.12;m.opacity=.3*Math.sin(u*Math.PI);}});}
      if(now-lastDrip>55){lastDrip=now;const x=w.x,yy=w.y,z=w.z;
        puff(x,yy,z,'#b8ff6a',.06,{start:now,dur:380,update:(u,_n,s,m)=>{s.position.y=Math.max(.03,yy-u*u*.9);m.opacity=1-u*.6;}});}
    },end:()=>glow.material.dispose()});
    return {land:start+dur,light};
  }
  // ── Físico: polvo, astillas y ráfagas de viento; buffs con destellos de luz. ──
  /** Polvo que se levanta en `p` y se aplana hacia fuera. */
  function dustCloud(p,{start=performance.now(),n=7,size=1,dur=800,color='#8a7d6a'}={}){
    if(reduced)return;
    for(let i=0;i<n;i++){
      const a=Math.random()*Math.PI*2,v=(.4+Math.random()*.6)*size,s0=(.35+Math.random()*.25)*size;
      puff(p.x,.12,p.z,color,s0,{start:start+i*15,dur:dur*(.8+Math.random()*.4),smoke:true,opacity:0,update:(u,_n,s,m)=>{
        s.position.set(p.x+Math.cos(a)*v*u,.12+u*.25,p.z+Math.sin(a)*v*u);s.scale.setScalar(s0*(1+u));m.opacity=.38*Math.sin(u*Math.PI);}});
    }
  }
  /** Astillas que saltan girando desde `p` (madera o piedra) y caen. */
  function splinters(p,{start=performance.now(),n=10,spread=1,high=.8,y=.4,colors=['#8a6a4a','#c8b090','#5a4a3a']}={}){
    for(let i=0;i<(reduced?Math.ceil(n/3):n);i++){
      const a=Math.random()*Math.PI*2,v=spread*(.4+Math.random()*.6),up=high*(.5+Math.random()*.7);
      const m=piece(transient,'cube',colors[i%colors.length],p.x,y,p.z,.03,.03,.1);m.visible=false;
      const sx=Math.random()*14,sz=Math.random()*14;
      add(m,start+Math.random()*30,600+Math.random()*250,u=>{const t=u*1.3;
        m.position.set(p.x+Math.cos(a)*v*u,Math.max(.02,y+up*t*2-2.6*t*t),p.z+Math.sin(a)*v*u);m.rotation.set(u*sx,0,u*sz);});
    }
  }
  /** Ráfaga de viento desde `p` hacia `dir` (vector unitario): jirones blancos alargados que se adelantan y se deshacen. */
  function gust(p,dir,{start=performance.now(),n=8,len=1.6,dur=420,y=.5}={}){
    if(reduced)return;
    for(let i=0;i<n;i++){
      const off=(Math.random()-.5)*.6,h=y+(Math.random()-.5)*.4,side=new T.Vector3(dir.z,0,-dir.x);
      const base=p.clone().addScaledVector(side,off);base.y=h;
      const s0=.18+Math.random()*.1;
      puff(base.x,h,base.z,'#f4efe2',s0,{start:start+i*20,dur,update:(u,_n,s,m)=>{
        const q=base.clone().addScaledVector(dir,len*u);s.position.copy(q);s.scale.set(s0*(1+u*2.5),s0*.5,1);m.opacity=.55*(1-u);}});
    }
  }
  /** Destellos que suben en espiral alrededor de `p` (buffs): motas de luz de los colores dados. */
  function motes(p,{start=performance.now(),n=14,colors=['#ffd56a','#fff1cf'],radius=.5,high=1.4,dur=900,y=.1}={}){
    for(let i=0;i<(reduced?Math.ceil(n/3):n);i++){
      const a0=i/n*Math.PI*2,s0=.1+Math.random()*.06,r0=radius*(.6+Math.random()*.5);
      puff(p.x,y,p.z,colors[i%colors.length],s0,{start:start+i*18,dur:dur*(.8+Math.random()*.3),update:(u,_n,s,m)=>{
        const a=a0+u*4;s.position.set(p.x+Math.cos(a)*r0*(1-u*.4),y+u*high,p.z+Math.sin(a)*r0*(1-u*.4));s.scale.setScalar(s0*(1-u*.5));m.opacity=Math.sin(u*Math.PI);}});
    }
  }
  /**
   * Grieta de escarcha por el suelo de `a` a `b` en media elipse (se abre a un lado y vuelve): deja un trazo helado
   * que se desvanece, púas pequeñas por el camino y una luz fría que la acompaña. Devuelve cuándo llega.
   */
  function frostCrack(a,b,{start=performance.now(),speed=.022,bulge=.45}={}){
    const A=a.clone(),B=b.clone();A.y=B.y=.05;
    const len=A.distanceTo(B),n=Math.max(8,Math.round(len*4));
    const side=new T.Vector3(B.z-A.z,0,A.x-B.x).normalize(),w=bulge*Math.max(1,len/3);
    const pts=[];for(let i=0;i<=n;i++){const t=i/n;pts.push(A.clone().lerp(B,t).addScaledVector(side,Math.sin(t*Math.PI)*w));}
    const seg=pts.slice(1).map((p,i)=>p.distanceTo(pts[i])),total=seg.reduce((x,y)=>x+y,0),dur=Math.max(220,total/speed);
    const light=takeFxLight('#8fd8ff',3.5);
    let walked=0;
    pts.slice(1).forEach((p,i)=>{
      const q=pts[i],t0=start+dur*walked/total,span=Math.max(1,dur*seg[i]/total),life=span+650;walked+=seg[i];
      // Trazo helado del tramo: crece mientras la grieta avanza y luego se apaga despacio.
      for(const [wd,col,o] of [[.16,'#7fd6ff',.5],[.05,'#f2fdff',.95]]){
        const m=glowPiece('cube',col,q.x,.03,q.z,wd,.02,.01,o);m.lookAt(p.x,.03,p.z);
        add(m,t0,life,t=>{const el=t*life,k=Math.min(1,el/span);m.scale.z=seg[i]*k+.02;m.position.lerpVectors(q,p,k/2);m.position.y=.03;
          m.material.opacity=o*(k<1?1:Math.max(0,1-(el-span)/650));});
      }
      if(i%3===2&&i<pts.length-2){spike(p,'#cfefff',{start:t0+span,h:.22,w:.08,dur:380});
        if(!reduced)puff(p.x,.1,p.z,'#9fe2ff',.35,{start:t0+span,dur:380,update:(u,_n,s,m)=>{s.scale.setScalar(.35*(1+u));m.opacity=.6*(1-u);}});}
    });
    if(light)effects.push({mesh:new T.Object3D(),start,duration:dur+300,update:t=>{
      const el=t*(dur+300),k=Math.min(1,el/dur);let d=k*total,j=0;while(j<seg.length-1&&d>seg[j]){d-=seg[j];j++;}
      const p=pts[j].clone().lerp(pts[j+1],Math.min(1,d/seg[j]));light.position.set(p.x,.4,p.z);
      light.intensity=(reduced?6:9)*(el<dur?1:1-(el-dur)/300);},
      end:()=>{light.intensity=0;light.position.set(0,-6,0);light.userData.busy=false;}});
    return start+dur;
  }
  /** Coreografías de cada habilidad: ctx = {from, target, area (vectores), time, travel}. */
  // Momento (ms) en que la lanza golpea en cada pose de la Valkyria (ver spearPose y poseLength).
  const THRUST=200,SLAM=320,SWEEP=260,THROW=250,RAISE=290;
  // Ninja: golpe de la animación genérica 'melee' (giro del torso, ~35 % de 460 ms).
  const N_HIT=170;
  // Mago: momento en que el báculo descarga el hechizo (pose 'cast', 620 ms). Las animaciones nuevas deben soltar aquí.
  const M_CAST=260;
  // Salto valiente: se agacha (LEAP_TAKEOFF), vuela en parábola (LEAP_AIR, el mismo tiempo que su `move` con style
  // 'leap') y clava la lanza al aterrizar (LEAP). El efecto solo hace esperar hasta el despegue, para que la cola mueva
  // a la Valkyria mientras dura el salto; el daño (que va detrás del movimiento) aparece al caer.
  const LEAP_TAKEOFF=160,LEAP_AIR=460,LEAP=LEAP_TAKEOFF+LEAP_AIR;
  const skillFx={
    // ── Ninja ── (sangre carmesí, hojas verdes, humo gris y rayo amarillo; nada reutilizado del Mago)
    'Viscerar':({from,target,time})=>{
      // Dos tajos en aspa con las dagas y la sangre salta.
      const dir=target.clone().sub(from);const hit=time+N_HIT;
      slashArc(target,dir,{start:hit-60,dur:190,color:'#ffd9d9',tilt:.7,radius:.5});
      slashArc(target,dir,{start:hit+10,dur:190,color:'#ff3b4e',core:'#ffd0d6',tilt:-.7,radius:.5,flip:true});
      blood(target,{start:hit,n:12});sparks(target,['#ffffff','#ff6b7f'],{start:hit,n:6,size:.07,y:.6,spread:.4});
      later(hit,()=>quake(.05,200));
      return hold(time,hit);
    },
    'Capa de invisibilidad':({from,time})=>{
      // Se envuelve en humo violeta oscuro que la tapa y se disipa; motas violetas que se apagan.
      smokeBurst(from,{start:time+60,n:12,size:1.05,dur:1300,colors:['#5e4e86','#7d6cae','#463a66'],rise:.6});
      motes(from,{start:time+200,n:12,colors:['#c9bdf2','#7b6cb0'],radius:.45,high:1.2,dur:800});
      const light=takeFxLight('#7b6cb0',4);flash(light,from,{start:time+60,power:20,dur:700,y:.8});
      return 0;
    },
    'Paso Kinkou':({from,target,time})=>{
      // Se esfuma en humo (el salto lo dibuja el movimiento) dejando una estela violeta tenue.
      thrustTrail(from,target,{start:time+40,dur:220,color:'#7b6cb0',core:'#d8ccff',width:.12,y:.55,air:false});
      return 60;
    },
    'Concentración':({from,time})=>{
      // Respira hondo: motas doradas que suben en espiral y un pulso cálido de luz (sin anillos).
      motes(from,{start:time+60,n:16,colors:['#ffd76a','#fff1cf','#ffb347'],radius:.5,high:1.3,dur:800});
      const light=takeFxLight('#ffd76a',3.5);flash(light,from,{start:time+80,power:18,dur:700,y:.9});
      puff(from.x,.8,from.z,'#ffd76a',.5,{start:time+80,dur:600,update:(u,_n,sp,m)=>{sp.scale.setScalar(.5+u*.5);m.opacity=.35*Math.sin(u*Math.PI);}});
      return 0;
    },
    'Dagazo':({from,target,time})=>{
      // Cuchillada con la hoja untada: tajo verdoso, sangre y una nube de veneno que burbujea.
      const dir=target.clone().sub(from);const hit=time+N_HIT;
      slashArc(target,dir,{start:hit-60,dur:200,color:'#9be05a',core:'#e8ffd0',tilt:.4,radius:.5});
      blood(target,{start:hit,n:8});
      poisonImpact(target,{start:hit+40,size:.6});
      return hold(time,hit);
    },
    'Shuriken':({from,target,time})=>{
      // Estrella de acero que gira en vuelo soltando destellos pequeños; al clavarse, chispas y sangre.
      const A=from.clone(),B=target.clone();A.y=B.y=.65;
      const dur=Math.max(260,A.distanceTo(B)*95),go=time+120;
      const star=new T.Group();star.visible=false;transient.add(star);
      for(let i=0;i<4;i++){const blade=piece(star,'cone','#dfe6f2',0,0,0,.07,.22,.03);blade.rotation.z=i*Math.PI/2;blade.position.set(Math.sin(i*Math.PI/2)*.1,Math.cos(i*Math.PI/2)*.1,0);}
      piece(star,'disc','#6c7486',0,0,0,.08,.03,.08).rotation.x=Math.PI/2;
      let last=0;
      effects.push({mesh:star,start:go,duration:dur,update:(t,now)=>{star.position.lerpVectors(A,B,t);star.rotation.set(Math.PI/2,0,t*30);
        if(!reduced&&now-last>30){last=now;const q=star.position.clone();puff(q.x,q.y,q.z,'#e8eef8',.16,{start:now,dur:220,update:(u,_n,sp,m)=>{sp.scale.setScalar(.16*(1-u));m.opacity=.6*(1-u);}});}}});
      sparks(target,['#ffffff','#c8d2e6'],{start:go+dur,n:8,size:.07,y:.6});blood(target,{start:go+dur,n:8});
      return hold(time,go+dur);
    },
    'Danza de las hojas':({from,area,time})=>{
      // Gira sobre sí misma: tajos en círculo, primero cerca y luego a dos casillas, con hojas que salen volando.
      const hit=time+N_HIT;
      for(let i=0;i<6;i++){const a=i/6*Math.PI*2,d=new T.Vector3(Math.cos(a),0,Math.sin(a));const c=from.clone().addScaledVector(d,.6);
        slashArc(c,d,{start:hit-80+i*30,dur:200,color:'#9be05a',core:'#f0ffe0',radius:.55,tilt:.15});}
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2+.4,d=new T.Vector3(Math.cos(a),0,Math.sin(a));const c=from.clone().addScaledVector(d,1.5);
        slashArc(c,d,{start:hit+60+i*25,dur:220,color:'#5fae3a',core:'#e0ffc8',radius:.6,tilt:-.1});}
      if(!reduced)for(let i=0;i<16;i++){const a=Math.random()*Math.PI*2,r0=.3,v=1.6+Math.random()*.8,s0=.09+Math.random()*.04;
        puff(from.x,.5,from.z,i%2?'#7fc84a':'#c8e89a',s0,{start:hit-40+i*15,dur:650,update:(u,_n,sp,m)=>{const r=r0+v*u,aa=a+u*2.5;
          sp.position.set(from.x+Math.cos(aa)*r,.5+Math.sin(u*Math.PI)*.4,from.z+Math.sin(aa)*r);m.rotation=u*8;m.opacity=1-u*u;}});}
      area.forEach(p=>{if(p.distanceTo(from)<.1)return;blood(p,{start:hit+p.distanceTo(from)*70,n:4,spread:.4,high:.35});});
      later(hit,()=>quake(.05,240));
      return hold(time,hit);
    },
    'Kunai voltaico':({from,target,time,event})=>{
      // Rebote: el rayo salta del enemigo anterior al siguiente.
      if(event.trigger){const A=from.clone(),B=target.clone();A.y=B.y=.6;arc(A,B,{start:time,dur:240,width:.12,seg:8,jitter:.22});voltImpact(target,{start:time+60,size:.6,arcs:2});return 120;}
      // Kunai que vuela crepitando y se clava con un chispazo.
      const d=Math.max(140,from.distanceTo(target)*45),go=time+100,land=go+d;
      javelin(from,target,'#bfe4ff',{start:go,dur:d});
      const A=from.clone(),B=target.clone();A.y=B.y=.62;
      for(let k=0;k<(reduced?1:3);k++)arc(A.clone().lerp(B,k/3),A.clone().lerp(B,(k+1)/3),{start:go+k*d/3,dur:d/3+80,width:.07,seg:5,jitter:.1});
      const light=takeFxLight('#bfe0ff',4.5);flash(light,target,{start:land,power:40,dur:450});
      voltImpact(target,{start:land,size:.9});
      return hold(time,land);
    },
    'Raikiri':({from,target,time})=>{
      // La mano chisporrotea, se lanza y atraviesa al enemigo con un rayo; el cielo responde.
      const dir=target.clone().sub(from);const hit=time+N_HIT;
      staticCrawl(from,{start:time,dur:N_HIT+60,radius:.3,y:.7,every:45});
      const A=from.clone(),B=target.clone();A.y=B.y=.6;
      arc(A,B,{start:hit-50,dur:260,width:.26,seg:10,jitter:.25});
      const light=takeFxLight('#bfe0ff',5);
      later(hit,()=>{lightningStrike(target,{light,power:55,size:.8});quake(.08,260);});
      return hold(time,hit);
    },
    'Impacto Trueno':({from,target,time})=>{
      // Se convierte en rayo y cruza la línea: el suelo chisporrotea a su paso (el destello lo dibuja el movimiento).
      const A=from.clone(),B=target.clone();A.y=B.y=.55;
      arc(A,B,{start:time,dur:300,width:.3,seg:12,jitter:.3});
      arc(A,B,{start:time+30,dur:240,width:.12,seg:9,jitter:.2,color:'#ffffff'});
      const steps=Math.max(1,Math.round(from.distanceTo(target)));
      for(let i=0;i<=steps;i++){const p=from.clone().lerp(target,i/steps);sparks(p,volt,{start:time+i*30,n:4,spread:.3,high:.3,size:.06});}
      later(time+120,()=>quake(.06,220));
      return 60;
    },
    'Desarme':({from,target,time})=>{
      // Golpe seco al arma: tajo corto a la altura de las manos y chispas de metal que saltan.
      const dir=target.clone().sub(from);const hit=time+N_HIT;
      slashArc(target,dir,{start:hit-50,dur:170,color:'#d7dbe6',radius:.4,tilt:-.3,y:.8,span:1.8});
      sparks(target,['#ffffff','#ffd27a','#9aa3b5'],{start:hit,n:12,size:.07,y:.8,high:.5,spread:.5});
      splinters(target,{start:hit,n:6,y:.8,colors:['#9aa3b5','#d7dbe6','#5a5f6a']});
      return hold(time,hit);
    },
    'Golpe mortal':({from,target,time})=>{
      // Tajo letal, amplio y rojo: la sangre salta, luz roja y temblor.
      const dir=target.clone().sub(from);const hit=time+N_HIT;
      slashArc(target,dir,{start:hit-70,dur:240,color:'#ff2b3d',core:'#ffd0d6',radius:.75,width:.3,tilt:.5,span:2.8});
      blood(target,{start:hit,n:18,spread:.9,high:.7});
      const light=takeFxLight('#ff3a4a',4);flash(light,target,{start:hit,power:30,dur:500});
      later(hit,()=>quake(.09,300));
      return hold(time,hit);
    },
    'Golpe de gracia':({from,target,time})=>{
      // Dos cortes rápidos, uno horizontal y otro vertical, y la sangre.
      const dir=target.clone().sub(from);const hit=time+N_HIT;
      slashArc(target,dir,{start:hit-60,dur:170,color:'#e8e2ff',radius:.45,tilt:0,y:.7});
      slashArc(target,dir,{start:hit+20,dur:180,color:'#9a6bd0',core:'#efe6ff',radius:.45,tilt:1.35,flip:true});
      blood(target,{start:hit+20,n:10});sparks(target,['#e8e2ff','#9a6bd0'],{start:hit,n:6,size:.06,y:.65,spread:.4});
      return hold(time,hit);
    },
    'Bomba de humo':({from,target,area,time})=>{
      // Lanza la bomba en arco; al caer, un fogonazo y humo espeso que cubre toda la zona y se queda flotando.
      const A=from.clone(),B=target.clone();
      const bomb=glowPiece('orb','#3b3f4d',A.x,.6,A.z,.16,.16,.16,1,true);
      add(bomb,time+60,260,t=>{bomb.position.lerpVectors(A,B,t);bomb.position.y=.6+Math.sin(t*Math.PI)*.8;});
      const land=time+320;
      const light=takeFxLight('#ffffff',4);flash(light,target,{start:land,power:30,dur:300,y:.4});
      sparks(target,['#ffffff','#c8ccd6'],{start:land,n:8,size:.06,spread:.5});
      area.forEach(p=>smokeBurst(p,{start:land+p.distanceTo(target)*60,n:4,size:.9,dur:1700,rise:.35,opacity:.7}));
      return hold(time,land);
    },
    'Huida magistral':({from,target,time})=>{
      // Tajo rápido y sangre; luego se envuelve en humo (si mata, se vuelve invisible).
      const dir=target.clone().sub(from);const hit=time+N_HIT;
      slashArc(target,dir,{start:hit-60,dur:190,color:'#ff6b7f',core:'#ffe0e4',radius:.5,tilt:-.6});
      blood(target,{start:hit,n:12});
      smokeBurst(from,{start:hit+180,n:6,size:.7,dur:1000,colors:['#5e4e86','#7d6cae','#463a66']});
      return hold(time,hit);
    },
    'Misil mágico':({from,target,time})=>{
      // Un círculo rúnico fugaz a sus pies y un misil arcano recto, con dos motas en hélice; estalla en violeta.
      runeCircle(from,{start:time+40,size:1.1,dur:600,opacity:.55});
      const land=arcaneMissile(from,target,{start:time+M_CAST});
      arcaneBurst(target,{start:land,size:.8});
      return hold(time,land);
    },
    'Carga mágica':({from,time})=>{
      // Acumula poder: círculo rúnico bajo el Mago y motas que suben en espiral hasta la punta del báculo.
      runeCircle(from,{start:time,size:1.9,dur:1000,spin:1.6});
      const top=new T.Vector3(from.x+.18,1.55,from.z);
      for(let i=0;i<(reduced?5:16);i++){const a0=i/16*Math.PI*2,r0=1;
        puff(from.x+Math.cos(a0)*r0,.1,from.z+Math.sin(a0)*r0,i%3?'#b98cff':'#ffffff',.12,{start:time+i*18,dur:560,update:(u,_n,s,m)=>{
          const e=u*u,a=a0+u*5,r=r0*(1-e);s.position.set(top.x+(from.x-top.x)*(1-e)+Math.cos(a)*r-(from.x-top.x)*(1-e),.1+(top.y-.1)*e,from.z+Math.sin(a)*r);m.opacity=Math.sin(u*Math.PI);}});}
      puff(top.x,top.y,top.z,'#d9c2ff',.55,{start:time+520,dur:380,update:(u,_n,s,m)=>{s.scale.setScalar(.55*(1+u));m.opacity=.9*(1-u);}});
      const light=takeFxLight('#b98cff',3.5);flash(light,from,{start:time+150,power:20,dur:800,y:1.2});
      return 0;
    },
    'Témpano':({from,target,time})=>{
      // El carámbano se forma en la punta del báculo (escarcha que se junta), sale girando entre niebla y copos y, al
      // clavarse, se rompe en trozos grandes que saltan; brotan cristales, polvo de hielo y un golpe seco.
      const dir=target.clone().sub(from).setY(0).normalize(),tip=from.clone().addScaledVector(dir,.3);tip.y=1.05;
      runeCircle(from,{start:time,size:1.2,color:'#8fe3ff',dur:M_CAST+300,opacity:.5});
      gatherAt(tip,{start:time+40,dur:M_CAST-40,colors:['#8fe3ff','#ffffff','#bfeaff'],core:'#e8fbff',radius:.6,n:16,size:.26});
      const grow=new T.Mesh(crystalGeo,iceMaterial(.92));grow.visible=false;transient.add(grow);
      grow.position.copy(tip);grow.lookAt(target.x,.6,target.z);grow.rotateX(Math.PI/2);
      add(grow,time+80,M_CAST-80,u=>{grow.scale.set(.13*u,.55*u,.13*u);});
      const land=icicleShot(from,target,{start:time+M_CAST});
      iceBreak(target,{start:land});iceDust(target,{start:land,n:20,size:.9,y:.6});
      for(let k=0;k<3;k++){const a=k/3*Math.PI*2+Math.random(),q=new T.Vector3(target.x+Math.cos(a)*.2,0,target.z+Math.sin(a)*.2);
        iceCrystal(q,{start:land+k*30,h:.35+Math.random()*.2,w:.14,tilt:.45,yaw:a,dur:1100});}
      frostPatch(target,{start:land,size:1.3,dur:1500});coldMist(target,{start:land,n:3,spread:.6});
      const light=takeFxLight('#9fdcff',4);flash(light,target,{start:land,power:20,dur:500});
      later(land,()=>quake(.05,180));
      return hold(time,land);
    },
    'Escarcha':({from,target,area,time})=>{
      // Aliento helado: niebla y copos que barren las casillas de delante; la escarcha cubre el suelo a su paso.
      const t0=time+M_CAST,light=takeFxLight('#9fdcff',5);flash(light,target,{start:t0+120,power:12,dur:900});
      const cells=[...area].sort((a,b)=>a.distanceTo(from)-b.distanceTo(from));
      cells.forEach((p,i)=>{const d=p.distanceTo(from),t=t0+d*70;
        for(let k=0;k<(reduced?1:3);k++){const s0=.45+Math.random()*.3;
          puff(from.x,.7,from.z,k%2?'#cfeeff':'#9fdcff',s0,{start:t-d*70+k*25,dur:d*70+300,smoke:true,opacity:0,update:(u,_n,sp,m)=>{
            sp.position.lerpVectors(from,p,Math.min(1,u*1.15));sp.position.y=.7-.4*u;sp.scale.setScalar(s0*(.5+u));m.opacity=.45*Math.sin(u*Math.PI);}});}
        if(i>=cells.length-3)iceCrystal(p,{start:t,h:.5,w:.18,tilt:(Math.random()-.5)*.5});});
      // Una sola capa de escarcha que cubre todo el aliento (por casilla parecía una cuadrícula de sellos).
      const mid=cells.reduce((m,p)=>m.add(p),new T.Vector3()).multiplyScalar(1/cells.length);
      frostPatch(mid,{start:t0+120,size:3.8,dur:1500,opacity:.5});
      snowfall(target,{start:t0,radius:1.4,n:26,dur:900,wind:(target.x-from.x)*.5,size:.11});
      return hold(time,t0+cells[0].distanceTo(from)*70);
    },
    'Glaciación':({from,target,area,time})=>{
      // Un círculo de hielo marca el sitio, cae del cielo una púa gigante y el hielo brota por los brazos de la cruz.
      const t0=time+M_CAST;runeCircle(target,{start:t0-60,size:1.6,color:'#8fe3ff',dur:700});
      const land=t0+230;
      const spike=new T.Mesh(crystalGeo,iceMaterial(.95));spike.scale.set(.42,1.6,.42);spike.rotation.x=Math.PI;spike.visible=false;transient.add(spike);
      let lastMist=0;
      add(spike,t0,230,(t,now)=>{spike.position.set(target.x,.8+7*(1-t*t),target.z);
        if(!reduced&&now-lastMist>25){lastMist=now;const y=spike.position.y+.8;puff(target.x,y,target.z,'#cfeeff',.45,{start:now,dur:380,smoke:true,opacity:0,update:(u,_n,sp,m)=>{sp.scale.setScalar(.45*(1+u));m.opacity=.4*(1-u);}});}});
      later(land,()=>{transient.remove(spike);quake(.12,320);});
      const light=takeFxLight('#8fe3ff',6);
      iceImpact(target,{start:land,size:1.3,crystals:4,light,power:45});iceCrystal(target,{start:land,h:1.5,w:.4,dur:1300});
      area.forEach(p=>{const d=p.distanceTo(target);if(d<.1)return;iceCrystal(p,{start:land+d*80,h:.75-d*.12,w:.22,tilt:.35,yaw:Math.atan2(p.x-target.x,p.z-target.z)});
        frostPatch(p,{start:land+d*80,size:1,dur:1300});iceShards(p,{start:land+d*80,n:3,spread:.4,high:.5});});
      return hold(time,land);
    },
    'Invierno gélido':({from,target,time,event})=>{
      // Cada enemigo: el hielo le brota a los pies y lo envuelve un momento.
      // Golpe al empezar el turno del enemigo (segundo golpe): solo el polvo de hielo y un poco de escarcha.
      if(event.tick){iceDust(target,{start:time});frostPatch(target,{start:time,size:.9,dur:1000,opacity:.5});return 60;}
      if(event.trigger){
        iceDust(target,{start:time+60});
        for(let k=0;k<3;k++){const a=k/3*Math.PI*2+Math.random(),q=new T.Vector3(target.x+Math.cos(a)*.22,0,target.z+Math.sin(a)*.22);
          iceCrystal(q,{start:time+k*30,h:.5+Math.random()*.25,w:.18,tilt:.4,yaw:a,dur:1100});}
        frostPatch(target,{start:time,size:1.1,dur:1400});coldMist(target,{start:time+40,n:3,spread:.5});iceShards(target,{start:time+60,n:4,spread:.5,high:.6});
        return 70;
      }
      // Al lanzarlo: ventisca sobre todo el tablero, un círculo helado bajo el Mago y luz fría.
      runeCircle(from,{start:time+60,size:2.2,color:'#8fe3ff',dur:1300,spin:.8});
      const c=logical(state,Math.floor(state.height/2)*state.width+Math.floor(state.width/2));
      snowfall(c,{start:time+M_CAST-120,radius:Math.max(state.width,state.height)*.55,n:110,dur:2200,wind:.9,size:.15});
      coldMist(from,{start:time+M_CAST,n:5,spread:1});
      const light=takeFxLight('#8fe3ff',8);flash(light,from,{start:time+M_CAST,power:35,dur:1600,y:2});
      return M_CAST+200;
    },
    'Chispa':({from,target,time})=>{
      // Una chispa salta en zigzag del báculo al enemigo y lo deja chisporroteando (electrificado).
      const t0=time+M_CAST,A=from.clone(),B=target.clone();A.y=1.1;B.y=.6;
      const pts=[A];for(let i=1;i<4;i++){const q=A.clone().lerp(B,i/4);q.x+=(Math.random()-.5)*.6;q.z+=(Math.random()-.5)*.6;q.y+=(Math.random()-.3)*.4;pts.push(q);}pts.push(B);
      for(let i=0;i<pts.length-1;i++)arc(pts[i],pts[i+1],{start:t0+i*35,dur:200,width:.09,seg:5,jitter:.1,color:'#ffe45c'});
      const land=t0+(pts.length-1)*35;
      voltImpact(target,{start:land,size:.6,arcs:2});staticCrawl(target,{start:land,dur:800,radius:.3,y:.6,every:60});
      return hold(time,land);
    },
    'Trueno':({from,target,time})=>{
      // Se cierra una nube negra sobre el enemigo y cae un rayo enorme.
      const t0=time+M_CAST;stormCloud(target,{start:t0-80,dur:900,size:1.25,h:2.3});
      const strike=t0+380,light=takeFxLight('#bfe0ff',6);
      later(strike,()=>{lightningStrike(target,{light,power:70,size:1.2});quake(.12,320);});
      return hold(time,strike);
    },
    'Rayo en cadena':({from,target,time,event})=>{
      // Salto: el rayo pasa del enemigo anterior al siguiente.
      if(event.trigger){const A=from.clone(),B=target.clone();A.y=B.y=.6;arc(A,B,{start:time,dur:240,width:.16,seg:8,jitter:.22});
        voltImpact(target,{start:time+40,size:.7,arcs:3});return 150;}
      // Primer rayo: del báculo al objetivo, grueso y con fogonazo.
      const t0=time+M_CAST,A=from.clone(),B=target.clone();A.y=1.1;B.y=.6;
      arc(A,B,{start:t0,dur:300,width:.26,seg:11,jitter:.3});arc(A,B,{start:t0+20,dur:240,width:.1,seg:9,jitter:.2,color:'#ffffff'});
      const light=takeFxLight('#bfe0ff',5);flash(light,target,{start:t0+40,power:45,dur:450});
      voltImpact(target,{start:t0+40,size:1});
      return hold(time,t0+40);
    },
    'Tormenta':({from,target,time,event})=>{
      // Cada enemigo: una nube se cierra sobre él y le cae un rayo.
      if(event.trigger){stormCloud(target,{start:time,dur:600,size:.8,h:2.2,flashes:false});
        later(time+240,()=>{lightningStrike(target,{power:0,size:.9});quake(.06,160);});return 240;}
      // Al lanzarlo: alza el báculo, la estática lo rodea y el cielo se oscurece sobre él.
      runeCircle(from,{start:time+40,size:2,color:'#ffe45c',dur:1200,spin:1});
      staticCrawl(from,{start:time,dur:M_CAST+500,radius:.4,y:.9,every:50});
      stormCloud(from,{start:time+80,dur:1400,size:1.4,h:2.6});
      const light=takeFxLight('#bfe0ff',8);flash(light,from,{start:time+M_CAST,power:30,dur:1200,y:2.5});
      return M_CAST+260;
    },
    'Llamilla':({from,target,time})=>{
      // Bola de fuego pequeña (el mismo fuego vivo, sin cruz): una llama se junta en la punta del báculo, sale y
      // estalla solo en el objetivo con brasas, unas rocas y una quemadura pequeña en el suelo.
      const dir=target.clone().sub(from).setY(0).normalize(),tip=from.clone().addScaledVector(dir,.15);tip.y=1.05;
      gatherAt(tip,{start:time+60,dur:M_CAST-60,colors:['#ff7a2e','#ffd36b'],core:'#ffe2b0',radius:.45,n:10,size:.22});
      const {land,light}=fireball(from,target,{start:time+M_CAST,size:.22,speed:.012});
      fireBurst(target,{start:land,scale:.42,smoke:3});embers(target,{start:land,n:10,spread:.6,high:.9});
      rockDebris(target,{start:land,n:4,spread:.7,high:.7});scorchMark(target,{start:land+40,size:1});
      flash(light,target,{start:land,power:30,dur:450});
      later(land,()=>quake(.05,180));
      return hold(time,land);
    },
    'Meteorito':({from,target,area,time})=>{
      // Un círculo de fuego avisa; el meteorito baja del cielo en diagonal y revienta: fuego en todo el radio y rocas.
      const t0=time+M_CAST;runeCircle(target,{start:t0-60,size:2.4,color:'#ff7a2e',dur:900,spin:.9});
      const {land,light}=meteor(target,{start:t0+120,size:1.1});
      later(land,()=>{fireImpact(target,area,{light});rockDebris(target,{n:14});dustCloud(target,{n:10,size:2});quake(.16,420);});
      smolder(target,{start:land+200});
      return hold(time,land);
    },
    'Tierra quemada':({from,target,area,time})=>{
      // Una columna de fuego brota del suelo y la llamarada recorre el círculo; el suelo queda en brasas (zona).
      const t0=time+M_CAST;runeCircle(target,{start:t0-80,size:2,color:'#ff7a2e',dur:800,spin:-1});
      for(let i=0;i<(reduced?4:14);i++){const s0=.5+Math.random()*.3,ox=(Math.random()-.5)*.35,oz=(Math.random()-.5)*.35;
        puff(target.x+ox,.2,target.z+oz,i%3?'#ff7a2e':'#ffd36b',s0,{start:t0+i*18,dur:600,update:(u,_n,sp,m)=>{sp.position.y=.2+u*2.6;sp.scale.setScalar(s0*(1-u*.5));m.opacity=.9*Math.sin(u*Math.PI);}});}
      const light=takeFxLight('#ff7a2e',6);flash(light,target,{start:t0+60,power:45,dur:900});
      area.forEach(p=>{const d=p.distanceTo(target);fireBurst(p,{start:t0+120+d*90,scale:.38,smoke:2});embers(p,{start:t0+140+d*90,n:5,spread:.5,high:.8});});
      later(t0+120,()=>quake(.1,320));
      return hold(time,t0+120);
    },
    'Bola de fuego':({from,target,area,time})=>{
      const {land,light}=fireball(from,target,{start:time+M_CAST});
      later(land,()=>fireImpact(target,area,{light}));
      return hold(time,land);
    },
    'Estocada':({from,target,area,time})=>{
      // Estocada envuelta en fuego: la punta deja un chorro de llamas que recorre la línea, del primero al último.
      const hit=time+THRUST,far=area.reduce((m,p)=>p.distanceTo(from)>m.distanceTo(from)?p:m,target);
      thrustTrail(from,far,{start:hit-70,dur:240,color:'#ff7a2e',core:'#ffd9a0',width:.16});
      const light=takeFxLight('#ff8a3a',5);flash(light,far.clone().lerp(from,.5),{start:hit,power:45,dur:500});
      [...area].sort((a,b)=>a.distanceTo(from)-b.distanceTo(from)).forEach((p,i)=>{const t0=hit+i*45;
        fireBurst(p,{start:t0,scale:.42,smoke:3});embers(p,{start:t0,n:8,spread:.6,high:.8});});
      later(hit,()=>quake(.07,220));
      return hold(time,hit);
    },
    'Lanza del lago':({from,target,area,time})=>{
      // Clava la lanza: un rayo cae en la base del tridente y salta de casilla en casilla; luego tira de ellos hacia ella.
      const hit=time+SLAM;
      const light=takeFxLight('#bfe0ff',5.5);
      later(hit,()=>{lightningStrike(target,{light,power:55});quake(.09,260);});
      const order=[...area].sort((a,b)=>a.distanceTo(target)-b.distanceTo(target));
      order.forEach((p,i)=>{if(i===0)return;const prev=order.slice(0,i).reduce((m,q)=>q.distanceTo(p)<m.distanceTo(p)?q:m);
        const t0=hit+60+i*45,A=prev.clone(),B=p.clone();A.y=B.y=.3;
        arc(A,B,{start:t0,dur:200,width:.09,seg:6,jitter:.14});voltImpact(p,{start:t0+40,size:.6,arcs:2});});
      // Tirón: arcos que van de cada casilla hacia la Valkyria.
      order.forEach((p,i)=>stream(p,p.clone().lerp(from,.5),'#9fd8ff',{start:hit+380+i*25,n:3,dur:360,size:.08}));
      {const A=target.clone(),B=target.clone().lerp(from,.5);A.y=B.y=.45;arc(A,B,{start:hit+380,dur:240,width:.07,seg:6,jitter:.12,color:'#cfe8ff'});}
      return hold(time,hit);
    },
    'En guardia!':({from,area,time})=>{
      // Se planta tras la lanza: hojas doradas brotan en la zona que vigila, motas de luz la rodean y una luz cálida.
      const t0=time+220;
      const light=takeFxLight('#ffd87a',4.5);flash(light,from,{start:t0,power:30,dur:900,y:.9});
      area.forEach(p=>{const d=p.distanceTo(from);if(d<.1)return;
        spike(p,'#ffd87a',{start:t0+d*70,h:.5,w:.12,dur:640,tilt:(p.x-from.x)*.25});
        sparks(p,['#ffe7a0','#ffffff'],{start:t0+d*70,n:3,spread:.25,high:.4,size:.06});});
      motes(from,{start:t0,n:18,colors:['#ffd87a','#fff1cf'],radius:.55,high:1.3});
      puff(from.x,.7,from.z,'#ffd87a',.9,{start:t0,dur:700,update:(u,_n,s,m)=>{s.scale.setScalar(.9+u*.6);m.opacity=.35*Math.sin(u*Math.PI);}});
      later(t0,()=>quake(.04,200));
      return 0;
    },
    'Punzón':({from,target,time})=>{
      // Pincha seco: salpica sangre y la vida robada vuelve a ella como motas rojas que se vuelven verdes.
      const hit=time+THRUST;
      thrustTrail(from,target,{start:hit-70,dur:200,color:'#d8dbe6',core:'#ffffff',width:.11});
      sparks(target,['#ffffff','#ffd0d0'],{start:hit,n:6,spread:.4,size:.07,y:.6});
      splash(target,{start:hit,n:10,spread:.6,high:.5,y:.6,color:'#b01830',tint:'#ff5a6e'});
      stream(target,from,'#ff5a6e',{start:hit+120,n:5,dur:380});
      motes(from,{start:hit+460,n:10,colors:['#7dff96','#d8ffe0'],radius:.35,high:1,dur:700,y:.3});
      return hold(time,hit);
    },
    'Liberación':({from,area,time})=>{
      // Clava la lanza y libera un estallido de fuego que recorre el círculo y los aparta.
      const hit=time+SLAM;
      later(hit,()=>{const light=takeFxLight('#ff8a3a',6);fireImpact(from,area,{light});dustCloud(from,{n:8,size:1.2});});
      return hold(time,hit);
    },
    'Pies ligeros':({from,time})=>{
      // Saltito: polvo a los pies, viento que sube y motas verdes en espiral.
      dustCloud(from,{start:time+60,n:6,size:.7});
      gust(from,new T.Vector3(0,1,0),{start:time+80,n:6,len:1.2,y:.15});
      motes(from,{start:time+60,n:16,colors:['#7dff9e','#ffffff'],radius:.5,high:1.4,dur:760});
      return 0;
    },
    'Balestra':({from,target,time})=>{
      // Se convierte en rayo: un arco enorme la lleva hasta la presa, chispazo al atravesarla y estática donde estaba.
      const hit=time+THRUST;
      const A=from.clone(),B=target.clone();A.y=B.y=.65;
      arc(A,B,{start:time+60,dur:300,width:.3,seg:12,jitter:.3});
      arc(A,B,{start:time+90,dur:240,width:.14,seg:9,jitter:.22,color:'#ffffff'});
      staticCrawl(from,{start:time,dur:420,radius:.35});
      const light=takeFxLight('#bfe0ff',5);flash(light,target,{start:hit,power:50,dur:450});
      voltImpact(target,{start:hit,size:1});
      later(hit,()=>quake(.07,220));
      return hold(time,hit);
    },
    'Salto valiente':({from,target,area,time})=>{
      // Se impulsa (polvo y brasas) y cae clavando la lanza: estallido de fuego en todo el círculo.
      dustCloud(from,{start:time+LEAP_TAKEOFF,n:6,size:.8});embers(from,{start:time+LEAP_TAKEOFF,n:10,spread:.5,high:.6});
      const land=time+LEAP;
      later(land,()=>{const light=takeFxLight('#ff8a3a',6);fireImpact(target,area,{light});dustCloud(target,{n:9,size:1.4});});
      return LEAP_TAKEOFF;
    },
    'Carga heroica':({from,target,time,travel})=>{
      // Carga electrificada: el suelo chisporrotea a su paso y el choque suelta un rayo del cielo.
      const hitAt=time+Math.max(0,travel-1)*75+60;
      const steps=Math.max(1,Math.round(travel));
      for(let i=0;i<steps;i++){const p=from.clone().lerp(target,i/steps),q=from.clone().lerp(target,(i+1)/steps);p.y=q.y=.15;
        arc(p,q,{start:time+i*75,dur:260,width:.12,seg:5,jitter:.16});sparks(p,volt,{start:time+i*75,n:4,spread:.3,high:.3,size:.06});}
      const light=takeFxLight('#bfe0ff',5.5);
      later(hitAt,()=>{lightningStrike(target,{light,power:55,size:.9});quake(.1,300);});
      return hold(time,hitAt);
    },
    'Abrir las aguas':({from,target,area,time})=>{
      // Clava la lanza: una grieta de escarcha llega hasta la T y el hielo brota casilla a casilla, apartándolos.
      const hit=time+SLAM;
      {const steps=Math.max(1,Math.round(from.distanceTo(target)/.5));
        for(let i=1;i<=steps;i++){const q=from.clone().lerp(target,i/steps);frostPatch(q,{start:hit-60+i*25,size:.55,dur:1100,opacity:.7});}}
      const light=takeFxLight('#9fdcff',5);flash(light,target,{start:hit,power:35,dur:700});
      [...area].sort((a,b)=>a.distanceTo(from)-b.distanceTo(from)).forEach((p,i)=>{const t0=hit+60+i*45;
        const out=Math.atan2(p.x-target.x,p.z-target.z);
        iceCrystal(p,{start:t0,h:.75+Math.random()*.25,w:.24,tilt:p.distanceTo(target)>.1?.35:0,yaw:out});
        iceShards(p,{start:t0,n:5,spread:.5,high:.6});frostPatch(p,{start:t0,size:1});});
      coldMist(target,{start:hit+120,n:6,spread:1.2});
      later(hit,()=>quake(.08,260));
      return hold(time,hit);
    },
    'Lanza cargada':({from,target,time})=>{
      // Carga la lanza de estática y la arroja: vuela crepitando y cae con un rayo sobre la presa.
      staticCrawl(from,{start:time,dur:THROW+120,radius:.4,y:.9});
      const d=Math.max(140,from.distanceTo(target)*45),go=time+THROW,hit=go+d;
      javelin(from,target,'#bfe4ff',{start:go,dur:d});
      const A=from.clone(),B=target.clone();A.y=B.y=.62;
      for(let k=0;k<(reduced?1:3);k++){const t0=go+k*d/3;arc(A.clone().lerp(B,k/3),A.clone().lerp(B,(k+1)/3),{start:t0,dur:d/3+80,width:.08,seg:5,jitter:.12});}
      const light=takeFxLight('#bfe0ff',5);
      later(hit,()=>{lightningStrike(target,{light,power:50,size:.8});quake(.07,220);});
      return hold(time,hit);
    },
    'Barrido':({from,target,area,time})=>{
      // Barrido helado: la lanza deja un abanico de esquirlas y la escarcha cubre la franja.
      const hit=time+SWEEP;
      const dir=Math.atan2(target.z-from.z,target.x-from.x),r=from.distanceTo(target);
      for(let i=0;i<7;i++){const a=dir-.8+1.6*i/6;const p=new T.Vector3(from.x+Math.cos(a)*r,0,from.z+Math.sin(a)*r);iceShards(p,{start:hit-60+i*22,n:3,spread:.4,high:.5});}
      const light=takeFxLight('#9fdcff',5);flash(light,target,{start:hit,power:30,dur:600});
      area.forEach((p,i)=>{const t0=hit+i*50;iceCrystal(p,{start:t0,h:.55,w:.2,tilt:(Math.random()-.5)*.5});frostPatch(p,{start:t0,size:1});});
      coldMist(target,{start:hit+80,n:5,spread:1});
      return hold(time,hit);
    },
    'Lanza abisal':({from,target,time})=>{
      // El abismo se arremolina bajo la presa y la estocada la empala con un cristal enorme que brota del suelo.
      for(let i=0;i<(reduced?4:12);i++){const a0=i/12*Math.PI*2;const m=glowPiece('gem',i%2?'#2f6fd6':'#a8f0ff',target.x,.3,target.z,.13,.13,.13);
        add(m,time+i*10,THRUST+60,t=>{const a=a0+t*6,r=1.1*(1-t);m.position.set(target.x+Math.cos(a)*r,.3+t*.2,target.z+Math.sin(a)*r);m.scale.setScalar(.14*(1-t*.5));});}
      frostPatch(target,{start:time,size:1.6,dur:1600,opacity:.5});
      const hit=time+THRUST;
      thrustTrail(from,target,{start:hit-70,dur:220,color:'#4f8fe0',core:'#cfeaff',width:.14});
      const light=takeFxLight('#7fb8ff',5);
      iceImpact(target,{start:hit,size:1.3,crystals:4,light,power:45});
      iceCrystal(target,{start:hit,h:1.5,w:.42,tilt:.15,dur:1100});
      later(hit,()=>quake(.1,300));
      return hold(time,hit);
    },
    'Eclipse':({from,time})=>{
      // La oscuridad se extiende por el suelo desde la Valkyria y luego se retira.
      const reach=Math.max(state.width,state.height)*1.2;
      const dark=glowPiece('disc','#05020c',from.x,.03,from.z,.2,.01,.2,.75,true);
      add(dark,time,1300,t=>{const k=.2+reach*Math.min(1,t/.35);dark.scale.set(k,.01,k);dark.material.opacity=.7*(t<.6?1:1-(t-.6)/.4);});
      // Borde de la sombra: chispas violetas que avanzan con ella.
      const rim=reduced?12:36;
      for(let i=0;i<rim;i++){const a=i/rim*Math.PI*2;const m=glowPiece('gem',i%3?'#b9a3ff':'#ffffff',from.x,.12,from.z,.16,.16,.16);
        add(m,time,1300*.45,t=>{const r=(.2+reach*Math.min(1,t/.78))/2;m.position.set(from.x+Math.cos(a)*r,.12+Math.sin(t*9+i)*.05,from.z+Math.sin(a)*r);m.scale.setScalar(.17*(1-t*.6));});}
      // Luz violeta que se apaga con la sombra; sobre cada enemigo, humo negro que le cae encima (pierde alcance).
      const light=takeFxLight('#8f6bff',6);flash(light,from,{start:time+RAISE,power:35,dur:1100,y:1.4});
      motes(from,{start:time+RAISE,n:16,colors:['#b9a3ff','#ffffff','#5a3ad0'],radius:.5,high:1.6});
      for(const u of state.units.filter(u=>u.enemy&&u.hp>0)){
        const p=logical(state,u.pos),t0=time+350+p.distanceTo(from)*35;
        for(let i=0;i<(reduced?2:5);i++){const ox=(Math.random()-.5)*.5,oz=(Math.random()-.5)*.5,s0=.35+Math.random()*.2;
          puff(p.x+ox,1.6,p.z+oz,'#1a0f2e',s0,{start:t0+i*40,dur:800,smoke:true,opacity:0,update:(v,_n,sp,m)=>{sp.position.y=1.6-v*1.2;sp.scale.setScalar(s0*(1+v*.8));m.opacity=.6*Math.sin(v*Math.PI);}});}
        sparks(p,['#b9a3ff','#5a3ad0'],{start:t0+300,n:6,spread:.4,high:.4,size:.06});
      }
      later(time+RAISE,()=>quake(.05,400));
    },
    // ── Arquero: tensa, suelta y la flecha vuela (recta o en parábola). ──
    'Flecha helada':({from,target,time})=>{
      // Flecha de cristal que se clava y hace brotar un racimo de hielo con escarcha y esquirlas.
      const {land,light}=iceArrow(from,target,{start:time+bowRelease.draw});
      iceImpact(target,{start:land,size:.8,crystals:3,light,power:30});
      later(land,()=>quake(.05,200));
      return hold(time,land);
    },
    'Flecha Flamígera':({from,target,area,time})=>{
      // Atraviesa la línea: cada casilla se enciende con una explosión pequeña cuando la flecha pasa por ella.
      const far=area.reduce((m,p)=>p.distanceTo(from)>m.distanceTo(from)?p:m,target);
      const t0=time+bowRelease.draw;
      const {land,light}=fireArrow(from,far,{start:t0,speed:.06,size:1.2,flame:.15});
      [...area].sort((a,b)=>a.distanceTo(from)-b.distanceTo(from)).forEach(p=>{
        const t=t0+(land-t0)*(p.distanceTo(from)/from.distanceTo(far));
        fireBurst(p,{start:t,scale:.38,smoke:2,dur:460});embers(p,{start:t,n:6,spread:.6,high:.7});});
      flash(light,far,{start:land,power:40,dur:450});
      later(land,()=>quake(.08,260));                     // el temblor, cuando la flecha llega al final de la línea
      return hold(time,land);
    },
    'Detonadora':({from,target,time})=>{
      // La flecha se clava y deja la presa ardiendo por dentro: un foco de fuego que titila sobre ella.
      const {land,light}=fireArrow(from,target,{start:time+bowRelease.draw,flame:.12});
      flash(light,target,{start:land,power:30,dur:380});
      embers(target,{start:land,n:10,spread:.7,high:.8,y:.6});
      smolder(target,{start:land,dur:1100,size:.13,y:.8});
      return hold(time,land);
    },
    'Flecha Repelente':({from,target,time})=>{
      // Flecha pesada: golpe seco con polvo y astillas, y una ráfaga de viento en la dirección del empujón.
      const land=arrowFlight(from,target,{start:time+bowRelease.draw,speed:.07,size:1.25,trail:['#ffffff','#e8e0c8']});
      const dir=target.clone().sub(from).setY(0).normalize();
      dustCloud(target,{start:land,n:8,size:1});splinters(target,{start:land,n:12});
      gust(target,dir,{start:land,n:10,len:1.8});
      sparks(target,['#ffffff','#e8d8b0'],{start:land,n:8,spread:.6});
      later(land,()=>quake(.1,280));
      return hold(time,land);
    },
    'Ojo de águila':({from,time})=>{
      // Mirada de águila: destello dorado a la altura de los ojos, rayos cortos y motas doradas que suben; luz cálida.
      const light=takeFxLight('#ffd56a',3.5);
      flash(light,from,{start:time+120,power:22,dur:800,y:1.2});
      const eye=from.clone();eye.y=1.15;
      puff(eye.x,eye.y,eye.z,'#ffd56a',.25,{start:time+120,dur:650,update:(u,_n,s,m)=>{s.scale.setScalar(.25+u*1.1);m.opacity=.9*(1-u);}});
      puff(eye.x,eye.y,eye.z,'#fff6d8',.12,{start:time+120,dur:500,update:(u,_n,s,m)=>{s.scale.setScalar(.12*(1+u*.5));m.opacity=1-u;}});
      for(let i=0;i<8;i++){const a=i*Math.PI/4;streak(eye,new T.Vector3(from.x+Math.cos(a)*1.1,1.15,from.z+Math.sin(a)*1.1),'#ffd56a',{start:time+200,dur:320,width:.025});}
      motes(from,{start:time+160,n:14,colors:['#ffd56a','#fff1cf','#ffb347'],radius:.45,high:1.5});
      return 0;
    },
    'Flecha venenosa':({from,target,time})=>{
      // Se clava y la presa queda envuelta en gas, con jirones morados de la maldición (−PA) que suben a su alrededor.
      const {land,light}=poisonArrow(from,target,{start:time+bowRelease.draw});
      poisonImpact(target,{start:land,size:.8,light,power:22});
      motes(target,{start:land+120,n:10,colors:['#a46ad0','#6a3a8a','#c8ff7a'],radius:.35,high:1.1,dur:900,y:.3});
      return hold(time,land);
    },
    'Dardo pestilente':({from,target,time})=>{
      // Dardo rápido y pequeño: el ácido corroe (burbujas moradas que hierven sobre la presa) y deja gas enfermizo.
      const {land,light}=poisonArrow(from,target,{start:time+bowRelease.draw,speed:.07,size:.7,tip:'#d8ff9a'});
      poisonImpact(target,{start:land,size:.7,light,power:20,colors:['#7a8a3a','#9a6ab0','#5a6a2a']});
      bubbles(target,{start:land+80,n:10,spread:.3,color:'#c890ff',dur:800});
      return hold(time,land);
    },
    'Congelación prematura':({from,target,area,time})=>{
      // Cae del cielo y congela la cruz: un cristal grande en el centro y otros más pequeños en cada brazo.
      const land=skyArrow(from,target,{start:time+bowRelease.sky,tip:'#bff4ff',trail:frost});
      const light=takeFxLight('#8fd8ff',5);
      iceImpact(target,{start:land,size:1.2,crystals:4,light,power:55});
      area.forEach(p=>{const d=p.distanceTo(target);if(d<.1)return;
        iceImpact(p,{start:land+d*70,size:.75,crystals:2});});
      frostPatch(target,{start:land,size:3.2,dur:1700});
      later(land,()=>quake(.11,320));
      return hold(time,land);
    },
    'Ramo helado':({from,target,area,time})=>{
      // Al impactar, el hielo se abre en abanico: grietas de escarcha hacia cada casilla del cono y cristales al llegar.
      const {land,light}=iceArrow(from,target,{start:time+bowRelease.draw});
      iceImpact(target,{start:land,size:.9,crystals:3,light,power:40});
      [...area].sort((a,b)=>a.distanceTo(target)-b.distanceTo(target)).forEach(p=>{
        const d=p.distanceTo(target);if(d<.1)return;
        for(let k=1;k<=2;k++)frostPatch(target.clone().lerp(p,k/3),{start:land+d*80*k/3,size:.55,dur:1100});   // rastro de escarcha
        iceImpact(p,{start:land+d*80,size:.65,crystals:2});
      });
      later(land,()=>quake(.06));
      return hold(time,land);
    },
    'Tramposa':({from,target,area,time,event})=>{
      if(event.trigger){
        // La trampa salta: el hielo estalla en ondas de cristales hasta 3 casillas, con escarcha y vaho.
        const light=takeFxLight('#8fd8ff',6);
        iceImpact(target,{start:time,size:1.3,crystals:5,light,power:70});
        frostPatch(target,{start:time,size:5,dur:1800,opacity:.28});
        for(let ring=1;ring<=3;ring++){
          const n=reduced?4:5+ring*3;
          for(let i=0;i<n;i++){const a=i/n*Math.PI*2+ring*.4,r=ring*.85;
            iceCrystal(new T.Vector3(target.x+Math.cos(a)*r,0,target.z+Math.sin(a)*r),{start:time+ring*110,h:.75-ring*.12,w:.2-ring*.025,tilt:.35,yaw:-a+Math.PI/2});}
          coldMist(target,{start:time+ring*110,n:3,spread:ring*.9});
        }
        area.forEach(p=>iceShards(p,{start:time+150,n:6}));
        quake(.14,380);
        return 220;
      }
      // La trampa viaja por el suelo en media elipse (grieta de escarcha) y se asienta con un cerco de púas pequeñas.
      const land=frostCrack(from,target,{start:time+bowRelease.toss});
      if(!reduced)for(let i=0;i<6;i++){const a=i/6*Math.PI*2;spike(new T.Vector3(target.x+Math.cos(a)*.28,0,target.z+Math.sin(a)*.28),'#bff0ff',{start:land+i*15,h:.32,w:.1,dur:420,tilt:Math.cos(a)*.3});}
      sparks(target,frost,{start:land,n:10,high:.35});
      return hold(time,land);
    },
    'Expansión de dominio':({from,time})=>{
      // Su dominio se extiende: escarcha y gas recorren el suelo a su alrededor y motas de hielo y veneno suben en espiral.
      const light=takeFxLight('#9fe8c8',4);
      flash(light,from,{start:time+150,power:26,dur:1000,y:.6});
      frostPatch(from,{start:time+150,size:3,dur:1500,opacity:.35});
      if(!reduced)for(let i=0;i<6;i++){const a=i/6*Math.PI*2+.5;
        toxicGas(new T.Vector3(from.x+Math.cos(a)*1.2,0,from.z+Math.sin(a)*1.2),{start:time+200+i*40,n:1,size:.55,dur:900,rise:.15});}
      motes(from,{start:time+120,n:18,colors:['#8cff5a','#bff4ff','#e8fbff'],radius:1,high:1.2,dur:1000});
      coldMist(from,{start:time+200,n:5,spread:1.2});
      return 0;
    },
    'Contagio':({from,target,time})=>{
      // Revienta en una gran nube y el gas se extiende por el suelo en todas direcciones (hasta 2 casillas).
      const {land,light}=poisonArrow(from,target,{start:time+bowRelease.draw,size:1.15});
      poisonImpact(target,{start:land,size:1.3,light,power:35});
      toxicGas(target,{start:land+60,n:14,size:2.1,dur:1600,rise:.25});
      if(!reduced)for(let i=0;i<8;i++){const a=i/8*Math.PI*2;
        for(let k=1;k<=3;k++){const q=new T.Vector3(target.x+Math.cos(a)*k*.65,0,target.z+Math.sin(a)*k*.65);
          toxicGas(q,{start:land+80+k*90,n:1,size:.6,dur:900,rise:.15});}}
      bubbles(target,{start:land+200,n:10,spread:1});
      later(land,()=>quake(.07));
      return hold(time,land);
    },
    'Trampita':({from,target,time,event})=>{
      if(event.trigger){
        // Salta: pinchos de hierro, reventón de gas y salpicadura.
        for(let i=0;i<5;i++)spike(new T.Vector3(target.x+(Math.random()-.5)*.5,0,target.z+(Math.random()-.5)*.5),'#c8cdd5',{start:time,h:.4,w:.1,dur:380});
        const light=takeFxLight('#8cff5a',3.5);
        poisonImpact(target,{start:time+40,size:.9,light,power:28});
        quake(.05,200);
        return 150;
      }
      // Se lanza en arco y queda en el suelo soltando un hilo de gas y burbujas.
      const land=arrowFlight(from,target,{start:time+bowRelease.toss,speed:.045,arc:1,tip:'#6a8a2a'});
      splash(target,{start:land,n:6,spread:.4,high:.3,y:.15});
      toxicGas(target,{start:land+60,n:3,size:.5,dur:900,rise:.2});
      bubbles(target,{start:land+100,n:4,spread:.2});
      return hold(time,land);
    },
    'Detonación':({from,area,time})=>{
      // La presa revienta: explosión en ella y llamaradas solo sobre sus aliados alcanzados (a 2 casillas o menos).
      // Antes ardían todas las casillas del radio y parecía que el héroe de al lado también recibía el golpe.
      const light=takeFxLight();
      flash(light,from,{start:time,power:85,dur:750});
      fireBurst(from,{start:time,scale:.8,smoke:6,dur:600});
      embers(from,{start:time,n:22,spread:1.8,high:1.3});
      for(const p of area){
        const d=Math.abs(p.x-from.x)+Math.abs(p.z-from.z);if(d<.5)continue;
        fireBurst(p,{start:time+d*90,scale:d<1.5?.45:.32,smoke:d>=1.5?1:0,dur:460});
      }
      quake(.16,320);
      return 120;
    },
    'Flecha Explosiva':({from,target,area,time})=>{
      // Sube y cae ardiendo; al tocar el suelo, gran explosión que se abre por todo el círculo, lluvia de brasas y humo.
      const {land,light}=fireArrow(from,target,{start:time+bowRelease.sky,speed:.04,arc:2.6,size:1.15,flame:.16});
      flash(light,target,{start:land,power:95,dur:800});
      fireBurst(target,{start:land,scale:.95,smoke:8,dur:640});
      area.forEach(p=>{const d=p.distanceTo(target);if(d>.1)fireBurst(p,{start:land+d*70,scale:.5-Math.min(.15,d*.05),smoke:2,dur:520});});
      embers(target,{start:land,n:30,spread:2,high:1.7});
      later(land,()=>quake(.2,460));
      return hold(time,land);
    },
    'Flecha Rastreadora':({from,target,time})=>{
      // Vuela en curva buscando a la presa y la deja marcada con un círculo de llamas que gira y se apaga.
      const {land,light}=fireArrow(from,target,{start:time+bowRelease.draw,speed:.04,curve:1.4,flame:.13});
      flash(light,target,{start:land,power:35,dur:500});
      fireBurst(target,{start:land,scale:.35,smoke:2,dur:420});
      if(!reduced)for(let i=0;i<10;i++){
        const a0=i/10*Math.PI*2;
        puff(target.x,.12,target.z,'#ff8a2a',.22,{start:land+120,dur:1300,update:(u,_n,s,m)=>{
          const a=a0+u*4,r=.5-.12*Math.min(1,u*4);s.position.set(target.x+Math.cos(a)*r,.12+.05*Math.sin(u*20+i),target.z+Math.sin(a)*r);
          s.scale.setScalar(.22*(1+.3*Math.sin(u*30+i)));m.color.setRGB(1,.45+.2*Math.sin(u*25+i),.12);m.opacity=.85*(u<.7?1:1-(u-.7)/.3);}});
      }
      later(land,()=>quake(.06));
      return hold(time,land);
    },
    'Furia':({from,time})=>{
      // Alza la lanza y arde: llamarada a sus pies, remolino de fuego que sube y brasas.
      const t0=time+RAISE;
      const light=takeFxLight('#ff8a3a',5);flash(light,from,{start:t0,power:45,dur:900,y:.9});
      fireBurst(from,{start:t0,scale:.5,smoke:4});
      for(let i=0;i<(reduced?4:14);i++){const a0=i/14*Math.PI*2,s0=.28+Math.random()*.12;
        puff(from.x,.1,from.z,i%3?'#ff7a2e':'#ffd36b',s0,{start:t0+i*18,dur:700,update:(u,_n,s,m)=>{const a=a0+u*5,r=.45*(1-u*.5);
          s.position.set(from.x+Math.cos(a)*r,.1+u*1.6,from.z+Math.sin(a)*r);s.scale.setScalar(s0*(1-u*.6));m.opacity=.9*Math.sin(u*Math.PI);}});}
      embers(from,{start:t0+80,n:16,spread:.8,high:1.6});
      later(t0,()=>quake(.05,240));
      return 0;
    },
  };
  /** Pose de la Valkyria según la habilidad. */
  const spearPoses={'Estocada':'thrust','Punzón':'thrust','Lanza abisal':'thrust','Balestra':'thrust','Lanza cargada':'throw',
    'Liberación':'slam','Abrir las aguas':'slam','Lanza del lago':'slam','Barrido':'sweep','Eclipse':'raise','Furia':'raise',
    'En guardia!':'guard','Salto valiente':'leap','Carga heroica':'charge','Pies ligeros':'hop'};
  /** Poses del Arquero: tensar y soltar (directa), al cielo (en parábola), lanzar trampa y concentrarse. */
  const bowPoses={'Flecha helada':'draw','Flecha Flamígera':'draw','Detonadora':'draw','Flecha Repelente':'draw','Flecha venenosa':'draw',
    'Dardo pestilente':'draw','Ramo helado':'draw','Contagio':'draw','Flecha Rastreadora':'draw',
    'Congelación prematura':'sky','Flecha Explosiva':'sky','Tramposa':'toss','Trampita':'toss','Ojo de águila':'focus','Expansión de dominio':'focus'};
  /** Momento (ms) en que suelta la cuerda en cada pose. */
  const baseRelease={draw:360,sky:400,toss:230,focus:260};
  // El Arquero GLB (glbmodels.js) trae sus propios tiempos de suelta (model.release); se elige en cada evento.
  let bowRelease=baseRelease;
  /** Poses del Ninja de Meshy (glbmodels.js, meshyNinja): combo de tajos, puñalada, tajo fuerte, giro, lanzar, bomba de
   *  humo, arrodillarse y arrancada. */
  const ninjaPoses={'Viscerar':'combo','Huida magistral':'combo','Desarme':'combo','Dagazo':'stab','Golpe de gracia':'stab',
    'Golpe mortal':'heavy','Raikiri':'heavy','Danza de las hojas':'spin','Shuriken':'throw','Kunai voltaico':'throw',
    'Bomba de humo':'bomb','Concentración':'kneel','Capa de invisibilidad':'kneel','Paso Kinkou':'dash','Impacto Trueno':'dash'};
  /** Poses del Mago de Meshy (glbmodels.js, meshyMage): rayo con un brazo, empujar, alzar y descargar, tormenta y carga (gather). */
  const magePoses={'Témpano':'bolt','Chispa':'bolt','Llamilla':'bolt','Misil mágico':'bolt','Escarcha':'wave',
    'Glaciación':'burst','Tierra quemada':'burst','Trueno':'skycast','Meteorito':'skycast','Rayo en cadena':'chain','Bola de fuego':'hurl',
    'Invierno gélido':'storm','Tormenta':'storm','Carga mágica':'gather'};
  const poseLength={shout:1500,draw:620,sky:680,toss:460,focus:760,thrust:480,throw:560,slam:620,sweep:560,raise:820,guard:760,hop:420,
    combo:480,stab:520,heavy:560,spin:700,bomb:460,kneel:800,dash:420,bolt:620,wave:760,area:620,storm:820,gather:760,skycast:700,burst:760,hurl:620,chain:560};
  /** Qué animación hace el que actúa, según el efecto y quién es. */
  function actionFor(unit,effect){
    if(['heal','cleanse'].includes(effect))return 'support';
    if(effect==='push'||effect==='pull')return effect;
    if(unit?.boss&&effect!=='slash')return 'cast';                   // poderes de jefe: invocar, aullar, nova
    if(effect==='dash'||effect==='swap'||effect==='leap')return 'dash';
    if(effect==='lunge'||effect==='charge')return 'melee';
    if(effect==='arrow')return 'shoot';
    if(effect==='slash')return 'melee';
    if(unit?.classId==='tirador')return 'shoot';
    if(unit?.classId==='guardia'||unit?.classId==='sombra')return 'melee';
    if(unit?.enemy&&!unit.boss&&(unit.range||1)<=1)return 'melee';
    return 'cast';
  }
  /** Momento (ms desde ahora) en que la última acción suelta su golpe o proyectil: el cliente lanza ahí su sonido de disparo. */
  let releaseAt=0;
  function impact(event){
    releaseAt=0;
    if(!active)return;
    const palette={heal:'#9bf2a5',cleanse:'#fff2ba',blast:'#ff884b',slow:'#9be8ff',venom:'#b9e574',expose:'#d9a3ff',
      arcane:'#bfb4ff',arrow:'#f6d18b',push:'#faf1a9',slash:'#ffdaa8',dash:'#bc91ee',poison:'#b9e574',glyph:'#ff8e66',burn:'#ff7a2e'};
    const color=palette[event.effect||event.kind]||'#f4c18e';
    let time=performance.now();
    const target=logical(state,event.pos);
    if(event.kind!=='spell'){
      const victim=event.unit&&models.get(event.unit);
      if(victim&&event.amount>0&&['damage','glyph','poison','trap','burn'].includes(event.kind)){
        const from=event.from!==undefined?logical(state,event.from):null;
        victim.hurt={start:time,dx:from?victim.root.position.x-from.x:0,dz:from?victim.root.position.z-from.z:0,crit:!!event.critical};
        if(state.units.find(u=>u.id===event.unit)?.hp<=0&&!victim.dying)victim.deathAt=time+240;
      }
      if(event.kind==='glyph'||event.kind==='poison'||event.kind==='burn'){
        const pulse=piece(transient,'disc',color,target.x,.045,target.z,.45,.025,.45,true);
        effects.push({mesh:pulse,start:time,duration:330,pop:true});
      }
      return;
    }
    const from=logical(state,event.from);
    const travel=from.distanceTo(target);
    // Invocación: la criatura sale del suelo entre polvo y la cola espera a que se vea antes de seguir.
    if(event.summoned){
      const minion=models.get(event.summoned);
      if(minion?.appearAt===Infinity)minion.appearAt=time+180;
      smokeBurst(target,{start:time,n:8,size:.8,dur:900,colors:['#4a4038','#6b5e50','#2f2924'],rise:.5});
      later(time+180,()=>quake(.03,140));
      return 650;
    }
    const model=models.get(event.actor);
    if(model&&!event.trigger){
      model.strike=time;
      // El Ninja solo tiene poses propias con el modelo de Meshy (model.release las trae); el procedural usa melee/dash.
      // Lo mismo con el Mago (magePoses): el procedural sigue con su pose 'cast'.
      const ninja=model.unit.classId==='sombra'&&ninjaPoses[event.name]||model.unit.classId==='mago'&&magePoses[event.name];
      // Rey Osario: el Grito de huesos usa su clip de grito (shout).
      const pose=model.unit.look==='skeletonking'&&event.name==='Grito de huesos'&&'shout'||
        model.unit.classId==='guardia'&&spearPoses[event.name]||model.unit.classId==='tirador'&&bowPoses[event.name]||
        (ninja&&model.release?.[ninja]!=null?ninja:null);
      model.action={type:pose||actionFor(model.unit,event.effect),start:time,
        dur:pose==='charge'?260+travel*80:pose==='leap'?LEAP+200:pose?poseLength[pose]:null};
      if(travel>.01)model.root.rotation.y=Math.atan2(target.x-from.x,target.z-from.z);
    }
    bowRelease=model?.release?{...baseRelease,...model.release}:baseRelease;
    if(event.name&&skillFx[event.name]){
      // Suelta: el arco según su pose (tensar, al cielo, lanzar), el Mago a los M_CAST; los golpes cuerpo a cuerpo, al empezar.
      const cls=model?.unit?.classId,bp=cls==='tirador'&&bowPoses[event.name];
      releaseAt=event.trigger?0:bp&&bowRelease[bp]!=null?bowRelease[bp]:cls==='mago'?M_CAST:0;
      // Devuelve cuánto esperar antes de mostrar el daño (p. ej., hasta que la flecha llega).
      return skillFx[event.name]({from,target,area:(event.area||[event.pos]).map(pos=>logical(state,pos)),time,travel,event})||0;
    }
    // Preparación: el golpe o el conjuro sale en el momento en que la animación descarga (el golpe del clip de ataque
    // en los modelos de Meshy, p. ej. el palazo del Sepulturero; ~0,25 s en los de piezas). Hasta entonces no hay
    // destellos, proyectil ni daño: antes el número salía mientras el bicho aún echaba el brazo atrás.
    const act=model&&!event.trigger?model.action?.type:null;
    const strikeWait=!act?0:act==='melee'?model.release?.melee||220:act==='cast'||act==='shoot'||act==='push'||act==='pull'?model.release?.[act]??model.release?.cast??260:0;
    if(strikeWait)time+=strikeWait;
    releaseAt=strikeWait;
    const ranged=travel>1.1&&!['heal','cleanse','dash','slash'].includes(event.effect);
    // Proyectil visible: más lento, con halo y estela, del color de su elemento. El daño espera a que llegue.
    // Las flechas vuelan más rápido que los orbes mágicos (antes tardaban hasta 0,8 s en llegar).
    const flight=!ranged?65:event.effect==='arrow'?Math.min(520,180+travel*45):Math.min(800,280+travel*75);
    if(ranged){
      const elementColor={fire:'#ff7a2e',ice:'#8fe3ff',lightning:'#ffe45c',chaos:'#9be05a',magic:'#c9a6ff'}[event.element];
      const tint=elementColor||color;
      const actorUnit=state.units.find(u=>u.id===event.actor);
      const lift=actorUnit&&['skull','bat','oracle','umbralking','voideye','arcwraith'].includes(actorUnit.look)?.35:0;
      const arrow=event.effect==='arrow';
      const shot=piece(transient,arrow?'cone':'orb',tint,from.x,.68+lift,from.z,arrow?.12:.27,arrow?.42:.27,arrow?.12:.27,true);
      const halo=arrow?null:piece(shot,'orb',tint,0,0,0,1.9,1.9,1.9,true);
      if(halo){halo.material=halo.material.clone();halo.material.transparent=true;halo.material.opacity=.35;halo.material.depthWrite=false;}
      effects.push({mesh:shot,start:time,duration:flight,source:from,target,shape:event.effect,lift,trail:tint,lastTrail:0});
    }
    const area=event.area||[event.pos];
    for(const [i,pos] of area.entries()){
      const p=logical(state,pos);
      const start=time+flight+i*34;
      const ring=piece(transient,'ring',color,p.x,.064,p.z,.44,.44,.44,true);
      ring.rotation.x=-Math.PI/2;
      ring.visible=false;
      effects.push({mesh:ring,start,duration:405,ring:true});
      const count=reduced?3:event.effect==='blast'?9:6;
      for(let j=0;j<count;j++){
        const angle=j/count*Math.PI*2;
        const spark=piece(transient,'gem',j%3===0?'#fff5d4':color,p.x,.15,p.z,.087,.125,.087,true);
        spark.visible=false;
        effects.push({mesh:spark,start:start+(j%3)*18,duration:295+(j%3)*65,
          burst:true,origin:p,angle,wide:event.effect==='blast'?.58:.31,high:['heal','cleanse'].includes(event.effect)?.85:.57});
      }
    }
    return strikeWait+(ranged?flight:0);
  }
  let firstShown=false,loading=null,waitFrames=0;
  function draw(now){
    if(!active)return;
    if(waitFrames>0){waitFrames--;frame=requestAnimationFrame(draw);return;}
    // Tras el primer dibujado (el que compila), se quita el cartel con un fundido.
    if(loading&&loading.dataset.drawn){const el=loading;loading=null;el.classList.add('done');setTimeout(()=>el.remove(),500);}
    else if(loading)loading.dataset.drawn='1';
    const delta=previousFrame?Math.min(45,Math.max(0,now-previousFrame)):0;
    previousFrame=now;
    clock.value=now/1000;
    if(zoomTarget!==magnification)stepZoom(reduced?1:delta/1000);
    if(!reduced)for(const sheet of smokeGroup.children){sheet.position.y=sheet.userData.base+Math.sin(now*.0011+sheet.userData.phase)*.04;sheet.rotation.z+=sheet.userData.spin*16;sheet.material.opacity=.16*(.85+.15*Math.sin(now*.0016+sheet.userData.phase));}
    for(const piece of scorchGroup.children){const d=piece.userData;
      if(d.kind==='cracks')piece.material.opacity=.45+.3*Math.sin(now*.004+d.phase);
      else if(d.kind==='flame'){const t=reduced?.4:((now*.0012+d.phase)%1);piece.position.set(d.x+Math.sin(t*9+d.phase*6)*.04,.1+t*.55,d.z);
        piece.scale.setScalar(.38*(1-t)+.08);piece.material.opacity=.85*Math.sin(t*Math.PI);}}
    if(!reduced)for(const [i,mark] of snareGroup.children.entries()){mark.rotation.y=now*.0006+i;const k=1+.06*Math.sin(now*.004+i);mark.scale.set(k,1,k);}
    for(const [index,light] of torchLights.entries()){
      light.intensity=reduced?14:12.5+Math.sin(now*.011+index*2.1)*1.6+Math.sin(now*.027+index)*1.1;
    }
    for(const veil of fogVeils){                      // niebla baja que se mece despacio
      const {x,z,phase,k=1}=veil.userData;
      veil.position.x=x+Math.sin(now*.00012+phase)*.6;veil.position.z=z+Math.cos(now*.0001+phase)*.4;
      veil.material.opacity=k*(reduced?.28:.26+Math.sin(now*.0004+phase)*.08);
    }
    for(const puff of [...gasPuffs,...rotGroup.children]){
      // Cada voluta sube despacio, se ensancha y se desvanece; luego vuelve a nacer en la rejilla.
      // Va siempre, también con «reducir movimiento»: es lento y es lo que avisa de la trampa.
      const {x,z,phase,angle,spin}=puff.userData;
      const t=(now*.00032+phase)%1;
      const drift=.05+t*.22;
      puff.position.set(x+Math.cos(angle+t*2.6)*drift,.08+t*.85,z+Math.sin(angle+t*2.6)*drift);
      puff.scale.setScalar(.14+t*.36);
      puff.material.rotation=angle+t*spin*3;
      puff.material.opacity=Math.min(1,t*5)*(1-t)*.5;
    }
    for(const mark of trapMarks){
      // Aro que late despacio; el brillo del gas respira más fuerte, como si burbujeara.
      if(mark.spikes){
        // Estacas: cada ~2,6 s se esconden en la tierra y vuelven a salir de golpe.
        const c=((now*.00038+mark.phase)%1);
        const down=c<.55?0:c<.75?(c-.55)/.2:c<.8?1:Math.max(0,1-(c-.8)/.035);
        if(mark.group){mark.group.position.y=-.36*down;continue;}
        const k=1-.85*down,{attr,cut,tips}=mark;
        if(mark.k!==k){mark.k=k;for(let j=0;j<tips.length;j+=2)attr.setY(tips[j],cut+(tips[j+1]-cut)*k);attr.needsUpdate=true;}
        continue;
      }
      const k=.5+.5*Math.sin(now*(mark.gas?.0032:.0024)+mark.phase);
      if(mark.glow){mark.mesh.material.opacity=.18+.32*k;mark.mesh.scale.setScalar(.85+.2*k);}
      else{mark.mesh.material.opacity=(mark.gas?.3:.5)+.4*k;mark.mesh.scale.setScalar(.95+.08*k);}
    }
    for(const [index,flame] of torches.entries()){
      const t=reduced?0:now*.007+index;
      flame.scale.y=.34+Math.sin(t)*.065;
      flame.rotation.y=t*.45;
    }
    const heroSpots=[...models.values()].filter(m=>!m.unit.enemy&&m.unit.hp>0).map(m=>m.root.position);
    for(const [id,model] of models){
      // Aparición retrasada (limos pequeños): ocultos hasta appearAt y luego crecen de golpe.
      if(model.appearAt){
        const k=(now-model.appearAt)/260;
        if(k<0)continue;
        if(!model.root.visible){model.root.visible=true;model.shadow.visible=true;model.label.style.visibility='';}
        model.root.scale.setScalar(k>=1?1:.2+.8*Math.sin(Math.min(1,k)*Math.PI*.6)/Math.sin(Math.PI*.6));
        if(k>=1)model.appearAt=0;
      }
      const walk=steps.get(id);
      // Los enemigos miran siempre hacia el héroe vivo más cercano (salvo al caminar o atacar).
      if(model.unit.enemy&&!walk&&heroSpots.length&&now-(model.strike??-10000)>350){
        const p=model.root.position;
        const target=heroSpots.reduce((a,b)=>a.distanceToSquared(p)<=b.distanceToSquared(p)?a:b);
        const desired=Math.atan2(target.x-p.x,target.z-p.z);
        let diff=desired-model.root.rotation.y;
        diff=Math.atan2(Math.sin(diff),Math.cos(diff));
        model.root.rotation.y+=reduced?diff:diff*Math.min(1,delta*.012);
      }
      let gait=0;
      if(walk){
        if(walk.first)walk.first=false;
        else walk.elapsed+=delta;
        const t=walk.elapsed/(walk.speed||(id.startsWith('enemy')?135:reduced?145:225));
        const i=Math.min(walk.points.length-2,Math.floor(t));
        const a=walk.points[i],b=walk.points[i+1];
        model.root.position.lerpVectors(a,b,ease(clamp(t-i,0,1)));
        if(walk.arc){model.root.position.y=Math.sin(clamp(t,0,1)*Math.PI)*walk.arc;}
        else if(!walk.keepFacing)model.root.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
        gait=walk.speed?0:Math.sin(t*Math.PI*2);
        if(walk.trail&&!reduced&&now-(walk.lastTrail||0)>22){
          walk.lastTrail=now;const q=model.root.position;
          const sp=glowPiece('gem',walk.trail[Math.floor(Math.random()*walk.trail.length)],q.x+(Math.random()-.5)*.2,q.y+.15+Math.random()*.4,q.z+(Math.random()-.5)*.2,.11,.11,.11,.85);
          add(sp,now,300,u=>{sp.scale.setScalar(.11*(1-u));sp.material.opacity=.85*(1-u);});
        }
        if(t>=walk.points.length-1){if(walk.arc)model.root.position.y=0;steps.delete(id);walk.resolve();}
      }
      const strike=Math.max(0,1-(now-(model.strike??-10000))/285);
      let swing=Math.sin(strike*Math.PI);
      const act=model.action,actDur=act?.dur||{melee:460,shoot:560,cast:620,support:640,push:420,pull:460,dash:300}[act?.type]||400;
      const at=act?(now-act.start)/actDur:2;
      if(at<1){
        // Anticipación (hacia atrás) y golpe: la curva se pasa a la animación propia del modelo.
        swing=act.type==='melee'?(at<.35?-.45*Math.sin(at/.35*Math.PI/2):Math.sin((at-.35)/.65*Math.PI)):
          act.type==='pull'?(at<.5?Math.sin(at*2*Math.PI/2):Math.cos((at-.5)*2*Math.PI/2)*(1-at)*2-.3*(at-.5)):Math.sin(at*Math.PI)*.8;
      }else if(act)model.action=null;
      // Las animaciones de reposo se mantienen siempre (son suaves), incluso con movimiento reducido.
      const breath=Math.sin(now*.0028+model.phase);
      if(model.animate){
        model.animate(now/1000,{gait,swing,walking:!!walk,reduced:false,phase:model.phase,hurt:!!model.hurt,crit:!!model.hurt?.crit,dying:!!model.dying,action:at<1?act:null});
      }else{
        const t=now/1000+model.phase;
        const idle=walk?0:1;
        model.figure.position.y=Math.abs(gait)*.055+breath*.035*idle;
        model.figure.scale.y=model.figure.scale.x*(1+breath*.018*idle);
        model.figure.rotation.z=walk?gait*.055:breath*.04;
        // Mira a su alrededor de vez en cuando.
        model.figure.rotation.y=idle*Math.sin(t*.45)*Math.max(0,Math.sin(t*.21))*.35;
        model.arms[0].rotation.x=gait*.36+breath*.16*idle;
        model.arms[0].rotation.z=idle*(.06+Math.sin(t*1.1)*.04);
        model.arms[1].rotation.x=-gait*.36-swing*.97-(breath*.14+.12)*idle;
        model.arms[1].rotation.z=-idle*(.06+Math.sin(t*1.3)*.04);
        model.legs[0].rotation.x=-gait*.43;
        model.legs[1].rotation.x=gait*.43;
      }
      actionLayer(model,now,at<1?act.type:null,at,walk);
      if(model.ring.visible&&!reduced){
        model.ring.rotation.y=now*.0012;
        const s=1+Math.sin(now*.005)*.05;
        model.ring.scale.set(1.22*s,1.39,1.36*s);
      }
      // Quemadura: lenguas de fuego que parpadean alrededor del cuerpo y ascuas que suben.
      const burning=!!model.unit.effects?.burn&&model.unit.hp>0;
      if(burning&&!model.flames){
        model.flames=new T.Group();
        const tongues=[];
        for(let i=0;i<6;i++){
          const a=i/6*Math.PI*2,r=.2+(i%2)*.07;
          const outer=piece(model.flames,'cone',i%2?'#ff5a1f':'#ff8a2e',Math.sin(a)*r,.18,Math.cos(a)*r,.13,.38,.13,true);
          const inner=piece(model.flames,'cone','#ffd36b',Math.sin(a)*r*.8,.13,Math.cos(a)*r*.8,.07,.22,.07,true);
          tongues.push({outer,inner,seed:i*1.7});
        }
        model.flames.userData.tongues=tongues;
        model.root.add(model.flames);
      }
      if(model.flames){
        model.flames.visible=burning;
        if(burning){
          for(const t of model.flames.userData.tongues){
            // Se anima también con «reducir movimiento» (como las trampas): quieto no se leía como fuego.
            // Las lenguas no giran: crecen y menguan a saltos y se mecen un poco de lado, como una llama.
            const f=.75+.35*Math.abs(Math.sin(now*.013+t.seed))+.15*Math.sin(now*.031+t.seed*3);
            const sway=.12*Math.sin(now*.009+t.seed*2);
            t.outer.scale.set(.13,.38*f,.13);t.outer.position.y=.18*f;t.outer.rotation.z=sway;
            t.inner.scale.set(.07,.22*f,.07);t.inner.position.y=.12*f;t.inner.rotation.z=sway*1.3;
          }
          if(now-(model.lastEmber||0)>110){
            model.lastEmber=now;
            const p=model.root.position,a=Math.random()*Math.PI*2;
            const ember=piece(transient,'gem',Math.random()<.5?'#ffb347':'#ff6a2a',p.x+Math.sin(a)*.25,.35,p.z+Math.cos(a)*.25,.06,.06,.06,true);
            effects.push({mesh:ember,start:now,duration:700,ember:true,size:.06});
          }
        }
      }
      model.shadow.position.x=model.root.position.x;
      model.shadow.position.z=model.root.position.z;
      const pos=projected(model.root.position.x,model.head+.15+model.figure.position.y,model.root.position.z);
      model.label.style.transform='translate('+pos.x+'px,'+pos.y+'px) translate(-50%,-100%)';
      if(model.fx.firstChild)model.fx.style.transform='translate('+pos.x+'px,'+(pos.y-(plates?model.label.offsetHeight+3:-2))+'px) translate(-50%,-100%)';
    }
    for(let i=effects.length-1;i>=0;i--){
      const fx=effects[i];
      const t=(now-fx.start)/fx.duration;
      if(t<0)continue;
      if(t>=1){transient.remove(fx.mesh);fx.end?.();effects.splice(i,1);continue;}
      fx.mesh.visible=true;
      if(fx.update){fx.update(t,now);continue;}
      if(fx.burst){
        const spread=fx.wide*Math.sin(t*Math.PI*.62);
        fx.mesh.position.set(fx.origin.x+Math.cos(fx.angle)*spread,.1+Math.sin(t*Math.PI)*fx.high,fx.origin.z+Math.sin(fx.angle)*spread);
        fx.mesh.scale.setScalar(.12*(1-t*.88));
        fx.mesh.rotation.y=t*5;
      }else if(fx.ring){
        fx.mesh.scale.setScalar(.25+Math.sin(t*Math.PI*.76)*.86);
        fx.mesh.position.y=.04+t*.08;
      }else if(fx.ember){
        fx.mesh.position.y+=.012;
        fx.mesh.scale.setScalar(fx.size*(1-t));
      }else if(fx.fade){
        fx.mesh.scale.setScalar(fx.size*(1-t));
        fx.mesh.position.y-=.002;
      }else if(fx.pop){
        fx.mesh.scale.x=fx.mesh.scale.z=.36+t*.55;
        fx.mesh.position.y=.04+t*.045;
      }else{
        fx.mesh.position.lerpVectors(fx.source,fx.target,t);
        fx.mesh.position.y=.56+(fx.lift||0)*(1-t)+Math.sin(t*Math.PI)*.42;
        // Estela: chispas que se quedan atrás y se apagan.
        if(fx.trail&&now-fx.lastTrail>26&&!reduced){
          fx.lastTrail=now;
          const p=fx.mesh.position;
          const spark=piece(transient,'gem',fx.trail,p.x,p.y,p.z,.13,.13,.13,true);
          effects.push({mesh:spark,start:now,duration:300,fade:true,size:.13});
        }
        if(fx.shape==='arrow'){
          fx.mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),fx.target.clone().sub(fx.source).normalize());
          fx.mesh.scale.y=.48;
        }else fx.mesh.rotation.y=t*7;
      }
    }
    let shook=null;
    if(shake){
      const k=(now-shake.start)/shake.ms;
      if(k>=1)shake=null;
      else{const a=shake.power*(1-k);shook=camera.position.clone();camera.position.x+=(Math.random()-.5)*a;camera.position.y+=(Math.random()-.5)*a;}
    }
    // Luces de los héroes: siguen a cada héroe vivo; las que sobran, apagadas.
    if(heroLamps.length){
      let n=0;
      for(const model of models.values()){
        if(n>=heroLamps.length||model.unit.enemy||model.dying)continue;
        const lamp=heroLamps[n++];lamp.intensity=1.6;
        lamp.position.set(0,1.9,.25).applyMatrix4(model.root.matrixWorld);
      }
      for(;n<heroLamps.length;n++)heroLamps[n].intensity=0;
    }
    renderer.setRenderTarget(pixels);
    renderer.render(scene,camera);
    if(shook)camera.position.copy(shook);
    renderer.setRenderTarget(null);
    renderer.render(screen,screenCamera);
    frame=requestAnimationFrame(draw);
  }
  /** Punto del suelo bajo el ratón (o el centro de la vista). */
  function groundAt(event){
    const rect=mount.getBoundingClientRect();
    mouse.set(event?(event.clientX-rect.left)/rect.width*2-1:0,event?1-(event.clientY-rect.top)/rect.height*2:0);
    ray.setFromCamera(mouse,camera);
    return ray.ray.intersectPlane(plane,world)?{x:world.x,z:world.z}:null;
  }
  /** Zoom hacia el punto que señala el ratón (suave: ver stepZoom). El punto se queda quieto bajo el puntero. */
  function zoom(delta,event=null){
    if(!state)return;
    // Paso proporcional (cada rueda acerca un % del zoom actual). El tope de acercamiento crece con el tamaño
    // del mapa: en un mapa grande se puede llegar a ver unas 5 casillas de ancho.
    const most=Math.max(2.6,Math.max(state.width,state.height)/5);
    zoomTarget=clamp(zoomTarget*(1+delta*1.4),.6,most);
    zoomFocus=event?{clientX:event.clientX,clientY:event.clientY}:null;
  }
  /** Un paso del zoom suave hacia zoomTarget (en cada fotograma). */
  function stepZoom(dt){
    if(Math.abs(zoomTarget-magnification)<.0005){magnification=zoomTarget;return;}
    const before=groundAt(zoomFocus);
    magnification+=(zoomTarget-magnification)*(1-Math.exp(-dt*14));
    fit();
    const after=groundAt(zoomFocus);
    if(before&&after){pan.x+=before.x-after.x;pan.z+=before.z-after.z;fit();}
  }
  return {warm,show,sync,anchor,highlight,move,impact,zoom,get releaseAt(){return releaseAt;},setPlates(on){plates=!!on;},setStatusRenderer(fn){statusRenderer=fn;for(const m of models.values())m.fxSig='';},setHpOffset(fn){hpOffset=fn;},refreshHp(){for(const m of models.values())if(m.unit)paintHp(m,m.unit);},resetHover(){hover=null;},get active(){return active;},
    set aiming(value){groundOnly=!!value;}};
}

