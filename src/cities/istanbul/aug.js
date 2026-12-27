// August: jets draw red and white over the Bosphorus, and the karts cross from Asia to Europe through the air below them.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { top: 0x1660c0, mid: 0x64acec, hor: 0xe8f0f0, fog: 0xc4dce8, dens: 0.0006, sun: [100, 36], sunC: 0xfff0d0, sunI: 6.0, hemi: 0.85, hs: 0xa8d0fa, hg: 0xa8b0a0, exp: 0.97, cloud: 0.3, snow: 0, wind: 0.1, win: 0.1, bloom: 0.45 };
export const road = { snow: 0, wet: 0, lines: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(100, 0, 0, { w: 9 }); T.road(80, 44, 3); T.flags = BRIDGE; T.road(100, 0, 16); T.road(140, -96, 9, { bank: 1.2 }); T.road(50, 0, 4); const lip = here() + 64; T.leap({ ramp: 64, deg: 40, vmin: 57, g: 9, w: 10, land: 120, flat: 52, fall: 0.32, dip: 6, glide: 0.58, side: 1, drop: -30 }); mark('avrupa', here()); T.flags = 0; T.road(60, 0, -2); T.road(90, -48, 0, { w: 8.5 }); T.road(80, 0, 0);
  const q = T.marks.avrupa - L.base; coins(40, -4, 4, 7); boxes(110); pad(196, 0, 6); coins(300, -4, -4, 8, 9); boxes(lip - 190); pad(lip - 130, 0, 6); pad(lip - 84, 0, 7); pad(lip - 46, 0, 9); coins(lip + 40, 0, 0, 6, 16); star(q - 60, -3, 3.5); coins(q + 70, 4, -4, 7); boxes(q + 180); sight(10, 170); for (const s of [20, q + 30, q + 120]) add('cue', s, 0, { what: 'cheerwave', strength: 0.8 });
}

export function build(c) {}
