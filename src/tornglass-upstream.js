// Extracted from upstream CYBERDECK net.js and renderer.js (MIT). Preserve upstream license.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const UP=new THREE.Vector3(0,1,0);
function rng(seed) {
  return () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296;
}
export function shapeParts(shape, H, W, seed) {
  const r = rng(seed);
  const parts = [];
  const add = (geom, x = 0, y = 0, z = 0, ry = 0) => parts.push({ geom, x, y, z, ry });
  const box = (w, h, d, x, y, z, ry) => add(new THREE.BoxGeometry(w, h, d), x, y, z, ry);
  switch (shape) {
    case 'campus': // a cluster of towers
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const h = H * (0.4 + 0.6 * r());
          box(W * 0.26, h, W * 0.26, (i - 1) * W * 0.36, h / 2, (j - 1) * W * 0.36);
        }
      break;
    case 'setback': {
      const steps = [[1, 0.3], [0.8, 0.25], [0.62, 0.2], [0.48, 0.15], [0.34, 0.1]];
      let y = 0;
      for (const [w, h] of steps) {
        box(W * w, H * h, W * w * 0.8, 0, y + (H * h) / 2, 0);
        y += H * h;
      }
      break;
    }
    case 'twin':
      box(W * 0.38, H, W * 0.38, -W * 0.3, H / 2, 0);
      box(W * 0.38, H * 0.9, W * 0.38, W * 0.3, H * 0.45, 0);
      box(W * 0.3, H * 0.03, W * 0.12, 0, H * 0.62, 0);
      break;
    case 'quad':
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const h = H * (0.8 + 0.2 * r());
        box(W * 0.4, h, W * 0.4, x * W * 0.27, h / 2, z * W * 0.27);
      }
      box(W * 0.96, H * 0.02, W * 0.12, 0, H * 0.55, -W * 0.27);
      break;
    case 'crown':
      box(W * 0.5, H * 0.82, W * 0.5, 0, H * 0.41, 0);
      add(new THREE.TorusGeometry(W * 0.42, W * 0.05, 8, 40), 0, H * 0.86, 0);
      break;
    case 'slab':
      box(W, H, W * 0.26, 0, H / 2, 0);
      break;
    case 'dome':
      add(new THREE.SphereGeometry(W * 0.62, 22, 9, 0, Math.PI * 2, 0, Math.PI / 2));
      box(W * 0.1, H, W * 0.1, 0, H / 2, 0);
      break;
    case 'spire': {
      let s = W * 0.32;
      let y = 0;
      const k = H / (s * 1.65 * 3.25);
      for (let i = 0; i < 5; i++, s *= 0.78) {
        const g = new THREE.OctahedronGeometry(s);
        g.scale(1, k, 1);
        add(g, 0, y + s * k, 0, i * 0.4);
        y += s * 1.65 * k;
      }
      break;
    }
    case 'helix':
      for (let i = 0; i < 16; i++) box(W, H * 0.02, W * 0.3, 0, i * (H / 16) + H * 0.01, 0, i * 0.33);
      break;
    case 'needle':
      box(W * 0.62, H * 0.72, W * 0.62, 0, H * 0.36, 0);
      box(W * 0.34, H * 0.2, W * 0.34, 0, H * 0.82, 0);
      box(W * 0.06, H * 0.08, W * 0.06, 0, H * 0.96, 0);
      break;
    default: // tower
      box(W * 0.62, H, W * 0.62, 0, H / 2, 0);
      box(W * 0.8, H * 0.03, W * 0.8, 0, H * 0.7, 0);
      box(W * 0.74, H * 0.03, W * 0.74, 0, H * 0.4, 0);
  }
  return parts;
}

function placed(geom, p) {
  const g = geom.index ? geom.toNonIndexed() : geom.clone();
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromAxisAngle(UP, p.ry), new THREE.Vector3(1, 1, 1)));
  return g;
}

