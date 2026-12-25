// Shows a newcomer how to drift: three small pictures and, for a moment, slower time. It comes in the first good curve, once more a good while later
// if the player still has not drifted, then no more. Any real drift ends it too.
// Three drifts in a row that earn no boost bring it back in the next good curve, at most once a race.
import { F } from './track.js';
import { t } from './lang.js';

const $ = (id) => document.getElementById(id), SPARK = ['#ffc890', '#4aa8ff', '#ff8a20', '#d860ff'];
// Seen from above, in a curve to the right: hold, slide, let go.
const KART = '<rect x="-9" y="-6" width="5" height="12" rx="1.6" fill="#15161a"/><rect x="4" y="-6" width="5" height="12" rx="1.6" fill="#15161a"/><rect x="-11" y="-4.4" width="22" height="8.8" rx="3.2" fill="#e0342a" stroke="#fff1d6" stroke-width="1.2"/><circle r="3.1" fill="#fff1d6"/>';
const ROAD = '<path d="M8 74C10 30 34 12 92 12" fill="none" stroke="#fff1d6" stroke-width="25"/><path d="M8 74C10 30 34 12 92 12" fill="none" stroke="#5b5f6b" stroke-width="21"/>';
const PIC = [
  `${ROAD}<g transform="translate(10.5 53) rotate(-80) scale(1.5)">${KART}</g>`,
  `${ROAD}<path d="M9 62Q12 42 21 34M16 64Q18 48 27 40" fill="none" stroke="#17181c" stroke-width="2.6"/><g class="spark"><circle cx="12" cy="40" r="4.6"/><circle cx="21" cy="46" r="3.6"/><circle cx="9" cy="52" r="3"/><circle cx="17" cy="57" r="2.3"/></g><g transform="translate(30 28) rotate(-8) scale(1.5)">${KART}</g>`,
  `${ROAD}<g transform="translate(70 13) rotate(-4) scale(1.5)"><path class="flame" d="M-11-3.6L-34 0L-11 3.6Z" fill="#ff8a20"/><path class="flame" d="M-11-2L-24 0L-11 2Z" fill="#ffe9a0"/>${KART}</g>`,
];
const STEPS = ['Hold', 'Slide', 'Let go: boost!'];
/** The three pictures. right: which way the curve goes. */
export function pictures(right = true) { return PIC.map((p, i) => { const d = document.createElement('div'), s = document.createElement('span'); d.innerHTML = `<svg viewBox="0 0 100 76" aria-hidden="true"${right ? '' : ' style="transform:scaleX(-1)"'}>${p}</svg>`; s.textContent = t(STEPS[i]); d.append(s); return d; }); }

export class Lesson {
  constructor(hud) { this.hud = hud; this.rest = this.misses = 0; }
  start(G) { this.G = G; this.repeat = true; this.rest = Math.max(this.rest, 4); G.teach = 1; this.hide(); }
  hide() { this.step = 0; if (this.G) this.G.teach = 1; $('lesson').className = ''; document.body.classList.remove('teach'); }
  get done() { return this.hud.known.has('drift') && !(this.misses >= 3 && this.repeat); }
  // Which way the road turns from s on, if it does so long enough for a boost.
  curve(T, s) { let sum = 0; for (let i = 0; i < 40; i++) { const q = Math.min(Math.floor(s) + i, T.len - 1), k = T.k[q]; if (T.fl[q] & (F.GAP | F.STICK) || Math.abs(k) < 0.007 || k * sum < 0) return 0; sum += k; } return Math.sign(sum); }
  event(e) {
    if (e.type !== 'driftEnd' || this.G?.race.level.help) return; // on Easy the kart drifts by itself
    if (e.lv) this.misses = 0; else if (e.t > 0.15 && !e.spun && ++this.misses === 3) this.rest = Math.min(this.rest, 2); // a hop is no try, and a spin is somebody else's doing
    if ((e.lv || e.t > 0.45) && !this.hud.known.has('drift')) this.hud.learn('drift');
    if (e.lv && this.step) { this.step = 4; this.t = 0; this.lv = e.lv; }
  }
  show(right) {
    const touch = document.body.classList.contains('touch'), key = (s, cls = '') => { const b = document.createElement('kbd'); b.textContent = s; b.className = cls; return b; }, head = document.createElement('p');
    head.append(key(t(touch ? 'Drift' : 'Space'), touch ? 'round' : ''), '+', key(right ? '→' : '←')); const bar = document.createElement('i'); bar.innerHTML = '<u></u><u></u><u></u>'; $('lesson').replaceChildren(head, ...pictures(right), bar);
  }
  /** Every picture of a race. free: nothing else is on the screen. */
  frame(G, dt, free) {
    if (this.done && !this.step) return; const R = G.race, k = R.me, T = R.track, ok = R.state === 'race' && !(k.air && k.airT > 0.45) && k.spin <= 0 && !k.done && !(T.fl[Math.floor(Math.min(k.s, T.len - 1))] & F.STICK); this.rest -= dt;
    if (!this.step) { const d = ok && free && this.rest <= 0 && k.v > 20 && !k.drift && !R.level.help ? this.curve(T, k.s + k.v * 0.5) : 0; if (!d) return; if (this.hud.known.has('drift')) this.repeat = false; this.misses = 0; this.step = 1; this.t = 0; this.show(d > 0); $('lesson').className = 'on'; }
    this.t += dt; const box = $('lesson'); let slow = 1;
    if (this.step < 4 && !ok) return this.end();
    if (this.step === 1) { slow = this.t < 3.5 ? 0.35 : 1; if (k.drift) { this.step = 2; this.t = 0; } else if (this.t > 3.5 && !this.curve(T, k.s)) return this.end(); }
    else if (this.step === 2) { slow = 0.6; if (k.driftLv) { this.step = 3; this.t = 0; } else if (!k.drift) { if (this.t < 0.1) return; this.step = 5; this.t = 0; box.querySelector('p').textContent = t('Hold it a little longer'); } }
    else if (this.step === 3) { slow = this.t < 1.6 ? 0.5 : 1; if (!k.drift) this.step = 4; }
    else if (this.t > (this.step === 4 ? 1 : 1.6)) return this.end();
    G.teach = slow; const on = [0, 0, 1, 2, 2, 0][this.step]; [...box.querySelectorAll('div')].forEach((d, i) => d.classList.toggle('now', i === on)); document.body.classList.toggle('teach', this.step === 1); box.style.setProperty('--spark', SPARK[k.driftLv]);
    const at = [0, 0.75, 1.75, 3.1]; [...box.querySelectorAll('u')].forEach((u, i) => u.style.setProperty('--f', k.drift ? Math.max(0, Math.min(1, (k.driftT - at[i]) / (at[i + 1] - at[i]))) : this.step === 4 && i < this.lv ? 1 : 0));
  }
  end() { if (!this.hud.known.has('drift')) this.hud.learn(this.hud.known.has('drift?') ? 'drift' : 'drift?'); this.hide(); this.rest = 75; }
}
