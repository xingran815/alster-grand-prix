// Runs inside the game's page, in place of the game's own loop: the race moves on only when a picture is asked for.
// begin(shot) drives up to the first picture of a shot from shots.js, next() moves on by one picture, jpeg() draws it.
import * as THREE from '/vendor/three.module.min.js';
import { MONTHS } from '/src/content.js';
import { Hud } from '/src/hud.js';
import { SHOTS } from '/tools/film/shots.js';

const V = () => new THREE.Vector3(), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const random = (a) => () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let shot, fps, hud, now = 0, on = false, keep = null, frame = {}, still = null;

// `tall` films in place of `cam` when the picture is upright. The game thinks its own camera is still there; ours is put in its place at the end, before the game decides what is in view.
const chase = G.camera.bind(G), focus = G.pic.focus.bind(G.pic);
G.camera = (dt, cut, real) => {
  const c = G.pic.cam; if (keep) { c.position.copy(keep.p); c.quaternion.copy(keep.q); c.fov = keep.fov; c.near = 0.12; }
  chase(dt, cut, real); keep = null; const film = c.aspect < 1 && shot?.tall || shot?.cam; if (!film) return;
  keep = { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov };
  const me = G.race.me, T = G.T, f = T.at(me.s, frame), o = G.karts[0].g.position, t = Math.max(0, now), a = film({ t, u: clamp(t / shot.dur), me, T, smooth, G }), tall = c.aspect < 1;
  const stick = shot.stick, fw = V().fromArray(f.t), r = V().fromArray(f.r), up = stick ? V().fromArray(f.u) : new THREE.Vector3(0, 1, 0); if (!stick) { fw.y *= shot.slope ?? 1; fw.normalize(); }
  const put = (q) => q[3] === 'road' ? V().fromArray(T.world(q[0], q[1], q[2])) : o.clone().addScaledVector(r, q[0]).addScaledVector(up, q[1]).addScaledVector(fw, q[2]);
  c.position.copy(put(a.p)); c.up.copy(up); c.lookAt(put(a.look || [0, 0.8, 0])); if (a.roll) c.rotateZ(a.roll); c.fov = tall ? 2 * Math.atan(Math.tan(a.fov * Math.PI / 360) * (a.wide ?? 1.32)) * 180 / Math.PI : a.fov; c.updateProjectionMatrix(); c.updateMatrixWorld();
};
{ const m = G.pic.rain.material; m.fragmentShader = m.fragmentShader.replace('(1.-abs(v.x))*(1.-abs(v.y))', 'max(0.,1.-abs(v.x))*max(0.,1.-abs(v.y))'); m.needsUpdate = true; } // smoothed edges reach a little beyond a drop: without this it turns dark there
G.pic.focus = (T, s, secs, all) => focus(T, s, secs, Math.max(all, shot?.sharp ?? 0));

function hudTime(ms) { for (const a of document.getAnimations()) { if (a.playAt === undefined) { a.playAt = 0; a.pause(); } a.playAt += ms; if (a.playAt >= a.effect.getComputedTiming().endTime) a.finish(); else a.currentTime = a.playAt; } }
// Rivals beside the player: [metres ahead, metres to the right], in the order of the drivers.
function pack(list) { const R = G.race, me = R.me; list.forEach(([d, x], i) => { const k = R.karts[i + 1]; if (!k) return; const s = me.s + d; Object.assign(k, { s, x, v: me.v, phi: 0, vy: 0, vyG: 0, air: false, h: 0, big: 0, spin: 0, ice: 0, item: null, y: R.track.at(s, {}).p[1] }); }); }
function step(dt) {
  const me = G.race.me; me.auto = true; if (!shot.items) { me.item = null; me.roll = 0; me.shield = false; } if (shot.act) shot.act(me, now, G, dt); G.hello = 0; // the crowd's "Moin" has a licence of its own
  G.update(dt, { gas: 1, steer: 0 }); if (hud) hud.frame(G, () => film.say('count'), dt); hudTime(dt * 1000); film.heard?.frame(G, dt);
}
G.hooks.length = 0; G.hooks.push((type, d) => {
  if (type === 'ev' && /moin|greeted|gesabbel/.test(d.type)) return; if (type === 'ev' && hud) hud.event(d);
  if (on) film.log.push([+now.toFixed(3), type, d.type || '', d.id ?? '']); film.heard?.on(type, d);
});

