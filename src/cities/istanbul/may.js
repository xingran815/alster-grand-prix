// May: a European final in the stadium by the water. In through the players' tunnel, round the pitch, and out past the palace.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { night: 0.8, top: 0x0c1c50, mid: 0x3a4c94, hor: 0xe08870, fog: 0x64587c, dens: 0.0012, sun: [-110, 30], sunC: 0xb4b8f4, sunI: 0.8, hemi: 0.75, hs: 0x8898e4, hg: 0x987060, exp: 1.08, cloud: 0.35, stars: 0.3, snow: 0, wind: 0.05, win: 1.6, bloom: 0.95 };
export const road = { snow: 0, wet: 0.15, reflect: 0.1 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  const flat = { bank: 0, f: F.TURF }, H = 216.566, sw = 34, th = 20.008; T.road(100, 0, 0, { w: 8 }); T.road(80, 46, 0, { w: 7 }); mark('stat0', here());
  T.road(22, 0, 0, { w: 5.5 }); T.road(sw, -th, 0, { bank: 0 }); T.road(sw, th, 0, flat); T.road(33, 0, 0, flat); T.road(88, H, 0, { ...flat, ease: 0.107 }); T.road(11, 0, 0, flat); mark('statC', here()); T.road(11, 0, 0, flat); T.road(88, -H, 0, { ...flat, ease: 0.107 }); T.road(33, 0, 0, flat); T.road(sw, -th, 0, flat); T.road(sw, th, 0, { bank: 0 }); T.road(22, 0, 0, { w: 8 }); mark('stat1', here());
  T.road(80, -58, 0); mark('saray', here()); T.road(150, 0, 0);
  const C = T.marks.statC - L.base, z = T.marks.saray - L.base; coins(40, -4, 4, 8); boxes(96); pad(166, 0, 5); coins(C - 78, 2.6, 2.6, 8, 7); kicker(C - 12, 0, 8.4, 10, 1.25, 'club'); star(C + 14, 0, 3.4); coins(C + 40, -2.6, -2.6, 8, 7); boxes(C + 112, [-3.6, -1.2, 1.2, 3.6]); pad(z - 40, 0, 5); coins(z + 40, 4, -4, 9, 8); pad(z + 124, 0, 6); sight(z, z + 130, 1);
  for (let i = 0; i < 4; i++) add('cue', T.marks.stat0 - L.base + 70 + i * 90, 0, { what: 'cheerwave', strength: 1 });
}

export function build(c) {}
