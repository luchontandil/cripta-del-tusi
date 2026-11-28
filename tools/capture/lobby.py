# Captura con Playwright (ver tools/capture/README.md). Guarda en /home/claude/shots.
import os; os.makedirs('/home/claude/shots/g',exist_ok=True)
import asyncio,json,urllib.request,os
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
    for w,name in [(1280,'lobby.png'),(420,'lobby-m.png')]:
      pg=await b.new_page(viewport={'width':w,'height':900})
      pg.on('pageerror',lambda e:print('err',e))
      await pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
      await pg.goto(B+'/');await pg.evaluate("t=>{localStorage.setItem('amber-server','http://localhost:3000');localStorage.setItem('cripta-account',t)}",tok)
      await pg.goto(B+'/');await pg.wait_for_timeout(1500)
      await pg.click('#create');await pg.wait_for_timeout(2500)
      # segundo jugador por la API para ver la sala con gente
      st=await pg.evaluate("()=>document.getElementById('room')?.textContent")
      code=''.join(c for c in (st or '') if c.isalnum())[-6:]
      print('code',st,code)
      for n,c in (('Maurisho','tirador'),('Lucho','mago')):
        try: post('/api/'+code+'/join',{'name':n,'classId':c})
        except Exception as e: print('join',e)
      await pg.wait_for_timeout(2500)
      await pg.screenshot(path='/home/claude/shots/'+name,full_page=True)
    await b.close()
asyncio.run(main())
