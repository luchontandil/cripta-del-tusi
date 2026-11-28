# Captura con Playwright (ver tools/capture/README.md). Guarda en /home/claude/shots.
import os; os.makedirs('/home/claude/shots/g',exist_ok=True)
import asyncio,json,urllib.request
from playwright.async_api import async_playwright
B='http://localhost:3000'
def post(path,body):
  r=urllib.request.Request(B+path,data=json.dumps(body).encode(),headers={'Content-Type':'application/json'})
  return json.load(urllib.request.urlopen(r))
async def main():
  try: tok=post('/api/account/register',{'nick':'passa','password':'secreto123'})['token']
  except Exception: tok=post('/api/account/login',{'nick':'passa','password':'secreto123'})['token']
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for w,name in [(1280,'entry.png'),(1600,'entry-xl.png'),(420,'entry-m.png')]:
      pg=await b.new_page(viewport={'width':w,'height':1000})
      await pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
      await pg.goto(B+'/');await pg.evaluate("t=>{localStorage.setItem('amber-server','http://localhost:3000');localStorage.setItem('cripta-account',t)}",tok)
      await pg.goto(B+'/');await pg.wait_for_timeout(2000)
      await pg.evaluate("()=>{for(const c of document.querySelectorAll('.class-card')){if(c.dataset.kind==='mistico'){c.querySelector('.class-name').textContent='Paladín';c.querySelector('small').textContent='Apoyo';}}}")
      await pg.locator('.class-card').nth(0).click();await pg.wait_for_timeout(1200)
      await pg.screenshot(path='/home/claude/shots/full-'+name,full_page=True)
      el=pg.locator('.class-picker');await el.scroll_into_view_if_needed()
      bb=await el.bounding_box()
      await pg.screenshot(path='/home/claude/shots/'+name,clip={'x':max(0,bb['x']-10),'y':bb['y']-10,'width':min(w,bb['width']+20),'height':bb['height']+330})
    await b.close()
asyncio.run(main())
