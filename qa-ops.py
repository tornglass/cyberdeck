from playwright.sync_api import sync_playwright
from pathlib import Path
p=Path(__file__).parent
with sync_playwright() as w:
    b=w.chromium.launch(channel='msedge',headless=True,args=['--disable-extensions','--disable-background-networking','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1280,'height':800},device_scale_factor=1)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:17847/',wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function('window.__tornglass && window.__tornglass.state.telemetry',timeout=30000)
    page.wait_for_timeout(1600)
    page.screenshot(path=str(p/'ops-overview.png'),timeout=30000)
    page.get_by_role('button',name='JOBS',exact=True).click(timeout=20000)
    page.wait_for_timeout(1000)
    assert '17' in page.locator('#detail').inner_text()
    page.screenshot(path=str(p/'ops-jobs.png'),timeout=30000)
    page.get_by_role('button',name='INCIDENTS',exact=True).click(timeout=20000)
    assert 'INCIDENT JOURNAL' in page.locator('#detail').inner_text()
    page.get_by_role('button',name='NIGHT AUTO',exact=True).click(timeout=20000)
    assert page.locator('body').evaluate("(e)=>e.classList.contains('night')")
    page.get_by_role('button',name='NIGHT ON',exact=True).click()
    print('STATE',page.evaluate('window.__tornglass.state'),'ERRORS',errors,flush=True)
    if errors:raise RuntimeError('Page errors')
    b.close()
