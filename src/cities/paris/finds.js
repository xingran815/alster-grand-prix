// Hidden finds of Paris, and what the ones of its own show: a stone spout that flies along, a catfish, a mill in a hurry, a ticket of gold, a tower that winks.
import * as THREE from '../../../vendor/three.module.min.js';
import { Batch } from '../../gfx.js';
import { SAILS } from './p2-hill.js';

const PI = Math.PI, EGG = new THREE.SphereGeometry(1, 14, 10).toNonIndexed(), V = new THREE.Vector3(), W = new THREE.Vector3();
const solid = (fn) => { const g = new THREE.Group(), B = new Batch(); B.at(new THREE.Matrix4()); fn(B); B.build(g); g.traverse((o) => { o.castShadow = true; }); return g; };
const oval = (B, x, y, z, a, h, l, col, rx = 0, ry = 0, rz = 0, mat = 'plain') => B.geom(mat, EGG, B.local(x, y, z, rx, ry, rz, a, h, l), col);
const side = (me) => (me.x > 0 ? -1 : 1), near = (F, me, d) => Math.min(F.T.hw[Math.floor(me.s)] - 0.4, Math.abs(me.x + side(me) * d)) * Math.sign(me.x + side(me) * d || 1);

// A gargoyle: long neck, open mouth, folded legs, wings of stone that beat all the same. Front is -z.
function gargoyle() {
  const S = 0x8c8374, D = 0x5e564c, g = solid((B) => {
    oval(B, 0, 0, 0.35, 0.34, 0.36, 0.72, S, -0.12); oval(B, 0, 0.1, -0.22, 0.3, 0.34, 0.42, S, -0.3); for (let i = 0; i < 6; i++) { const t = i / 5; B.ball('plain', 0, 0.22 + t * 0.34, -0.45 - t * 0.6, 0.23 - t * 0.05, S, 1, 1, 10); } for (let i = 0; i < 9; i++) B.cone('plain', 0, 0.4 + Math.min(1, i / 4) * -0.02 + Math.max(0, 5 - i) * 0.055, -0.85 + i * 0.2, 0.06, 0.2, D, 5);
    oval(B, 0, 0.66, -1.12, 0.2, 0.19, 0.26, S); oval(B, 0, 0.68, -1.38, 0.13, 0.07, 0.24, S, 0.12); oval(B, 0, 0.5, -1.34, 0.11, 0.05, 0.22, S, 0.5); oval(B, 0, 0.6, -1.3, 0.08, 0.06, 0.18, 0x3a322c); oval(B, 0, 0.75, -1.56, 0.07, 0.05, 0.06, D);
    for (const e of [-1, 1]) { B.ball('gloss', e * 0.12, 0.77, -1.26, 0.05, 0x1a1612, 1, 1, 8); oval(B, e * 0.13, 0.85, -1.24, 0.09, 0.03, 0.1, D, 0, 0, e * -0.4); oval(B, e * 0.24, 0.9, -1.0, 0.05, 0.2, 0.09, S, 0.5, 0, e * -0.7); B.cone('plain', e * 0.1, 0.84, -1.02, 0.045, 0.24, D, 6); oval(B, e * 0.3, -0.16, 0.55, 0.13, 0.24, 0.32, S, 0.4); oval(B, e * 0.3, -0.38, 0.4, 0.09, 0.07, 0.2, D); oval(B, e * 0.24, -0.2, -0.3, 0.09, 0.28, 0.11, S, 0.5); oval(B, e * 0.24, -0.42, -0.44, 0.09, 0.06, 0.15, D); }
    for (let i = 0; i < 8; i++) { const t = i / 7; B.ball('plain', Math.sin(t * 3) * 0.12, 0.02 + Math.sin(t * 2.4) * 0.28, 0.95 + t * 0.75, 0.1 - t * 0.055, S, 1, 1, 7); } B.cone('plain', 0, 0.2, 1.72, 0.12, 0.26, D, 4);
  });
  g.wings = [-1, 1].map((e) => { const w = solid((B) => { const sh = new THREE.Shape(); sh.moveTo(0, 0.3); sh.quadraticCurveTo(0.7, 0.95, 1.7, 0.75); sh.quadraticCurveTo(1.45, 0.4, 1.5, -0.1); sh.quadraticCurveTo(1.15, 0.1, 1.0, -0.4); sh.quadraticCurveTo(0.7, -0.05, 0.45, -0.45); sh.quadraticCurveTo(0.3, -0.1, 0, -0.2); const q = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 6 }).rotateX(PI / 2); const G = q.index ? q.toNonIndexed() : q; if (e < 0) G.rotateZ(PI).rotateX(0); B.geom('two', G, B.local(0, 0, 0), S); for (const [x, z] of [[1.6, 0.7], [1.42, -0.05], [0.95, -0.35]]) B.geom('plain', EGG, B.local(e * x / 2, 0.02, e < 0 ? z / 2 : z / 2, 0, -Math.atan2(z, e * x), 0, Math.hypot(x, z) / 2, 0.045, 0.05), D); }); w.position.set(e * 0.22, 0.3, 0.05); g.add(w); return w; });
  g.scale.setScalar(1.15); return g;
}
// A catfish as long as a kart: broad head, six whiskers, a body that thins to the tail.
function catfish() {
  const D = 0x6e7a5c, L = 0xe8e2c0, g = solid((B) => { oval(B, 0, 0, -1.15, 0.52, 0.3, 0.52, D, 0, 0, 0, 'gloss'); oval(B, 0, -0.1, -1.1, 0.48, 0.24, 0.5, L); oval(B, 0, -0.08, -1.6, 0.34, 0.035, 0.07, 0x6a3a34); for (const e of [-1, 1]) { B.ball('gloss', e * 0.33, 0.18, -1.38, 0.07, 0xe8d060, 1, 1, 10); B.ball('gloss', e * 0.35, 0.19, -1.43, 0.045, 0x101010, 1, 1, 8); for (const [y, l, a] of [[0.02, 1.0, 0.75], [-0.2, 0.42, 0.4], [-0.22, 0.34, 0.1]]) for (let i = 0; i < 20; i++) { const t = i / 19; B.ball('plain', e * (0.22 + Math.sin(a) * l * t), y + Math.sin(t * 3) * 0.12, -1.55 - Math.cos(a) * l * t * 0.7 + t * t * 0.4, 0.035 - t * 0.018, L, 1, 1, 5); } oval(B, e * 0.55, -0.12, -0.72, 0.28, 0.03, 0.16, D, 0, e * -0.6); } });
  g.tail = []; let P = g; for (let i = 0; i < 6; i++) { const t = i / 5, q = solid((B) => { oval(B, 0, 0, 0.16, 0.42 - t * 0.32, 0.31 - t * 0.17, 0.42, D, 0, 0, 0, 'gloss'); oval(B, 0, -0.06, 0.16, 0.36 - t * 0.28, 0.27 - t * 0.17, 0.4, L); if (i === 1) oval(B, 0, 0.32, 0.1, 0.03, 0.18, 0.12, D, 0.5); if (i > 1) oval(B, 0, -0.24 + t * 0.06, 0.16, 0.025, 0.12, 0.26, D); if (i === 5) oval(B, 0, 0, 0.55, 0.03, 0.3, 0.24, D); }); q.position.z = i ? 0.4 : -0.75; P.add(q); g.tail.push(q); P = q; }
  g.scale.setScalar(1.25); return g;
}
// The miller's cat: ginger, tail up.
function cat() {
  const A = 0xd8843a, L = 0xf6ead8, g = solid((B) => { oval(B, 0, 0.42, 0.05, 0.17, 0.19, 0.42, A); oval(B, 0, 0.36, -0.05, 0.13, 0.15, 0.36, L); for (const z of [-0.12, 0.08, 0.28]) oval(B, 0, 0.47, z, 0.172, 0.15, 0.035, 0xb0602a); B.ball('plain', 0, 0.66, -0.42, 0.18, A, 1, 0.92, 12); oval(B, 0, 0.6, -0.56, 0.09, 0.07, 0.07, L); B.ball('plain', 0, 0.63, -0.63, 0.022, 0xe07a7a, 1, 1, 6); for (const e of [-1, 1]) { B.cone('plain', e * 0.1, 0.77, -0.4, 0.06, 0.15, A, 4); B.ball('gloss', e * 0.075, 0.69, -0.57, 0.03, 0x2a5a2a, 1, 1.2, 7); } for (let i = 0; i < 9; i++) { const t = i / 8; B.ball('plain', Math.sin(t * 4) * 0.07, 0.5 + t * 0.62, 0.46 + Math.sin(t * 2.6) * 0.1, 0.055 - t * 0.012, t > 0.8 ? L : A, 1, 1.2, 7); } });
  g.legs = [[-1, -0.24], [1, -0.24], [-1, 0.32], [1, 0.32]].map(([e, z]) => { const q = solid((B) => { oval(B, 0, -0.16, 0, 0.05, 0.19, 0.06, A); oval(B, 0, -0.34, -0.03, 0.055, 0.04, 0.08, L); }); q.position.set(e * 0.1, 0.36, z); g.add(q); return q; }); g.scale.setScalar(1.7); return g;
}
// A ticket as big as a door mat, all in gold, with a round hole punched in it.
function ticket() { return solid((B) => { const sh = new THREE.Shape(); sh.moveTo(-1.2, -0.55); sh.lineTo(1.2, -0.55); sh.lineTo(1.2, 0.55); sh.lineTo(-1.2, 0.55); sh.closePath(); const h = new THREE.Path(); h.absarc(0.86, 0.24, 0.13, 0, PI * 2, true); sh.holes.push(h); const q = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 14 }); B.geom('gloss', q.index ? q.toNonIndexed() : q, B.local(0, 0, -0.025), 0xf8c430); for (const e of [-1, 1]) { B.box('plain', -0.1, -0.42, e * 0.031, 2.0, 0.09, 0.01, 0x7a4c08); B.box('plain', -0.35, 0.28, e * 0.031, 1.3, 0.12, 0.01, 0x7a4c08); for (const x of [-0.5, -0.34, -0.18, -0.06, 0.1, 0.26]) B.box('plain', x, -0.18, e * 0.031, x * 10 % 2 > 0.5 ? 0.09 : 0.05, 0.32, 0.01, 0x9a6410); B.torus('plain', -0.86, -0.02, e * 0.031, 0.16, 0.035, 0x7a4c08, 1, 0, 0, 16); } }); }

