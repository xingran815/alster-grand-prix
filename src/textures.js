// Every texture is painted in code at load time, so the game ships no image files.
import * as THREE from '../vendor/three.module.min.js';
import { rng, clamp } from './util.js';

const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let ANISO = 4;
export const setAniso = (n) => { ANISO = n; };
function tex(c, { srgb = true, repeat = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = ANISO; return t;
}
// Height canvas (grey) to tangent-space normal map.
function normalFrom(c, strength = 2) {
  const w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h).data;
  const o = canvas(w, h), g = o.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) {
    const yu = ((y + h - 1) % h) * w, yd = ((y + 1) % h) * w, yy = y * w;
    for (let x = 0; x < w; x++) {
      const l = src[(yy + ((x + w - 1) % w)) * 4], r = src[(yy + ((x + 1) % w)) * 4], u = src[(yu + x) * 4], b = src[(yd + x) * 4];
      const nx = ((l - r) / 255) * strength, ny = ((b - u) / 255) * strength, il = 1 / Math.sqrt(nx * nx + ny * ny + 1), i = (yy + x) * 4;
      d[i] = (nx * il * 0.5 + 0.5) * 255; d[i + 1] = (ny * il * 0.5 + 0.5) * 255; d[i + 2] = (il * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0); return o;
}
// Tileable value noise, returned as a Float32Array in 0..1.
export function noiseField(n, base, oct, seed) {
  const out = new Float32Array(n * n); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) {
    const c = base << o, r = rng(seed + o * 77), g = new Float32Array(c * c); for (let i = 0; i < g.length; i++) g[i] = r();
    for (let y = 0; y < n; y++) {
      const fy = (y / n) * c, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = y0 * c, b = ((y0 + 1) % c) * c;
      for (let x = 0; x < n; x++) {
        const fx = (x / n) * c, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % c;
        const p = g[a + x0] + (g[a + x1] - g[a + x0]) * sx, q = g[b + x0] + (g[b + x1] - g[b + x0]) * sx;
        out[y * n + x] += (p + (q - p) * sy) * amp;
      }
    }
    sum += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
function paint(n, fn) {
  const c = canvas(n), g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data;
  for (let i = 0; i < n * n; i++) { const v = fn(i % n, (i / n) | 0, i); d[i * 4] = v[0]; d[i * 4 + 1] = v[1]; d[i * 4 + 2] = v[2]; d[i * 4 + 3] = v[3] ?? 255; }
  g.putImageData(im, 0, 0); return c;
}

// ---- noise: r = soft, g = fine, b = streaky, a = 1
export function noiseTexture() {
  const n = 256, a = noiseField(n, 4, 5, 1), b = noiseField(n, 16, 4, 9), c = noiseField(n, 8, 3, 5);
  return tex(paint(n, (x, y, i) => [a[i] * 255, b[i] * 255, c[i] * 255]), { srgb: false });
}
export function asphalt() {
  const n = 512, a = noiseField(n, 6, 5, 3), r = rng(4);
  const speck = new Float32Array(n * n); for (let i = 0; i < speck.length; i++) speck[i] = r();
  const col = paint(n, (x, y, i) => { const v = 52 + a[i] * 34 + (speck[i] > 0.93 ? 34 : speck[i] < 0.1 ? -16 : 0); return [v, v * 1.0, v * 1.04]; });
  const g = col.getContext('2d'); g.strokeStyle = 'rgba(12,12,14,.75)'; g.lineWidth = 1.6;
  for (let k = 0; k < 7; k++) { let x = r() * n, y = r() * n; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 12; j++) { x += (r() - 0.5) * 50; y += (r() - 0.3) * 30; g.lineTo(x, y); } g.stroke(); }
  const hgt = paint(n, (x, y, i) => { const v = 110 + a[i] * 60 + speck[i] * 66; return [v, v, v]; });
  return { map: tex(col), normal: tex(normalFrom(hgt, 1.5), { srgb: false }) };
}
export function cobble() {
  const n = 512, c = canvas(n), h = canvas(n), g = c.getContext('2d'), k = h.getContext('2d'), r = rng(11);
  g.fillStyle = '#23211f'; g.fillRect(0, 0, n, n); k.fillStyle = '#000'; k.fillRect(0, 0, n, n);
  const N = 12, s = n / N;
  for (let y = 0; y < N; y++) for (let x = -1; x <= N; x++) {
    const px = x * s + (y % 2) * s * 0.5 + (r() - 0.5) * 3, py = y * s + (r() - 0.5) * 3, v = 74 + r() * 44, w = s - 5 - r() * 3, hh = s - 5 - r() * 3;
    for (const ox of [0, x < 0 ? n : 0]) {
      g.fillStyle = `rgb(${v},${v * 0.95},${v * 0.9})`; g.beginPath(); g.roundRect(px + 2 + ox, py + 2, w, hh, 9); g.fill();
      const gr = k.createRadialGradient(px + s / 2 + ox, py + s / 2, 2, px + s / 2 + ox, py + s / 2, s * 0.66); gr.addColorStop(0, '#fff'); gr.addColorStop(0.6, '#c8c8c8'); gr.addColorStop(1, '#333');
      k.fillStyle = gr; k.beginPath(); k.roundRect(px + 2 + ox, py + 2, w, hh, 9); k.fill();
    }
  }
  return { map: tex(c), normal: tex(normalFrom(h, 3), { srgb: false }) };
}
export function snowNormal() {
  const n = 256, a = noiseField(n, 5, 6, 21), h = paint(n, (x, y, i) => { const v = a[i] * 255; return [v, v, v]; });
  return tex(normalFrom(h, 4), { srgb: false });
}

// ---- facades. One tile is 4 bays x 4 floors (14 m x 14 m).
export function facade(kind, size) {
  const n = size, C = canvas(n), E = canvas(n), H = canvas(n), g = C.getContext('2d'), e = E.getContext('2d'), h = H.getContext('2d'), r = rng(kind.length * 97 + kind.charCodeAt(0) * 13);
  const all = (fn) => { fn(g, 0); fn(h, 2); };
  e.fillStyle = '#000'; e.fillRect(0, 0, n, n);
  const B = n / 4, U = n / 1024;
  const base = { brick: '#7c3a2c', old: '#d9d4c8', plain: '#c9c0b2', glass: '#5b6b78', kontor: '#5d3a33' }[kind];
  g.fillStyle = base; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
  if (kind === 'brick' || kind === 'kontor') {
    const bh = 8 * U * 2, bw = 26 * U * 2;
    for (let y = 0, q = 0; y < n; y += bh, q++) for (let x = -(q % 2) * bw * 0.5; x < n; x += bw) {
      const v = 0.72 + r() * 0.5; g.fillStyle = kind === 'brick' ? `rgb(${126 * v},${56 * v},${42 * v})` : `rgb(${94 * v},${56 * v},${50 * v})`;
      g.fillRect(x + 1, y + 1, bw - 2 * U - 1, bh - 2 * U - 1); h.fillStyle = '#9a9a9a'; h.fillRect(x + 1, y + 1, bw - 2, bh - 2);
    }
  } else {
    const a = noiseField(128, 8, 4, 33), im = document.createElement('canvas'); im.width = im.height = 128; const q = im.getContext('2d'), d = q.createImageData(128, 128);
    for (let i = 0; i < a.length; i++) { d.data[i * 4 + 3] = clamp((a[i] - 0.42) * 260, 0, 70); } q.putImageData(d, 0, 0); g.drawImage(im, 0, 0, n, n);
  }
  const lit = ['#ffb45a', '#ffc77a', '#ffd9a0', '#ff9a3c', '#ffe7c4'];
  for (let fy = 0; fy < 4; fy++) {
    // string course between floors, with a line of snow on it
    if (kind !== 'glass') { const y = fy * B; g.fillStyle = kind === 'brick' ? '#8d4a38' : kind === 'kontor' ? '#74493f' : '#ebe7dd'; g.fillRect(0, y, n, 15 * U); g.fillStyle = '#eef4fb'; g.fillRect(0, y - 1, n, 6 * U); h.fillStyle = '#e0e0e0'; h.fillRect(0, y, n, 15 * U); }
    for (let bx = 0; bx < 4; bx++) {
      const x = bx * B, y = fy * B, on = r() < 0.52, col = r.pick(lit);
      let wx, wy, ww, wh;
      if (kind === 'glass') { wx = x + 5 * U; wy = y + 26 * U; ww = B - 10 * U; wh = B - 40 * U; }
      else if (kind === 'brick') { wx = x + 66 * U; wy = y + 58 * U; ww = 124 * U; wh = 158 * U; }
      else if (kind === 'kontor') { wx = x + 40 * U; wy = y + 50 * U; ww = 176 * U; wh = 158 * U; }
      else { wx = x + 70 * U; wy = y + 52 * U; ww = 116 * U; wh = 168 * U; }
      const shape = (c, p = 0) => { c.beginPath(); if (kind === 'brick') { c.moveTo(wx - p, wy + wh + p); c.lineTo(wx - p, wy + ww * 0.3); c.quadraticCurveTo(wx + ww / 2, wy - ww * 0.28 - p, wx + ww + p, wy + ww * 0.3); c.lineTo(wx + ww + p, wy + wh + p); } else c.rect(wx - p, wy - p, ww + 2 * p, wh + 2 * p); c.fill(); };
      // surround
      g.fillStyle = kind === 'brick' ? '#a35a42' : kind === 'glass' ? '#2c353d' : kind === 'kontor' ? '#8a5a4b' : '#f4f1e9'; h.fillStyle = '#cfcfcf'; shape(g, 11 * U); shape(h, 11 * U);
      if (kind === 'old') { all((c, i) => { c.fillStyle = i ? '#f0f0f0' : '#f7f4ec'; c.fillRect(wx - 20 * U, wy - 26 * U, ww + 40 * U, 13 * U); }); g.fillStyle = '#eef4fb'; g.fillRect(wx - 20 * U, wy - 31 * U, ww + 40 * U, 6 * U); }
      h.fillStyle = '#101010'; shape(h);
      const gg = g.createLinearGradient(0, wy, 0, wy + wh); gg.addColorStop(0, '#33465a'); gg.addColorStop(0.5, '#1a2733'); gg.addColorStop(1, '#101820'); g.fillStyle = gg; shape(g);
      if (on) {
        const eg = e.createRadialGradient(wx + ww / 2, wy + wh * 0.35, 4, wx + ww / 2, wy + wh * 0.5, wh * 0.85); eg.addColorStop(0, col); eg.addColorStop(1, '#5c2c0c'); e.fillStyle = eg; shape(e);
        g.fillStyle = 'rgba(255,190,110,.35)'; shape(g);
        // curtains, or a Schwibbogen candle arch, or a paper star
        const q = r();
        if (q < 0.33) { e.strokeStyle = '#fff3d6'; e.lineWidth = 5 * U; e.beginPath(); e.arc(wx + ww / 2, wy + wh * 0.92, ww * 0.34, Math.PI, 0); e.stroke(); e.fillStyle = '#fff'; for (let k = 0; k <= 6; k++) { const a = Math.PI + (k / 6) * Math.PI; e.beginPath(); e.arc(wx + ww / 2 + Math.cos(a) * ww * 0.34, wy + wh * 0.92 + Math.sin(a) * ww * 0.34, 5 * U, 0, 7); e.fill(); } }
        else if (q < 0.55) { e.fillStyle = q < 0.45 ? '#ff5a2a' : '#fff0b8'; e.beginPath(); for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.2832, R = (k % 2 ? 13 : 34) * U; e.lineTo(wx + ww / 2 + Math.cos(a) * R, wy + wh * 0.42 + Math.sin(a) * R); } e.fill(); }
        else { e.fillStyle = 'rgba(30,8,2,.55)'; e.fillRect(wx, wy, ww * 0.18, wh); e.fillRect(wx + ww * 0.82, wy, ww * 0.18, wh); if (r() < 0.4) { e.fillStyle = 'rgba(20,6,2,.8)'; e.beginPath(); e.arc(wx + ww * 0.6, wy + wh * 0.55, 13 * U, 0, 7); e.fill(); e.fillRect(wx + ww * 0.6 - 20 * U, wy + wh * 0.62, 40 * U, wh * 0.4); } }
      }
      // glazing bars
      const bars = (c, s) => { c.fillStyle = s; const vb = kind === 'brick' ? 3 : kind === 'kontor' ? 4 : kind === 'glass' ? 2 : 2, hb = kind === 'brick' ? 4 : 2; for (let k = 1; k < vb; k++) c.fillRect(wx + (ww * k) / vb - 2.5 * U, wy + (kind === 'brick' ? 6 * U : 0), 5 * U, wh); for (let k = 1; k < hb; k++) c.fillRect(wx, wy + wh * (hb === 2 ? 0.36 : k / hb) - 2.5 * U, ww, 5 * U); };
      bars(g, kind === 'glass' || kind === 'kontor' ? '#20272e' : '#e9ecee'); bars(e, '#120802'); bars(h, '#808080');
      if (kind !== 'glass') { all((c, i) => { c.fillStyle = i ? '#fff' : '#d8d4ca'; c.fillRect(wx - 14 * U, wy + wh, ww + 28 * U, 11 * U); }); g.fillStyle = '#f5f9ff'; g.fillRect(wx - 14 * U, wy + wh - 5 * U, ww + 28 * U, 8 * U); }
    }
  }
  return { map: tex(C), emissiveMap: tex(E), normalMap: tex(normalFrom(H, 2.2), { srgb: false }) };
}
// Shop fronts: 14 m x 4.4 m, warm windows, garlands, doors.
export function shops(size) {
  const w = size * 2, hh = size / 2, C = canvas(w, hh), E = canvas(w, hh), g = C.getContext('2d'), e = E.getContext('2d'), r = rng(77);
  g.fillStyle = '#4b4742'; g.fillRect(0, 0, w, hh); e.fillStyle = '#000'; e.fillRect(0, 0, w, hh);
  const names = ['BÄCKEREI', 'KONTOR', 'TEE & TIDE', 'BUCHLADEN', 'FISCHBUDE', 'KAFFEE', 'SPIELZEUG', 'BLUMEN'], N = 8, B = w / N, F = hh;
  for (let i = 0; i < N; i++) {
    const x = i * B, tint = r.pick(['#3b2a22', '#22342e', '#1f2b3d', '#4a1f22', '#38342f']);
    g.fillStyle = tint; g.fillRect(x, 0, B, F); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, 0, B * 0.03, F);
    e.fillStyle = '#ffdca0'; e.font = `600 ${F * 0.11}px Georgia, serif`; e.textAlign = 'center'; const nw = e.measureText(names[i]).width; if (nw > B * 0.8) e.font = `600 ${(F * 0.11 * B * 0.8) / nw}px Georgia, serif`; e.fillText(names[i], x + B / 2, F * 0.165);
    g.fillStyle = '#ffe9c0'; g.font = e.font; g.textAlign = 'center'; g.fillText(names[i], x + B / 2, F * 0.165);
    const door = i % 3 === 1, wx = x + B * 0.07, ww = B * (door ? 0.52 : 0.86), wy = F * 0.27, wh = F * 0.56;
    const gl = e.createLinearGradient(0, wy, 0, wy + wh); gl.addColorStop(0, '#ffd58a'); gl.addColorStop(0.6, '#d98a3c'); gl.addColorStop(1, '#6e3210'); e.fillStyle = gl; e.fillRect(wx, wy, ww, wh); g.fillStyle = '#9b6a3b'; g.fillRect(wx, wy, ww, wh);
    for (let k = 0; k < 9; k++) { const c = r.pick(['#7a2a10', '#2d0e05', '#ffefc8', '#c33a22', '#2f6b45', '#ffc04a']), s = F * (0.05 + r() * 0.09); e.fillStyle = c; e.beginPath(); const px = wx + s + r() * (ww - 2 * s), py = wy + wh - s; r() < 0.5 ? e.arc(px, py, s, 0, 7) : e.rect(px - s / 2, py - s, s, s * 2); e.fill(); }
    if (door) { e.fillStyle = '#b8702c'; e.fillRect(x + B * 0.66, wy, B * 0.25, F * 0.68); g.fillStyle = '#7d5126'; g.fillRect(x + B * 0.66, wy, B * 0.25, F * 0.68); }
    g.strokeStyle = e.strokeStyle = '#1a120c'; g.lineWidth = e.lineWidth = F * 0.018; for (let k = 0; k <= 3; k++) { const px = wx + (ww * k) / 3; for (const c of [g, e]) { c.beginPath(); c.moveTo(px, wy); c.lineTo(px, wy + wh); c.stroke(); } }
    // garland
    g.strokeStyle = '#1f4a2c'; g.lineWidth = F * 0.05; g.beginPath(); g.moveTo(x, F * 0.21); g.quadraticCurveTo(x + B / 2, F * 0.33, x + B, F * 0.21); g.stroke();
    for (let k = 0; k <= 12; k++) { const t = k / 12, px = x + B * t, py = F * 0.21 + F * 0.12 * 4 * t * (1 - t) * 0.5; e.fillStyle = k % 3 ? '#fff1c4' : '#ff5a3a'; e.beginPath(); e.arc(px, py, F * 0.012, 0, 7); e.fill(); }
    g.fillStyle = '#eef4fb'; g.fillRect(x, 0, B, F * 0.03);
  }
  return { map: tex(C), emissiveMap: tex(E) };
}

