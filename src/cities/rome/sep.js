// September: hail and a cloudburst. The street becomes a river, throws the karts over the embankment and pulls them down into the Tiber.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { night: 0.55, top: 0x202c38, mid: 0x46545e, hor: 0x8a9080, fog: 0x68746e, dens: 0.0058, sun: [30, 26], sunC: 0xd8e4d8, sunI: 1.1, hemi: 0.95, hs: 0xa4b8c0, hg: 0x5a5a48, exp: 1.08, cloud: 1, rain: 1, snow: 0, wind: 0.9, win: 1.6, bloom: 0.7, storm: 0.8 };
export const road = { snow: 0, wet: 1, reflect: 0.9, cobble: true };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.flags = WET; T.road(80, 0, -1, { w: 8.5 }); T.road(90, -52, -3); mark('fiume', here()); T.flags = FLOOD; T.road(130, 0, -2); T.road(90, 44, 0); T.road(50, 0, 0); T.flags = WET; T.leap({ ramp: 36, deg: 23, vmin: 46, g: 13, land: 90, flat: 40, fall: 0.15, dip: 3.5 });
  T.flags = FLOOD; const q = here(), y = T.pos[1]; mark('sink', q); T.road(55, -14, -8.4); T.road(120, -52, 0); T.road(55, 0, 8.4); mark('float', here()); T.level = y + 0.12;
  { const deep = T.p.flatMap((p, s) => (s >= L.base + q && p[1] < T.level - (s < L.base + q + 100 ? 2 : 1.3) ? [s] : [])); T.marks.dive = deep[0]; T.marks.rise = deep.at(-1); }
  T.road(50, 24, 0); T.flags = WET; T.road(70, 0, 5); T.flags = 0;
  const f = T.marks.fiume - L.base; boxes(62); coins(f + 10, 4, -4, 8, 8); mover(f + 70, -3, 3, 'crate', { r: 1.2, len: 1.2, sway: 3.5 }); mover(f + 130, 3, 2, 'barrel', { r: 1, len: 1, sway: 3 }); pad(f + 226, 0, 6); pad(f + 258, 0, 6); coins(q + 62, -3, 3, 9, 8); star(q + 118, 4, 2); boxes(q + 150); pad(q + 178, 0, 6); zone(60, q - 60, 'gust'); sight(q + 44, q + 150);
}

export function build(c) {}
