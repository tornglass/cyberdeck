from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-software-rasterizer','--disable-extensions','--disable-background-networking'])
    try:
        page=b.new_page(viewport={'width':1280,'height':800})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:17847/',wait_until='domcontentloaded',timeout=20000)
        page.wait_for_function("window.__tornglass && window.__tornglass.state.telemetry && document.getElementById('coreReadout').textContent.includes('GPU')",timeout=20000)
        gl=page.evaluate("""()=>{const gl=document.getElementById('view').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}""")
        assert 'AMD Radeon' in gl
        page.get_by_role('button',name='STREET VIEW',exact=True).click()
        assert page.get_by_role('button',name='STREET VIEW ON',exact=True).is_visible()
        page.wait_for_timeout(3200)
        page.screenshot(path=str(Path(__file__).parent/'gpu-street-qa.png'))
        print('Renderer:',gl,'Core:',page.locator('#coreReadout').inner_text(),'Mode:',page.locator('#qualityState').inner_text(),'Errors:',errors,flush=True)
        assert not errors
    finally:b.close()
