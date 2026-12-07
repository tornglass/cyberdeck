import * as THREE from 'three';
import {createRealCity,realisticLandmark,decorateSatellite} from './tornglass-realcity.js';
import {createMonitorAtlas,monitorRows} from './tornglass-atlas.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {shapeParts,wireAndFill,Packets,createCyberPass} from './tornglass-upstream.js';
import {labelSprite} from './text.js';
import {buildDistrict} from './district.js';
import {buildLandmark,createStreetLights} from './tornglass-landmarks.js';
import {createAtmosphere,createDistrictSigns,createArchitectureFabric} from './tornglass-atmosphere.js';
const $=id=>document.getElementById(id), view=$('view'), scene=new THREE.Scene();scene.background=new THREE.Color(0x01030a);scene.fog=new THREE.FogExp2(0x071522,.00031);
let renderer;try{renderer=new THREE.WebGLRenderer({canvas:view,antialias:true,powerPreference:'high-performance'})}catch(e){$('error').style.display='block';$('error').textContent='WEBGL NOT AVAILABLE\nUse the existing monitor instead.';throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.2));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,1,22000);camera.position.set(24,315,1300);
const controls=new OrbitControls(camera,view);controls.target.set(0,180,25);controls.enableDamping=true;controls.enablePan=true;controls.minDistance=160;controls.maxDistance=3500;controls.maxPolarAngle=Math.PI*.48;controls.autoRotate=false;controls.update();
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.72,.48,.30);composer.addPass(bloom);composer.addPass(new OutputPass());const cyber=createCyberPass();cyber.uniforms.amount.value=.06;composer.addPass(cyber);cyber.enabled=false;
const grid=new THREE.GridHelper(16000,160,0x12526d,0x082333);grid.material.transparent=true;grid.material.opacity=.55;scene.add(grid);grid.visible=false;
const floor=new THREE.Mesh(new THREE.PlaneGeometry(16000,16000),new THREE.MeshBasicMaterial({color:0x020a13,transparent:true,opacity:.35,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.8;scene.add(floor);floor.visible=false;
const atmosphere=createAtmosphere(scene);const group=new THREE.Group();scene.add(group);const points=new Packets(group,2200);
const palette={ok:0x51dfff,warn:0xffbd54,bad:0xff4774,unknown:0x65758b};
const vec=(x,y,z)=>new THREE.Vector3(x,y,z),rand=(n)=>{const a=Math.sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a)};
function bright(hex,k=1){return new THREE.Color(hex).multiplyScalar(k)}
function line(pts,color,opacity=.7){const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color,opacity,transparent:true,depthWrite:false}));group.add(l);return l}
function ring(radius,color,opacity=.65){const pts=Array.from({length:100},(_,i)=>vec(Math.cos(i*Math.PI*2/100)*radius,0,Math.sin(i*Math.PI*2/100)*radius));const o=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));return o}
function glowRing(radius,color){const o=new THREE.Mesh(new THREE.TorusGeometry(radius,1.2,5,90),new THREE.MeshBasicMaterial({color:bright(color,1.25),transparent:true,opacity:.8,depthWrite:false}));o.rotation.x=Math.PI/2;return o}
function outlineInstances(mesh,count,opacity){const edges=new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),a=edges.attributes.position,pts=[],colors=[],v=new THREE.Vector3(),m=new THREE.Matrix4(),c=new THREE.Color();for(let i=0;i<count;i++){mesh.getMatrixAt(i,m);mesh.getColorAt(i,c);for(let k=0;k<a.count;k++){v.fromBufferAttribute(a,k).applyMatrix4(m);pts.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b)}}edges.dispose();const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return new THREE.LineSegments(geo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity,depthWrite:false}))}
const skyline=new THREE.Group();scene.add(skyline);skyline.visible=false;const farN=850, far=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.20,depthWrite:false}),farN);const farWire=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.32,depthWrite:false}),farN);const matrix=new THREE.Matrix4(),obj=new THREE.Object3D();
for(let i=0;i<farN;i++){let a=i*2.399963,r=1150+Math.sqrt(i/farN)*3200,h=22+Math.pow(rand(i+2),2)*210,w=11+rand(i+5)*34;obj.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);obj.scale.set(w,h,w);obj.rotation.y=i*.71;obj.updateMatrix();far.setMatrixAt(i,obj.matrix);farWire.setMatrixAt(i,obj.matrix);const c=new THREE.Color().setHSL(.48+rand(i+6)*.19,.7,.35+rand(i+7)*.2);far.setColorAt(i,c);farWire.setColorAt(i,c)}skyline.add(far,outlineInstances(far,farN,.29));
const stars=new Float32Array(1800*3);for(let i=0;i<1800;i++){const a=rand(i*4+1)*Math.PI*2,r=2500+rand(i*4+2)*6500;stars.set([Math.cos(a)*r,160+rand(i*4+3)*3500,Math.sin(a)*r],i*3)}const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(stars,3));scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0x7599cb,size:1.25,sizeAttenuation:false,transparent:true,opacity:.75})));
// Dense procedural architectural fabric is decorative, not additional monitored devices.
const cityFabric=new THREE.Group();scene.add(cityFabric);cityFabric.visible=false;
const facades=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.12,depthWrite:false}),440);
const facadeEdges=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.27,depthWrite:false}),440);
let fi=0;for(let i=0;i<440;i++){const a=i*2.399963,rr=850+Math.pow(rand(i+1400),.7)*1200,hh=25+Math.pow(rand(i+112),2)*155,ww=16+rand(i+881)*35;obj.position.set(Math.cos(a)*rr,hh/2,Math.sin(a)*rr);obj.scale.set(ww,hh,ww*(.55+rand(i+311)));obj.rotation.y=Math.floor(rand(i+62)*4)*Math.PI/2;obj.updateMatrix();facades.setMatrixAt(fi,obj.matrix);facadeEdges.setMatrixAt(fi,obj.matrix);const c=new THREE.Color().setHSL(.51+rand(i+91)*.22,.68,.29+rand(i+95)*.16);facades.setColorAt(fi,c);facadeEdges.setColorAt(fi,c);fi++}cityFabric.add(facades,outlineInstances(facades,440,.42));
const groundTraces=[];for(const x of [-810,-405,0,405,810]){groundTraces.push(vec(x,1,-940),vec(x,1,980));groundTraces.push(vec(-980,1,x),vec(980,1,x))}const traceGeometry=new THREE.BufferGeometry().setFromPoints(groundTraces);cityFabric.add(new THREE.LineSegments(traceGeometry,new THREE.LineBasicMaterial({color:0x267f96,transparent:true,opacity:.32})));
const districts=new Map(),hits=[],links=[],orbiters=[];let state=null,received=0,focus=null,tour=true,quality='auto',lastFrame=0,lastPoll=0,lastPulse=0,tourIndex=0,nextTour=0,transition=null;
const layout=[['agents','HERMES / AGENTS',-430,-350,385,155,'spire',0xffc175],['mini','MINI / INFRASTRUCTURE',465,-400,330,195,'campus',0x55e9e0],['host','VENGEANCE / CORE',-60,-550,460,170,'setback',0xf55585],['storage','DATA VAULTS',-560,165,220,180,'quad',0x479bff],['network','NETWORK / CASAOS',430,100,285,145,'helix',0x68baff],['media','MEDIA / LIBRARY',650,475,220,170,'crown',0xf06bdc]];
function architecture(parent,shape,h,w,seed,col,pos){const meshes=wireAndFill(shapeParts(shape,h,w,seed),new THREE.Color(col));meshes.fill.material.opacity=.10;meshes.wire.material.opacity=.88;meshes.wire.material.color.multiplyScalar(1.15);meshes.wire.material.depthWrite=false;const g=new THREE.Group();g.position.copy(pos);g.add(meshes.fill,meshes.wire);parent.add(g);return {...meshes,g}}
function label(text,color,size,pos,parent=group){const l=labelSprite(text,{color:'#'+new THREE.Color(color).getHexString(),size,maxChars:55,bg:'rgba(0,9,17,0.7)',fog:false});l.position.copy(pos);parent.add(l);return l}
function disposeLabel(l){if(!l)return;l.parent?.remove(l);l.material.map?.dispose();l.material.dispose()}
function makeDistrict([id,name,x,z,h,w,shape,col],i){const g=new THREE.Group();g.position.set(x,0,z);group.add(g);const shell=architecture(g,shape,h,w,912+i*773,col,vec(0,0,0));const base=glowRing(w*.94,col);base.position.y=2;g.add(base);for(const k of [1.15,1.5]){const r=ring(w*k,col,.28);r.position.y=1;g.add(r)}const pedestal=new THREE.Mesh(new THREE.CylinderGeometry(w*.73,w*.86,9,6),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.12,depthWrite:false}));pedestal.position.y=4;g.add(pedestal);
const pos=vec(x,0,z),marker=label(name,col,23,vec(0,h+48,0),g);const hit=new THREE.Mesh(new THREE.BoxGeometry(w*1.1,h+60,w*1.1),new THREE.MeshBasicMaterial({visible:false}));hit.position.set(0,h/2,0);hit.userData.id=id;g.add(hit);hits.push(hit);
const beacon=new THREE.Group();const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,180,8),new THREE.MeshBasicMaterial({color:0xffbd54,transparent:true,opacity:.52,depthWrite:false}));beam.position.y=h+100;beacon.add(beam);const cap=new THREE.Mesh(new THREE.OctahedronGeometry(8),new THREE.MeshBasicMaterial({color:0xffbd54}));cap.position.y=h+191;beacon.add(cap);beacon.visible=false;g.add(beacon);const d={id,name,g,shell,base,beacon,col,pos,h,w,marker,detail:null,detailText:'',status:'unknown',rows:[],satellites:new Map()};districts.set(id,d);return d}
layout.forEach(makeDistrict);
function satellite(d,key,shape,h,w,index,col){if(d.satellites.has(key))return d.satellites.get(key);const a=index*2.399963+0.3,r=d.w*(1.25+(.21*(index%3))),p=vec(Math.cos(a)*r,0,Math.sin(a)*r);const s=architecture(d.g,shape,h,w,621+index*37,col,p);const b=ring(w*.8,col,.45);b.position.copy(p).setY(1);d.g.add(b);const tag=label(key,col,11,p.clone().setY(h+13),d.g);tag.visible=false;decorateSatellite(s,w,h);b.visible=false;const o={...s,ring:b,key,tag};d.satellites.set(key,o);return o}
// Distinct local landmark structures, using upstream building shapes.
function adorn(d){const g=d.g,col=d.col;for(let i=0;i<12;i++){const a=i*Math.PI/6,rr=d.w*1.75;const p=vec(Math.cos(a)*rr,0,Math.sin(a)*rr);const marker=new THREE.Mesh(new THREE.OctahedronGeometry(3),new THREE.MeshBasicMaterial({color:bright(col,1.3)}));marker.position.copy(p).setY(2);g.add(marker)}const frame=new THREE.Group();for(let i=0;i<3;i++){const r=ring(d.w*(.85+i*.18),col,.18);r.position.y=12+i*6;frame.add(r)}g.add(frame);if(d.id==='agents'){for(let i=0;i<3;i++){const q=new THREE.Mesh(new THREE.TorusGeometry(62+i*17,1.5,5,90),new THREE.MeshBasicMaterial({color:bright(col,1.12),transparent:true,opacity:.65,depthWrite:false}));q.rotation.set(.5+i*.5,i*.8,.4);q.position.y=d.h*.65;g.add(q);orbiters.push({obj:q,base:q.position.y,phase:i})}}if(d.id==='storage'){for(let i=0;i<4;i++){const a=i*Math.PI/2+.785;const arch=new THREE.Mesh(new THREE.TorusGeometry(42,2,5,64,Math.PI),new THREE.MeshBasicMaterial({color:0x50d5bd,transparent:true,opacity:.55}));arch.position.set(Math.cos(a)*d.w*.76,42,Math.sin(a)*d.w*.76);arch.rotation.y=-a;g.add(arch)}}}
// Previous wireframe ornaments retained in source but not rendered in city edition.
function detailLine(g,arr,col,opacity){const geo=new THREE.BufferGeometry().setFromPoints(arr);const ls=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:col,transparent:true,opacity,depthWrite:false}));g.add(ls);return ls}
function shapeDetail(d){const pts=[],g=d.g,w=d.w,h=d.h,shape=layout.find(x=>x[0]===d.id)[6];const parts=shapeParts(shape,h,w,912+layout.findIndex(x=>x[0]===d.id)*773);for(const part of parts){const geo=part.geom;geo.computeBoundingBox();const b=geo.boundingBox;if(geo.type==='BoxGeometry'&&b.max.y-b.min.y>34){const x=(b.max.x-b.min.x)*.5,z=(b.max.z-b.min.z)*.5,y=(b.max.y-b.min.y)*.5;const transform=(X,Y,Z)=>vec(X,Y,Z).applyAxisAngle(vec(0,1,0),part.ry||0).add(vec(part.x,part.y,part.z));for(let k=1;k<Math.min(14,Math.ceil(y/12));k++){const yy=-y+2*y*k/Math.min(14,Math.ceil(y/12));for(const [a,b] of [[[-x,yy,-z],[x,yy,-z]],[[x,yy,-z],[x,yy,z]],[[x,yy,z],[-x,yy,z]],[[-x,yy,z],[-x,yy,-z]]])pts.push(transform(...a),transform(...b))}for(const f of [-.65,0,.65]){pts.push(transform(x*f,-y,-z),transform(x*f,y,-z),transform(x*f,-y,z),transform(x*f,y,z));pts.push(transform(-x,-y,z*f),transform(-x,y,z*f),transform(x,-y,z*f),transform(x,y,z*f))}}geo.dispose()}if(pts.length)d.facade=detailLine(g,pts,d.col,.33)}
for(const d of districts.values()){d.shell.g.visible=false;d.base.visible=false;d.landmark=realisticLandmark(d);d.g.add(d.landmark.group)}
// Decorative surface corridors, central circuit-board routes and glowing junctions.
const roads=new THREE.Group();scene.add(roads);roads.visible=false;const roadLines=[],roadDots=[],roadMat=new THREE.MeshBasicMaterial({color:0x0a2b3a,transparent:true,opacity:.55,depthWrite:false});for(const [a,b] of [['host','agents'],['agents','mini'],['mini','storage'],['storage','media'],['media','network'],['network','host']]){const p=districts.get(a).pos.clone(),q=districts.get(b).pos.clone(),v=q.clone().sub(p),len=v.length(),side=vec(-v.z,0,v.x).normalize();const mid=p.clone().lerp(q,.5);const bed=new THREE.Mesh(new THREE.PlaneGeometry(len,21),roadMat);bed.rotation.set(-Math.PI/2,0,Math.atan2(-v.z,v.x));bed.position.copy(mid).setY(.7);roads.add(bed);for(const n of [-1,1]){const o=side.clone().multiplyScalar(10*n);roadLines.push(p.clone().add(o).setY(2),q.clone().add(o).setY(2))}for(let k=1;k<len/50;k++){const dot=p.clone().lerp(q,k*50/len).setY(2.5);roadDots.push(dot)}}detailLine(roads,roadLines,0x42c5e4,.65);const dg=new THREE.BufferGeometry().setFromPoints(roadDots);roads.add(new THREE.Points(dg,new THREE.PointsMaterial({color:0x66e6ff,size:2.8,transparent:true,opacity:.7})));
const streetLights=createStreetLights(layout);scene.add(streetLights);const districtSigns=createDistrictSigns(districts,scene),architecturalFabric=createArchitectureFabric(scene);
const projection=new THREE.Group();projection.position.set(0,0,195);group.add(projection);const pad=glowRing(45,0x70dfff);pad.position.y=4;projection.add(pad);const beam=new THREE.Mesh(new THREE.CylinderGeometry(120,65,360,32,1,true),new THREE.MeshBasicMaterial({color:0x62d9ff,transparent:true,opacity:.045,side:THREE.DoubleSide,depthWrite:false}));beam.position.y=225;projection.add(beam);const ringDeck=new THREE.Group();projection.add(ringDeck);for(let i=0;i<3;i++){const r=glowRing(50+i*8,0x4cddff);r.position.y=5+i*3;ringDeck.add(r)}const spires=[];for(let i=0;i<8;i++){const a=i*Math.PI/4;spires.push(vec(Math.cos(a)*66,3,Math.sin(a)*66),vec(Math.cos(a)*66,38,Math.sin(a)*66))}detailLine(projection,spires,0x67dfff,.6);const almaTex=new THREE.TextureLoader();let almaSprite=null,amikaAtlas=null,amikaFrame=-1,talkAtlas=null,talkFrame=-1;almaTex.load('/amika-hologram.png',tex=>{tex.colorSpace=THREE.SRGBColorSpace;almaSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xbdefff,transparent:true,opacity:.93,depthWrite:false}));almaSprite.material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat lum=dot(diffuseColor.rgb,vec3(.299,.587,.114)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.82,1.0)*lum*1.65,.78);')};almaSprite.scale.set(245,368,1);almaSprite.position.y=237;projection.add(almaSprite);almaTex.load('/amika-idle-atlas.png',atlas=>{atlas.colorSpace=THREE.SRGBColorSpace;atlas.wrapS=atlas.wrapT=THREE.ClampToEdgeWrapping;atlas.repeat.set(1/6,1/4);atlas.offset.set(0,.75);atlas.generateMipmaps=false;atlas.minFilter=THREE.LinearFilter;atlas.magFilter=THREE.LinearFilter;amikaAtlas=atlas;almaSprite.material.map.dispose();almaSprite.material.map=atlas;almaSprite.material.needsUpdate=true},undefined,()=>{})},undefined,()=>{});almaTex.load('/amika-talk-atlas.png',tex=>{tex.colorSpace=THREE.SRGBColorSpace;tex.repeat.set(1/4,1/2);tex.offset.set(0,.5);tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;tex.magFilter=THREE.LinearFilter;talkAtlas=tex},undefined,()=>{});const almaTag=label('AMIKA / OPERATOR',0x70e7ff,21,vec(0,435,0),projection);const almaHit=new THREE.Mesh(new THREE.BoxGeometry(245,390,120),new THREE.MeshBasicMaterial({visible:false}));almaHit.position.y=235;almaHit.userData.id='alma';projection.add(almaHit);hits.push(almaHit);const realCity=createRealCity(scene,districts,projection);

