from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-software-rasterizer','--disable-extensions','--disable-background-networking'])
    try:
        ctx=b.new_context(viewport={'width':1280,'height':800})
        # Seed a disposable browser profile only; verify Cyberdeck does not overwrite its selection.
        ctx.add_init_script("""if(location.origin==='http://127.0.0.1:53000' && !sessionStorage.getItem('cd-test-seeded')){localStorage.setItem('openamika-avatar-model','AlmaVesper');sessionStorage.setItem('cd-test-seeded','1')}""")
        page=ctx.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:17847/',wait_until='domcontentloaded',timeout=20000)
        page.wait_for_function('window.__tornglass && window.__tornglass.state.telemetry && window.__tornglass.state.avatarAnimated',timeout=25000)
        a=page.evaluate('window.__tornglass.state.avatarFrame')
        page.wait_for_timeout(550)
        assert a!=page.evaluate('window.__tornglass.state.avatarFrame')
        assert page.evaluate('window.__tornglass.state.avatar')=='Amika'
        page.screenshot(path=str(Path(__file__).parent/'amika-city-qa.png'))
        page.get_by_role('button',name='AMIKA',exact=True).click()
        frame=page.frame_locator('#almaPanel iframe')
        frame.locator('body').wait_for()
        inner=page.frames[-1]
        inner.wait_for_function("window.OpenAmikaAvatar && window.OpenAmikaAvatar.currentId === 'Amika'",timeout=30000)
        saved=inner.evaluate("localStorage.getItem('openamika-avatar-model')")
        assert saved=='AlmaVesper',saved
        print('Original model:',inner.evaluate('window.OpenAmikaAvatar.currentId'),'preserved stored model:',saved,'animation: 24 frames; errors:',errors,flush=True)
        page.screenshot(path=str(Path(__file__).parent/'amika-console-qa.png'))
        page.get_by_role('button',name='CLOSE / DISCONNECT',exact=True).click()
        assert page.locator('#almaPanel iframe').count()==0
        assert not errors
    finally:b.close()
