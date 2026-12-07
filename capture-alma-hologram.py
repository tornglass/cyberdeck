from pathlib import Path
from playwright.sync_api import sync_playwright
import os,base64
target=Path(os.environ['LOCALAPPDATA'])/'Tornglass'/'Cyberdeck'/'alma-hologram.png'
target.parent.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
    b=w.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-extensions'])
    page=b.new_page(viewport={'width':320,'height':480})
    page.route('http://127.0.0.1:53000/cyberdeck-portrait',lambda r:r.fulfill(content_type='text/html',body='<html><body style="margin:0"><canvas id="avatar"></canvas><script src="/ui/vendor/live2dcubismcore.min.js"></script><script src="/ui/vendor/pixi-legacy.min.js"></script><script src="/ui/vendor/cubism4.min.js"></script></body></html>'))
    page.goto('http://127.0.0.1:53000/cyberdeck-portrait',wait_until='load')
    data=page.evaluate("""async()=>{const opt=(await(await fetch('/api/avatar/models')).json()).models.find(x=>x.id==='AlmaVesper');const m=await PIXI.live2d.Live2DModel.from(opt.model3_url,{autoUpdate:false,autoInteract:false});const app=new PIXI.Application({view:document.getElementById('avatar'),width:320,height:480,backgroundAlpha:0,antialias:true,autoStart:false,preserveDrawingBuffer:true});app.stage.addChild(m);m.anchor.set(.5,.5);const scale=Math.min(300/m.internalModel.width,465/m.internalModel.height);m.scale.set(scale);m.position.set(160,240);m.update(16);app.renderer.render(app.stage);return app.view.toDataURL('image/png')}""")
    target.write_bytes(base64.b64decode(data.split(',',1)[1]))
    print(target,target.stat().st_size,flush=True)
    b.close()
