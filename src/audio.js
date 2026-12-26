// All sound: adaptive music, places, engines, tyres and effects. Files are made by tools/audio.
import { clamp, damp, lerp, step01 } from './util.js';
import { F } from './track.js';
import { C, trait } from './cities.js';

const PAD = 0.15; // loops carry this much of themselves on both sides, see tools/audio/score.py
// Songs a month can need, the opening one first, and its background sounds by info card, from SOUND of the city; anything not listed has the name of the month
const songs = (id) => [...(C.SOUND.songs[id] ?? [id]), ...(id === C.MONTHS.at(-1).id ? ['win', 'lose', 'results'] : [])], places = (id) => C.SOUND.places[id] ?? [id];
// Semitones that bring effects written in D into the key of each song. A city adds its own in SOUND.key
const KEY = { jan: 3, feb: 1, mar: -2, apr: -2, jun: 3, jul: 5, aug: 1, sep: 5, oct: 1, nov: 3, wunder: 5, demo: -7 }, keyOf = (song) => C.SOUND.key[song] ?? KEY[song] ?? 0;
const TONAL = /^(ui|coin|memory|box|ready|roll|trick|drift|swing|note|melody|egg|trumpet|fahrt$|use-(star|globe)|rescue)/;
const DRY = F.INDOOR | F.STICK | F.RAINBOW;
const SLOTS = 14; // loops at once from packed files, see flow.js
const REV = [{ name: 'engine-low', f: 38 }, { name: 'engine-mid', f: 84 }, { name: 'engine-high', f: 152 }];
const GEARS = [0, 11, 21, 31, 43, 70];
// Coins in a row climb this scale, in semitones
const CLIMB = [0, 2, 4, 7, 9, 12];
// Race event to [sound, volume, volume for rivals]
const SOUNDS = {
  full: ['swing-full', 0.7, 0], sloppy: ['sloppy', 0.9, 0], deck: ['deck', 0.9, 0], row: ['trick-3', 0.9, 0], measured: ['blocked', 0.4, 0],
  hop: ['hop', 0.8, 0], driftStart: ['skid', 0.5, 0], leap: ['leap', 1, 0], jump: ['jump', 0.7, 0], rush: ['boost-big', 0.9, 0],
  kartBump: ['bump', 0.8, 0], memory: ['memory', 1, 0], box: ['box', 0.8, 0], itemReady: ['ready', 0.9, 0], hit: ['hit', 1, 0.6], frozen: ['frozen', 1, 0.3],
  shieldPop: ['shield-pop', 1, 0.5], blocked: ['blocked', 0.5, 0], splat: ['splat', 1, 0.6], gullNear: ['gull-near', 1, 0.5], cheer: ['cheer', 0.8, 0], rescue: ['rescue', 0.9, 0],
};
const CRASH = { sack: 'sandbag', banana: 'smash-parcel' }; // toys on the road that sound like something else
const KEYS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // five notes that agree in any order, in semitones
const GAP = { 'smash-parcel': 0.15, 'smash-cone': 0.15, near: 0.5, sloppy: 0.5, deck: 0.5,  go: 1, bump: 0.15, box: 0.1, cheer: 2, smash: 0.4, boost: 0.25 }; // least seconds between two of the same

// iPhone: the silent switch mutes the Web Audio API unless the page counts as playing media. Safari lets a page say so, but not a page
// inside another page's frame; there a silent sound that plays on in an ordinary audio element does it. Null everywhere else.
function opener() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* the silent sound does it */ }
  if (!('GestureEvent' in window) || !(navigator.maxTouchPoints > 1) || (self === top && navigator.audioSession?.type === 'playback')) return null;
  const a = new Audio('data:audio/wav;base64,UklGRqQ+AABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YYA+AACA' + 'gICA'.repeat(5333)); // two seconds of nothing
  a.loop = true; a.disableRemotePlayback = true; return a;
}

export class GameAudio {
  // `context` lets a test or a recording render through an OfflineAudioContext.
  constructor(base = 'audio/', context = null) {
    this.canary = {}; /* as old as the game: once it is gone, what loading left behind is gone too */ this.base = base; this.ctx = context; this.vol = { music: 0.8, sfx: 0.9 };
    this.files = new Map(); this.small = new Map(); this.line = Promise.resolve(); this.last = {}; this.voices = 0; this.take = 1; this.loops = {}; this.rivals = [];
    this.song = null; this.want = null; this.under = this.racer = this.slip = this.surge = false; this.crossed = -9; this.raw = new Map(); this.beds = new Map(); this.mix = {}; this.at = null; this.special = null;
    this.heat = 0; this.lead = 1; this.push = 1; this.rev = 34; this.v = 0; this.paused = false; this.sec = 0;
    this.info = Promise.all(['music', 'sfx', 'place'].map((n) => fetch(`${base}${n}.json`).then((r) => r.json()).catch(() => ({}))))
      .then(([music, sfx, place]) => { this.songs = { ...music, ...C.SOUND.music }; this.sfx = sfx; this.places = { ...place, ...C.SOUND.place }; });
    this.now = new Map(); // last value sent to each continuously updated parameter
  }

