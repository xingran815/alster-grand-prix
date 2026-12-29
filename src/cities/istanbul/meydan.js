// The square round the Galata Tower: a closed ring of houses with cafés on the ground floor, paving in circles, lindens with lamps, tables, musicians; and the wall
// that holds the square where the road dives below its edge.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { house } from '../../buildings.js';
import { COATS, parasol } from '../../kit.js';
import { bare } from '../../props.js';
import { TAU } from '../../util.js';
import { bunting, table } from './kule.js';
import { sheet } from './tup.js';
import * as I from './kit.js';

const PI = Math.PI, WARM = 0xffb060, HATS = [0x2a1c14, 0x1c1814, 0x4a3020, 0x2a3040, 0x5a5048], AWN = [0x9c2a22, 0x24503c, 0x23406a, 0xa8642a];
/** Tree with its last green and a few warm lamps in it */
export function linden(b, h, r, n = 30) { bare(b, h, r, { leaf: true }); for (let i = 0; i < n; i++) { const a = r() * TAU, d = h * 0.34 * Math.sqrt(r()); b.light(Math.cos(a) * d, h * r.range(0.45, 0.85), Math.sin(a) * d, 0.2, 0xffdca0, 1.4, r()); } }

/** Houses shoulder to shoulder on a circle round O, all fronts to the middle. free(x, z, w): may one stand there; high(x, z): the ground. Returns them. */
export function ring(c, O, R, kinds, free, high) {
  const r = c.r, l = [], n0 = c.houses.list.length; let last = -1, open = true; const side = (sg) => { const h = c.houses.list.at(-1), K = house(h.kind); c.houses.add(h.kind, h.m.clone().multiply(new THREE.Matrix4().makeRotationY(sg * PI / 2).setPosition(sg * (K.width / 2 - 0.45), 0, 0)).scale(new THREE.Vector3(1, 1, 0.12)), { width: K.depth, seed: r(), xmas: false }); }; // a shallow front on the side that a gap leaves open
  for (let a = 0; a < TAU - 0.12;) { let k; do k = r.int(0, kinds.length - 1); while (k === last); const K = house(kinds[k]), da = K.width / R, m = a + da / 2, d = R + K.depth / 2, x = O.x + Math.sin(m) * d, z = O.z + Math.cos(m) * d;
    if (a + da > TAU + 0.05) break; if (!free(x, z)) { if (!open) side(-1); open = true; a += 0.05; continue; } last = k; c.houses.add(kinds[k], new THREE.Matrix4().makeRotationY(m + PI).setPosition(x, high(x, z) - 0.05, z), { width: K.width, seed: r(), xmas: false }); l.push([m, K.width]); a += da; if (open) side(1); open = false; }
  return { angles: l, list: c.houses.list.slice(n0) };
}
/** What stands on the square. y: its height; near: houses of the ring as [angle, width]; R: distance of their fronts; room(x, z): there is place for a tree beside the road */
export function life(c, O, y, near, R, sign, room) {
  const r = c.r, at = (a, d) => [O.x + Math.sin(a) * d, O.z + Math.cos(a) * d], on = (a, d, ry = a, h = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(O.x + Math.sin(a) * d, y + h, O.z + Math.cos(a) * d), glow = (a, d, h, k, rr) => { const e = on(a, d, 0, h).elements; c.lampList.push({ p: new THREE.Vector3(e[12], e[13], e[14]), color: new THREE.Color(WARM).multiplyScalar(k), r: rr }); }, who = (m, o) => c.crowd.add(m, r.pick(COATS), r.pick(HATS), 0, -1, o);
  const sit = (a, d, k) => { const m = on(a, d, r() * 6), e = m.elements; table(c.b.at(m), r); for (let i = 0; i < 3; i++) if (r() < k) { const q = i * 2.1 + r() * 0.5; who(new THREE.Matrix4().makeRotationY(q + PI).setPosition(e[12] + Math.sin(q) * 0.78, e[13] - 0.02, e[14] + Math.cos(q) * 0.78), { calm: 'sit', loud: 'sit', low: true, summer: r() < 0.3 }); } };
  // Circles and rays of pale stone
  const pale = new THREE.Matrix4().setPosition(O.x, y, O.z); for (const [q, w, col] of [[12.4, 0.5, 0xe8dcc4], [18.6, 0.5, 0xe8dcc4], [25.4, 0.7, 0xe8dcc4], [46, 0.6, 0xe0d4bc]]) c.b.at(pale).geom('plain', new THREE.RingGeometry(q, q + w, 72, 1).rotateX(-PI / 2).toNonIndexed(), c.b.local(0, 0.045, 0), col, 0.62); for (let i = 0; i < 16; i++) c.b.at(on(i / 16 * TAU, 19)).box('plain', 0, 0, 0, 0.4, 0.04, 13, 0xe8dcc4, 0, 0.62);
  // Cafés in front of the houses: an awning, lamps on a line, tables, now and then a tree between two of them
  near.forEach(([a, w], i) => { const b = c.b.at(on(a, R - 0.2, a + PI)); if (i % 3 !== 1) { b.box('two', 0, 3.05, 1, w * 0.72, 0.05, 2.1, AWN[i % 4], 0, 1, 0.3); b.box('two', 0, 2.5, 2, w * 0.72, 0.26, 0.04, AWN[i % 4], 0, 1.3); for (let q = -2; q <= 2; q++) b.light(q * w * 0.15, 2.52, 1.9, 0.5, 0xffd090, 1.8); } if (r() < 0.7) for (let k = 0; k < 3; k++) sit(a + (k - 1) * 0.075, R - r.range(3.2, 5.4), 0.75); glow(a, R - 2.4, 2.6, 1.7, 6);
    if (i % 2 && room(...at(a + w / R / 2, R - 6.4))) { linden(c.b.at(on(a + w / R / 2, R - 6.4, r() * 6)), r.range(6.5, 8), r, 46); glow(a + w / R / 2, R - 6.4, 4, 1.3, 7); } });
  // Inside the turn of the road: lamps on lines from post to post, tables under parasols, a stall with flowers, three who make music
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU; bunting(c.b.at(new THREE.Matrix4().setPosition(O.x, y, O.z)), [Math.sin(a) * 23.6, 3.9, Math.cos(a) * 23.6], [Math.sin(b) * 23.6, 3.9, Math.cos(b) * 23.6], 0.7, 14); }
  for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.7, d = 21.2; parasol(c.b.at(on(a, d)), 0, 0, i % 2 ? 0xc8322a : 0xf0e8d8); for (const k of [-0.06, 0.06]) sit(a + k, d + (k > 0 ? 0.9 : -0.9), 0.8); }
  { const m = on(5.0, 16.2, 5.0), b = c.b.at(m); I.cart(b, 0); sign.put('ÇİÇEK', b.local(0, 0.72, 0.52), 1.7, 0.36); for (let i = 0; i < 26; i++) { const x = r.range(-1.7, 1.7), z = r.range(0.7, 1.7), h = r.range(0.25, 0.5); b.cyl('plain', x, 0, z, 0.14, 0.18, h, 0x3a5a48, 7); b.ball('plain', x, h + 0.14, z, 0.22, r.pick([0xe03a50, 0xf0c030, 0xf4f0ea, 0xd06ab0, 0xe8742a]), 1.2, 0.8, 7); } who(b.local(0, 0, -1).clone(), { kind: 'talk' }); }
  for (let i = 0; i < 3; i++) { const m = on(3.62 + i * 0.09, 15.4, 3.62); who(m, { calm: i ? 'clap' : 'mug', loud: 'clap' }); const b = c.b.at(m); if (i === 1) { b.cyl('plain', 0, 0.75, 0.42, 0.26, 0.2, 0.55, 0xb8642a, 12); b.cyl('plain', 0, 1.29, 0.42, 0.27, 0.27, 0.03, 0xf4ead6, 12); } else { b.ball('gloss', 0.1, 1.05, 0.3, 0.24, 0xc88a4a, 1, 1.2, 10); I.stick(b, 'gloss', [0.1, 1.1, 0.34], [0.75, 1.5, 0.3], 0.03, 0x3a2014); } } glow(3.7, 17, 3, 1.6, 6);
  for (let i = 0; i < 70 * Q.crowd; i++) { const a = r() * TAU, d = r.range(44.5, R - 1); if (!near.some(([q, w]) => Math.abs(q - a) < w / R)) continue; who(on(a, d, r() * TAU), r() < 0.4 ? { kind: 'walk', travel: 5 } : { calm: r.pick(['idle', 'talk', 'lift', 'mug']), loud: r.pick(['wave', 'cheer']) }); }
}
/** Wall that holds the square beside the inner edge of the road, from metre a on, as long as that edge lies below it. y: height of the square */
export function brink(c, a, y) {
  const edge = (s) => c.mat(s, c.hw(s)).elements[13]; while (edge(a) > y - 0.1) a++; let b = a; while (edge(b) < y + 0.1) b++; const top = y + 0.34; sheet(c, 'stone', a, b, (s, hw) => [[hw + 1.15, edge(s) - 1], [hw + 1.15, top]], 0xd8ccb4, 1, 2); sheet(c, 'plain', a, b, (s, hw) => [[hw + 1.05, top], [hw + 3.7, top]], 0x9c9484, 0, 2); sheet(c, 'plain', a, b, (s, hw) => [[hw + 3.7, top], [hw + 3.7, y - 0.4]], 0x9c9484, -1, 2);
  for (let s = a + 1; s < b; s += 2.2) { const P = c.at(s, c.hw(s) + 2.4, top, 0, true); if (Math.round(s) % 3) P.box('plain', 0, 0, 0, 1.4, 0.3, 1.9, 0x6a5a48); for (let i = 0; i < 16; i++) P.ball('plain', c.r.range(-0.62, 0.62), i < 6 ? 0.3 : 0.45, c.r.range(-0.9, 0.9), i < 6 ? 0.3 : c.r.range(0.07, 0.12), i < 6 ? 0x34522e : c.r.pick([0xc83a3a, 0xd89a30, 0xe8dcd0, 0xb04a80]), i < 6 ? 1 : 0.8, 0.8, i < 6 ? 6 : 5); }
}
