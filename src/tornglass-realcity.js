import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), rng=n=>{const f=Math.sin(n*127.1+311.7)*43758.5453;return f-Math.floor(f)};
const accent={agents:0xffc175,host:0xf55585,mini:0x55e9e0,storage:0x479bff,network:0x68baff,media:0xf06bdc};
// Procedural surface maps are paired, so lights only emit from lit windows.
// All maps are generated once; no per-building network or image requests.
function facadeMaps(type=0,curved=false,lowrise=false){
 // Five-storey curved bands and compact service buildings do not need full tower-height maps.
 const w=lowrise?256:512,h=curved||lowrise?256:1024,cols=curved?24:lowrise?4:[6,8,5,10][type%4],rows=curved?5:lowrise?6:[18,22,14,25][type%4];
 const canvas=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const a=canvas(),e=canvas(),b=canvas(),x=a.getContext('2d'),l=e.getContext('2d'),n=b.getContext('2d');
 x.fillStyle=['#263642','#34424a','#25303b','#40464d'][type%4];x.fillRect(0,0,w,h);
 l.fillStyle='#000';l.fillRect(0,0,w,h);n.fillStyle='#9e9e9e';n.fillRect(0,0,w,h);
 const cw=w/cols,ch=h/rows;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const seed=1007*type+53*j+79*i+(curved?421:0),r=rng(seed),u=i*cw,v=j*ch;
  const pad=curved?3:5,wx=u+pad,wy=v+5,ww=cw-2*pad,wh=ch-12;
  x.fillStyle=j%5===0?'#4d565a':'#3b4b54';x.fillRect(u+1,v+1,cw-2,3);
  x.fillStyle='#0b1823';x.fillRect(wx,wy,ww,wh);n.fillStyle='#393939';n.fillRect(wx,wy,ww,wh);
  // Interior illumination is sparse, with warm offices, cool technical spaces, blinds and mullions.
  const lit=r>.42&&j%11!==10,variant=rng(seed+199);
  if(lit){const c=variant>.70?'#b88550':variant>.35?'#5799ad':'#889eaa';
   const grad=x.createLinearGradient(wx,wy,wx,wy+wh);grad.addColorStop(0,'#263746');grad.addColorStop(.22,c);grad.addColorStop(.78,c);grad.addColorStop(1,'#1d2d36');
   x.fillStyle=grad;x.fillRect(wx+1,wy+1,ww-2,wh-2);
   l.fillStyle=variant>.70?'#cf9a5d':variant>.35?'#68aec5':'#b3cbd0';l.globalAlpha=.35+.50*rng(seed+43);l.fillRect(wx+2,wy+2,ww-4,wh-5);l.globalAlpha=1;
   if(rng(seed+12)>.60){x.fillStyle='rgba(17,29,38,.52)';x.fillRect(wx+2,wy+wh*.6,ww-4,wh*.32);l.fillStyle='rgba(0,0,0,.65)';l.fillRect(wx+2,wy+wh*.6,ww-4,wh*.32)}
   if(rng(seed+44)>.48){x.fillStyle='#243b4a';x.fillRect(wx+ww*.42,wy+2,2,wh-3);l.fillStyle='#000';l.fillRect(wx+ww*.42,wy+2,2,wh-3)}
  }else{const gr=x.createLinearGradient(wx,wy,wx+ww,wy+wh);gr.addColorStop(0,'#182d3e');gr.addColorStop(.7,'#0c1a26');gr.addColorStop(1,'#203442');x.fillStyle=gr;x.fillRect(wx+1,wy+1,ww-2,wh-2)}
  x.fillStyle='#6b7273';x.fillRect(u+1,v+ch-4,cw-2,1);n.fillStyle='#c5c5c5';n.fillRect(u+1,v+ch-4,cw-2,2);
 }
 for(let k=0;k<6000;k++){const px=Math.floor(rng(k*7+3)*w),py=Math.floor(rng(k*13+2)*h);x.fillStyle=k%2?'rgba(255,255,255,.035)':'rgba(0,0,0,.035)';x.fillRect(px,py,1,2)}
 const tex=(c,srgb)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
 return {map:tex(a,true),emissiveMap:tex(e,true),bumpMap:tex(b,false)};
}
function buildingMaterial(type,curved=false,lowrise=false){return new THREE.MeshStandardMaterial({color:0xc5d1d5,...facadeMaps(type,curved,lowrise),emissive:0xffffff,emissiveIntensity:.58,metalness:.25,roughness:.48,bumpScale:.15})}
const metal=new THREE.MeshStandardMaterial({color:0x34434b,metalness:.62,roughness:.39});
const dark=new THREE.MeshStandardMaterial({color:0x1a2b36,metalness:.20,roughness:.72});
const roof=new THREE.MeshStandardMaterial({color:0x44525a,metalness:.42,roughness:.63});
const concrete=new THREE.MeshStandardMaterial({color:0x555b60,metalness:.04,roughness:.91});
const glass=[0,1,2,3].map(i=>buildingMaterial(i));
const curvedGlass=[0,1,2].map(i=>buildingMaterial(i,true));
const lowriseGlass=buildingMaterial(2,false,true);
const planterMat=new THREE.MeshStandardMaterial({color:0x264a3f,roughness:.96});
const sharedBox=new THREE.BoxGeometry(1,1,1);
const trimMat=new THREE.MeshStandardMaterial({color:0x68747c,metalness:.66,roughness:.39});
const solid=(g,geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};
const box=(g,w,h,d,x,y,z,mat=metal)=>{const m=solid(g,sharedBox,mat,x,y,z);m.scale.set(w,h,d);return m};
const cyl=(g,r1,r2,h,x,y,z,mat=metal,n=24)=>solid(g,new THREE.CylinderGeometry(r1,r2,h,n),mat,x,y,z);
const glow=(c,i=1)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i)});
function ring(g,r,y,c,t=1.8){const m=solid(g,new THREE.TorusGeometry(r,t,5,48),c,0,y,0);m.rotation.x=Math.PI/2;return m}
function floors(g,w,d,h,x,z,style=0,base=0){box(g,w,h,d,x,base+h/2,z,glass[style%3]);box(g,w*1.045,6,d*1.045,x,base+h+3,z,roof);box(g,w*1.05,4,d*1.05,x,base+3,z,metal);for(let y=base+36;y<base+h-12;y+=40)box(g,w*1.025,2.2,d*1.025,x,y,z,metal);for(const side of [-1,1]){box(g,2.8,h,2.8,x+side*w*.493,base+h/2,z+d*.493,trimMat);box(g,2.8,h,2.8,x+side*w*.493,base+h/2,z-d*.493,trimMat)}}
function sign(g,text,sub,w,h,x,y,z,c){const cv=document.createElement('canvas');cv.width=1024;cv.height=256;const ctx=cv.getContext('2d');ctx.fillStyle='#071624';ctx.fillRect(0,0,1024,256);ctx.strokeStyle='#'+new THREE.Color(c).getHexString();ctx.lineWidth=8;ctx.strokeRect(5,5,1014,246);ctx.fillStyle='#f0faff';ctx.font='bold 76px Arial,sans-serif';ctx.fillText(text,36,110);ctx.font='30px Arial,sans-serif';ctx.fillStyle='#'+new THREE.Color(c).getHexString();ctx.fillText(sub,40,180);const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;const m=solid(g,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}),x,y,z);return m}
export function realisticLandmark(d){
 const {id,w,h}=d,c=accent[id],g=new THREE.Group(),neon=glow(c,.78),signal=glow(c,1.25);const base=box(g,w*1.55,12,w*1.35,0,6,0,concrete);
 box(g,w*1.58,2,w*1.38,0,13,0,roof);
 if(id==='agents'){
  floors(g,w*.95,w*.77,h*.76,0,0,2,14);floors(g,w*.60,w*.55,h*.22,0,0,0,h*.77+14);
  for(const s of [-1,1]){floors(g,w*.39,w*.60,h*.49,s*w*.55,0,2,14);box(g,6,h*.73,6,s*w*.48,h*.39,w*.40,trimMat);box(g,1.7,h*.73,1.7,s*w*.48,h*.39,w*.40+3.1,neon);box(g,w*.41,7,w*.62,s*w*.55,h*.49+20,0,roof);box(g,w*.39,1.4,2,s*w*.55,h*.49+20,w*.31+1,neon)}
  const cap=cyl(g,5,w*.25,h*.15,0,h*1.02,0,metal,8);cyl(g,1.4,1.4,46,0,h*1.10,0,neon,6);sign(g,'HERMES','AUTOMATION / AGENTS',w*1.22,32,0,h*.60,w*.40+1,c);
 }else if(id==='host'){
  floors(g,w*1.23,w*.98,h*.48,0,0,1,14);floors(g,w*.87,w*.72,h*.30,0,0,0,h*.48+18);floors(g,w*.53,w*.49,h*.19,0,0,1,h*.78+22);
  for(const s of [-1,1]){box(g,4,h*.64,4,s*w*.43,h*.33,w*.38,trimMat);box(g,1.6,h*.64,1.6,s*w*.43,h*.33,w*.38+2.1,neon);box(g,w*.24,16,w*.24,s*w*.36,h*.80,0,metal);cyl(g,2,2,40,s*w*.36,h*.86,0,neon,6)}sign(g,'VENGEANCE','COMPUTE / CORE',w*1.18,35,0,h*.42,w*.50+1,c);
 }else if(id==='mini'){
  const levels=5;for(let i=0;i<levels;i++){let r=w*(.64-i*.05),y=18+i*h*.165,hh=h*.14;cyl(g,r*.94,r*.98,hh,0,y+hh*.5,0,curvedGlass[i%3],32);cyl(g,r*1.05,r*1.05,5,0,y+hh+2,0,roof,32);ring(g,r*1.04,y+hh+4,neon,1.2);for(let j=0;j<8;j++){let a=j*Math.PI/4+i*.23;box(g,8,4,12,Math.cos(a)*r*.98,y+hh+6,Math.sin(a)*r*.98,planterMat)}}cyl(g,w*.17,w*.27,h*.14,0,h*.91,0,glass[0]);ring(g,w*.25,h*.98,neon);sign(g,'MINI','APPS / TOOLS / SERVICES',w*1.15,34,0,h*.43,w*.56,c);
 }else if(id==='storage'){
  floors(g,w*1.30,w*.98,h*.57,0,0,1,14);box(g,w*1.38,12,w*1.04,0,h*.59+15,0,roof);for(let i=0;i<5;i++){const x=(i-2)*w*.23;floors(g,w*.19,w*.41,h*.28,x,-w*.10,1,h*.58+24);box(g,w*.15,4,w*.38,x,h*.88+24,-w*.10,neon);for(let j=0;j<4;j++)box(g,w*.15,3,2,x,35+j*16,w*.50+2,neon)}sign(g,'STORAGE','DATA / BACKUPS / ARCHIVE',w*1.28,36,0,h*.58,w*.52,c);
 }else if(id==='network'){
  floors(g,w*.85,w*.75,h*.65,0,0,0,14);cyl(g,w*.10,w*.20,h*.34,0,h*.81,0,metal,12);cyl(g,1.2,2.0,h*.18,0,h*1.03,0,neon,6);
  const dish=solid(g,new THREE.SphereGeometry(w*.36,28,12,0,Math.PI*2,0,Math.PI*.32),new THREE.MeshStandardMaterial({color:0x537b8c,metalness:.72,roughness:.38,side:THREE.DoubleSide}),w*.15,h*.80,0);dish.rotation.set(-.9,0,.45);const rim=ring(g,w*.28,h*.81,neon,1.8);rim.rotation.set(.65,0,.45);sign(g,'NETWORK','ROUTING / VPN / DNS',w*1.10,30,0,h*.39,w*.39,c);
 }else{
  for(let i=0;i<4;i++){const r=w*(.68-i*.075),hh=h*.20,y=14+i*(hh+5);cyl(g,r,r,hh,0,y+hh/2,0,curvedGlass[2],40);cyl(g,r*1.035,r*1.035,5,0,y+hh+2,0,roof,40);ring(g,r*1.04,y+hh+4,neon,1.3)}sign(g,'MEDIA','STREAM / LIBRARY / CONTENT',w*1.24,38,0,h*.61,w*.61,c);const cap=cyl(g,w*.38,w*.45,8,0,h*.95,0,metal);ring(g,w*.40,h*.95+6,neon);
 }
 // Street-level occupied frontage, narrow accent lights and protected entrances.
 const arcadeWidth=w*1.17;for(let i=0;i<7;i++){const x=(i-3)*arcadeWidth/7;box(g,arcadeWidth/7-3,16,5,x,23,w*.60,lowriseGlass);box(g,2,18,7,x+arcadeWidth/14,23,w*.60,metal)}box(g,arcadeWidth,3,11,0,33,w*.62,roof);box(g,w*1.28,1.6,2,0,15,w*.56,neon);const indicator=cyl(g,w*.07,w*.08,5,w*.56,23,w*.53,signal,12);
 return {group:g,setColor(value){signal.color.setHex(value).multiplyScalar(1.15)}};
}
// Service satellites retain their individual live status lamp, but use a compact
// real building rather than constructing an invisible wireframe city underneath.
export function decorateSatellite(s,w,h,style=0){
 const g=s.g,body=lowriseGlass,k=((style%3)+3)%3;
 box(g,w*1.05,3,w*.92,0,1.5,0,concrete);
 if(k===0){
  box(g,w*.79,h*.66,w*.69,0,3+h*.33,0,body);
  box(g,w*.83,3,w*.73,0,4+h*.66,0,roof);
  box(g,w*.36,h*.11,w*.43,-w*.15,6+h*.715,0,dark);
 }else if(k===1){
  box(g,w*.88,h*.34,w*.73,0,3+h*.17,0,body);
  box(g,w*.59,h*.37,w*.55,-w*.09,3+h*.525,-w*.06,body);
  box(g,w*.65,3,w*.61,-w*.09,5+h*.71,-w*.06,roof);
 }else{
  box(g,w*.79,h*.24,w*.78,0,3+h*.12,0,dark);
  box(g,w*.35,h*.46,w*.59,-w*.20,3+h*.47,0,body);
  box(g,w*.35,h*.36,w*.59,w*.20,3+h*.42,0,body);
  box(g,w*.77,2,w*.62,0,3+h*.43,0,trimMat);
 }
 // A small, isolated status strip is updated by actual service telemetry.
 s.realLamp=box(g,w*.60,1.4,2.2,0,8,w*.47,glow(0x75cbdc,.85));
}
function instanced(g,geometry,material,items){if(!items.length)return;const mesh=new THREE.InstancedMesh(geometry,material,items.length),o=new THREE.Object3D();items.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);o.scale.set(a[3],a[4],a[5]);o.rotation.set(0,a[6]||0,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});g.add(mesh);return mesh}
export function createRealCity(scene,districts,projection){
 const g=new THREE.Group();scene.add(g);
 // One street lattice for both world-space materials and physical street furniture.
 const blockSize=154,roadHalf=24;
 const rail=new THREE.CatmullRomCurve3(Array.from({length:40},(_,i)=>{const a=i/40*Math.PI*2;return V(Math.cos(a)*1120,53+5*Math.sin(a*2),Math.sin(a)*960-65)}),true,'centripetal');
 const railSamples=rail.getSpacedPoints(200);
 const besideRail=(x,z,r)=>railSamples.some(p=>Math.hypot(p.x-x,p.z-z)<r);
 // A lightweight, generated city-light environment adds convincing metallic reflections
 // without external HDR downloads. The renderer's PMREM preprocessing is one-time.
 const ec=document.createElement('canvas');ec.width=512;ec.height=256;const ex=ec.getContext('2d');
 const sky=ex.createLinearGradient(0,0,0,256);sky.addColorStop(0,'#07131e');sky.addColorStop(.43,'#2b465b');sky.addColorStop(.53,'#75828a');sky.addColorStop(.68,'#202e3c');sky.addColorStop(1,'#0c141e');ex.fillStyle=sky;ex.fillRect(0,0,512,256);
 for(let i=0;i<28;i++){const x=rng(i*41+1)*512,y=103+rng(i*71+3)*49;ex.fillStyle=['#477d9b','#98657c','#b59b78','#3d8395'][i%4];ex.globalAlpha=.35;ex.fillRect(x,y,4+rng(i+77)*28,2+rng(i+3)*15)}ex.globalAlpha=1;
 const env=new THREE.CanvasTexture(ec);env.colorSpace=THREE.SRGBColorSpace;env.mapping=THREE.EquirectangularReflectionMapping;scene.environment=env;scene.environmentIntensity=.52;
 scene.add(new THREE.HemisphereLight(0xa3bed7,0x25313e,1.05));
 const key=new THREE.DirectionalLight(0xc4dcf6,1.60);key.position.set(-700,1000,900);scene.add(key);
 const rim=new THREE.DirectionalLight(0xc17da2,.75);rim.position.set(950,420,-1400);scene.add(rim);
 const plazaKey=new THREE.PointLight(0x6bcce6,19000,340,2);plazaKey.position.set(projection.position.x,55,projection.position.z);scene.add(plazaKey);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(16000,16000),new THREE.ShaderMaterial({
 uniforms:{t:{value:0},fogColor:{value:new THREE.Color(0x102333)},blockSize:{value:blockSize},roadHalf:{value:roadHalf}},
 vertexShader:'varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
 fragmentShader:
`varying vec3 wp;uniform float t,blockSize,roadHalf;uniform vec3 fogColor;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){
  vec2 p=wp.xz;vec2 q=abs(mod(p+blockSize*.5,blockSize)-blockSize*.5);
  float across=min(q.x,q.y),along=max(q.x,q.y);
  float aa=max(.5,fwidth(across));float road=1.-smoothstep(roadHalf-aa,roadHalf+aa,across);
  float intersection=1.-smoothstep(roadHalf,roadHalf+4.,along);
  float sidewalk=(1.-road)*(1.-smoothstep(roadHalf+9.,roadHalf+11.,across));
  float grain=hash(floor(p*.43));float detailFade=1.-smoothstep(.8,2.5,max(fwidth(p.x),fwidth(p.y)));
  vec3 c=mix(vec3(.023,.034,.043),vec3(.031,.039,.047),road);
  c+=vec3(.016,.019,.023)*(grain-.5)*detailFade;
  c=mix(c,vec3(.036,.043,.049),sidewalk*.58);
  vec2 slabs=abs(mod(p+vec2(4.),8.)-4.);
  float joints=(1.-smoothstep(.2,.55,min(slabs.x,slabs.y)))*sidewalk*detailFade;
  c-=vec3(.023)*joints;
  float markingFade=(1.-smoothstep(620.,2400.,length(cameraPosition-wp)))*(.25+.75*detailFade);float curb=(1.-smoothstep(.65,1.9,abs(across-roadHalf)))*markingFade;
  c+=vec3(.022,.029,.035)*curb;
  float dash=step(.46,fract(along/20.));
  float center=(1.-smoothstep(.45,.45+aa,across))*dash*(1.-intersection);
  float edge=(1.-smoothstep(.45,.45+aa,abs(across-(roadHalf-3.))))*(1.-intersection);
  c+=(vec3(.082,.065,.034)*center+vec3(.030,.038,.045)*edge)*markingFade;
  float cross=step(roadHalf+1.,along)*(1.-step(roadHalf+10.,along))*(1.-step(roadHalf-4.,across))*step(.44,fract(across/4.5));
  c+=vec3(.065,.078,.082)*cross*markingFade;
  // Patchy wet asphalt, rather than a continuous polished mirror.
  float broad=.5+.24*sin(p.x*.049+sin(p.y*.032)*2.1)+.16*sin(p.y*.083+p.x*.019)+.10*cos(p.x*.13-p.y*.041);float puddle=smoothstep(.44,.76,broad)*road;c-=vec3(.009,.008,.006)*puddle;
  float streak=pow(max(0.,sin(p.x*.075+sin(p.y*.029)*2.)),9.);
  float a=exp(-length((p-vec2(0.,195.))/vec2(320.,480.))*2.);
  float b=exp(-length((p-vec2(650.,475.))/vec2(310.,380.))*2.);
  c+=(vec3(.028,.105,.14)*a+vec3(.12,.025,.075)*b)*puddle*(.24+.76*streak);
  // A civic promenade replaces the repeated road grid on the approach to the operator pavilion.
  float promenade=(1.-smoothstep(100.,135.,abs(p.x)))*smoothstep(335.,365.,p.y)*(1.-smoothstep(705.,755.,p.y));
  vec2 tile=abs(mod(p+vec2(6.),12.)-6.);float seam=1.-smoothstep(.25,.7,min(tile.x,tile.y));
  c=mix(c,vec3(.033,.043,.052)-vec3(.010)*seam*detailFade,promenade);
  float f=1.-exp(-length(cameraPosition-wp)*.00055);
  gl_FragColor=vec4(mix(max(c,vec3(0.)),fogColor,mix(f*.78,1.,smoothstep(2200.,6800.,length(cameraPosition-wp)))),1.);
 }`
 }));ground.rotation.x=-Math.PI/2;ground.position.y=-.4;g.add(ground);
 const wet=new Reflector(new THREE.PlaneGeometry(2800,2300),{color:0x597c92,textureWidth:448,textureHeight:256,multisample:0,clipBias:.003});
 wet.rotation.x=-Math.PI/2;wet.position.set(0,-.15,150);
 wet.material.transparent=true;wet.material.depthWrite=false;
 // Guard the shader patch: an upstream Reflector shader change must not turn the entire ground into a mirror.
 const vertAnchor='varying vec4 vUv;',fragAnchor='gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );';
 const reflectionReady=wet.material.vertexShader.includes(vertAnchor)&&wet.material.vertexShader.includes('void main()')&&wet.material.fragmentShader.includes(vertAnchor)&&wet.material.fragmentShader.includes(fragAnchor);
 if(reflectionReady){
  wet.material.vertexShader=wet.material.vertexShader.replace(vertAnchor,vertAnchor+'\nvarying vec3 wetWorld;').replace('void main()', 'void main()').replace(/void main\(\)\s*\{/,m=>m+'\nwetWorld=(modelMatrix*vec4(position,1.)).xyz;');
  wet.material.fragmentShader=wet.material.fragmentShader.replace(vertAnchor,vertAnchor+'\nvarying vec3 wetWorld;').replace(fragAnchor,
   'vec2 p=wetWorld.xz; vec2 q=abs(mod(p+77.,154.)-77.); float road=1.-smoothstep(20.,24.,min(q.x,q.y)); road*=1.-(1.-smoothstep(100.,135.,abs(p.x)))*smoothstep(335.,365.,p.y)*(1.-smoothstep(705.,755.,p.y)); float ripple=sin(p.y*.31+sin(p.x*.21)*2.); float broad=.5+.24*sin(p.x*.049+sin(p.y*.032)*2.1)+.16*sin(p.y*.083+p.x*.019)+.10*cos(p.x*.13-p.y*.041); float puddle=smoothstep(.44,.76,broad); vec2 uv=vUv.xy/vUv.w; vec3 reflected=(texture2D(tDiffuse,uv+vec2(.0018*ripple,0.)).rgb+texture2D(tDiffuse,uv-vec2(.0018,0.)).rgb+base.rgb)/3.; float grazing=pow(1.-clamp(normalize(cameraPosition-wetWorld).y,0.,1.),2.); gl_FragColor=vec4(reflected*.82,road*puddle*(.22+.14*grazing+.04*ripple));');
  wet.material.needsUpdate=true;
 }
 wet.visible=false;const reflectRender=wet.onBeforeRender;let lastReflect=-Infinity;
 wet.onBeforeRender=function(...args){const now=performance.now();if(now-lastReflect>100){lastReflect=now;reflectRender.apply(this,args)}};
 g.add(wet);
 const blocks=[[],[],[],[]],tops=[],ribs=[],antennae=[],neons=[[],[],[]],rooftops=[],sidewalks=[],setbacks=[],awnings=[],roofRails=[],compactBlocks=[],podiums=[],crownShapes=[];const centers=[...districts.values()].map(d=>[d.pos.x,d.pos.z,d.w*1.22]);centers.push([projection.position.x,projection.position.z,245]);
 for(let ix=-13;ix<=13;ix++)for(let iz=-15;iz<=8;iz++){let n=(ix+15)*97+iz+20,x=(ix+.5)*blockSize+(rng(n)*8-4),z=(iz+.5)*blockSize+(rng(n+19)*8-4);if(besideRail(x,z,75))continue;if(centers.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+70))continue;if(z>780&&Math.abs(x)<1180)continue;const far=Math.hypot(x,z)>1150,front=z>260&&Math.abs(x)<1050;
 if(front&&(Math.abs(x)<200||rng(n+7)>.66))continue;
 if(!far&&!front&&rng(n+7)>.42)continue;if(rng(n+4)<.10)continue;
 const cluster=.7+.3*Math.sin(ix*.51+Math.cos(iz*.47)*1.5),spire=rng(n+38)>.95;
 const h=front?24+rng(n+1)*43:far?50+Math.pow(rng(n+1),2.15)*(spire?640:450)*cluster:35+rng(n+1)*105,w=42+rng(n+2)*40,dep=38+rng(n+3)*44;const ty=(n%4+4)%4;
 const body=[x,h/2,z,w,h,dep];if(h<95)compactBlocks.push(body);else blocks[ty].push(body);
 tops.push([x,h+2,z,w*1.06,4,dep*1.06]);
 // Wider street-facing bases break the needle-like silhouette. Remain within the same buildable block.
 if(h>130&&rng(n+105)>.58){const plinthH=Math.min(27,h*.19);podiums.push([x,plinthH/2,z,w+Math.min(10,(88-w)*.6),plinthH,dep+Math.min(10,(88-dep)*.6)])}sidewalks.push([x,1.5,z,w+18,3,dep+18]);if(h>90&&rng(n+33)>.35){rooftops.push([x-w*.17,h+9,z+dep*.15,w*.28,12,dep*.26],[x+w*.16,h+7,z-dep*.14,w*.22,8,dep*.25])}if(h>220){const u=h*(.15+rng(n+5)*.15);blocks[(ty+1)%4].push([x,h+u/2,z,w*.67,u,dep*.68]);tops.push([x,h+u+3,z,w*.73,6,dep*.74]);if(rng(n+68)>.66){const capH=8+18*rng(n+52);crownShapes.push([x,h+u+6+capH/2,z,w*.65,capH,dep*.66,0]);}else if(rng(n+6)>.5){antennae.push([x,h+u+19,z,2,32,2]);neons[ty%3].push([x,h+u+36,z,4,3,4])}}if(h>135&&rng(n+67)>.50){const z0=z+dep*.46;setbacks.push([x,h*.36,z0,w*.86,5,dep*.22]);roofRails.push([x,h*.36+5,z0+dep*.12,w*.84,2,1.3])}if(!far){awnings.push([x,14,z+dep*.54,w*.84,2,13]);if(front&&rng(n+53)>.45){setbacks.push([x,h+7,z,w*.57,8,dep*.56]);roofRails.push([x,h+12,z+dep*.30,w*.62,2,1.3]);}}if(h>100){ribs.push([x-w*.5,h*.5,z+dep*.5,2.1,h,2],[x+w*.5,h*.5,z+dep*.5,2.1,h,2]);neons[ty%3].push([x,h*.68,z+dep*.5+1,w*.78,2.3,2])}}
 for(let i=0;i<4;i++)instanced(g,sharedBox,glass[i],blocks[i]);instanced(g,sharedBox,lowriseGlass,compactBlocks);instanced(g,sharedBox,lowriseGlass,podiums);
 // Faceted mechanical penthouses provide architectural variety without per-building draw calls.
 const crownGeo=new THREE.CylinderGeometry(.39,.70710678,1,4,1,false,Math.PI/4);instanced(g,crownGeo,roof,crownShapes);for(let i=0;i<3;i++)instanced(g,sharedBox,glow([0x55b9f8,0xe16eaf,0xf8be77][i],.85),neons[i]);instanced(g,sharedBox,roof,setbacks);instanced(g,sharedBox,trimMat,roofRails);instanced(g,sharedBox,metal,awnings);instanced(g,sharedBox,roof,tops);instanced(g,sharedBox,metal,ribs);instanced(g,sharedBox,metal,antennae);instanced(g,sharedBox,dark,rooftops);instanced(g,sharedBox,concrete,sidewalks);
 const plaza=new THREE.Group();projection.add(plaza);cyl(plaza,165,173,5,0,2.5,0,dark,48);ring(plaza,161,5.5,glow(0x467d9b),.9);cyl(plaza,102,115,28,0,14,0,metal,40);cyl(plaza,102,102,18,0,32,0,curvedGlass[0],40);cyl(plaza,112,112,5,0,43,0,roof,40);ring(plaza,110,46,glow(0x4fd7f4,1.25),2.4);ring(plaza,91,48,glow(0x82dfff),1.3);ring(plaza,72,52,glow(0x87dfff),1.1);sign(plaza,'AMIKA','HOMELAB OPERATOR',155,37,0,27,112,0x60ddff);
 // The projection is anchored by real-looking segmented emitter housings, not floating overhead hoops.
 const housings=[],emitters=[];for(let i=0;i<12;i++){const a=i*Math.PI/6;housings.push([Math.cos(a)*105,47,Math.sin(a)*105,12,5,8,-a]);emitters.push([Math.cos(a)*105,49.8,Math.sin(a)*105,8,.9,3,-a])}instanced(plaza,sharedBox,metal,housings);instanced(plaza,sharedBox,glow(0x72cce9,.85),emitters);

 const steel=new THREE.MeshStandardMaterial({color:0x40515b,metalness:.65,roughness:.39});g.add(new THREE.Mesh(new THREE.TubeGeometry(rail,192,6,8,true),steel));g.add(new THREE.Mesh(new THREE.TubeGeometry(rail,192,1.5,5,true),glow(0x58bbf7,.85)));
 const pillars=[];for(let i=0;i<36;i++){const p=rail.getPointAt(i/36);pillars.push([p.x,p.y/2,p.z,8,p.y,8])}instanced(g,sharedBox,metal,pillars);
 // Each carriage follows the rail independently rather than cutting across the curve.
 const trains=[];const railLength=rail.getLength();
 const trainWindow=glow(0x84b8cc,.62),trainStripe=glow(0xf162ab,.9),trainHead=glow(0xd2f1ff,1.1),trainTail=glow(0x8c6584,1.1);
 for(let i=0;i<4;i++){const carriage=new THREE.Group();g.add(carriage);
  box(carriage,18,12,39,0,9,0,metal);box(carriage,17,4,42,0,16,0,roof);
  const windows=[];for(const side of [-1,1])for(let j=0;j<5;j++)windows.push([side*9.1,11,(j-2)*7,1,5,5.4]);instanced(carriage,sharedBox,trainWindow,windows);
  box(carriage,18.5,1.2,38,0,5,0,trainStripe);box(carriage,11,3,2,0,9,20,i===0?trainHead:trainTail);trains.push(carriage);
 }
 const walks=[],lampPosts=[],lampHeads=[],pathStrips=[],drains=[],planters=[];for(let ix=-6;ix<=6;ix++)for(let iz=-5;iz<=6;iz++){const x=ix*blockSize+roadHalf+5,z=iz*blockSize+roadHalf+5;if(centers.some(([a,b,r])=>Math.hypot(x-a,z-b)<r))continue;drains.push([x,.3,z+15,10,.4,3]);if((ix+iz)%2===0)planters.push([x+11,2,z+11,11,4,11]);if((ix+iz)%2===0){lampPosts.push([x,11,z,1.7,22,1.7]);lampHeads.push([x,22,z,8,2,3]);pathStrips.push([x,0.4,z,6,.4,24])}}instanced(g,sharedBox,new THREE.MeshBasicMaterial({color:0x4f6269}),walks);instanced(g,sharedBox,metal,lampPosts);instanced(g,sharedBox,glow(0x9edbff,1.3),lampHeads);instanced(g,sharedBox,glow(0x488aa9,.55),pathStrips);instanced(g,sharedBox,dark,drains);instanced(g,sharedBox,concrete,planters);
