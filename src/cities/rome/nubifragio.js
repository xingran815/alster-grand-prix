// A cloudburst with hail: balls of ice that bounce on the road and lie white along the kerbs, umbrellas turned inside out, water that shoots out of the drains, cars up to their windows in it.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q, U, buffers } from '../../gfx.js';
import { Field } from '../../lean.js';
import { pm } from '../../kit.js';
import { crown } from '../../props.js';
import { TAU } from '../../util.js';
import { car } from './cars.js';
import { scooter } from './vespa.js';
import { umbrellas } from './circo.js';
import * as I from './kit.js';

const V = new THREE.Vector3(), PI = Math.PI;
/** Hail round the camera: each ball falls, bounces twice on the road and lies still for a moment. on(s): how much of it falls there, 0 to 1 */
export function hail(c, on) {
  const n = [500, 1300, 2400][Q.level ?? 2], r = c.r, q = []; for (let i = 0; i < n; i++) q.push(r(), r(), r(), r()); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 4)); const u = { uG: { value: new THREE.Vector4() } }; // w: how much
  const m = pm(`attribute vec4 q; uniform float uT,uPx; uniform vec4 uG; varying float vA; void main(){ float l=fract(uT*(.55+q.w*.12)+q.y), t=l*1.9; vec2 p=mod(q.xz*52.+vec2(sin(floor(uT*(.55+q.w*.12)+q.y)*7.),cos(floor(uT*(.55+q.w*.12)+q.y)*5.))*9.-cameraPosition.xz,52.)-26.+cameraPosition.xz;
    float h=t<.62?(.62-t)*17.:t<1.06?(t-.62)*(1.06-t)*13.*(.4+q.w):t<1.3?(t-1.06)*(1.3-t)*11.*q.w:0.; float o=max(0.,t-.62); p+=vec2(q.w-.5,q.x-.5)*min(o,.8)*3.; float y=uG.x+dot(p-cameraPosition.xz,uG.yz)+.05+h; vec4 e=viewMatrix*vec4(p.x,y,p.y,1.);
    float s=.022+.034*q.w*q.w; vA=smoothstep(.0,.05,l)*(1.-smoothstep(.85,1.,l))*smoothstep(1.4,3.4,-e.z); gl_Position=projectionMatrix*e; gl_PointSize=clamp(s*uPx*2./-e.z,1.6,30.); if(-e.z<.9||fract(q.w*37.)>uG.w) gl_Position=vec4(2.,2.,2.,1.); }`, 'varying float vA; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(d>1.) discard; float l=.55+.5*sqrt(1.-d)-.35*p.y; gl_FragColor=vec4(vec3(.80,.88,.93)*l,vA*smoothstep(1.,.6,d)); }', u); m.blending = THREE.NormalBlending;
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; p.name = 'hail'; c.g.add(p); const A = {}; c.anims.push((t, dt, s) => { const much = on(s); p.visible = much > 0; if (!p.visible) return; const k = Math.min(c.T.len - 1, Math.max(0, c.s0 + s)); c.T.at(k, A); u.uG.value.set(A.p[1], A.t[0] * A.t[1], A.t[2] * A.t[1], much); }); // the plane on which it bounces leans with the road
}
/** Ice that lies about, thickest along the kerbs. a, b: from, to */
export function icing(c, a, b, n) {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xeaf4f8, roughness: 0.35, emissive: 0x1c2628 }), n), M = new THREE.Matrix4(), r = c.r; for (let i = 0; i < n; i++) { const s = r.range(a, b), k = r(), sd = r() < 0.5 ? -1 : 1, d = k < 0.6 ? -0.9 * r() * r() - 0.03 : k < 0.75 ? -6 * r() : 0.4 + r() * 3.6, q = r.range(0.025, 0.06); M.copy(c.mat(s, sd * (c.hw(s) + d), (d > 0 ? 0.16 : 0) + q * 0.6)).scale(V.set(q, q, q)); m.setMatrixAt(i, M); } m.frustumCulled = false; m.name = 'icing'; c.g.add(m); c.unmirrored.push(m); c.anims.push((t, dt, s) => { m.visible = s > a - 160 && s < b + 30; });
}
const bowl = (() => { const p = [], n = 8, R = [[0.03, 0], [0.3, 0.1], [0.52, 0.32], [0.6, 0.56]], at = (j, i) => { const a = (i % n) / n * TAU, [q, y] = R[j]; return [Math.cos(a) * q, y - (j === 3 && i % 2 ? 0.08 : 0), Math.sin(a) * q]; }; for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) for (const [a, b] of [[j, i], [j + 1, i], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j, i + 1]]) p.push(...at(a, b)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; })();
const blown = (b) => { b.geom('two', bowl, b.local(0.16, 1.98, 0.12, -0.3, 0, -0.2), 0xffffff); I.stick(b, 'metal', [0.2, 0.98, 0.26], [0.17, 2.1, 0.13], 0.012, 0xb0b4b8, 0.01, 5); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; I.stick(b, 'metal', [0.17, 2.0, 0.13], [0.17 + Math.cos(a) * 0.5, 2.4, 0.13 + Math.sin(a) * 0.5], 0.006, 0xb0b4b8, 0.005, 3); } };
/** Umbrellas in the hands of people: some whole, some blown inside out. list: matrices of those who hold them */
export function ombrelli(c, list, cols) { const whole = list.filter((_, i) => i % 3), torn = list.filter((_, i) => !(i % 3)); umbrellas(c, whole, cols); if (torn.length) c.fields.push(new Field(c.g, I.shape(blown).map(([g, m]) => [g, m]), torn.map((m) => [m, c.r.pick(cols)]), true)); }
/** Umbrellas that the storm carries over the street between a and b */
export function fly(c, a, b, n, cols) {
  const r = c.r, them = Array.from({ length: n }, (_, i) => ({ s: r.range(a, b), v: r.range(5, 9), p: r() * 40, x: (i % 2 ? 1 : -1) * r.range(2, 5), h: r.range(6, 10), w: r.range(1.5, 3) })), list = I.shape(blown).map(([g, m]) => { const q = new THREE.InstancedMesh(g.clone().translate(-0.17, -1.6, -0.13), m, n); q.frustumCulled = false; q.name = 'umbrellas'; them.forEach((o, i) => q.setColorAt(i, new THREE.Color(cols[i % cols.length]))); c.g.add(q); return q; });
  const M = new THREE.Matrix4(), E = new THREE.Euler(), T = new THREE.Matrix4(); c.anims.push((t, dt, s) => { const on = s > a - 120 && s < b + 20; for (const m of list) m.visible = on; if (!on) return; them.forEach((o, i) => { const u = (t * o.v + o.p) % 46 / 46; M.copy(c.mat(o.s + u * 46, o.x + Math.sin(t * 0.8 + i) * 2.4, o.h * (0.75 + 0.35 * Math.sin(t * 1.1 + i * 2)))).multiply(T.makeRotationFromEuler(E.set(t * o.w, t * 1.3 + i, Math.sin(t + i) * 0.8))); for (const m of list) m.setMatrixAt(i, M); }); for (const m of list) m.instanceMatrix.needsUpdate = true; });
}
const PAINTS = [0xc8322a, 0xd8d8d4, 0x2a4a7a, 0x3a3e44, 0xe8c040, 0x4a7a6a, 0x8a9098, 0xf0ece0];
/** Cars and scooters that stand deep in the water beside the lane. list: [s, side, how deep, turned by] */
export function stranded(c, list) {
  const r = c.r; list.forEach(([s, sd, deep, turn], i) => { const m = c.mat(s, sd * (c.hw(s) + 2.7), -deep, turn).clone().multiply(new THREE.Matrix4().makeRotationZ(r.range(-0.06, 0.06))).multiply(new THREE.Matrix4().makeRotationX(r.range(-0.07, 0.05))); if (i % 4 === 3) { const q = m.multiply(new THREE.Matrix4().makeRotationZ(0.9)); scooter(c.b.at(q), 1); return; } car(c.b.at(m), Q.level < 2, { col: PAINTS[i % 8], estate: i % 3 === 1, lamp: i % 2 ? 'glow' : 'gloss' }); if (i % 2) for (const e of [-1, 1]) { c.b.light(e * 0.56, 0.75, 2.05, 1.6, 0xfff0cc, 0.9); c.b.light(e * 0.6, 0.72, -2.2, 1.1, 0xff9020, 1.3, r()); } });
}
/** Water that the drains at the kerb cannot take any more: brown jets lift the iron lid, foam runs off round it. list: [s, side] */
export function tombini(c, list) {
  const n = 420, r = c.r, at = [], q = [], M = list.map(([s, sd]) => c.mat(s, sd * (c.hw(s) - 0.75), 0.03).clone()), g = new THREE.BufferGeometry(), add = (o, name) => { o.name = name; o.renderOrder = 4; c.g.add(o); };
  for (const m of M) { for (let i = 0; i < n; i++) { at.push(...m.elements.slice(12, 15)); q.push(r(), r(), r(), r()); } c.b.at(m); c.b.cyl('plain', 0, 0, 0, 0.42, 0.42, 0.02, 0x0c0c0c, 20); c.b.torus('metal', 0, 0.02, 0, 0.44, 0.045, 0x4a4c4e, 1, 0, PI / 2, 20); c.b.cyl('metal', 0.1, 0.02, 0.72, 0.4, 0.4, 0.05, 0x3a3c3e, 20, 1, -0.24); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 4));
  const jet = pm(`attribute vec4 q; uniform float uT,uPx; varying float vA,vL; void main(){ float l=fract(q.x+uT*(.9+q.w*.5)), a=q.y*6.283, k=.45+.55*sin(uT*2.3+position.x)*sin(uT*3.7+position.z), h=(.35+q.z*.95)*(.75+.35*k); vec3 p=position+vec3(cos(a),0.,sin(a))*(q.w*.16+l*l*(.25+q.w*.8)); p.y+=4.*h*l*(1.-l); vec4 e=viewMatrix*vec4(p,1.);
    vA=smoothstep(0.,.08,l)*(1.-l*l)*smoothstep(1.2,3.,-e.z); vL=.75+.4*q.z; gl_Position=projectionMatrix*e; gl_PointSize=clamp((.05+.07*q.w*q.w)*(1.-.4*l)*uPx*2./-e.z,1.5,60.); }`, 'varying float vA,vL; void main(){ vec2 p=gl_PointCoord*2.-1.; p.x*=2.2; float d=dot(p,p); if(d>1.) discard; gl_FragColor=vec4(vec3(.50,.45,.36)*vL*(1.-.45*p.y),vA*.7*smoothstep(1.,.1,d)); }');
  const foam = pm('varying vec2 v; void main(){ v=position.xz; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', 'varying vec2 v; uniform float uT; void main(){ float d=length(v), a=atan(v.y,v.x), w=sin(a*5.+d*3.)*.35+sin(a*11.-uT*1.3)*.2, k=.5+.5*sin(d*9.-uT*7.+w*3.); gl_FragColor=vec4(mix(vec3(.24,.20,.14),vec3(.44,.42,.36),k*k),(.35+.5*k*k)*smoothstep(1.7,.5,d+w*.4)); }');
  jet.blending = foam.blending = THREE.NormalBlending; const pool = new THREE.InstancedMesh(new THREE.CircleGeometry(1.9, 28).rotateX(-PI / 2), foam, M.length); M.forEach((m, i) => pool.setMatrixAt(i, m)); add(pool, 'foam'); add(new THREE.Points(g, jet), 'jets');
}
/** Where the river washes over the road, from a to b: a brown film with foam at its edge that comes and goes, blocks of the broken quay on both sides */
export function riva(c, a, b, Y) {
  const p = [], e = [], ix = [], w = c.hw(a) + 1.2, n = 10, r = c.r, line = a + Array.from({ length: b - a }, (_, i) => c.T.p[c.s0 + a + i][1]).findIndex((y) => y < Y); for (let s = a, j = 0; s <= b; s++, j++) for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * w, q = c.mat(s, x).elements; p.push(q[12], Math.max(q[13], Y) + 0.025, q[14]); e.push(x, s - line); if (j && i < n) { const k = j * (n + 1) + i; ix.push(k - n - 1, k - n, k, k - n, k + 1, k); } }
  const m = pm('attribute vec2 aux; varying vec2 v; varying float d; void main(){ v=aux; vec4 q=modelViewMatrix*vec4(position,1.); d=-q.z; gl_Position=projectionMatrix*q; }', `varying vec2 v; varying float d; uniform float uT; uniform sampler2D uNoise; void main(){ float n=texture2D(uNoise,vec2(v.x*.045,.3)).r, k=texture2D(uNoise,vec2(v.x*.09-uT*.01,v.y*.05+uT*.035)).r, g=texture2D(uNoise,vec2(v.x*.31,v.y*.13+uT*.09)).g;
    float q=v.y+10.-n*13.-k*4.+1.1*sin(uT*.9+v.x*.35), film=smoothstep(-.3,2.6,q), lip=smoothstep(-.3,.3,q)*smoothstep(1.7,.2,q), rest=smoothstep(.50,.72,g*.6+k*.45)*smoothstep(0.,3.,q); float foam=max(lip*smoothstep(.25,.6,g),rest*.55); float o=(1.-smoothstep(1.,13.,v.y+k*4.))*smoothstep(0.,1.6,${(w - 0.6).toFixed(1)}-abs(v.x)+n*1.5); gl_FragColor=vec4(mix(vec3(.095,.074,.048),vec3(.27,.25,.20),foam),max(film*.8,foam*.85)*o*smoothstep(1.,4.,d)); }`, { uNoise: U.noise }); m.blending = THREE.NormalBlending; m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = -4;
  const g = new THREE.Mesh(buffers({ position: p, aux: e }, ix), m); g.name = 'riva'; g.renderOrder = 3; c.g.add(g);
  for (let i = 0; i < 26; i++) { const s = r.range(line - 9, line + 9), sd = i % 2 ? 1 : -1, k = r.range(0.5, 1.5), q = c.at(s, sd * (c.hw(s) + r.range(0.5, 3) + k * 0.3), -0.35, r() * 3); q.box('stone', 0, 0, 0, k, r.range(0.4, 0.95), k * 0.8, r.pick([0xc8b494, 0xa89478, 0x8a7a60]), 0, r.range(0.75, 1), r.range(-0.25, 0.25), r.range(-0.2, 0.2)); }
}
/** Two steps of travertine and a small roof of glass over them, for people who wait there. Front along +z */
export function soglia(b) { b.box('plain', 0, -0.4, -0.2, 3.2, 1.0, 1.5, 0xc8bca8); b.box('plain', 0, 0.6, -0.4, 2.8, 0.35, 1.1, 0xd4c8b4); for (const s of [-1, 1]) I.stick(b, 'metal', [s * 1.4, 3.5, 0.3], [s * 1.4, 4.2, -0.9], 0.03, 0x2c3a34); b.box('glass', 0, 3.45, -0.3, 3.2, 0.05, 1.5, 0xc0d8d8, 0, 1, 0.12); b.box('metal', 0, 3.38, 0.44, 3.2, 0.1, 0.06, 0x2c3a34); }
const LEAF = [0x5f8a3c, 0x6f9a44, 0x547c36, 0x86a24a, 0xa8a044], BARK = 0xa8a08c;
const plane = (b, low) => { const r = I.dice(low ? 4409 : 4408), n = low ? 4 : 7; I.stick(b, 'plain', [0, -0.6, 0], [0.5, 5, 0], 0.42, BARK, 0.28, n); for (let i = 0; i < (low ? 3 : 6); i++) { const a = i * 2.4, q = 1.8 + r() * 1.8; I.stick(b, 'plain', [0.45, 4 + i * 0.18, 0], [0.5 + Math.cos(a) * q, 8 + r() * 2.4, Math.sin(a) * q], 0.17, BARK, 0.06, low ? 3 : 5); } crown(b, 13.5, r, 0.67, 0.37, LEAF, low ? 40 : 120); };
/** Plane trees in green that begins to turn. list: matrices */
export function verdi(c, list) { const hi = I.shape((b) => plane(b, 0)), lo = I.shape((b) => plane(b, 1)); c.fields.push(new Field(c.g, hi.map(([g, m, n]) => { const w = lo.find((q) => q[2] === n)[0]; g.userData.low = { g: w, sh: true }; return [g, m, w]; }), list.map((m) => [m, c.r.pick([0xffffff, 0xf4f4e4, 0xe4ece0])]), true, [14, 24, 44][Q.level ?? 2])); }
