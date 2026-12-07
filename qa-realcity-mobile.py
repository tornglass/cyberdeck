from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-software-rasterizer','--disable-extensions','--disable-background-networking','--mute-audio'])
 try:
  page=b.new_page(viewport={'width':932,'height':430},device_scale_factor=3,is_mobile=True,has_touch=True)
  errors=[]; shaders=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:shaders.append(m.text) if m.type=='error' and 'Shader Error' in m.text else None)
  page.goto('http://127.0.0.1:17847/',wait_until='domcontentloaded',timeout=20000)
  page.wait_for_function("()=>window.__tornglass && window.__tornglass.state.telemetry && window.__tornglass.state.avatarAnimated",timeout=25000)
  assert page.evaluate('window.__tornglass.state.cityBuildings')==652
  page.get_by_role('button',name='AUTO FX',exact=True).click()
  page.wait_for_timeout(500)
  assert page.evaluate('window.__tornglass.state.cityProfile')=='eco'
  page.get_by_role('button',name='ATLAS',exact=True).click()
  assert page.locator('#atlasPanel').is_visible()
  page.locator('#atlasSearch').fill('qBittorrent')
  assert page.locator('.atlasRow').count()>0
  page.get_by_role('button',name='CLOSE',exact=True).click()
  page.screenshot(path=str(Path(__file__).parent/'neo-city-mobile-qa.png'))
  page.set_viewport_size({'width':430,'height':932})
  page.wait_for_timeout(500)
  assert not errors and not shaders,(errors,shaders)
  print('NEO MOBILE: portrait, landscape, Eco, live atlas; errors:',errors,'shaders:',shaders,flush=True)
 finally:b.close()
