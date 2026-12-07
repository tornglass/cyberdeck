from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-software-rasterizer','--disable-extensions','--disable-background-networking'])
    try:
        page=b.new_page(viewport={'width':1280,'height':800})
        errors=[];shader_errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:shader_errors.append(m.text) if 'THREE.WebGLProgram: Shader Error' in m.text else None)
        page.goto('http://127.0.0.1:17847/',wait_until='domcontentloaded',timeout=20000)
        page.wait_for_function('window.__tornglass && window.__tornglass.state.telemetry && window.__tornglass.state.avatarAnimated',timeout=25000)
        assert page.evaluate('window.__tornglass.state.signs')==6
        page.screenshot(path=str(Path(__file__).parent/'atmosphere-overview-qa.png'))
        page.get_by_role('button',name='FLYTHROUGH',exact=True).click()
        page.wait_for_timeout(6300)
        assert page.evaluate('window.__tornglass.state.flightMode')
        page.screenshot(path=str(Path(__file__).parent/'atmosphere-flight-qa.png'))
        page.get_by_role('button',name='STOP FLIGHT',exact=True).click()
        assert not page.evaluate('window.__tornglass.state.flightMode')
        print('Atmosphere + 6 signs + flight: OK; errors:',errors,'shader errors:',shader_errors,flush=True)
        assert not errors and not shader_errors
    finally:b.close()
