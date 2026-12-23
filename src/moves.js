// Movements made from the recorded ones when the game loads: hands held out for a high five, a jump, a raised mug.
// A frame holds a turn and a shift for each bone, as in the movement file. No arm may be straight and raised: it could be read as a salute.
import * as THREE from '../vendor/three.module.min.js';

const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), N = new THREE.Vector3(), R = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), v3 = (a) => new THREE.Vector3(...a), wave = (t, n = 1) => Math.sin(t * n * Math.PI * 2);
const JOINTS = { // resting places of spine, head, upper arm, forearm, hand, thigh, calf, foot; left side, the right one mirrors it
  m: { 0: [0, 0.895, 0], 1: [0, 1.015, -0.002], 5: [0, 1.587, 0.008], 7: [0.21, 1.428, -0.025], 8: [0.416, 1.23, -0.019], 9: [0.588, 1.046, 0.081], 20: [0.088, 0.895, 0], 21: [0.109, 0.497, 0.016], 22: [0.117, 0.102, -0.015] },
  f: { 0: [0, 0.923, 0], 1: [0, 1.044, -0.002], 5: [0, 1.522, -0.056], 7: [0.172, 1.38, -0.061], 8: [0.359, 1.21, -0.063], 9: [0.524, 1.063, 0.031], 20: [0.088, 0.923, 0], 21: [0.104, 0.499, -0.032], 22: [0.118, 0.1, -0.063] },
};
const TRUNK = Array.from({ length: 19 }, (_, i) => i + 1), limb = (i, n) => Array.from({ length: n }, (_, k) => i + k);

class Frame {
  constructor(rest) { this.rest = rest; this.q = Array.from({ length: 28 }, () => new THREE.Quaternion()); this.p = this.q.map(() => new THREE.Vector3()); }
  at(j) { return this.rest[j].clone().applyQuaternion(this.q[j]).add(this.p[j]); }
  turn(bones, r, c) { for (const b of bones) { this.q[b].premultiply(r); this.p[b].sub(c).applyQuaternion(r).add(c); } return this; }
  move(bones, x, y, z) { for (const b of bones) { this.p[b].x += x; this.p[b].y += y; this.p[b].z += z; } return this; }
  // Two bones reach for a point; `pole` is where the elbow or the knee goes. n: bones in the whole limb
  reach(j, n, to, pole) {
    const S = this.at(j), E = this.at(j + 1), H = this.at(j + 2), a = S.distanceTo(E), b = E.distanceTo(H); D.copy(to).sub(S); const L = Math.min(D.length(), (a + b) * 0.995); D.normalize();
    const k = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(a * a - k * k, 0)); N.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); const E2 = S.clone().addScaledVector(D, k).addScaledVector(N, h), H2 = S.clone().addScaledVector(D, L);
    this.turn(limb(j, n), R.setFromUnitVectors(A.copy(E).sub(S).normalize(), B.copy(E2).sub(S).normalize()).clone(), S); const h1 = this.at(j + 2); return this.turn(limb(j + 1, n - 1), R.setFromUnitVectors(A.copy(h1).sub(E2).normalize(), B.copy(H2).sub(E2).normalize()).clone(), E2);
  }
  arm(sd, x, y, z, px = 0.5, py = -1, pz = -0.4) { const j = sd > 0 ? 7 : 14; return this.reach(j, 6, new THREE.Vector3(sd * x, y, z), new THREE.Vector3(sd * px, py, pz)); }
  roll(sd, a) { const j = sd > 0 ? 8 : 15, E = this.at(j), H = this.at(j + 1); A.copy(H).sub(E).normalize(); this.turn(limb(j + 1, 4), R.setFromAxisAngle(A, a * sd).clone(), H); return this; } // the hand about the forearm
  bend(a) { this.turn(TRUNK, R.setFromAxisAngle(X, a).clone(), this.at(1)); return this.turn([5], R.setFromAxisAngle(X, -a * 0.8).clone(), this.at(5)); }
  twist(a) { return this.turn(TRUNK, R.setFromAxisAngle(Y, a).clone(), this.at(1)); }
}
const UPPER = TRUNK, mix = (a, b, k) => a + (b - a) * k, ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