const trees=[];for(let i=0;i<28;i++){let a=i*Math.PI*2/28,r=170+((i%3)*32),x=projection.position.x+Math.cos(a)*r,z=projection.position.z+Math.sin(a)*r;trees.push([x,6.5,z,1.6,13,1.6])}for(const side of [-1,1])for(let i=0;i<5;i++)trees.push([side*112,6.5,375+i*64,1.6,13,1.6]);// Low-cost streetscape: tapered bark trunks and irregular muted foliage, rather than identical purple balls.
 const trunkGeo=new THREE.CylinderGeometry(.36,.5,1,7);const bark=new THREE.MeshStandardMaterial({color:0x433b35,roughness:.94});
 instanced(g,trunkGeo,bark,trees.map(([x,y,z])=>[x,y,z,2.6,13,2.6]));
 const foliage=new THREE.MeshStandardMaterial({color:0x3a5149,emissive:0x14251e,emissiveIntensity:.18,roughness:.96});
 instanced(g,new THREE.IcosahedronGeometry(1,1),foliage,trees.flatMap(([x,y,z],i)=>{const a=rng(i*19+7)*Math.PI*2,k=.86+rng(i*31+2)*.24;return [[x,18*k,z,8*k,9*k,7*k,a],[x+Math.cos(a)*5,15*k,z+Math.sin(a)*5,6*k,7*k,5*k,a],[x-Math.cos(a)*4,14*k,z-Math.sin(a)*4,6*k,6*k,5*k,a+1.2]]}));
 // The clear civic approach gets actual landscape elements along its edges, leaving its center open.
 const planterWalls=[],planterSoil=[],seats=[],backs=[],supports=[];
 for(const side of [-1,1])for(let i=0;i<5;i++){const x=side*112,z=375+i*64;planterWalls.push([x,1.8,z,16,3.6,16]);planterSoil.push([x,3.65,z,13.4,.5,13.4]);
  if(i<4){const bx=side*97,bz=z+32;seats.push([bx,5,bz,5.5,1.5,21]);backs.push([bx+side*2.9,8.1,bz,1,5.8,21]);for(const dz of [-7,7])supports.push([bx,2.3,bz+dz,3,4.6,2.2]);}}
 const planterGeo=new THREE.CylinderGeometry(.5,.5,1,16),soil=new THREE.MeshStandardMaterial({color:0x302d29,roughness:1}),wood=new THREE.MeshStandardMaterial({color:0x665647,roughness:.76,metalness:.08});
 instanced(g,planterGeo,concrete,planterWalls);instanced(g,planterGeo,soil,planterSoil);instanced(g,sharedBox,wood,seats);instanced(g,sharedBox,wood,backs);instanced(g,sharedBox,metal,supports);
 // Ground illumination uses a shared soft texture and batched planes, not hundreds of lights.
 const lc=document.createElement('canvas');lc.width=lc.height=64;const lx=lc.getContext('2d'),lg=lx.createRadialGradient(32,32,0,32,32,32);lg.addColorStop(0,'rgba(255,255,255,.45)');lg.addColorStop(.35,'rgba(255,255,255,.16)');lg.addColorStop(1,'rgba(255,255,255,0)');lx.fillStyle=lg;lx.fillRect(0,0,64,64);const lt=new THREE.CanvasTexture(lc);const poolGeo=new THREE.PlaneGeometry(1,1);poolGeo.rotateX(-Math.PI/2);
 // Soft contact occlusion anchors nearby architecture without per-building shadow maps.
 // This is a decorative approximation, not an extra dynamic shadow render.
 const contact=[];for(const [x,y,z,w,h,d] of sidewalks){if(Math.hypot(x,z)<1500)contact.push([x,.12,z,w*1.65,1,d*1.65])}
 for(const d of districts.values())contact.push([d.pos.x,.13,d.pos.z,d.w*2.35,1,d.w*2.1]);
 contact.push([projection.position.x,.14,projection.position.z,410,1,410]);
 instanced(g,poolGeo,new THREE.MeshBasicMaterial({color:0x00040a,map:lt,transparent:true,opacity:.84,depthWrite:false}),contact);
 const pool=(color,items)=>instanced(g,poolGeo,new THREE.MeshBasicMaterial({color,map:lt,transparent:true,opacity:.58,depthWrite:false,blending:THREE.AdditiveBlending}),items);pool(0x71b4da,lampHeads.map(([x,y,z])=>[x,.5,z,54,1,54]));pool(0x55d8f1,[[projection.position.x,.65,projection.position.z,380,1,380]]);for(const d of districts.values())pool(accent[d.id],[[d.pos.x,.6,d.pos.z,d.w*2.1,1,d.w*2.1]]);
 const drones=[];for(let i=0;i<3;i++){const drone=new THREE.Group();box(drone,11,3,17,0,0,0,metal);box(drone,28,2,7,0,0,0,metal);box(drone,3,2,3,-12,0,0,glow(0x5adfff));box(drone,3,2,3,12,0,0,glow(0xf46ea9));g.add(drone);drones.push(drone)}
 return {group:g,buildings:blocks.reduce((a,b)=>a+b.length,0)+compactBlocks.length,reflectionReady,update(t,low,high){ground.material.uniforms.t.value=t;wet.visible=!!high&&reflectionReady;trains.forEach((car,i)=>{const u=((t*.012-i*43/railLength)%1+1)%1,p=rail.getPointAt(u),v=rail.getTangentAt(u);car.position.copy(p);car.rotation.y=Math.atan2(v.x,v.z)});drones.forEach((o,i)=>{o.visible=!low;const a=t*.12+i*2.1;o.position.set(Math.cos(a)*670,160+75*i+Math.sin(a*2)*14,Math.sin(a)*490);o.rotation.y=-a})}};
}
