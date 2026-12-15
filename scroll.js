// Scroll suave con inercia (como en Mac) para la rueda del ratón, igual en Firefox, Chrome y Edge.
// Cada giro de rueda no salta: mueve un destino, y la lista se desliza hasta él frenando poco a poco.
// Los trackpads ya traen su propia inercia, así que se dejan como están, igual que el zoom del tablero
// (que se queda con su rueda). No mira «prefers-reduced-motion» a propósito: el usuario juega en un Windows con las
// animaciones apagadas (por eso el navegador baja a saltos) y pidió expresamente el scroll suave.

/** Tiempo (ms) que marca la frenada: con 110, un giro se asienta en algo menos de medio segundo. */
const GLIDE=110;
/** Durante este rato la rueda sigue en la misma lista aunque llegue al final, para no arrastrar lo de detrás. */
const LATCH=220;

/** ¿Es una rueda de ratón? Va a saltos grandes; un trackpad manda muchos pasos pequeños. */
export function isMouseWheel(event){
  if(event.deltaMode!==0)return true;                       // Firefox: por líneas (o páginas)
  const notch=Math.abs(event.wheelDeltaY||0);
  return Math.abs(event.deltaY)>=50&&notch>=120&&notch%120===0;
}
/** Recorrido en píxeles de un giro de rueda. */
export function wheelPixels(event,page){
  return event.deltaY*(event.deltaMode===1?34:event.deltaMode===2?page*.9:1);
}
/** Posición tras dt ms deslizándose hacia el destino: rápido al principio y frenando al final. */
export const glide=(from,to,dt)=>to+(from-to)*Math.exp(-dt/GLIDE);

const root=()=>document.scrollingElement||document.documentElement;
const limit=node=>node.scrollHeight-node.clientHeight;
function scrolls(node){
  if(limit(node)<=1)return false;
  return node===root()||/auto|scroll/.test(getComputedStyle(node).overflowY);
}
/** Lo que se mueve bajo el ratón: la primera lista con sitio en esa dirección, sin salir de la ventana abierta. */
function scrollerFor(start,direction){
  for(let node=start;node;node=node.parentElement){
    if(scrolls(node)&&(direction<0?node.scrollTop>0:node.scrollTop<limit(node)-1))return node;
    if(node.tagName==='DIALOG')return null;
  }
  return null;
}

export function setupSmoothScroll(){
  let node=null,at=0,to=0,set=0,last=0,wheelAt=-1e9,frame=0;
  const stop=()=>{cancelAnimationFrame(frame);frame=0;};
  const step=now=>{
    // Si algo más la mueve (barra, teclado) o la lista se vuelve a dibujar, se suelta.
    if(!node.isConnected||Math.abs(node.scrollTop-set)>2){stop();return;}
    at=glide(at,to,Math.min(50,Math.max(1,now-last)));last=now;
    if(Math.abs(to-at)<.5)at=to;
    node.scrollTop=at;set=node.scrollTop;
    frame=at===to?0:requestAnimationFrame(step);
  };
  addEventListener('wheel',event=>{
    if(event.defaultPrevented||event.ctrlKey||event.shiftKey||!event.deltaY||!isMouseWheel(event))return;
    if(event.target.closest?.('select,textarea,input[type=number]'))return;
    const now=performance.now(),held=node?.isConnected&&node.contains(event.target)&&now-wheelAt<LATCH;
    const next=held?node:scrollerFor(event.target,event.deltaY);
    if(!next){if(event.target.closest?.('dialog'))event.preventDefault();return;}
    event.preventDefault();
    wheelAt=now;
    if(next!==node||!frame){stop();node=next;at=to=set=node.scrollTop;last=now;}
    to=Math.max(0,Math.min(limit(node),to+wheelPixels(event,node.clientHeight)));
    if(!frame&&to!==at)frame=requestAnimationFrame(step);
  },{passive:false});
}
