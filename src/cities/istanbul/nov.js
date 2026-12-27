// November: the marathon from one continent to the other. High over the water on the bridge, the runners on the other half of it.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = null;
export const road = { snow: 0, wet: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(100, 0, 8, { w: 8.5 }); T.road(110, 48, 18); T.road(90, 0, 16); T.flags = BRIDGE; mark('kopru0', here()); T.road(350, 0, 0, { w: 8.5 }); mark('kopru1', here()); T.flags = 0; T.road(120, -62, -12); T.road(100, 0, -8);
  const q = T.marks.kopru0 - L.base, e = T.marks.kopru1 - L.base; for (let i = 0; i < 11; i++) mover(40 + i * 64, 10.8, 5.2, 'runner', { r: 0.7, len: 0.8 }); boxes(80); coins(160, -4, 4, 7); pad(q - 20, 0, 5); coins(q + 60, -5, 5, 10, 9); star(q + 210, -6.4); boxes(q + 236); coins(q + 262, 4, -4, 7, 9); pad(e - 20, 0, 5); boxes(e + 150); sight(q + 20, e - 20, -1); add('cue', 20, 0, { what: 'cheerwave', strength: 0.6, bells: 1 }); add('cue', e + 40, 0, { what: 'cheerwave', strength: 0.6, bells: 1 }); add('five', e + 60, 0, { l: 50, side: -1, off: 0.78, look: 'race' });
}

export function build(c) {}
