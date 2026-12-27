// Windows for the houses and landmarks of this city. Those of src/buildings.js lie 1.5 cm before the wall as soon as a house is drawn simply, and some of ours lie in it:
// from a hundred metres on a depth buffer cannot tell that apart, and the panes flicker. Here they keep a distance that grows with the one they are seen from.
import * as K from '../../buildings.js';

const OUT = [0, 0.08, 0.35]; // metres for each level of detail
export const glass = (g, x, y, w, h, z, ...o) => K.glass(g, x, y, w, h, z + OUT[g.lod], ...o);
/** o.d: 0 is a pane on a wall without a hole */
export const win = (g, h, o = {}) => K.win(g, h, { ...o, z: (o.z ?? 0) + (g.lod || o.bare || o.d !== 0 ? OUT[g.lod] : 0.05) });
