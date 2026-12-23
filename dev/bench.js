// Times single pictures on the real device: import('/dev/bench.js').then((m) => m.bench(G)).then(JSON.stringify). Milliseconds, the median of n.
const wait = () => new Promise((r) => setTimeout(r, 0));
export async function bench(G, places = ['apr 300', 'nov 600', 'sep 100'], n = 24) {
  window.requestAnimationFrame = () => 0; G.hooks = []; const P = G.pic, gl = P.r.getContext(), px = new Uint8Array(4), out = {}; await wait();
  const time = async (fn) => { const t = []; for (let i = 0; i < n; i++) { const a = performance.now(); fn(); const b = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push([b - a, performance.now() - a]); if (i % 6 === 5) await wait(); } const mid = (k) => Math.round(t.slice(4).map((x) => x[k]).sort((x, y) => x - y)[(n - 4) >> 1] * 10) / 10; return [mid(0), mid(1)]; }; // [script, all]
  for (const place of places) {
    const [id, at] = place.split(' '), T = G.T, sec = T.sections.find((s) => s.id === id); G.start({ month: T.sections.indexOf(sec), at: +at, driver: 0, seed: 3, assist: 0.6 }); G.race.me.auto = true; for (let i = 0; i < 60; i++) G.update(1 / 30, {}); G.pic.fx.white = 0;
    const o = out[place] = { size: `${P.W}x${P.H} q${P.q}` }, all = () => G.render(), scene = P.scene, on = G.world.on.map((i) => G.world.sec[i]);
    const hide = async (name, f) => { const l = []; scene.traverse((x) => { if (x.visible && f(x)) { x.visible = false; l.push(x); } }); o[name] = await time(all); for (const x of l) x.visible = true; };
    o.all = await time(all); o.again = await time(all); const t = o.triangles = P.r.info.render.triangles; o.calls = P.r.info.render.calls;
    await hide('no crowd', (x) => x.name.startsWith('crowd')); await hide('no far people', (x) => x.name === 'crowdfar' || x.name === 'tiers'); await hide('no houses', (x) => x.name === 'houses'); await hide('no props', (x) => x.isInstancedMesh && x.name.includes('.')); await hide('no shapes', (x) => x.userData.cell); await hide('no see-through', (x) => x.isMesh && x.material?.transparent); await hide('no karts', (x) => G.karts.some((k) => k.g === x)); await hide('no road or water', (x) => on.some((c) => c.road === x || c.waterMesh === x)); await hide('nothing', (x) => x !== scene && !x.isLight);
    const set = async (name, obj, k, v) => { const w = obj[k]; obj[k] = v; if (name) o[name] = await time(all); return () => { obj[k] = w; }; };
    (await set('no reflection', P, 'mirror', () => {}))(); const S = P.sun.shadow; if (P.q) { (await set('shadows not redrawn', S, 'autoUpdate', false))(); const m = S.map; (await set('no shadows', P.sun, 'castShadow', false))(); S.map = m; }
    const pass = P.pass, skip = async (name, ms) => { P.pass = function (m, r) { if (!ms.includes(m)) pass.call(this, m, r); }; o[name] = await time(all); P.pass = pass; }; if (P.ao) { await skip('no ambient shade', [P.mAo]); await skip('no focus', [P.mFo, P.mFb]); } await skip('no glow', [P.mDown, P.mUp]); await skip('only the scene', [P.mAo, P.mFo, P.mFb, P.mDown, P.mUp, P.mOut]);
    const scale = P.scale; for (const k of [0.7, 0.5]) { P.scale = scale * k; P.resize(); o[`size x ${k}`] = await time(all); } P.scale = scale; P.resize();
    if (P.rt.samples) for (const s of [0, 2]) { P.rt.dispose(); const w = P.rt.samples; P.rt.samples = s; o[`${s} samples`] = await time(all); P.rt.dispose(); P.rt.samples = w; }
    o.end = await time(all); o.triangles = t;
  }
  return out;
}
