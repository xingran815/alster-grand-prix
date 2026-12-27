// January: snow on Taksim square. Down the long shopping street beside the old red tram, and steeply down to the harbour.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = null;
export const road = { snow: 0, wet: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.pos[1] = 40;
  T.road(130, 0, 0, { w: 9 }); T.road(80, -44, -1, { w: 7.5 }); T.road(170, 0, -4); T.road(70, 26, -2); T.road(80, 0, -4); mark('yokus', here()); T.road(90, -48, -10, { w: 7 }); T.road(60, 0, -7); T.road(90, 52, -11); T.road(60, 0, -1, { w: 8 });
  const q = T.marks.yokus - L.base; toys('snowman', 60, [-6, 6]); coins(90, -4, 4, 6); boxes(190); coins(250, 4, 4, 9, 8); kicker(352, -3.4, 5, 13, 2.6, 'snow'); star(374, -3.4, 4.4); boxes(q - 50); pad(q - 14, 0, 5); coins(q + 60, -3, 3, 7, 8); pad(q + 140, 0, 5); sight(0, 110); sight(230, 440, 1); add('cue', 300, 0, { what: 'snow', strength: 0.5, side: 1, off: 1.4 }); add('cue', 20, 0, { what: 'snow', strength: 0.5, side: -1, off: 1.4 });
}

export function build(c) {}
