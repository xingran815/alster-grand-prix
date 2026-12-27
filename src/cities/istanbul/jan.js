// January: snow on Taksim square. Down the long shopping street beside the old red tram, and steeply down to the harbour.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { night: 0.45, top: 0x5a6c88, mid: 0x8c9cb4, hor: 0xc8ccd4, fog: 0xa8b2c2, dens: 0.0062, sun: [70, 24], sunC: 0xdce6f8, sunI: 1.0, hemi: 1.1, hs: 0xc0d0e8, hg: 0x7c8494, exp: 1.0, cloud: 1, snow: 1, wind: 0.35, win: 1.8, bloom: 0.75 };
export const road = { snow: 0.75, wet: 0.2, cobble: true, end: { snow: 0.1, wet: 0.7 } };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.pos[1] = 40;
  T.road(110, 0, 0, { w: 9 }); T.road(80, -44, -1, { w: 7.5 }); T.road(150, 0, -4); T.road(70, 26, -2); T.road(80, 0, -4); mark('yokus', here()); T.road(90, -48, -10, { w: 7 }); T.road(40, 0, -7); T.road(90, 52, -11); T.road(40, 0, -1, { w: 8 });
  const q = T.marks.yokus - L.base; toys('snowman', 60, [-6, 6]); coins(90, -4, 4, 6); boxes(190); coins(250, 4, 4, 9, 8); kicker(352, -3.4, 5, 13, 2.6, 'snow'); star(374, -3.4, 4.4); boxes(q - 50); pad(q - 14, 0, 5); coins(q + 60, -3, 3, 7, 8); pad(q + 140, 0, 5); sight(0, 110); sight(230, 440, 1); add('cue', 300, 0, { what: 'snow', strength: 0.5, side: 1, off: 1.4 }); add('cue', 20, 0, { what: 'snow', strength: 0.5, side: -1, off: 1.4 });
}

export function build(c) {}
