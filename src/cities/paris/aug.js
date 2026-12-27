// August: a golden evening on the Seine. Down the island's avenue towards the Pont de Bir-Hakeim, off its tip and under the water past the divers; when the player comes up again, the moon stands before the sun.
import * as THREE from '../../../vendor/three.module.min.js';
import { F } from '../../track.js';
import { watchers, tree, tricolours, boat, seine, candelabra } from './kit.js';
import { gulls } from '../../kit.js';
import { PARIS } from './houses.js';
import './eiffel.js';
import { metro, DECK } from './p2-bridge.js';
import { under, divers } from './p2-river.js';
import { eclipse } from './p2-eclipse.js';

const ENV = { night: 0.12, top: 0x3a78cc, mid: 0xa4b8e0, hor: 0xffcc80, fog: 0xf0cca0, dens: 0.0008, sun: [118, 17], sunC: 0xffb468, sunI: 2.7, hemi: 0.95, hs: 0xa8b8e8, hg: 0xb08a60, exp: 1.1, cloud: 0.25, stars: 0, snow: 0, wind: 0.1, win: 1.0, bloom: 0.8 };
const DIM = { night: 0.5, top: 0x101c46, mid: 0x344878, hor: 0xd88a54, fog: 0x565670, dens: 0.0012, sunC: 0xd8dcf0, sunI: 0.6, hemi: 0.62, hs: 0x7088c0, hg: 0x4a4650, exp: 1.02, cloud: 0.12, stars: 0.5, win: 1.8, bloom: 0.95 };
const DEEP = { night: 0.45, top: 0x1c3a18, mid: 0x35521e, hor: 0x5a6e24, fog: 0x3c5220, dens: 0.017, sun: [30, 66], sunC: 0xffe08a, sunI: 2.1, hemi: 1.25, hs: 0xb4cc88, hg: 0x545838, exp: 1.2, cloud: -0.6, snow: 0, wind: 0, win: 1.6, bloom: 1.2, heat: 1.6 };
const LIP = 214, DROP = 6, BR = 1.62, SUM = [0xf0f0ea, 0xff9a80, 0x60c0e8, 0xf8d840, 0x58b878, 0xe86a9a, 0xf4e8d0, 0x3a6ac0]; // edge of the leap, how far the water lies below the quay, scale of the bridge

