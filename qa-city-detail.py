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
    page.wait_for_timeout(1500)
    page.screenshot(path=str(p/'city-refined.png'),timeout=30000)
    page.get_by_role('button',name='HERMES',exact=True).click(timeout=20000)
    assert 'Hermes active runs' in page.locator('#detail').inner_text()
    page.wait_for_timeout(3500)
    page.screenshot(path=str(p/'city-refined-hermes.png'),timeout=30000)
    assert page.locator('#activity').is_visible()
    print('REFINED CITY QA',page.evaluate('window.__tornglass.state'),'ERRORS',errors,flush=True)
    if errors:raise RuntimeError('Browser errors')
    b.close()
