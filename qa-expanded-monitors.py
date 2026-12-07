from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.request import urlopen
import json,time
base='http://127.0.0.1:17847'
expected=['miniInventory','miniHost','miniPhysical','miniPorts','piInventory','piHost','kuma','workflows','localPhysical','peers','nativeHttp','windowsTasks','arrHealth']
deadline=time.monotonic()+75
while True:
 with urlopen(base+'/api/state',timeout=8) as f: s=json.load(f)
 absent=[k for k in expected if s['extended'].get(k,{}).get('status')!='ok']
 if not absent: break
 if time.monotonic()>deadline: raise RuntimeError('Collectors not verified: '+', '.join(absent))
 time.sleep(3)
e=s['extended']
assert e['miniInventory']['total']>=100
assert e['piInventory']['total']>=5
assert e['kuma']['total']>=40
assert e['nativeHttp']['total']==7
assert e['arrHealth']['total']==4 and e['arrHealth']['available']==4
assert e['windowsTasks']['total']>=20
print('COLLECTORS:',{k:e[k].get('total',e[k].get('status')) for k in expected},flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-software-rasterizer','--disable-extensions','--disable-background-networking','--mute-audio'])
 try:
  page=b.new_page(viewport={'width':1280,'height':800})
  errors=[]; shaders=[]
  page.on('pageerror',lambda x:errors.append(str(x)))
  page.on('console',lambda m:shaders.append(m.text) if 'THREE.WebGLProgram: Shader Error' in m.text else None)
  page.goto(base+'/',wait_until='domcontentloaded',timeout=20000)
  page.wait_for_function('window.__tornglass && window.__tornglass.state.telemetry && window.__tornglass.state.monitorCount > 370',timeout=25000)
  page.get_by_role('button',name='ATLAS',exact=True).click()
  summary=page.locator('#atlasSummary').inner_text()
  for source,count in [('Uptime Kuma',e['kuma']['total']),('VENGEANCE HTTP',7),('Windows scheduled tasks',e['windowsTasks']['total']),('Arr application health',4)]:
   page.locator('#atlasSource').select_option(source)
   assert page.locator('.atlasRow').count()==count,source
  page.locator('#atlasSource').select_option('Arr application health')
  page.screenshot(path=str(Path(__file__).parent/'atlas-applications-qa.png'))
  page.locator('#atlasSearch').fill('sonarr')
  assert page.locator('.atlasRow').count()==1
  page.locator('.atlasRow').first.click()
  assert not page.locator('#atlasPanel').is_visible()
  assert 'Arr / sonarr' in page.locator('#detail').inner_text()
  print('ATLAS:',summary,'errors:',errors,'shader errors:',shaders,flush=True)
  assert not errors and not shaders
 finally:b.close()
