// What several months of Paris share: flags, lamps, boats, people who look at the sky.
import * as THREE from '../../../vendor/three.module.min.js';
import { U, Q, Batch } from '../../gfx.js';
import * as K from '../../buildings.js';
import { SUM, CABLE, pennant, carousel } from '../../kit.js';
import { crown } from '../../props.js';
export * from '../../buildings.js';
const orn = (x, y, w, h) => [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048];
export const KEY_ = orn(513, 1793, 254, 254), CARTOUCHE_ = orn(1, 1281, 510, 510);
void K; void CABLE;
/** The board with the name of the shop, on brackets above its awning (35: the sign sheet in src/buildings.js, 255: the sign that goes with the shop behind the glass). */
export const enseigne = (g, x, y, w, z = 0.1) => { if (g.lod > 1) return; const h = w / 8; g.mat(K.PAINT, 0x2a2420); g.box(x - w / 2 - 0.06, y - 0.05, 0, x + w / 2 + 0.06, y + h + 0.05, z, g.lod ? '' : 'B'); g.mat(35); g.id = 255; g.rect(x - w / 2, y, x + w / 2, y + h, z + 0.015, [0, 0, 1, 1]); g.id = 0; };
export const TRI = [0x1d3fa8, 0xf6f4ee, 0xd8232c];