// clean: no coins, presents or stars flying past the camera. front: the bare end of the ramp the player leaves from gets a dark face with a lit edge.
let faces = null;
function dress() {
  const T = G.T, I = G.things.inst; for (const k in I) for (const m of I[k]) m.visible = !shot.clean; if (faces) { G.pic.scene.remove(faces); faces = null; } if (!shot.front) return;
  const g = T.gaps.find((g) => g.s1 > G.race.me.s), f = T.at(g.s0 - 1, {}), q = document.createElement('canvas').getContext('2d'), w = f.hw * 2 + 1.4, at = (up, back) => V().fromArray(f.p).addScaledVector(V().fromArray(f.t), back).add(V().set(0, up, 0));
  q.canvas.width = 256; q.canvas.height = 256; const d = q.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, '#10131c'); d.addColorStop(1, '#04060a'); q.fillStyle = d; q.fillRect(0, 0, 256, 256); q.fillStyle = '#1b2130'; for (let i = 0; i < 9; i++) q.fillRect(i * 31, 0, 3, 256); for (let i = 0; i < 48; i++) { q.fillStyle = (i + (i / 24 | 0)) % 2 ? '#0c0d10' : '#e8e4da'; q.fillRect(i % 24 * 10.7, (i / 24 | 0) * 11, 10.7, 11); }
  faces = new THREE.Group(); const tex = new THREE.CanvasTexture(q.canvas); tex.colorSpace = THREE.SRGBColorSpace; const face = new THREE.Mesh(new THREE.PlaneGeometry(w, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })), edge = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: new THREE.Color(shot.front).multiplyScalar(2.5) }));
  face.position.copy(at(-8, 0.5)); edge.position.copy(at(0, 0.5)); for (const m of [face, edge]) { m.lookAt(m.position.clone().sub(V().set(f.t[0], 0, f.t[2]))); faces.add(m); }
  const e = T.at(g.s1, {}), far = new THREE.Mesh(new THREE.PlaneGeometry(e.hw * 2, 40), new THREE.MeshBasicMaterial({ color: 0x07080d })); far.position.fromArray(e.p).addScaledVector(V().fromArray(e.t), -0.12).y -= 21.5; far.lookAt(far.position.clone().sub(V().set(e.t[0], 0, e.t[2]))); faces.add(far); // and hides the bare pillar on the far side
  G.pic.scene.add(faces);
}

const sheet = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { alpha: false }); c.imageSmoothingQuality = 'high'; return c; };

