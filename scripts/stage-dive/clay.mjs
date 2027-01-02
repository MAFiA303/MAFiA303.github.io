// A small sculpting table for the big animals of Stage Dive. Soft shapes are put together and melt into each other like clay,
// the whole is covered with one smooth skin, every point of the skin follows the bones beneath it, and clumps of fur are stuck
// on. Out comes a .glb with a skeleton, which the game bends and moves. Nothing here runs in the game itself.
//   node scripts/stage-dive/beasts.mjs      writes stage-dive/assets/streetcat.glb and moose.glb

import { writeFileSync } from 'node:fs';

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; export const sub = (a, b) => add(a, b, -1);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; export const len = (a) => Math.hypot(...a); export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; export const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k); export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const hex = (h) => [h >> 16 & 255, h >> 8 & 255, h & 255].map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); // as light, not as numbers on a screen
export function dice(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const blot = (p, f = 1) => (Math.sin(p[0] * 7.3 * f + 1.3) + Math.sin(p[1] * 6.1 * f - p[2] * 3.7 * f + 0.4) + Math.sin(p[2] * 8.9 * f + p[0] * 4.1 * f)) / 3;
const spin = ([x, y, z]) => { const [a, b, c] = [x, y, z].map(Math.cos); const [d, e, f] = [x, y, z].map(Math.sin); return [[b * c, -b * f, e], [a * f + d * e * c, a * c - d * e * f, -d * b], [d * f - a * e * c, d * c + a * e * f, a * b]]; }; // the same order as three.js: X, then Y, then Z

export class Clay {
  constructor() { this.parts = []; }
  // A ball, or an egg. k: how softly it melts into what is there already. cut: take it away instead.
  ball(at, r, { turn, bone, color, k = 0.06, cut = false, spec = 0 } = {}) {
    const [a, b, c] = Array.isArray(r) ? r : [r, r, r]; const m = turn && spin(turn); const big = Math.max(a, b, c);
    const d = (p) => { let q = sub(p, at); if (m) q = [0, 1, 2].map((i) => m[0][i] * q[0] + m[1][i] * q[1] + m[2][i] * q[2]); const n = Math.hypot(q[0] / a, q[1] / b, q[2] / c); if (n < 1e-6) return -Math.min(a, b, c); return n * (n - 1) / Math.hypot(q[0] / a / a, q[1] / b / b, q[2] / c / c); };
    this.parts.push({ d, lo: at.map((v) => v - big), hi: at.map((v) => v + big), bone, color, k, cut, spec }); return this;
  }
  // A rounded box / sculpted anatomical slab (half: [hx, hy, hz]). Great for pec plates, abs, angular cheekbones, jaw planes.
  box(at, half, { turn, bone, color, k = 0.04, cut = false, round = 0.015, spec = 0 } = {}) {
    const [a, b, c] = Array.isArray(half) ? half : [half, half, half]; const m = turn && spin(turn); const big = Math.hypot(a, b, c) + round;
    const d = (p) => { let q = sub(p, at); if (m) q = [0, 1, 2].map((i) => m[0][i] * q[0] + m[1][i] * q[1] + m[2][i] * q[2]); const [qx, qy, qz] = [Math.abs(q[0]) - a, Math.abs(q[1]) - b, Math.abs(q[2]) - c]; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - round; };
    this.parts.push({ d, lo: at.map((v) => v - big), hi: at.map((v) => v + big), bone, color, k, cut, spec }); return this;
  }
  // From one place to the next, each [x, y, z, how thick]. flat: squeezed along x, y, z. bones: one for every piece.
  limb(points, { bones, bone, color, k = 0.05, flat = [1, 1, 1], cut = false, spec = 0 } = {}) {
    for (let i = 0; i < points.length - 1; i += 1) {
      const [p0, p1] = [points[i], points[i + 1]]; const [r0, r1] = [p0[3], p1[3]]; const s = (p) => [p[0] / flat[0], p[1] / flat[1], p[2] / flat[2]]; const a = s(p0); const ab = sub(s(p1), a); const l2 = dot(ab, ab) || 1e-9; const least = Math.min(...flat);
      const d = (p) => { const q = sub(s(p), a); const t = clamp(dot(q, ab) / l2); return (len(add(q, ab, -t)) - (r0 + (r1 - r0) * t)) * least; };
      const big = Math.max(r0, r1); this.parts.push({ d, lo: [0, 1, 2].map((j) => Math.min(p0[j], p1[j]) - big * Math.max(1, flat[j])), hi: [0, 1, 2].map((j) => Math.max(p0[j], p1[j]) + big * Math.max(1, flat[j])), bone: bones?.[i] ?? bone, color, k: i ? 0.03 : k, cut, spec });
    } return this;
  }
  both(f) { f(-1, 'L'); f(1, 'R'); return this; } // the same on either side
  static melt(d, e, k, cut) { if (cut) { const b = -e; const h = Math.max(k - Math.abs(d - b), 0) / k; return Math.max(d, b) + h * h * k * 0.25; } const h = Math.max(k - Math.abs(d - e), 0) / k; return Math.min(d, e) - h * h * k * 0.25; }
  field(p) { let d = 0.5; for (const q of this.parts) { const m = q.k + 0.12; if (p[0] < q.lo[0] - m || p[0] > q.hi[0] + m || p[1] < q.lo[1] - m || p[1] > q.hi[1] + m || p[2] < q.lo[2] - m || p[2] > q.hi[2] + m) continue; d = Clay.melt(d, q.d(p), q.k, q.cut); } return d; }
  out(p, e = 0.012) { return norm([0, 1, 2].map((i) => { const a = [...p]; const b = [...p]; a[i] += e; b[i] -= e; return this.field(a) - this.field(b); })); } // which way is out
  near(p, soft) { // what lies nearest beneath: its colour, its sheen and its bones, softly mixed
    let least = 9; const list = []; for (const q of this.parts) { if (q.cut) continue; const m = 0.3; if ([0, 1, 2].some((i) => p[i] < q.lo[i] - m || p[i] > q.hi[i] + m)) continue; const d = q.d(p); least = Math.min(least, d); list.push([d, q]); }
    const bones = {}; const c = [0, 0, 0]; let sum = 0; let sp = 0; for (const [d, q] of list) { const w = Math.exp(-(d - least) / soft); if (w < 0.002) continue; bones[q.bone] = (bones[q.bone] || 0) + w; const v = Math.exp(-(d - least) / 0.02); sum += v; sp += (q.spec || 0) * v; for (let i = 0; i < 3; i += 1) c[i] += q.color[i] * v; }
    return { color: c.map((v) => v / (sum || 1)), bones, spec: sp / (sum || 1) };
  }
  land(from, way) { const w = norm(way); let t = 0; while (this.field(add(from, w, t)) < 0 && t < 3) t += 0.02; let [a, b] = [t - 0.02, t]; for (let i = 0; i < 12; i += 1) { const m = (a + b) / 2; if (this.field(add(from, w, m)) < 0) a = m; else b = m; } return add(from, w, a); } // from inside straight out to the skin
}

// One smooth skin over all of it. size: how fine, in the same measure as the clay.
export function skin(clay, size, { soft = 0.07, tone = (p, n, c) => c, dark = 0.75, smooth = 0, spec = null, aoTint = null } = {}) {
  const solid = clay.parts.filter((q) => !q.cut); const lo = [0, 1, 2].map((i) => Math.min(...solid.map((q) => q.lo[i])) - size * 3); const hi = [0, 1, 2].map((i) => Math.max(...solid.map((q) => q.hi[i])) + size * 3); const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / size) + 1); const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const f = new Float32Array(n[0] * n[1] * n[2]).fill(0.5);
  for (const q of clay.parts) { const m = q.k + 0.12; const a = [0, 1, 2].map((i) => Math.max(0, Math.floor((q.lo[i] - m - lo[i]) / size))); const b = [0, 1, 2].map((i) => Math.min(n[i] - 1, Math.ceil((q.hi[i] + m - lo[i]) / size))); for (let k = a[2]; k <= b[2]; k += 1) for (let j = a[1]; j <= b[1]; j += 1) for (let i = a[0]; i <= b[0]; i += 1) { const o = at(i, j, k); f[o] = Clay.melt(f[o], q.d([lo[0] + i * size, lo[1] + j * size, lo[2] + k * size]), q.k, q.cut); } }
  const own = new Int32Array(f.length).fill(-1); const pos = []; const ix = []; const C = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, c >> 1 & 1, c >> 2]);
  for (let k = 0; k < n[2] - 1; k += 1) for (let j = 0; j < n[1] - 1; j += 1) for (let i = 0; i < n[0] - 1; i += 1) {
    const v = C.map(([a, b, c]) => f[at(i + a, j + b, k + c)]); if (v.every((x) => x < 0) || v.every((x) => x >= 0)) continue; const s = [0, 0, 0]; let m = 0;
    for (let a = 0; a < 8; a += 1) for (const bit of [1, 2, 4]) { const b = a | bit; if (b === a || v[a] < 0 === v[b] < 0) continue; const t = v[a] / (v[a] - v[b]); for (let e = 0; e < 3; e += 1) s[e] += C[a][e] + (C[b][e] - C[a][e]) * t; m += 1; }
    own[at(i, j, k)] = pos.length; pos.push([lo[0] + (i + s[0] / m) * size, lo[1] + (j + s[1] / m) * size, lo[2] + (k + s[2] / m) * size]);
  }
  const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; if (flip) ix.push(a, c, b, a, d, c); else ix.push(a, b, c, a, c, d); };
  for (let k = 1; k < n[2] - 1; k += 1) for (let j = 1; j < n[1] - 1; j += 1) for (let i = 1; i < n[0] - 1; i += 1) { const v = f[at(i, j, k)] < 0; const o = (a, b, c) => own[at(i - a, j - b, k - c)];
    if (v !== f[at(i + 1, j, k)] < 0) quad(o(0, 1, 1), o(0, 0, 1), o(0, 0, 0), o(0, 1, 0), !v); if (v !== f[at(i, j + 1, k)] < 0) quad(o(1, 0, 1), o(1, 0, 0), o(0, 0, 0), o(0, 0, 1), !v); if (v !== f[at(i, j, k + 1)] < 0) quad(o(1, 1, 0), o(0, 1, 0), o(0, 0, 0), o(1, 0, 0), !v); }
  const proj = pos.map((start) => { let p = start; for (let t = 0; t < 3; t += 1) { const d = clay.field(p); p = add(p, clay.out(p, size * 0.4), -d); } if (len(sub(p, start)) > size * 0.8) p = add(start, norm(sub(p, start)), size * 0.8); return p; });
  if (smooth > 0) {
    const adj = Array.from({ length: proj.length }, () => new Set());
    for (let t = 0; t < ix.length; t += 3) { const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]]; adj[a].add(b); adj[a].add(c); adj[b].add(a); adj[b].add(c); adj[c].add(a); adj[c].add(b); }
    for (let pass = 0; pass < smooth; pass += 1) {
      const next = proj.map((p, i) => { const nb = adj[i]; if (!nb.size) return p; const s = [0, 0, 0]; for (const j of nb) { s[0] += proj[j][0]; s[1] += proj[j][1]; s[2] += proj[j][2]; } const k = 0.42; const q = [p[0] + (s[0] / nb.size - p[0]) * k, p[1] + (s[1] / nb.size - p[1]) * k, p[2] + (s[2] / nb.size - p[2]) * k]; const d = clay.field(q); return add(q, clay.out(q, size * 0.45), -d * 0.75); });
      for (let i = 0; i < proj.length; i += 1) proj[i] = next[i];
    }
  }
  const mesh = { pos: [], nor: [], col: [], bones: [], fur: [], ix };
  for (const p of proj) {
    const out = clay.out(p, size * 0.5); const { color, bones, spec: partSpec } = clay.near(p, soft);
    let shut = 0; for (const [r, w] of [[0.045, 0.95], [0.11, 0.75], [0.24, 0.5]]) shut += Math.max(0, r - clay.field(add(p, out, r))) / r * w; // how much is around it: folds and pits are darker
    const ao = clamp(shut / 2.1) * dark;
    const base = tone(p, out, color, shut);
    const shaded = aoTint ? mix(base, aoTint, clamp(ao)) : base.map((c) => c * (1 - ao));
    mesh.pos.push(p); mesh.nor.push(out); mesh.fur.push(spec ? clamp(spec(p, out, base, shut)) : clamp(partSpec)); mesh.bones.push(bones); mesh.col.push(shaded);
  }
  return mesh;
}

