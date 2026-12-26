// The course: the year in eleven stretches of road plus the things that live on them; January and February share the first.
// Positions in entity lists are metres from the start of the stretch.
import { Track, F } from './track.js';
import { rng, smooth } from './util.js';
import { shows } from './events.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR, RAINBOW } = F;

export function buildCourse() {
  const T = new Track();
  const ents = []; // static things the simulation needs: pads, coins, boxes, kickers, movers, stars
  let base = 0;
  const month = (id, fn) => {
    T.begin(id); base = T.len; fn(); T.end();
  };
  const add = (type, s, x, o = {}) => ents.push({ type, s: base + s, x, ...o });
  const pad = (s, x = 0, w = 3.4) => add('pad', s, x, { w, l: 7 });
  const boxes = (s, xs = [-4.5, -1.5, 1.5, 4.5]) => xs.forEach((x) => add('box', s, x));
  const coins = (s, x0, x1, n = 6, gap = 6) => {
    for (let i = 0; i < n; i++) add('coin', s + i * gap, x0 + ((x1 - x0) * i) / Math.max(1, n - 1));
  };
  // Partial-width ramp. h = lip height.
  const kicker = (s, x, w = 5, l = 13, h = 2.6, skin = 'snow') => add('kicker', s, x, { w, l, h, skin });
  // A second way over roofs: a ramp up to height h, then roofs with gaps between them. at: where each one starts. kick: how
  // steeply the last one throws the kart off its end. find: what a row crossed in one go uncovers.
  const roofs = (s, x, h, w, l, at, skin, o = {}) => {
    add('kicker', s, x, { w: w + 0.8, l: at[0] - s, h, skin, flat: true });
    at.forEach((a, i) => { const end = i === at.length - 1; add('deck', a, x, { w, l, h, skin, kick: end ? o.kick || 0.08 : 0.08, last: end ? at.length : 0, find: o.find }); for (let j = 0; j < 3; j++) add('coin', a + 3 + j * 5, x, { on: h }); });
  };
  const toys = (kind, s, xs, o) => xs.forEach((x, i) => add('toy', s + (i % 2) * 1.2, x, { kind, ...o }));
  const spot = (name, how, s, l, o) => add('spot', s, 0, { name, how, l, ...o });
  const mover = (s, x, v, kind, o = {}) => add('mover', s, x, { v, kind, r: 1.6, len: 2, ...o });
  const star = (s, x, h = 0) => add('star', s, x, { h });
  const zone = (s, l, kind) => add('zone', s, 0, { l, kind });
  // Something to look at from a to b: everybody drives more slowly there, and the camera turns a little to its side.
  const views = [], sight = (a, b, side = 0) => views.push([base + a, base + b, side]);
  const mark = (name, s) => { T.marks = T.marks || {}; T.marks[name] = base + s; };

  // Road through a football ground, the same seen from either end: gate, along one stand, hairpin in front of the
  // curve, back over the centre spot, hairpin, along the other stand. side 1 starts left, -1 right.
  const bowl = (name, side, tun, sw, th, leg, H) => {
    const turf = F.TURF, flat = { bank: 0, f: turf }, s0 = T.len;
    mark(name + '0', s0 - base); T.road(tun, 0, 0, { w: 5.5 }); T.road(sw, -th * side, 0, { bank: 0 }); T.road(sw, th * side, 0, flat);
    T.road(leg, 0, 0, flat); T.road(88, H * side, 0, { ...flat, ease: 0.107 }); T.road(11, 0, 0, flat); mark(name + 'C', T.len - base); T.road(11, 0, 0, flat);
    T.road(88, -H * side, 0, { ...flat, ease: 0.107 }); T.road(leg, 0, 0, flat);
    T.road(sw, -th * side, 0, flat); T.road(sw, th * side, 0, { bank: 0 }); T.road(tun, 0, 0, { w: 8 }); mark(name + '1', T.len - base);
  };

  // ---- JAN, FEB: storm Elli at the Hauptbahnhof, then down onto the frozen Alster
  month('jan', () => {
    T.w = 8.5;
    T.road(195, 0, 0);
    T.road(80, 52, 2.6);
    T.road(35, 0, 0.4);
    T.road(56, 0, -5, { w: 9 });
    const ice = { f: ICE, bank: 0 }, q = T.len - base; mark('alster', q);
    T.road(74, -18, 0, { ...ice, w: 11 });
    T.road(112, 92, 0, ice);
    T.road(48, 0, 0, ice);
    T.road(45, 0, 1, { w: 9 });
    T.road(20, 0, 0);
    coins(108, -4, -4, 5); coins(108, 4, 4, 5);
    mover(128, 3.4, 7, 'plough', { r: 2, len: 6, range: 100 });
    boxes(190); pad(258, 0, 5); coins(300, 0, 0, 7, 9); pad(q + 2, 0, 7);
    coins(q + 40, 0, -5, 5, 8); boxes(q + 96, [-6, -2, 2, 6]); coins(q + 118, 5.5, 5.5, 8, 7);
    kicker(q + 188, -3.6, 6, 13, 2.6); coins(q + 205, -3.6, -3.6, 4, 7); star(q + 210, -3.6, 4.4); pad(q + 268, 0, 5);
    toys('parcel', 92, [-4.4, -2.6]); toys('parcel', 236, [4, 5.8]); toys('snowman', q + 72, [2.4, 5.4]); toys('snowman', q + 160, [3, 6]); spot('swan', 'moin', q + 10, 230);
    zone(40, 250, 'gust'); sight(q + 14, q + 180);
  });
  // ---- MAR: Reeperbahn, time jump over the Kiez, then the narrow Grosse Freiheit
  month('mar', () => {
    T.road(92, 0, 0, { w: 9 });
    T.road(90, 40, 0, { bank: 0.5 });
    T.road(90, -29, 0, { bank: 0.5 });
    T.road(120, 0, 0);
    T.leap({ ramp: 34, deg: 21, vmin: 46, g: 13, land: 95 });
    mark('freiheit', T.len - base);
    T.road(70, -66, 0, { bank: 0.12, w: 5.9 });
    T.road(95, 0, 0);
    const f = T.marks.freiheit - base;
    boxes(62); coins(112, 5, -5, 9, 7);
    add('camera', 286, 0); toys('cone', 200, [5, 6.6]);
    pad(300, 0, 6); pad(344, 0, 6); pad(386, 0, 6);
    coins(452, 0, 0, 6, 9); star(504, 0, 3.2);
    sight(70, 262); sight(f + 20, f + 150);
    boxes(f + 76, [-3.6, -1.2, 1.2, 3.6]); coins(f + 100, 2.5, -2.5, 6, 8);
  });
  // ---- APR: the marathon, along the blue line
  month('apr', () => {
    T.road(90, 0, 0, { w: 9 });
    T.road(85, 48, 0);
    T.road(60, -20, 2);
    T.road(85, -62, 0);
    T.road(65, 0, -2);
    T.road(80, 70, 0);
    T.road(70, -36, 0);
    T.road(90, 0, 0);
    zone(20, 585, 'blueline');
    // The runners have a lane of their own behind the barrier; those at its edge hold out a hand.
    for (let i = 0; i < 9; i++) mover(74 + i * 52, 10.5, 5.2, 'runner', { r: 0.7, len: 0.8 });
    sight(70, 260, -1);
    boxes(130); boxes(385); coins(240, -3, 3, 7); star(335, 7.2); pad(560, 0, 5);
  });
  // ---- MAY: round the Volksparkstadion, harbour birthday, the big leap over the Elbe, round the Millerntor-Stadion
  month('may', () => {
    T.road(50, 0, 0, { w: 7 });
    bowl('hsv', 1, 22, 34, 20.008, 33, 216.566);
    T.road(22, 0, 0);
    T.road(80, -46, 0, { bank: 0.6 });
    const q = T.len - base; mark('harbour', q);
    T.road(60, 0, 6, { f: BRIDGE });
    T.road(85, 52, 0, { f: BRIDGE });
    T.road(105, 0, -6, { f: BRIDGE });
    const lip = T.len - base + 64;
    T.leap({ ramp: 64, deg: 40, vmin: 57, g: 9, w: 10, land: 120, flat: 52, fall: 0.32, dip: 6, glide: 0.58, side: 1 });
    T.road(24, 0, 0, { f: BRIDGE, w: 8 });
    mark('pauli', T.len - base - 10);
    T.road(12, 0, 0, { w: 6.5 });
    bowl('pauli', -1, 8, 26, 22.5, 41, 217.2);
    T.road(18, 0, 0);
    T.road(90, -60, 0, { bank: 0.5 });
    const v = T.len - base; mark('vote', v);
    T.road(130, 0, 0);
    const C = T.marks.hsvC - base, D = T.marks.pauliC - base;
    coins(118, 0, 0, 4, 7); coins(C - 78, 2.6, 2.6, 8, 7); kicker(C - 12, 0, 8.4, 10, 1.25, 'club'); coins(C + 38, -2.6, -2.6, 8, 7); boxes(C + 110, [-3.6, -1.2, 1.2, 3.6]);
    spot('trumpet', 'slow', q + 5, 175); spot('porpoise', 'land', T.gaps.at(-1).s1 + 40 - base, 45);
    roofs(q + 150, 5.5, 2.7, 3.2, 12.2, [q + 164, q + 188, q + 212], 'container');
    coins(q + 60, -4, 4, 8); sight(q + 10, q + 165);
    pad(lip - 130, 0, 6); pad(lip - 84, 0, 7); pad(lip - 46, 0, 9);
    coins(lip + 40, 0, 0, 6, 16); star(lip + 136, -3, 3.5); /* nothing to collect while time stands still */
    boxes(D - 122, [-3.6, -1.2, 1.2, 3.6]); coins(D - 74, -2.6, -2.6, 7, 8); coins(D + 40, 2.6, 2.6, 7, 8); pad(v + 60, 2);
  });
  // ---- JUN: heatwave, then the Old Elbe Tunnel
  month('jun', () => {
    T.road(90, 0, 0, { w: 8.5 });
    T.road(75, -56, 0);
    T.road(95, 0, 0);
    T.road(70, 42, 0);
    T.road(96, 0, -14, { w: 7 });
    const q = T.len - base; mark('tunnel', q);
    T.road(50, 0, 0, { f: INDOOR, w: 6 });
    T.tube(140, 1, 8, 1);
    T.road(25, 0, 0, { f: INDOOR });
    T.tube(130, 1, 8, -1);
    T.road(50, 0, 0, { f: INDOOR });
    T.road(95, 0, 14, { w: 8 });
    T.road(55, 38, 0);
    T.road(35, 0, 0);
    // Water over half the road, now left, now right: it cools whoever drives through. Soft tar is slow and slippery.
    for (const [s, x, w] of [[66, 3.6, 3.4], [134, -3.4, 3.4], [203, 3.6, 3.4], [262, -3.6, 3.4], [322, 3.2, 3.2]]) add('spray', s, x, { w });
    for (const [s, x, w, l] of [[92, 3.2, 3.6, 13], [172, 3.6, 3.4, 15], [228, -3, 3.8, 15]]) add('tar', s, x, { w, l });
    toys('ball', 116, [2, 4, 6]); toys('ball', 252, [-5.6, -4, -2.2]); toys('ball', 300, [1, 3]);
    coins(40, -4, 3, 4); coins(106, -2, -3.4, 4); boxes(158); coins(240, 3, 0, 4); pad(q - 24, 0, 5); pad(q + 42, 0, 5);
    coins(q + 82, 0, 0, 7, 12); star(q + 136, 0); pad(q + 213, 0, 5); coins(q + 252, 0, 0, 7, 11); boxes(q + 466);
    zone(8, q - 14, 'heat');
  });
  // ---- JUL: Schlagermove in the rain, truck hopping
  month('jul', () => {
    T.flags = WET;
    T.road(90, 0, 0, { w: 9 });
    T.road(75, 54, 0);
    T.road(195, 0, 0);
    T.road(80, -66, 0);
    T.road(130, 0, 0);
    T.road(60, 40, 0);
    T.road(25, 0, 0);
    boxes(70); sight(40, 145);
    pad(168, -4.2); roofs(186, -4.2, 3.1, 3.8, 18, [204, 236, 268], 'truck', { kick: 0.34, find: 'hossa' });
    kicker(270, 3.8, 5, 14, 4.2, 'truck'); star(298, 3.8, 6);
    mover(105, 4, 7, 'float', { r: 1.9, len: 12 }); mover(365, -3, 7, 'float', { r: 1.9, len: 12 });
    pad(452, 3.8); kicker(478, 3.8, 5, 14, 4.4, 'truck');
    coins(504, 3.8, -4, 6, 9); boxes(586); mover(510, 3, 7, 'float', { r: 1.9, len: 12, range: 130 });
    T.flags = 0;
  });
  // ---- AUG: the rainbow over the Binnenalster
  month('aug', () => {
    T.road(110, 0, 0, { w: 9 });
    T.flags = RAINBOW | BRIDGE;
    T.road(110, 0, 25);
    T.road(145, -150, 9, { bank: 1.35 });
    T.road(45, 0, 4);
    T.road(155, 175, -11, { bank: 1.35 });
    T.loop(19, 24, 1);
    T.road(45, 0, 0);
    const lip = T.len - base + 44; T.leap({ ramp: 44, deg: 40, vmin: 52.5, g: 9, land: 110, flat: 50, fall: 0.32, dip: 6, glide: 0.58 }); const far = T.len - base;
    T.road(125, -70, -27, { bank: 1.3 });
    T.flags = 0;
    T.road(75, 0, 0);
    sight(20, 104); const W = T.len - base; sight(W - 175, W - 30); boxes(76); pad(124, 0, 6); coins(165, 0, -5, 7); coins(250, -5, -5, 9, 9);
    pad(368, 0, 6); coins(420, 5, 5, 8, 10); pad(553, 0, 7); star(630, 0); pad(lip - 44, 0, 7);
    coins(lip + 34, 0, 0, 5, 16); boxes(W - 155); coins(W - 113, 4, 4, 6);
  });
  // ---- SEP: Reeperbahn Festival: Beatles-Platz, Grosse Freiheit, the stage on the Spielbudenplatz
  month('sep', () => {
    T.road(110, 0, 0, { w: 9 });
    T.road(70, 62, 0, { bank: 0, w: 5.9 });
    mark('gasse', T.len - base);
    T.road(110, 0, 0);
    T.road(70, -62, 0, { bank: 0.12, w: 9 });
    mark('platz', T.len - base);
    T.road(90, 0, 0);
    T.road(75, -66, 0, { bank: 0.5 });
    T.road(75, 70, 0, { bank: 0.5 });
    T.road(85, 0, 0);
    const g = T.marks.gasse - base, q = T.marks.platz - base;
    sight(g + 24, g + 105); sight(q + 10, q + 90); boxes(76); coins(116, 4, 5, 6); pad(g + 14, 0, 4.4); star(g + 62, 4.6); coins(g + 74, -3, 3, 6, 7);
    mover(24, 2, 6, 'taxi', { r: 1.2, len: 2.4 }); mover(q + 96, -3, 6, 'taxi', { r: 1.2, len: 2.4 });
    for (let i = 0; i < 8; i++) add('key', q + 5 + i * 10.5, Math.sin(i * 0.9) * 3, { n: i, w: 3.4 });
    spot('gulls', 'slow', g + 26, 40, { hold: 1 }); boxes(q + 100); coins(q + 172, -4, -6, 5); pad(q + 230, -4, 4); kicker(q + 258, -4, 5, 12, 2.4, 'stage'); coins(q + 274, -4, -4, 3, 7);
  });
  // ---- OCT: storm surge at the Fischmarkt
  month('oct', () => {
    T.flags = WET;
    T.road(80, 0, 0, { w: 8.5 });
    T.road(85, 50, -4);
    mark('flood', 160);
    T.flags = FLOOD;
    T.road(80, 0, -1);
    T.road(90, -44, 0);
    mark('hall', 335);
    T.road(150, 0, 0, { f: INDOOR, w: 9 });
    T.flags = WET;
    T.leap({ ramp: 36, deg: 23, vmin: 46, g: 13, land: 90, flat: 40, fall: 0.15, dip: 3.5 });
    // Down into the flooded street, under the water, and up again. dive, rise: where the camera goes through the surface.
    T.flags = FLOOD;
    const q = T.len - base, y = T.pos[1]; mark('sink', q);
    T.road(55, 12, -8.2);
    T.road(95, 46, 0);
    T.road(50, 0, 8.2);
    mark('float', T.len - base);
    T.level = y + 0.12; const deep = T.p.flatMap((p, s) => (s >= base + q && p[1] < T.level - (s < base + q + 100 ? 2 : 1.3) ? [s] : [])); T.marks.dive = deep[0]; T.marks.rise = deep.at(-1);
    T.road(55, -30, 0);
    T.flags = WET;
    T.road(80, 0, 5);
    T.flags = 0;
    boxes(65); mover(190, -3, 3, 'barrel', { r: 1, len: 1, sway: 3.5 }); mover(235, 3, 2, 'barrel', { r: 1, len: 1, sway: 3 });
    [-3, 0, 2.4, 0, -3].forEach((x, i) => toys('banana', 262 + i * 13, [x], { egg: 1 }));
    mover(300, 0, 3, 'crate', { r: 1.2, len: 1.2, sway: 4 }); coins(200, 4, -4, 8);
    pad(380, 0, 5); pad(450, 0, 6); coins(530, 0, 0, 6, 11); star(575, 2, 3);
    coins(q + 58, -3, 3, 8, 7); boxes(q + 128); pad(q + 148, 0, 6); mover(q + 216, 0, 2, 'crate', { r: 1.2, len: 1.2, sway: 4.5 }); sight(q + 44, q + 140);
    zone(80, q - 80, 'gust'); zone(q + 205, 50, 'gust');
  });
  // ---- NOV: Speicherstadt, then the kart shrinks into Miniatur Wunderland
  month('nov', () => {
    T.road(105, 0, 0, { w: 7.5 });
    T.road(80, 44, 3, { f: BRIDGE });
    T.road(80, -40, -3, { f: BRIDGE });
    T.road(35, 0, 0);
    mark('shrink', 300); mark('gp0', 486); mark('gp1', 552); // the door to Miniatur Wunderland, the tunnel of Monaco
    T.flags = INDOOR;
    T.road(75, 0, 0, { w: 8 });
    T.road(110, -86, 8);
    T.road(90, 66, 12);
    T.leap({ ramp: 28, deg: 15, vmin: 45, g: 13, land: 90 });
    T.road(105, 88, -10, { bank: 1.3 });
    T.loop(16, 22, -1);
    T.road(85, -40, -10);
    T.road(50, 0, 0);
    T.flags = 0;
    toys('sack', 60, [-4.8, -3.2]); toys('sack', 150, [3.4, 5]); toys('sack', 246, [-4.6, 4.6]); add('button', 326, -4.2);
    sight(20, 225, -1); coins(90, -4, 4, 8); boxes(215); coins(345, 0, 0, 6); pad(490, 0, 6); pad(553, 0, 7);
    coins(625, 0, 0, 5, 12); star(660, -2.5, 3); boxes(800); pad(848, 0, 7); coins(1040, 3, -3, 6);
  });
  // ---- DEC: the protest, Jungfernstieg, and home to the Rathausmarkt
  month('dec', () => {
    T.road(100, 0, 0, { w: 8.5 });
    T.road(110, 34, 0);
    T.road(110, -38, 0);
    mark('demoEnd', 320);
    T.road(65, 0, 0);
    T.road(75, 56, 0);
    T.road(90, 0, 0);
    mark('market', 550);
    T.road(85, -72, 0);
    T.road(155, 0, 0, { w: 9 });
    mark('finish', 780);
    T.road(130, 0, 0, { w: 9 });
    coins(60, -5, 5, 8, 7); coins(195, 5, -5, 8, 7); boxes(350); pad(398, 0, 5);
    coins(468, -4, 4, 7); star(522, -7); boxes(560); pad(668, 0, 6); pad(718, 0, 6);
    toys('parcel', 442, [3, 4.8, 6.4]); toys('snowman', 612, [4.6, 6.6]); roofs(664, -5.4, 2.5, 3.6, 13, [676, 701, 726], 'stall', { kick: 0.3 });
    zone(0, 320, 'demo'); sight(0, 300); sight(410, 520, -1); sight(560, 655);
  });

  T.finish();
  T.pace = new Float32Array(T.len).fill(1); T.side = new Float32Array(T.len);
  for (const [a, b, side] of views) for (let s = Math.max(0, a - 80); s < b + 60; s++) { const k = smooth(Math.min((s - a) / 80, (b - s) / 60) + 1); T.pace[s] = Math.min(T.pace[s], 1 - 0.28 * k); T.side[s] = side * k || T.side[s]; }
  T.finishS = T.marks.finish;
  ents.push(...shows(T)); ents.sort((a, b) => a.s - b.s);
  const r = rng(7);
  ents.forEach((e, i) => { e.i = i; e.seed = r(); });
  return { track: T, ents };
}