function route(a,b,color){const p=districts.get(a).pos.clone(),q=districts.get(b).pos.clone(),mid=p.clone().lerp(q,.5);p.y=q.y=6;mid.y=90;const curve=new THREE.CatmullRomCurve3([p,mid,q]);const l=line(curve.getPoints(64),color,.14);const path=new THREE.Mesh(new THREE.TubeGeometry(curve,48,1.1,4,false),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.20,depthWrite:false}));group.add(path);const ground=[p.clone().setY(1),p.clone().lerp(q,.5).setY(1),q.clone().setY(1)];line(ground,color,.18);links.push({a,b,curve,l,path,col:color})}
route('host','agents',0x66d9ff);route('agents','mini',0x9d8fff);route('mini','storage',0x56e4c0);route('mini','media',0xee87d9);route('host','network',0x519eff);route('network','agents',0x6aaeff);route('storage','media',0x68c7ee);
for(const d of []){const ring2=glowRing(d.w*.59,d.col);ring2.position.y=d.h*.42;ring2.rotation.x=Math.PI/2;d.g.add(ring2);orbiters.push({obj:ring2,base:d.h*.42,phase:rand(d.h)*6})}
function valid(x){return fresh()&&x?.status==='ok'&&Date.now()-Date.parse(x.updated)<180000}
function fresh(){return state&&Date.now()-received<25000&&Date.now()-Date.parse(state.updated)<30000}
function rate(n){return n==null?'UNKNOWN':n>=1048576?(n/1048576).toFixed(2)+' MiB/s':(n/1024).toFixed(1)+' KiB/s'}function fmt(n,s=''){return n==null?'UNKNOWN':String(n)+s}
function updateColor(d,status,text,rows){d.status=status;d.rows=rows;d.beacon.visible=status==='warn'||status==='bad';for(const b of d.beacon.children)b.material.color.setHex(palette[status]||d.col);const color=status==='ok'?d.col:palette[status];d.shell.fill.material.color.setHex(color);d.shell.wire.material.color.copy(bright(color,1.15));d.base.material.color.copy(bright(color,1.25));if(d.facade)d.facade.material.color.setHex(color);if(d.landmark)d.landmark.setColor(color);if(d.detailText!==text||d.detailColor!==color){d.detailColor=color;disposeLabel(d.detail);d.detail=label(text,color,16,vec(0,d.h+23,0),d.g);d.detailText=text}}
function updateSat(s,status,col){const c=status==='ok'?col:palette[status];s.fill.material.color.setHex(c);s.wire.material.color.copy(bright(c,1.3));s.ring.material.color.setHex(c);if(s.realLamp)s.realLamp.material.color.setHex(c);if(s.tag)s.tag.material.color.setHex(status==='ok'?0xffffff:c)}
let hermesDistrict=null,signature='';
function upstreamDistrict(h,n){const key=JSON.stringify([h?.activeRuns,h?.activeStreams,n?.counts?.success,n?.counts?.error,n?.active]);if(key===signature)return;signature=key;if(hermesDistrict){group.remove(hermesDistrict.group);hermesDistrict.dispose();hermesDistrict=null}
const rows=[['HERMES WEBUI',fmt(h?.activeRuns)+' active runs'],['LIVE STREAMS',fmt(h?.activeStreams)],['N8N EXECUTIONS',fmt(n?.counts?.success)+' successful / 24h'],['EXECUTION ERRORS',fmt(n?.counts?.error??(n?.status==='ok'?0:null))],['RUNNING WORKFLOWS',fmt(n?.active)]];const data={host:'hermes',title:'MISSION DATA',headings:rows.map(([a],i)=>({level:i===0?1:2,text:a})),blocks:rows.map(([a,b],i)=>({section:i,text:a+' : '+b})),internal:[],external:[],images:[],ice:[]};hermesDistrict=buildDistrict(data,vec(-215,0,115),{loadImage:async()=>null});group.add(hermesDistrict.group);hermesDistrict.group.visible=false}
function broadValid(x,age=420000){return fresh()&&x?.status==='ok'&&Date.now()-Date.parse(x.updated)<age}function update(){if(!state)return;const e=state.extended||{},m=e.mini,h=e.hermes,n=e.n8n,pi=e.pi,net=e.network,ok=fresh(),stat=(v,w=false)=>!v?'unknown':w?'warn':'ok';const host=state.host||'VENGEANCE',em=e.media,tor=e.torrents,hp=e.hostPerf,osCpu=valid(hp)?hp.cpu:state.cpu,mi=e.miniInventory,mh=e.miniHost,ku=e.kuma,piHost=e.piHost,wf=e.workflows,mp=e.miniPhysical,lp=e.localPhysical,ports=e.miniPorts;
updateColor(districts.get('host'),stat(ok,osCpu>=90||state.ram>=90),ok?'CPU '+fmt(osCpu,'%')+' / RAM '+fmt(state.ram,'%'):'TELEMETRY UNKNOWN',[[host,'HOST'],['CPU / '+(valid(hp)?'Windows':'legacy sample'),fmt(osCpu,'%')],['GPU 3D',valid(hp)?fmt(hp.gpu3d,'%'):'UNKNOWN'],['GPU compute',valid(hp)?fmt(hp.gpuCompute,'%'):'UNKNOWN'],['GPU video',valid(hp)?fmt(hp.gpuVideo,'%'):'UNKNOWN'],['RAM',fmt(state.ram,'%')],['Uptime',fmt(state.uptime,' h')]]);
updateColor(districts.get('agents'),stat(valid(h),(valid(n)&&Number(n.counts?.error)>0)||(broadValid(wf)&&wf.latestError>0)),valid(h)?fmt(h.activeRuns)+' ACTIVE / '+(valid(n)?fmt(n.counts?.success||0)+' N8N OK':'N8N UNKNOWN'):'AGENT STATUS UNKNOWN',[['Hermes active runs',valid(h)?fmt(h.activeRuns):'UNKNOWN'],['Active streams',valid(h)?fmt(h.activeStreams):'UNKNOWN'],['n8n success / 24h',valid(n)?fmt(n.counts?.success||0):'UNKNOWN'],['n8n errors / 24h',valid(n)?fmt(n.counts?.error||0):'UNKNOWN'],['n8n running',valid(n)?fmt(n.active):'UNKNOWN'],['Workflows / enabled',broadValid(wf)?wf.active+' / '+wf.total:'UNKNOWN'],['Latest retained errors',broadValid(wf)?String(wf.latestError):'UNKNOWN']]);
const tracked=valid(m)?m.tracked||[]:[],fault=tracked.some(c=>['stopped','unhealthy','missing'].includes(c.status));
updateColor(districts.get('mini'),!valid(m)&&!broadValid(mi)?'unknown':fault||broadValid(mi)&&mi.unhealthy>0?'bad':broadValid(mh)&&mh.ram>=92?'warn':'ok',broadValid(mi)?mi.running+' / '+mi.total+' CONTAINERS'+(broadValid(mh)?' / RAM '+mh.ram+'%':''):valid(m)?fmt(m.running)+' / '+fmt(m.total)+' CONTAINERS':'DOCKER UNKNOWN',[['MINI CPU',broadValid(mh)?fmt(mh.cpu,'%'):'UNKNOWN'],['MINI RAM',broadValid(mh)?fmt(mh.ram,'%'):'UNKNOWN'],['Available RAM',broadValid(mh)?mh.freeMB+' MB':'UNKNOWN'],['Docker health checks',broadValid(mi)?mi.checked+' running containers':'UNKNOWN'],['Running unhealthy',broadValid(mi)?String(mi.unhealthy):'UNKNOWN'],['TCP bindings',broadValid(ports)?ports.reachable+' / '+ports.total+' reachable':'UNKNOWN'],...tracked.map(c=>[c.name,c.status])]);
const disks=valid(m)?m.disks||[]:[],bk=e.backups;updateColor(districts.get('storage'),stat(valid(m),disks.some(d=>d.used>=85)||(valid(bk)&&bk.failed>0)||(broadValid(mp)&&mp.warnings>0)||(broadValid(lp,660000)&&lp.warnings>0)),valid(m)?disks.filter(d=>d.used>=85).length+' CAPACITY WARNINGS':'STORAGE UNKNOWN',[...disks.map(d=>['MINI '+d.name,fmt(d.used,'%')+' / '+fmt(d.freeGB,' GB free')]),['Backuparr latest records',valid(bk)?(bk.apps.length-bk.failed)+' / '+bk.apps.length+' successful':'UNKNOWN'],['Backup manifest entries',valid(bk)?String(bk.manifestEntries):'UNKNOWN'],['MINI physical disk status',broadValid(mp)?mp.healthy+' / '+mp.total+' healthy':'UNKNOWN'],['VENGEANCE physical disk status',broadValid(lp,660000)?lp.healthy+' / '+lp.total+' healthy':'UNKNOWN'],['Restore verification','NOT VERIFIED'],...(valid(bk)?bk.apps.map(x=>['Backup / '+x.app,(x.ok?'OK':'FAILED')+' / '+(x.finished?new Date(x.finished).toLocaleString():'unknown time')]):[])]);
updateColor(districts.get('network'),stat(valid(net)&&(valid(pi)||broadValid(piHost,300000)),(valid(net)&&net.online<net.total)||(broadValid(ku,300000)&&(ku.down>0||ku.stale>0))),broadValid(ku,300000)?ku.up+' UP / '+ku.down+' DOWN / '+ku.stale+' STALE':valid(net)?net.online+' / '+net.total+' PEERS'+(valid(pi)||broadValid(piHost,300000)?' ONLINE':' / PI UNKNOWN'):'NETWORK UNKNOWN',[['Tailscale peers',valid(net)?net.online+' / '+net.total:'UNKNOWN'],['CasaOS root',valid(pi)?fmt(pi.diskUsed,'%'):'UNKNOWN'],['CasaOS uptime',broadValid(piHost,300000)?fmt(Math.round(piHost.uptimeHours/24),' days'):valid(pi)?fmt(Math.round(pi.uptimeHours/24),' days'):'UNKNOWN'],['CasaOS RAM',broadValid(piHost,300000)?fmt(piHost.ram,'%'):'UNKNOWN'],['CasaOS temperature',broadValid(piHost,300000)?fmt(piHost.temperature,' C'):'UNKNOWN'],['Kuma up',broadValid(ku,300000)?String(ku.up):'UNKNOWN'],['Kuma down',broadValid(ku,300000)?String(ku.down):'UNKNOWN'],['Kuma paused / stale',broadValid(ku,300000)?ku.paused+' / '+ku.stale:'UNKNOWN']]);
const mediaNames=['emby','audiobookshelf','navidrome','qbittorrent','sonarr','radarr','jellyseerr'],media=tracked.filter(c=>mediaNames.includes(c.name));updateColor(districts.get('media'),!valid(m)?'unknown':(media.some(c=>c.status!=='running')||(valid(tor)&&(tor.missing||tor.errors))||(broadValid(e.arrHealth,660000)&&e.arrHealth.errors>0))?'warn':'ok',valid(m)?valid(em)?em.playing+' PLAYING / '+media.filter(c=>c.status==='running').length+' SERVICES UP':media.filter(c=>c.status==='running').length+' / '+media.length+' SERVICES RUNNING':'MEDIA UNKNOWN',[...media.map(c=>[c.name,c.status]),['Emby playing',valid(em)?String(em.playing):'UNKNOWN'],['Emby paused',valid(em)?String(em.paused):'UNKNOWN'],['Emby sessions',valid(em)?String(em.sessions):'UNKNOWN'],['qBittorrent items',valid(tor)?String(tor.total):'UNKNOWN'],['Download rate',valid(tor)?rate(tor.downBps):'UNKNOWN'],['Upload rate',valid(tor)?rate(tor.upBps):'UNKNOWN'],['Downloading states',valid(tor)?String(tor.downloading):'UNKNOWN'],['Uploading / forced states',valid(tor)?String(tor.uploading):'UNKNOWN'],['Missing files',valid(tor)?String(tor.missing):'UNKNOWN'],['Transfer errors',valid(tor)?String(tor.errors):'UNKNOWN'],...(broadValid(e.arrHealth,660000)?e.arrHealth.items.map(x=>['Arr / '+x.name,x.status==='ok'?x.errors+' errors / '+x.warnings+' warnings'+(x.queue!=null?' / '+x.queue+' queued':''):'UNKNOWN']):[['Arr application health','UNKNOWN']])]);
for(const [id,items] of [['mini',tracked.filter(c=>!mediaNames.includes(c.name))],['media',media],['storage',disks.map(d=>({name:d.name,status:d.used>=85?'warning':'running'}))]]){const d=districts.get(id);items.forEach((c,i)=>{const s=satellite(d,c.name,['needle','twin','setback','dome','helix','crown','spire'][i%7],65+(i%4)*25,29+(i%3)*6,i,d.col);updateSat(s,c.status==='running'?'ok':c.status==='warning'||c.status==='starting'?'warn':'bad',d.col)});for(const [k,s] of d.satellites)if(!items.some(x=>x.name===k))updateSat(s,'unknown',d.col)}
if(valid(h)||valid(n))upstreamDistrict(valid(h)?h:null,valid(n)?n:null);else if(hermesDistrict){group.remove(hermesDistrict.group);hermesDistrict.dispose();hermesDistrict=null;signature=''}
$('coreReadout').textContent=ok?'CPU '+fmt(osCpu,'%')+'   RAM '+fmt(state.ram,'%')+'   GPU '+(valid(hp)?fmt(hp.gpu3d,'%'):'UNKNOWN'):'CORE / NO CURRENT DATA';const a=ok?state.alerts||[]:[];updateActivity(e,a);updateOps(a);$('status').textContent=ok?'● LIVE // '+new Date(state.updated).toLocaleTimeString():'● TELEMETRY STALE';$('status').className='top-right'+(ok?'':' warn');$('alert').textContent=ok?(a.length?'ATTENTION // '+a.map(x=>x.text).join('  •  '):'SYSTEM WATCH // NO SUSTAINED ALERTS'):'TELEMETRY UNAVAILABLE // CURRENT STATUS UNKNOWN';$('alert').className=a.length?'warn':'';if(focus)showDetail(focus);atlas.render();updateCityHud(ok,a,osCpu)}
const remoteMode=$('voice').disabled;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const centralClock=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hour:'numeric',hourCycle:'h23'});
const reactionStyles={
  attention:{duration:1700,tint:0x90e9ff,lift:4,tilt:.035},
  success:{duration:2400,tint:0x84efd6,lift:-6,tilt:-.025},
  failure:{duration:3900,tint:0xf5c582,lift:2,tilt:.045},
  recovery:{duration:2800,tint:0x8aecd6,lift:5,tilt:-.025},
};
const reactionTint=new THREE.Color();
const padColor=pad.material.color.clone();
let reaction=null,captionUntil=0,knownReactions=null;
let audioEnabled=false,night='auto',activeAudio=null,opsTab=null,lastAlertList=[];
let voiceContext=null,voiceAnalyser=null,voiceSamples=null,voiceRequest=null,stopPlayback=null;
const pendingVoice=new Map(),heardFailures=new Map();
try{night=localStorage.getItem('cyberdeck-immersive-night')||'auto'}catch{}

