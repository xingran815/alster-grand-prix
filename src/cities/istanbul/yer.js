// Places that are only drawn while they can be seen, and rolling ground in one piece. For stretches that pass over themselves or go below the earth.
import * as THREE from '../../../vendor/three.module.min.js';
import { Batch, buffers, points, M as PAINT, Q } from '../../gfx.js';
import { Houses } from '../../buildings.js';
import { Crowd } from '../../people.js';
import { Props } from '../../models.js';
import { worth } from '../../focus.js';
import { small, together, whole } from './far.js';
import { frugal, pour } from './kit.js';

/** Paints that join another one, { from: to }: every paint is a drawing of its own in each square. */
export function fold(c, into) { for (const k in into) if (c.b.b[k]) { pour(c.b.b[k], c.b.buf(into[k])); delete c.b.b[k]; } }
/** The end of every stretch and place. What glows throws no shadow and is cut into long pieces of the road instead of squares. On a weak device so are the plain things, and what glows, has two sides or is made of stone is one drawing. */
function thrift(c) { whole(c, 'glow', Q.level && !c.on ? Math.ceil(c.len / 300) : 1); if (!Q.level) { for (const k of ['two', 'stone', 'walk']) whole(c, k); whole(c, 'plain', Math.ceil(c.len / 260)); } together(c); }
/** In the dark small things throw no shadow, and the wet road mirrors neither them nor houses far away, nor what has one of the names in dull. */
const SMALL = new Set(['two', 'gloss', 'metal', 'scatter', 'steam', 'boards']);
export function quiet(c, ...dull) { let first = true; c.anims.push(() => { if (!first) return; first = false; c.g.traverse((o) => { if (SMALL.has(o.name)) o.castShadow = false; else if (!dull.includes(o.name) && (!o.isInstancedMesh || !/^house_.*2$/.test(o.name))) return; c.unmirrored.push(o); }); }); }

// The lamps of the batch, the houses and the things of a place, all in one cloud in g
function lamps(g, homes) { const l = [...g.children, ...homes.children].filter((o) => o.name === 'lights'), all = (k) => l.flatMap((o) => [...o.geometry.attributes[k].array]); if (l.length > 1) { const p = points(all('position'), all('color'), all('aux')); for (const o of l) o.removeFromParent(); g.add(p); } }

/** Builds what fn adds to c (batch, houses, people, props, landmarks) as a place of its own that is drawn only while on(s) holds, s in metres of the stretch. Returns its group. */
export function place(c, on, fn) {
  const g = new THREE.Group(), keep = { b: c.b, houses: c.houses, crowd: c.crowd, props: c.props, g: c.g, on: c.on, eyes: c.eyes, small: c.small }; c.g.add(g); Object.assign(c, { b: frugal(new Batch()), houses: new Houses(), crowd: new Crowd(), props: new Props(), g, on, eyes: null, small: null }); c.b.ctx = c; fn(); thrift(c);
  const { b, houses, crowd, props } = c; for (const h of houses.list) h.worth = worth(c.stars, h.p.x, h.p.y + 8, h.p.z); for (const q of crowd.p) q.worth = Math.min(1, worth(c.stars, q.x, q.y, q.z)); b.build(g); if (houses.list.length) houses.build(g); props.build(g); crowd.build(g); lamps(g, houses.group); Object.assign(c, keep);
  c.fields.push({ lod: (cam) => { if (!g.visible) return; if (houses.list.length) houses.lod(cam); crowd.lod(cam); props.lod(cam.position, cam); } }); c.anims.push((t, dt, s) => { g.visible = on(s); }); return g;
}
/** The batch of the stretch, built into the group g. The game itself still adds to it (the edge of a landing, its lamps), so the last touch waits until it is built. */
export function late(c, g = c.g) { const b = frugal(c.b), build = b.build.bind(b); b.build = () => { const G = c.g; c.g = g; thrift(c); c.g = G; build(g); }; }
/** What the game adds goes to the group g, not to the stretch itself. Call it last. */
export function rest(c, g) { c.b.build(); c.b = new Batch(); c.b.ctx = c; late(c, g); }

/** Ground as a grid over [x0, x1, z0, z1] in the world, steps of st metres. high(x, z): its height, or null for none. It ends at the borders of the stretch. ends: which borders cut it, first and last */
export function ground(c, [x0, x1, z0, z1], st, high, paint, col = [1, 1, 1], ends = [true, true]) {
  const cuts = [[0, -1], [c.len, 1]].filter((_, i) => ends[i]).map(([s, k]) => { const e = [...c.mat(s, 0).elements], d = c.dir(Math.min(s, c.len - 1)).clone(); return (x, z) => ((x - e[12]) * d.x + (z - e[14]) * d.z) * k; }), dirs = [[0, -1], [c.len - 1, 1]].filter((_, i) => ends[i]).map(([s, k]) => c.dir(s).multiplyScalar(k));
  const nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st), all = new Map(), at = (i, k) => { const key = i * 4096 + k; if (all.has(key)) return all.get(key); let x = x0 + i * st, z = z0 + k * st, out = 0; const y = high(x, z); cuts.forEach((f, j) => { const o = f(x, z); if (o > 0 && o < st * 1.5) { x -= o * dirs[j].x; z -= o * dirs[j].z; } if (o > 0) out = Math.max(out, o); }); const v = [x, y, z, out]; all.set(key, v); return v; };
  const p = [], n = [], cl = [], A = new THREE.Vector3(), B = new THREE.Vector3();
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const q = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]; if (q.some((v) => v[1] === null || v[3] >= st * 1.5) || q.every((v) => v[3] > 0)) continue; for (const f of [[0, 2, 1], [0, 3, 2]]) { const [a, b, e] = f.map((j) => q[j]); A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]); A.cross(B).normalize(); const w = typeof col === 'function' ? col((a[0] + e[0]) / 2, (a[2] + e[2]) / 2) : col; for (const v of [a, b, e]) { p.push(v[0], v[1], v[2]); n.push(A.x, A.y, A.z); cl.push(...w); } } }
  if (!Q.level) { const o = small(c).buf(paint); for (const [k, l] of [['p', p], ['n', n], ['c', cl]]) for (const v of l) o[k].push(v); return; } // on a weak device all ground of one paint is one drawing
  const m = new THREE.Mesh(buffers({ position: p, normal: n, color: cl }), PAINT[paint]); m.receiveShadow = true; m.name = 'ground'; c.g.add(m);
}
