// What several months of Paris share: flags, bunting, the river, shop boards.
import * as THREE from '../../../vendor/three.module.min.js';
import { U } from '../../gfx.js';
import * as K from '../../buildings.js';
import { pennant, carousel } from '../../kit.js';
export * from '../../buildings.js';
export { watchers, candelabra, boat, tree } from '../../kit.js';
const orn = (x, y, w, h) => [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048];
export const KEY_ = orn(513, 1793, 254, 254), CARTOUCHE_ = orn(1, 1281, 510, 510);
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
