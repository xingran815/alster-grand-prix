// Istanbul 2026, so far with one stretch: the first night of the fast on the Galata Bridge. What each part means stands in src/cities/README.md.
import { stretches } from '../../layout.js';
import './landmarks.js'; import './houses.js';
import * as feb from './feb.js';

const mahya = { month: { id: 'mahya', cal: [1], cards: [{ at: 0, date: '18 February', title: 'Writing made of light', text: 'On the first night of Ramadan, lines of lamps are strung between the minarets of the big mosques. The Turkish name for this old craft is mahya. In 2026 the Süleymaniye Mosque read “Ramazan Kur\'an Ayıdır” (Ramadan is the month of the Quran), and the Yeni Cami by the Galata Bridge “Ramazan biz olmaktır” (Ramadan means being us).', src: 'https://www.milliyet.com.tr/7540720' }] }, ...feb };

export default {
  ...stretches([mahya]),
  AO: 'assets/cities/istanbul/ao.bin.json',
  SOUND: { songs: { mahya: ['jan'] }, places: { mahya: ['harbour'] } }, // borrowed until the city has its own
  TRAITS: { mahya: { xmas: false } },
  WORDS: { hello: 'Selam', chatter: 'Laf ebesi!', all: ['Selam selam!', 'Selam!'], radar: ['HIZINIZ', 'HOŞ GELDİNİZ'], ranks: ['Tourist', 'Tea drinker', 'Ferry commuter', 'Neighbour', 'İstanbullu'] },
  // Süleymaniye and Yeni Cami, Hagia Sophia and Sultanahmet far off, and the Galata Tower
  skyline(g, gy) {
    const dome = (x, w, h) => { g.beginPath(); g.ellipse(x, gy - h, w, w * 0.62, 0, Math.PI, 0); g.fill(); g.fillRect(x - w, gy - h - 1, w * 2, h); }, mosque = (x, k, minarets) => { dome(x, 34 * k, 44 * k); dome(x - 30 * k, 22 * k, 30 * k); dome(x + 30 * k, 22 * k, 30 * k); g.fillRect(x - 62 * k, gy - 26 * k, 124 * k, 26 * k); g.fillRect(x - 1, gy - 74 * k, 2, 12 * k); for (const [q, h] of minarets) { const X = x + q * k; g.fillRect(X - 2.2 * k, gy - h * k, 4.4 * k, h * k); for (const e of [0.62, 0.78]) g.fillRect(X - 4 * k, gy - h * k * e, 8 * k, 3 * k); g.beginPath(); g.moveTo(X - 2.6 * k, gy - h * k); g.lineTo(X, gy - (h + 17) * k); g.lineTo(X + 2.6 * k, gy - h * k); g.fill(); } };
    g.beginPath(); g.moveTo(0, gy); for (let x = 0; x <= 2048; x += 16) g.lineTo(x, gy - 22 - 16 * Math.sin(x * 0.0092) - 9 * Math.sin(x * 0.031 + 2)); g.lineTo(2048, gy); g.fill();
    mosque(330, 1.5, [[-70, 92], [70, 92], [-54, 74], [54, 74]]); mosque(760, 1.15, [[-68, 88], [68, 88], [-48, 88], [48, 88]]); mosque(985, 1.25, [[-74, 90], [-52, 90], [-30, 80], [30, 80], [52, 90], [74, 90]]); mosque(1480, 0.9, [[-58, 88], [58, 88]]);
    g.fillRect(1770, gy - 118, 30, 118); g.beginPath(); g.moveTo(1764, gy - 116); g.lineTo(1785, gy - 160); g.lineTo(1806, gy - 116); g.fill();
  },
};