const at = (g, x, y, z) => g.localToWorld(V.set(x, y, z));
export const GAGS = {
  gargoyle: { build: gargoyle, life: 6, run(q, me) {
    const u = q.t / q.life, b = q.t * 9, out = Math.max(0, u - 0.8) * 5; this.pose(q.g, me.s + 5.5 + Math.sin(q.t * 1.2) * 1.4 + out * 12, near(this, me, 2.8), 2.1 + Math.sin(b) * 0.16 + (1 - Math.min(1, q.t * 2)) * 4 + out * out * 7); q.g.rotateY(side(me) * 0.25 * Math.sin(q.t)); q.g.rotateX(0.1); q.g.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(b) * 0.7; });
    if (q.t > 0.6 && u < 0.85) { q.g.updateMatrixWorld(); const p = at(q.g, 0, 0.6, -1.6).clone(), d = at(q.g, 0, 0.72, -2.6).sub(p); for (let i = 0; i < 3; i++) this.parts.add(p, W.copy(d).multiplyScalar(8 + i + me.v).add({ x: (Math.random() - 0.5) * 0.7, y: Math.random() * 0.7, z: (Math.random() - 0.5) * 0.7 }), 0.8, 0xd8f0ff, 0, 0.13, 0.2, -12, 0.3); }
  } },
  catfish: { build: catfish, life: 7, run(q, me) {
    const u = q.t / q.life; this.pose(q.g, me.s + 6.5 - Math.min(1, q.t) * 1.5 + Math.max(0, u - 0.8) * 90, near(this, me, 2.7) + Math.sin(q.t * 0.9) * 0.5, 1.5 + Math.sin(q.t * 1.3) * 0.3); q.g.rotateY(Math.sin(q.t * 4.5) * 0.1 + side(me) * 0.12); q.g.tail.forEach((w, i) => { w.rotation.y = Math.sin(q.t * 4.5 - i * 0.7 - 1) * (0.1 + i * 0.045); });
    if (Math.random() < 0.3) { q.g.updateMatrixWorld(); this.parts.add(at(q.g, 0, 0.1, -1.7), W.set(0, 1.6, 0), 1.1, 0xe8fbff, 1, 0.08, 0.05, 2, 0.6); }
  } },
  mill: { build: cat, life: 7, run(q, me) {
    const u = q.t / q.life, b = q.t * 13; SAILS.k = 1 + 13 * Math.sin(Math.min(1, u * 1.02) * PI) ** 0.6; this.pose(q.g, me.s + 5 + Math.sin(q.t * 1.1) + Math.max(0, u - 0.82) * 70, near(this, me, 2.4), Math.abs(Math.sin(b / 2)) * 0.22); q.g.rotateX(Math.sin(b) * 0.09); q.g.legs.forEach((l, i) => { l.rotation.x = Math.sin(b + (i < 2 ? 0 : PI * 0.8) + (i % 2) * 0.5) * 0.95; });
  }, reset() { SAILS.k = 1; } },
  ticket: { build: ticket, life: 6, found(F, me) { F.rain(me, 60, [0xffe070, 0xffc030, 0xfff4c0]); }, run(q, me) {
    const u = q.t / q.life; this.pose(q.g, me.s + 8 + Math.max(0, u - 0.8) * 60, me.x * 0.6 + Math.sin(q.t * 1.7) * 1.6, 2.3 + Math.sin(q.t * 2.3) * 0.5); q.g.rotateY(Math.sin(q.t * 2.1) * 0.9 + (q.t < 1.2 ? (1.2 - q.t) * 9 : 0)); q.g.rotateZ(Math.sin(q.t * 1.7) * 0.25);
    if (Math.random() < 0.35) this.parts.add(V.copy(q.g.position).add(W.set((Math.random() - 0.5) * 2, (Math.random() - 0.5), 0)), W.set(0, 0.5, 0), 0.8, 0xffe080, 2, 0.3, 0.02, -1, 1);
  } },
  sparkle: { build: () => new THREE.Group(), life: 7, run(q, me, dt) { // coloured light falls from the tower, and every now and then a big star flashes up in it
    if ((q.n = (q.n || 0) + dt * 60) > 1) { const n = Math.floor(q.n); q.n -= n; const f = this.T.at(me.s, {}); for (let i = 0; i < n; i++) { const a = 4 + Math.random() * 40, x = (Math.random() - 0.5) * 26, b = Math.random() < 0.2; V.set(f.p[0] + f.t[0] * a + f.r[0] * x, f.p[1] + 2 + Math.random() * 13, f.p[2] + f.t[2] * a + f.r[2] * x); this.parts.add(V, W.set(0, -0.8, 0), b ? 0.5 : 1.8, [0xbff6f0, 0xff8a90, 0xb09aff, 0xffffff][i % 4], 2, b ? 1.5 : 0.42, 0.04, -0.6, 0.6); } }
  } },
};