// Tricolours on poles, waving; one draw call. list: [{ s, x, len, w }] or { m }
export function tricolours(c, list) {
  const g = new THREE.PlaneGeometry(1, 1, 18, 3).translate(0.5, -0.5, 0).toNonIndexed(), p = g.attributes.position, k = new Float32Array(p.count * 3), C = new THREE.Color(); for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3; C.set(TRI[Math.min(2, Math.floor(x * 3))]); for (let j = i; j < i + 3; j++) k.set([C.r, C.g, C.b], j * 3); } g.setAttribute('color', new THREE.BufferAttribute(k, 3));
  const mt = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 }); mt.onBeforeCompile = (s) => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <beginnormal_vertex>', 'float ph=uTime*4.6+instanceMatrix[3][0]*2.1+instanceMatrix[3][2], pw=position.x*7.-ph; vec3 objectNormal=normalize(vec3(-cos(pw)*position.x*.9,0.,1.));').replace('#include <begin_vertex>', 'vec3 transformed=position; transformed.z+=sin(pw)*position.x*.22; transformed.y+=sin(pw*.5)*position.x*.07-position.x*position.x*.14;'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.22;'); };
  const I = new THREE.InstancedMesh(g, mt, list.length), m = new THREE.Matrix4(); I.frustumCulled = false; list.forEach((f, i) => { const len = f.len || c.r.range(3.4, 4.8), w = f.w || c.r.range(1.4, 2.1); m.copy(f.m || c.mat(f.s, f.x, f.y || 0, f.ry ?? c.r.range(-0.5, 0.5))); c.b.at(m).cyl('metal', 0, f.y0 ?? 1, 0, 0.03, 0.025, len - (f.y0 ?? 1), 0xd8d0c0, 5); m.multiply(new THREE.Matrix4().makeScale(w, w * 0.66, 1).setPosition(0, len, 0)); I.setMatrixAt(i, m); }); c.g.add(I);
}
// Bunting in blue, white and red with bulbs between two points of the batch
export function bunting(b, x0, x1, y, sag, n = 22) { for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, h = y - sag * 4 * t * (1 - t); if (i < n) pennant(b, x + (x1 - x0) / n / 2, h - 0.02, 0.62, TRI[i % 3]); if (i % 2 === 0) b.light(x, h, 0.05, 0.42, 0xffd9a0, 1.7, i / n); } b.box('plain', (x0 + x1) / 2, y - sag * 0.66, 0, Math.abs(x1 - x0) * 0.02, 0.02, 0.02, 0x222222); }
// Cast iron lamp of the bridges: a fluted post on a stone, two or three lanterns on curled arms
export function candelabra(c, s, x, y = 0, o = {}) {
  const b = c.at(s, x, y, o.ry || 0), G = 0x26382f, h = o.h || 5.2; b.box('plain', 0, 0, 0, 0.9, 0.35, 0.9, 0xb8ac98); b.cyl('metal', 0, 0.35, 0, 0.36, 0.16, 1, G, 7); b.cyl('metal', 0, 1.35, 0, 0.11, 0.07, h - 1.35, G, 6); b.box('metal', 0, 1.35, 0, 0.3, 0.16, 0.3, 0xc8a048); b.box('metal', 0, h - 0.62, 0, 0.24, 0.24, 0.24, 0xc8a048);
  for (const e of [-1, 0, 1]) { const q = e * 0.95, t = h + (e ? -0.15 : 0.55); if (e) { b.box('metal', q * 0.55, h - 0.62, 0, 0.62, 0.07, 0.06, G, 0, 1, 0, e * 0.5); b.box('metal', q * 0.5, h - 0.3, 0, 0.95, 0.07, 0.07, G); } b.cyl('metal', q, t - 0.25, 0, 0.05, 0.16, 0.22, G, 5); b.cyl('glow', q, t, 0, 0.15, 0.24, 0.55, 0xffdca0, 6, 2.1); b.cone('metal', q, t + 0.55, 0, 0.3, 0.36, G, 6); b.light(q, t + 0.3, 0, 2.6, 0xffc070, 0.55); }
  c.glow(s, x, y + 4.6, 0xffb264, 1.7, 8);
}
/** People who came for the sky: most look towards `to` (metres on the stretch), many hold up a phone. n people between a and b, from off to off + depth beside the road. */
export function watchers(c, a, b, side, off, depth, n, to, o = {}) {
  const r = c.r, P = new THREE.Vector3(), Z = c.mat(to, o.tox || 0).elements.slice(), S = new THREE.Vector3(); n = Math.round(n * Q.crowd);
  for (let i = 0; i < n; i++) {
    const s = a + ((i + r()) / n) * (b - a), row = (o.even ? r() : r() * r()) * depth, x = side * ((o.abs ? 0 : c.hw(s)) + off + row), m = c.mat(s, x, o.y || 0, 0, o.abs).clone(); P.setFromMatrixPosition(m); const front = row < 1.2 && r() < 0.7, yaw = front ? Math.atan2(-side * c.dir(s).z * -1, 0) : 0; void yaw;
    if (front) m.copy(c.mat(s, x, o.y || 0, (side > 0 ? -1 : 1) * Math.PI / 2 + r.range(-0.5, 0.5), o.abs)); else { const e = m.elements, t = Math.atan2(Z[12] - P.x, Z[14] - P.z) + r.range(-0.45, 0.45); e.set?.(e); m.makeRotationY(t).setPosition(P); }
    const k = r.range(0.88, 1.08) * (r() < 0.12 ? 0.72 : 1); m.scale(S.set(k, k, k)); const calm = r() < 0.5; c.crowd.add(m, r.pick(o.coats || SUM), r.pick(o.hats || [0xf0ece0, 0x2f5a8a, 0x222222, 0xc8322a]), o.amp ?? (calm ? 0.1 : r() < 0.4 ? 1.4 : 0.9), -1, { summer: o.summer ?? true });
    if (r() < (o.phones ?? 0.3)) { const bt = c.b.at(m); bt.box('plain', 0.2, 1.72, 0.36, 0.09, 0.17, 0.014, 0x111318, 0, 1, -0.25); bt.box('glow', 0.2, 1.73, 0.35, 0.078, 0.15, 0.004, r.pick([0xffb060, 0xffd090, 0x90b8ff]), 0, 1.5, -0.25); bt.light(0.2, 1.8, 0.33, 0.26, r.pick([0xffc890, 0xbcd4ff]), 0.9); }
  }
}
// Glass-roofed river boat with rows of lamps; goes to and fro across the road, from x0 to x1
export function boat(c, s, x0, x1, y, v, L = 46) {
  const g = new THREE.Group(), B = new Batch(), h = L / 2, W = 8; B.at(new THREE.Matrix4());
  for (const [q, w, z] of [[0, L * 0.84, W], [1, L * 0.92, W * 0.72], [2, L, W * 0.36]]) B.box('plain', q * 0.4, -0.6, 0, w, 2.3, z, 0xf2efe8); B.box('plain', 0, 0.3, 0, L * 0.85, 0.35, W + 0.1, 0x18458c); B.box('plain', 0, 1.7, 0, L * 0.86, 0.14, W + 0.3, 0xd8232c); B.box('plain', 0, 1.8, 0, L * 0.84, 0.1, W - 0.2, 0x6a5038);
  B.box('glow', -1, 1.9, 0, L * 0.6, 2.1, W - 1.3, 0xffb868, 0, 0.75); for (let i = 0; i <= 16; i++) for (const z of [-1, 1]) B.box('plain', -1 - L * 0.3 + (i / 16) * L * 0.6, 1.85, z * (W / 2 - 0.62), 0.14, 2.3, 0.1, 0xf6f4ee); B.box('gloss', -1, 4.05, 0, L * 0.62, 0.22, W - 0.6, 0xf4f2ec); for (let i = 0; i < 40; i++) { const x = -L * 0.3 + (i / 39) * L * 0.58; B.cyl('plain', x, 4.3, (c.r() - 0.5) * (W - 2), 0.2, 0.14, 1.15, c.r.pick(SUM), 6); B.ball('plain', x, 5.65, (c.r() - 0.5) * (W - 2), 0.13, 0xd8a888, 1, 1.1, 6); } B.box('plain', h * 0.62, 1.9, 0, 4.4, 2.6, W * 0.55, 0xf6f4ee); B.box('glass', h * 0.62 + 2.21, 3, 0, 0.06, 1.2, W * 0.5, 0xffffff);
  for (let i = 0; i <= 30; i++) for (const z of [-1, 1]) B.light(-L * 0.42 + (i / 30) * L * 0.86, 4.4 - (i % 2) * 0.05, z * W / 2, 0.8, i % 3 ? 0xffe0a0 : 0xffffff, 1.5, i / 30); for (const z of [-1, 1]) for (const q of [-0.3, 0, 0.3]) B.light(q * L, 2.4, z * (W / 2 + 0.3), 7, 0xfff2d0, 0.8); B.build(g, false); c.g.add(g);
  const A = c.mat(s, x0, y, 0, true).clone(), E = c.mat(s, x1, y, 0, true).clone(), a = new THREE.Vector3().setFromMatrixPosition(A), e = new THREE.Vector3().setFromMatrixPosition(E), d = a.distanceTo(e); g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), e.clone().sub(a).normalize()); g.position.copy(a); let t0 = null; c.anims.push((t) => { t0 ??= t; g.position.lerpVectors(a, e, ((t - t0) * v / d) % 1); }); return g;
}
/** A plane tree: a pale trunk that forks, under a full crown of n twigs. */
export function tree(b, h, r, n = 150) { const a = r() * 6, H = h * 0.5; b.cyl('plain', 0, 0, 0, h * 0.026, h * 0.02, h * 0.34, 0x8a7c66, 7); for (let i = 0; i < 4; i++) { const q = a + i * 1.6, M = b.m.clone(); b.m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.sin(q) * 0.55, 0, Math.cos(q) * 0.55)).setPosition(0, h * 0.32, 0)); b.cyl('plain', 0, 0, 0, h * 0.015, h * 0.006, H * 0.7, 0x82745e, 5); b.m.copy(M); } crown(b, h, r, 0.64, 0.36, undefined, n); }
/** The river: it mirrors the scene, but not the lamps of the photographed street that light the rest. */
export function seine(c, y = -7.2) { const m = c.water(y, 0x0a1a30, { reflect: 0.8, wave: 0.8, max: 0.85 }), k = m.material, f = k.onBeforeCompile; for (const q of ['uCutA', 'uCutB']) k.userData.u[q].value.set(0, 0, 0, 0); /* no border yet: a new Vector4 has w = 1 and would cut the river away */ k.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nradiance*=.1; iblIrradiance*=.4;'); }; k.customProgramCacheKey = () => 'seine'; return m; }
const SMALL = /^(gloss|plain|metal|glow|leaf|glass|stone)$/, HERE = new THREE.Vector3();
/** Saves work near the borders of a stretch: small things show up `far` metres ahead while the stretch is still to come, and the water or wet road mirrors them only within `mirror` metres. Wraps the build of a month. */
export const thrift = (month, { far = 330, mirror = 170 } = {}) => ({ ...month, build(c) {
  month.build(c); const o = {}; let cells = null, base, bare;
  c.anims.push((t, dt, s) => {
    if (!cells) { cells = []; const flat = []; /* the ground does not show in a wet road */ c.g.traverse((q) => { if (!q.userData.cell || q.parent !== c.g) return; if (SMALL.test(q.name)) cells.push(q); else if (/^(walk|lawn)$/.test(q.name)) flat.push(q); }); cells = cells.map((q) => { const g = new THREE.Group(); q.geometry.boundingSphere || q.geometry.computeBoundingSphere(); g.userData.b = q.geometry.boundingSphere; g.name = q.name; c.g.add(g); g.add(q); return g; }); base = [...c.unmirrored, ...flat]; bare = c.unmirrored = [...base]; }
    const p = c.T.at(c.s0 + s, o).p, lim = s < 0 ? far : far + s * 6; HERE.set(p[0], p[1], p[2]); bare.length = base.length; for (const g of cells) { const d = g.userData.b.center.distanceTo(HERE) - g.userData.b.radius; g.visible = d < lim; if (d > mirror) bare.push(g); }
  });
} });
/** The carousel with its twenty horses, drawn only while the player is near. */
export function merry(c, s, x) { carousel(c, s, x); const g = c.g.children.at(-1); c.unmirrored.push(g); c.anims.push((t, dt, q) => { g.visible = Math.abs(q - s) < 170; }); }
