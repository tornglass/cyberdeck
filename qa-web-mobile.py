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
        ctx=b.new_context(viewport={'width':932,'height':430},device_scale_factor=3,is_mobile=True,has_touch=True,extra_http_headers={'Tailscale-User-Login':owner})
        page=ctx.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text) if ('Shader Error' in m.text or 'Content Security Policy' in m.text) and m.type=='error' else None)
        page.goto(base+'/',wait_until='domcontentloaded',timeout=20000)
        page.wait_for_function("window.__tornglass && window.__tornglass.state.telemetry && window.__tornglass.state.avatarAnimated",timeout=25000)
        page.wait_for_function("window.__tornglass.state.quality==='eco'",timeout=10000)
        assert page.locator('#alma').is_disabled()
        assert page.locator('#brief').is_disabled()
        assert page.locator('#voice').is_disabled()
        print('LANDSCAPE',page.evaluate("({width:innerWidth,height:innerHeight,mode:window.__tornglass.state.quality,canvasWidth:document.getElementById('view').width,canvasHeight:document.getElementById('view').height,records:window.__tornglass.state.monitorCount})"),flush=True)
        page.screenshot(path=str(p/'mobile-landscape-qa.png'))
        page.get_by_role('button',name='ATLAS',exact=True).click()
        assert page.locator('#atlasPanel').is_visible()
        page.locator('#atlasSearch').fill('Uptime Kuma')
        assert page.locator('.atlasRow').count()>=40
        page.get_by_role('button',name='CLOSE',exact=True).click()
        page.set_viewport_size({'width':430,'height':932})
        page.wait_for_timeout(500)
        page.screenshot(path=str(p/'mobile-portrait-qa.png'))
        page.goto(base+'/status',wait_until='domcontentloaded')
        page.wait_for_function("document.querySelectorAll('.record').length > 300",timeout=15000)
        page.locator('#search').fill('Uptime Kuma')
        assert page.locator('.record').count()>=40
        page.screenshot(path=str(p/'mobile-status-qa.png'))
        print('MOBILE EMULATION: 3D, eco, atlas, light view, restricted controls passed; errors:',errors,flush=True)
        assert not errors
    finally:b.close()
