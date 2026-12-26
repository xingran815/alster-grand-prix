// The landmarks among the roofs, as the great leap over the Elbe sees them, and the light that is put on the concert hall.
// All places as in city.js: metres from the landing, x to the right, f ahead.
import * as THREE from '../../../vendor/three.module.min.js';
import { Batch, Q, U, points } from '../../gfx.js';
import { setDusk } from '../../buildings.js';
import './landmarks.js';
import { SPOTS } from './town.js';
import { TAU, clamp } from '../../util.js';

const HALL = { x: 109, f: -122, k: 0.66 }, BASIN = [150, -85]; // the concert hall on the tip of the right bank; the first bridge over the canal of the warehouse town
/** Ground that the landmarks here need for themselves. */
export const reserved = (x, f) => (x > 74 && x < 142 && f < -80) || (x > 74 && x < 350 && f > -130 && f < -40);

const LIGHT = { elphi: 1, nikolai: 1, chilehaus: 2, speicherstadt: 2 }; // the finest level on a phone
/** Puts landmarks into the frame g of a city; done() adds the lamps of all of them as one. */
function placer(c, g, SH) {
  const lamps = { p: [], c: [], a: [] }, v = new THREE.Vector3();
  // One landmark in the frame of the city. near, far: from how many metres on the second and third level are drawn; without near nobody comes that close. still: too far inland to show in the water. Their lamps all go into one list.
  const put = (name, [x, f], k, ry, near, far, len, still) => {
    const from = Q.phone && LIGHT[name] || (near && Q.level ? undefined : 1), o = c.land(name, new THREE.Matrix4(), len, undefined, { from }), h = o.parent; if (still) c.unmirrored.push(h); c.g.remove(h); h.matrix.makeRotationY(ry).scale(v.set(k, k, k)).setPosition(x, SH, -f); g.add(h); o.lod.levels.forEach((l, i, a) => { if (i) l.distance = i === a.length - 1 ? far * (Q.level ? 1 : 0.42) : near; });
    const q = o.children.find((e) => e.isPoints); if (!q) return; o.remove(q); o.updateMatrix(); const m = h.matrix.clone().multiply(o.matrix), { position: P, color: C, aux: A } = q.geometry.attributes; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); lamps.p.push(v.x, v.y, v.z); lamps.c.push(C.getX(i), C.getY(i), C.getZ(i)); lamps.a.push(A.getX(i) * k, A.getY(i)); }
  };
  return { put, done() { g.add(points(lamps.p, lamps.c, lamps.a)); c.anims.push(() => { if (g.visible && c.sky) setDusk(c.sky); }); } };
}
export function sights(c, g, SH) {
  const { put, done } = placer(c, g, SH);
  put('elphi', [HALL.x, HALL.f], HALL.k, Math.PI / 2, 250, 520);
  put('michel', SPOTS.michel, 1.35, -0.35, 170, 620); put('rathaus', SPOTS.rathaus, 1.3, 0.25, 150, 560); put('petri', SPOTS.petri, 1, -Math.PI / 2 + 0.2, 0, 900, undefined, true); put('jacobi', SPOTS.jacobi, 1, -Math.PI / 2 + 0.1, 0, 900, undefined, true); put('katharinen', SPOTS.katharinen, 1, -Math.PI / 2 + 0.15, 0, 900); put('nikolai', SPOTS.nikolai, 1, -Math.PI / 2 + 0.3, 230, 900);
  put('chilehaus', SPOTS.chilehaus, 1, -1.0, 0, 620, undefined, true); put('bunker', SPOTS.bunker, 1, 0.3, 0, 620, undefined, true); put('speicherstadt', [BASIN[0], BASIN[1]], 1, 0, 0, 620);
  put('tvTower', SPOTS.tower, 1.15, 0, 300, 900); put('hauptbahnhof', SPOTS.station, 1.2, 0.5, 150, 460, undefined, true); put('dancingTowers', [-262, 200], 1, 0.2, 200, 420, undefined, true); put('landungsbruecken', [-88, 20], 1, Math.PI / 2, 90, 420, 130);
  quays(c, g, SH); beams(c, g, SH); done();
}
const SHORE = { rathaus: [152, 452], michel: [-140, 530], nikolai: [38, 560], petri: [318, 540], jacobi: [236, 610], tvTower: [-430, 470] }, ARC = [0.73, 1.22]; // round the lake of August, from its middle; the bridge stands between two angles from straight ahead
export const OUTER = [545, 350, 190, 190]; // the water beyond the bridge: middle, half width, half length
/** Ground at the lake that has to stay free: the landmarks, the square before the town hall, the bridge. */
export const shoreTaken = (x, f, R) => { const a = Math.atan2(x, f); return Object.values(SHORE).some(([p, q], i) => Math.hypot(x - p, f - q) < (i ? 48 : 84)) || (Math.abs(x - SHORE.rathaus[0]) < 60 && f > 0 && f < 450) || (a > ARC[0] && a < ARC[1] && Math.hypot(x, f) < R + 60); };
/** Is the place at x, z from the middle of the lake where the bridge stands? d: straight ahead. */
export const underBridge = (x, z, d) => { const a = Math.atan2(x * -d.z + z * d.x, x * d.x + z * d.z); return a > ARC[0] - 0.01 && a < ARC[1] + 0.01; };
/** Landmarks round the lake and the Lombard bridge with its evening train. */
export function shoreSights(c, g, SH, R) {
  const { put, done } = placer(c, g, SH), S = SHORE, at = (a) => [Math.sin(a) * (R - 4), Math.cos(a) * (R - 4)], [x0, f0] = at(ARC[0]), [x1, f1] = at(ARC[1]), l = Math.hypot(x1 - x0, f1 - f0), H = SH + 7, m = new THREE.Matrix4().makeRotationY(Math.atan2(f1 - f0, x1 - x0)).setPosition((x0 + x1) / 2, 0, -(f0 + f1) / 2);
  put('rathaus', S.rathaus, 1.3, -0.3, 200, 620); put('michel', S.michel, 1.35, 0.25, 200, 640); put('nikolai', S.nikolai, 1, -Math.PI / 2, 0, 900, undefined, true); put('petri', S.petri, 1.1, -Math.PI / 2 - 0.4, 0, 900, undefined, true); put('jacobi', S.jacobi, 1.1, -Math.PI / 2 - 0.3, 0, 900, undefined, true); put('tvTower', S.tvTower, 1.15, 0, 300, 900); done();
  const b = new Batch(), body = new THREE.Shape(), ST = 0xc8b49a; b.ctx = c; b.at(m); body.moveTo(-l / 2 - 14, -6); body.lineTo(l / 2 + 14, -6); body.lineTo(l / 2 + 14, H); body.lineTo(-l / 2 - 14, H); for (const k of [-1, 0, 1]) { const e = new THREE.Path(); e.absellipse(k * 48, -3, 19.5, 9.4, 0, TAU); body.holes.push(e); }
  b.geom('stone', new THREE.ExtrudeGeometry(body, { depth: 26, bevelEnabled: false, curveSegments: 20 }), b.local(0, 0, -13), ST);
  for (const z of [-13, 13]) { b.box('stone', 0, H - 0.5, z, l + 28, 0.6, 1.2, 0xe0d0b8); b.box('stone', 0, H + 1.05, z, l + 28, 0.25, 0.7, 0xe0d0b8); b.box('snow', 0, H + 1.3, z, l + 28, 0.12, 0.8, 0xffffff); for (let x = -l / 2 - 12; x < l / 2 + 13; x += 2.2) b.box('stone', x, H, z, 0.5, 1.1, 0.4, 0xd4c2a8); for (const x of [-72, -24, 24, 72]) { b.box('stone', x, -6, z, 5, H + 7.4, 2.6, 0xd4c2a8); b.cyl('metal', x, H + 1.4, z, 0.35, 0.18, 6, 0x2a4038, 8); for (const q of [-1.3, 0, 1.3]) b.light(x + q, H + (q ? 7 : 8.4), z, 3.2, 0xffd890, 1.8); } for (const k of [-48, 0, 48]) b.light(k, 2, z * 0.9, 9, 0xffa050, 0.9); }
  b.build(g); const T = new Batch(), train = new THREE.Group(); T.ctx = c; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 20.6; T.box('gloss', x, 0, 0, 20, 3.4, 3, 0xb0202a); T.box('plain', x, 3.4, 0, 19.6, 0.4, 2.8, 0xd8dce4); for (const z of [-1.52, 1.52]) T.box('glow', x, 1.4, z, 18, 1.2, 0.06, 0xffe0a8, 0, 1.6); } T.build(train); const run = new THREE.Group(); run.matrixAutoUpdate = false; run.matrix.copy(m); run.add(train); g.add(run);
  c.anims.push((t) => { train.position.set(((t * 17) % 620) - 310, H + 0.6, -5); train.visible = Math.abs(train.position.x) < l / 2 + 40; });
}
// The apron of the concert hall, firs and stalls along both banks
function quays(c, g, SH) {
  const b = new Batch(), { x: X, f: F } = HALL; b.ctx = c;
  for (let i = 0; i < 46; i++) { const e = i % 2 ? 1 : -1, f = -153 + (i >> 1) * 13.6; if (e < 0 ? f < 100 : f < -36) continue; const x = e * 83, h = 8 + (i % 3) * 1.4;
    b.cyl('plain', x, SH, -f, 0.3, 0.25, 1.4, 0x5a4030, 5); for (const [y, R, q] of [[0.9, 2.7, 0.5], [0.32 * h, 2.05, 0.44], [0.58 * h, 1.35, 0.42]]) { b.cone('plain', x, SH + y, -f, R, h * q, 0x1f4a34, 9, 1.2); b.cone('snow', x, SH + y + h * q * 0.36, -f, R * 0.62, h * q * 0.66, 0xffffff, 9); } for (let k = 0; k < 18; k++) { const u = k / 18, a = k * 2.4; b.light(x + Math.cos(a) * 2.7 * (1 - u), SH + 1.2 + u * h, -f + Math.sin(a) * 2.7 * (1 - u), 0.7, 0xffd890, 2); }
    const w = [0x8a2a22, 0x2f5a44, 0x7a5230][i % 3]; for (const z of [-1.9, 1.9]) b.box('plain', x + e * 9, SH, -f + 6 + z, 6, 2.6, 0.2, w); b.box('plain', x + e * 11.9, SH, -f + 6, 0.2, 2.6, 4, w); b.box('plain', x + e * 6.1, SH, -f + 6, 0.3, 1, 4, w, 0, 0.8); b.box('glow', x + e * 11.7, SH + 0.9, -f + 6, 0.1, 1.5, 3.6, 0xffb860, 0, 1.1); b.box('glow', x + e * 9, SH + 2.5, -f + 6, 5.4, 0.08, 3.6, 0xffa850, 0, 0.7); b.roof('snow', x + e * 9, SH + 2.6, -f + 6, 4.9, 1.7, 7, 0xffffff, Math.PI / 2); b.light(x + e * 6.4, SH + 2, -f + 6, 4.6, 0xffa850, 1.0); }
  // round the hall: lamps, bollards, a row of people on their way to the concert
  for (let i = 0; i < 13; i++) { const f = -160 + i * 7; for (const x of [77.5, 138]) { b.cyl('metal', x, SH, -f, 0.1, 0.07, 5, 0x20262a, 5); b.light(x, SH + 5.2, -f, 2.6, 0xffc070, 1.3); } }
  for (let i = 0; i < 9; i++) b.light(X - 22 - i * 1.6, SH + 1, -(F - 34 + i * 8), 5, 0xffa050, 0.8);
  // the winter market on the open ground beside it
  for (let x = 150, i = 0; x < 330; x += 11.5, i++) for (const f of [-154, -141]) { if (i % 4 === 3) { b.cone('plain', x, SH + 0.6, -f, 2.8, 9, 0x1f4a34, 9, 1.2); b.cone('snow', x, SH + 4.6, -f, 1.7, 5, 0xffffff, 9); for (let k = 0; k < 18; k++) { const u = k / 18, a = k * 2.4; b.light(x + Math.cos(a) * 2.8 * (1 - u), SH + 0.9 + u * 9, -f + Math.sin(a) * 2.8 * (1 - u), 0.7, 0xffd890, 2); } continue; } const e = f < -148 ? 1 : -1; b.box('plain', x, SH, -f + e * 1.6, 7, 2.7, 0.2, [0x8a2a22, 0x2f5a44, 0x7a5230][i % 3]); b.box('plain', x, SH, -f - e * 1.6, 7, 1, 0.2, 0x7a5230); b.box('glow', x, SH + 1, -f + e * 1.45, 6.6, 1.5, 0.08, 0xffb860, 0, 1.1); b.roof('snow', x, SH + 2.7, -f, 4.6, 1.8, 8, 0xffffff, Math.PI / 2); b.light(x, SH + 2.2, -f - e * 2, 5, 0xffa850, 1); }
  for (let x = 150; x < 330; x += 23) b.string([x, SH + 7, 156], [x + 23, SH + 7, 139], 16, 1.6, [0xffd890, 0xff9060, 0xfff0c8], 0.8, 1.6);
  for (let x = 82; x < 380; x += 12) { b.cyl('metal', x, SH, 161, 0.1, 0.07, 5, 0x20262a, 5); b.light(x, SH + 5.2, 161, 2.6, 0xffc070, 1.4); }
  b.build(g);
}
// Soft beams of light from the roof of the hall, slowly swinging
function beams(c, g, SH) {
  const p = [], q = [], a = [], ix = [], n = 14, K = HALL.k, L = 330; [[-52, 100, -8, 0.10, 0.42], [-52, 100, 10, -0.30, 0.30], [2, 84, 26, -0.55, 0.22], [44, 86, -36, 0.52, 0.28], [50, 84, 38, -0.16, 0.36]].forEach(([mx, my, mz, tilt, fwd], b) => { const o = p.length / 3; for (let j = 0; j <= 6; j++) for (let i = 0; i <= n; i++) { p.push(HALL.x + mz * K, SH + my * K, -HALL.f - mx * K); q.push((i / n) * TAU, (j / 6) ** 1.6 * L); a.push(tilt, fwd, b); if (j < 6 && i < n) { const k = o + j * (n + 1) + i; ix.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } } });
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('q', new THREE.Float32BufferAttribute(q, 2)); o.setAttribute('a', new THREE.Float32BufferAttribute(a, 3)); o.setIndex(ix); const u = { uT: U.time, uK: { value: 0 } };
  const m = new THREE.Mesh(o, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'attribute vec2 q; attribute vec3 a; uniform float uT; varying float vL,vS,vN; void main(){ float s=uT*(.10+.023*a.z)+a.z*1.9; vec3 d=normalize(vec3(a.x+.24*sin(s),1.,-a.y+.18*cos(s*.8))), x=normalize(cross(d,vec3(0.,0.,1.))), y=cross(d,x), n=x*cos(q.x)+y*sin(q.x); vec4 e=modelViewMatrix*vec4(position+d*q.y+n*(.5+q.y*.032),1.); vec3 N=normalize(normalMatrix*n), D=normalize(normalMatrix*d), v=normalize(-e.xyz); vec3 w=normalize(v-D*dot(v,D)); vS=abs(dot(N,w)); vL=q.y; vN=smoothstep(20.,120.,-e.z); gl_Position=projectionMatrix*e; }', fragmentShader: 'uniform float uK; varying float vL,vS,vN; void main(){ float k=pow(vS,2.4)*(exp(-vL*.011)*.9+.03)*smoothstep(330.,200.,vL)*uK; gl_FragColor=vec4(vec3(.62,.74,1.)*k*.27*vN,1.); }' }));
  m.frustumCulled = false; m.renderOrder = 5; g.add(m); c.unmirrored.push(m); c.anims.push(() => { u.uK.value = clamp((c.glowing ?? 1) * 1.4 - 0.4); });
}