export const FINDS = [
  { id: 'late', name: 'One more coffee', hint: 'The others leave in a hurry. You are in Paris.', text: 'Nobody in a café will ask you to go. One cup, one chair, one whole afternoon.' },
  { id: 'gargoyle', name: 'Stone with wings', hint: 'Somebody up on the cathedral likes good manners. Call out when you drive along the river.', text: 'Gargoyles have a job: their open mouths throw the rain far away from the walls below.', src: 'https://frenchmoments.eu/gargoyles-and-chimeras/' },
  { id: 'rat', name: 'The neighbour downstairs', hint: 'Even upside down under the ground, a greeting costs nothing.', text: 'Nearly 300 kilometres of old quarry tunnels run below the streets of Paris. This neighbour needs no map.', src: 'https://www.sortiraparis.com/en/what-to-visit-in-paris/history-heritage/articles/251018-under-paris-a-team-surveys-300-kilometres-of-tunnels-to-avert-collapses' },
  { id: 'melody', name: 'Play it yourself', hint: 'The road along the canal has eight keys. Play them all.', text: 'Every 21 June all of France makes music in the streets, for free. Anyone may join in. It began in 1982.', src: 'https://www.culture.gouv.fr/en/evenements-nationaux/fete-de-la-musique' },
  { id: 'sparkle', name: 'A little taller', hint: 'Who races under the iron tower misses the best. Take your time.', text: 'Iron grows in the warmth. On a hot day the Eiffel Tower stands a few millimetres taller.', src: 'https://www.toureiffel.paris/en/news/history-and-culture/why-does-eiffel-tower-change-size' },
  { id: 'catfish', name: 'Whiskers', hint: 'Fish are polite too. Greet them where they live.', text: 'In the 1970s only three kinds of fish were left in the Seine in Paris. Today there are about thirty.', src: 'https://www.paris.fr/pages/plongee-dans-la-biodiversite-de-la-seine-29148' },
  { id: 'mill', name: 'Fresh wind', hint: 'The old mill on the hill has fallen half asleep. Wake it up.', text: 'About thirty windmills once turned on the hill of Montmartre. Two are still there.', src: 'https://frenchmoments.eu/windmills-of-montmartre-paris/' },
  { id: 'ticket', name: 'The golden ticket', hint: 'Someone in the station still remembers cardboard. Say hello.', text: 'The first line of the Paris metro opened on 19 July 1900, at one in the afternoon.', src: 'https://www.ratp.fr/en/decouvrir/patrimoine/histoire-metro-parisien' },
  { id: 'everyone', name: 'Salut to all', hint: 'Seven rivals, one word.', text: 'Salut means hello, and it means goodbye. In a race both can happen within a second.' },
];

