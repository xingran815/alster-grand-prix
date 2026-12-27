// Istanbul 2026. What each part means stands in src/cities/README.md. Each month has a file of its own with its light, road and scenery.
import { stretches } from '../../layout.js';
import './landmarks.js'; import './houses.js';
import { MONTHS } from './content.js';
import { FINDS, GAGS, MOMENTS, BOARD } from './finds.js';
import { paving } from '../rome/paving.js';
import { thrift } from './yer.js';
import * as jan from './jan.js'; import * as feb from './feb.js'; import * as mar from './mar.js'; import * as apr from './apr.js';
import * as may from './may.js'; import * as jun from './jun.js'; import * as jul from './jul.js'; import * as aug from './aug.js';
import * as sep from './sep.js'; import * as oct from './oct.js'; import * as nov from './nov.js'; import * as dec from './dec.js';

const YEAR = [jan, feb, mar, apr, may, jun, jul, aug, sep, oct, nov, dec].map((q, i) => ({ month: MONTHS[i], ...q, build(c) { paving(c); q.build(c); thrift(c); } }));
// What a month file says about its stretch, by the id of the stretch: traits, gate
const of = (key, base) => Object.fromEntries(YEAR.filter((q) => base || q[key]).map((q) => [q.month.id, { ...base, ...q[key] }]));

export default {
  ...stretches(YEAR),
  AO: 'assets/cities/istanbul/ao.bin.json',
  SHEETS: { shops: 'assets/cities/berlin/shops.webp', rooms: 'assets/cities/paris/rooms.webp', fronts: 'assets/cities/paris/fronts.webp' }, // the same shops and flats, without Christmas trees
  SOUND: {
    music: {
      'istanbul-vals': { len: 32, hot: true, bar: 1 }, 'istanbul-aksam': { len: 33.3333, bar: 3.33333 }, 'istanbul-carsi': { len: 32.7273, hot: true, bar: 2.04545 }, 'istanbul-lale': { len: 30, bar: 2 }, 'istanbul-kupa': { len: 29.0909, hot: true, bar: 1.81818 },
      'istanbul-yunus': { len: 30, bar: 1.875 }, 'istanbul-jetler': { len: 30.4762, hot: true, bar: 1.90476 }, 'istanbul-palamut': { len: 30, hot: true, bar: 1.25 }, 'istanbul-kule': { len: 30, hot: true, bar: 1.875 },
    },
    place: { 'istanbul-sokak': 24, 'istanbul-vapur': 24, 'istanbul-pazar': 24, 'istanbul-marmaray': 24, 'istanbul-liman': 24, 'rome-fontana': 24 },
    songs: { kar: ['istanbul-vals'], mahya: ['istanbul-aksam'], carsi: ['istanbul-carsi'], lale: ['istanbul-lale'], kupa: ['istanbul-kupa'], turkuaz: ['istanbul-yunus'], sahil: ['jun'], jetler: ['istanbul-jetler'], palamut: ['istanbul-palamut'], kule: ['istanbul-kule'], kopru: ['istanbul-aksam'], gar: ['istanbul-vals'] },
    places: { kar: ['istanbul-sokak'], mahya: ['istanbul-vapur'], carsi: ['istanbul-pazar'], lale: ['rome-fontana'], kupa: ['may'], turkuaz: ['istanbul-vapur'], sahil: ['jun'], jetler: ['aug'], palamut: ['istanbul-liman'], kule: ['istanbul-sokak'], kopru: ['apr'], gar: ['istanbul-sokak'] },
    tunnel: { gar: 'istanbul-marmaray' }, waves: { kupa: 'wave-stadium', jetler: 'wave-stadium', kopru: 'wave-run' },
    calm: { 'istanbul-sokak': 0.3, 'istanbul-vapur': 0.5, 'istanbul-pazar': 0.2, 'istanbul-marmaray': 0.2, 'istanbul-liman': 0.4, 'rome-fontana': 0.4, jun: 0.4, apr: 0.5 }, voices: { grumble: 'grumble' },
    key: { 'istanbul-aksam': 5, 'istanbul-lale': 3, 'istanbul-kupa': -2, 'istanbul-jetler': -5, 'istanbul-palamut': -5, 'istanbul-kule': 2 },
  },
  CREDITS: ['assets/cities/istanbul/CREDITS.md'],
  TRAITS: of('traits', { xmas: false }), GATES: of('gate'), FINDS, GAGS, MOMENTS, BOARD,
  WORDS: { hello: 'Merhaba', chatter: 'Laf ebesi!', all: ['Merhaba, merhaba!', 'Merhaba!'], radar: ['HIZINIZ', 'HOŞ GELDİNİZ'], ranks: ['Turist', 'Çay tiryakisi', 'Vapur yolcusu', 'Mahalleli', 'Has İstanbullu'] },
  // Süleymaniye and Yeni Cami, Hagia Sophia and Sultanahmet far off, and the Galata Tower
  skyline(g, gy) {
    const dome = (x, w, h) => { g.beginPath(); g.ellipse(x, gy - h, w, w * 0.62, 0, Math.PI, 0); g.fill(); g.fillRect(x - w, gy - h - 1, w * 2, h); }, mosque = (x, k, minarets) => { dome(x, 34 * k, 44 * k); dome(x - 30 * k, 22 * k, 30 * k); dome(x + 30 * k, 22 * k, 30 * k); g.fillRect(x - 62 * k, gy - 26 * k, 124 * k, 26 * k); g.fillRect(x - 1, gy - 74 * k, 2, 12 * k); for (const [q, h] of minarets) { const X = x + q * k; g.fillRect(X - 2.2 * k, gy - h * k, 4.4 * k, h * k); for (const e of [0.62, 0.78]) g.fillRect(X - 4 * k, gy - h * k * e, 8 * k, 3 * k); g.beginPath(); g.moveTo(X - 2.6 * k, gy - h * k); g.lineTo(X, gy - (h + 17) * k); g.lineTo(X + 2.6 * k, gy - h * k); g.fill(); } };
    g.beginPath(); g.moveTo(0, gy); for (let x = 0; x <= 2048; x += 16) g.lineTo(x, gy - 22 - 16 * Math.sin(x * 0.0092) - 9 * Math.sin(x * 0.031 + 2)); g.lineTo(2048, gy); g.fill();
    mosque(330, 1.5, [[-70, 92], [70, 92], [-54, 74], [54, 74]]); mosque(760, 1.15, [[-68, 88], [68, 88], [-48, 88], [48, 88]]); mosque(985, 1.25, [[-74, 90], [-52, 90], [-30, 80], [30, 80], [52, 90], [74, 90]]); mosque(1480, 0.9, [[-58, 88], [58, 88]]);
    g.fillRect(1770, gy - 118, 30, 118); g.beginPath(); g.moveTo(1764, gy - 116); g.lineTo(1785, gy - 160); g.lineTo(1806, gy - 116); g.fill();
  },
};