  // The silent sound runs only while the game may be heard; it starts within a tap or key press
  hold() { const a = this.silence; if (!a) return; if (document.hidden || !(this.vol.music || this.vol.sfx)) a.pause(); else if (a.paused) a.play().catch(() => { if (a.error) this.silence = opener(); }); }
  // Call from the first tap or key press; browsers keep sound off until then.
  async unlock() {
    const fresh = !this.out;
    if (fresh) {
      try {
        if (!this.ctx) this.silence = opener();
        this.ctx = this.ctx || new AudioContext({ latencyHint: 'interactive' });
        this.graph(); this.ready = this.stream();
      } catch { this.out = null; return; }
      const wake = () => { this.hold(); if (!document.hidden && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); };
      if (!this.ctx.startRendering) {
        document.addEventListener('visibilitychange', () => { if (document.hidden) { this.hold(); this.ctx.suspend().catch(() => {}); } else wake(); });
        for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, wake);
        setInterval(() => { wake(); this.pulse(); }, 2000); // iOS takes the sound away for a call or another app and doesn't always give it back
      }
    }
    this.hold(); if (!this.ctx.startRendering) this.ctx.resume().catch(() => {});
    if (!fresh) return;
    this.pause(this.paused); // may have been asked for while sound was off
    await this.info; await this.ready; this.sync(); await this.effects();
  }
  // After such a break Safari may say 'running' while the clock stands still. Stopping and starting helps, and if not, a new sound system does.
  pulse() {
    const c = this.ctx, moved = c.currentTime !== this.beat; this.beat = c.currentTime; if (moved) this.stuck = 0; if (moved || document.hidden || c.state !== 'running') return;
    this.stuck = (this.stuck || 0) + 1; if (this.stuck === 2 || this.stuck === 4) { const on = () => c.resume().catch(() => {}); c.suspend().then(on, on); } else if (this.stuck > 6) this.rebuild();
  }
  rebuild() {
    const old = this.ctx; try { this.ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; } old.close().catch(() => {});
    this.stuck = this.voices = this.dipEnd = 0; this.beat = this.special = this.song = this.tail = this.solo = this.fanfare = this.specialLoop = null; this.last = {}; this.loops = {}; this.rivals = []; this.now.clear(); this.beds.clear();
    this.crossed = this.coinT = this.cheered = -9; this.began = 0; this.graph(); this.ready = this.stream(); this.startLoops(); this.pause(this.paused); this.ctx.resume().catch(() => {}); this.sync();
  }
  async effects() {
    const b = await this.fetch('sfx'); if (!b || this.bank) return;
    this.bank = b; this.offset = clickAt(b) - 0.1; this.startLoops();
    for (const n in this.sfx) if (this.sfx[n].length === 1) await this.bytes(n); // one after the other, behind everything the race needs first
  }
  graph() {
    const c = this.ctx, gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 10; lim.attack.value = 0.003; lim.release.value = 0.18;
    lim.connect(c.destination); this.out = gain(0.6, lim); // the browser's compressor adds about 5 dB by itself
    const low = (to) => { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.automationRate = f.Q.automationRate = 'k-rate'; f.frequency.value = 20000; f.Q.value = 0.5; f.connect(to); return f; };
    this.musicVol = gain(this.vol.music, this.out); this.sfxVol = gain(this.vol.sfx, gain(0.72, this.out));
    this.stage = gain(1, this.musicVol); this.duck = gain(1, this.stage); this.musicCut = low(this.duck); this.musicBus = gain(1, this.musicCut); this.specialBus = gain(1, this.musicCut);
    this.world = gain(1, this.sfxVol); // everything that falls silent in the pause menu
    this.air = low(this.world); // everything that sounds dull under water
    this.placeCut = low(this.air); this.placeBus = gain(0.75, this.placeCut);
    this.shots = gain(1, this.air); this.ui_ = gain(1, this.sfxVol);
    this.motor = low(this.air); this.tyres = gain(1, this.air);
    const verb = c.createConvolver(); verb.buffer = impulse(c); this.echo = gain(0, verb); verb.connect(this.air);
    for (const n of [this.shots, this.motor, this.tyres, this.placeCut]) n.connect(this.echo);
  }

  // --- files
  // Nothing is unpacked for silence. Unpacked, a month is up to a hundred megabytes, so it goes one file after the other.
  silent(name) { return !this.vol.music && (!this.vol.sfx || name.startsWith('music/')); }
  fetch(name) {
    if (this.silent(name)) return Promise.resolve(null);
    if (this.files.has(name)) return this.files.get(name);
    const wanted = () => this.files.get(name) === job, job = this.packed(name).then((b) => { this.small.delete(name); if (!b) return b; const turn = this.line.then(() => (wanted() ? this.unpack(name, b) : null)); this.line = turn.then(() => {}); return turn; })
      .then((b) => { if (!b && wanted()) this.files.delete(name); return b; }); // a failed download may be tried again
    this.files.set(name, job); return job;
  }
  packed(name) { if (!this.small.has(name)) this.small.set(name, fetch(`${this.base}${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)); return this.small.get(name); }
  // On a phone effects and places take a third less room, music stays as it is.
  async unpack(name, b) { this.busy = (this.busy || 0) + 1; try { return await this.decode(name, b); } finally { this.busy--; } }
  async decode(name, b) {
    if (this.flow && !/^sfx|win$|lose$/.test(name)) return { bytes: b };
    if (this.lean && !name.startsWith('music/')) try { return await new OfflineAudioContext(2, 1, 32000).decodeAudioData(b.slice(0)); } catch { /* not every browser can */ }
    return (this.ctx || new OfflineAudioContext(2, 1, 48000)).decodeAudioData(b).catch(() => null);
  }
  // Unpacking takes a phone seconds of work, so it begins on the home screen, before the first tap: then the race starts smoothly
  async early() { this.sweep(this.canary, 0); this.canary = null; await this.info; if (!this.out && this.songs) this.tidy(-1); }
  // A rare sound waits as a small file and is decoded when it is played
  bytes(name) {
    if (!this.raw.has(name)) this.raw.set(name, fetch(`${this.base}find/${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null).then((b) => { if (!b) this.raw.delete(name); return b; }));
    return this.raw.get(name);
  }
  async rare(name, vol, o) {
    const t = this.ctx.currentTime, b = await this.bytes(name), buffer = b && await this.ctx.decodeAudioData(b.slice(0)).catch(() => null); if (buffer && this.ctx.currentTime - t < 1) this.shot(name, vol, { ...o, buffer }); // too late is worse than never
  }
  // Phones play music and places straight from the packed files; whole songs would take hundreds of megabytes in a race
  get flow() { return this.lean && !this.unpacks && 'audioWorklet' in (globalThis.AudioContext?.prototype ?? {}); }
  async stream() {
    if (!this.flow) return; const c = this.ctx, fail = () => { if (c !== this.ctx || this.unpacks) return; this.unpacks = true; this.files.clear(); this.beds.clear(); this.song = this.tail = null; };
    try {
      const url = new URL('./flow.js', import.meta.url).href, copy = async () => URL.createObjectURL(new Blob([await (await fetch(url)).text()], { type: 'text/javascript' })); // some pages only let a copy in
      const [code] = await Promise.all([import('./mp3.js'), c.audioWorklet.addModule(url).catch(async () => c.audioWorklet.addModule(await copy()))]);
      if (c !== this.ctx) return; const n = new AudioWorkletNode(c, 'flow', { numberOfInputs: 0, numberOfOutputs: SLOTS, outputChannelCount: Array(SLOTS).fill(2), processorOptions: { slots: SLOTS, code: Uint8Array.from(atob(code.default), (x) => x.charCodeAt(0)) } });
      n.onprocessorerror = () => { fail(); this.sync(); }; n.port.onmessage = ({ data: d }) => { const v = this.flows[d.slot]; if (v?.id === d.id) v.onended?.(); };
      this.node = n; this.flows = Array(SLOTS).fill(null);
    } catch { fail(); } // then as on a computer
  }
  // Behaves like a buffer source that loops
  voice(bytes, gain, len, at, from) {
    const node = this.node, flows = this.flows; let slot = flows.indexOf(null); if (slot < 0) { slot = Math.max(0, flows.findIndex((v) => v.ending)); flows[slot].onended?.(); }
    const id = this.ids = (this.ids || 0) + 1, tell = (m) => node.port.postMessage({ slot, id, ...m });
    const v = { id, stop(end) { v.ending = true; tell({ end }); }, disconnect() { if (flows[slot] !== v) return; flows[slot] = null; node.disconnect(gain, slot); tell({}); } };
    flows[slot] = v; node.connect(gain, slot); tell({ bytes, len, at, from }); return v;
  }
  // Which songs and places a month can need, or only those it opens with
  needs(i, opening = false) {
    const id = C.MONTHS[i]?.id; if (!id) return [];
    const play = songs(id).slice(0, opening ? 1 : 9), around = places(id).slice(0, opening ? 1 : 9);
    return [...play.flatMap((s) => [`music/${s}`, ...(this.songs[s]?.hot ? [`music/${s}-hot`] : [])]), ...around.map((p) => `place/${p}`)];
  }
  async preload(i) { await this.info; if (this.out) await Promise.all(this.needs(i).map((n) => this.fetch(n))); }
  // Phones have little memory: keep this month and the start of the next, drop the rest. On a phone the next one, and the later songs of this one, wait packed.
  tidy(i, next = false) {
    this.ahead = next;
    const all = this.lean && i >= 0 ? songs(C.MONTHS[i]?.id) : [], at = Math.max(0, all.indexOf(this.want)), both = (l) => l.flatMap((n) => [`music/${n}`, `music/${n}-hot`]), wait = new Set(both(all.filter((n, k) => k !== at))), over = new Set(both(all.slice(0, at))); // a phone unpacks only the song that plays
    const keep = new Set(['sfx', ...(i < 0 ? ['music/menu', 'place/menu', ...this.needs(0, true)] : [...this.needs(i).filter((n) => !wait.has(n)), ...(this.lean && !next ? [] : this.needs(i + 1, true))]), 'music/star', 'music/santa', 'music/slip']);
    for (const n of this.files.keys()) if (!keep.has(n)) { this.files.get(n).then((b) => this.sweep(b)); this.files.delete(n); }
    for (const n of keep) this.fetch(n);
    const soon = i >= 0 && this.lean ? [...this.needs(i).filter((n) => !over.has(n)), ...this.needs(i + 1, true)].filter((n) => !keep.has(n) && !this.silent(n)) : []; for (const n of this.small.keys()) if (!keep.has(n) && !soon.includes(n)) this.small.delete(n);
    for (const n of soon) this.packed(n).then((b) => b || this.small.delete(n)); // downloaded, but still packed
    if (!this.bank && this.out) this.effects(); // an earlier download failed
  }

  // --- music
  menu() {
    this.race = false; this.pause(false); this.hush(); this.stopSpecial();
    if (this.out) { for (const n in this.loops) this.set_(n, 0); this.glide('echo', this.echo.gain, 0); for (const n of ['musicCut', 'placeCut', 'air']) this.glide(n, this[n].frequency, 20000); this.lead = 1; this.glide('stage', this.stage.gain, 1, 0.3); this.glide('place', this.placeBus.gain, 0.75, 0.3); }
     this.setPlace('menu'); this.setSong('menu', 1.2); if (this.songs && this.out) this.tidy(-1);
  }
  month(i) {
    const id = C.MONTHS[i]?.id; if (!id) return;
    const jump = !this.race || i !== this.sec + 1; if (jump) this.old = null; this.race = true; this.sec = i; this.id = id; this.past = false; this.at = places(id)[0]; this.hush(jump); if (this.paused) this.pause(false);
    this.setSong(songs(id)[0], jump ? 0.3 : 2.4, !jump); if (jump) { this.setPlace(this.at); this.began = this.ctx?.currentTime; }
    if (this.songs && this.out) this.tidy(i);
  }
  // After unlocking, start whatever was asked for while sound was still off.
  sync() {
    if (this.want) this.setSong(this.want, 0.3); this.setMix(this.mix);
    this.tidy(this.race ? this.sec : -1);
  }
  // With `flow` the old song plays to its next bar line and rings out while the new one rises from its own first beat.
  async setSong(name, fade = 0.6, flow = false) {
    if (this.want === name && this.song?.name === name) return;
    this.want = name; if (!this.out || !this.songs) return;
    if (!flow) { this.release(this.tail, 0.3); this.tail = null; } // it may still be waiting for its bar line
    const old = flow && name ? this.song : null; if (!old) { this.release(this.song, name ? fade : 1.5); this.song = null; }
    if (!name) return;
    await this.ready; const [base, hot] = await Promise.all([this.fetch(`music/${name}`), this.songs[name]?.hot ? this.fetch(`music/${name}-hot`) : null]);
    if (this.want !== name || this.song !== old || base?.bytes && !this.flow) return;
    if (!base) { setTimeout(() => { if (this.want === name && this.song === old) { this.want = null; this.setSong(name, fade, flow); } }, 5000); return; }
    const at = old ? this.barline(old) : this.ctx.currentTime + 0.03, len = this.songs[name]?.len ?? base.duration - 2 * PAD; // both layers share one clock
    this.now.delete('hot'); // a new layer starts silent
    if (old) { this.release(this.tail, 0.3); this.release(old, fade, at); this.tail = old;  }
    this.song = { name, at, bar: this.songs[name]?.bar, base: this.loop(base, this.musicBus, len, at), hot: hot && this.loop(hot, this.musicBus, len, at) };
    this.song.base.gain.gain.setTargetAtTime(1, at, old ? 0.45 : 0.02);
  }
  loop(buffer, to, len, at = this.ctx.currentTime, from = PAD) {
    const gain = this.ctx.createGain(); gain.gain.value = 0; gain.connect(to); let src;
    if (buffer.bytes) src = this.voice(buffer.bytes, gain, len, at, from);
    else { src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true; src.loopStart = from; src.loopEnd = from + len; src.connect(gain); src.start(at, from); }
    src.onended = () => this.drop(src, gain);
    return { src, gain };
  }
  // Safari can leave songs that are over in memory for the whole race, hundreds of megabytes: it cleans up once enough new memory was asked for,
  // and after loading a game this size its limit is high. So a phone asks for empty memory, a piece at a time, until the old sound is gone.
  sweep(buffer, wait = 9000) {
    if (!this.lean || !buffer || buffer.bytes || !globalThis.FinalizationRegistry) return; this.swept ||= new FinalizationRegistry((id) => this.dead.delete(id)); this.dead ||= new Set();
    const id = {}; this.dead.add(id); this.swept.register(buffer, id); clearTimeout(this.soon); this.soon = setTimeout(() => this.brush(60), wait); // by then it has faded out
  }
  brush(tries) { if (!this.dead.size || !tries) { this.dead.clear(); return; } try { new ArrayBuffer(24e6); } catch { /* no room just now */ } this.soon = setTimeout(() => this.brush(tries - 1), 150); }
  // A sound that is over lets go of its file and leaves the graph now. Else both wait for the browser to clean up, and a phone runs out of memory before that.
  drop(src, ...nodes) { src.onended = null; for (const n of [src, ...nodes]) n.disconnect(); src.buffer = null; if (this.tail?.base.src === src) this.tail = null; if (this.solo?.base.src === src) this.solo = null; if (this.fanfare === src) this.fanfare = null; }
  barline(s) {
    const t = this.ctx.currentTime + 0.05; return s.bar ? s.at + Math.max(0, Math.ceil((t - s.at) / s.bar)) * s.bar : t;
  }
  release(s, fade, t = this.ctx.currentTime) {
    if (!s) return;
    for (const l of [s.base, s.hot]) if (l) { l.gain.gain.cancelScheduledValues(t); l.gain.gain.setTargetAtTime(0, t, fade / 4); l.src.stop(t + fade * 2); if ((this.ctx.state !== 'running' || this.stuck) && t <= this.ctx.currentTime && !this.ctx.startRendering) this.drop(l.src, l.gain); } // a stopped clock never gets there, and the song would stay in memory
  }
  setPlace(name) { this.setMix(name ? { [name]: 1 } : {}); }
  // Several places may sound at once while one gives way to the next: { name: weight 0..1 }
  setMix(mix) {
    this.mix = mix; if (!this.out || !this.places) return;
    for (const n in mix) if (mix[n] > 0 && !this.beds.has(n)) this.addBed(n);
    for (const [n, bed] of this.beds) {
      if (!bed) continue; const w = mix[n] || 0, quick = this.ctx.currentTime - this.crossed < 2;
      if (w > 0) this.glide(bed, bed.base.gain.gain, Math.sqrt(w), quick ? 0.08 : 0.7); else { this.release(bed, quick ? 0.6 : 4); this.beds.delete(n); this.now.delete(bed); }
    }
  }
  async addBed(n) {
    this.beds.set(n, null); await this.ready; const b = await this.fetch(`place/${n}`); if (this.beds.get(n) || b?.bytes && !this.flow) return;
    if (!b) { setTimeout(() => { if (!this.beds.get(n)) { this.beds.delete(n); this.setMix(this.mix); } }, 5000); return; } // ask again later, not every frame
    this.beds.delete(n); if (!this.mix[n]) return;
    this.beds.set(n, { base: this.loop(b, n === 'under' ? this.world : this.placeBus, this.places[n] ?? b.duration - 2 * PAD) }); this.setMix(this.mix);
  }
  // What to hear at this point of the track: the place itself, blended with the neighbouring month near a boundary
  places_(T, s) {
    const i = this.sec, near = T.blend, next = T.sections[i + 1]?.s0; if (this.lean && !this.ahead && s > next - 480) this.tidy(i, true);
    const start = T.sections[i].s0, here = this.tunnel || this.at, turn = T.marks[C.SOUND.turn[this.id]];
    const rise = (at) => step01(at - near.before, at + near.after, s);
    if (s > next - near.before) { const w = rise(next); this.old = here; return { [here]: 1 - w, [places(C.MONTHS[i + 1].id)[0]]: w }; }
    if (turn) { const w = rise(turn), [a, b] = places(this.id); return { [a]: 1 - w, [b]: w }; }
    if (this.old && this.old !== here && s < start + near.after) { const w = rise(start); return { [this.old]: 1 - w, [here]: w }; }
    this.old = here; return { [here]: 1 };
  }
  // Star power and the sleigh ride push the song aside while they last.
  async setSpecial(name) {
    if (this.special === name) return;
    this.special = name; this.release(this.specialLoop, 0.4); this.specialLoop = null;
    const t = this.ctx.currentTime; this.musicBus.gain.setTargetAtTime(name ? 0 : 1, t, name ? 0.05 : 0.35);
    if (!name) return;
    await this.ready; const b = await this.fetch(`music/${name}`);
    if (this.special !== name || this.specialLoop || b?.bytes && !this.flow) return;
    if (!b) { this.musicBus.gain.setTargetAtTime(1, this.ctx.currentTime, 0.2); return; }
    this.specialLoop = { base: this.loop(b, this.specialBus, this.songs[name]?.len ?? b.duration - 2 * PAD) }; this.specialLoop.base.gain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.02);
  }
  stopSpecial() { if (this.out) this.setSpecial(null); }
  // After the line: applause, a fanfare for a podium place, then quiet music for the results table.
  async results(place) {
    if (this.done || !this.out || !this.songs) return; this.done = true; this.cease(); this.stopSpecial(); this.setSong(null);
    this.shot('applause', place <= 3 ? 1 : 0.6);
    const name = place <= 3 ? 'win' : 'lose', b = await this.fetch(`music/${name}`); if (!this.done) return;
    if (b) { const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.specialBus); s.start(0, PAD, b.duration - 2 * PAD); this.fanfare = s; s.onended = () => this.drop(s); }
    clearTimeout(this.after); this.after = setTimeout(() => { if (this.done) this.setSong('results', 1); }, b ? b.duration * 800 : 0);
  }
  // The camera goes below the water or comes back up: all that belongs to the air turns dull at once
  water(under) {
    if (under === this.under) return; this.under = under; this.crossed = this.ctx.currentTime;
    this.shot(under ? 'dive' : 'surface', 1, { to: this.world }); if (!under) this.lead = 1;
  }
  // What the finish or a new start cuts short: a surge, the sixties, a long tune and the room made for it
  cease() {
    this.slip = this.surge = false; this.step = 0; this.dipEnd = 0; if (!this.out) return;
    if (this.solo) this.release(this.solo, 0.2); this.solo = null; const g = this.duck.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(1, t, 0.1);
  }
  hush(jump = true) { // cut the finish music short when a new race or the menu opens
    if (jump) this.cease();
    if (this.under) this.crossed = this.ctx.currentTime;
    this.done = this.under = this.racer = false; clearTimeout(this.after); try { this.fanfare?.stop(); } catch { /* already over */ } this.fanfare = null;
  }
  // How much longer a tune in D lasts once it is moved to the key of the song
  stretch() { return this.special ? 1 : 2 ** (-keyOf(this.want) / 12); }
  dip(depth, hold) { // make room in the music for a big moment
    const g = this.duck.gain, t = this.ctx.currentTime; if (t + hold < this.dipEnd) return; this.dipEnd = t + hold; // a longer one is still on
    g.cancelScheduledValues(t); g.setTargetAtTime(depth, t, 0.03); g.setTargetAtTime(1, t + hold, 0.35);
  }

  // --- effects
  shot(name, vol = 1, o = {}) {
    const { buffer, pan = 0, rate = 1, to = this.shots, delay = 0, song = this.special ? '' : this.want, own = true } = o;
    const s = this.sfx?.[name]; if (!this.bank || !s || vol < 0.01 || this.voices > 26) return false;
    if (s.length === 1 && !buffer) { this.rare(name, vol, o); return true; }
    const c = this.ctx, t = c.currentTime + delay, key = own ? name : `${name} of a rival`, since = t - (this.last[key] ?? -99); if (since < (GAP[name] ?? 0.035)) return false; this.last[key] = t;
    if (!/^(roll|coin|five|ui|count|go)/.test(name)) vol *= 1 - 0.5 * Math.exp(-since / 5); // what was just heard need not be as loud again
    const src = c.createBufferSource(), g = c.createGain(); src.buffer = buffer || this.bank; g.gain.value = vol;
    src.playbackRate.value = rate * (TONAL.test(name) ? 2 ** (keyOf(song) / 12) : 1);
    const p = pan ? c.createStereoPanner() : null; if (p) { p.pan.value = clamp(pan, -1, 1); src.connect(g).connect(p).connect(to); } else src.connect(g).connect(to);
    this.voices++; src.onended = () => { this.voices--; this.drop(src, g, ...(p ? [p] : [])); }; if (buffer) { src.start(t); if (buffer.duration > 5) this.solo = { base: { src, gain: g } }; } else src.start(t, s[0] + this.offset, s[1]); return true;
  }
  // What people say in this city, from SOUND.voices; a short horn where no greeting has been recorded.
  voice(what, vol = 1, o = {}) { const n = C.SOUND.voices[what]; if (n) this.shot(n, vol, o); else if (what === 'hello') this.shot('use-horn', vol * 0.35, { ...o, rate: 1.5 }); }
  // A crowd nearby cheers: the one of this place, or the two party crowds in turn
  crowd(vol, delay = 0, name = `wave-party-${this.take}`) {
    const t = this.ctx.currentTime; if (t - (this.cheered ?? -9) < 3 && vol < this.loud + 0.2) return; // let one cheer end before the next, unless that one is bigger
    if (this.shot(name, vol, { delay, rate: 0.94 + Math.random() * 0.12 })) { this.cheered = t; this.loud = vol; this.take = 3 - this.take; }
  }
  ui(kind) {
    const n = { move: 'ui-move', select: 'ui-select', back: 'ui-back', count: 'count', go: 'go' }[kind];
    if (n) this.shot(n, 0.9, { to: this.ui_ });
  }
  on(type, d = {}) {
    if (type === 'month') { this.month(d.i); return; }
    if (!this.out) return;
    if (type === 'card') { this.at = places(this.id)[d.k] ?? this.at; const own = C.SOUND.cards[this.id]; if (own) this.setSong(own[Math.min(d.k, own.length - 1)], 2.4, true); }
    else if (type === 'dive' || type === 'surface') this.water(type === 'dive');
    else if (type === 'shrink') { this.racer = true; this.shot('shrink'); this.setSong(songs(this.id)[1] ?? this.want, 1.6, true); }
    else if (type === 'grow') { this.racer = false; this.shot('grow', 0.8); this.setSong(songs(this.id)[0], 1.6, true); }
    else if (type === 'thunder') this.shot(Math.random() < 0.5 ? 'thunder-1' : 'thunder-2', 0.9, { delay: 0.25 + Math.random() * 0.6, pan: Math.random() - 0.5, rate: 0.85 + Math.random() * 0.3 });
    else if (type === 'ev') this.event(d);
  }
  event(e) {
    const me = e.id === 0; let vol = 1, pan = 0;
    if (!me && e.id > 0) { const h = this.hear(e.id); if (!h || h.dist > 45) return; vol = h.vol; pan = h.pan; }
    const play = (n, v = 1, o = {}) => this.shot(n, v * vol, { pan, rate: 0.96 + Math.random() * 0.08, own: me, ...o }), map = SOUNDS[e.type];
    if (map) play(map[0], me ? map[1] : map[2], TONAL.test(map[0]) ? { rate: 1 } : {});
    switch (e.type) {
      case 'go': this.ui('go'); break;
      case 'coin': if (me) {
        const t = this.ctx.currentTime; this.run = t - (this.coinT ?? -9) < 1.2 ? this.run + 1 : 0; this.coinT = t;
        if (e.n === 10 && this.coins !== 10) this.shot('coin-max', 0.8); else this.shot('coin', Math.max(0.35, 0.7 - this.run * 0.07), { rate: 2 ** (CLIMB[this.run < 6 ? this.run : 3 + (this.run % 3)] / 12) }); this.coins = e.n;
      } break;
      case 'driftLevel': if (me) this.shot(`drift-${e.lv}`, 0.9); break;
      case 'boost': if (!me || e.why === 'star' || e.why === 'item') break; play((e.why === 'trick' || e.why === 'start' || e.t > 1.3) ? 'boost-big' : 'boost', { draft: 0.35, blue: 0.45, pad: 0.55 }[e.why] ?? 0.8); break;
      case 'land': if (e.big && me) { this.shot('land-big'); this.dip(0.45, 0.25); } else if (me && e.impact > 3) play('land', clamp(e.impact / 12, 0.25, 1)); break;
      case 'wall': if (me) play('wall', clamp(e.hard / 10, 0.35, 1)); break;
      case 'leap': if (me) this.dip(0.5, 0.5); break;
      case 'use': play(`use-${e.item}`, me ? 0.9 : 0.6, TONAL.test(`use-${e.item}`) ? { rate: 1 } : {}); if (e.item === 'horn' && vol > 0.3) this.dip(0.4, 1.2); break;
      case 'memory': if (me) this.dip(0.6, 0.8); break;
      // people who play along; `strength` says how big the moment is
      case 'highfive': if (!me) break; play(`five-${1 + (e.n % 3)}`, 0.6 + 0.4 * e.strength, { pan: e.side * 0.6, rate: 0.97 + Math.min(e.n, 12) * 0.02 }); if (e.n % 5 === 0) this.crowd(0.6); break;
      case 'cheerwave': this.crowd(0.4 + 0.6 * e.strength, 0, e.quiet ? 'wave-quiet' : C.SOUND.waves[this.id]); break;
      case 'kick': play('kick', 0.6 + 0.4 * e.strength); break;
      case 'goal': this.shot('goal'); this.dip(0.5, 2); break;
      case 'confetti': this.shot('confetti', 0.8); this.crowd(0.7, 0.15); break;
      case 'cup': if (me) play(e.kind === 'sandbag' ? 'sandbag' : 'cup', 0.9); break;
      case 'flagpass': this.shot('flag', 0.9); this.crowd(0.8, 0.2); break;
      case 'toss': this.shot('use-snowball', 0.5); this.crowd(0.5); break;
      case 'snow': this.shot('use-snowball', 0.6); this.shot('snow-hit', 0.8, { delay: 0.45 }); break;
      case 'cool': if (me && e.why === 'water') play('cool', 0.6 + 0.4 * e.strength); break;
      case 'overheat': if (me) play('overheat'); break;
      case 'shoal': this.shot('shoal', 0.9, { to: this.world }); break;
      // driving with style, and what it pays for
      case 'swing': { const n = Math.min(10, Math.floor((e.n || 0) / 10)), up = n > this.step; this.step = n; if (me && up && n < 10) this.shot('swing', 0.6, { rate: 2 ** (KEYS[n] / 12) }); } break; // only when the ring passes a tenth
      case 'fahrt': if (me) { this.surge = true; this.step = 0; this.shot('fahrt'); } break;
      case 'fahrtEnd': if (me) { this.surge = false; this.shot('fahrt-end', 0.8); } break;
      case 'trick': if (me) this.shot(`trick-${clamp(e.n || 1, 1, 3)}`, 0.8, { pan: (e.dir || 0) * 0.3 }); break;
      case 'near': if (me) play('near', 0.9, { pan: (e.side || 0) * 0.7 }); break;
      case 'smash': play(CRASH[e.kind] ?? (e.kind ? `smash-${e.kind}` : 'smash'), me ? 0.9 : 0.5); break;
      // greeting, and being greeted
      case 'moin': if (!me) break; if (e.to === 'march') { this.crowd(0.4, 0.3, 'wave-quiet'); break; } this.voice('hello', 0.9, { rate: 0.97 + Math.random() * 0.06 }); // nobody shouts at the protest
        if (e.to === 'kart') this.voice((e.who || 0) % 2 ? 'reply2' : 'reply', 0.8, { delay: 0.6, pan: 0.4, rate: 0.92 + ((e.who || 0) % 5) * 0.04 }); else if (e.to === 'crowd') { this.voice('crowd', 0.9, { delay: 0.6 }); this.crowd(0.35, 0.7); } break;
      case 'gesabbel': if (me) this.voice('grumble', 0.8, { delay: 0.45 }); break;
      case 'moinAll': this.voice('hello'); this.voice('all', 1, { delay: 0.75 }); this.crowd(0.6, 1); this.dip(0.3, 2.2); break;
      case 'note': { const n = clamp(e.n || 0, 0, 7); if (me) this.shot(n < 4 ? 'note-0' : 'note-1', 0.9, { rate: 2 ** ((KEYS[n] - (n < 4 ? 0 : 9)) / 12) }); } break;
      case 'melody': this.shot('melody'); this.dip(0.06, 6 * this.stretch()); break;
      case 'slip': if (me) this.slip = true; break;
      case 'slipEnd': if (me) this.slip = false; break;
      case 'egg': this.shot(e.name); if (e.name === 'trumpet') this.dip(0.3, 5 * this.stretch()); else if (e.name === 'hossa') this.dip(0.35, 1.5); else if (e.name !== 'melody' && e.name !== 'slip') this.shot('egg', 0.8, { delay: 1 }); break;
      case 'icecrack': play(Math.random() < 0.5 ? 'ice-1' : 'ice-2', 1, { rate: 0.85 + Math.random() * 0.3 }); break;
      case 'finish': if (me) this.results(e.place); break;
    }
  }

  // --- continuous sound
  startLoops() {
    if (!this.bank) return;
    const add = (name, to, key = name) => { const s = this.sfx[name]; if (s) this.loops[key] = this.loop(this.bank, to, s[1], undefined, s[0] + this.offset); };
    for (const r of REV) add(r.name, this.motor);
    for (const n of ['tyre', 'slide', 'road', 'snow', 'wet', 'flood', 'wood', 'jet', 'sparks', 'sleighbells', 'shimmer']) add(n, this.tyres);
    add('wind', this.air);
    for (let i = 0; i < 3; i++) {
      const pan = this.ctx.createStereoPanner(); pan.connect(this.air); add('engine-mid', pan, `rival${i}`); this.rivals.push(pan);
    }
  }
  set_(name, gain, rate, tau = 0.05) {
    const l = this.loops[name]; if (!l) return; const t = this.ctx.currentTime;
    if (Math.abs((l.g ?? -1) - gain) > 0.006) { l.g = gain; l.gain.gain.setTargetAtTime(gain, t, tau); }
    if (rate && Math.abs((l.r ?? 0) - rate) > 0.004) { l.r = rate; l.src.playbackRate.setTargetAtTime(rate, t, 0.03); }
  }
  // Move a shared parameter, but only when its target has really changed: idle automation costs phones power.
  glide(key, param, to, tau = 0.08) {
    if (Math.abs((this.now.get(key) ?? NaN) - to) <= Math.abs(to) * 0.01 + 0.002) return;
    this.now.set(key, to); param.setTargetAtTime(to, this.ctx.currentTime, tau);
  }
  // Direction and distance of a kart from the camera
  hear(id) {
    const G = this.G, p = G?.karts[id]?.g.position, m = G?.pic.cam.matrixWorld?.elements; if (!p || !m || !Number.isFinite(p.x + p.y + p.z)) return null;
    const x = p.x - m[12], y = p.y - m[13], z = p.z - m[14], dist = Math.hypot(x, y, z) || 1;
    return { dist, pan: clamp(((x * m[0] + y * m[1] + z * m[2]) / dist) * 0.85, -1, 1), vol: 1 / (1 + (dist / 12) ** 1.6) };
  }
  frame(G, dt) {
    this.G = G; const R = G?.race; if (!this.out || !this.bank || !R || !this.race) return;
    dt = this.gone = (this.gone || 0) + dt; if (dt < 0.03) return; this.gone = 0; // thirty times a second is smooth enough, and half the work for the sound engine
    const k = R.me; if (!Number.isFinite(k.s + k.v + k.slip + dt)) return; // one bad value would silence the engine for good
    const slow = G.slow || 0, v = Math.max(0, k.v), fl = G.T.at(k.s, this.fr || (this.fr = {})).fl, air = k.air && !k.hop, down = !k.air;
    dt = Math.max(0.001, dt);

    // engine: a gearbox sweeps the pitch, free wheels let it race
    let gear = 1; while (v > GEARS[gear] && gear < GEARS.length - 1) gear++;
    const span = (v - GEARS[gear - 1]) / (GEARS[gear] - GEARS[gear - 1]);
    let f = R.state === 'grid' ? 36 + 90 * (k.rev || 0) : lerp(50 + gear * 14, 92 + gear * 19, clamp(span)); if (v < 1 && R.state !== 'grid') f = 36;
    if (air) f *= 1.14; if (k.boost > 0) f *= 1.1; if (k.ice > 0) f = 30; if (this.racer) f *= 1.8; // small open racing cars scream
    this.rev = damp(this.rev, f * (1 - slow * 0.3), 9, dt);
    const load = clamp(0.55 + (v - this.v) / dt / 22 + (k.boost > 0 ? 0.4 : 0) + (R.state === 'grid' ? (k.rev || 0) * 0.4 : 0), 0.15, 1); this.v = v; this.load = damp(this.load || 0.5, load, 6, dt);
    const busy = k.drift || k.boost > 0 || air || this.load > 0.75 || R.state === 'grid'; this.push = damp(this.push, busy ? 1 : 0.4, busy ? 5 : 0.5, dt); // cruising, the engine sinks into the background
    REV.forEach((r, i) => { const d = Math.log2(this.rev / r.f), w = (i === 0 && d < 0) || (i === 2 && d > 0) ? 1 : Math.cos(clamp(Math.abs(d)) * Math.PI / 2); this.set_(r.name, w * lerp(0.24, 0.42, this.load) * this.push * (k.ice > 0 ? 0.3 : 1), clamp(this.rev / r.f, 0.4, this.racer ? 3 : 2.5)); });
    this.glide('motor', this.motor.frequency, lerp(20000, 1000, slow) * lerp(0.12, 1, this.load ** 2), 0.06);

    // tyres and surface
    const sp = clamp(v / 36), dry = trait(this.id).dry || fl & DRY, water = fl & F.FLOOD, wet = fl & F.WET, on = down && !this.under ? sp : 0, sl = clamp(Math.abs(k.slip) * 1.6 + (k.spin > 0 ? 0.8 : 0)) * on * (k.drift || k.spin > 0 ? 1 : 0.35);
    const roll = water ? 'flood' : wet ? 'wet' : dry ? 'road' : 'snow';
    for (const n of ['road', 'snow', 'wet', 'flood']) this.set_(n, (n === roll ? on * 0.38 : 0) + (n === 'snow' && k.off && !dry ? on * 0.35 : 0), 0.75 + sp * 0.5);
    this.set_('tyre', dry ? sl * 0.6 : 0, 0.9 + sp * 0.2); this.set_('slide', dry ? 0 : sl * 0.75, 0.8 + sp * 0.35);
    this.set_('wood', fl & F.BRIDGE && !(fl & F.RAINBOW) ? on * 0.3 : 0, clamp(v / 24, 0.3, 2));
    this.set_('sparks', k.drift && k.driftLv && down ? 0.12 + k.driftLv * 0.1 : 0, 0.85 + (k.driftLv || 0) * 0.15);
    this.set_('jet', k.boost > 0 || k.santa > 0 ? 0.5 : 0, k.santa > 0 ? 1.15 : 1, k.boost > 0 ? 0.04 : 0.2);
    this.set_('wind', this.under ? 0 : clamp((v / 52) ** 2 * 0.5 + (air ? 0.18 : 0) + (k.big ? 0.3 : 0) + Math.abs(k.gust || 0) * 0.25), 0.7 + (v / 50) * 0.6 - slow * 0.25);
    this.set_('sleighbells', k.santa > 0 ? 0.7 : 0, 1.05); this.set_('shimmer', k.star > 0 ? 0.6 : k.shield ? 0.25 : 0, k.shield && !k.star ? 0.75 : 1);

    // the three nearest rivals, with Doppler shift as they pass
    const near = R.karts.filter((q) => q !== k && Math.abs(q.s - k.s) < 60).map((q) => [q, this.hear(q.id)]).filter((a) => a[1]).sort((a, b) => a[1].dist - b[1].dist);
    this.rivals.forEach((p, i) => {
      const [q, h] = near[i] || []; if (!q) { this.set_(`rival${i}`, 0); return; }
      const closing = (q.v - v) * (q.s > k.s ? -1 : 1);
      this.set_(`rival${i}`, 0.5 * h.vol, clamp(((70 + q.v * 2.3 + q.id * 3) / 84) * (340 / (340 - clamp(closing, -60, 60))) * (1 - slow * 0.3), 0.4, 2.4) * (this.racer ? 1.6 : 1)); this.glide(p, p.pan, h.pan, 0.05);
    });

    // item roulette
    if (k.roll > 0 && !this.done) { this.tick = (this.tick || 0) - dt; if (this.tick <= 0) { this.tick = 0.11; this.shot('roll', 0.4, { rate: 1 + (Math.floor(k.roll * 13) % 3) * 0.12 }); } } else this.tick = 0;

    // music: the second layer joins in for boosts, stunts and the last stretch
    if (!this.done) this.setSpecial(k.star > 0 ? 'star' : k.santa > 0 ? 'santa' : this.slip ? 'slip' : null);
    const heat = this.surge || k.big || k.boost > 0 ? 1 : v > 41 || fl & F.STICK ? 0.8 : this.want === 'market' ? 0.65 : k.draft > 0.5 || (near[0] && near[0][1].dist < 11) ? 0.25 : 0;
    this.heat = damp(this.heat, heat, heat > this.heat ? 7 : 0.55, dt); if (this.song?.hot) this.glide('hot', this.song.hot.gain.gain, this.heat, 0.05);
    // a new song arrives in front, then steps back and leaves room; stunts bring it all the way forward again, a boost halfway
    const calm = C.SOUND.calm[this.tunnel || this.at] || 0, now = this.ctx.currentTime, came = this.song && Math.max(this.song.at, this.began || 0), fresh = this.song && now >= came ? clamp(2 - (now - came) / 5) * (1 - calm * 0.4) : 0;
    const lead = Math.max(this.special || this.surge || k.big || fl & F.STICK ? 1 : k.boost > 0 ? 0.4 : 0, fresh); this.lead = damp(this.lead, lead, lead > this.lead ? 2.5 : 0.6, dt);
    this.glide('stage', this.stage.gain, this.done ? 1 : lerp(lerp(0.6, 0.38, calm), 1, this.lead) * (this.under ? 0.7 : 1), 0.2); this.glide('place', this.placeBus.gain, 0.75 * lerp(lerp(1.15, 1.7, calm), 0.7, this.lead), 0.2);
    const cut = this.paused ? 700 : lerp(20000, 750, Math.sqrt(slow)); this.glide('musicCut', this.musicCut.frequency, this.under ? Math.min(cut, 420) : cut); this.glide('air', this.air.frequency, this.under ? 480 : 20000, this.under ? 0.05 : 0.12); this.glide('placeCut', this.placeCut.frequency, cut);

    // tunnels and halls ring
    const m = G.T.marks, bore = k.s > m.gp0 && k.s < m.gp1, inside = !!(fl & F.INDOOR) || (!!C.SOUND.tunnel[this.id] && !!(fl & F.STICK)); this.glide('echo', this.echo.gain, inside ? (this.racer && !bore ? 0.12 : 0.4) : 0, 0.15);
    this.tunnel = inside ? C.SOUND.tunnel[this.id] : ''; const turn = m[C.SOUND.turn[this.id]], past = k.s > turn - (this.past ? 30 : 0); if (past !== this.past) { this.past = past; if (turn) { this.at = places(this.id)[+past]; if (!this.done) this.setSong(songs(this.id)[+past], 2.4, true); } } if (!this.done) this.setMix(this.under ? { under: 1 } : this.places_(G.T, k.s));
  }
  pause(on) {
    this.paused = !!on; if (!this.out) return; const t = this.ctx.currentTime;
    this.world.gain.setTargetAtTime(on ? 0 : 1, t, 0.06); this.musicBus.gain.setTargetAtTime(this.special ? 0 : on ? 0.45 : 1, t, 0.1); this.specialBus.gain.setTargetAtTime(on ? 0.45 : 1, t, 0.1); this.glide('musicCut', this.musicCut.frequency, this.under ? 420 : on ? 700 : 20000, 0.1);
  }
  set(o) {
    const on = () => `${this.vol.music > 0} ${this.vol.sfx > 0}`, was = on(); for (const n of ['music', 'sfx']) if (Number.isFinite(o?.[n])) { this.vol[n] = clamp(o[n]); if (this.out) this[`${n}Vol`].gain.setTargetAtTime(this.vol[n], this.ctx.currentTime, 0.03); }
    this.hold(); if (this.out && this.songs && on() !== was) { for (const [n, b] of this.beds) if (!b) this.beds.delete(n); this.sync(); } // what was silent has yet to be loaded
  }
}

// The effects file starts with a click at 0.1 s. Where it lands shows how far this browser's decoder shifts sound.
function clickAt(b) {
  const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(b.sampleRate * 0.35)); let at = 0;
  for (let i = 1; i < n; i++) if (Math.abs(d[i]) > Math.abs(d[at])) at = i;
  return at / b.sampleRate;
}
// Tiled tunnel: a dense tail that darkens as it fades
function impulse(c) {
  const n = Math.floor(c.sampleRate * 2.2), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let y = 0;
    for (let i = 0; i < n; i++) { const t = i / n; y += (Math.random() * 2 - 1 - y) * lerp(0.75, 0.12, Math.sqrt(t)); d[i] = y * (1 - t) ** 2 * Math.exp(-3.2 * t); }
  }
  return b;
}
