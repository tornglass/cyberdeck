from playwright.sync_api import sync_playwright
from pathlib import Path
p=Path(__file__).parent
with sync_playwright() as w:
 b=w.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-software-rasterizer','--disable-extensions','--disable-background-networking','--mute-audio'])
 try:
  page=b.new_page(viewport={'width':1440,'height':900})
  errors=[]; shaders=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:shaders.append(m.text) if m.type=='error' and ('Shader Error' in m.text or 'WebGL' in m.text) else None)
  page.goto('http://127.0.0.1:17847/',wait_until='domcontentloaded',timeout=20000)
  page.wait_for_function("()=>window.__tornglass && window.__tornglass.state.telemetry && window.__tornglass.state.avatarAnimated",timeout=25000)
  print('INITIAL',page.evaluate('window.__tornglass.state'),flush=True)
  page.get_by_role('button',name='NIGHT AUTO',exact=True).click()
  page.get_by_role('button',name='NIGHT ON',exact=True).click()
  page.get_by_role('button',name='AUTO FX',exact=True).click()
  page.get_by_role('button',name='ECO FX',exact=True).click()
  page.get_by_role('button',name='BALANCED FX',exact=True).click()
  page.get_by_role('button',name='OVERVIEW',exact=True).click()
  page.wait_for_timeout(3800)
  page.screenshot(path=str(p/'neo-city-overview-qa.png'),timeout=20000)
  page.get_by_role('button',name='ATLAS',exact=True).click()
  assert page.locator('#atlasPanel').is_visible()
  page.locator('#atlasSearch').fill('qBittorrent')
  assert page.locator('.atlasRow').count()>0
  page.get_by_role('button',name='CLOSE',exact=True).click()
  page.get_by_role('button',name='FLYTHROUGH',exact=True).click()
  page.wait_for_timeout(6500)
  page.screenshot(path=str(p/'neo-city-flight-qa.png'),timeout=20000)
  assert page.evaluate('window.__tornglass.state.flightMode')
  page.get_by_role('button',name='STOP FLIGHT',exact=True).click()
  print('NEO CITY',page.evaluate('window.__tornglass.state'),'ERRORS',errors,'SHADERS',shaders,flush=True)
  assert not errors and not shaders
 finally:b.close()
