// February: rain has turned the Circus Maximus into a lake. Round it like the chariots once did, through shallow water.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q, buffers } from '../../gfx.js';
import { towers } from '../../focus.js';
import { gulls } from '../../kit.js';
import { F } from '../../track.js';
import { clamp, lerp, smooth } from '../../util.js';
import { grove } from './land.js';
import { Plan, TOWN } from './terra.js';
import { arrows, ducks, lakeMaterial, pedalo, tape, umbrellas } from './circo.js';
import { bocca } from './finds.js';
import { paving } from './paving.js';
import { veil } from './apart.js';
import * as I from './kit.js';

const { WET, FLOOD } = F, PI = Math.PI;

export const env = { top: 0x56687e, mid: 0x8e9cac, hor: 0xd8d8d2, fog: 0xb4bcc0, dens: 0.0030, sun: [-40, 50], sunC: 0xf4ecdc, sunI: 1.7, hemi: 1.15, hs: 0xb8c8d8, hg: 0x8a8672, exp: 1.0, cloud: 1, rain: 0.5, snow: 0, wind: 0.5, win: 0.9, bloom: 0.5 };
export const road = { snow: 0, wet: 1, reflect: 0.9, lines: 0 };
export const traits = { dry: true };

export function lay(L) {
  const { T, pad, boxes, coins, kicker, mover, star, sight, spot, mark, here } = L;
  T.road(90, 24, -3, { w: 9 }); T.flags = FLOOD; mark('lago', here()); T.road(215, 0, -1); T.road(96, -172, 0, { bank: 0, ease: 0.107 }); T.road(150, 0, 1); T.flags = WET; mark('riva', here()); T.road(95, 82, 4); T.flags = 0; T.road(60, 0, 0);
  const q = T.marks.lago - L.base, z = T.marks.riva - L.base; pad(q - 26, 0, 6); coins(q + 24, -5, 5, 8, 9); boxes(q + 118, [-6, -2, 2, 6]); kicker(q + 160, -4, 5.4, 13, 2.6, 'stall'); star(q + 183, -4, 4.4); coins(q + 236, 3, 3, 7, 8); coins(z - 120, -4, 4, 8, 9); mover(z - 70, 2, 2, 'barrel', { r: 1, len: 1, sway: 4 }); pad(z + 20, 0, 5); sight(q + 30, q + 200, 1); { const s = here() - 14; mark('bocca', s); spot('bocca', 'slow', s - 44, 38); }
}

