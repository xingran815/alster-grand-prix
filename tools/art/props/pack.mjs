// Packs raw models into one file: shared vertices, levels of detail, small number formats, meshopt compression.
// node pack.mjs out.bin name[:tris0,tris1,...] ...   per group override: name.group=t0,t1
import fs from 'fs'; import zlib from 'zlib'; import { MeshoptEncoder as E, MeshoptSimplifier as S } from '/home/user/pw/npm/package/index.js';
await E.ready; await S.ready; S.useExperimentalFeatures = true;
const RAW = process.env.PROPS_RAW || '/home/user/pw/raw'; const [, , out, ...specs] = process.argv; const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
const half = (x) => { f32[0] = x; const b = u32[0], s = (b >> 16) & 0x8000, e = ((b >> 23) & 255) - 112; if (e <= 0) return s; if (e > 30) return s | 0x7bff; return s | (e << 10) | ((b >> 13) & 1023); };
const bufs = []; let off = 0; const put = (u8) => { const o = off; bufs.push(Buffer.from(u8)); off += u8.length; const p = (4 - (off & 3)) & 3; if (p) { bufs.push(Buffer.alloc(p)); off += p; } return [o, u8.length]; };
const index = { models: {} }; let tot = 0;
for (const sp of specs) {
  const [name, budget = ''] = sp.split(':'); const meta = JSON.parse(fs.readFileSync(`${RAW}/${name}.json`)); const M = index.models[name] = { lights: meta.lights, ...meta.meta, groups: {} };
  const over = {}; let base = []; for (const t of budget.split(';')) { if (!t) continue; if (t.includes('=')) { const [g, v] = t.split('='); over[g] = v.split(',').map(Number); } else base = t.split(',').map(Number); }
  for (const g in meta.groups) {
    const fn = `${RAW}/${name}.${g}`, rd = (e) => { const b = fs.readFileSync(fn + e); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
    const G = new Float32Array(rd('.geo')), T = new Uint8Array(rd('.mat')), L = new Uint8Array(rd('.lod')), K = fs.existsSync(fn + '.skin') ? new Uint8Array(rd('.skin')) : null; const n = L.length;
    // plain surfaces need no texture coordinates
    for (let i = 0; i < n; i++) if (T[i * 8 + 6] < 224 && !(T[i * 8 + 6] & 31)) G[i * 8 + 6] = G[i * 8 + 7] = 0; else if (T[i * 8 + 6] < 224) for (const c of [6, 7]) G[i * 8 + c] = Math.round(G[i * 8 + c] * 128) / 128;
    // weld
    const map = new Map(), re = new Uint32Array(n), first = []; for (let i = 0; i < n; i++) { let k = ''; for (let c = 0; c < 3; c++) k += Math.round(G[i * 8 + c] * 2e4) + ','; for (let c = 3; c < 6; c++) k += Math.round(G[i * 8 + c] * 60) + ','; for (let c = 6; c < 8; c++) k += Math.round(G[i * 8 + c] * 500) + ','; for (let c = 0; c < 3; c++) k += (T[i * 8 + c] >> 2) + ','; for (let c = 4; c < 8; c++) k += T[i * 8 + c] + ','; k += L[i]; let v = map.get(k); if (v === undefined) { v = first.length; map.set(k, v); first.push(i); } re[i] = v; }
    const nv = first.length, P = new Float32Array(nv * 3), AT = new Float32Array(nv * 7); first.forEach((i, v) => { for (let c = 0; c < 3; c++) { P[v * 3 + c] = G[i * 8 + c]; AT[v * 7 + c] = G[i * 8 + 3 + c]; AT[v * 7 + 3 + c] = T[i * 8 + c] / 255; } AT[v * 7 + 6] = T[i * 8 + 3] / 255; });
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const c = i % 3; lo[c] = Math.min(lo[c], P[i]); hi[c] = Math.max(hi[c], P[i]); }
    const st = process.env.STEP ? Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 7000 : 0.00015, qp = (x, c) => { const r = Math.max(hi[c] - lo[c], 1e-6), k = Math.max(1, Math.round(st / r * 65535)); return Math.min(65535, Math.round((x - lo[c]) / r * 65535 / k) * k); }, NQ = +(process.env.NQ || 255), qu = (x) => Math.round(x * 512) / 512; const lv = []; const tg = over[g] || base; const levels = Math.max(1, tg.length);
    for (let l = 0; l < levels; l++) {
      let ix = [], kp = []; for (let t = 0; t < n; t += 3) if ((L[t] & 15) >= l) { const a = re[t], b = re[t + 1], c = re[t + 2]; if (a !== b && b !== c && a !== c) (L[t] & 64 ? kp : ix).push(a, b, c); } ix = new Uint32Array(ix); const want = Math.max(300, (tg[l] || 1e9) * 3 - kp.length); let err = 0;
      if (ix.length > want) { const w = l ? 0.25 : 0.6; const r = S.simplifyWithAttributes(ix, P, 3, AT, 7, [w, w, w, .4 * w, .4 * w, .4 * w, .3 * w], null, want, l ? 0.5 : (/^(car|pol|tax)/.test(name) ? 0.002 : name === 'kart' ? (g[0] === 'w' ? 0.007 : 0.003) : /^d_/.test(name) ? 0.006 : /^linden/.test(name) ? 0.012 : 0.004), l ? ['Prune', 'Permissive'] : ['Prune']); ix = r[0]; err = r[1]; if (l && ix.length > want * 1.25) { const q = S.simplify(ix, P, 3, want, 1, ['Prune', 'Permissive']); ix = q[0]; err = q[1]; } if (l && ix.length > want * 1.6 && S.simplifySloppy) { const q = S.simplifySloppy(ix, P, 3, null, want, 1); if (q[0].length > want * .4) ix = q[0]; } }
      if (kp.length) { const q = new Uint32Array(ix.length + kp.length); q.set(ix); q.set(kp, ix.length); ix = q; }
      const o2 = E.reorderMesh(new Uint32Array(ix), true, true), rm = o2[0], cnt = o2[1], I = ix.map((v) => rm[v]); const p = new Uint16Array(cnt * 4), N = new Int16Array(cnt * 4), uv = new Uint16Array(cnt * 2), col = new Uint8Array(cnt * 4), mt = new Uint8Array(cnt * 4), sk = K && new Uint8Array(cnt * 8);
      for (let v = 0; v < nv; v++) { const d = rm[v]; if (d === 0xffffffff || d >= cnt) continue; const i = first[v]; for (let c = 0; c < 3; c++) { p[d * 4 + c] = qp(P[v * 3 + c], c); N[d * 4 + c] = Math.round(G[i * 8 + 3 + c] * NQ) * Math.floor(32767 / NQ); } { const pic = T[i * 8 + 6] > 223; uv[d * 2] = half(pic ? G[i * 8 + 6] : qu(G[i * 8 + 6])); uv[d * 2 + 1] = half(pic ? G[i * 8 + 7] : qu(G[i * 8 + 7])); } for (let c = 0; c < 4; c++) { col[d * 4 + c] = T[i * 8 + c]; mt[d * 4 + c] = T[i * 8 + 4 + c]; } col[d * 4 + 3] = Math.min(255, Math.round(col[d * 4 + 3] / 6) * 6); if (K) for (let c = 0; c < 8; c++) sk[d * 8 + c] = K[i * 8 + c]; }
      const enc = (a, s) => put(E.encodeVertexBufferLevel(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), cnt, s, 2, 0)); const small = cnt < 65536; const Ix = small ? new Uint16Array(I) : new Uint32Array(I);
      lv.push({ v: cnt, i: Ix.length, w: small ? 2 : 4, p: enc(p, 8), n: enc(N, 8), t: enc(uv, 4), c: enc(col, 4), m: enc(mt, 4), ...(K ? { s: enc(sk, 8) } : {}), x: put(E.encodeIndexBuffer(new Uint8Array(Ix.buffer), Ix.length, small ? 2 : 4)) }); tot += Ix.length / 3;
    }
    M.groups[g] = { lo, hi, l: lv }; console.log(name, g, lv.map((x) => `${x.i / 3 | 0}t/${x.v}v`).join('  '));
  }
}
let j = Buffer.from(JSON.stringify(index)); while (j.length % 4) j = Buffer.concat([j, Buffer.from(' ')]); const h = Buffer.alloc(4); h.writeUInt32LE(j.length); const all = zlib.gzipSync(Buffer.concat([h, j, ...bufs]), { level: 9 }); fs.writeFileSync(out, all); console.log(out, (all.length / 1024 | 0) + ' KB');