function isNight(){
  if(night!=='auto') return night==='on';
  const hour=Number(centralClock.format(new Date()));
  return hour>=23||hour<7;
}

function showAlmaCaption(text,duration=6500){
  const caption=$('almaCaption');
  caption.textContent=text;
  caption.hidden=false;
  captionUntil=performance.now()+duration;
}

function reactAsAlma(kind,text){
  reaction={kind,started:performance.now()};
  showAlmaCaption(text);
}

function updateAlmaPose(now){
  const style=reaction&&reactionStyles[reaction.kind];
  const elapsed=style?now-reaction.started:0;
  const amount=style&&elapsed<style.duration?Math.sin(Math.PI*elapsed/style.duration):0;
  const motion=reducedMotion.matches?0:amount;
  almaSprite.position.y+=motion*(style?.lift||0);
  almaSprite.material.rotation=motion*(style?.tilt||0);
  pad.material.color.copy(padColor);
  if(amount) pad.material.color.lerp(reactionTint.setHex(style.tint),amount*.5);
  if(reaction&&elapsed>=style.duration) reaction=null;
}

function stopVoice(){
  voiceRequest?.abort();
  stopPlayback?.();
}

function ensureVoice(){
  try{
    if(!voiceContext) voiceContext=new (window.AudioContext||window.webkitAudioContext)();
    return voiceContext.resume();
  }catch{return Promise.resolve()}
}

