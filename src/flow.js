// Plays music and places from their packed files, a hundredth of a second at a time, on the browser's sound thread (an AudioWorklet).
// Phones use it instead of unpacking whole songs, which takes hundreds of megabytes in a race. The decoder is in mp3.js; src/audio.js starts and stops the loops.
const FRAME = 1152, DELAY = 1105, RING = 8192; // samples in a frame; how much later the encoder's sound starts; decoded samples kept, a power of two
const bits = (b, at) => (b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3];

// Where the sound starts, behind the ID3 tag and the frame that only holds facts about the file, and its samples a second
function open(b) {
  let at = b[0] === 73 && b[1] === 68 && b[2] === 51 ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0;
  while (at < b.length - 4 && !(b[at] === 0xff && (b[at + 1] & 0xe0) === 0xe0)) at++;
  const h = bits(b, at), hz = [44100, 48000, 32000][(h >>> 10) & 3] || 44100, rate = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320][(h >>> 12) & 15] * 1000;
  for (let i = at; i < at + 60; i++) if (bits(b, i) === 0x58696e67 || bits(b, i) === 0x496e666f) return { hz, first: at + Math.floor((144 * rate) / hz) + ((h >>> 9) & 1) }; // 'Xing' or 'Info'
  return { hz, first: at };
}

class Flow extends AudioWorkletProcessor {
  constructor({ processorOptions: o }) {
    super(); this.x = new WebAssembly.Instance(new WebAssembly.Module(o.code)).exports; const m = this.x.memory.buffer;
    this.in = new Uint8Array(m, this.x.input(), 16384); this.pcm = new Float32Array(m, this.x.output(), FRAME * 2); this.slots = new Array(o.slots).fill(null);
    this.port.onmessage = ({ data: d }) => {
      const s = this.slots[d.slot];
      if (d.bytes) { const bytes = new Uint8Array(d.bytes), { hz, first } = open(bytes); this.x.reset(d.slot); this.slots[d.slot] = { id: d.id, bytes, pos: first, from: Math.round(d.from * hz) + DELAY, len: d.len > 0 ? Math.round(d.len * hz) : Infinity, step: hz / sampleRate, at: d.at, end: Infinity, got: 0, play: 0, L: new Float32Array(RING), R: new Float32Array(RING), w: 0, saved: null }; }
      else if (s?.id === d.id) { if (d.end === undefined) this.slots[d.slot] = null; else s.end = d.end; }
    };
  }
  // One more frame into the ring. `got` counts samples of the file, `w` samples of the endless loop.
  more(i, s) {
    if (s.saved && (s.got >= s.from + s.len || s.pos >= s.bytes.length - 4)) { this.x.copy(i, i + this.slots.length); s.pos = s.saved.pos; s.got = s.saved.got; }
    if (!s.saved && s.got + FRAME > s.from) { this.x.copy(i + this.slots.length, i); s.saved = { pos: s.pos, got: s.got }; }
    if (s.pos >= s.bytes.length - 4) return false;
    const part = s.bytes.subarray(s.pos, s.pos + 8192); this.in.set(part); const n = this.x.decode(i, part.length), ch = this.x.channels(); s.pos += this.x.used() || part.length; if (!n) return this.x.used() > 0;
    const a = Math.max(0, s.from - s.got), b = Math.min(n, s.from + s.len - s.got);
    for (let k = a; k < b; k++) { const q = s.w++ & (RING - 1); s.L[q] = this.pcm[k * ch]; s.R[q] = this.pcm[k * ch + ch - 1]; }
    s.got += n; return true;
  }
  process(_, outs) {
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i]; if (!s) continue;
      if (currentTime >= s.end) { this.slots[i] = null; this.port.postMessage({ slot: i, id: s.id }); continue; }
      const [L, R] = outs[i], n = L.length, first = Math.max(0, Math.round((s.at - currentTime) * sampleRate));
      if (first >= n) { if (s.w < FRAME * 2) this.more(i, s); continue; } // gets ready while it waits
      for (let guard = 0; s.w < s.play + n * s.step + 4 && guard < 40; guard++) if (!this.more(i, s)) break;
      for (let k = first; k < n; k++) {
        const p = Math.floor(s.play), t = s.play - p, m = RING - 1; s.play += s.step;
        for (const [o, r] of [[L, s.L], [R, s.R]]) { // a smooth curve through four samples
          const a = r[(p - 1) & m], b = r[p & m], c = r[(p + 1) & m], d = r[(p + 2) & m];
          o[k] = b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
        }
      }
    }
    return true;
  }
}
registerProcessor('flow', Flow);
