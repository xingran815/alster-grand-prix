// Autumn and distance: trees in gold and rust, the glass towers of the business quarter behind the hills.
import * as THREE from '../../../vendor/three.module.min.js';
import { Batch } from '../../gfx.js';
import { scatter, thin } from '../../kit.js';
import { crown } from '../../props.js';
import { TAU, rng } from '../../util.js';
import { piece } from './far.js';
import { parts, stick } from './kit.js';

const V = new THREE.Vector3(), H = 10, LEAVES = [[0xd87a24, 0xe89a30, 0xc05820, 0xe0b040], [0xe8b438, 0xd89428, 0xf0c850, 0xb8802a]];
const tree = (b, k) => { const r = rng(31 + k); b.cyl('plain', 0, -0.4, 0, 0.3, 0.2, 4.6, 0x5a4a3a, 8); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r(), q = r.range(1.4, 2.2); stick(b, 'plain', [0, 3.2 + i * 0.25, 0], [Math.cos(a) * q, r.range(5.6, 7), Math.sin(a) * q], 0.12, 0x5a4a3a, 0.05, 5); } crown(b, H, r, 0.68, 0.32, LEAVES[k], 130); };
/** Trees in autumn colours. list: [matrix, height in metres] */
export function grove(c, list) { for (const k of [0, 1]) { const ps = parts(c, (b) => tree(b, k)); scatter(c, ps, list.filter((_, i) => i % 5 < 3 === !k).map(([m, h]) => [m.clone().scale(V.setScalar(h / H)), new THREE.Color(0xffffff)]), true, 46, ps.map(thin)); } }
/** Fallen leaves on the ground between two metres of the stretch, off the road. x0, x1: metres from its edge */
export function fallen(c, a, b, side, x0, x1, n) {
  const g = new THREE.PlaneGeometry(0.2, 0.15).rotateX(-Math.PI / 2), I = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), n), r = c.r, M = new THREE.Matrix4(), C = new THREE.Color(); I.receiveShadow = true; I.name = 'leaves';
  for (let i = 0; i < n; i++) { const s = r.range(a, b), x = r.range(x0, x1); I.setMatrixAt(i, M.copy(c.mat(s, side * (c.hw(s) + x), 0.2, r() * TAU)).scale(V.setScalar(r.range(0.7, 1.4)))); I.setColorAt(i, C.set(r.pick(LEAVES[i % 2]))); } I.computeBoundingSphere(); c.g.add(I); c.fields.push({ lod: (cam) => { I.visible = cam.position.distanceTo(I.boundingSphere.center) < 190; } });
}
/** Glass towers in the haze. box: [x0, x1, z0, z1], n of them, base(x, z): height of the ground */
export function high(c, [x0, x1, z0, z1], n, base) {
  const r = c.r, B = new Batch(); for (let i = 0; i < n; i++) { const mid = z0 + (z1 - z0) * (0.5 + 0.42 * (r() + r() - 1)), x = r.range(x0, x1), w = r.range(22, 34), d = r.range(20, 30), h = r.range(60, 150), y = base(x, mid), b = B.at(new THREE.Matrix4().makeRotationY(r.range(-0.5, 0.5)).setPosition(x, y, mid)), col = r.pick([0x8aa4b8, 0x9ab0c0, 0x7c90a4, 0xb0b8bc]); b.box('plain', 0, -20, 0, w, h + 20, d, col); if (i % 3) b.box('plain', 0, h, 0, w * 0.6, h * 0.14, d * 0.6, col, 0, 0.95); else b.cyl('plain', 0, h, 0, 0.7, 0.2, 24, 0xc0c8cc, 6); for (let f = 6; f < h; f += 7) b.box('plain', 0, f, 0, w + 0.4, 1.6, d + 0.4, col, 0, 0.72); for (const e of [-1, 1]) b.box('plain', e * w * 0.3, 0, 0, 0.8, h, d + 0.7, 0xc8d0d4); }
  piece(c, B);
}
