from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import io,os,base64
target=Path(os.environ['LOCALAPPDATA'])/'Tornglass'/'Cyberdeck'/'amika-idle-atlas.png'
target.parent.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
    b=w.chromium.launch(channel='msedge',headless=True,args=['--enable-webgl','--use-angle=d3d11','--disable-software-rasterizer','--disable-extensions'])
    try:
        page=b.new_page(viewport={'width':256,'height':384})
        page.route('http://127.0.0.1:53000/cyberdeck-atlas',lambda r:r.fulfill(content_type='text/html',body='<html><body style="margin:0"><canvas id="avatar"></canvas><script src="/ui/vendor/live2dcubismcore.min.js"></script><script src="/ui/vendor/pixi-legacy.min.js"></script><script src="/ui/vendor/cubism4.min.js"></script></body></html>'))
        page.goto('http://127.0.0.1:53000/cyberdeck-atlas',wait_until='load')
        data=page.evaluate("""async()=>{const opt=(await(await fetch('/api/avatar/models')).json()).models.find(x=>x.id==='Amika');const m=await PIXI.live2d.Live2DModel.from(opt.model3_url,{autoUpdate:false,autoInteract:false});const app=new PIXI.Application({view:document.getElementById('avatar'),width:256,height:384,backgroundAlpha:0,antialias:true,autoStart:false,preserveDrawingBuffer:true});app.stage.addChild(m);m.anchor.set(.5,.5);m.scale.set(Math.min(244/m.internalModel.width,370/m.internalModel.height));m.position.set(128,192);const core=m.internalModel.coreModel;const frames=[];for(let i=0;i<24;i++){const t=i/24*Math.PI*2;m.update(1000/8);const set=(id,v)=>{try{if(core.getParameterIndex(id)<core.getParameterCount())core.setParameterValueById(id,v)}catch{}};set('ParamAngleX',Math.sin(t)*3);set('ParamAngleY',Math.sin(t+.4)*2);set('ParamBodyAngleX',Math.sin(t)*1.7);set('ParamBreath',.45+.35*Math.sin(t));const blink=Math.max(0,1-Math.abs(i-12)/1.5);set('ParamEyeLOpen',1-blink);set('ParamEyeROpen',1-blink);core.update();app.renderer.render(app.stage);frames.push(app.view.toDataURL('image/png'))}return frames}""")
        atlas=Image.new('RGBA',(256*6,384*4))
        frames=[]
        for i,s in enumerate(data):
            im=Image.open(io.BytesIO(base64.b64decode(s.split(',',1)[1]))).convert('RGBA')
            frames.append(im)
            atlas.paste(im,((i%6)*256,(i//6)*384))
        assert len(set(im.tobytes() for im in frames))>6,'Frames did not animate'
        atlas.save(target,optimize=True)
        print('AMIKA IDLE ATLAS',target,atlas.size,target.stat().st_size,'unique frames',len(set(im.tobytes() for im in frames)),flush=True)
    finally:b.close()
