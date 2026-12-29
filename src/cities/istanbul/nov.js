// November: the marathon from one continent to the other. High over the water on the bridge, the runners on the other half of it.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { gulls, pennant } from '../../kit.js';
import { F } from '../../track.js';
import { TAU, lerp, smooth } from '../../util.js';
import { Runners, arch, band, bunch, cups, water } from '../rome/maratona.js';
import { LANE, asma, deck, tar } from './asma.js';
import { fallen, grove, high } from './guz.js';
import { EAST, NORTH, SEA, SOUTH, homes, hills, inland, quays, relief, sites } from './halic.js';
import * as I from './kit.js';
import { nearest } from './nearest.js';
import { quarter } from './nisantasi.js';
import { ground, place } from './yer.js';

const PI = Math.PI;

export const env = { top: 0x3f72b4, mid: 0x9cbcdc, hor: 0xffdcb0, fog: 0xdcd0c0, dens: 0.0011, sun: [112, 15], sunC: 0xffcc90, sunI: 4.2, hemi: 0.8, hs: 0xb0c8ec, hg: 0xa09480, exp: 1.0, cloud: 0.5, snow: 0, wind: 0.3, win: 0.3, bloom: 0.5 };
export const road = { snow: 0, wet: 0, lines: 0 };
export const traits = { dry: true, look: 'race' };

export function lay(L) {
  const { T, add, pad, boxes, coins, mover, star, sight, mark, here } = L;
  T.road(100, 0, 8, { w: 8.5 }); T.road(100, 48, 18); T.road(90, 0, 16); T.flags = F.BRIDGE; mark('kopru0', here()); T.road(320, 0, 0, { w: 8.5 }); mark('kopru1', here()); T.flags = 0; T.road(120, -62, -12); T.road(70, 0, -8);
  const q = T.marks.kopru0 - L.base, e = T.marks.kopru1 - L.base; for (let i = 0; i < 10; i++) mover(40 + i * 64, 10.8, 5.2, 'runner', { r: 0.7, len: 0.8 }); boxes(80); coins(160, -4, 4, 7); pad(q - 20, 0, 5); coins(q + 60, -5, 5, 10, 9); pad(q + 156, 0, 5); star(q + 210, -6.4); boxes(q + 226); coins(q + 262, 4, -4, 7, 9); pad(e - 20, 0, 5); boxes(e + 150); sight(q + 20, e - 20, -1.8); add('cue', 20, 0, { what: 'cheerwave', strength: 0.6, bells: 1 }); add('cue', e + 40, 0, { what: 'cheerwave', strength: 0.6, bells: 1 }); add('five', e + 60, 0, { l: 50, side: -1, off: 0.78, look: 'race' });
}

