from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-software-rasterizer','--disable-extensions','--disable-background-networking','--mute-audio'])
 try:
  page=b.new_page(viewport={'width':1280,'height':800})
  errors=[]; shaders=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:shaders.append(m.text) if 'THREE.WebGLProgram: Shader Error' in m.text else None)
  page.goto('http://127.0.0.1:17847/',wait_until='domcontentloaded',timeout=20000)
  page.wait_for_function('window.__tornglass && window.__tornglass.state.telemetry && window.__tornglass.state.monitorCount > 250',timeout=30000)
  page.get_by_role('button',name='ATLAS',exact=True).click()
  assert page.locator('#atlasPanel').is_visible()
  summary=page.locator('#atlasSummary').inner_text()
  count=page.locator('.atlasRow').count()
  assert count>250,(count,summary)
  page.locator('#atlasSearch').fill('uptime kuma')
  assert page.locator('.atlasRow').count()>=52
  page.locator('#atlasSearch').fill('')
  page.locator('#atlasSource').select_option('Uptime Kuma')
  assert page.locator('.atlasRow').count()==52
  page.locator('#atlasKind').select_option('bad')
  assert page.locator('.atlasRow').count()>=1
  print('Kuma faults in atlas:',page.locator('.atlasName').all_inner_texts(),flush=True)
  page.locator('.atlasRow').first.click()
  assert not page.locator('#atlasPanel').is_visible()
  assert 'NETWORK' in page.locator('#detail h2').inner_text()
  page.get_by_role('button',name='MINI',exact=True).click()
  assert 'MINI RAM' in page.locator('#detail').inner_text()
  assert 'TCP bindings' in page.locator('#detail').inner_text()
  page.get_by_role('button',name='ATLAS',exact=True).click()
  page.locator('#atlasSource').select_option('All sources')
  page.locator('#atlasKind').select_option('all')
  page.locator('#atlasSearch').fill('qBittorrent')
  assert page.locator('.atlasRow').count()>0
  page.screenshot(path=str(Path(__file__).parent/'monitor-atlas-qa.png'))
  print('ATLAS',summary,'rows=',count,'errors=',errors,'shaders=',shaders,flush=True)
  assert not errors and not shaders
 finally:b.close()
