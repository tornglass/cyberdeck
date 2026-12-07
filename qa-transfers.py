from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-software-rasterizer','--disable-extensions','--disable-background-networking'])
    try:
        page=b.new_page(viewport={'width':1280,'height':800})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:17847/',wait_until='domcontentloaded',timeout=20000)
        page.wait_for_function('window.__tornglass && window.__tornglass.state.telemetry',timeout=20000)
        page.get_by_role('button',name='MEDIA',exact=True).click()
        page.wait_for_function("document.getElementById('detail').textContent.includes('qBittorrent items') && document.getElementById('detail').textContent.includes('1277')",timeout=15000)
        page.screenshot(path=str(Path(__file__).parent/'transfer-city-qa.png'))
        page.get_by_role('button',name='ALMA',exact=True).click()
        assert page.locator('#almaPanel iframe').count()==1
        page.get_by_role('button',name='CLOSE / DISCONNECT',exact=True).click()
        assert page.locator('#almaPanel iframe').count()==0
        print('Transfer detail and Alma console lifecycle passed. Errors:',errors,flush=True)
        assert not errors
    finally:b.close()
