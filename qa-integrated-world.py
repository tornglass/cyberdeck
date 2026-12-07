from pathlib import Path
from playwright.sync_api import sync_playwright
import io,math,struct,wave,urllib.request,json
p=Path(__file__).parent
base='http://127.0.0.1:17847'
# Test the real local voice gateway without sending audio to the desktop speaker.
wav=None
try:
    req=urllib.request.Request(base+'/api/announce',data=json.dumps({'key':'briefing'}).encode(),headers={'Content-Type':'application/json','Origin':base},method='POST')
    with urllib.request.urlopen(req,timeout=105) as r: wav=r.read()
    with wave.open(io.BytesIO(wav)) as f: print('Live TTS WAV:',f.getframerate(),f.getnchannels(),round(f.getnframes()/f.getframerate(),2),'seconds',flush=True)
except Exception as e:
    print('Live voice unavailable:',str(e)[:180],flush=True)
    bio=io.BytesIO()
    with wave.open(bio,'wb') as f:
        f.setparams((1,2,22050,0,'NONE','not compressed'))
        f.writeframes(b''.join(struct.pack('<h',int(10000*(.5+.4*math.sin(i/22050*math.pi*2*2))*math.sin(i/22050*math.pi*2*200))) for i in range(22050*4)))
    wav=bio.getvalue()
with sync_playwright() as w:
    b=w.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-software-rasterizer','--disable-extensions','--disable-background-networking','--mute-audio'])
    try:
        page=b.new_page(viewport={'width':1280,'height':800})
        errors=[]; shaders=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:shaders.append(m.text) if 'THREE.WebGLProgram: Shader Error' in m.text else None)
        page.route('**/api/announce',lambda r:r.fulfill(status=200,content_type='audio/wav',body=wav))
        page.goto(base+'/',wait_until='domcontentloaded',timeout=20000)
        page.wait_for_function('window.__tornglass && window.__tornglass.state.telemetry && window.__tornglass.state.talkAtlas',timeout=25000)
        assert page.evaluate('window.__tornglass.state.signs')==6
        page.get_by_role('button',name='INCIDENTS',exact=True).click()
        page.locator('.incidentReplay').first.wait_for(timeout=10000)
        page.locator('.incidentReplay').first.click()
        assert page.evaluate('window.__tornglass.state.replaying')
        assert 'HISTORICAL EVENT' in page.locator('#replay').inner_text()
        page.get_by_role('button',name='MEDIA',exact=True).click()
        assert page.locator('.trend').is_visible()
        page.get_by_role('button',name='BRIEFING',exact=True).click()
        page.wait_for_function('window.__tornglass.state.voicePlaying && window.__tornglass.state.talkFrame>=0',timeout=12000)
        observed=[]
        for i in range(15):
            page.wait_for_timeout(120)
            observed.append(page.evaluate('window.__tornglass.state.talkFrame'))
        assert max(observed)>0,observed
        print('Live signs, replay, resource trend and voice amplitude passed. Mouth frames:',sorted(set(observed)),'Errors:',errors,'Shaders:',shaders,flush=True)
        assert not errors and not shaders
    finally:b.close()