// A clump of fur: broad at the root, bent, ending in a point. way: where it lies. point: how early it gets thin. It keeps the light of the skin it grows on, so it does not flicker.
export function tuft(mesh, clay, at, way, long, wide, { bend = [0, -0.3, 0], color, tip, bone, flat = 0.42, sides = 6, rings = 4, sink = 0.35, lift = 0.3, point: thin = 0.75, tone = (p, n, c) => c, soft = 0.07 } = {}) {
  const out = clay.out(at); const beneath = clay.near(at, soft); const dir = norm(add(norm(way), out, lift)); const root = add(add(at, out, -wide * sink), dir, -wide * 0.4); const line = []; let p = root; let d = dir; for (let i = 0; i <= rings; i += 1) { line.push([p, d]); d = norm(add(d, bend, 1 / rings)); p = add(p, d, long / rings); }
  const first = mesh.pos.length; const base = color || beneath.color; const point = tip || base;
  line.forEach(([c, t], i) => { const k = i / rings; const a = norm(cross(t, out)); const b = cross(a, t); const r = wide * (1 - k) ** thin * (i ? 1 : 0.85) + 0.002; for (let s = 0; s < sides; s += 1) { const f = s / sides * Math.PI * 2; const [x, y] = [Math.cos(f), Math.sin(f)]; const q = add(add(c, a, x * r), b, y * r * flat); const side = norm(add(add([0, 0, 0], a, x * flat), b, y)); const n = norm(add(side.map((v) => v * (1 - k) ** 2), out, 0.7)); /* at the point all of them look straight out, so that it stays a point when it bristles */ mesh.pos.push(q); mesh.nor.push(n); mesh.fur.push(k ** 1.7); mesh.bones.push(bone ? { [bone]: 1 } : beneath.bones); mesh.col.push(tone(q, n, mix(base, point, clamp(k * 1.25 - 0.1))).map((v) => v * mix(0.72, 1.06, clamp(k * 1.6)))); } });
  for (let i = 0; i < rings; i += 1) for (let s = 0; s < sides; s += 1) { const [a, b] = [first + i * sides + s, first + i * sides + (s + 1) % sides]; mesh.ix.push(a, a + sides, b, b, a + sides, b + sides); }
}
export const join = (...list) => list.reduce((a, b) => { const n = a.pos.length; for (const k of ['pos', 'nor', 'col', 'bones', 'fur']) for (const v of b[k]) a[k].push(v); for (const i of b.ix) a.ix.push(i + n); return a; }, { pos: [], nor: [], col: [], bones: [], fur: [], ix: [] });

