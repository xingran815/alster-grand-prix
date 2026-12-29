// Which point of the road is nearest to a spot in the world: for ground that is as high as the road beside it.
import { clamp } from '../../util.js';

/** from, to: metres of the stretch, also beyond its borders. Returns (x, z) => [distance, metres to the right of the middle, height of the road there with its lean, metres of the stretch, half its width]. */
export function nearest(c, from, to) {
  const line = []; for (let s = from; s <= to; s += 4) { const u = c.mat(s + 2, 0).elements[13] - c.mat(s - 2, 0).elements[13], e = c.mat(s, 0).elements, d = c.dir(clamp(s, 0, c.len - 1)); line.push([e[12], e[13], e[14], -d.z, d.x, s, c.hw(s), u / 4]); }
  return (x, z) => { let b = 1e9, q; for (const p of line) { const d = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d < b) { b = d; q = p; } } const go = clamp((x - q[0]) * q[4] - (z - q[2]) * q[3], -2, 2), d = Math.sqrt(b), X = (x - q[0]) * q[3] + (z - q[2]) * q[4]; return [d, X, d < q[6] + 14 ? c.mat(q[5] + go, X).elements[13] : q[1] + go * q[7], q[5], q[6]]; };
}
