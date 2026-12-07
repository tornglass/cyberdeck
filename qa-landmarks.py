from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-software-rasterizer','--disable-extensions','--disable-background-networking'])
    try:
        page=b.new_page(viewport={'width':1280,'height':800})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:17847/',wait_until='domcontentloaded',timeout=20000)
        page.wait_for_function('window.__tornglass && window.__tornglass.state.telemetry && window.__tornglass.state.avatarAnimated',timeout=25000)
        assert page.evaluate('window.__tornglass.state.landmarks')==6
        page.wait_for_timeout(800)
        page.screenshot(path=str(Path(__file__).parent/'landmark-overview-qa.png'))
        page.get_by_role('button',name='STREET VIEW',exact=True).click()
        page.wait_for_timeout(3800)
        page.screenshot(path=str(Path(__file__).parent/'landmark-street-qa.png'))
        page.get_by_role('button',name='CINEMA VIEW',exact=True).click()
        assert page.evaluate('window.__tornglass.state.theater')
        page.keyboard.press('Escape')
        assert not page.evaluate('window.__tornglass.state.theater')
        print('Landmarks:',page.evaluate('window.__tornglass.state.landmarks'),'Amika:',page.evaluate('window.__tornglass.state.avatarAnimated'),'errors:',errors,flush=True)
        assert not errors
    finally:b.close()
