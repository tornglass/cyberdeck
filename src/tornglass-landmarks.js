import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export function buildLandmark(kind,w,h,color){
  const group=new THREE.Group(),parts=[],lines=[],glass=[],lights=[];
  function piece(geo,x=0,y=0,z=0,rx=0,ry=0,rz=0,type='solid'){
    geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);
    const clean=geo.index?geo.toNonIndexed():geo.clone();
    for(const a of Object.keys(clean.attributes))if(a!=='position')clean.deleteAttribute(a);
    (type==='glass'?glass:type==='light'?lights:parts).push(clean);
    if(type!=='light')lines.push(new THREE.EdgesGeometry(geo,24));geo.dispose();
  }
  const box=(a,b,c,x,y,z,type='solid')=>piece(new THREE.BoxGeometry(a,b,c),x,y,z,0,0,0,type);
  const cyl=(a,b,c,x,y,z,n=8,type='solid')=>piece(new THREE.CylinderGeometry(a,b,c,n,1),x,y,z,0,0,0,type);
  const tor=(r,t,x,y,z,rx=0,ry=0,rz=0,type='light',arc=Math.PI*2)=>piece(new THREE.TorusGeometry(r,t,5,48,arc),x,y,z,rx,ry,rz,type);
  const strut=(a,b,r,type='solid')=>{const v=b.clone().sub(a),m=a.clone().lerp(b,.5),geo=new THREE.CylinderGeometry(r,r,v.length(),5);geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()));piece(geo,m.x,m.y,m.z,0,0,0,type)};
  cyl(w*.73,w*.92,12,0,6,0,8);tor(w*.78,1.1,0,13,0,Math.PI/2);
  if(kind==='agents'){
    for(let j=0;j<6;j++){const a=j*Math.PI/3,r=w*.58,x=Math.cos(a)*r,z=Math.sin(a)*r;strut(V(x,14,z),V(x*.38,h*.86,z*.38),3);strut(V(x,14,z),V(x*.62,h*.38,z*.62),1.6,'light')}
    for(let j=0;j<5;j++){const y=42+j*(h*.70/4),r=w*(.54-j*.07);cyl(r,r*1.10,12,0,y,0,6,'glass');tor(r,1.5,0,y+7,0,Math.PI/2)}
    cyl(w*.15,w*.22,h*.69,0,h*.37,0,6,'glass');piece(new THREE.OctahedronGeometry(w*.24),0,h*.91,0,0,.3,0,'glass');
    tor(w*.35,2,0,h*.91,0,0,.3,0);tor(w*.41,1.4,0,h*.91,0,Math.PI/2);cyl(0,3,h*.15,0,h*.99,0,5,'light');
  }else if(kind==='storage'){
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.785,r=w*.42,x=Math.cos(a)*r,z=Math.sin(a)*r;const hh=h*(.65+.10*(i%2));cyl(w*.23,w*.29,hh,x,hh/2+12,z,8,'glass');for(let k=0;k<7;k++)tor(w*.245,1.6,x,18+k*(hh-10)/6,z,Math.PI/2);piece(new THREE.ConeGeometry(w*.23,22,8),x,hh+23,z,0,0,0,'solid')}
    cyl(w*.17,w*.24,h*.84,0,h*.42,0,8,'glass');tor(w*.64,2,0,h*.22,0,Math.PI/2);tor(w*.64,1.5,0,h*.56,0,Math.PI/2);
  }else if(kind==='network'){
    const n=6;for(let i=0;i<n;i++){const a=i*Math.PI*2/n;strut(V(Math.cos(a)*w*.57,12,Math.sin(a)*w*.57),V(Math.cos(a)*w*.10,h*.97,Math.sin(a)*w*.10),2.4)}
    for(let i=0;i<6;i++)tor(w*(.52-i*.052),1.5,0,25+i*h*.145,0,Math.PI/2);
    for(let i=0;i<3;i++){const a=i*Math.PI*2/3;piece(new THREE.CylinderGeometry(w*.24,w*.12,12,16,1,true),Math.cos(a)*w*.45,h*.64,Math.sin(a)*w*.45,Math.PI/3,a,0,'glass')}
    piece(new THREE.IcosahedronGeometry(w*.18,1),0,h*.91,0,0,0,0,'glass');cyl(0,2,h*.18,0,h*1.01,0,5,'light');
  }else if(kind==='media'){
    piece(new THREE.SphereGeometry(w*.52,24,12,0,Math.PI*2,0,Math.PI*.52),0,h*.32,0,0,0,0,'glass');
    for(let i=0;i<3;i++){tor(w*(.53+i*.055),2,0,h*.50,0,Math.PI/2+i*.35,0,i*.6);tor(w*(.27+i*.10),1.3,0,22+i*13,0,Math.PI/2)}
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;strut(V(Math.cos(a)*w*.65,12,Math.sin(a)*w*.65),V(Math.cos(a)*w*.32,h*.8,Math.sin(a)*w*.32),2.3)}
    piece(new THREE.OctahedronGeometry(w*.17),0,h*.96,0,0,0,0,'light');
  }else if(kind==='mini'){
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5,r=w*.43,x=Math.cos(a)*r,z=Math.sin(a)*r,hh=h*(.57+.1*(i%3));cyl(w*.17,w*.23,hh,x,hh/2+12,z,6,'glass');for(let j=0;j<7;j++)tor(w*.19,1.1,x,18+j*(hh-5)/6,z,Math.PI/2);strut(V(x,hh+12,z),V(x*.1,h*.92,z*.1),3,'solid')}
    cyl(w*.16,w*.22,h*.82,0,h*.42,0,6,'glass');tor(w*.59,1.6,0,h*.27,0,Math.PI/2);tor(w*.59,1.6,0,h*.45,0,Math.PI/2);cyl(w*.22,w*.30,11,0,h*.94,0,6,'glass');tor(w*.22,1.2,0,h*.94+6,0,Math.PI/2);
  }else{
    for(let k=0;k<4;k++){const a=k*Math.PI/2+.785,r=w*.43;strut(V(Math.cos(a)*r,13,Math.sin(a)*r),V(Math.cos(a)*r*.30,h*.90,Math.sin(a)*r*.30),3)}
    for(let k=0;k<6;k++){const r=w*(.55-k*.054),y=26+k*(h*.72/5);cyl(r,r*1.04,24,0,y,0,4,'glass');tor(r*.90,1.5,0,y+12,0,Math.PI/2)}
    piece(new THREE.OctahedronGeometry(w*.20),0,h*.91,0,0,0,0,'glass');cyl(0,3,h*.14,0,h*.99,0,5,'light');
  }
  const solidMat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.075,depthWrite:false,side:THREE.DoubleSide});
  const glassMat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide});
  const edgeMat=new THREE.LineBasicMaterial({color,transparent:true,opacity:.68,depthWrite:false});
  const lightMat=new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(1.10),transparent:true,opacity:.48,depthWrite:false});
  function add(arr,mat,isLine=false){if(!arr.length)return;const merged=mergeGeometries(arr,false);for(const a of arr)a.dispose();if(merged)group.add(isLine?new THREE.LineSegments(merged,mat):new THREE.Mesh(merged,mat))}
  add(parts,solidMat);add(glass,glassMat);add(lights,lightMat);add(lines,edgeMat,true);
  return {group,setColor(c){solidMat.color.setHex(c);glassMat.color.setHex(c);edgeMat.color.setHex(c);lightMat.color.setHex(c).multiplyScalar(1.10)}};
}
export function createStreetLights(layout){
 const g=new THREE.Group(),posts=[],bulbs=[],strips=[],nodes=layout.map(x=>({x:x[2],z:x[3],w:x[5]}));
 const pairs=[[0,1],[1,3],[3,5],[5,4],[4,2],[2,0]];
 for(const [ai,bi] of pairs){const a=nodes[ai],b=nodes[bi],delta=V(b.x-a.x,0,b.z-a.z),len=delta.length(),v=delta.normalize(),side=V(-v.z,0,v.x);for(let d=a.w+55;d<len-b.w-35;d+=72){for(const sign of [-1,1]){const p=V(a.x,0,a.z).addScaledVector(v,d).addScaledVector(side,sign*21);posts.push(p);bulbs.push(p.clone().setY(28));strips.push(p.clone().setY(1.1))}}}
 const instance=(points,geo,mat,height)=>{const m=new THREE.InstancedMesh(geo,mat,points.length);const matrix=new THREE.Matrix4();points.forEach((p,i)=>{matrix.makeTranslation(p.x,p.y+height,p.z);m.setMatrixAt(i,matrix)});g.add(m)};
 instance(posts,new THREE.CylinderGeometry(.8,1.3,28,5),new THREE.MeshBasicMaterial({color:0x155a79,transparent:true,opacity:.65}),14);
 instance(bulbs,new THREE.SphereGeometry(2.1,6,4),new THREE.MeshBasicMaterial({color:0x77dcff}),0);
 instance(strips,new THREE.BoxGeometry(7,.8,2),new THREE.MeshBasicMaterial({color:0x37a4e6,transparent:true,opacity:.67}),0);
 return g;
}
