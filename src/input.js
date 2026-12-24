// Keyboard, touch and gamepad, merged into the one input object that the race reads.
import { clamp, damp } from './util.js';

const KEYS = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift', KeyE: 'item', Enter: 'item', KeyC: 'look' };

export class Input {
  constructor(on) {
    this.down = new Set(); this.steer = 0; this.touch = { x: 0, drift: false, item: false, brake: false, back: false }; this.on = on; this.isTouch = false; this.active = false; this.sense = 1; // how strongly the kart answers, 0.5 to 1.5
    addEventListener('keydown', (e) => {
      const a = KEYS[e.code]; if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat) on('pause'); return; } if (e.code === 'KeyM') { if (!e.repeat) on('mute'); return; }
      if (!a) return; if (this.active) e.preventDefault(); if (!e.repeat || (this.active && e.code !== 'Enter' && !this.down.has(e.code))) { this.down.add(e.code); this.setTouch(false); } // a key held through a pause counts again
    });
    addEventListener('keyup', (e) => this.down.delete(e.code)); addEventListener('blur', () => this.clear());
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.setTouch(true); }, true);
    addEventListener('contextmenu', (e) => e.preventDefault());
    if (matchMedia('(pointer: coarse)').matches) this.setTouch(true);
    this.pads();
  }
  setTouch(v) { if (this.isTouch !== v) { this.isTouch = v; document.body.classList.toggle('touch', v); } }
  clear() { this.down.clear(); Object.assign(this.touch, { x: 0, drift: false, item: false, brake: false, back: false }); for (const b of document.querySelectorAll('#touch .on')) b.classList.remove('on'); }
  pads() {
    const st = document.getElementById('stick'), knob = st.firstElementChild; let id = null, x0 = 0;
    const move = (e) => { if (e.pointerId !== id) return; const d = clamp(e.clientX - x0, -56, 56); if (Math.abs(e.clientX - x0) > 80) x0 = e.clientX - Math.sign(e.clientX - x0) * 80; const a = Math.abs(d) < 5 ? 0 : clamp(((d - Math.sign(d) * 5) / 51) * this.sense, -1, 1); this.touch.x = Math.sign(a) * Math.pow(Math.abs(a), 1.25); knob.style.setProperty('--x', d * 0.8 + 'px'); };
    const end = (e) => { if (e.pointerId !== id) return; id = null; this.touch.x = 0; st.classList.remove('on'); knob.style.cssText = ''; };
    st.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; x0 = e.clientX; try { st.setPointerCapture(id); } catch { /* the finger is already gone */ } st.classList.add('on'); const r = st.getBoundingClientRect(); knob.style.left = e.clientX - r.left + 'px'; knob.style.bottom = r.bottom - e.clientY + 'px'; e.preventDefault(); });
    st.addEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) st.addEventListener(t, end);
    for (const k of ['drift', 'item', 'brake']) {
      const b = document.getElementById('btn-' + k); let y0 = 0; b.addEventListener('pointerdown', (e) => { e.preventDefault(); y0 = e.clientY; this.touch[k] = k !== 'item'; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ } });
      // An item goes off when the finger lifts; a swipe down sends it backwards.
      const up = (e) => { if (!b.classList.contains('on')) return; b.classList.remove('on'); if (k === 'item') { if (e.type === 'pointerup') { this.touch.back = e.clientY - y0 > 34; this.tap = 3; } } else this.touch[k] = false; }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, up);
    }
    document.getElementById('btn-pause').addEventListener('pointerup', () => this.on('pause')); document.getElementById('btn-pause').addEventListener('click', (e) => { if (!e.detail) this.on('pause'); }); // from a keyboard or a screen reader
  }
  pad() { try { return [...navigator.getGamepads()].find((p) => p && p.connected && p.mapping === 'standard'); } catch { return null; } } // a page around the game may forbid gamepads
  // In menus: true once when the gamepad's A or Start button goes down.
  press() { const p = this.pad(), d = !!p && [0, 9].some((i) => p.buttons[i]?.pressed), hit = d && !this.was; this.st = this.was = d; return hit; }
  // Steering eases in on the keyboard, so that short taps make small corrections.
  read(dt, clock) {
    const has = (a) => { for (const c of this.down) if (KEYS[c] === a) return true; return false; }, T = this.touch; let steer, gas = has('gas') ? 1 : 0, brake = has('brake') || T.brake ? 1 : 0, drift = has('drift') || T.drift, item = has('item'), look = has('look');
    const kx = (has('right') ? 1 : 0) - (has('left') ? 1 : 0); this.steer = kx && Math.sign(kx) !== Math.sign(this.steer) ? damp(this.steer, kx, 16 * this.sense, dt) : damp(this.steer, kx, kx ? 8.5 * this.sense : 14, dt); if (!kx && Math.abs(this.steer) < 0.02) this.steer = 0; steer = kx || this.steer ? this.steer : T.x;
    if (this.isTouch && !brake) gas = clock > -0.9 ? 1 : 0; if (this.tap > 0) { this.tap--; item = true; }
    let back = has('brake') || T.back; if (!this.tap) T.back = false;
    const pad = this.active && this.pad();
    if (pad) { const b = (i) => pad.buttons[i] && pad.buttons[i].value > 0.3, ax = pad.axes[0]; if (Math.abs(ax) > 0.14) steer = Math.sign(ax) * Math.pow((Math.abs(ax) - 0.14) / 0.86, 1.3); if (b(14)) steer = -1; if (b(15)) steer = 1; gas = Math.max(gas, b(0) || b(7) ? 1 : 0); brake = Math.max(brake, b(1) || b(6) ? 1 : 0); drift = drift || b(5) || b(4); item = item || b(2) || b(3); back = back || pad.axes[1] > 0.6; const s = b(9); if (s && !this.st) this.on('pause'); this.st = s; this.was = s || b(0); }
    return { steer: clamp(steer, -1, 1), turn: 0.4 + 0.6 * this.sense, gas, brake, drift, item, back, look };
  }
}
