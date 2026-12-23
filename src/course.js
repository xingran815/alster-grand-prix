// The course: twelve months, each a stretch of road plus the things that live on it.
// Positions in entity lists are metres from the start of the month.
import { Track, F } from './track.js';
import { rng } from './util.js';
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
  const mover = (s, x, v, kind, o = {}) => add('mover', s, x, { v, kind, r: 1.6, len: 2, ...o });
  const star = (s, x, h = 0) => add('star', s, x, { h });
  const zone = (s, l, kind) => add('zone', s, 0, { l, kind });
  const mark = (name, s) => { T.marks = T.marks || {}; T.marks[name] = base + s; };

  // ---- JAN: storm Elli at the Hauptbahnhof
  month('jan', () => {
    T.w = 8.5;
    T.road(230, 0, 0);
    T.road(95, 58, 1);
    T.road(120, 0, 5);
    T.road(80, -46, 0, { f: ICE });
    T.road(75, 50, -2, { f: ICE });
    T.road(110, 0, -4);
    T.road(130, -70, 0, { w: 8 });
    T.road(110, 0, 0);
    coins(110, -4, -4, 5); coins(110, 4, 4, 5);
    boxes(205); pad(345, 0);
    mover(420, 3, 7, 'plough', { r: 2, len: 6 });
    kicker(600, 3.6, 5.5, 13, 2.6); coins(617, 3.6, 3.6, 4, 7); star(622, 3.6, 4.4);
    boxes(705); pad(842, -3);
    zone(330, 420, 'gust');
  });
  // ---- FEB: the frozen Alster, calm
  month('feb', () => {
    T.road(130, 0, -1, { w: 8 });
    T.road(190, -42, 0);
    T.road(140, 20, 0);
    T.road(190, -48, 0);
    T.road(120, 0, 5, { f: BRIDGE });
    T.road(110, 0, -5, { f: BRIDGE });
    T.road(130, 34, 0);
    T.road(90, 0, 0);
    coins(60, 0, -5, 7); coins(250, -5, 4, 9, 7); boxes(390); coins(460, 5, -4, 9, 7);
    coins(690, 0, 0, 6); star(735, -6.4); boxes(890); pad(1040, 0);
  });
  // ---- MAR: time jump on the Reeperbahn
  month('mar', () => {
    T.road(150, 0, 0, { w: 9 });
    T.road(90, 40, 0);
    T.road(90, -40, 0);
    T.road(170, 0, 0);
    T.leap({ ramp: 34, deg: 21, vmin: 46, g: 13, land: 95 });
    T.road(120, -55, 0);
    T.road(120, 30, 0);
    T.road(60, 0, 0);
    boxes(100); coins(170, 5, -5, 9, 7);
    pad(370, 0, 6); pad(425, 0, 6); pad(478, 0, 6);
    coins(560, 0, 0, 6, 9); star(612, 0, 3.2);
    boxes(790);
  });
  // ---- APR: the marathon, along the blue line
  month('apr', () => {
    T.road(120, 0, 0, { w: 9 });
    T.road(110, 48, 0);
    T.road(100, -20, 3);
    T.road(110, -62, 0);
    T.road(130, 0, -3);
    T.road(100, 70, 0);
    T.road(100, -36, 0);
    T.road(150, 0, 0);
    zone(20, 860, 'blueline');
    for (let i = 0; i < 7; i++) mover(120 + i * 95, i % 2 ? 5.8 : -5.8, 5.2, 'runner', { r: 0.7, len: 0.8, soft: true });
    boxes(180); boxes(560); coins(340, -3, 3, 7); star(470, 7.2); pad(800, 0, 5);
  });
  // ---- MAY: through the Volksparkstadion, harbour birthday, the big leap over the Elbe, through the Millerntor-Stadion
  month('may', () => {
    T.road(80, 0, 0, { w: 8 });
    mark('hsv0', 80); // through the length of the Volksparkstadion
    T.road(200, 0, 0, { w: 9 });
    mark('hsv1', 280);
    T.road(30, 0, 0, { w: 8 });
    T.road(100, -46, 0);
    mark('harbour', 410);
    T.road(80, 0, 6, { f: BRIDGE });
    T.road(110, 52, 0, { f: BRIDGE });
    T.road(150, 0, -6, { f: BRIDGE });
    T.leap({ ramp: 46, deg: 29, vmin: 50, g: 12.5, land: 120, w: 10 });
    T.road(36, 0, 0, { f: BRIDGE });
    mark('pauli', 1080);
    mark('pauli0', 1100); // and of the Millerntor-Stadion
    T.road(150, 0, 0, { w: 9 });
    mark('pauli1', 1250);
    T.road(30, 0, 0);
    T.road(120, -60, 0);
    mark('vote', 1376);
    T.road(190, 0, 0, { w: 8 });
    coins(96, 4, -4, 5); pad(140, 0, 6); kicker(166, 0, 7, 14, 3); coins(184, 0, 0, 5, 7); boxes(232);
    coins(490, -4, 4, 8);
    pad(642, 0, 6); pad(696, 0, 7); pad(740, 0, 9);
    coins(820, 0, 0, 8, 10); star(875, -3, 3.5);
    boxes(1128); coins(1160, 3, -3, 8, 8); pad(1486, 2);
  });
  // ---- JUN: heatwave, then the Old Elbe Tunnel
  month('jun', () => {
    T.road(130, 0, 0, { w: 8 });
    T.road(110, -62, 0);
    T.road(90, 44, 0);
    T.road(110, 0, -14, { w: 7 });
    T.road(50, 0, 0, { f: INDOOR, w: 6 });
    T.tube(190, 1, 8, 1);
    T.road(40, 0, 0, { f: INDOOR });
    T.tube(170, 1, 8, -1);
    T.road(50, 0, 0, { f: INDOOR });
    T.road(110, 0, 14, { w: 8 });
    T.road(90, 38, 0);
    T.road(60, 0, 0);
    coins(100, 3, -5, 7); boxes(255); pad(400, 0, 5); pad(475, 0, 5);
    coins(520, 0, 0, 7, 14); star(590, 0); pad(690, 0, 5); coins(745, 0, 0, 7, 12); boxes(985);
    zone(60, 230, 'heat');
  });
  // ---- JUL: Schlagermove in the rain, truck hopping
  month('jul', () => {
    T.flags = WET;
    T.road(140, 0, 0, { w: 9 });
    T.road(110, 54, 0);
    T.road(210, 0, 0);
    T.road(110, -66, 0);
    T.road(210, 0, 0);
    T.road(110, 40, 0);
    T.road(60, 0, 0);
    boxes(95);
    pad(262, -4); kicker(290, -4, 5, 14, 4.2, 'truck'); coins(312, -4, 3, 5, 9);
    kicker(368, 3.8, 5, 14, 4.2, 'truck'); star(396, 3.8, 6);
    mover(150, 4, 7, 'float', { r: 1.9, len: 12 }); mover(430, -3, 7, 'float', { r: 1.9, len: 12 });
    pad(596, 3.8); kicker(624, 3.8, 5, 14, 4.4, 'truck'); kicker(700, -4, 5, 14, 4.4, 'truck');
    coins(650, 3.8, -4, 6, 9); boxes(800); mover(690, 3, 7, 'float', { r: 1.9, len: 12 });
    T.flags = 0;
  });
  // ---- AUG: the rainbow over the Binnenalster
  month('aug', () => {
    T.road(130, 0, 0, { w: 9 });
    T.flags = RAINBOW | BRIDGE;
    T.road(130, 0, 26);
    T.road(190, -150, 10, { bank: 1.35 });
    T.road(90, 0, 6);
    T.road(210, 175, -14, { bank: 1.35 });
    T.loop(19, 24, 1);
    T.road(80, 0, 0);
    T.leap({ ramp: 26, deg: 16, vmin: 44, g: 13, land: 80 });
    T.road(170, -70, -28, { bank: 1.3 });
    T.flags = 0;
    T.road(90, 0, 0);
    boxes(90); pad(150, 0, 6); coins(200, 0, -5, 7); coins(300, -5, -5, 9, 9);
    pad(465, 0, 6); coins(560, 5, 5, 8, 10); pad(738, 0, 7); star(815, 0); pad(985, 0, 7);
    coins(1040, 0, 0, 5, 12); boxes(1190); coins(1240, 4, 4, 6);
  });
  // ---- SEP: Reeperbahn Festival
  month('sep', () => {
    T.road(170, 0, 0, { w: 8.5 });
    T.road(75, 62, 0);
    T.road(75, -62, 0);
    T.road(150, 0, 0);
    T.road(80, -74, 0);
    T.road(95, 78, 0);
    T.road(160, 0, 0, { w: 9 });
    T.road(80, -30, 0);
    T.road(60, 0, 0);
    boxes(110); coins(170, 4, 6, 6); coins(255, -4, -6, 5); pad(345, 0);
    mover(330, 2, 6, 'taxi', { r: 1.2, len: 2.4 }); mover(600, -3, 6, 'taxi', { r: 1.2, len: 2.4 });
    kicker(590, -4, 5, 12, 2.4, 'stage'); coins(606, -4, -4, 3, 7); star(570, 7.2); boxes(690); pad(830, 0);
  });
  // ---- OCT: storm surge at the Fischmarkt
  month('oct', () => {
    T.flags = WET;
    T.road(120, 0, 0, { w: 8.5 });
    T.road(100, 50, -4);
    mark('flood', 215);
    T.flags = FLOOD;
    T.road(130, 0, -1);
    T.road(110, -44, 0);
    mark('hall', 460);
    T.road(150, 0, 0, { f: INDOOR, w: 9 });
    T.flags = WET;
    T.leap({ ramp: 36, deg: 23, vmin: 46, g: 13, land: 90 });
    T.flags = FLOOD;
    T.road(110, 58, 0);
    T.road(90, -30, 0);
    T.flags = WET;
    T.road(100, 0, 5);
    T.flags = 0;
    boxes(90); mover(250, -3, 3, 'barrel', { r: 1, len: 1, sway: 3.5 }); mover(300, 3, 2, 'barrel', { r: 1, len: 1, sway: 3 });
    mover(390, 0, 3, 'crate', { r: 1.2, len: 1.2, sway: 4 }); coins(270, 4, -4, 8);
    pad(505, 0, 5); pad(575, 0, 6); coins(655, 0, 0, 6, 11); star(700, 2, 3);
    mover(860, 0, 2, 'crate', { r: 1.2, len: 1.2, sway: 4.5 }); boxes(930); pad(1010, 0);
    zone(100, 800, 'gust');
  });
  // ---- NOV: Speicherstadt, then the kart shrinks into Miniatur Wunderland
  month('nov', () => {
    T.road(140, 0, 0, { w: 7.5 });
    T.road(110, 44, 3, { f: BRIDGE });
    T.road(110, -40, -3, { f: BRIDGE });
    T.road(90, 0, 0);
    mark('shrink', 450);
    T.flags = INDOOR;
    T.road(120, 0, 0, { w: 8 });
    T.road(150, -86, 8);
    T.road(120, 66, 14);
    T.leap({ ramp: 28, deg: 15, vmin: 45, g: 13, land: 90 });
    T.road(140, 88, -10, { bank: 1.3 });
    T.loop(16, 22, -1);
    T.road(110, -40, -12);
    T.road(90, 0, 0);
    T.flags = 0;
    coins(120, -4, 4, 8); boxes(300); coins(520, 0, 0, 6); pad(730, 0, 6); pad(818, 0, 7);
    coins(890, 0, 0, 5, 12); star(925, -2.5, 3); boxes(1075); pad(1148, 0, 7); coins(1420, 3, -3, 6);
  });
  // ---- DEC: the protest, Jungfernstieg, and home to the Rathausmarkt
  month('dec', () => {
    T.road(150, 0, 0, { w: 8.5 });
    T.road(170, 34, 0);
    T.road(170, -38, 0);
    mark('demoEnd', 490);
    T.road(130, 0, 0);
    T.road(110, 56, 0);
    T.road(150, 0, 0);
    mark('market', 850);
    T.road(110, -72, 0);
    T.road(190, 0, 0, { w: 9 });
    mark('finish', 1130);
    T.road(130, 0, 0, { w: 9 });
    coins(60, -5, 5, 8, 7); coins(300, 5, -5, 8, 7); boxes(530); pad(600, 0, 5);
    coins(720, -4, 4, 8); star(805, -7); boxes(850); pad(985, 0, 6); pad(1045, 0, 6);
    zone(0, 490, 'demo');
  });

  T.finish();
  T.finishS = T.marks.finish;
  ents.push(...shows(T)); ents.sort((a, b) => a.s - b.s);
  const r = rng(7);
  ents.forEach((e, i) => { e.i = i; e.seed = r(); });
  return { track: T, ents };
}
