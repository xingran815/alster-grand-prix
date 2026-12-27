// Boards over shop windows, and the goods before the windows of the spice shops.
import * as THREE from '../../../vendor/three.module.min.js';
import { rng } from '../../util.js';
import { SPICE, heaps, jars, many } from './bazaar.js';
import { boards } from './kit.js';

const T = new THREE.Matrix4();
// A lit wall with jars, and two steps with trays of spice: 5 m wide, 3.3 m high, 1 m deep. The steps go down below the pavement, as some streets are steep.
function spices(b, low) {
  const r = rng(29); b.box('glow', 0, 0.5, 0.02, 4.9, 2.75, 0.03, 0xc87c40, 0, 0.5); jars(b, low, r, SPICE, 0.17);
  for (let k = 0; k < 2; k++) { const y = 0.62 + k * 0.28, z = 0.94 - k * 0.5; b.box('gloss', 0, -2, z, 5, y + 2, 0.5, k ? 0x6a4428 : 0x7a2a1c); heaps(b, low, r, SPICE, 9 - k, y, z, 0.32); }
}
/** The same as boards() of kit.js. shop(name, m, [x, y, width], height) hangs one over the window of the house at m. */
export function shops(c) {
  const sign = boards(c), list = []; return { put: sign.put,
    shop(name, m, [x, y, w], h) { sign.put(name, c.b.at(m).local(x, y - 0.3, 6.36), w, h); if (name === 'BAHARAT') list.push([m.clone().multiply(T.makeScale(w / 5, (y - 0.3) / 3.3, 1).setPosition(x, 0, y < 3.2 ? 5.22 : 6.14)), 0xffffff]); }, // the wooden house carries its board further out than its window
    done() { sign.done(); if (list.length) many(c, spices, list, false, 24); } };
}
