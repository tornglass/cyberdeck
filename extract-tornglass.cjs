const fs=require('fs'),path=require('path');const root=__dirname;const net=fs.readFileSync(path.join(root,'src/net.js'),'utf8'),ren=fs.readFileSync(path.join(root,'src/renderer.js'),'utf8');function grab(a,b,s){const i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<0)throw Error('upstream anchor missing '+a);return s.slice(i,j)}
const pre="import * as THREE from 'three';\nimport {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';\nconst UP=new THREE.Vector3(0,1,0);\n";
const parts=grab('function shapeParts(', 'function lineBetween(',net).replace('function shapeParts(', 'export function shapeParts(').replace('function wireAndFill(', 'export function wireAndFill(');
const rand=grab('function rng(', 'const hsl',net);
const packets=grab('const volSize =', '// New-certificate seeds:',net).replace('class Packets','export class Packets');
const shader=grab('const cyber = new ShaderPass(', 'composer.addPass(cyber);',ren).replace('const cyber = new ShaderPass(', 'export const createCyberPass = () => new ShaderPass(');
fs.writeFileSync(path.join(root,'src/tornglass-upstream.js'),"// Extracted from upstream CYBERDECK net.js and renderer.js (MIT). Preserve upstream license.\n"+pre+rand+parts+packets+"\nimport {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';\n"+shader);
