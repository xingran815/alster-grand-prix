// February: rain has turned the Circus Maximus into a lake. Round it like the chariots once did, through shallow water.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { top: 0x56687e, mid: 0x8e9cac, hor: 0xd8d8d2, fog: 0xb4bcc0, dens: 0.0030, sun: [-40, 22], sunC: 0xf4ecdc, sunI: 2.0, hemi: 1.1, hs: 0xb8c8d8, hg: 0x8a8672, exp: 1.0, cloud: 1, rain: 0.5, snow: 0, wind: 0.5, win: 0.9, bloom: 0.5 };
export const road = { snow: 0, wet: 1, reflect: 0.9, lines: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(90, 24, -3, { w: 9 }); T.flags = FLOOD; mark('lago', here()); T.road(215, 0, -1); T.road(96, -172, 0, { bank: 0, ease: 0.107 }); T.road(150, 0, 1); T.flags = WET; mark('riva', here()); T.road(95, 82, 4); T.flags = 0; T.road(60, 0, 0);
  const q = T.marks.lago - L.base, z = T.marks.riva - L.base; pad(q - 26, 0, 6); coins(q + 24, -5, 5, 8, 9); boxes(q + 118, [-6, -2, 2, 6]); kicker(q + 160, -4, 5.4, 13, 2.6, 'stall'); star(q + 183, -4, 4.4); coins(q + 236, 3, 3, 7, 8); coins(z - 120, -4, 4, 8, 9); mover(z - 70, 2, 2, 'barrel', { r: 1, len: 1, sway: 4 }); pad(z + 20, 0, 5); sight(q + 30, q + 200, 1);
}

export function build(c) {}
