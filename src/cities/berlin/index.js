// Berlin 2026, driven through its year. #city=berlin
import { stretches } from '../../layout.js';
import jan from './jan.js';
import mar from './mar.js';
import apr from './apr.js';
import may from './may.js';
import jun from './jun.js';
import jul from './jul.js';
import aug from './aug.js';
import sep from './sep.js';
import oct from './oct.js';
import nov from './nov.js';
import dec from './dec.js';
import { FINDS, GAGS } from './finds.js';

const PI = Math.PI, TAU = PI * 2;

export default {
  ...stretches([jan, mar, apr, may, jun, jul, aug, sep, oct, nov, dec]),
  FINDS, GAGS,
  GATES: { jan: { at: 'platz', light: 'kino', before: 70, after: 20 }, may: { at: 'allee', light: 'karneval', before: 40, after: 40 }, jun: { at: 'ubahn', until: 'oben', light: 'ubahn', before: 16, after: 24 } },
  TRAITS: {
    jan: { xmas: false }, mar: { xmas: false, dry: true, look: 'race' }, apr: { xmas: false, dry: true }, may: { xmas: false, dry: true }, jun: { xmas: false, dry: true, dusty: true }, jul: { xmas: false, dry: true },
    aug: { xmas: false, dry: true }, sep: { xmas: false, dry: true, dusty: true }, oct: { xmas: false, look: 'travel' }, nov: { xmas: false },
  },
  SOUND: {
    music: {
      'berlin-kino': { len: 31.3044, hot: true, bar: 1.30435 }, 'berlin-kirsche': { len: 31.3044, bar: 2.6087 }, 'berlin-may': { len: 29.0909, hot: true, bar: 1.81818 }, 'berlin-nacht': { len: 29.5385, hot: true, bar: 1.84615 },
      'berlin-jul': { len: 29.0909, hot: true, bar: 1.81818 }, 'berlin-linden': { len: 34.2857, bar: 1.07143 }, 'berlin-nov': { len: 36.9231, bar: 2.30769 }, 'berlin-tanne': { len: 32.7273, hot: true, bar: 1.36364 },
    },
    place: { 'berlin-tram': 24, 'berlin-ubahn': 24, 'berlin-klassik': 24, 'berlin-feld': 24 },
    songs: { jan: ['jan', 'berlin-kino'], mar: ['apr'], apr: ['berlin-kirsche'], may: ['berlin-may'], jun: ['jun', 'berlin-nacht'], jul: ['berlin-jul'], aug: ['berlin-nacht'], sep: ['aug'], oct: ['berlin-linden'], nov: ['berlin-nov'], dec: ['berlin-tanne'] },
    places: { jan: ['berlin-tram', 'mar'], mar: ['apr'], apr: ['berlin-feld'], may: ['may', 'aug'], jun: ['jun', 'berlin-ubahn'], jul: ['berlin-klassik'], aug: ['mar'], sep: ['berlin-feld'], oct: ['mar'], nov: ['berlin-tram'], dec: ['market'] },
    turn: { jan: 'platz', jun: 'ubahn' }, tunnel: { jun: 'berlin-ubahn' }, waves: { mar: 'wave-run', may: 'wave-stadium' },
    calm: { 'berlin-tram': 0.3, 'berlin-feld': 0.4, 'berlin-klassik': 0.2, apr: 0.4, jun: 0.4 }, voices: { grumble: 'grumble' },
    key: { 'berlin-kino': 3, 'berlin-kirsche': 5, 'berlin-may': 2, 'berlin-nacht': -2, 'berlin-linden': 5, 'berlin-nov': -2, 'berlin-tanne': 5 },
  },
  WORDS: { hello: 'Tach', chatter: 'Quasselstrippe!', all: ['Tach, tach!', 'Tach!'], radar: ['', ''], ranks: ['Neu hier', 'Kiezgast', 'Nachteule', 'Kiezlegende', 'Berliner Original'] },
  MOMENTS: {
    leap: [2, 1.1, 'Between giant kites'], clock: [5, 2, 'The planets came along'], boar: [5, 1.8, 'Stop, thief!'], sweets: [5, 2.4, 'It rained chocolate'], fox: [6, 1.9, 'Side by side with a local'],
    curry: [6, 1.6, 'With extra sauce'], rat: [7, 0.9, 'Below ground, among the stars'], melody: [6, 0.4, 'The street played first'],
  },
  BOARD: {
    s: 74, head: ['Abfahrt', 'Berlin'], late: ['Grund: Fahrer wartet,', 'bis das Eis taut'],
    rows: [['09:01', 'Alex', 'Eis am Draht', '#ffd040'], ['09:02', 'Badesee', '+ 180 Tage', '#ff8060'], ['09:03', 'Tiergarten', 'heute per Kart'], ['09:04', 'Currywurst', 'pünktlich', '#58e070']],
  },
  SHEETS: { shops: 'assets/cities/berlin/shops.webp', signs: 'assets/cities/berlin/signs.webp' }, AO: 'assets/cities/berlin/ao.bin.json', CREDITS: ['assets/cities/berlin/CREDITS.md'],
  skyline(g, gy, spire) {
    const dome = (x, w, y, h) => { g.beginPath(); g.ellipse(x, gy - y, w / 2, h, 0, PI, TAU); g.fill(); }, box = (x, w, h) => g.fillRect(x - w / 2, gy - h, w, h);
    box(1100, 9, 150); g.beginPath(); g.ellipse(1100, gy - 152, 17, 17, 0, 0, TAU); g.fill(); box(1100, 6, 190); box(1100, 2.5, 240); // television tower
    box(960, 96, 58); dome(960, 46, 78, 42); box(960, 46, 80); spire(960, 5, 122, 16); for (const x of [918, 1002]) { box(x, 16, 72); dome(x, 18, 72, 16); } // cathedral
    box(1186, 60, 62); box(1186, 22, 112); // red town hall
    for (const x of [1262, 1286]) spire(x, 11, 74, 58); // twin spires
    box(700, 150, 54); for (const x of [630, 770]) box(x, 18, 72); dome(700, 44, 54, 34); // parliament with its dome
    box(560, 92, 46); box(560, 40, 60); // the gate with its chariot
    box(410, 8, 122); g.beginPath(); g.arc(410, gy - 130, 8, 0, TAU); g.fill(); box(410, 26, 24); // column in the park
    box(250, 34, 70); g.beginPath(); g.moveTo(233, gy - 70); g.lineTo(238, gy - 108); g.lineTo(246, gy - 98); g.lineTo(252, gy - 116); g.lineTo(260, gy - 100); g.lineTo(267, gy - 70); g.fill(); // the broken church tower
    g.beginPath(); g.moveTo(96, gy); g.lineTo(107, gy - 150); g.lineTo(113, gy - 150); g.lineTo(124, gy); g.fill(); box(110, 20, 60); box(110, 14, 152); box(110, 3, 178); // radio tower
    for (const x of [1500, 1610]) { box(x, 40, 60); box(x, 26, 86); dome(x, 26, 86, 26); spire(x, 4, 110, 14); } box(1555, 60, 64); // concert house and its two domes
    for (const [x, h] of [[1790, 118], [1826, 132], [1866, 104]]) box(x, 26, h); // towers of the square
  },
};