export const MOMENTS = { gargoyle: [8, 1.2, 'The cathedral sends its regards'], rat: [7, 0.9, 'The neighbour downstairs'], melody: [6, 0.4, 'The canal plays along'], sparkle: [7, 1.4, 'The tower in new colours'], catfish: [8, 1.6, 'Whiskers in the river'], mill: [6, 1.6, 'The miller sent the cat'], ticket: [8, 1.4, 'Valid for one more ride'], dive: [4, 1.6, 'Under water in the Seine'] };

export const BOARD = {
  s: 34, head: ['Départs', 'Montmartre'], late: ['Motif : le pilote', 'finit son café'],
  rows: [['09:01', 'Printemps', '+ 60 jours', '#ffd040'], ['09:02', 'Été', 'complet', '#ff8060'], ['09:03', 'Hôtel de Ville', 'en kart'], ['09:04', 'Croissants', 'tout chauds', '#58e070']],
};

/** Silhouette on the horizon: domes, towers, the hill with its white church, the iron tower. */
export function skyline(g, gy, spire) {
  const R = (x, y, w, h) => g.fillRect(x, gy - y - h, w, h), dome = (x, y, w, h) => { g.beginPath(); g.ellipse(x, gy - y, w, h, 0, PI, 0); g.fill(); };
  g.beginPath(); g.moveTo(130, gy); g.quadraticCurveTo(330, gy - 74, 380, gy - 76); g.quadraticCurveTo(440, gy - 74, 640, gy); g.fill(); // the hill with its white church
  R(340, 70, 92, 34); for (const [x, w, h] of [[352, 11, 26], [420, 11, 26], [386, 19, 48]]) { R(x - w * 0.8, 96, w * 1.6, 14); dome(x, 108, w, h); R(x - 2, 108 + h - 4, 4, 14); } R(438, 70, 13, 78); dome(444.5, 147, 8, 18);
  R(806, 0, 58, 62); for (const x of [806, 844]) R(x, 60, 20, 44); spire(884, 7, 60, 96); g.fillRect(850, gy - 62, 82, 62); // cathedral: two towers, one spire
  R(1088, 0, 116, 46); R(1120, 44, 52, 30); dome(1146, 72, 27, 44); R(1141, 112, 10, 16); spire(1146, 4, 128, 24); // golden dome
  g.beginPath(); g.moveTo(1430, gy); g.quadraticCurveTo(1482, gy - 70, 1492, gy - 232); g.lineTo(1500, gy - 232); g.quadraticCurveTo(1510, gy - 70, 1562, gy); g.lineTo(1532, gy); g.quadraticCurveTo(1496, gy - 62, 1460, gy); g.fill(); R(1466, 58, 60, 7); R(1480, 118, 32, 6); R(1486, 222, 20, 8); R(1494.5, 230, 3, 26); // the iron tower
  R(1752, 0, 16, 74); R(1812, 0, 16, 74); R(1748, 70, 84, 26); R(1744, 94, 92, 6); // arch
  R(1930, 0, 40, 190); // a lone high block
}