/** Adds the new movements to J.anims and returns the longer list of frames. src: Int16Array of frames x bones x 8. */
export function moves(J, src) {
  const nb = J.bones, out = [], n0 = src.length / (nb * 8); let n = n0;
  for (const [key, sex] of [['m', 'm'], ['f', 'f'], ['mr', 'm'], ['fr', 'f']]) {
    const M = J.anims[key], rest = Array(28); for (const j in JOINTS[sex]) { rest[j] = v3(JOINTS[sex][j]); if (j > 5) { const o = +j < 20 ? 7 : 4, p = rest[j].clone(); p.x *= -1; rest[+j + o] = p; } }
    const q = new THREE.Quaternion(), p = new THREE.Vector3();
    const get = (clip, f, F = new Frame(rest)) => { const [a, len] = M[clip], i = ((Math.floor(f) % len) + len) % len, k = f - Math.floor(f); for (let b = 0; b < nb; b++) { const o = ((a + i) * nb + b) * 8, o2 = ((a + ((i + 1) % len)) * nb + b) * 8; F.q[b].set(src[o], src[o + 1], src[o + 2], src[o + 3]).normalize(); F.q[b].slerp(q.set(src[o2], src[o2 + 1], src[o2 + 2], src[o2 + 3]).normalize(), k); F.p[b].set(src[o + 4], src[o + 5], src[o + 6]).divideScalar(8191).lerp(p.set(src[o2 + 4], src[o2 + 5], src[o2 + 6]).divideScalar(8191), k); } return F; };
    const make = (name, len, fps, v, fn) => { M[name] = [n, len, fps, v]; for (let i = 0; i < len; i++) { const F = fn(i / len, i); for (let b = 0; b < nb; b++) { const { x, y, z, w } = F.q[b]; for (const u of [x, y, z, w]) out.push(Math.round(u * 32767)); for (const u of [F.p[b].x, F.p[b].y, F.p[b].z]) out.push(Math.round(u * 8191)); out.push(0); } } n += len; };
    const sway = (t, a) => a + 14 - 14 * Math.cos(t * Math.PI * 2); // to and fro in a quiet stretch of a recorded movement
    if (key.length > 1) { // runners hold a hand out to the side on which the kart comes past
      for (const [nm, sd] of [['fiveL', 1], ['fiveR', -1]]) make(nm, M.runf[1], M.runf[2], M.runf[3], (t, i) => { const F = get('runf', i), c = F.at(1); return F.twist(sd * 0.25).arm(sd, 0.62, c.y + 0.1 + 0.02 * wave(t, 2), 0.24, 0.2, -1, -0.5).roll(sd, -0.9); });
      continue;
    }
    for (const [nm, sd] of [['five', -1], ['fiveL', 1]]) make(nm, 60, 15, 0, (t) => { const F = get('idle', sway(t, 20)).bend(0.3 + 0.03 * wave(t)).twist(-sd * 0.2), k = 0.04 * wave(t, 4); return F.arm(sd, 0.24 + 0.03 * wave(t), 1.02 + 0.05 * wave(t, 3), 0.56 + 0.03 * wave(t, 2)).roll(sd, -1.5).arm(-sd, 0.38 + k, F.at(5).y + 0.02 + k, 0.12, 1, -0.6, 0); }); // the other hand waves
    make('five2', 60, 15, 0, (t) => { const F = get('idle', sway(t, 60)).bend(0.32 + 0.03 * wave(t)); for (const sd of [-1, 1]) F.arm(sd, 0.3 + 0.03 * wave(t), 0.98 + 0.05 * wave(t + sd * 0.1, 3), 0.55 + 0.03 * wave(t, 2)).roll(sd, -1.5); return F; });
    make('cup', 60, 15, 0, (t) => get('idle', sway(t, 40)).bend(0.12).arm(-1, 0.14, 1.12 + 0.02 * wave(t, 2), 0.56));
    make('jump', 18, 15, 0, (t, i) => {
      const F = get('cheer', 4 + i * 1.2), feet = [22, 26].map((j) => F.at(j)), air = t > 0.36 && t < 0.72 ? (t - 0.36) / 0.36 : 0, y = air ? 0.95 * air * (1 - air) : t < 0.36 ? -0.17 * Math.sin(t / 0.36 * Math.PI) : -0.13 * Math.sin((t - 0.72) / 0.28 * Math.PI), up = Math.max(0, y);
      F.move(limb(0, 20), 0, y, air ? 0 : y * 0.25); [20, 24].forEach((j, k) => { F.move(limb(j, 4), 0, y, air ? 0 : y * 0.25); feet[k].y += up * 0.86; const foot = [F.q[j + 2].clone(), F.q[j + 3].clone()]; F.reach(j, 4, feet[k], new THREE.Vector3(k ? -0.12 : 0.12, 0, 1)); const c = F.at(j + 2); F.turn([j + 2, j + 3], R.copy(foot[0]).multiply(F.q[j + 2].clone().invert()).clone(), c); if (up) F.turn([j + 2, j + 3], R.setFromAxisAngle(X, up * 2.2).clone(), c); }); return F;
    });
    make('bag', 60, 15, 0, (t) => { const F = get('idle', sway(t, 40)).bend(0.1); for (const sd of [-1, 1]) F.arm(sd, 0.17, 1.04 + 0.015 * wave(t, 2), 0.42).roll(sd, -0.9); return F; });
    make('carry', 60, 15, 0, (t) => get('idle', sway(t, 40)).arm(1, 0.03, 1.36, 0.33 + 0.01 * wave(t), 1, -0.6, 0).arm(-1, 0.0, 1.12, 0.33 + 0.01 * wave(t), 1, -0.6, 0));
    make('toast', 60, 15, 0, (t) => get('mug', sway(t, 10)).arm(-1, 0.24, 1.6 + 0.04 * wave(t, 2), 0.32 + 0.03 * wave(t, 2), 0.8, -0.8, 0.1));
    make('ring', 30, 15, 0, (t) => get('idle', sway(t, 30)).arm(-1, 0.34 + 0.05 * wave(t, 5), 1.66 + 0.03 * wave(t, 5), 0.2, 1, -0.6, 0));
    make('lift', 60, 15, 0, (t) => { const F = get('sign', sway(t, 20)), s = F.at(7), k = 0.03 * wave(t), q0 = F.q[9].clone(); F.arm(1, 0.25 + k * 2, s.y + 0.4 + k, 0.16, 1, -0.2, 0.2); return F.turn(limb(9, 4), q0.multiply(F.q[9].clone().invert()), F.at(9)); }); // what the hand holds stays upright
    make('throw', 48, 30, 0, (t) => { const F = get('idle', sway(t, 50)), a = ease(t / 0.36) * (1 - ease((t - 0.36) / 0.16)), b = ease((t - 0.36) / 0.16) * (1 - ease((t - 0.62) / 0.36)), w = Math.max(a, b), h = F.at(16), s = F.at(14); F.twist(-0.5 * a + 0.45 * b).bend(0.22 * b); return F.arm(-1, mix(-h.x, a > b ? 0.36 : 0.12, w), mix(h.y, a > b ? s.y + 0.16 : 1.18, w), mix(h.z, a > b ? -0.2 : 0.44, w), 0.9, -0.5, a > b ? -0.4 : 0.2); });
    make('skate', 32, 15, 4.6, (t) => { // long strokes: one leg glides under the body, the other pushes out and back, the arms swing across
      const F = get('idle', 20), a = Math.sin(t * Math.PI * 2); F.move(limb(0, 28), -0.09 * a, 0, 0).move(limb(0, 20), 0, -0.13, -0.05).bend(0.52).twist(0.18 * a); const h = F.at(7).y - 0.36;
      for (const sd of [1, -1]) { const p = Math.max(0, a * sd), q = Math.max(0, -a * sd), j = sd > 0 ? 20 : 24; F.reach(j, 4, new THREE.Vector3(sd * (0.1 + 0.36 * p), 0.11 + 0.1 * p * p, 0.08 - 0.46 * p + 0.06 * q), new THREE.Vector3(sd * 0.15, 0, 1)); F.arm(sd, 0.26 + 0.1 * p, h, 0.12 + 0.34 * a * sd, 0.7, -0.7, -0.4); } return F; });
    const sit = (F, z = 0.44) => { F.move(limb(0, 28), 0, -0.44, 0); for (const sd of [1, -1]) F.reach(sd > 0 ? 20 : 24, 4, new THREE.Vector3(sd * 0.15, 0.1, z), new THREE.Vector3(sd * 0.2, 1, 0.5)); return F; };
    make('sit', 60, 15, 0, (t) => { const F = sit(get('idle', sway(t, 20)).bend(-0.12)); return F.arm(1, 0.2, 0.62, 0.24).arm(-1, 0.13, 1.02 + 0.02 * wave(t, 6), 0.3 + 0.07 * wave(t, 6), 0.8, -0.8, 0); }); // fans the face
    make('lie', 60, 15, 0, (t) => { const F = get('idle', 20), up = F.at(5).y; F.arm(1, 0.1, up + 0.16, -0.1, 1, 0.3, 0).arm(-1, 0.16, 1.0 + 0.01 * wave(t), 0.2, 0.9, -0.3, 0).reach(20, 4, new THREE.Vector3(0.14, 0.26, 0.02), new THREE.Vector3(0.1, 0, 1)); F.turn(limb(0, 28), R.setFromAxisAngle(X, -Math.PI / 2).clone(), new THREE.Vector3(0, 0.9, 0)); return F.move(limb(0, 28), 0, -0.76, 0); }); // flat on the back, one arm under the head
    { const S = M.stroll, c = Math.max(1, Math.round((M.cheer[1] * 2) / S[1])); // legs that walk, arms that cheer
      make('march', S[1] * c, S[2], S[3], (t, i) => { const F = get('stroll', i), U = get('cheer', t * M.cheer[1]), q0 = F.q[0].clone().multiply(U.q[0].clone().invert()), a = F.at(0), b = U.at(0); for (const j of UPPER) { F.q[j].copy(U.q[j]).premultiply(q0); F.p[j].copy(U.p[j]).sub(b).applyQuaternion(q0).add(a); } return F; }); }
  }
  const all = new Int16Array(n * nb * 8); all.set(src); all.set(out, src.length); return { frames: n, data: all };
}
/** A thing in the right hand of a movement, upright there: mesh points for the resting hand. pts: [x, y, z, ...] about the grip. */
export function held(J, data, sex, clip, pts, nor) {
  const o = (J.anims[sex][clip][0] * J.bones + 16) * 8, q = new THREE.Quaternion(data[o], data[o + 1], data[o + 2], data[o + 3]).normalize(), p = new THREE.Vector3(data[o + 4], data[o + 5], data[o + 6]).divideScalar(8191), h = v3(JOINTS[sex][9]); h.x *= -1;
  const grip = h.clone().add(new THREE.Vector3(-0.055, -0.065, 0.045)).applyQuaternion(q).add(p), back = q.clone().invert(), P = [], NN = []; for (let i = 0; i < pts.length; i += 3) { A.set(pts[i], pts[i + 1], pts[i + 2]).add(grip).sub(p).applyQuaternion(back); P.push(A.x, A.y, A.z); A.set(nor[i], nor[i + 1], nor[i + 2]).applyQuaternion(back); NN.push(A.x, A.y, A.z); } return { P, N: NN };
}
/** Joints to turn the bones about. With shifts counted from there, an arm keeps its length between two frames. */
export const PIVOTS = [[0, 0.9, 0], [0, 1.02, 0], [0, 1.17, -0.01], [0, 1.31, -0.02], [0, 1.49, -0.04], [0, 1.56, -0.02], ...[1, -1].flatMap((s) => [[0.075, 1.43, -0.04], [0.19, 1.4, -0.04], [0.39, 1.22, -0.04], [0.56, 1.05, 0.06], [0.56, 1.04, 0.09], [0.61, 0.99, 0.09], [0.63, 0.95, 0.1]].map(([x, y, z]) => [x * s, y, z])), ...[1, -1].flatMap((s) => [[0.088, 0.91, 0], [0.107, 0.5, -0.01], [0.118, 0.1, -0.04], [0.15, 0, 0.09]].map(([x, y, z]) => [x * s, y, z]))].flat();
export function pivot(d, nb) { for (let i = 0; i < d.length; i += 8) { const b = ((i / 8) % nb) * 3, X = PIVOTS[b], Y = PIVOTS[b + 1], Z = PIVOTS[b + 2], x = d[i] / 32767, y = d[i + 1] / 32767, z = d[i + 2] / 32767, w = d[i + 3] / 32767, a = 2 * (y * Z - z * Y), e = 2 * (z * X - x * Z), c = 2 * (x * Y - y * X); d[i + 4] += Math.round((X + w * a + y * c - z * e) * 8191); d[i + 5] += Math.round((Y + w * e + z * a - x * c) * 8191); d[i + 6] += Math.round((Z + w * c + x * e - y * a) * 8191); } }
