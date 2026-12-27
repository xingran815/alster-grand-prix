// Rome 2026. What each part means stands in src/cities/README.md. Each month has a file of its own with its light, road and scenery.
import { stretches } from '../../layout.js';
import './landmarks.js'; import './houses.js';
import { MONTHS } from './content.js';
import { FINDS, GAGS, MOMENTS, BOARD } from './finds.js';
import * as jan from './jan.js'; import * as feb from './feb.js'; import * as mar from './mar.js'; import * as apr from './apr.js';
import * as may from './may.js'; import * as jun from './jun.js'; import * as jul from './jul.js'; import * as aug from './aug.js';
import * as sep from './sep.js'; import * as oct from './oct.js'; import * as nov from './nov.js'; import * as dec from './dec.js';

const YEAR = [jan, feb, mar, apr, may, jun, jul, aug, sep, oct, nov, dec].map((q, i) => ({ month: MONTHS[i], ...q }));
// What a month file says about its stretch, by the id of the stretch: traits, gate
const of = (key, base) => Object.fromEntries(YEAR.filter((q) => base || q[key]).map((q) => [q.month.id, { ...base, ...q[key] }]));

export default {
  ...stretches(YEAR),
  AO: 'assets/cities/rome/ao.bin.json',
  SOUND: {
    music: {
      'rome-saltarello': { len: 30, hot: true, bar: 0.9375 }, 'rome-banda': { len: 29.0909, hot: true, bar: 1.81818 }, 'rome-vespa': { len: 30, hot: true, bar: 1.5 }, 'rome-notte': { len: 32.5424, hot: true, bar: 2.0339 }, 'rome-neve': { len: 36, bar: 3 },
      'rome-temporale': { len: 32, hot: true, bar: 1.6 }, 'rome-fondo': { len: 30, bar: 3 }, 'rome-storni': { len: 30, bar: 2.5 }, 'rome-natale': { len: 30, hot: true, bar: 1.07143 },
    },
    place: { 'rome-fontana': 24, 'rome-tevere': 24, 'rome-acquazzone': 24, 'rome-stormo': 24, 'rome-mercato': 24 },
    songs: { tevere: ['rome-saltarello'], circo: ['nov'], maratona: ['rome-banda'], natale: ['rome-banda'], giro: ['apr'], vespa: ['rome-vespa'], notte: ['rome-notte'], neve: ['rome-neve'], nubifragio: ['rome-temporale', 'rome-fondo'], ottanta: ['aug'], storni: ['rome-storni'], piazze: ['rome-natale'] },
    places: { tevere: ['rome-tevere'], circo: ['rome-fontana'], maratona: ['apr'], natale: ['rome-mercato'], giro: ['apr'], vespa: ['rome-mercato'], notte: ['jul'], neve: ['rome-fontana'], nubifragio: ['rome-acquazzone', 'rome-tevere'], ottanta: ['aug'], storni: ['rome-stormo'], piazze: ['rome-mercato'] },
    turn: { nubifragio: 'sink' }, tunnel: { notte: 'tunnel' }, waves: { maratona: 'wave-run', natale: 'wave-run', giro: 'wave-run', notte: 'wave-stadium', ottanta: 'wave-stadium' },
    calm: { 'rome-tevere': 0.4, 'rome-fontana': 0.4, 'rome-mercato': 0.2, 'rome-stormo': 0.5, apr: 0.3, jul: 0.2, tunnel: 0.3 }, voices: { grumble: 'grumble' },
    key: { 'rome-banda': -4, 'rome-vespa': -2, 'rome-notte': 2, 'rome-neve': 3, 'rome-storni': 2 },
  },
  CREDITS: ['assets/cities/rome/CREDITS.md'],
  TRAITS: of('traits', { xmas: false }), GATES: of('gate'), FINDS, GAGS, MOMENTS, BOARD,
  SHEETS: { shops: 'assets/cities/paris/shops.webp', rooms: 'assets/cities/paris/rooms.webp', fronts: 'assets/cities/paris/fronts.webp' }, // the same shops, without Christmas trees in summer
  WORDS: { hello: 'Ciao', chatter: 'Mamma mia!', all: ['Ciao a tutti!', 'Ciao!'], radar: ['VELOCITÀ', 'SORRIDI!'], ranks: ['Turista', 'Mangiagelato', 'Scooterista', 'Vicino di casa', 'Romano de Roma'] },
  // St Peter's, umbrella pines, the Colosseum and the Vittoriano
  skyline(g, gy) {
    g.beginPath(); g.moveTo(0, gy); for (let x = 0; x <= 2048; x += 16) g.lineTo(x, gy - 16 - 10 * Math.sin(x * 0.0084 + 1) - 6 * Math.sin(x * 0.027)); g.lineTo(2048, gy); g.fill();
    const dome = (x, w, h, k) => { g.beginPath(); g.ellipse(x, gy - h, w, w * 1.1, 0, Math.PI, 0); g.fill(); g.fillRect(x - w, gy - h - 1, w * 2, h); g.fillRect(x - w * 0.16, gy - h - w * (1.1 + k), w * 0.32, w * k); }, pine = (x, h) => { g.fillRect(x - 1.5, gy - h, 3, h); g.beginPath(); g.ellipse(x, gy - h, h * 0.42, h * 0.15, 0, 0, 7); g.fill(); };
    g.fillRect(300, gy - 40, 150, 40); dome(375, 32, 72, 0.5); for (const x of [150, 178, 214, 560, 600, 634, 930, 1240, 1290, 1700, 1742, 1770, 1930]) pine(x, 42 + (x * 7) % 22);
    g.fillRect(780, gy - 58, 116, 58); g.fillRect(772, gy - 74, 26, 74); g.fillRect(878, gy - 74, 26, 74); dome(1090, 17, 52, 0.5); dome(1140, 14, 46, 0.5);
    g.beginPath(); g.moveTo(1420, gy); g.lineTo(1420, gy - 74); g.lineTo(1528, gy - 74); g.lineTo(1556, gy - 46); g.lineTo(1590, gy - 44); g.lineTo(1590, gy); g.fill();
  },
};
