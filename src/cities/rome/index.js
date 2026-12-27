// Rome 2026, so far with one stretch: a summer morning on the avenue to the Colosseum. What each part means stands in src/cities/README.md.
import { stretches } from '../../layout.js';
import './landmarks.js'; import './houses.js';
import * as jun from './jun.js';

const vespa = { month: { id: 'vespa', cal: [5], cards: [{ at: 0, date: '27 June', title: 'Ten thousand scooters', text: 'For the 80th birthday of the most famous scooter in the world, more than 10,000 of them rolled past the Colosseum in one long parade. The clubs came from 67 countries, with machines from every decade since 1946, some of them covered in flowers and stuffed animals.', src: 'https://www.agi.it/cronaca/news/2026-06-27/vespe-centro-roma-37759312/' }] }, ...jun };

export default {
  ...stretches([vespa]),
  AO: 'assets/cities/rome/ao.bin.json',
  SOUND: { songs: { vespa: ['may'] }, places: { vespa: ['apr'] } }, // borrowed until the city has its own
  TRAITS: { vespa: { xmas: false, dry: true, dusty: true } },
  WORDS: { hello: 'Ciao', chatter: 'Mamma mia!', all: ['Ciao a tutti!', 'Ciao!'], radar: ['VELOCITÀ', 'PIANO PIANO!'], ranks: ['Tourist', 'Gelato taster', 'Scooter rider', 'Neighbour', 'Romano'] },
  // St Peter's, umbrella pines, the Colosseum and the Vittoriano
  skyline(g, gy) {
    g.beginPath(); g.moveTo(0, gy); for (let x = 0; x <= 2048; x += 16) g.lineTo(x, gy - 16 - 10 * Math.sin(x * 0.0084 + 1) - 6 * Math.sin(x * 0.027)); g.lineTo(2048, gy); g.fill();
    const dome = (x, w, h, k) => { g.beginPath(); g.ellipse(x, gy - h, w, w * 1.1, 0, Math.PI, 0); g.fill(); g.fillRect(x - w, gy - h - 1, w * 2, h); g.fillRect(x - w * 0.16, gy - h - w * (1.1 + k), w * 0.32, w * k); }, pine = (x, h) => { g.fillRect(x - 1.5, gy - h, 3, h); g.beginPath(); g.ellipse(x, gy - h, h * 0.42, h * 0.15, 0, 0, 7); g.fill(); };
    g.fillRect(300, gy - 40, 150, 40); dome(375, 32, 72, 0.5); for (const x of [150, 178, 214, 560, 600, 634, 930, 1240, 1290, 1700, 1742, 1770, 1930]) pine(x, 42 + (x * 7) % 22);
    g.fillRect(780, gy - 58, 116, 58); g.fillRect(772, gy - 74, 26, 74); g.fillRect(878, gy - 74, 26, 74); dome(1090, 17, 52, 0.5); dome(1140, 14, 46, 0.5);
    g.beginPath(); g.moveTo(1420, gy); g.lineTo(1420, gy - 74); g.lineTo(1528, gy - 74); g.lineTo(1556, gy - 46); g.lineTo(1590, gy - 44); g.lineTo(1590, gy); g.fill();
  },
};
