# Captura con Playwright (ver tools/capture/README.md). Guarda en /home/claude/shots.
import os; os.makedirs('/home/claude/shots/g',exist_ok=True)
import os
import asyncio,json,sys,urllib.request
from playwright.async_api import async_playwright
B='http://localhost:3000'
def post(path,body,tok=None):
  r=urllib.request.Request(B+path,data=json.dumps(body).encode(),headers={'Content-Type':'application/json',**({'X-Account':tok} if tok else {})})
  return json.load(urllib.request.urlopen(r))
SK=sys.argv[1:] or ['Estocada']
async def main():
  try: tok=post('/api/account/register',{'nick':'passa','password':'secreto123'})['token']
  except Exception: tok=post('/api/account/login',{'nick':'passa','password':'secreto123'})['token']
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':1100,'height':int(os.environ.get('VH','760'))})
    pg.on('pageerror',lambda e:print('pageerror',e))
    pg.on('console',lambda m:print('C',m.text) if m.text.startswith(('REB','COMP','FIRST','RENDER','WARM')) else None)
    await pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    async def patch(route):
      resp=await route.fetch();body=await resp.text()
      body+="\nwindow.__fx=e=>iso.impact(e);window.__mv=e=>iso.move(e);window.__st=()=>state;window.__sync=()=>iso.sync(state,()=>false);window.__render=()=>render();window.__paint=(a,c,sk,u)=>paintArea(a,c,sk,u);window.__area=(p,sk,u)=>spellArea(state,p,sk,u);window.__cls=classes;"
      await route.fulfill(response=resp,body=body)
    await pg.route('**/client.js*',patch)
    await pg.goto(B+'/'+os.environ.get('Q',''));await pg.evaluate("t=>{localStorage.setItem('amber-server','http://localhost:3000');localStorage.setItem('cripta-account',t)}",tok)
    await pg.add_init_script("window.__lt=[];new PerformanceObserver(l=>{for(const e of l.getEntries())__lt.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true});")
    await pg.goto(B+'/'+os.environ.get('Q',''));await pg.wait_for_timeout(int(os.environ.get('WAIT','1500')))
    await pg.click('text=Editor de mapas');await pg.wait_for_timeout(800)
    await pg.click('text=▶ Probar');await pg.wait_for_timeout(400)
    await pg.click('text=+ Añadir héroe')

    CLS=os.environ.get('CLS','guardia')
    if CLS!='guardia':
      sels=pg.locator('select:has(option[value="tirador"])')
      await sels.nth(1).select_option(CLS);await pg.wait_for_timeout(300)
    for i in range(3): await pg.click('text=+ Añadir enemigo')
    await pg.evaluate('()=>{window.__t0=performance.now()}')
    await pg.click('text=▶ Empezar prueba');await pg.wait_for_timeout(4000)
    print('LT',await pg.evaluate('()=>__lt.filter(x=>x[0]>__t0-50).slice(0,4)'))
    info=await pg.evaluate("()=>{const s=__st();return {w:s.width,h:s.height,units:s.units.map(u=>({id:u.id,pos:u.pos,enemy:!!u.enemy,cls:u.classId}))}}")
    w=info['w'];hero=[u for u in info['units'] if u.get('cls')==CLS][0]
    m=os.environ.get('MODE','pause')
    if m=='enemy':
      await pg.click('text=Terminar turno');await pg.wait_for_timeout(300)
      await pg.click('#field-pause');await pg.wait_for_timeout(1500)
      print(await pg.evaluate("()=>({p:__st().paused,turn:__st().turn,veil:document.getElementById('pause-veil')?.hidden,err:document.getElementById('error')?.textContent})"))
      await pg.screenshot(path='/home/claude/shots/p2.png')
    elif m=='plates':
      await pg.wait_for_timeout(1500)
      await pg.evaluate("()=>{const s=__st();s.units.forEach((u,i)=>{u.hp=Math.round(u.max*[1,.72,.45,.18][i%4])});__sync();__render();}")
      await pg.wait_for_timeout(800)
      await pg.screenshot(path='/home/claude/shots/pl1.png')
      await pg.click('#field-plates');await pg.wait_for_timeout(500)
      await pg.screenshot(path='/home/claude/shots/pl2.png')
    elif m=='zoom':
      await pg.wait_for_timeout(1200)
      await pg.evaluate("()=>{for(let i=0;i<30;i++)document.getElementById('zoom-in').click()}")
      await pg.wait_for_timeout(500);await pg.screenshot(path='/home/claude/shots/z1.png')
      await pg.evaluate("()=>{for(let i=0;i<60;i++)document.getElementById('zoom-out').click()}")
      await pg.wait_for_timeout(500);await pg.screenshot(path='/home/claude/shots/z2.png')
    elif m=='lat':
      await pg.evaluate("()=>{window.__lt=[];new PerformanceObserver(l=>{for(const e of l.getEntries())__lt.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true});}")
      import time
      for i in range(4):
        t=await pg.evaluate("()=>new Promise(r=>{const t0=performance.now();document.getElementById('field-pause').click();const f=()=>{const v=document.getElementById('pause-veil');if(v&&!v.hidden===!!__st().paused&&(__st().paused?!v.hidden:true))r(performance.now()-t0);else requestAnimationFrame(f)};f();})")
        print('pause',i,round(t))
        await pg.wait_for_timeout(700)
      print(await pg.evaluate("()=>__lt.slice(-30)"))
    elif m=='info':
      await pg.wait_for_timeout(2000)
      print(await pg.evaluate('''()=>{const d=__isoDebug,r=d.renderer,s=d.scene();let meshes=0,lights=0,sh=0,mats=new Set();s.traverse(o=>{if(o.isMesh){meshes++;mats.add(o.material)}if(o.isLight){lights++;if(o.castShadow)sh++}});return {calls:r.info.render.calls,tris:r.info.render.triangles,programs:r.info.programs.length,geos:r.info.memory.geometries,tex:r.info.memory.textures,meshes,lights,sh,mats:mats.size}}'''))
    elif m=='perf':
      await pg.wait_for_timeout(2000)
      js='''async(mode)=>{const d=__isoDebug,s=d.scene(),r=d.renderer;
        if(mode>=1)s.traverse(o=>{if(o.isPointLight)o.castShadow=false});
        if(mode>=2)r.shadowMap.enabled=false;
        if(mode>=3)s.traverse(o=>{if(o.isMaterial)0});
        await new Promise(r=>setTimeout(r,600));
        const t=[];let last=performance.now();for(let i=0;i<8;i++){await new Promise(r=>requestAnimationFrame(r));const n=performance.now();t.push(Math.round(n-last));last=n;}
        let casters=0;s.traverse(o=>{if(o.isMesh&&o.castShadow)casters++});return {mode,t,casters};}'''
      for md in [0,1,2]: print(await pg.evaluate(js,md))
    elif m=='plain':
      await pg.wait_for_timeout(1500)
      await pg.screenshot(path='/home/claude/shots/w1.png')
    elif m=='near':
      await pg.wait_for_timeout(1500)
      await pg.evaluate("()=>{for(let i=0;i<9;i++)document.getElementById('zoom-in').click()}")
      await pg.wait_for_timeout(800)
      await pg.screenshot(path='/home/claude/shots/near.png')
    elif m=='grout':
      await pg.wait_for_timeout(1500)
      await pg.evaluate("()=>{for(let i=0;i<9;i++)document.getElementById('zoom-in').click()}")
      for g in ['none','a','b']:
        await pg.evaluate("g=>{window.__grout=g;const s=__st();s.floor+=100;__sync();s.floor-=100;__sync();}",g)
        await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f'/home/claude/shots/gr-{g}.png')
    elif m.startswith('cast'):
      await pg.wait_for_timeout(1500)
      await pg.keyboard.press('2');await pg.wait_for_timeout(600)
      await pg.screenshot(path='/home/claude/shots/c1.png')
      await pg.evaluate("()=>{const s=__st();const a=s.units[s.turn];const w=s.width;const b=document.getElementById('board');const t=a.pos-3;b.children[t].dispatchEvent(new PointerEvent('pointerenter'));}")
      await pg.wait_for_timeout(900)
      await pg.screenshot(path='/home/claude/shots/c2.png')
    elif m=='gif':
      await pg.wait_for_timeout(1500)
      await pg.evaluate("()=>{for(let i=0;i<3;i++)document.getElementById('zoom-in').click()}")
      await pg.wait_for_timeout(500)
      await pg.evaluate("()=>{const sc=0.3,o=performance.now.bind(performance),p0=o();performance.now=()=>p0+(o()-p0)*sc;const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>raf(()=>cb(performance.now()));}")
      picks=[('mago',1,-3),('mago',2,-2),('guardia',1,-2),('tirador',8,-2),('sombra',4,-3),('mistico',7,-3),('tirador',13,-3),('guardia',9,-2)]
      n=0
      for cls,i,off in picks:
        name=await pg.evaluate("([c,i,off])=>{const s=__st();const u=s.units[s.turn];const sk=__cls[c].skills[i];const t=u.pos+off;__paint(__area(t,sk,u),t,sk,u);return sk[0]}",[cls,i,off])
        await pg.wait_for_timeout(300)
        for f in range(9):
          await pg.screenshot(path=f'/home/claude/shots/g/{n:03d}.png',clip={'x':190,'y':160,'width':560,'height':360})
          open(f'/home/claude/shots/g/{n:03d}.txt','w').write(name);n+=1
    elif m=='stats':
      await pg.wait_for_timeout(1500)
      box=await pg.locator('.hero-sheet .tip-row').nth(3).bounding_box()
      await pg.mouse.move(box['x']+20,box['y']+5);await pg.wait_for_timeout(900)
      await pg.screenshot(path='/home/claude/shots/stats.png')
    elif m=='minion':
      await pg.wait_for_timeout(1500)
      await pg.evaluate("()=>{const s=__st();const f=s.units.filter(u=>u.enemy);f[1].id='minion9';f[1].minion=f[0].id;f[2].id='minion10';f[2].minion=f[0].id;__sync();__render();}")
      await pg.wait_for_timeout(1200)
      await pg.screenshot(path='/home/claude/shots/minion.png',clip={'x':150,'y':60,'width':330,'height':220})
    elif m=='shield':
      await pg.wait_for_timeout(1500)
      await pg.evaluate("()=>{const s=__st();const h=s.units.filter(u=>!u.enemy);h[0].hp=Math.round(h[0].max*.6);h[0].effects.shield={value:12,turns:2};if(h[1]){h[1].hp=h[1].max;h[1].effects.shield={value:10,turns:2};}__sync();__render();}")
      await pg.wait_for_timeout(900)
      await pg.screenshot(path='/home/claude/shots/shield.png')
    elif m=='guard':
      await pg.wait_for_timeout(1500)
      await pg.evaluate("()=>{const s=__st();const v=s.units.find(u=>u.classId==='guardia');s.guardZones=[{owner:v.id,size:2}];__render();}")
      await pg.wait_for_timeout(900)
      await pg.screenshot(path='/home/claude/shots/guard.png')
    elif m=='pan':
      await pg.wait_for_timeout(1500)
      await pg.screenshot(path='/home/claude/shots/pan0.png')
      box=await pg.locator('#iso-world canvas').first.bounding_box()
      cx,cy=box['x']+box['width']/2,box['y']+box['height']/2
      await pg.mouse.move(cx,cy);await pg.mouse.down(button='middle')
      for k in range(10):await pg.mouse.move(cx+k*15,cy+k*6)
      print('cursor',await pg.evaluate("()=>getComputedStyle(document.querySelector('#iso-world')).cursor.slice(0,40)"))
      await pg.mouse.up(button='middle');await pg.wait_for_timeout(600)
      await pg.screenshot(path='/home/claude/shots/pan1.png')
      print('body cursor',await pg.evaluate("()=>getComputedStyle(document.body).cursor.slice(0,30)"))
    elif m=='pause':
      await pg.screenshot(path='/home/claude/shots/p0.png')
      await pg.click('#field-pause');await pg.wait_for_timeout(1200)
      print(await pg.evaluate("()=>({p:__st().paused,veil:!!document.getElementById('pause-veil'),err:document.querySelector('.error,#error')?.textContent})"))
      await pg.screenshot(path='/home/claude/shots/p1.png')
    else:
      await pg.wait_for_timeout(1200)
      await pg.screenshot(path='/home/claude/shots/'+m)
    await b.close()
asyncio.run(main())