export default {
  month: { id: 'aug', cal: [7], cards: [
    { at: 0, date: '7 and 8 August', title: 'High diving into the Seine', text: 'At the Pont de Bir-Hakeim, 23 athletes jumped from a tower 20 metres high into the river.', src: 'https://www.paris.fr/pages/plongeon-de-haut-vol-dans-la-seine-23-athletes-qui-donnent-le-vertige-35989' },
    { at: 600, date: '12 August', title: 'The sun becomes a crescent', text: 'At 8.17 in the evening the moon covered 92 percent of the sun above Paris.', src: 'https://www.sortiraparis.com/en/news/in-paris/articles/350345-solar-eclipse-on-august-12-in-paris-what-time-can-observers-expect-to-see-it-and-when-will-the-peak-occur' }] },
  env: ENV, lights: { deep: DEEP }, road: { snow: 0, wet: 0.12, cobble: true, tint: 0xffeccc },
  lay({ T, coins, boxes, pad, star, sight, mark, here, toys, spot }) {
    const y0 = T.pos[1]; T.road(60, 0, 0, { w: 8.5 }); T.road(60, 14, 0); T.road(60, -14, 0);
    T.leap({ ramp: LIP - 180, deg: 21, vmin: 47, g: 12, w: 8.5, land: 90, flat: 40, fall: 0.15, dip: 3.5, drop: -DROP });
    T.flags = F.FLOOD; const q = here(), y = T.pos[1]; mark('sink', q); T.road(55, 0, -8.6); T.road(105, 26, 0); T.road(50, 0, 8.6); mark('float', here());
    T.level = y + 0.12; const s0 = T.len - here(), deep = T.p.flatMap((p, s) => (s >= s0 + q && p[1] < T.level - (s < s0 + q + 100 ? 2 : 1.3) ? [s] : [])); T.marks.dive = deep[0]; T.marks.rise = deep.at(-1);
    T.road(40, 0, 0); T.flags = 0; T.road(90, -26, y0 - T.pos[1]); mark('bank', here()); T.road(Math.max(60, 950 - here()), 0, 0);
    const R = T.marks.bank - s0; coins(26, -3, 3, 7); boxes(120); pad(150, 0, 6); star(LIP + 46, 0, 4); pad(q - 44, 0, 6); coins(q + 62, -3, 3, 8, 7); boxes(q + 140); toys('ball', R - 60, [-3, 0, 3]); boxes(R + 24); coins(R + 60, 3, -3, 8, 9); pad(R + 130, 2); sight(20, q + 20); spot('catfish', 'moin', q + 34, 140);
  },
  build(c) {
    const r = c.r, L = c.len, g0 = c.T.gaps.find((q) => q.s0 > c.s0), lip = g0.s0 - c.s0, land = g0.s1 - c.s0, sink = c.mark('sink'), flo = c.mark('float'), quay = c.mark('bank'), Y = c.T.level, y0 = c.T.p[c.s0][1], B = sink + 42;
    const river = seine(c, Y); river.material.userData.u.uCol.value.set(0x1a2c20); c.mirrorBare = true; under(c, sink, flo, Y, river);
    // ---- The island: an avenue of planes, walls down to the water on both sides
    c.kerb(0, lip - 1, 0, 11); c.both('stone', 0, lip, [[10.6, 0.15], [10.7, 0.95], [11.3, 0.95], [11.35, -12]], 0xe8d6b4, { step: 5 }); c.at(lip + 0.6, 0, 0).box('stone', 0, -12, 0, 40.5, 11.9, 1, 0xdcc8a4);
    for (const e of [-1, 1]) { for (let s = 4; s < lip - 14; s += 14) { const m = c.at(s + r.range(-1, 1), e * (c.hw(s) + 7.6), 0.15); void m; tree(c.b, r.range(11, 13.5), r, 190); } for (let s = 11; s < lip - 20; s += 28) { candelabra(c, s, e * (c.hw(s) + 1.6), 0.12, { h: 4.8 }); } watchers(c, 6, lip - 4, e, 1.3, 7.5, 190, B, { phones: 0.3 }); }
    c.fence(6, lip - 38); for (let s = 18; s < lip - 20; s += 28) for (const e of [-1, 1]) c.put('bench', s, e * (c.hw(s) + 9.4), 0.15, e > 0 ? Math.PI / 2 : -Math.PI / 2, { snow: false });
    // ---- Both banks: high embankment walls, trees, boulevard houses above them, the lower quay full of people
    const bank = (a, b, x) => { c.both('stone', a, b, [[x, -9], [x + 0.6, y0 + 0.4], [x + 1.4, y0 + 0.4], [x + 1.5, y0 - 0.6], [x + 60, y0 - 0.4], [x + 320, y0]], 0xdccaa8, { abs: true, step: 10, overGap: true }); c.both('walk', a, b, [[x - 14, Y - 3], [x - 13.9, Y + 1.1], [x + 0.2, Y + 1.15]], 0xffffff, { abs: true, step: 10, overGap: true }); };
    bank(0, quay + 8, 92);
    for (const e of [-1, 1]) { for (let s = 6; s < quay; s += 14) { const x = e * (c.hw(s) + 99); c.at(s, x, y0 - 0.4, 0, true); tree(c.b, r.range(13, 17), r, 80); }
      for (let s = 0, i = 0; s < quay - 10; i++) { const kind = PARIS[i % 2], w = kind === PARIS[0] ? 17 : 13.2; if (Math.abs(s + w / 2 - B) > 32) c.houses.add(kind, c.mat(s + w / 2, e * (c.hw(s) + 120), y0 - 0.5, -e * Math.PI / 2, true).clone(), { width: w * 1.02, seed: r(), xmas: false }); s += w; }
      for (const [a, b, n] of [[lip - 40, sink + 10, 170], [flo - 30, quay, 110]]) watchers(c, a, b, e, 80, 10, n, B, { y: Y + 1.15, abs: false, even: true, phones: 0.2 }); }
    for (const e of [-1, 1]) for (let s = 40; s < quay; s += 80) c.star(s, e * 122, 10, 44);
    // ---- The landing on the water: floats with people on them line the way to the dive
    const V3 = new THREE.Vector3(), onFloat = (a, b, e, n, to) => { const Z = c.mat(to, 0, 0).elements.slice(); for (let i = 0; i < n; i++) { const s = a - 6 + ((i + r()) / n) * (b - a + 6), x = e * (c.hw(s) + 1.7 + r() ** 1.5 * 7.2), m = c.mat(s, x, Y + 0.45, 0, true).clone(), q = m.elements, t = r() < 0.45 ? Math.atan2(c.dir(s).z * e, -c.dir(s).x * e) : Math.atan2(Z[12] - q[12], Z[14] - q[14]), k = r.range(0.9, 1.08) * (r() < 0.12 ? 0.72 : 1), p = [q[12], q[13], q[14]]; m.makeRotationY(t + r.range(-0.4, 0.4)).setPosition(...p).scale(V3.set(k, k, k)); c.crowd.add(m, r.pick(SUM), r.pick([0xf0ece0, 0x2f5a8a, 0xc8322a]), r() < 0.5 ? 1.3 : 0.5, -1, { summer: true }); if (r() < 0.2) { const b = c.b.at(m); b.box('plain', 0.2, 1.72, 0.36, 0.09, 0.17, 0.014, 0x111318, 0, 1, -0.25); } } };
    c.both('gloss', land + 1, sink + 6, [[0.25, 0.02], [0.32, 0.12], [0.34, -0.5]], 0xf4f2ea, { step: 3 }); c.both('plain', land + 1, sink + 6, [[0.3, -0.4], [0.32, -7]], 0x2c6ab0, { step: 3 }); for (let s = land + 3; s < sink - 30; s += 8) for (const e of [-1, 1]) { const h = c.T.p[Math.floor(c.s0 + s)][1] - Y; if (h > 1.2) c.at(s, e * (c.hw(s) + 0.5), Y - 1, 0, true).box('gloss', 0, 0, 0, 0.4, h + 0.9, 0.7, 0xf4f2ea); }
    for (const e of [-1, 1]) { for (let s = land + 6; s < sink + 4; s += 15) { const h = c.at(s, e * (c.hw(s) + 5.4), Y, 0, true); h.box('plain', 0, -0.5, 0, 8.4, 0.95, 14.4, 0xc89a68); h.box('plain', 0, -0.62, 0, 8.7, 0.5, 14.8, 0x2c6ab0); for (const x of [-4.1, 4.1]) { for (const z of [-7, 0, 7]) h.cyl('gloss', x, 0.4, z, 0.06, 0.06, 1, 0xf2f2ee, 8); h.box('gloss', x, 1.36, 0, 0.07, 0.07, 14.2, 0xd8322a); h.box('gloss', x, 0.92, 0, 0.05, 0.05, 14.2, 0xf2f2ee); } }
      onFloat(land + 6, sink, e, 160, B); for (let s = land + 4; s < sink; s += 7) { const b = c.at(s, e * (c.hw(s) + 0.5), Y, 0, true); b.ball('gloss', 0, 0.12, 0, 0.42, s % 14 < 7 ? 0xff6a1a : 0xf4f2ea, 1, 1, 12); } }
    tricolours(c, Array.from({ length: 12 }, (_, i) => ({ m: c.mat(land + 8 + (i >> 1) * 15, (i % 2 ? 1 : -1) * (c.hw(land) + 9.3), Y, 0.35, true).clone(), len: 8.5, w: 3.4, y0: 0.4 })));
    // ---- The towers of the divers
    const tops = []; for (const [s, x] of [[sink + 16, -21], [sink + 20, 23]]) { const e = Math.sign(x), m = c.mat(s, x, Y, 0, true).clone(), b = c.b.at(m), H = 20; b.box('plain', 0, -1, 0, 9, 1.6, 9, 0xe8e4da); b.box('plain', 0, 0.5, 0, 9.3, 0.18, 9.3, 0x2c6ab0);
      for (const u of [-2.3, 2.3]) for (const v of [-2.3, 2.3]) b.cyl('metal', u, 0.6, v, 0.13, 0.13, H + 1, 0xd8dce0, 8); for (let h = 0; h < 10; h++) for (const [a, d, ry] of [[0, 2.3, 0], [0, -2.3, 0], [2.3, 0, 1.5708], [-2.3, 0, 1.5708]]) { const y = 0.6 + h * 2; b.box('metal', a, y + 1.95, d, 4.6, 0.09, 0.09, 0xd8dce0, ry); b.box('metal', a, y + 0.98, d, 5.0, 0.07, 0.07, 0xb4bcc2, ry, 1, 0, h % 2 ? 0.41 : -0.41); }
      for (const [h, w] of [[8, 4.2], [14, 4.6], [H, 6]]) { b.box('plain', 0, h, 1.6, w, 0.3, 7.4, 0xf4f2ec); b.box('plain', 0, h + 0.05, 5.32, w + 0.1, 0.24, 0.1, 0xd8322a); for (const u of [-w / 2, w / 2]) { b.box('gloss', u, h + 1.25, 0.2, 0.06, 0.06, 4.6, 0xd8322a); b.box('gloss', u, h + 0.75, 0.2, 0.05, 0.05, 4.6, 0xf2f2ee); for (const z of [-2, 0.2, 2.4]) b.cyl('metal', u, h + 0.3, z, 0.04, 0.04, 1, 0xe8e8e4, 6); } }
      [0x1d3fa8, 0xf6f4ee, 0xd8232c].forEach((col, i) => { b.box('plain', (i - 1) * 1.55, 1.2, 2.45, 1.5, 6.6, 0.06, col); b.box('plain', (i - 1) * 1.55, 14.9, 2.45, 1.5, 4.8, 0.06, col); }); for (let k = 0; k < 60; k++) b.box('metal', 2.75, 0.8 + k * 0.33, -1.4, 0.05, 0.05, 0.7, 0xc0c6ca);
      for (let k = 0; k < 3; k++) c.crowd.add(m.clone().multiply(new THREE.Matrix4().makeTranslation(-1.6 + k * 1.6, H + 0.3, -1.2)), r.pick(SUM), 0xf0ece0, 0.9, -1, { summer: true }); tops.push({ m: m.clone().multiply(new THREE.Matrix4().makeRotationY(-e * 0.5).setPosition(0, H + 0.3, 5)), until: sink + 40 }); c.star(s, x, 16, 14); }
    divers(c, tops, Y);
    // ---- The bridge with its trains
    const bm = c.mat(B, 0, Y, 0, true).clone().scale(new THREE.Vector3(BR, BR, BR)); c.land('birhakeim', c.mat(B, 0, Y, 0, true).clone(), BR); metro(c, bm, BR); { const up = new THREE.Matrix4(); for (let i = 0; i < 150; i++) { const x = r.range(-118, 118); if (Math.abs(x) < 24) continue; c.crowd.add(bm.clone().multiply(up.makeRotationY(r.range(-0.4, 0.4)).setPosition(x, DECK, 9.6 - r() * 1.4)).scale(new THREE.Vector3(1 / BR, 1 / BR, 1 / BR)), r.pick(SUM), r.pick([0xf0ece0, 0x2f5a8a, 0xc8322a]), r() < 0.5 ? 1.2 : 0.3, -1, { summer: true }); } }
    for (const x of [-70, -30, 0, 30, 70]) c.star(B, x, 12, 26); { const g = c.land('eiffel', c.mat(B + 90, 205, y0 - 0.5, 0.5, true).clone(), 0.86); c.anims.push((t, dt, s) => { g.visible = s > 0 && s < sink; }); }
    boat(c, lip + 70, -84, -34, Y + 0.4, 1.6, 40); boat(c, lip + 30, 34, 84, Y + 0.4, 1.3, 34); gulls(c, 9, sink - 20, 0, 22);
    // ---- Out of the water: the quay on the other side, everybody looks at the sun through cardboard glasses
    c.at(quay + 1, 0, y0, 0, true).box('stone', 0, -14, 4, 420, 13.9, 1.4, 0xdcc8a4); c.deck(flo + 34, quay + 2); c.both('stone', flo + 34, quay + 2, [[0.1, 0], [0.12, 0.95], [0.6, 0.95], [0.62, -1.6]], 0xe8d6b4, { step: 3 });
    c.kerb(quay, L, 0, 16); c.both('walk', quay + 6, L, [[15.6, 0.18], [60, 0.2], [300, 0.2]], 0xffffff, { step: 6 }); for (const e of [-1, 1]) { for (let s = quay + 14; s < L; s += 15) { c.at(s, e * (c.hw(s) + 13.5), 0.15); tree(c.b, r.range(10, 12.5), r, 170); } for (let s = quay + 20; s < L - 8; s += 26) { candelabra(c, s, e * (c.hw(s) + 1.7), 0.12, { h: 5 }); } c.street(quay + 46, L - 6, e, 40, { kinds: PARIS, xmas: false }); for (let x = 46, i = 0; x < 230; i++) { const kind = PARIS[(i + (e > 0 ? 1 : 0)) % 2], w = kind === PARIS[0] ? 17 : 13.2; c.houses.add(kind, c.mat(quay + 26, e * (x + w / 2), y0, 0, true).clone(), { width: w * 1.02, seed: r(), xmas: false }); x += w; } for (const x of [70, 130]) c.star(quay + 20, e * x, 12, 32); for (let x = 24; x < 220; x += 13) { c.at(quay + 11, e * x, y0, 0, true); tree(c.b, r.range(9, 12), r, 80); } }
    const Z = new THREE.Vector3(), H = new THREE.Vector3(); for (const [a, b, off, dep, n, y] of [[flo + 4, quay - 4, 1.6, 6, 90, null], [quay + 6, L - 4, 1.4, 5.5, 330, 0.15], [quay + 10, L - 6, 8, 18, 150, 0.15]]) for (const e of [-1, 1]) { if (y === null) { for (let s = a; s < b; s += 14) { const h = c.at(s, e * (c.hw(s) + 5.4), Y, 0, true); h.box('plain', 0, -0.5, 0, 8.4, 0.95, 13.6, 0xc89a68); h.box('plain', 0, -0.62, 0, 8.7, 0.5, 13.9, 0x2c6ab0); } }
      for (let i = 0; i < n; i++) { const s = a + ((i + r()) / n) * (b - a), x = e * (c.hw(s) + off + r() ** 1.6 * dep), k = r.range(0.9, 1.08) * (r() < 0.14 ? 0.7 : 1), m = y === null ? c.mat(s, x, Y + 0.45, Math.PI + r.range(-0.25, 0.25), true).clone() : c.mat(s, x, y, Math.PI + r.range(-0.3, 0.3)).clone(); m.scale(Z.set(k, k, k)); c.crowd.add(m, r.pick(SUM), r.pick([0xf0ece0, 0x2f5a8a, 0xe0a030]), r() < 0.25 ? 0.9 : 0.1, -1, { summer: true, kind: r() < 0.5 ? 'idle' : undefined }); const q = c.b.at(m); q.box('plain', 0, 1.572, 0.118, 0.185, 0.062, 0.012, r.pick([0xf4f0e4, 0xf4f0e4, 0xe04a3a, 0x3a7ad0, 0xf0c030])); for (const u of [-0.045, 0.045]) q.box('gloss', u, 1.584, 0.124, 0.06, 0.038, 0.006, 0x0a0806); for (const u of [-0.093, 0.093]) q.box('plain', u, 1.587, 0.05, 0.006, 0.03, 0.14, 0xf4f0e4); } }
    void H; c.fence(quay + 8, L - 4);
    eclipse(c, ENV, DIM, { from: c.mark('dive') + 12, back: L - 165, end: L - 72, suns: [[118, 17], [2, 12]] });
  },
};