function voicePaused(){
  return remoteMode||isNight()||document.hidden||$('almaPanel').classList.contains('open');
}

function nightUI(){
  document.body.classList.toggle('night',isNight());
  $('night').textContent='NIGHT '+night.toUpperCase();
  if(voicePaused()){
    pendingVoice.clear();
    if(activeAudio||voiceRequest) stopVoice();
  }
}

$('night').onclick=()=>{
  night=night==='auto'?'on':night==='on'?'off':'auto';
  try{localStorage.setItem('cyberdeck-immersive-night',night)}catch{}
  nightUI();
};
nightUI();
document.addEventListener('visibilitychange',nightUI);
$('voice').onclick=()=>{
  audioEnabled=!audioEnabled;
  $('voice').textContent=audioEnabled?'VOICE ON':'VOICE OFF';
  $('voice').classList.toggle('active',audioEnabled);
  pendingVoice.clear();
  heardFailures.clear();
  if(audioEnabled) ensureVoice().catch(()=>{});
  else stopVoice();
};

async function announce(event){
  if(voiceRequest||activeAudio||voicePaused()) return 'retry';
  const brief=$('brief');
  const request=new AbortController();
  voiceRequest=request;
  brief.disabled=true;
  brief.textContent='SYNTHESIZING';
  let url=null,dispose=null;
  try{
    const r=await fetch('/api/announce',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({key:event?.id||'briefing'}),
      signal:AbortSignal.any([request.signal,AbortSignal.timeout(110_000)])});
    if(r.status===429) return 'retry';
    if(!r.ok) throw Error('voice unavailable ('+r.status+')');
    const blob=await r.blob();
    if(request.signal.aborted||voicePaused()) return;
    url=URL.createObjectURL(blob);
    const player=new Audio(url);
    activeAudio=player;
    let source=null,analyser=null;
    dispose=()=>{
      if(url){URL.revokeObjectURL(url);url=null}
      source?.disconnect();
      analyser?.disconnect();
      if(activeAudio===player){
        stopPlayback=null;
        activeAudio=null;
        voiceAnalyser=null;
        voiceSamples=null;
      }
      brief.textContent='BRIEF ME';
      brief.disabled=false;
    };
    stopPlayback=()=>{player.pause();dispose()};
    player.addEventListener('ended',()=>{
      if(activeAudio===player){
        if(event?.kind==='failure') heardFailures.set(event.id,Date.now());
        if(event?.kind==='recovery') heardFailures.delete(event.incident);
      }
      dispose();
    },{once:true});
    player.addEventListener('error',dispose,{once:true});
    if(voiceContext){
      analyser=voiceContext.createAnalyser();
      analyser.fftSize=256;
      source=voiceContext.createMediaElementSource(player);
      source.connect(analyser);
      analyser.connect(voiceContext.destination);
      voiceAnalyser=analyser;
      voiceSamples=new Uint8Array(analyser.fftSize);
    }
    await player.play();
    if(request.signal.aborted||activeAudio!==player) return;
    brief.textContent='SPEAKING';
    if(event) showAlmaCaption(event.text);
  }catch(e){
    if(dispose) dispose();
    else if(url) URL.revokeObjectURL(url);
    if(!request.signal.aborted&&(!event||!e.message.endsWith('(409)'))){
      $('voice').title='Alma voice unavailable';
      showAlmaCaption('Voice unavailable. See the activity panel for details.');
    }
  }finally{
    voiceRequest=null;
    if(!activeAudio){
      brief.disabled=false;
      brief.textContent='BRIEF ME';
    }
  }
}

