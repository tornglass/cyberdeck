from playwright.sync_api import sync_playwright
from pathlib import Path
p=Path(__file__).parent
with sync_playwright() as w:
    b=w.chromium.launch(channel='msedge',headless=True,args=['--disable-extensions','--disable-background-networking','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1280,'height':800},device_scale_factor=1)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:17846/',wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function('window.__tornglass && window.__tornglass.state.telemetry',timeout=30000)
    page.wait_for_timeout(2200)
    print('STATE',page.evaluate('window.__tornglass.state'),flush=True)
    page.screenshot(path=str(p/'immersive-overview.png'),timeout=30000)
    page.get_by_role('button',name='HERMES',exact=True).click()
    page.wait_for_timeout(3800)
    page.screenshot(path=str(p/'immersive-hermes.png'),timeout=30000)
    print('ERRORS',errors,flush=True)
    if errors:raise RuntimeError('Page errors')
    b.close()
