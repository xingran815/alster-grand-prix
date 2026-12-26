// The smallest city that runs: three stretches, one leap, nothing borrowed from Hamburg. Copy it to begin a new one. #city=sample
import { stretches } from '../../layout.js';
import { OLD, WHITE, fountainAt, flags, parasol } from '../../kit.js';

const DAY = { top: 0x2f79cf, mid: 0x8fc0ec, hor: 0xe4eef6, fog: 0xd3e3f2, dens: 0.0017, sun: [55, 38], sunC: 0xfff0d6, sunI: 3.5, hemi: 0.95, hs: 0xb8d6ff, hg: 0xc8c0b0, exp: 0.92, cloud: 0.3, win: 0.3, bloom: 0.45 };
const EVE = { ...DAY, night: 0.7, top: 0x0b1740, mid: 0x3a4486, hor: 0xf08c54, fog: 0x6a5a88, sun: [-60, 6], sunC: 0xffa06a, sunI: 1.25, hemi: 0.76, hs: 0x7f92e0, stars: 0.7, win: 1.8, bloom: 0.95 };
const card = (title) => [{ at: 0, date: '1 May', title, text: 'What happened here stands in one or two plain sentences.' }];
const ground = (c, a, b) => { c.both('plain', a, b, [[-0.3, -0.02], [6, 0.14], [90, 0.2]], 0xb8ac98); c.kerb(a, b, 0, 6); };

const spring = {
  month: { id: 'spring', cal: [4], cards: card('A sample street') }, env: DAY, road: { snow: 0 },
  lay({ T, coins, boxes, pad, star }) { T.road(120, 0, 0, { w: 8 }); T.road(80, 60, 0); T.road(150, 0, 4); T.road(80, -70, -4); T.road(120, 0, 0); coins(40, -3, 3); boxes(150); star(300, 2); pad(380); },
  build(c) {
    const L = c.len; ground(c, 0, L); for (const sd of [-1, 1]) { c.street(4, L - 4, sd, 8, { kinds: OLD }); c.people(10, L - 10, sd, 1.4, 4, 0.8, { amp: 0.6 }); }
    c.trees(10, L - 10, 24, 5); c.lamps(10, L - 10, 30); c.arch(60, 'SAMPLE CITY'); fountainAt(c, c.mat(420, 14, 0.4).clone(), 5);
  },
};
const river = {
  month: { id: 'river', cal: [5, 6], cards: card('A sample leap') }, env: EVE, road: { snow: 0 },
  lay({ T, coins, boxes, pad, star, here, sight }) { T.road(110, 0, 0, { w: 9 }); const lip = here() + 40; T.leap({ ramp: 40, deg: 20, vmin: 44, land: 80, w: 9, glide: 7 }); T.road(120, 0, 0); coins(20, 0, 0, 5, 7); pad(lip - 60, 0, 7); boxes(here() - 60); star(lip + 60, 0, 3.5); sight(0, 60); },
  build(c) {
    const g = c.T.gaps[0], lip = g.s0 - c.s0, end = g.s1 - c.s0; c.water(-6, 0x0b2230, { reflect: 1 }); c.deck(-10, lip, { piers: 22 }); c.deck(end, c.len + 10, { piers: 22 }); c.rail(0, lip); c.rail(end, c.len);
    c.lamps(8, lip - 40, 24); c.lamps(end + 8, c.len, 24); c.star(end + 40, 0, 4, 30);
  },
};
const autumn = {
  month: { id: 'autumn', cal: [9], cards: card('A sample finish') }, env: DAY, road: { snow: 0, wet: 0.5 },
  lay({ T, coins, boxes, star, mark, here }) { T.road(140, 0, 0, { w: 8 }); T.road(90, -80, 0); T.road(120, 0, 0); mark('finish', here()); T.road(230, 0, 0, { w: 9 }); coins(30, 3, -3); boxes(170); star(250, -3); },
  build(c) {
    const F = c.mark('finish'); ground(c, 0, c.len); for (const sd of [-1, 1]) { c.street(4, c.len - 4, sd, 11, { kinds: WHITE }); c.people(F - 60, F + 40, sd, 1.4, 6, 1.6, { amp: 1 }); }
    c.lamps(8, c.len, 28); c.arch(F, 'FINISH'); flags(c, Array.from({ length: 8 }, (_, i) => ({ k: 'rainbow', s: F - 40 + i * 9, x: (i % 2 ? 1 : -1) * (c.hw(F) + 3) }))); for (let i = 0; i < 6; i++) parasol(c.at(20 + i * 8, 12, 0.15), 0, 0, 0xd8322a);
  },
};

export default {
  ...stretches([spring, river, autumn]),
  TRAITS: { spring: { dry: true, dusty: true, xmas: false }, river: { xmas: false }, autumn: { xmas: false } },
  WORDS: { hello: 'Hello', chatter: 'Chatter!', all: ['Hello hello!', 'Hello!'], radar: ['', ''], ranks: ['Guest', 'Walker', 'Regular', 'Local', 'Legend'] },
};
