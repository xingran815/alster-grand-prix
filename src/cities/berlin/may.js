// May: a lap of the blue track in the Olympic stadium on the evening of the cup final, then the carnival on the avenue of the workers' palaces.
import * as THREE from '../../../vendor/three.module.min.js';
import { FLAGS, flags, confetti, pennant, SUM } from '../../kit.js';
import { watchers, tree, gaslamp, mast } from './kit.js';
import { stadion } from './b1-stadion.js';
import { wagon, troupe, drummers, feathers, litter, HOT } from './b1-karneval.js';
import { walkers } from './b1-kit.js';

const PI = Math.PI, IN = 150, MID = 243.9;
const BLUE = [[0x1450c0, 0xffffff], [0xf0f4f8, 0x1450c0], [0x2a68d8, 0xf4f4f4], [0x7ab0e8, 0x1450c0]], RED = [[0xd8262c, 0xffffff], [0xf4f0ec, 0xd8262c], [0xb81c24, 0xf4f4f4], [0xe8484a, 0xffffff]];
FLAGS.b1blau = ['#1450c0', '#ffffff', '#1450c0', '#ffffff']; FLAGS.b1rot = ['#ffffff', '#d8202c', '#ffffff', '#d8202c']; FLAGS.b1gold = ['#ffd020', '#ff3a80', '#ffd020']; FLAGS.b1tuerkis = ['#18b8a8', '#ffffff', '#ff8a10'];
export default {
  month: { id: 'may', cal: [4], cards: [
    { at: 0, date: '23 May', title: 'The cup final in the Olympic Stadium', text: 'Bayern beat Stuttgart 3–0 in front of 74,036 people.', src: 'https://www.dfb.de/news/vfb-entthront-fc-bayern-gewinnt-zum-21-mal-den-dfb-pokal' },
    { at: 860, date: '24 May', title: 'The Carnival of Cultures', text: '67 groups dance along Karl-Marx-Allee. About 770,000 people watch them.', src: 'https://www.tagesspiegel.de/berlin/strassenfeiern-karneval-der-kulturen-grosser-umzug-zieht-durch-berlin-15634981.html' }] },
  env: { top: 0x2a5cb0, mid: 0xa8b4d8, hor: 0xffc890, fog: 0xe8c0a0, dens: 0.0012, sun: [-28, 14], sunC: 0xffc88c, sunI: 3.4, hemi: 1.0, hs: 0xa8c0f0, hg: 0xd8b090, exp: 0.98, cloud: 0.3, snow: 0, wind: 0.1, win: 1.0, bloom: 0.6 },
  lights: { karneval: { top: 0x1f7ae0, mid: 0x7cc4f4, hor: 0xe8f4fa, fog: 0xdcecf2, dens: 0.0014, sun: [38, 46], sunC: 0xffeec4, sunI: 4.8, hemi: 1.1, hs: 0xd4e0f0, hg: 0xffdca8, exp: 0.94, cloud: 0.25, snow: 0, wind: 0.1, win: 0.2, bloom: 0.5 } },
  road: { snow: 0, wet: 0, tint: 0xfff2e4 },
  lay({ T, coins, boxes, pad, star, sight, spot, mark, here }) {
    T.road(100, 0, 0, { w: 6 }); T.road(50, 0, -5, { bank: 0 });
    const lap = here(); mark('lap', lap); T.road(24, 52, 0, { bank: 0, ease: 0.3 }); T.road(40, -52, 0, { bank: 0, ease: 0.12 }); T.road(78, 0, 0, { bank: 0 }); T.road(142, -180, 0, { bank: 0, ease: 0.05 }); T.road(78, 0, 0, { bank: 0 }); T.road(40, -52, 0, { bank: 0, ease: 0.12 }); T.road(24, 52, 0, { bank: 0, ease: 0.3 });
    const out = here(); mark('out', out); T.road(50, 0, 5, { bank: 0 }); T.road(12, 0, 0); T.road(230, 180, 0, { w: 7, bank: 0 }); const al = here(); mark('allee', al);
    T.road(110, 0, 0, { w: 7 }); T.road(110, 12, 0); T.road(110, -12, 0); T.road(1290 - here(), 0, 0);
    coins(60, 0, 0, 5, 8); sight(90, out - 60); boxes(170, [-3.6, -1.2, 1.2, 3.6]); coins(lap + 70, 3, 3, 8, 8); pad(lap + 140, 0); star(lap + 213, 0); coins(lap + 292, -3, -3, 8, 8); boxes(out + 78, [-3.6, -1.2, 1.2, 3.6]); coins(out + 130, 3, 3, 8, 9); pad(lap + 330, 0); pad(out + 64, 0); pad(al + 60, 0); coins(al + 110, -4, 4, 10, 8); boxes(al + 230, [-3.6, -1.2, 1.2, 3.6]); coins(al + 290, 4, -4, 10, 8); sight(al + 250, al + 410); spot('boar', 'moin', out + 62, al - out - 70);
  },
  build(c) {
    const r = c.r, L = c.len, hw = (s) => c.hw(s), lap = c.mark('lap'), out = c.mark('out'), al = c.mark('allee');
    const span = (a, b, fn) => { const n = c.g.children.length; fn(); const l = c.g.children.slice(n); c.anims.push((t, dt, s) => { const on = s > a && s < b; for (const o of l) o.visible = on; }); };
    span(-1e3, al - 40, () => { stadion(c, 0, MID); confetti(c, lap + 10, out - 10, 1500, [0x1a5ad0, 0xffffff, 0xd8262c, 0xffd040, 0xffffff]); });
    // ---- the way in and out: pale slabs, walls, people with flags
    c.both('stone', -1, 100, [[-0.03, -0.03], [0, 0.12], [0.3, 0.14], [0.31, 0.1]], 0xd8ccb0, { step: 2 }); c.both('walk', -1, 104, [[0.3, 0.12], [9, 0.12]], 0xf0e2c4, { step: 4 }); c.strip('lawn', -1, 100, 1, [[9, 0.12], [22, 0.2], [80, 0.2]], 0xa8c070, { step: 5 }); c.strip('lawn', -1, 100, -1, [[9, 0.12], [14, 0.1]], 0xa8c070, { step: 5 });
    c.strip('walk', 100, lap + 4, 1, [[0, 0.03], [16, 0.03]], 0xe4d6b8, { step: 3 }); c.strip('walk', 100, lap + 4, -1, [[0, 0.03], [10, 0.03]], 0xe4d6b8, { step: 3 }); c.strip('walk', out - 4, out + 52, 1, [[0, 0.03], [16, 0.03]], 0xe4d6b8, { step: 3 }); c.strip('walk', out - 4, out + 52, -1, [[0, 0.03], [10, 0.03]], 0xe4d6b8, { step: 3 });
    for (const e of [-1, 1]) { c.people(2, 98, e, 1.6, 7, 1.5, { pair: e > 0 ? RED : BLUE, amp: 1.2, summer: true, y: 0.13, turn: 0.3 }); walkers(c, 0, 100, e, 6, 22, { coats: e > 0 ? [0xd8262c, 0xf4f0ec, 0xb81c24] : [0x1450c0, 0xf0f4f8, 0x2a68d8], y: 0.13, w: 6, summer: true }); for (let s = 8; s < 98; s += 11) { const m = c.mat(s, e * (hw(s) + (e > 0 ? 17 + r() * 6 : 11.5)), 0.15, r() * 6, true); tree(c.b.at(m), r.range(8, 11), r, 100); } }
    c.lamps(14, 96, 26, { off: 2.4, make: gaslamp(c, 0.5) }); const fl = []; for (let i = 0; i < 16; i++) { const e = i % 2 ? 1 : -1, s = 10 + (i >> 1) * 11.5; fl.push({ k: e > 0 ? 'b1rot' : 'b1blau', s, x: e * (hw(s) + 3 + r() * 2), len: 5.4, w: 2.6 }); }
    for (let s = lap + 14; s < out - 8; s += 13) { const e = -1; fl.push({ k: s < lap + 213 ? 'b1rot' : 'b1blau', s, x: -(hw(s) + 3.4 + r() * 3), len: 4.6, w: 2.4 }); void e; }
    // inside the lap: people on the grass who dance, photographers, stewards
    c.people(lap + 30, out - 30, -1, 2.0, 5, 0.5, { pair: [...RED, ...BLUE], amp: 1.6, summer: true, mix: ['jump', 'clap', 'dance', '', 'cheer'], y: 0.05 }); for (let s = lap + 24; s < out - 20; s += 15) c.crowd.add(c.mat(s, hw(s) + 1.3, 0.05, PI / 2), 0xd4f020, 0xff8a1a, 0, -1, { kind: 'idle', summer: true });
    { const m = (lap + 71 + 39), M0 = c.mat(m, -46, 0.05).clone(); for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2, x = Math.sin(a) * 11, z = Math.cos(a) * 11; c.crowd.add(new THREE.Matrix4().makeRotationY(a + PI).setPosition(x, 0, z).premultiply(M0), i % 2 ? 0xf4f0ec : 0xd8262c, 0xffffff, 1.8, -1, { kind: i % 3 ? 'jump' : 'cheer', summer: true }); } }
    // ---- round the back of the stadium: park, plane trees
    c.both('stone', out + 50, al, [[-0.03, -0.03], [0, 0.12], [0.3, 0.14], [0.31, 0.1]], 0xd8ccb0, { step: 2 }); c.both('walk', out + 50, al, [[0.3, 0.12], [6, 0.12]], 0xf0e2c4, { step: 3 }); c.strip('lawn', out + 52, out + 140, -1, [[6, 0.12], [9, 0.1]], 0xa8c070, { step: 4 }); c.strip('lawn', out + 140, al, -1, [[6, 0.12], [20, 0.4], [70, 0.6]], 0xa8c070, { step: 4 }); c.strip('lawn', out + 60, al, 1, [[6, 0.12], [16, 0.25], [30, 0.2]], 0xa8c070, { step: 4 });
    for (let s = out + 60; s < al; s += 8.5) for (const e of [-1, 1]) { const x = hw(s) + 8 + r() * (e > 0 || s > out + 145 ? 3 : 0.5); tree(c.b.at(c.mat(s, e * x, 0.15, r() * 6, true)), r.range(8.5, 11.5), r, 100); if (e < 0 && s > out + 120) tree(c.b.at(c.mat(s + 4, -(x + 9 + r() * 8), 0.35, r() * 6, true)), r.range(9, 13), r, 100); } for (const e of [-1, 1]) { c.people(out + 64, al - 4, e, 1.5, 4, 0.8, { pair: [...RED, ...BLUE], amp: 1, summer: true, y: 0.13, turn: 0.3 }); walkers(c, out + 64, al, e, 2.5, 26, { coats: [0xd8262c, 0xf4f0ec, 0x1450c0, 0xf0f4f8], y: 0.13, w: 3, summer: true }); } c.lamps(out + 66, al - 6, 30, { off: 1.2, make: gaslamp(c, 0.5) }); for (let i = 0; i < 14; i++) { const s = out + 66 + i * 15.5; fl.push({ k: i % 2 ? 'b1rot' : 'b1blau', s, x: (i % 4 < 2 ? 1 : -1) * (hw(s) + 5.4), len: 5.4, w: 2.4 }); }
    // ---- the avenue
    const E = L, dz = E - 62; c.both('plain', al, L, [[-0.05, 0.0], [7.4, 0.03]], 0x46464a, { step: 3 }); c.both('stone', al, L, [[7.4, 0.02], [7.4, 0.16], [7.7, 0.17]], 0xb8b4ac, { step: 3 }); c.both('walk', al, L, [[7.7, 0.16], [21, 0.2], [38, 0.2]], 0xf0e4d0, { step: 4 });
    for (const e of [-1, 1]) { c.strip('plain', al, L, e, [[-0.1, 0.012], [0.1, 0.034]], 0xf4f4f0, { step: 3 }); c.strip('metal', al + 4, L, e, [[7.86, 1.05], [7.92, 1.12], [7.98, 1.05]], 0xc8ced2, { step: 3 }); for (let s = al + 5; s < L; s += 2.5) { const b = c.at(s, e * (hw(s) + 7.92), 0.16); b.box('metal', 0, 0, 0, 0.05, 0.92, 0.05, 0xc8ced2); if (Math.round(s) % 2) b.box('metal', 0, 0.1, 0, 0.03, 0.04, 2.4, 0xc8ced2); } }
    c.street(al + 20, dz - 14, -1, 21, { kinds: ['palast', 'palast2'], xmas: false }); c.street(al + 20, dz - 14, 1, 21, { kinds: ['palast2', 'palast'], xmas: false }); for (const e of [-1, 1]) c.star(dz, e * 34, 30, 60); span(al - 40, 1e4, () => { for (const e of [-1, 1]) c.land('kuppelturm', c.mat(dz, e * (hw(dz) + 22), 0.1, 0, true).clone()); });
    const F = []; let k = 0; for (let s = al + 46; s < L - 40; s += 66, k++) { const e = k % 2 ? 1 : -1; wagon(c, s, e, k % 5, F); wagon(c, s + 33, -e, (k + 3) % 5, F); troupe(c, s + 10, s + 30, e, 1.5, 6.6, [HOT[k % 8], HOT[(k + 3) % 8]], F, { gap: 2.4 }); if (k % 2) troupe(c, s + 43, s + 60, -e, 1.5, 6.6, [HOT[(k + 5) % 8], HOT[(k + 1) % 8]], F, { gap: 2.4 }); else drummers(c, s + 43, s + 60, -e, 1.6, 6, [[0xffffff, 0xff8a10], [0xffd020, 0xe02a50], [0xf4f0e8, 0x18b8a0]][k % 3]); } feathers(c, F);
    for (const e of [-1, 1]) { watchers(c, al + 6, L - 2, e, 8.5, 5, 660, al + 240, { coats: SUM, hats: [0xf0ece0, 0x2f5a8a, 0xe8b050, 0xc84a5a], summer: true, y: 0.18, phones: 0.4, amp: 1, even: true }); for (let s = al + 14; s < L - 2; s += 11) if (Math.abs(s - dz) > 12) tree(c.b.at(c.mat(s, e * (hw(s) + 15.6), 0.18, r() * 6, true)), r.range(7.5, 9.5), r, 100); } c.lamps(al + 20, L - 4, 33, { off: 13.9, make: mast(c, 0) });
    for (let s = al + 30; s < L - 70; s += 44) { const w = hw(s) + 13.7, b = c.at(s, 0, 0); for (const x of [-w, w]) b.box('metal', x, 0, 0, 0.14, 9.4, 0.14, 0xb8c0c6); for (let i = 0; i < 44; i++) { const q = (i + 0.5) / 22 - 1, y = 9.2 - 1.6 * (1 - q * q); b.box('plain', q * w, y, 0, w / 22 + 0.02, 0.03, 0.03, 0xffffff, 0, 1, 0, Math.atan(3.2 * q / w)); pennant(b, q * w, y, 0.75, HOT[i % 8]); } }
    for (let i = 0; i < 24; i++) { const s = al + 12 + i * 21; if (s < L - 4) fl.push({ k: i % 2 ? 'b1gold' : 'b1tuerkis', s, x: (i % 4 < 2 ? 1 : -1) * (hw(s) + 7.7), len: 5, w: 2.2 }); } confetti(c, al, L, 1700, HOT); litter(c, al, L, 2600); for (let s = al + 60; s < L; s += 105) c.star(s, 0, 15, 44); c.star(lap + 300, -44, 16, 125); flags(c, fl); c.star(lap + 103, -44, 16, 125); c.star(40, 0, 14, 60);
  },
};
void IN;
