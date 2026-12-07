from PIL import Image,ImageDraw
from pathlib import Path
import math
root=Path(__file__).parent
# Render a geometric city glyph. No live system data is embedded.
for size in (180,192,512):
 s=1024
 im=Image.new('RGB',(s,s),'#06111c')
 d=ImageDraw.Draw(im)
 for j in range(8):
  inset=56+j*3
  d.rounded_rectangle((inset,inset,s-inset,s-inset),radius=175,outline=(13+j*2,43+j*6,62+j*7),width=3)
 col='#71ddf6';dim='#1b5876';purple='#a89aff'
 def line(p,fill=col,w=8):d.line(p,fill=fill,width=w,joint='curve')
 def diamond(x,y,r,fill):line([(x,y-r),(x+r,y),(x,y+r),(x-r,y),(x,y-r)],fill,8)
 for x,y,h,w,c in [(278,650,240,116,dim),(512,660,425,172,col),(744,650,210,116,purple)]:
  dx=w//2
  line([(x-dx,y),(x-dx,y-h),(x,y-h-56),(x+dx,y-h),(x+dx,y),(x,y+55),(x-dx,y)],c,10)
  line([(x,y-h-56),(x,y+55)],c,7)
  for a in range(30,h-10,40):
   line([(x-dx,y-a),(x,y-a+50),(x+dx,y-a)],c,4)
 line([(192,725),(512,860),(832,725),(512,590),(192,725)],col,8)
 diamond(512,172,32,purple)
 im.resize((size,size),Image.Resampling.LANCZOS).save(root/f'icon-{size}.png')
 print(size)
