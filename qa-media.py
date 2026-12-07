from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-extensions','--disable-background-networking'])
    page=browser.new_page(viewport={'width':960,'height':600})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:17846/',wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function('window.__tornglass && window.__tornglass.state.telemetry',timeout=30000)
    page.get_by_role('button',name='MEDIA',exact=True).click(timeout=20000)
    assert 'Emby playing' in page.locator('#detail').inner_text()
    assert 'Emby paused' in page.locator('#detail').inner_text()
    print('Media view browser QA passed; page errors:',errors,flush=True)
    if errors: raise RuntimeError('Page errors')
    browser.close()
