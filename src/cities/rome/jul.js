// July: a night of the rally at the floodlit Colosseum. Hairpins between straw bales, then down through the new underground station.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { night: 1, top: 0x040a24, mid: 0x0e1c50, hor: 0x5a3c5c, fog: 0x2a2648, dens: 0.0022, sun: [120, 48], sunC: 0x90a0f0, sunI: 0.5, hemi: 0.5, hs: 0x5a6cd8, hg: 0x8a5c40, exp: 1.1, cloud: 0.1, stars: 0.9, snow: 0, wind: 0.05, win: 1.6, bloom: 1.0 };
export const road = { snow: 0, wet: 0.15, reflect: 0.1, lines: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(70, -40, 0, { w: 7 }); T.road(92, 168, 0, { bank: 0, ease: 0.15 }); T.road(60, 0, 0); T.road(92, -168, 0, { bank: 0, ease: 0.15 }); T.road(70, 0, 0); T.road(80, 74, 0, { bank: 0.3 }); T.road(60, 0, 0); T.road(85, 0, -13); mark('metro', here()); T.flags = INDOOR; T.road(60, 0, 0, { w: 6 }); T.tube(135, 1, 8, 1); T.road(120, 40, 0); T.road(80, 0, 13); T.flags = 0; T.road(60, 0, 0, { w: 8 });
  const q = T.marks.metro - L.base; toys('cone', 60, [-5, 5]); pad(166, 0, 4.4); coins(172, -2, 2, 5); boxes(238, [-3.6, -1.2, 1.2, 3.6]); toys('cone', 330, [-4.6, 4.6]); pad(q - 40, 0, 5); coins(q + 14, 0, 0, 5, 8); pad(q + 46, 0, 5); coins(q + 80, 0, 0, 7, 12); star(q + 128, 0); boxes(q + 230, [-3.6, -1.2, 1.2, 3.6]); pad(q + 320, 0, 5); sight(20, 330, -1);
  for (const [a, l] of [[10, 40], [250, 50]]) for (const side of [-1, 1]) add('five', a, 0, { l, side, off: 0.78, look: 'race' }); for (const s of [6, 150, 300]) add('cue', s, 0, { what: 'cheerwave', strength: 0.8 });
}

export function build(c) {}
