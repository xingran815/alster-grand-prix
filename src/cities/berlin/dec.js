// Placeholder until the stretch is built.
export default {
  month: { id: 'dec', cal: [11], cards: [] }, env: { top: 0x2f79cf, mid: 0x8fc0ec, hor: 0xe4eef6, fog: 0xd3e3f2, dens: 0.0017, sun: [55, 38], sunC: 0xfff0d6, sunI: 3.5, hemi: 0.95, hs: 0xb8d6ff, hg: 0xc8c0b0, exp: 0.92, cloud: 0.3, win: 0.3, bloom: 0.45 }, road: { snow: 0 },
  lay({ T, boxes, star, mark, here }) { T.road(600, 0, 0, { w: 8.5 }); boxes(200); star(300); mark('finish', here()); T.road(220); },
  build(c) { c.both('plain', 0, c.len, [[-0.3, -0.02], [60, 0.1]], 0xb8ac98); },
};
