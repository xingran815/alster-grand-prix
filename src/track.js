// The course is a ribbon sampled every metre. Karts live in ribbon space (s along, x across,
// height above), which is what lets the road loop, corkscrew and leap without special physics.
import { clamp, lerp, smooth } from './util.js';

export const F = { GAP: 1, STICK: 2, ICE: 4, WET: 8, FLOOD: 16, BRIDGE: 32, INDOOR: 64, RAINBOW: 128, TURF: 256 };

export class Track {
  constructor() {
    this.p = []; this.u = []; this.hw = []; this.fl = []; this.k = []; this.g = []; this.vmin = [];
    this.pos = [0, 0, 0]; this.psi = 0; this.slope = 0; this.w = 7.5; this.flags = 0;
    this.sections = []; this.gaps = [];
    this.blend = { before: 180, after: 100 }; // metres around a month's start in which light, weather and ground change over
  }
  get len() { return this.p.length; }
  begin(id) { this.sections.push({ id, s0: this.p.length, s1: 0 }); }
  end() { this.sections[this.sections.length - 1].s1 = this.p.length; }
  push(k, up, extra = 0, g = 0, vmin = 0) {
    this.p.push(this.pos.slice()); this.u.push(up); this.hw.push(this.w); this.k.push(k);
    this.fl.push(this.flags | extra); this.g.push(g); this.vmin.push(vmin);
  }
  // Plain road: turn in degrees (positive = right), dy = climb over the piece.
  road(len, turn = 0, dy = 0, o = {}) {
    if (o.w) this.wTarget = o.w;
    const w0 = this.w, w1 = o.w ?? this.w, y0 = this.pos[1], tot = (turn * Math.PI) / 180;
    const ease = o.ease ?? Math.min(0.35, 26 / len), peak = tot / (1 - ease) / len; // trapezoid curvature
    const bankMul = o.bank ?? 1;
    for (let i = 0; i < len; i++) {
      const t = (i + 0.5) / len;
      const k = peak * smooth(Math.min(t, 1 - t) / ease);
      this.w = lerp(w0, w1, smooth(t));
      const b = clamp(k * 15 * bankMul, -0.42, 0.42);
      const r = [-Math.cos(this.psi), 0, Math.sin(this.psi)];
      this.push(k, [r[0] * Math.sin(b), Math.cos(b), r[2] * Math.sin(b)], o.f || 0);
      this.psi -= k;
      this.pos[0] += Math.sin(this.psi); this.pos[2] += Math.cos(this.psi);
      this.pos[1] = y0 + dy * smooth((i + 1) / len);
    }
    this.w = w1; this.slope = 0;
  }
  // Ramp that ends at `deg`, a leap, then a matching landing slope.
  // With `dip` the flight passes that many metres above the edge of the landing, whose first `flat` metres fall with a slope of
  // `fall`; the kart sinks no steeper than `glide`. side: where the camera of a high leap looks a little. So the road lies below the player from afar, and nobody can miss it.
  leap({ ramp = 30, deg = 22, vmin = 44, g = 13, land = 80, turn = 0, w, drop = 0, dip = 0, fall = 0, flat = 0, glide = 9, side = 0 }) {
    if (w) this.w = w;
    const base = this.pos[1] + drop;
    const a = Math.tan((deg * Math.PI) / 180), up = [0, 1, 0];
    for (let i = 0; i < ramp; i++) {
      this.push(0, up, 0);
      const t = (i + 1) / ramp;
      this.adv(a * (t * t * (1.5 - 0.5 * t))); // curves up into the lip
    }
    const s0 = this.p.length, y0 = this.pos[1];
    const vh = vmin * Math.cos(Math.atan(a)), kk = ((turn * Math.PI) / 180) / 130;
    let sl = a, d = 0, y = y0;
    const down = (i) => fall * (1 - smooth((i + 1 - flat) / (land - flat))); let low = base + dip; if (dip) for (let i = 0; i < land; i++) low += down(i) / Math.hypot(1, down(i));
    while (sl > 0 || (dip ? y > low : y + sl * land * 0.5 > base)) { // stop where the landing slope reaches level ground
      this.push(0, up, F.GAP, g, vmin);
      const dx = 1 / Math.hypot(1, sl);
      y += sl * dx; d += dx; sl -= (g / (vh * vh)) * dx * clamp((sl + glide) * 4);
      this.psi -= kk;
      this.pos[0] += Math.sin(this.psi) * dx; this.pos[2] += Math.cos(this.psi) * dx; this.pos[1] = y;
    }
    this.gaps.push({ s0, s1: this.p.length, vmin, g, dip, high: glide < 9, side });
    const s1 = sl; if (dip) this.pos[1] = low - dip;
    for (let i = 0; i < land; i++) { this.push(0, up, 0); this.adv(dip ? -down(i) : s1 * (1 - smooth((i + 1) / land))); }
    this.pos[1] = base;
  }
  adv(sl) {
    const dx = 1 / Math.hypot(1, sl);
    this.pos[0] += Math.sin(this.psi) * dx; this.pos[2] += Math.cos(this.psi) * dx; this.pos[1] += sl * dx;
  }
  // Vertical loop that drifts sideways so the exit clears the entry.
  loop(R = 17, shift = 22, side = 1) {
    const f = [Math.sin(this.psi), Math.cos(this.psi)];
    const r = [-Math.cos(this.psi), Math.sin(this.psi)], o = this.pos.slice(), fwd = 34, N = 4000;
    let acc = 1, prev = null;
    for (let i = 0; i < N; i++) {
      const t = i / N, th = 2 * Math.PI * (t - (Math.sin(2 * Math.PI * t) / (2 * Math.PI)) * 0.55);
      const x = R * Math.sin(th) + fwd * t, y = R * (1 - Math.cos(th)), z = side * shift * smooth(t);
      const q = [o[0] + f[0] * x + r[0] * z, o[1] + y, o[2] + f[1] * x + r[1] * z];
      if (prev) acc += Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]);
      prev = q;
      if (acc < 1) continue;
      acc -= 1; this.pos = q;
      const uf = -Math.sin(th), uy = Math.cos(th);
      this.push(0, [f[0] * uf, uy, f[1] * uf], F.STICK);
    }
    this.pos = [o[0] + f[0] * fwd + r[0] * side * shift, o[1], o[2] + f[1] * fwd + r[1] * side * shift];
  }
  // Drive up the wall and over the ceiling of a tube.
  tube(len, turns = 1, R = 9, dir = 1) {
    const f = [Math.sin(this.psi), Math.cos(this.psi)], r = [-Math.cos(this.psi), Math.sin(this.psi)];
    const o = this.pos.slice(); let run = 0;
    const e = (t) => t - Math.sin(2 * Math.PI * t) / (2 * Math.PI) * 0.9;
    const s0 = this.p.length;
    while (run < len) {
      const t = run / len, a = dir * turns * 2 * Math.PI * e(t);
      const x = Math.sin(a) * R, y = R - Math.cos(a) * R;
      this.pos = [o[0] + f[0] * run + r[0] * x, o[1] + y, o[2] + f[1] * run + r[1] * x];
      this.push(0, [-r[0] * Math.sin(a), Math.cos(a), -r[1] * Math.sin(a)], F.STICK);
      const da = dir * turns * 2 * Math.PI * (e(t + 1 / len) - e(t)) * R;
      run += 1 / Math.hypot(1, da);
    }
    this.tubes = this.tubes || []; this.tubes.push({ s0, s1: this.p.length, o, f, r, len, R });
    this.pos = [o[0] + f[0] * len, o[1], o[2] + f[1] * len];
  }
  finish() {
    const n = this.p.length;
    this.t = new Array(n); this.r = new Array(n); this.sl = new Float32Array(n);
    const edge = new Set(this.gaps.filter((g) => g.dip).map((g) => g.s1)); // the course drops there: no slope across it
    for (let i = 0; i < n; i++) {
      const a = this.p[edge.has(i) ? i : Math.max(0, i - 1)], b = this.p[edge.has(i + 1) ? i : Math.min(n - 1, i + 1)];
      const t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const r = norm(cross(t, this.u[i])), u = cross(r, t);
      this.t[i] = t; this.r[i] = r; this.u[i] = u;
      this.sl[i] = t[1] / Math.max(0.05, Math.hypot(t[0], t[2]));
    }
    return this;
  }
  // Interpolated frame at s; writes into `o` to avoid garbage.
  at(s, o = {}) {
    const n = this.p.length;
    s = clamp(s, 0, n - 1.001);
    const i = Math.floor(s), f = s - i;
    for (const key of ['p', 't', 'r', 'u']) {
      const a = this[key][i], b = this[key][i + 1] || a, d = o[key] || (o[key] = [0, 0, 0]);
      d[0] = a[0] + (b[0] - a[0]) * f; d[1] = a[1] + (b[1] - a[1]) * f; d[2] = a[2] + (b[2] - a[2]) * f;
    }
    o.hw = lerp(this.hw[i], this.hw[i + 1] ?? this.hw[i], f);
    o.k = lerp(this.k[i], this.k[i + 1] ?? 0, f);
    o.sl = lerp(this.sl[i], this.sl[i + 1] ?? 0, f);
    o.fl = this.fl[i]; o.g = this.g[i]; o.vmin = this.vmin[i];
    return o;
  }
  world(s, x, h, out = [0, 0, 0]) {
    const o = this.at(s, this._w || (this._w = {}));
    for (let c = 0; c < 3; c++) out[c] = o.p[c] + o.r[c] * x + o.u[c] * h;
    return out;
  }
  sectionAt(s) {
    for (let i = this.sections.length - 1; i >= 0; i--) if (s >= this.sections[i].s0) return i;
    return 0;
  }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