export function wireAndFill(parts, color) {
  const fills = parts.map((p) => {
    const g = placed(p.geom, p);
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    return g;
  });
  const edges = parts.map((p) => placed(new THREE.EdgesGeometry(p.geom, 1), p));
  const fill = new THREE.Mesh(
    mergeGeometries(fills),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.06, depthWrite: false, fog: false, side: THREE.DoubleSide })
  );
  const wire = new THREE.LineSegments(mergeGeometries(edges), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.5, fog: false }));
  parts.forEach((p) => p.geom.dispose());
  return { fill, wire };
}

const volSize = (bytes) => (bytes > 0 ? Math.min(14, 3.5 + 2.6 * Math.log10(1 + bytes / 1000)) : 4.5);
const volTrail = (bytes) => (bytes > 0 ? Math.min(10, 4 + Math.round(2 * Math.log10(1 + bytes / 1000))) : 4);

export class Packets {
  constructor(parent, max = 6000) {
    this.max = max;
    this.used = 0;
    this.list = [];
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.siz = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.siz, 1).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    this.g = g;
    const px = Math.min(devicePixelRatio, 1.5).toFixed(3); // same pixel ratio as the renderer
    this.points = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute float size; varying vec3 vC;
          void main() { vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * ${px}; }`,
        fragmentShader: `varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0); }`,
      })
    );
    this.points.frustumCulled = false;
    parent.add(this.points);
    this.tmp = new THREE.Vector3();
  }
  spawn(curve, color, dur, reverse = false, bytes = 0) {
    const trail = volTrail(bytes);
    if (this.used + trail > this.max) return;
    this.used += trail;
    this.list.push({ curve, color, dur, t: 0, reverse, size: volSize(bytes), trail });
  }
  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      L[i].t += dt / L[i].dur;
      if (L[i].t >= 1) {
        this.used -= L[i].trail;
        L[i] = L[L.length - 1];
        L.pop();
      }
    }
    let n = 0;
    for (const p of L) {
      const step = 0.04 / p.trail;
      for (let k = 0; k < p.trail; k++) {
        let u = p.t - k * step;
        if (u < 0) break;
        if (p.reverse) u = 1 - u;
        p.curve.getPointAt(u, this.tmp);
        const f = k / p.trail;
        const b = 1 - f * 0.95;
        this.pos[n * 3] = this.tmp.x;
        this.pos[n * 3 + 1] = this.tmp.y;
        this.pos[n * 3 + 2] = this.tmp.z;
        this.col[n * 3] = p.color.r * b;
        this.col[n * 3 + 1] = p.color.g * b;
        this.col[n * 3 + 2] = p.color.b * b;
        this.siz[n] = p.size * (1 - 0.4 * f);
        n++;
      }
    }
    this.g.setDrawRange(0, n);
    this.g.attributes.position.needsUpdate = true;
    this.g.attributes.color.needsUpdate = true;
    this.g.attributes.size.needsUpdate = true;
  }
}


import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
export const createCyberPass = () => new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, glitch: { value: 0 }, amount: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time; uniform float glitch; uniform float amount; varying vec2 vUv;
    float rnd(vec2 c){ return fract(sin(dot(c, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      // amount (the GLITCH slider, 0..1) scales the tearing, colour fringes, scanlines and grain
      vec2 uv = vUv;
      float g = glitch * amount;
      float row = floor(uv.y * 48.0);
      float band = step(0.9 - g * 0.5, rnd(vec2(row, floor(time * 24.0))));
      uv.x += (rnd(vec2(row, time)) - 0.5) * 0.09 * g * band;
      vec2 d = uv - 0.5;
      float ca = (0.0016 + 0.014 * glitch) * amount;
      vec3 col = vec3(texture2D(tDiffuse, uv + d * ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - d * ca).b);
      col *= 0.93 + 0.07 * amount * sin(gl_FragCoord.y * 1.7);
      col *= 1.0 - dot(d, d) * 0.85;
      col += (rnd(uv * (time + 1.0)) - 0.5) * (0.025 + glitch * 0.12) * amount;
      gl_FragColor = vec4(col, 1.0);
    }`,
});