window.film = {
  SHOTS, log: [], heard: null, say(what) { film.heard?.ui(what); },
  begin(id, rate, lead = 0) {
    shot = SHOTS[id]; if (!shot) throw new Error(`no shot ${id}`); fps = rate; on = false; keep = null; Math.random = random(shot.seed || 7); film.log = []; now = -(shot.pre ?? 1);
    const month = MONTHS.findIndex((m) => m.id === shot.month); G.screen = 'race'; document.body.dataset.screen = shot.hud ? 'race' : 'film'; G.lookBack = false; G.pic.fx.drops = 0; G.pic.fx.speed = 0; G.pic.flash = 0;
    G.start({ month, at: shot.at, driver: shot.driver || 0, level: 'normal', seed: shot.seed || 3 }); if (shot.clock) G.race.clock = shot.clock;
    if (innerWidth < innerHeight && shot.tall || shot.cam) Object.defineProperty(G.leap, 'k', { get: () => 0, set() {} }); // over the Elbe and the Alster the game would put its own camera back
    if (shot.hud) { hud = film.hud ||= new Hud(); hud.found = new Set(); hud.veteran = true; hud.start(G); } else hud = null;
    let packed = !shot.pack; while (now < -lead - 1e-6) { if (!packed && now >= -shot.pack[0]) { pack(shot.pack[1]); packed = true; } step(1 / 60); now += 1 / 60; }
    dress(); if (!lead) now = 0; on = true; return film.state();
  },
  state() { const m = G.race.me, i = G.T.sectionAt(m.s); return `${MONTHS[i].id} ${(m.s - G.T.sections[i].s0).toFixed(0)} m, x ${m.x.toFixed(1)}, ${(m.v * 3.6).toFixed(0)} km/h${m.air ? ', air' : ''}`; },
  next() { const dt = (shot.speed?.(now) ?? 1) / fps; step(dt); now += 1 / fps; },
  // The sounds of a shot without music, as the game makes them: `lead` seconds before the first picture and `tail` after the last.
  async sound(id, lead = 0.8, tail = 1) {
    const { GameAudio } = await import('/src/audio.js'), secs = lead + SHOTS[id].dur + tail, ctx = new OfflineAudioContext(2, Math.ceil(48000 * secs), 48000), A = new GameAudio('/audio/', ctx);
    A.set({ music: 0, sfx: 1 }); await A.unlock(); film.begin(id, 60, lead); await A.preload(G.sec); A.tidy = () => {}; A.month(G.sec); A.sec = G.sec; film.heard = { frame: (g, dt) => A.frame(g, dt), on: (type, d) => A.on(type, d), ui: (k) => A.ui(k) };
    A.on('month', { i: G.sec }); A.on('card', { i: G.sec, k: G.card });
    const tick = (t) => ctx.suspend(t).then(async () => { film.next(); await new Promise((r) => setTimeout(r)); if (t + 1 / 60 < secs - 0.01) tick(t + 1 / 60); ctx.resume(); }); tick(0.01);
    const b = await ctx.startRendering(); film.heard = null; const l = b.getChannelData(0), r = b.getChannelData(1), pcm = new Float32Array(l.length * 2); for (let i = 0; i < l.length; i++) { pcm[2 * i] = l[i]; pcm[2 * i + 1] = r[i]; }
    const out = []; for (let i = 0; i < pcm.length; i += 600000) out.push(await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(new Blob([pcm.slice(i, i + 600000)])); })); return out;
  },
  // Pictures as compressed video: record() begins, more(n) draws the next n and hands over what is ready.
  record(id, { w, h, fps, bitrate, frames }) {
    film.begin(id, fps); const c = film.small = sheet(w, h), chunks = []; let failed;
    const enc = new VideoEncoder({ output: (k) => { const b = new Uint8Array(k.byteLength); k.copyTo(b); chunks.push(b); }, error: (e) => { failed = e; } });
    enc.configure({ codec: 'avc1.640033', width: w, height: h, framerate: fps, bitrate, latencyMode: 'quality', avc: { format: 'annexb' } });
    film.reel = { enc, c, chunks, i: 0, n: frames || Math.round(shot.dur * fps), fps, failed: () => failed }; return film.reel.n;
  },
  async more(count) {
    const r = film.reel, view = document.getElementById('view');
    for (let k = 0; k < count && r.i < r.n; k++, r.i++) {
      if (r.i) film.next(); film.draw(); r.c.drawImage(view, 0, 0, r.c.canvas.width, r.c.canvas.height);
      const f = new VideoFrame(r.c.canvas, { timestamp: Math.round(r.i * 1e6 / r.fps), duration: Math.round(1e6 / r.fps) }); r.enc.encode(f, { keyFrame: r.i % r.fps === 0 }); f.close();
      while (r.enc.encodeQueueSize > 4) await new Promise((ok) => setTimeout(ok, 5)); if (r.failed()) throw r.failed();
    }
    const done = r.i >= r.n; if (done) { await r.enc.flush(); r.enc.close(); }
    const url = await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(new Blob(r.chunks.splice(0))); }); return { data: url.slice(url.indexOf(',') + 1), done };
  },
  draw() { const f = G.pic.fx, v = f.speed; f.speed *= shot.blur ?? 1; G.render(); f.speed = v; },
  jpeg(q = 0.95) { film.draw(); return document.getElementById('view').toDataURL('image/jpeg', q).slice(23); },
};