$('brief').onclick=()=>{
  if(remoteMode){
    const text=!fresh()?'Current status is unavailable.':
      lastAlertList.length?lastAlertList[0].text:'No active Cyberdeck alerts.';
    showAlmaCaption(text);
    return;
  }
  if(voicePaused()){showAlmaCaption('Voice is paused.');return}
  ensureVoice().then(()=>announce(null)).catch(()=>showAlmaCaption('Voice unavailable.'));
};

function updateAlmaReactions(events){
  if(!Array.isArray(events)) return;
  const now=Date.now();
  const recent=events.filter(event=>now-event.seenAt<120_000);
  const current=new Set(recent.map(event=>event.id));
  const incoming=knownReactions?recent.filter(event=>!knownReactions.has(event.id)):[];
  knownReactions=current;
  const newest=incoming.findLast(event=>event.kind==='failure')||incoming.at(-1);
  if(newest) reactAsAlma(newest.kind,newest.text);

  for(const [id,at] of heardFailures) if(now-at>24*60*60_000) heardFailures.delete(id);
  for(const event of recent) if(event.kind==='recovery') pendingVoice.delete(event.incident);
  if(!audioEnabled||voicePaused()){
    pendingVoice.clear();
    return;
  }
  for(const event of incoming){
    if(event.voice&&(event.kind==='failure'||heardFailures.has(event.incident))) pendingVoice.set(event.id,event);
  }
  for(const [id] of pendingVoice) if(!current.has(id)) pendingVoice.delete(id);
  if(activeAudio||voiceRequest) return;
  const next=pendingVoice.values().next().value;
  if(next) announce(next).then(result=>{if(result!=='retry') pendingVoice.delete(next.id)});
}

