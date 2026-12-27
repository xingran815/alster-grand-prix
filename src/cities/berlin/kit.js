// What several months of Berlin share.
export * from '../../buildings.js';
export { watchers, tree } from '../paris/kit.js';
const orn = (x, y, w, h) => [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048]; // pieces of the relief atlas, as in buildings.js
export const SCROLL_ = orn(0, 129.5, 2048, 125), KEY_ = orn(513, 1793, 254, 254), WREATH_ = orn(1026, 1794, 252, 252);
/** Runs fn in the frame of the wall from a to b (x, z), seen from outside: x runs from 0 to its length. */
export const along = (g, a, b, fn) => { const dx = b[0] - a[0], dz = b[1] - a[1]; g.at(a[0], 0, a[1], Math.atan2(-dz, dx), () => fn(Math.hypot(dx, dz))); };
