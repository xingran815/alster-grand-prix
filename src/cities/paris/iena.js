// Pont d'Iéna: five flat arches of pale stone, and a warrior with his horse on a tall pedestal at each of its four corners.
import { LAND, ASHLAR, METAL, LEDGE, BAND, GRANITE, rise, ORN, RAIL } from './kit.js';
import { lerp } from '../../util.js';

const ST = [ASHLAR, 0xf6e8cc], ST2 = [ASHLAR, 0xffffff];
// The bridge runs along z, 156 m long, 36 m wide, road at height 0, water at -7.
LAND.iena = { lod: [260, 520], flood: [1.5, 1.0, 0.56, 12], make(g) {
  const L = g.lod, Z = 78, W = 18, p = 156 / 5;
  for (const s of [1, -1]) g.at(s * W, 0, 0, s * Math.PI / 2, () => {
    const hs = [-2, -1, 0, 1, 2].map((i) => ({ x: i * p, y: -9, w: p - 4, h: 7.3, arch: 'seg' })), l = g.lod; g.lod = 0; g.mat(...ST); g.wall(-Z, Z, -9, 0, hs); for (const h of hs) { g.mat(ASHLAR, 0xd8c8a8); g.reveal({ ...h, y: -9 }, 0, 36); void rise; } g.lod = l; g.mat(...ST2); g.mould(BAND, -Z, Z, -0.5, 0, ''); if (L > 1) return;
    for (const i of [-1.5, -0.5, 0.5, 1.5]) { g.mat(...ST); g.lathe(i * p, -9, 0, [[2, 0], [2, 4.6], [1.6, 5.2], [0, 6.4]], 12, true, 0, -Math.PI / 2, Math.PI / 2); g.mat(ORN, 0xf0e4cc); for (const q of [-1, 1]) g.poly([[i * p, -2.2, 0.12], [i * p + q * 2.2, -1.2, 0.12], [i * p + q * 2.4, -0.7, 0.12], [i * p, -0.9, 0.12]].slice()[q > 0 ? 'slice' : 'reverse']()); }
  });
  for (const s of [1, -1]) g.at(s * (W - 0.25), 0, 0, s * Math.PI / 2, () => { g.mat(...ST2); g.box(-Z, 0.86, -0.3, Z, 1.08, 0.3); g.box(-Z, 0, -0.26, Z, 0.24, 0.26); const n = L > 1 ? 0 : 156 / 1.7 | 0; g.mat(ORN, 0xffffff); for (let i = 0; i < n; i++) { const x = lerp(-Z, Z, i / n); g.rect(x, 0.2, x + 156 / n, 0.9, 0.14, RAIL[4]); g.poly([[x + 156 / n, 0.2, -0.14], [x, 0.2, -0.14], [x, 0.9, -0.14], [x + 156 / n, 0.9, -0.14]], [[RAIL[4][0], RAIL[4][1]], [RAIL[4][2], RAIL[4][1]], [RAIL[4][2], RAIL[4][3]], [RAIL[4][0], RAIL[4][3]]]); } });
} };
// Horse and warrior in stone, 8 m above the road
LAND.cavalier = { lod: [90, 240], flood: [1.7, 1.15, 0.66, 12], make(g) {
  const L = g.lod, b = (x0, y0, z0, x1, y1, z1) => { g.box(x0, y0, z0, x1, y1, z1, 'D'); }; g.mat(...ST); b(-1.9, 0, -2.9, 1.9, 0.9, 2.9); g.mat(...ST2); b(-1.6, 0.9, -2.6, 1.6, 4.9, 2.6); for (let k = 0; k < 4; k++) g.at(0, 0, 0, k * Math.PI / 2, () => { const w = k % 2 ? 2.6 : 1.6, z = k % 2 ? 1.6 : 2.6; g.mould(LEDGE, -w, w, 0.8, z, 'LR'); g.mould(BAND, -w, w, 4.8, z, 'LR'); }); const S = [ASHLAR, 0xfff2dc]; g.mat(...S);
  const rope = (P, R, n = L ? 5 : 9) => { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], c = P[i + 1], d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d), k = d.map((q) => q / l), u = Math.abs(k[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s0 = [k[1] * u[2] - k[2] * u[1], k[2] * u[0] - k[0] * u[2], k[0] * u[1] - k[1] * u[0]], sl = Math.hypot(...s0), s = s0.map((q) => q / sl), t = [s[1] * k[2] - s[2] * k[1], s[2] * k[0] - s[0] * k[2], s[0] * k[1] - s[1] * k[0]]; for (let j = 0; j < n; j++) { const v = (q, r, e) => { const A = (e / n) * Math.PI * 2, x = Math.cos(A), y = Math.sin(A), N = [s[0] * x + t[0] * y, s[1] * x + t[1] * y, s[2] * x + t[2] * y]; return g.v([q[0] + N[0] * r, q[1] + N[1] * r, q[2] + N[2] * r], N, e * r, i); }, q = [v(a, R[i], j), v(c, R[i + 1], j), v(c, R[i + 1], j + 1), v(a, R[i], j + 1)]; g.I.push(q[0], q[1], q[2]); g.I.push(q[0], q[2], q[3]); } } };
  const Y = 5.2; rope([[0, Y + 1.9, -1.9], [0, Y + 2.0, -1.4], [0, Y + 1.85, -0.3], [0, Y + 2, 0.7], [0, Y + 2.2, 1.2]], [0.2, 0.62, 0.58, 0.64, 0.4]); rope([[0, Y + 2.1, 1.0], [0, Y + 3, 1.6], [0, Y + 3.45, 1.75], [0, Y + 3.2, 2.2], [0, Y + 2.9, 2.55]], [0.5, 0.33, 0.3, 0.22, 0.13]);
  for (const [x, z, k] of [[0.3, 0.85, 0.5], [-0.3, 0.85, 0], [0.3, -1.45, -0.2], [-0.3, -1.45, 0.25]]) rope([[x, Y + 1.7, z], [x, Y + 0.95 + (k > 0.4 ? 0.5 : 0), z + k], [x, Y + (k > 0.4 ? 0.8 : 0.1), z + k * 0.6]], [0.27, 0.13, 0.11]); rope([[0, Y + 2, -1.95], [0, Y + 1.5, -2.4], [0, Y + 0.6, -2.45]], [0.16, 0.2, 0.06]);
  rope([[0.95, Y, 0.5], [0.95, Y + 1.1, 0.55], [0.95, Y + 1.7, 0.5], [0.95, Y + 2.3, 0.5], [0.95, Y + 2.45, 0.5]], [0.2, 0.26, 0.24, 0.33, 0.13]); rope([[0.95, Y + 2.45, 0.5], [0.95, Y + 2.65, 0.52], [0.95, Y + 2.9, 0.52]], [0.12, 0.2, 0.05]); rope([[0.75, Y + 2.2, 0.55], [0.45, Y + 2.5, 1.0], [0.1, Y + 2.9, 1.3]], [0.13, 0.1, 0.08]); rope([[1.2, Y + 2.2, 0.5], [1.4, Y + 1.6, 0.6], [1.3, Y + 1.2, 1]], [0.13, 0.1, 0.08]); void METAL; void GRANITE;
} };