// The field lies along a line of its own: u metres along it, away from the start, v metres to the right, where the Palatine is
const OX = 28, OF = 200, SN = Math.sin(24 * PI / 180), CS = Math.cos(24 * PI / 180);
export function build(c) {
  paving(c); veil(c, [[40, -190]]); // the river lies too low to look so far
  const P = new Plan(c), r = c.r, lv = Q.level ?? 2, L = c.len, lago = c.mark('lago'), riva = c.mark('riva'), sign = I.boards(c), V = new THREE.Vector3();
  const xy = (u, v) => [OX + u * SN + v * CS, OF + u * CS - v * SN], uv = (X, f) => [(X - OX) * SN + (f - OF) * CS, (X - OX) * CS - (f - OF) * SN], put = (u, v, y, turn = 0) => P.at(...xy(u, v), y, turn - 24 * PI / 180); // turn: 0 looks back to the start, PI / 2 to the Palatine
  // ---- The hollow ------------------------------------------------------------------
  // 1 inside the lake; it ends at the feet of the slopes and where the road climbs out (dry)
  const lake = (u, v) => smooth((60 - v) / 9) * smooth((v + 62) / 9) * smooth((172 - u - v * v * 0.007) / 10) * smooth((u + 104 + 0.12 * Math.abs(v)) / 9), dry = (q) => 1 - smooth((q.s - riva + 14) / 14) * smooth((90 - q.d) / 20), spina = (u, v) => smooth((13 - Math.abs(v)) / 7) * smooth((94 - Math.abs(u + 2)) / 10);
  const H = (X, f, q) => { const [u, v] = uv(X, f), y = q.d < 34 ? c.mat(q.s, q.x).elements[13] : q.y, d = Math.max(0, q.d - q.hw - 3), in_ = lake(u, v) * dry(q), n = 0.5 * Math.sin(X * 0.09) * Math.sin(f * 0.07), pal = u > -125 && v > 0 ? 7 * smooth((v - 62) / 28) + 15 * smooth((v - 118) / 40) : 0, aven = v < 0 ? 9 * smooth((-v - 64) / 26) * smooth((u + 60) / 60) : 0, west = 5 * smooth((u - 168) / 30), slope = Math.max(pal, aven, west) * smooth((d - 6) / 18), low = lerp(y, 0, smooth(d / 40) * (1 - smooth((q.s - 40) / 40) * smooth((L - 70 - q.s) / 40))); if (d <= 0) return Math.min(y, q.y) - 0.9; return lerp(low - 0.06 + slope + n * smooth(d / 20), q.y - 0.8, in_) + 1.25 * spina(u, v); };
  P.ground(H, (X, f, q, y) => { const [u, v] = uv(X, f), n = Math.sin(X * 0.11) * Math.sin(f * 0.13); return Math.abs(q.x) < q.hw + 3.5 && q.s > 60 && q.s < L - 40 ? 0x7a6a4a : y < q.y + 0.5 && lake(u, v) > 0 ? 0x74693f : n > 0.3 ? 0x7f8a52 : 0x6c7f48; }, { st: 7 });
  const high = (X, f) => H(X, f, P.near(X, f)), ground = (u, v, dy = 0, turn = 0) => { const [X, f] = xy(u, v); return P.at(X, f, high(X, f) + dy, turn - 24 * PI / 180); };
  // ---- Water: a lake as high as the road beside it, and a film over the road ----------------
  { const p = [], n = [], a = [], ix = [], st = 6, id = new Map(), U0 = -124, V0 = -76, spot = (i, j) => { const k = i * 1000 + j; if (id.has(k)) return id.get(k); const [X, f] = xy(U0 + i * st, V0 + j * st), q = P.near(X, f), on = q.d < q.hw + 0.4; p.push(X, q.y - (on ? 0.4 : 0.03), -f); n.push(0, 1, 0); a.push(1, 0); id.set(k, p.length / 3 - 1); return p.length / 3 - 1; }; for (let i = 0; i < 53; i++) for (let j = 0; j < 25; j++) if (lake(U0 + (i + 0.5) * st, V0 + (j + 0.5) * st) * dry(P.near(...xy(U0 + (i + 0.5) * st, V0 + (j + 0.5) * st))) > 0.02) { const q = [spot(i, j), spot(i, j + 1), spot(i + 1, j + 1), spot(i + 1, j)]; ix.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    const g = buffers({ position: p, normal: n, aux: a }, ix); g.applyMatrix4(P.F); const m = new THREE.Mesh(g, lakeMaterial({ color: 0x4e5040, reflect: 1, wave: 0.28 })); m.receiveShadow = true; m.name = 'water'; c.g.add(m); c.waterMesh = m; }
  { const p = [], n = [], a = [], ix = [], a0 = lago - 14, a1 = riva + 16; for (let s = a0, i = 0; s <= a1; s += 2, i++) { const k = smooth((s - a0) / 16) * smooth((a1 - s) / 18); for (const x of [-1, 0, 1]) { const e = c.mat(s, x * (c.hw(s) + 0.6), 0.035).elements; p.push(e[12], e[13], e[14]); n.push(0, 1, 0); a.push(k * (x ? 1 : 0.72), 0); } if (i) for (const j of [0, 1]) { const q = i * 3 + j; ix.push(q - 3, q - 2, q + 1, q - 3, q + 1, q); } } const m = new THREE.Mesh(buffers({ position: p, normal: n, aux: a }, ix), lakeMaterial({ color: 0x4a4634, reflect: 0.9, wave: 0.4, thin: true })); m.name = 'film'; m.renderOrder = 1; c.g.add(m); c.unmirrored.push(m); }
  c.mirrorY = c.T.p[c.s0][1]; { const o = {}; c.anims.push((t, dt, s) => { if (s > -200 && s < L + 60) c.mirrorY = c.T.at(c.s0 + clamp(s + 14, 0, L - 1), o).p[1]; }); }
  // ---- The course: clods of turf, tape, arrows round the bend -------------------------------
  c.both('lawn', 60, L - 46, [[-0.05, -0.02], [0.5, 0.1], [1.1, 0.06], [2.4, -0.6]], 0x6a6a40, { step: 2 }); c.both('walk', 0, 62, [[0.02, 0.0], [0.05, 0.15], [5.2, 0.16], [5.6, -0.4]], 0xb8ae9e, { step: 3 }); c.both('walk', L - 48, L, [[0.02, 0.0], [0.05, 0.15], [5.2, 0.16], [5.6, -0.4]], 0xb8ae9e, { step: 3 }); for (const [a, b, sd] of [[64, 318, 1], [70, 306, -1], [400, L - 50, -1], [406, L - 50, 1]]) tape(c, a, b, sd); tape(c, 306, 400, -1); arrows(c, 318, 408, 1, 1.6, -1, 8.2); // the bend goes round to the left
  // ---- What stands round it --------------------------------------------------------------
  const pal = (u, v, k, t = 0) => { const [X, f] = xy(u, v); return c.land('palatino', P.at(X, f, high(X, f) - 1.6, -PI / 2 - 24 * PI / 180 + t), k); }, great = [pal(-6, 101, 1.15), pal(88, 99, 1.3, 0.05), pal(164, 88, 1, 0.3), c.land('moletta', ground(-114, -16, -0.5, PI * 0.8))]; c.land('sostruzioni', ground(-76, -6, -0.4, PI), 0.66); { const [X, f] = xy(40, 142); c.land('palatino', P.at(X, f, high(X, f) - 2, -PI / 2 - 24 * PI / 180 - 0.06), 1.1); }
  c.towers = [...towers({ landmarks: great }), ...[[70, 0, 70], [200, 0, 70], [330, 0, 70], [470, 0, 80], [640, 0, 80]].map(([s, x, q]) => ({ p: new THREE.Vector3().setFromMatrixPosition(c.mat(s, x)), r: q }))];
  // Houses on the Aventine, at the end of the field and behind the start; the hill of ruins has none
  const house = (u0, v0, u1, v1, gap) => P.row(...xy(u0, v0), ...xy(u1, v1), TOWN, high, gap); house(200, -118, 40, -118, 0.1); house(190, -150, -10, -150, 0.1); for (const u of [212, 240, 272]) house(u, 90 + (u - 212) / 4, u, -180, 0.06); P.row(170, 26, 34, 26, TOWN, 0); P.row(-26, 26, -170, 26, TOWN, 0); P.row(34, 42, 170, 42, TOWN, high); P.row(-170, 42, -26, 42, TOWN, high); P.row(-20, 50, -84, 86, TOWN, 0, 0.3); c.street(10, 44, 1, 7, { kinds: TOWN, xmas: false }); c.street(10, 40, -1, 7, { kinds: TOWN, xmas: false }); c.street(L - 44, L - 4, -1, 8, { kinds: TOWN, xmas: false }); P.shops(sign); sign.done();
  // Umbrella pines along the rim and between the ruins; three cypresses at each end of the spina stand where the turning posts of the chariots stood
  const G = grove(c), tree = (kind, u, v, k) => { const [X, f] = xy(u, v), q = P.near(X, f); if (q.d > q.hw + 7 && P.over(X, f) < -5) G.add(kind, P.at(X, f, high(X, f) - 0.2, r() * 6), k); };
  for (let u = -40; u < 176; u += 12) tree('pine', u + r.range(-2, 2), -84 - r() * 5, r.range(0.85, 1.12)); for (let u = -110; u < 190; u += 15) tree('pine', u + r.range(-4, 4), 128 + r() * 26, r.range(0.85, 1.2)); for (let v = -74; v < 90; v += 14) tree('pine', 186 + r() * 7 - v * v * 0.004, v, r.range(0.8, 1.05)); for (const [u, v] of [[-52, 82], [-64, 90], [-80, 78], [-96, 92], [44, 82], [122, 80], [-126, -30], [-136, 6], [-140, -46]]) tree('pine', u, v, r.range(0.85, 1.1));
  for (const e of [-1, 1]) for (const [a, v] of [[0, -4], [4.5, 0], [0, 4]]) tree('cypress', -2 + e * (82 + a), v, r.range(0.62, 0.72)); for (let i = 0; i < 26; i++) tree('cypress', r.range(-90, 180), r.range(84, 170), r.range(0.7, 1.1)); for (let i = 0; i < 40; i++) tree('oleander', r.range(-100, 180), r.range(66, 86), r.range(0.6, 1)); G.done();
  // Drums and blocks of the old spina in the wet grass
  for (let u = -66; u < 72; u += 23) I.rubble(c.b.at(ground(u, r.range(-4, 4), 0)), r, 5, 6);
  // ---- Who is there --------------------------------------------------------------------------
  const COAT = [0xf0c020, 0xe84a30, 0x2a6ab0, 0x2a8a6a, 0x3a4458, 0xd85a90, 0xf08a28, 0x5a6470], held = [], man = (m, o = {}, wet = 0.25) => { const k = r.range(0.9, 1.08), q = m.clone().scale(V.set(k, k, k)); if (!o.calm && r() > wet) { held.push(q); o = { calm: 'mug', loud: 'mug' }; } c.crowd.add(q, r.pick(COAT), r.pick(COAT), 0, -1, o); };
  const bank = (u0, u1, v0, v1, n, turn) => { for (let i = 0; i < n * Q.crowd; i++) { const u = r.range(u0, u1), v = r.range(v0, v1), [X, f] = xy(u, v), q = P.near(X, f); if (q.d > q.hw + 3.4) for (let k = r() < 0.5 ? 2 : 1; k > 0; k--) man(ground(u + k * 0.75, v + r() * 0.4, 0, turn + r.range(-0.5, 0.5)), r() < 0.5 ? {} : { kind: r.pick(['idle', 'talk']) }); } }; bank(-70, 150, 58, 74, 70, -PI / 2); bank(-20, 160, -76, -60, 70, PI / 2); bank(-70, 70, -7, 7, 14, 0); for (const [a, b, sd] of [[4, 60, 1], [4, 60, -1], [318, 408, 1], [L - 90, L - 6, 1], [L - 60, L - 6, -1]]) for (let s = a; s < b; s += r.range(2, 6) / Q.crowd) man(c.mat(s, sd * (c.hw(s) + (s > 300 && s < 420 ? 4.6 : 3) + r() * 1.6), s > 62 && s < L - 48 ? 0 : 0.16, sd > 0 ? -PI / 2 : PI / 2));
  umbrellas(c, held, [0xe03a30, 0xf4c430, 0x2a7ac0, 0x2a9a6a, 0xf0f0ea, 0x26282e, 0xd84a90, 0xf08030, 0x7a4aa0]);
  // Two in a paddle boat, one more tied to the spina, ducks and gulls on the new lake
  { const s = c.mark('bocca'); c.obj(bocca(), s, c.hw(s) + 1.9, 0.14, -0.34); } // the marble mask by the church, see finds.js
  const level = (u, v) => P.near(...xy(u, v)).y - 0.03; for (const [u, v, t, col] of [[34, 22, 2.5, 0xe8442a], [112, 4, 0.7, 0xf0b820], [-10, -21, -0.6, 0x2a8ac0]]) { const m = put(u, v, level(u, v), t).clone(); pedalo(c.b.at(m), col); if (col !== 0x2a8ac0) for (const x of [-0.42, 0.42]) c.crowd.add(m.clone().multiply(new THREE.Matrix4().makeRotationY(PI).setPosition(x, 0.14, 0.42)), r.pick(COAT), r.pick(COAT), 0, -1, { calm: 'sit', loud: 'sit', low: true }); }
  ducks(c, [[-40, 22, 7], [8, 20, 6], [66, 22, 7], [124, 26, 6], [104, -24, 7], [40, -20, 6], [-34, -21, 6], [30, 52, 4], [20, -53, 4]].map(([u, v, q]) => { const e = put(u, v, level(u, v)).elements; return [e[12], e[13], e[14], q]; }), lv ? 6 : 3); for (let i = 0; i < 22; i++) { const u = r.range(-70, 120), v = r.pick([-1, 1]) * r.range(17, 24); c.prop('gull', put(u, v, level(u, v) - 0.05, r() * 6)); } gulls(c, 10, 200, -30, 14); gulls(c, 8, 420, 20, 17);
}