// bones: [name, parent, [x, y, z]] in the pose the animal was sculpted in. None of them is turned there, so the game can turn each from nothing.
export function save(file, name, mesh, bones) {
  const n = mesh.pos.length; const order = Object.fromEntries(bones.map(([b], i) => [b, i])); const chunks = []; let size = 0; const views = []; const accessors = [];
  const put = (data, target, more) => { const pad = size % 4 ? 4 - size % 4 : 0; if (pad) { chunks.push(Buffer.alloc(pad)); size += pad; } const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength); views.push({ buffer: 0, byteOffset: size, byteLength: b.length, ...(target ? { target } : {}), ...(more.stride ? { byteStride: more.stride } : {}) }); chunks.push(b); size += b.length; const { stride, ...own } = more; accessors.push({ bufferView: views.length - 1, ...own }); return accessors.length - 1; };
  const lo = [0, 1, 2].map((i) => Math.min(...mesh.pos.map((p) => p[i]))); const hi = [0, 1, 2].map((i) => Math.max(...mesh.pos.map((p) => p[i])));
  const nor = new Int8Array(n * 4); const col = new Uint8Array(n * 4).fill(255); const jo = new Uint8Array(n * 4); const we = new Uint8Array(n * 4);
  mesh.nor.forEach((v, i) => v.forEach((c, k) => { nor[i * 4 + k] = Math.round(clamp(c, -1, 1) * 127); })); mesh.col.forEach((v, i) => v.forEach((c, k) => { col[i * 4 + k] = Math.round(Math.sqrt(clamp(c)) * 255); })); // colours are kept as their root, so that the dark ones stay smooth. The game squares them
  mesh.fur.forEach((v, i) => { col[i * 4 + 3] = Math.round((1 - v) * 255); }); // and where a see-through value would be stands how far out in the fur this is
  mesh.bones.forEach((b, i) => { const top = Object.entries(b).sort((x, y) => y[1] - x[1]).slice(0, 4); const sum = top.reduce((s, [, w]) => s + w, 0); let left = 255; top.forEach(([bone, w], k) => { if (!(bone in order)) throw new Error(`no bone ${bone}`); const v = k === top.length - 1 ? left : Math.min(left, Math.round(w / sum * 255)); jo[i * 4 + k] = order[bone]; we[i * 4 + k] = v; left -= v; }); });
  const attributes = { POSITION: put(new Float32Array(mesh.pos.flat()), 34962, { componentType: 5126, count: n, type: 'VEC3', min: lo, max: hi }), NORMAL: put(nor, 34962, { componentType: 5120, normalized: true, count: n, type: 'VEC3', stride: 4 }), COLOR_0: put(col, 34962, { componentType: 5121, normalized: true, count: n, type: 'VEC4' }), JOINTS_0: put(jo, 34962, { componentType: 5121, count: n, type: 'VEC4' }), WEIGHTS_0: put(we, 34962, { componentType: 5121, normalized: true, count: n, type: 'VEC4' }) };
  const indices = put(n < 65536 ? new Uint16Array(mesh.ix) : new Uint32Array(mesh.ix), 34963, { componentType: n < 65536 ? 5123 : 5125, count: mesh.ix.length, type: 'SCALAR' });
  const back = put(new Float32Array(bones.flatMap(([, , [x, y, z]]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1])), 0, { componentType: 5126, count: bones.length, type: 'MAT4' });
  const nodes = bones.map(([b, parent, p]) => { const q = parent ? bones[order[parent]][2] : [0, 0, 0]; const kids = bones.map((o, i) => (o[1] === b ? i : -1)).filter((i) => i >= 0); return { name: b, translation: sub(p, q).map((v) => +v.toFixed(5)), ...(kids.length ? { children: kids } : {}) }; });
  nodes.push({ name: `${name}_Skin`, mesh: 0, skin: 0 }); const json = { asset: { version: '2.0', generator: 'Stage Dive sculpting table' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [...bones.map((o, i) => (o[1] ? -1 : i)).filter((i) => i >= 0), nodes.length - 1] }], nodes, meshes: [{ name, primitives: [{ attributes, indices }] }], skins: [{ joints: bones.map((_, i) => i), inverseBindMatrices: back }], buffers: [{ byteLength: 0 }], bufferViews: views, accessors };
  const bin = Buffer.concat(chunks); json.buffers[0].byteLength = bin.length; const text = Buffer.from(JSON.stringify(json)); const pad = (b, fill) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, fill)]); const [a, b] = [pad(text, 32), pad(bin, 0)]; const head = Buffer.alloc(12); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + a.length + 8 + b.length, 8); const chunk = (d, type) => { const h = Buffer.alloc(8); h.writeUInt32LE(d.length, 0); h.writeUInt32LE(type, 4); return Buffer.concat([h, d]); };
  writeFileSync(file, Buffer.concat([head, chunk(a, 0x4e4f534a), chunk(b, 0x004e4942)])); return { points: n, triangles: mesh.ix.length / 3, kb: Math.round((12 + 16 + a.length + b.length) / 1024) };
}
