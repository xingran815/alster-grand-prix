// Performance check: measures a race while it is switched on in the menu and puts the result on one screen. Nothing is kept or sent.
const $ = (id) => document.getElementById(id), mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1), row = (tag, cells) => { const r = document.createElement('tr'); for (const c of cells) { const e = document.createElement(tag); e.textContent = c; r.append(e); } return r; };

export class Check {
  constructor() { this.on = false; this.clear(); }
  clear() { this.parts = []; }
  // One picture: which stretch, milliseconds since the last one, milliseconds of our own work, pixels.
  add(i, ms, work, w, h) { if (!this.on || ms > 2000) return; const p = this.parts[i] ||= { ms: [], work: [], size: '' }; p.ms.push(ms); p.work.push(work); p.size = `${w} × ${h}`; }
  show(names, pic) {
    const l = this.parts.map((p, i) => { const t = [...p.ms].sort((a, b) => b - a); return { name: names[i], fps: 1000 / mean(p.ms), worst: t[0], long: p.ms.filter((m) => m > 50).length, work: mean(p.work), size: p.size, n: p.ms.length }; }).filter((p) => p && p.n > 20), all = this.parts.flatMap((p) => p.ms);
    const slow = new Set([...l].sort((a, b) => a.fps - b.fps).slice(0, 3)), body = $('check-body'); body.textContent = ''; $('check-head').textContent = all.length ? `${Math.round(1000 / mean(all))} pictures a second on average` : 'Drive a little first, then look here again';
    if (all.length) { const t = document.createElement('table'); t.append(row('th', ['Stretch', 'Per second', 'Longest wait', 'Hitches', 'Work', 'Pixels'])); for (const p of l) { const r = row('td', [p.name, Math.round(p.fps), `${Math.round(p.worst)} ms`, p.long, `${p.work.toFixed(1)} ms`, p.size]); r.classList.toggle('slow', slow.has(p)); t.append(r); } body.append(t); }
    const gl = pic.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); $('check-foot').textContent = `Screen ${innerWidth} × ${innerHeight} at ${devicePixelRatio}, quality ${pic.q}, ${x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'graphics unknown'}. The three slowest stretches are marked.`;
  }
}
