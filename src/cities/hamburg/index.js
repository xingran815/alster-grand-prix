// Hamburg 2026. What each part means stands in src/cities/README.md.
import { MONTHS, FINDS } from './content.js';
import { buildCourse } from './course.js';
import { ENV, SCENES } from './scenes.js';

export default {
  MONTHS, FINDS, buildCourse, ENV, SCENES,
  GATES: {
    jan: { at: 'alster', light: 'alster', before: 104, after: 6 }, jun: { at: 'tunnel', light: 'elbe', before: 14, after: 26 },
    oct: { at: 'dive', until: 'rise', light: 'under', before: 1, after: 1 }, nov: { at: 'shrink', light: 'wunder', night: 'wnight', before: 18, after: 10 },
  },
  TRAITS: { apr: { look: 'race' }, may: { party: true }, jun: { dry: true, dusty: true }, jul: { look: 'dance' }, aug: { look: 'pride', dusty: true, rainbow: true, trucks: true }, sep: { look: 'kiez' }, oct: { rim: 0xffb050 }, nov: { model: true } },
  SOUND: {
    songs: { jan: ['jan', 'feb'], nov: ['nov', 'wunder'], dec: ['demo', 'market'] },
    places: { jan: ['jan', 'feb'], may: ['may', 'harbour', 'pauli', 'vote'], jun: ['jun', 'tunnel'], oct: ['oct', 'under'], nov: ['nov', 'wunder'], dec: ['demo', 'market'] },
    turn: { jan: 'alster' }, cards: { dec: ['demo', 'market'] }, tunnel: { jun: 'tunnel' }, waves: { may: 'wave-stadium', apr: 'wave-run' },
    calm: { feb: 0.7, apr: 0.4, harbour: 0.5, pauli: 0.8, vote: 0.8, jun: 0.4, tunnel: 0.9, nov: 0.3, wunder: 0.6, demo: 0.9 },
    voices: { hello: 'moin-1', reply: 'moin-2', reply2: 'moin-3', crowd: 'moin-crowd', all: 'moin-all', grumble: 'grumble' },
  },
  WORDS: { hello: 'Moin', chatter: 'Gesabbel!', all: ['Moin moin!', 'Moin!'], driver: 'Hummel', answer: 'Mors, Mors!', radar: ['SIE FAHREN', 'WILLKOMMEN'], ranks: ['Quiddje', 'Moin-Sager', 'Nordlicht', 'Käpt’n', 'Hamburger Original'] },
  MOMENTS: {
    dive: [4, 1.6, 'Under water at the Fischmarkt'], slip: [6, 0.9, 'Hamburg, 1960'], melody: [6, 0.4, 'The street plays along'], porpoise: [8, 1, 'Someone else jumped too'],
    swan: [7, 0.9, 'Her Majesty was not amused'], rat: [7, 0.9, 'A friend in the tunnel'], hossa: [7, 0.5, 'Hossa!'],
  },
  BOARD: {
    s: 74, head: ['Abfahrt', 'Hamburg'], late: ['Grund: Fahrer wartet auf', 'besseres Wetter'],
    rows: [['09:01', 'Frühling', '+ 60 Tage', '#ffd040'], ['09:02', 'Sommer', 'fällt aus', '#ff8060'], ['09:03', 'Rathausmarkt', 'heute per Kart'], ['09:04', 'Tee im Bistro', 'pünktlich', '#58e070']],
  },
  skyline(g, gy, spire) {
    spire(250, 18, 70, 105); spire(420, 16, 74, 88); spire(660, 15, 66, 110); spire(905, 14, 78, 130); spire(1130, 20, 88, 60);
    g.fillRect(1124, gy - 176, 12, 90); // St. Michaelis lantern
    g.beginPath(); g.ellipse(1130, gy - 128, 18, 9, 0, 0, 7); g.fill();
    spire(1000, 22, 84, 66); g.fillRect(940, gy - 70, 120, 70); // Rathaus
    g.fillRect(1445, gy - 205, 6, 205); g.beginPath(); g.ellipse(1448, gy - 138, 21, 8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(1448, gy - 122, 13, 5, 0, 0, 7); g.fill(); // television tower
    g.beginPath(); g.moveTo(1640, gy); g.lineTo(1640, gy - 104); g.quadraticCurveTo(1662, gy - 72, 1684, gy - 92); g.quadraticCurveTo(1712, gy - 66, 1738, gy - 86); g.quadraticCurveTo(1754, gy - 70, 1768, gy - 78); g.lineTo(1768, gy); g.fill(); // Elbphilharmonie
    g.strokeStyle = '#fff'; g.lineWidth = 4; for (const cx of [1850, 1910, 1975]) { g.beginPath(); g.moveTo(cx - 12, gy); g.lineTo(cx - 8, gy - 92); g.moveTo(cx + 12, gy); g.lineTo(cx + 8, gy - 92); g.moveTo(cx - 52, gy - 88); g.lineTo(cx + 28, gy - 88); g.moveTo(cx, gy - 122); g.lineTo(cx - 48, gy - 88); g.moveTo(cx, gy - 122); g.lineTo(cx, gy - 88); g.stroke(); }
  },
};
