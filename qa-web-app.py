from playwright.sync_api import sync_playwright
import json,subprocess
from pathlib import Path
p=Path(__file__).parent
ts=json.loads(subprocess.check_output([r'C:\Program Files\Tailscale\tailscale.exe','status','--json']))
owner=ts['User'][str(ts['Self']['UserID'])]['LoginName']
base='http://127.0.0.1:17849'
with sync_playwright() as w:
 b=w.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-software-rasterizer','--disable-background-networking','--disable-extensions','--mute-audio'])
 try:
  ctx=b.new_context(viewport={'width':430,'height':932},device_scale_factor=3,is_mobile=True,has_touch=True,extra_http_headers={'Tailscale-User-Login':owner})
  page=ctx.new_page();errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+'/status',wait_until='domcontentloaded')
  page.wait_for_function("()=>document.querySelectorAll('.record').length > 300",timeout=20000)
  assert 'MINI RAM' in page.locator('#summary').inner_text()
  assert page.locator('link[rel=manifest]').get_attribute('href')=='/manifest.webmanifest'
  page.get_by_role('button',name='Faults',exact=True).click()
  assert page.locator('.record').count()>=1
  assert page.locator('.record:not(.bad)').count()==0
  page.get_by_role('button',name='All records',exact=True).click()
  assert page.locator('.record').count()>300
  page.screenshot(path=str(p/'web-app-status-qa.png'))
  page.route('**/immersive.js',lambda r:r.abort())
  page.goto(base+'/',wait_until='domcontentloaded')
  page.wait_for_url('**/status',timeout=16000)
  page.wait_for_function("()=>document.querySelectorAll('.record').length > 300",timeout=20000)
  page.unroute('**/immersive.js')
  page.route('**/api/state',lambda r:r.fulfill(status=502,body='unavailable'))
  page.reload(wait_until='domcontentloaded')
  page.wait_for_function("()=>document.getElementById('connection').textContent.includes('Connection unavailable')",timeout=10000)
  assert 'Unknown' in page.locator('#summary').inner_text()
  page.unroute('**/api/state')
  page.get_by_role('button',name='Refresh',exact=True).click()
  page.wait_for_function("()=>document.querySelectorAll('.record').length > 300",timeout=20000)
  print('Mobile app metadata, filters, failed 3D fallback and live recovery passed; page errors:',errors,flush=True)
  assert not errors
 finally:b.close()