// ---- text and signs
export function textCanvas(lines, { w = 1024, h = 256, bg = null, fg = '#fff', font = '800 {s}px "Arial Narrow", Arial, sans-serif', size, border, pad = 0.08, align = 'center' } = {}) {
  const c = canvas(w, h), g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  if (border) { g.strokeStyle = border; g.lineWidth = h * 0.04; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); }
  const L = [].concat(lines), lh = (h * (1 - 2 * pad)) / L.length; g.textAlign = align; g.textBaseline = 'middle';
  L.forEach((t, i) => {
    const o = typeof t === 'string' ? { t } : t; let s = size || lh * 0.86 * (o.k || 1);
    g.font = (o.font || font).replace('{s}', s); const m = g.measureText(o.t).width, max = w * (1 - 2 * pad); if (m > max) g.font = (o.font || font).replace('{s}', (s * max) / m);
    g.fillStyle = o.fg || fg; g.fillText(o.t, align === 'center' ? w / 2 : w * pad, h * pad + lh * (i + 0.5));
  });
  return c;
}
export const textTexture = (lines, o) => tex(textCanvas(lines, o), { repeat: false });
export const canvasTexture = (c, o) => tex(c, { repeat: false, ...o });
export function atlas(list, cols, cw, ch, draw) {
  const rows = Math.ceil(list.length / cols), c = canvas(cols * cw, rows * ch), g = c.getContext('2d');
  list.forEach((it, i) => { g.save(); g.translate((i % cols) * cw, Math.floor(i / cols) * ch); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); draw(g, it, cw, ch, i); g.restore(); });
  const t = tex(c, { repeat: false }); return { t, cols, rows, n: list.length };
}
export function glowSprite() {
  const c = canvas(128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.12, 'rgba(255,255,255,.75)'); q.addColorStop(0.35, 'rgba(255,255,255,.18)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 128, 128); return tex(c, { srgb: false, repeat: false });
}
export function puffSprite() {
  const n = 128, a = noiseField(n, 4, 4, 44);
  return tex(paint(n, (x, y, i) => { const d = Math.hypot(x - 64, y - 64) / 64, v = clamp((1 - d) * 1.6 - (1 - a[i]) * 0.9); return [255, 255, 255, v * 255]; }), { srgb: false, repeat: false });
}
// The city's silhouette, for far horizons: churches, television tower, Elbphilharmonie, cranes.
export function skyline() {
  const w = 2048, h = 256, c = canvas(w, h), g = c.getContext('2d'), r = rng(5); g.fillStyle = '#fff';
  const gy = h - 10;
  let x = 0; while (x < w) { const bw = 18 + r() * 44, bh = 26 + r() * 42; g.fillRect(x, gy - bh, bw + 1, bh + 12); if (r() < 0.35) { g.beginPath(); g.moveTo(x, gy - bh); g.lineTo(x + bw / 2, gy - bh - 14); g.lineTo(x + bw, gy - bh); g.fill(); } x += bw; }
  const spire = (sx, tw, th, sh) => { g.fillRect(sx - tw / 2, gy - th, tw, th); g.beginPath(); g.moveTo(sx - tw / 2 - 2, gy - th); g.lineTo(sx, gy - th - sh); g.lineTo(sx + tw / 2 + 2, gy - th); g.fill(); };
  spire(250, 18, 70, 105); spire(420, 16, 74, 88); spire(660, 15, 66, 110); spire(905, 14, 78, 130); spire(1130, 20, 88, 60);
  g.fillRect(1124, gy - 176, 12, 90); // St. Michaelis lantern
  g.beginPath(); g.ellipse(1130, gy - 128, 18, 9, 0, 0, 7); g.fill();
  spire(1000, 22, 84, 66); g.fillRect(940, gy - 70, 120, 70); // Rathaus
  g.fillRect(1445, gy - 205, 6, 205); g.beginPath(); g.ellipse(1448, gy - 138, 21, 8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(1448, gy - 122, 13, 5, 0, 0, 7); g.fill(); // television tower
  g.beginPath(); g.moveTo(1640, gy); g.lineTo(1640, gy - 104); g.quadraticCurveTo(1662, gy - 72, 1684, gy - 92); g.quadraticCurveTo(1712, gy - 66, 1738, gy - 86); g.quadraticCurveTo(1754, gy - 70, 1768, gy - 78); g.lineTo(1768, gy); g.fill(); // Elbphilharmonie
  g.strokeStyle = '#fff'; g.lineWidth = 4; for (const cx of [1850, 1910, 1975]) { g.beginPath(); g.moveTo(cx - 12, gy); g.lineTo(cx - 8, gy - 92); g.moveTo(cx + 12, gy); g.lineTo(cx + 8, gy - 92); g.moveTo(cx - 52, gy - 88); g.lineTo(cx + 28, gy - 88); g.moveTo(cx, gy - 122); g.lineTo(cx - 48, gy - 88); g.moveTo(cx, gy - 122); g.lineTo(cx, gy - 88); g.stroke(); }
  // windows, cut into the alpha as small lights read by the shader from the green channel
  const im = g.getImageData(0, 0, w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const i = (y * w + q) * 4; if (d[i + 3] > 100) { const cell = ((q >> 2) * 73856093) ^ ((y >> 2) * 19349663), on = q % 4 < 2 && y % 4 < 2 && ((cell >>> 3) % 100) < 13; d[i] = on ? 255 : 0; d[i + 1] = 255; } }
  g.putImageData(im, 0, 0); return tex(c, { srgb: false });
}