const COATS = [0x2a3550, 0x7a2a2a, 0x3a5a4a, 0xa8742a, 0x24262a, 0x5a3a6a, 0xc8c0b0, 0x2a6a7a, 0xc84a2a], HAIR = [0x20140e, 0x3a2418, 0x14100e, 0x5a3a20, 0x8a6a40], BALLOONS = [0xe03a30, 0xf4c430, 0x2a86d0, 0x2aa05c, 0xf6f4ee, 0xf07a28];
const GRASS = [0.42, 0.42, 0.2], DAY = -50; // from this metre on the shores belong to this stretch; before it the night of the last one lies over them
export function build(c) {
  c.ahead = 560; /* the city behind the bridge is there before the hill shows it */ const r = c.r, L = c.len, A = c.mark('kopru0'), B = c.mark('kopru1'), lv = Q.level ?? 2, out = (s, sd, d) => sd * (c.hw(s) + d), at = (s, x, y = 0, ry = 0) => c.mat(s, x, y, ry).clone(), END = L - 58;
  const e0 = [...c.mat(L, 0).elements], end = { x: e0[12], z: e0[14] }, dir = c.dir(L - 1).clone(), inside = quarter(c, L); // inside: the ground of the next stretch
  const up = nearest(c, -80, 222), down = nearest(c, B + 42, L + 60), under = (near, land) => (x, z) => { const y = land(x, z), [D, X, Y, , hw] = near(x, z); return X > 0 && D < hw + LANE + 1.5 ? Math.min(y, Y - 0.8) : y; }, first = under(up, relief(SOUTH, hills.south, up, 74)), second = under(down, relief(EAST, hills.east, down, 60)), foot = (x, z) => (x < -1680 ? first(x, z) : second(x, z));

  // ---- Water: until the last stretch is gone it brings its own; the shore ahead has none -------------------
  { const w = c.water(SEA - 0.05, 0x1c4a5c, { wave: 1.1 }); c.waterMesh = null; c.mirrorY = null; w.scale.set(1.6, 1, 1.7); c.anims.push((t, dt, s) => { w.visible = s > 25; }); }

  // ---- The shore where it starts: houses, then a green slope with trees ------------------------------
  const tint = (x, z) => { const k = 0.8 + 0.25 * Math.sin(x * 0.05) * Math.sin(z * 0.043); return GRASS.map((v) => v * k); };
  ground(c, [-2160, -1770, -1500, -690], 9, first, 'lawn', tint, [true, false]); quays(c, SOUTH, 7, 10, false);
  const away = (near, x, z, d) => { const [D, , , , hw] = near(x, z); return D > hw + d; }, spots = sites(c, [-2140, -1800, -1480, -760], 21, (x, z) => (!away(up, x, z, 52) || inland(SOUTH, x, z) < 14 || (x - c.T.p[c.s0][0]) * c.dir(0).x + (z - c.T.p[c.s0][2]) * c.dir(0).z < 14 ? null : first(x, z) - 0.6));
  place(c, (s) => s < DAY, () => homes(c, spots, 0.42)); const day = place(c, (s) => s >= DAY, () => {
    // ---- The other shore, the way the strait runs, towers of glass far behind ----------------------------
    const NEAR = [-1580, -1300, -1120, -700], mine = (x, z) => x < NEAR[1] && z > NEAR[2] && z < NEAR[3]; ground(c, [-1580, -1240, -2200, 640], 20, (x, z) => (mine(x, z) || inside(x, z) ? null : second(x, z)), 'lawn', tint, [false, false]); ground(c, NEAR, 5, second, 'lawn', tint, [false, true]); ground(c, [-1240, -640, -2200, 880], 40, (x, z) => (inside(x, z) ? null : relief(EAST, hills.east)(x, z)), 'lawn', tint, [false, false]); quays(c, EAST, 1, 8, false);
    homes(c, [...spots, ...sites(c, [-1530, -1180, -2100, 560], 23, (x, z) => (!away(down, x, z, 44) || inside(x, z) || inland(EAST, x, z) < 26 || Math.hypot(x + 1510, z + 962) < 46 ? null : second(x, z) - 0.6))], 0); place(c, (s) => s >= DAY && s < L + 25, () => high(c, [-1060, -640, -1700, 200], 26, (x, z) => 30)); // they are gone before the street of the next stretch points at them
    for (let z = -1700; z < 420; z += 13) { const x = shoreX(z); if (Math.abs(z + 890) > 46 && Math.abs(z + 962) > 40 && r() < 0.86) c.houses.add(r.pick(['cumba', 'cumba', 'apartman']), new THREE.Matrix4().makeRotationY(-PI / 2).setPosition(x + 15, 0.1, z), { seed: r(), xmas: false }); }
    c.land('ortakoy', new THREE.Matrix4().makeRotationY(-PI / 2 + 0.35).setPosition(-1512, 0.3, -962), 1.15);
    ground(c, [-2500, -1790, -580, 500], 48, relief(NORTH, hills.north), 'lawn', tint, [false, false]);
  });
  day.name = 'shores';

  // ---- The bridge and the roads up to it ----------------------------------------------------------------
  deck(c, 200, B + 52, A + 16, B - 16, foot); asma(c, A, B, SEA);
  for (const [a, b] of [[0, 201], [B + 51, L]]) { c.strip('plain', a, b, 1, tar, 0x55585c); c.strip('plain', a, b, 1, [[LANE, 0], [LANE + 0.02, 0.14], [LANE + 0.3, 0.15]], 0xa8a49c, { step: 2 }); c.strip('walk', a, b, 1, [[LANE + 0.3, 0.15], [LANE + 3, 0.16], [LANE + 7, 0.17]], 0xc8c0b4); c.kerb(a, b, -1, 9); for (let s = a + 3; s < b; s += 9) c.at(s, c.hw(s) + LANE / 2, 0.012).box('plain', 0, 0, 0, 0.14, 0.01, 3, 0xe8e8e2); }
  for (let s = 0; s < L; s += 2.5) { c.put('barrier', s, c.hw(s) + 0.45); if ((s < 200 || s > B + 54) && s > 16 && s < END) c.put('barrier', s, c.hw(s) + LANE + 0.4); if ((s < 200 || s > B + 54)) c.put('barrier', s, -c.hw(s) - 0.4); }

  // ---- The runners: out of a side street, over the bridge, and off into the next one -----------------------
  const way = (p) => { const [q, s] = p < 22 ? [(22 - p) / 54, 22 - (22 - p) * 0.3] : p > END ? [(p - END) / 54, END + (p - END) * 0.3] : [0, p]; return c.mat(s, c.hw(s) + 7 + 46 * q * q, 0.02).elements; };
  new Runners(c, (p) => { const e = [...way(p + 0.5)], a = [...way(p - 0.5)]; return [(e[12] + a[12]) / 2, (e[13] + a[13]) / 2, (e[14] + a[14]) / 2, Math.atan2(e[12] - a[12], e[14] - a[14])]; }, -34, END + 58, -5, 5.4, [190, 620, 900][lv]);
  const face = (s, x, y = 0.15) => at(s, x, y, x > 0 ? -PI / 2 : PI / 2); // looks at the road
  for (const [a, b] of [[118, 142], [B + 92, B + 116]]) { water(c, face((a + b) / 2, c.hw(a) + LANE + 1.3), 8); cups(c, a - 16, b + 40, c.hw(a) + LANE * 0.55, c.hw(a) + LANE - 0.4, lv ? 200 : 80); }
  for (const [s, cols] of [[36, [0xe03a30, 0xf8f6f0]], [B + 74, [0x2a86d0, 0xf4c430, 0xf8f6f0]]]) arch(c.at(s, 0, 0), r, c.hw(s) + 0.5, 8.4, cols);
  band(c, face(66, out(66, -1, 3.2)), 10, 0x2a4a8a, 0xf4f0e4);

  // ---- Houses, trees, people ----------------------------------------------------------------------------
  for (const [a, b, sd, off] of [[4, 158, -1, 9], [34, 150, 1, 21.5], [B + 82, L - 3, -1, 9], [B + 86, END + 2, 1, 21.5]]) c.street(a, b, sd, off, { kinds: ['apartman', 'karakoy', 'cumba', 'apartman'], xmas: false, jit: 0.2 });
  for (const h of c.houses.list) c.b.at(h.m).box('stone', 0, -9, 0, 15, 9.1, 13, 0xb0a698);
  { const trees = []; for (const [a, b] of [[8, 200], [B + 56, L - 6]]) for (const sd of [-1, 1]) for (let s = a; s < b; s += r.range(9, 12)) trees.push([at(s, out(s, sd, sd > 0 ? LANE + 4.6 : 5.6), 0.12, r() * TAU), r.range(8, 11)]);
    for (const [near, box] of [[up, [-2080, -1800, -1080, -800]], [down, [-1500, -1330, -1080, -780]]]) for (const [x, y, z] of sites(c, box, 11, (x, z) => { const [D, , , s, hw] = near(x, z); return D < hw + 24 || D > hw + 80 || (s < 150 && s > 0) || s < 0 || s > L - 12 || (s > B + 82 && D < hw + 46) || r() < 0.35 ? null : foot(x, z) - 0.2; })) if ((x - end.x) * dir.x + (z - end.z) * dir.z < -4) trees.push([new THREE.Matrix4().makeRotationY(r() * TAU).setPosition(x, y, z), r.range(7, 12)]);
    for (const [x, y, z] of sites(c, [-1518, -1380, -1260, -560], 13, (x, z) => (down(x, z)[0] < 34 || Math.hypot(x + 1512, z + 962) < 34 || inland(EAST, x, z) < 34 || inside(x, z) || r() < 0.4 ? null : second(x, z) - 0.2))) trees.push([new THREE.Matrix4().makeRotationY(r() * TAU).setPosition(x, y, z), r.range(7, 13)]);
    grove(c, trees); for (const [a, b] of [[8, 200], [B + 60, L - 4]]) { fallen(c, a, b, -1, 0.3, 8, lv ? 700 : 200); fallen(c, a, b, 1, LANE + 0.6, LANE + 7, lv ? 500 : 150); } }
  const who = (m, o) => c.crowd.add(m, r.pick(COATS), r.pick(HAIR), 0, -1, o), cheer = () => ({ calm: r.pick(['clap', 'idle', 'talk', 'wave']), loud: r.pick(['wave', 'cheer', 'clap']) });
  for (const [a, b] of [[4, 196], [B + 58, L - 4]]) for (const sd of [-1, 1]) for (let i = Math.round((b - a) * (sd < 0 ? 0.8 : 0.42) * Q.crowd); i > 0; i--) { const s = r.range(a, b); if ((sd < 0 && Math.abs(s - 66) < 5) || (sd > 0 && (s < 34 || s > END || Math.abs(s - 130) < 13 || Math.abs(s - B - 104) < 13))) continue; who(face(s, out(s, sd, (sd > 0 ? LANE : 0) + r.range(1, 3.6))), { ...cheer(), summer: r() < 0.12 }); }
  for (let s = 14, i = 0; s < L; s += 21, i++) { const sd = i % 2 ? 1 : -1; if ((s > 196 && s < B + 58) || (sd > 0 && (s < 34 || s > END))) continue; bunch(c.at(s, out(s, sd, sd > 0 ? LANE + 0.7 : 0.7), 0.12), r, 5 + i % 3, 2.9, [BALLOONS[i % 6], BALLOONS[(i + 2) % 6]]); }
  for (const s of [92, 172, B + 128]) { const w = c.hw(s) + 7, b = c.at(s, 0, 0); for (let x = -w; x <= w; x += 0.8) pennant(b, x, 8.4 + 1.6 * (x / w) ** 2, 0.5, BALLOONS[Math.round((x + w) / 0.8) % 6]); I.stick(b, 'plain', [-w - 2, 10.4, 0], [-w, 10, 0], 0.02, 0xf0f0f0); }

  // ---- On the water and in the air --------------------------------------------------------------------
  { const WAY = [[-1690, -1500, -1660, -200, 5], [-1600, -620, -1770, -1000, 4], [-1730, -300, -1640, -1300, 4.5], [-1580, -1300, -1610, -700, 3.5]], f = I.fleet(c, WAY.length, I.vapur, { gloss: 'plain', glass: 'plain', glow: 'plain' }), M = new THREE.Matrix4(); f.show(false); let on = false; c.anims.push((t, dt, s) => { const now = s > 25; if (now !== on) f.show(on = now); if (on) WAY.forEach(([x0, z0, x1, z1, v], i) => { const l = Math.hypot(x1 - x0, z1 - z0), q = (t * v / l + i * 0.41) % 2, u = q < 1 ? smooth(q) : 1 - smooth(q - 1), k = q < 1 ? 1 : -1; f(i, M.makeRotationY(Math.atan2(-(x1 - x0) * k, -(z1 - z0) * k)).setPosition(lerp(x0, x1, u), SEA + 0.15 + Math.sin(t + i) * 0.1, lerp(z0, z1, u))); }); }); }
  gulls(c, lv ? 26 : 10, A + 150, -34, 6); c.star(A + 30, 0, 40, 60).star(B - 30, 0, 40, 60).star(A + 200, -110, -20, 60);
  function shoreX(z) { let i = 0; while (i < EAST.length - 4 && EAST[i + 1][1] > z) i++; const [a, b] = [EAST[i], EAST[i + 1]]; return lerp(a[0], b[0], (z - a[1]) / (b[1] - a[1])); }
}