let priorActivity=null,eventLineUntil=0,replayUntil=0;function districtForAlert(key){return /^(MINI|VENGEANCE)[A-Z]:|backup|disk-health/.test(key)?'storage':/cron|hermes|n8n|workflow/.test(key)?'agents':/^mini-/.test(key)?'mini':/cpu|ram|gpu/.test(key)?'host':/pi|network|kuma/.test(key)?'network':/torrent|emby|arr-health/.test(key)?'media':'mini'}
function emitActivity(a,b,text,col){const l=links.find(x=>x.a===a&&x.b===b||x.a===b&&x.b===a);if(l)for(let i=0;i<4;i++)points.spawn(l.curve,new THREE.Color(col).multiplyScalar(1.7),2.5+i*.12,l.a!==a,0);$('activity').textContent='EVENT // '+text;eventLineUntil=performance.now()+20000}
function updateActivity(e,alerts){if(!fresh())return;const c={n8n:valid(e.n8n)?Number(e.n8n.counts?.success||0):null,playing:valid(e.media)?Number(e.media.playing):null,runs:valid(e.hermes)?Number(e.hermes.activeRuns):null,backup:valid(e.backups)?e.backups.apps.map(v=>v.finished).sort().at(-1):null,alerts:new Set(alerts.map(x=>x.key))};const old=priorActivity;priorActivity=c;if(!old)return;
if(c.n8n!=null&&old.n8n!=null&&c.n8n>old.n8n)emitActivity('agents','mini','n8n success count rose by '+(c.n8n-old.n8n)+' in rolling 24h window',0xfff5bd);
if(c.playing!=null&&old.playing!=null&&c.playing>old.playing)emitActivity('mini','media','Emby playback count increased',0xff8cf2);
if(c.runs!=null&&old.runs!=null&&c.runs!==old.runs)emitActivity('host','agents','Hermes active runs changed to '+c.runs,0xd6b4ff);
if(c.backup&&old.backup&&c.backup>old.backup)emitActivity('mini','storage','New Backuparr completion record',0x9affd6);
const raised=alerts.find(x=>!old.alerts.has(x.key));if(raised){const id=districtForAlert(raised.key);const d=districts.get(id);if(d){const l=links.find(x=>x.a===id||x.b===id);if(l)emitActivity(l.a,l.b,raised.text,0xffb34d)}if(tour&&!isNight()&&!$('almaPanel').classList.contains('open')){fly(id);nextTour=performance.now()+24000}}}
function updateOps(alerts){
  nightUI();
  lastAlertList=alerts;
  if(fresh()) updateAlmaReactions(state.almaReactions);
  if(opsTab) renderOps(opsTab);
}
function opRow(p,a,b){const r=document.createElement('div');r.className='row';for(const x of [a,b]){const s=document.createElement('span');s.textContent=x;r.append(s)}p.append(r)}
function renderOps(tab){opsTab=tab;focus=null;const p=$('detail');const scroll=p.scrollTop;p.replaceChildren();const h=document.createElement('h2');h.textContent=tab==='jobs'?'HERMES / SCHEDULED OPERATIONS':'INCIDENT JOURNAL';p.append(h);if(tab==='jobs'){const c=state?.extended?.cron;if(!valid(c)){opRow(p,'Scheduler telemetry','UNKNOWN')}else{opRow(p,'Homelab profile enabled',String(c.enabled));opRow(p,'Paused / disabled',String(c.paused));opRow(p,'Last status error',String(c.failed));opRow(p,'Ticker heartbeat',c.heartbeat?new Date(c.heartbeat).toLocaleTimeString():'UNKNOWN');for(const j of c.jobs||[])opRow(p,j.name,j.lastStatus.toUpperCase()+' / '+(j.nextRun?new Date(j.nextRun).toLocaleString():'no next run'))}}else{for(const a of lastAlertList)opRow(p,'ACTIVE ALERT',a.text);for(const v of state?.incidents||[]){const row=document.createElement('button');row.className='incidentReplay';row.type='button';row.textContent=new Date(v.at).toLocaleString()+' | '+v.event.toUpperCase()+' | '+v.text;row.title='Replay location of recorded incident';row.onclick=()=>replayIncident(v);p.append(row)}if(!lastAlertList.length&&!state?.incidents?.length)opRow(p,'No recorded incidents','—');const note=document.createElement('p');note.textContent='No longer reported is not proof of recovery.';p.append(note)}const close=document.createElement('button');close.textContent='CLOSE';close.onclick=()=>{opsTab=null;p.classList.remove('open')};p.append(close);p.classList.add('open');p.scrollTop=scroll}
$('jobs').onclick=()=>{disableTour();renderOps('jobs')};$('incidents').onclick=()=>{disableTour();renderOps('incidents')};$('alert').onclick=()=>{disableTour();const key=lastAlertList[0]?.key||'';const id=districtForAlert(key);if(lastAlertList.length)fly(id);renderOps('incidents')};
function replayIncident(v){disableTour();opsTab=null;focus=null;$('detail').classList.remove('open');const id=districtForAlert(v.key);fly(id);const d=districts.get(id),l=links.find(x=>x.a===id||x.b===id);if(l)for(let i=0;i<4;i++)points.spawn(l.curve,new THREE.Color(0x8ed0ff),3+i*.15,l.b===id,0);$('replay').textContent='HISTORICAL EVENT / '+new Date(v.at).toLocaleString()+' / '+v.event.toUpperCase()+' / '+v.text;$('replay').hidden=false;replayUntil=performance.now()+18000}function trendPanel(id){const series=id==='host'?[['CPU','cpu','#73e5ff'],['RAM','ram','#b7a1ff'],['GPU 3D','gpu','#5ae9ac']]:id==='media'?[['Down','down','#73e5ff'],['Up','up','#ee8ddd']]:[];const samples=(state?.history||[]).slice(-120);if(!series.length)return null;const block=document.createElement('section');block.className='trend';const head=document.createElement('div');head.className='trendTitle';head.textContent='OBSERVED TREND / '+samples.length+' SAMPLES';block.append(head);if(samples.length<2){const note=document.createElement('p');note.textContent='Collecting samples every 30 seconds.';block.append(note);return block}const canvas=document.createElement('canvas');canvas.width=480;canvas.height=142;canvas.style.width='100%';canvas.style.height='auto';canvas.style.touchAction='auto';const ctx=canvas.getContext('2d');const max=id==='host'?100:Math.max(1024,...samples.flatMap(x=>series.map(([,k])=>Number(x[k])||0)));ctx.strokeStyle='#1c3d50';ctx.lineWidth=1;for(const y of [12,52,92,132]){ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(472,y);ctx.stroke()}for(const [name,key,color] of series){ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.beginPath();let open=false;samples.forEach((v,i)=>{if(v[key]==null){open=false;return}const x=8+i*464/(samples.length-1),y=132-Math.max(0,Math.min(1,v[key]/max))*120;if(open)ctx.lineTo(x,y);else ctx.moveTo(x,y);open=true});ctx.stroke()}block.append(canvas);const labels=document.createElement('div');labels.className='trendLabels';for(const [name,,color] of series){const el=document.createElement('span');el.textContent=name;el.style.color=color;labels.append(el)}block.append(labels);const span=document.createElement('p');span.textContent='Last '+Math.max(1,Math.round((Date.parse(samples.at(-1).at)-Date.parse(samples[0].at))/60000))+' min / '+(id==='host'?'0-100%':rate(max)+' scale')+' / retained in memory';block.append(span);return block}
function updateCityHud(ok,alerts,cpu){const records=monitorRows(state);$('hudCpu').textContent=ok?fmt(cpu,'%'):'--';$('hudRam').textContent=ok?fmt(state.ram,'%'):'--';$('hudAlerts').textContent=ok?String(alerts.length):'--';$('hudRecords').textContent=String(records.length);$('hudFaults').textContent=String(records.filter(r=>r.kind==='bad').length);for(const d of districts.values()){const el=$('district-'+d.id);if(el){el.dataset.status=d.status;el.querySelector('small').textContent=d.status==='ok'?'Observed online':d.status==='warn'?'Attention':d.status==='bad'?'Fault':'Unavailable'}}}function showDetail(id){opsTab=null;const d=districts.get(id);if(!d)return;focus=id;const p=$('detail');const scroll=p.scrollTop;p.replaceChildren();const h=document.createElement('h2');h.textContent=d.name;const desc=document.createElement('p');desc.textContent=d.detailText;p.append(h,desc);for(const [a,b] of d.rows){const r=document.createElement('div');r.className='row';for(const t of [a,b]){const s=document.createElement('span');s.textContent=t;r.append(s)}p.append(r)}const note=document.createElement('p');note.textContent=id==='media'?'Emby sessions and qBittorrent transfer counters are live. Uploading states may include forced seeding; rate measures actual transfer.':id==='storage'?'Backuparr run records are observed results, not proof of restore readiness.':'Latest observed telemetry; unknown is not healthy.';p.append(note);const trend=trendPanel(id);if(trend)p.append(trend);const close=document.createElement('button');close.textContent='CLOSE';close.onclick=()=>{focus=null;p.classList.remove('open')};p.append(close);p.classList.add('open');p.scrollTop=scroll}
let lastTransferPulse=0;let streetMode=false;let theater=false;let flightMode=false,flightIndex=0,flightNext=0;const flightPlan=['agents','host','network','media','storage','mini','amika'];function fly(id,detail=false){const d=districts.get(id);if(!d)return;const to=d.pos.clone().add(streetMode?vec(250,105,520):vec(320,d.h*.6+155,610)),target=d.pos.clone().add(vec(0,d.h*(streetMode?.43:.55),0));transition={start:performance.now(),from:camera.position.clone(),fromTarget:controls.target.clone(),to,target,street:streetMode};if(detail)showDetail(id)}
function home(){focus=null;opsTab=null;$('detail').classList.remove('open');transition={start:performance.now(),from:camera.position.clone(),fromTarget:controls.target.clone(),to:vec(24,315,1300),target:vec(0,180,25)}}
function disableTour(){flightMode=false;$('flight').classList.remove('active');$('flight').textContent='FLYTHROUGH';tour=false;$('tour').classList.remove('active');$('tour').textContent='AUTO TOUR OFF'}
$('flight').onclick=()=>{if(flightMode){disableTour();return}disableTour();flightMode=true;flightIndex=0;flightNext=performance.now();$('flight').classList.add('active');$('flight').textContent='STOP FLIGHT';focus=null;opsTab=null;$('detail').classList.remove('open')};$('tour').onclick=()=>{flightMode=false;$('flight').classList.remove('active');$('flight').textContent='FLYTHROUGH';tour=!tour;$('tour').classList.toggle('active',tour);$('tour').textContent=tour?'AUTO TOUR':'AUTO TOUR OFF';nextTour=performance.now()+4000};
$('street').onclick=()=>{streetMode=!streetMode;$('street').classList.toggle('active',streetMode);$('street').textContent=streetMode?'STREET VIEW ON':'STREET VIEW';if(streetMode){disableTour();fly(focus||'agents',false)}else home()};$('home').onclick=()=>{disableTour();streetMode=false;$('street').classList.remove('active');$('street').textContent='STREET VIEW';home()};for(const id of ['agents','mini','storage','network','media'])$(id).onclick=()=>{disableTour();fly(id,true)};
$('fx').onclick=()=>{quality=quality==='auto'?'eco':quality==='eco'?'balanced':quality==='balanced'?'cinema':'auto';$('fx').textContent=(quality==='cinema'?'HIGH':quality.toUpperCase())+' FX'};
$('theater').onclick=()=>{theater=!theater;document.body.classList.toggle('theater',theater);$('theater').classList.toggle('active',theater);$('theater').textContent=theater?'EXIT CINEMA':'CINEMA VIEW';if(theater){focus=null;opsTab=null;$('detail').classList.remove('open')}};window.addEventListener('keydown',e=>{if(e.key==='Escape'&&theater)$('theater').click()});$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});
$('alma').onclick=()=>{if($('almaPanel').classList.contains('open'))return;pendingVoice.clear();stopVoice();disableTour();transition={start:performance.now(),from:camera.position.clone(),fromTarget:controls.target.clone(),to:projection.position.clone().add(vec(130,96,260)),target:projection.position.clone().add(vec(0,80,0))};const f=document.createElement('iframe');f.title='Amika / Hermes voice interface';f.allow='microphone; autoplay';f.src='http://127.0.0.1:53000/use?kiosk=1&cyberdeck=1';$('almaMount').append(f);$('almaPanel').classList.add('open')};$('closeAlma').onclick=()=>{$('almaMount').replaceChildren();$('almaPanel').classList.remove('open')};
controls.addEventListener('start',()=>{transition=null;disableTour()});let down=null;view.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);view.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const r=view.getBoundingClientRect(),p=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),ray=new THREE.Raycaster();ray.setFromCamera(p,camera);const hit=ray.intersectObjects(hits)[0];if(hit){disableTour();hit.object.userData.id==='alma'?reactAsAlma('attention','Alma is here.'):fly(hit.object.userData.id,true)}});
async function poll(){try{const r=await fetch('/api/state',{cache:'no-store',signal:AbortSignal.timeout(4000)});if(!r.ok)throw Error('HTTP');state=await r.json();received=Date.now();update()}catch{if(state)update()}}
for(const d of districts.values())$('district-'+d.id)?.addEventListener('click',()=>{disableTour();fly(d.id,true)});$('overviewAtlas').onclick=()=>$('atlas').click();const atlas=createMonitorAtlas({getState:()=>state,onOpen:()=>{disableTour();focus=null;opsTab=null;$('detail').classList.remove('open')},onFocus:id=>{disableTour();fly(id,true)}});poll();setInterval(poll,5000);let prev=performance.now();let lastQuality=null;
function frame(now){requestAnimationFrame(frame);const hp=state?.extended?.hostPerf;const loadCpu=valid(hp)?hp.cpu:(state?.cpu||0);const low=quality==='eco'||(quality==='auto'&&(isNight()||loadCpu>=80||(state?.ram||0)>=90||(valid(hp)&&Math.max(hp.gpu3d||0,hp.gpuCompute||0)>=90)||$('almaPanel').classList.contains('open')));const fps=document.hidden?1:low?15:quality==='balanced'?24:30;if(now-lastFrame<1000/fps)return;lastFrame=now;const dt=Math.min(.08,(now-prev)/1000);prev=now;const t=now/1000;if(almaSprite){almaSprite.material.opacity=(isNight()?.48:.93)+Math.sin(t*2)*.025;almaSprite.position.y=237+Math.sin(t*.9)*2;updateAlmaPose(now);if(talkAtlas&&voiceAnalyser&&voiceSamples&&activeAudio&&!activeAudio.paused){voiceAnalyser.getByteTimeDomainData(voiceSamples);let sum=0;for(const v of voiceSamples){const x=(v-128)/128;sum+=x*x}const level=Math.sqrt(sum/voiceSamples.length);const f=Math.min(7,Math.max(0,Math.round(level*26)));if(almaSprite.material.map!==talkAtlas){almaSprite.material.map=talkAtlas;almaSprite.material.needsUpdate=true}if(f!==talkFrame){talkFrame=f;talkAtlas.offset.set((f%4)/4,1-(Math.floor(f/4)+1)/2)}}else if(amikaAtlas){if(almaSprite.material.map!==amikaAtlas){almaSprite.material.map=amikaAtlas;almaSprite.material.needsUpdate=true}talkFrame=-1;const frame=Math.floor(t*8)%24;if(frame!==amikaFrame){amikaFrame=frame;amikaAtlas.offset.set((frame%6)/6,1-(Math.floor(frame/6)+1)/4)}}}if(captionUntil&&now>captionUntil){captionUntil=0;$('almaCaption').hidden=true}if(replayUntil&&now>replayUntil){replayUntil=0;$('replay').hidden=true}if(eventLineUntil&&now>eventLineUntil){eventLineUntil=0;$('activity').textContent='EVENT WATCH // AWAITING NEW ACTIVITY'}for(const d of districts.values()){const near=camera.position.distanceTo(d.pos)<730;for(const sat of d.satellites.values())if(sat.tag)sat.tag.visible=near&&d.status!=='unknown'}const profile=low?'eco':quality==='balanced'?'balanced':'high';if(profile!==lastQuality){lastQuality=profile;streetLights.visible=true;$('qualityState').textContent=low?'ECO / 15 FPS':profile==='balanced'?'BALANCED / 24 FPS':'HIGH / 30 FPS';renderer.setPixelRatio(Math.min(devicePixelRatio,low?.95:profile==='balanced'?1.15:1.5));composer.setPixelRatio(renderer.getPixelRatio());renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);bloom.strength=low?.34:.58;bloom.threshold=.68}
if(flightMode&&!transition&&now>=flightNext){const id=flightPlan[flightIndex++%flightPlan.length];const d=districts.get(id);const p=d?d.pos:projection.position;const h=d?d.h:425;const angle=flightIndex*1.77;const to=p.clone().add(vec(Math.cos(angle)*Math.max(460,h*1.45),Math.max(125,h*.49),Math.sin(angle)*Math.max(460,h*1.45)));const target=p.clone().add(vec(0,h*.52,0));transition={start:now,from:camera.position.clone(),fromTarget:controls.target.clone(),to,target,street:true,duration:6000};flightNext=now+10000}if(tour&&!transition&&now>nextTour&&!isNight()){nextTour=now+20000;if(tourIndex===0)home();else fly(['agents','mini','storage','network','media'][tourIndex-1]);tourIndex=(tourIndex+1)%6}
if(transition){const u=Math.min(1,(now-transition.start)/(transition.duration||3400)),e=u*u*(3-2*u);camera.position.lerpVectors(transition.from,transition.to,e);if(transition.street)camera.position.y+=Math.sin(u*Math.PI)*(transition.duration?90:170);controls.target.lerpVectors(transition.fromTarget,transition.target,e);if(u===1)transition=null}else if(tour&&!low){const off=camera.position.clone().sub(controls.target);off.applyAxisAngle(vec(0,1,0),dt*.016);camera.position.copy(controls.target).add(off)}
controls.update();atmosphere.update(t,low,isNight());districtSigns.update(camera,low);architecturalFabric.visible=false;realCity.update(t,low,quality==='cinema'&&!matchMedia('(pointer: coarse)').matches);for(const o of orbiters){o.obj.position.y=o.base+Math.sin(t*.7+o.phase)*7;o.obj.rotation.z=t*.04}
if(fresh()&&!low&&now-lastPulse>3400){lastPulse=now;for(const l of links){if(districts.get(l.a).status!=='unknown'&&districts.get(l.b).status!=='unknown')points.spawn(l.curve,new THREE.Color(l.col).multiplyScalar(1.3),2.2,false,0)}}
if(!low&&valid(state?.extended?.torrents)&&now-lastTransferPulse>1000){lastTransferPulse=now;const q=state.extended.torrents,l=links.find(x=>x.a==='mini'&&x.b==='media');if(l){if(q.downBps>0)points.spawn(l.curve,new THREE.Color(0x64eaff).multiplyScalar(1.6),2.5,false,q.downBps);if(q.upBps>0)points.spawn(l.curve,new THREE.Color(0xffa5ed).multiplyScalar(1.6),2.5,true,q.upBps)}}points.update(dt);if(hermesDistrict)hermesDistrict.update(t,camera.position);cyber.uniforms.time.value=t;cyber.uniforms.glitch.value=0;composer.render(dt)}
nextTour=performance.now()+18000;requestAnimationFrame(frame);addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight)});view.addEventListener('webglcontextlost',e=>{$('error').style.display='block';$('error').textContent='WEBGL CONTEXT LOST // reload or use legacy dashboard'});
window.__tornglass={get state(){return {districts:districts.size,upstreamDistrict:!!hermesDistrict,telemetry:!!fresh(),quality,avatar:'Amika',avatarAnimated:!!amikaAtlas,avatarFrame:amikaFrame,talkAtlas:!!talkAtlas,talkFrame,voicePlaying:!!activeAudio&&!activeAudio.paused,landmarks:[...districts.values()].filter(d=>d.landmark).length,cityBuildings:realCity.buildings,cityProfile:lastQuality,theater,flightMode,signs:districtSigns.size,replaying:!!replayUntil,monitorCount:monitorRows(state).length,atlasOpen:atlas.isOpen(),triangles:renderer.info.render.triangles}},home,fly};
