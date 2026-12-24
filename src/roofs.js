// The second way: party trucks, containers and market stalls whose roofs are a road of their own. Drawn into the month they stand in.
const TRIM = { truck: [0xff4aa0, 0xffe04a, 0x40d0ff], container: [0xffb050, 0xffe2b0], stall: [0xffd28a, 0xffb050, 0xffe2b0] };
export const lift = (e, t) => (e.flat ? e.h * t * (1.15 - 0.15 * t * t) : e.h * t * t * (1.6 - 0.6 * t)); // height of a ramp at 0..1
export const nose = (e, d) => { const t = Math.max(0, d - e.l + 5) / 5; return e.h + 2.5 * e.kick * t * t; }; // height of a roof, whose last 5 metres bend upwards

export function drawRoof(c, e, n) {
  const s = e.s - c.s0, b = c.at(s + e.l / 2, e.x, 0), L = e.l, W = e.w, H = e.h, T = TRIM[e.skin], Z = (d) => L / 2 - d; // d: metres from the end the karts come from
  if (e.skin === 'truck') {
    const paint = [0xc81f78, 0x2458c0, 0xd98a14][n % 3], pale = [0xffd0e6, 0xcfe0ff, 0xfff0c4][n % 3];
    b.box('plain', 0, 0.62, 0, W - 0.5, 0.35, L - 0.6, 0x1c1d22); b.box('plain', 0, 0.95, 0, W - 0.1, H - 1.02, L - 0.1, paint); b.box('gloss', 0, 0.98, 0, W - 0.04, 0.16, L - 0.04, 0xe8e8ec);
    for (const x of [-1, 1]) {
      for (let d = 1.2, i = 0; d < L - 1; d += 1.6, i++) { b.box('plain', x * (W / 2 - 0.03), 1.25, Z(d), 0.08, H - 1.55, 0.72, i % 2 ? pale : 0xffffff); b.ball('glow', x * (W / 2 + 0.01), 1.25 + (H - 1.55) * (0.3 + 0.4 * (i % 2)), Z(d + 0.8), 0.17, T[i % 3], 1.5, 1, 8); }
      for (const d of [2.2, 3.4, L - 5.2, L - 4, L - 2.4]) { b.cyl('plain', x * (W / 2 - 0.32), 0.48, Z(d), 0.48, 0.48, 0.34, 0x121214, 16, 1, 0, Math.PI / 2 * x); b.cyl('metal', x * (W / 2 - 0.02), 0.48, Z(d), 0.24, 0.24, 0.05, 0xc8ccd2, 12, 1, 0, Math.PI / 2 * x); }
    }
    b.box('plain', 0, 1.0, Z(-0.04), W - 0.5, H - 1.3, 0.06, 0x18181c); for (const x of [-1, 1]) b.box('glow', x * (W / 2 - 0.42), 0.78, Z(-0.04), 0.36, 0.16, 0.06, 0xff2a18, 0, 1.6);
  } else if (e.skin === 'container') {
    const col = [0x9c2f22, 0x1f5a86, 0xc07a18][n % 3]; b.box('plain', 0, 0.06, 0, W - 0.14, H - 0.12, L - 0.14, col);
    for (const x of [-1, 1]) { for (let d = 0.35; d < L - 0.2; d += 0.42) b.box('plain', x * (W / 2 - 0.045), 0.2, Z(d), 0.09, H - 0.42, 0.21, col, 0, 0.8); for (const y of [0, H - 0.2]) b.box('plain', x * (W / 2 - 0.05), y, 0, 0.12, 0.2, L, col, 0, 1.1); for (const d of [0.08, L - 0.08]) b.box('metal', x * (W / 2 - 0.08), 0, Z(d), 0.18, H, 0.18, col); }
    for (const x of [-0.75, -0.25, 0.25, 0.75]) b.cyl('metal', x * W * 0.5, 0.2, Z(-0.02), 0.03, 0.03, H - 0.4, 0xd8d8d4, 6);
  } else {
    b.box('plain', 0, 0, 0, W - 0.5, 0.9, L - 0.4, 0x5a3622); b.box('plain', 0, 0.9, 0, W - 0.1, 0.08, L - 0.2, 0x8a5a34); b.box('glow', 0, 1.0, 0, W - 1.5, H - 1.3, L - 0.8, 0xffb45a, 0, 0.55);
    for (const x of [-1, 1]) for (let d = 0.15, i = 0; d < L; d += (L - 0.3) / 5, i++) { b.box('plain', x * (W / 2 - 0.16), 0, Z(d), 0.16, H - 0.2, 0.16, 0x6a432a); if (i < 5) for (let k = 0; k < 5; k++) b.ball('plain', x * (W / 2 - 0.42), 1.08 + (k % 2) * 0.16, Z(d + 0.4 + k * 0.4), 0.13, [0xc8241e, 0xe8b040, 0x8a4a24, 0x2f7a46, 0xf0e4d0][(i + k) % 5], 1, 1, 8); }
    b.box('plain', 0, H - 0.34, 0, W + 0.1, 0.2, L, 0x7a4a2c);
  }
  // The roof itself, its last metres bent upwards, with lights along both edges.
  const top = e.skin === 'truck' ? 0x34303c : e.skin === 'container' ? 0x5e666c : 0xf4f8ff, mat = e.skin === 'stall' ? 'snow' : 'plain', y = (d) => nose(e, d);
  b.box(mat, 0, H - 0.12, Z((L - 5) / 2), W, 0.12, L - 5, top); for (let i = 0; i < 5; i++) { const d = L - 5 + i, a = Math.atan2(y(d + 1) - y(d), 1); b.box(mat, 0, (y(d) + y(d + 1)) / 2 - 0.12, Z(d + 0.5), W, 0.12, 1.04, i % 2 ? T[0] : top, 0, 1, a); }
  if (e.skin !== 'stall') for (let d = 1.5; d < L - 5; d += 3) for (const x of [-1, 1]) b.box('glow', x * 0.42, H - 0.005, Z(d), 0.95, 0.015, 0.22, 0xffe9a0, x * 0.6, 0.8); // chevrons: this way
  for (const x of [-1, 1]) for (let d = 0.2, i = 0; d < L; d += 0.62, i++) b.light(x * W / 2, y(d) + 0.04, Z(d), 0.3, T[i % T.length], 1.7, i / 9);
  c.glow(s + L / 2, e.x + (e.x > 0 ? -2.6 : 2.6), 2, T[0], 1.4, 7);
}
