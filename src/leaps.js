// The leap in the model world: the flight of the camera, what waits in the air, and what happens on the way.
import * as THREE from '../vendor/three.module.min.js';
import { Batch } from './gfx.js';
import { clamp, lerp, smooth } from './util.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), M4 = new THREE.Matrix4();

// Keys of the camera: [how far across the gap, angle around the kart, distance, height, tilt, wider view].
// It starts and ends behind the kart, so that the take-off and the landing are easy to read.
const PATH = [[0.06, 0, 5.2, 2, 0, 0], [0.25, 0.5, 5.8, -1.3, 0.16, 8], [0.47, -1.25, 6.4, 0.7, -0.1, 4], [0.68, -0.4, 8, 5.6, 0, 8], [0.88, 0, 5.8, 2.4, 0, 4]];
const bend = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// The camera at u of the way across: how much this path counts (w), and its angle, distance, height, tilt and view.
export function flight(u) {
  const P = PATH, w = smooth((u - 0.03) / 0.12) * smooth((0.97 - u) / 0.12); let i = 0; while (i < P.length - 2 && u > P[i + 1][0]) i++;
  const t = clamp((u - P[i][0]) / (P[i + 1][0] - P[i][0])), [yaw, dist, h, roll, fov] = [1, 2, 3, 4, 5].map((k) => bend(P[Math.max(0, i - 1)][k], P[i][k], P[i + 1][k], P[Math.min(P.length - 1, i + 2)][k], t));
  return { w, yaw, dist, h, roll, fov };
}
// How fast time runs: nearly a stop where there is most to see, so that the short leap lasts as well.
export const pace = (u) => lerp(1, 0.25, smooth((u - 0.1) / 0.1) * smooth((0.72 - u) / 0.12));

// ---- Scenery: call it while the month is built -----------------------------------
export function sights(c) {
  const g = c.T.gaps.find((q) => q.s0 >= c.s0 && q.s0 < c.sec.s1); if (!g) return; const lip = g.s0 - c.s0, g1 = g.s1 - c.s0;
  const only = (o) => { c.anims.push((t, dt, s) => { o.visible = s > lip - 240 && s < g1 + 90; }); return o; };
  if (c.id === 'nov') plane(c, lip, g1, only);
}
function plane(c, lip, g1, only) { // a model airliner on its way to the model airport
  const o = only(new THREE.Group()), b = new Batch(), body = 0xf6f4ee, red = 0xc8322a; c.g.add(o);
  b.cyl('gloss', 0, 0, 11, 1.75, 1.75, 21, body, 24, 1, -Math.PI / 2); b.ball('gloss', 0, 0, -10, 1.75, body, 1, 1, 20); b.cyl('gloss', 0, 0, 18, 0.35, 1.75, 7.2, body, 20, 1, -Math.PI / 2);
  for (const x of [-1, 1]) {
    b.box('gloss', x * 7, -0.9, 2.6, 12.6, 0.3, 3.1, 0xd4d9de, x * -0.42, 1, 0, x * 0.09); b.box('gloss', x * 13, -0.1, 5.4, 0.2, 1.7, 1.6, red, 0, 1, 0, x * -0.2); b.box('gloss', x * 3.1, 0.7, 16.6, 5.4, 0.2, 1.8, 0xd4d9de, x * -0.4);
    b.cyl('gloss', x * 5, -2, 1.6, 0.95, 0.85, 3.6, body, 18, 1, -Math.PI / 2); b.cyl('plain', x * 5, -2, -1.95, 0.8, 0.8, 0.1, 0x20242a, 18, 1, -Math.PI / 2); for (let i = 0; i < 24; i++) b.box('glow', x * 1.735, 0.32, -7.5 + i * 0.85, 0.05, 0.42, 0.34, 0xffe0a8, 0, 0.9); b.box('gloss', x * 1.74, -0.35, 0.5, 0.05, 0.26, 20, red);
    b.light(x * 13.2, 0.3, 4.7, 3.2, x < 0 ? 0xff3030 : 0x30ff60, 2, 0.4); b.light(x * 1.2, -0.9, -10.6, 3.5, 0xffffff, 1.7);
  }
  b.box('gloss', 0, 1.2, 16.6, 0.3, 5, 2.8, red, 0, 1, -0.45); b.box('glass', 0, 0.75, -11, 1.9, 0.55, 0.7, 0x203040, 0, 1, 0.5); b.light(0, -1.9, 1, 2.6, 0xff4030, 2, 0.7); b.build(o, false); o.scale.setScalar(0.8);
  const u = (s) => (s - lip) / (g1 - lip); c.anims.push((t, dt, s) => { const k = u(s); if (k < -2 || k > 2.4) { o.visible = false; return; } const d = clamp(s + lerp(-34, 88, clamp((k + 0.35) / 1.5)), 0, c.len - 2), sw = Math.sin(t * 0.8) * 0.05; M4.copy(c.mat(s, lerp(24, -16, clamp((k + 0.2) / 1.3)), 0, 0, true)); const f = c.dir(s); o.position.setFromMatrixPosition(M4).addScaledVector(f, d - s); o.position.y = c.T.p[Math.floor(c.s0 + lip)][1] + 17 + Math.sin(t * 0.7) * 0.5; o.rotation.set(0.05, Math.atan2(-f.x, -f.z), 0.22 + sw, 'YXZ'); });
}

// ---- On the way: called for every picture while the player is over a gap ----------
export function show(G, dt) { // the visitors take pictures
  const T = G.T, me = G.race.me, g = G.gap, r = Math.random; if ((G.snap = (G.snap || 0) - dt) > 0) return; G.snap = 0.045 + r() * 0.05;
  const s = clamp(me.s - 20 + r() * 110, 0, T.len - 2), x = (r() < 0.5 ? -1 : 1) * (72 + r() * 10), f = T.at(s, {}); G.parts.add(V.set(f.p[0] + f.r[0] * x, T.p[g.s0][1] + r() * 16, f.p[2] + f.r[2] * x), W.set(0, 0, 0), 0.13, 0x707478, 2, 4 + r() * 4, 1, 0, 0);
}
