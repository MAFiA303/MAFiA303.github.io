// What the places around the stage are made of: ground that goes on to the horizon, mountains, water, lamps, and things that
// stand around by the hundred. Light and shadow are painted into every shape once, when it is made, so that a phone only
// has to draw it. None of it knows the rules of the fight.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

export const GROUND = -2.72; // where the crowd stands
const EYE = 26; // the camera is never farther away than this from the middle of the stage, or only a little

/* ---------- Numbers and colours ---------- */

export function dice(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const soft = (t) => t * t * (3 - 2 * t);
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (v, a, b) => soft(clamp((v - a) / (b - a)));
const spot = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function rough(x, y) { const i = Math.floor(x); const j = Math.floor(y); const u = soft(x - i); const v = soft(y - j); return (spot(i, j) * (1 - u) + spot(i + 1, j) * u) * (1 - v) + (spot(i, j + 1) * (1 - u) + spot(i + 1, j + 1) * u) * v; }
export function hills(x, y, n = 4) { let sum = 0; let k = 0.5; for (let o = 0; o < n; o += 1) { sum += rough(x, y) * k; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; k *= 0.5; } return sum / (1 - 0.5 ** n); } // 0 to 1
const tint = new THREE.Color();
export const rgb = (hex) => { tint.setHex(hex); return [tint.r, tint.g, tint.b]; };
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/* ---------- Shapes with the light already on them ---------- */

// light: { from: where the sun is, sun: its colour, air: the colour of the shade }
export const daylight = (x, y, z, sun, air) => { const l = Math.hypot(x, y, z); return { from: [x / l, y / l, z / l], sun: rgb(sun), air: rgb(air) }; };
function faces(at, colour, light, glow = 0) { // at: nine numbers for every triangle
  const out = new Float32Array(at.length);
  for (let i = 0; i < at.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = at.slice(i, i + 9); let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay); let ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az); let nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const c = typeof colour === 'function' ? colour((ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3, ny) : colour; const sun = Math.max(0, nx * light.from[0] + ny * light.from[1] + nz * light.from[2]); const own = c[3] ?? glow; // own light: 1 is a lamp
    for (let k = 0; k < 9; k += 1) { const q = k % 3; out[i + k] = c[q] * (own + (1 - own) * (light.air[q] + light.sun[q] * sun)); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at instanceof Float32Array ? at : new Float32Array(at), 3)); g.setAttribute('color', new THREE.BufferAttribute(out, 3)); return g;
}
export function lit(geo, colour, light, glow = 0) { const g = geo.index ? geo.toNonIndexed() : geo; const at = g.attributes.position.array; if (g !== geo) geo.dispose(); return faces(at, colour, light, glow); }
export const join = (list) => { const g = mergeGeometries(list); list.forEach((q) => q.dispose()); return g; };
export const put = (geo, x = 0, y = 0, z = 0, turn = 0, tilt = 0, k = 1) => { if (k !== 1) geo.scale(k, k, k); if (tilt) geo.rotateZ(tilt); if (turn) geo.rotateY(turn); return geo.translate(x, y, z); };
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d); export const pipe = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);

// The ground. Its facets grow with the distance, so they look the same size everywhere, and none of them stands in a row.
export function ground({ high, colour, light, cols = 62, rows = 54, from = 11, to = 560, seed = 3 }) {
  const roll = dice(seed); const p = [];
  for (let r = 0; r <= rows; r += 1) for (let c = 0; c <= cols; c += 1) { const d = from * (to / from) ** ((r + (r % rows ? (roll() - 0.5) * 0.55 : 0)) / rows); const half = d * 0.9 + 18; const x = ((c + (c % cols ? (roll() - 0.5) * 0.6 : 0)) / cols * 2 - 1) * half; const z = r ? EYE - d : 80; p.push([x, high(x, z), z]); } // the first row lies behind the camera, however far that goes back
  const at = new Float32Array(cols * rows * 18); let n = 0; const add = (...list) => { for (const q of list) { at[n] = q[0]; at[n + 1] = q[1]; at[n + 2] = q[2]; n += 3; } };
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) { const i = r * (cols + 1) + c; const [a, b, d, e] = [p[i], p[i + 1], p[i + cols + 1], p[i + cols + 2]]; if ((r + c) % 2) add(a, b, d, b, e, d); else add(a, b, e, a, e, d); }
  return faces(at, colour, light);
}

// A chain of mountains: a jagged crest, and folds that run down from it to a foot nobody sees.
export function chain({ z, high, foot = -6, wide = 1.25, deep = 60, grain = 0.02, seed = 1, colour, light, cols = 96, rows = 8, crest = (x) => 0.25 + 0.75 * hills(x * grain + seed * 31.7, seed * 7.3, 5) }) {
  const roll = dice(seed * 977); const half = (EYE - z) * wide * 0.75; const p = [];
  for (let r = 0; r <= rows; r += 1) for (let c = 0; c <= cols; c += 1) { const t = r / rows; const x = ((c + (c % cols ? (roll() - 0.5) * 0.7 : 0)) / cols * 2 - 1) * half; const top = crest(x) * high; const fold = (hills(x * grain * 3.4 + 5, t * 2.2 + seed, 3) - 0.5) * high * 0.5 * t * (1 - t) * 2.4; p.push([x, foot + (top - foot) * t ** 1.25 + (r === rows ? 0 : fold), z + deep * (1 - t) + (roll() - 0.5) * deep * 0.08]); }
  const at = new Float32Array(cols * rows * 18); let n = 0; const add = (...list) => { for (const q of list) { at[n] = q[0]; at[n + 1] = q[1]; at[n + 2] = q[2]; n += 3; } };
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) { const i = r * (cols + 1) + c; const [a, b, d, e] = [p[i], p[i + 1], p[i + cols + 1], p[i + cols + 2]]; if ((r + c) % 2) add(a, b, d, b, e, d); else add(a, b, e, a, e, d); }
  return faces(at, (x, y, cz, ny) => colour(x, y, clamp((y - foot) / (high - foot)), ny), light);
}

// A strip that lies on the ground: a road, a river, a track in the sand. path: [x, z] from the stage to far away.
export function strip(path, wide, high, colour, up = 0.06) {
  const at = []; const out = []; const curve = new THREE.CatmullRomCurve3(path.map(([x, z]) => new THREE.Vector3(x, 0, z))); const n = path.length * 9; const rows = [];
  for (let i = 0; i <= n; i += 1) { const p = curve.getPoint(i / n); const w = typeof wide === 'function' ? wide(i / n) : wide; rows.push([[p.x - w / 2, high(p.x - w / 2, p.z) + up, p.z], [p.x + w / 2, high(p.x + w / 2, p.z) + up, p.z], i / n]); }
  for (let i = 0; i < n; i += 1) { const [a, b, k] = rows[i]; const [d, e] = rows[i + 1]; at.push(...a, ...b, ...e, ...a, ...e, ...d); const c = typeof colour === 'function' ? colour(k) : colour; for (let q = 0; q < 6; q += 1) out.push(...c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(out, 3)); return { geo: g, curve };
}

/* ---------- What it is painted with ---------- */

// Every place uses the same few paints, so nothing has to be prepared again when the stage moves on.
export function createPaints() {
  const base = { vertexColors: true, toneMapped: false };
  const solid = new THREE.MeshBasicMaterial(base); const both = new THREE.MeshBasicMaterial({ ...base, side: THREE.DoubleSide }); const bright = new THREE.MeshBasicMaterial({ ...base, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  // Lamps, stars, windows, sparks: round soft dots. size: in metres, or in dots on the screen when it is below nothing. beat: how fast it flickers.
  const lamps = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, dim: { value: 1 }, px: { value: 900 } },
    vertexShader: 'attribute vec3 color; attribute float size; attribute vec2 beat; uniform float t; uniform float px; varying vec3 c; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; float s = size > 0.0 ? size * px / -p.z : -size * px / 1100.0; c = color * (beat.x > 0.0 ? 0.62 + 0.38 * sin(t * beat.x + beat.y) : 1.0) * min(1.0, s / 1.6); gl_PointSize = max(s, 1.6); }',
    fragmentShader: 'uniform float dim; varying vec3 c; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = max(0.0, 1.0 - r); gl_FragColor = vec4(c * dim * (a * a * 0.75 + smoothstep(0.42, 0.2, r)), 1.0); }',
  });
  // Water: dark near by, the colour of the sky far away, with a path of light under the moon.
  const water = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, dim: { value: 1 }, deep: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, shine: { value: new THREE.Color() }, moon: { value: new THREE.Vector2(0, -400) }, far: { value: 0.006 } },
    vertexShader: 'varying vec3 w; varying float d; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); w = q.xyz; vec4 p = viewMatrix * q; d = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform float t; uniform float dim; uniform vec3 deep; uniform vec3 sky; uniform vec3 shine; uniform vec2 moon; uniform float far; varying vec3 w; varying float d;
      float wave(vec2 p){ return sin(p.x * 0.9 + t * 0.7) * sin(p.y * 1.7 - t * 0.9) + sin(p.x * 2.3 - p.y * 0.8 + t * 1.3) * 0.5; }
      void main(){ float k = 1.0 - exp(-d * far * 1.6); float z = d * 0.035; vec2 p = vec2(w.x * 1.5 / (1.0 + z), w.z * 2.6 / (1.0 + z * 1.4)); float a = wave(p) * 0.42 + wave(p * 2.3 + 4.0) * 0.36 + wave(p * 5.1) * 0.14;
        vec3 c = mix(deep, sky, k * 0.82) + sky * smoothstep(0.45, 1.05, a) * 0.16 * (1.0 - k * 0.5); float side = (w.x - mix(0.0, moon.x, clamp((26.0 - w.z) / (26.0 - moon.y), 0.0, 1.0))) / (3.0 + d * 0.075); float way = exp(-side * side); c += shine * way * (0.10 + smoothstep(0.1, 0.85, a) * 0.75);
        float fog = 1.0 - exp(-d * d * far * far); gl_FragColor = vec4(mix(c, sky, fog) * dim, 1.0); \n#include <colorspace_fragment>\n }`,
  });
  // Northern lights, and everything else that hangs in the sky like a curtain.
  const curtain = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, dim: { value: 1 }, low: { value: new THREE.Color() }, top: { value: new THREE.Color() } },
    vertexShader: 'uniform float t; varying vec2 u; void main(){ u = uv; vec3 p = position; p.y += sin(uv.x * 9.0 + t * 0.21) * 7.0; p.x += sin(uv.x * 14.0 - t * 0.17) * 9.0 * uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform float t; uniform float dim; uniform vec3 low; uniform vec3 top; varying vec2 u; void main(){ float ray = 0.55 + 0.45 * sin(u.x * 95.0 + sin(u.x * 21.0 + t * 0.35) * 5.0 + t * 0.4); float slow = 0.35 + 0.65 * smoothstep(0.15, 0.95, sin(u.x * 5.2 + t * 0.13) * 0.5 + 0.5); float a = smoothstep(0.0, 0.10, u.y) * pow(1.0 - u.y, 1.7) * smoothstep(0.0, 0.14, u.x) * smoothstep(1.0, 0.86, u.x); gl_FragColor = vec4(mix(low, top, u.y) * a * ray * slow * dim, 1.0); }',
  });
  return { solid, both, bright, lamps, water, curtain };
}

/* ---------- Everything else that stands around ---------- */

// The sky: a painting as wide as the world. stops: [height over the horizon, colour], from the horizon up. 130 is about the upper edge of the screen.
const SKY = { w: 1900, low: -90, high: 540, z: -575 };
export function sky(stops, below, more = () => {}) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); const at = (y) => (SKY.high - y) / (SKY.high - SKY.low); const fall = g.createLinearGradient(0, 0, 0, 512);
  for (const [y, hex] of [...stops].reverse()) fall.addColorStop(clamp(at(y)), hex); fall.addColorStop(clamp(at(-6)), below); fall.addColorStop(1, below); g.fillStyle = fall; g.fillRect(0, 0, 1024, 512);
  const X = (x) => (x / SKY.w + 0.5) * 1024; const Y = (y) => at(y) * 512; const K = 1024 / SKY.w; const KY = 512 / (SKY.high - SKY.low);
  more({ g, // glow(x, y, wide, high, colour): a soft patch of light or cloud
    glow(x, y, w, h, colour, core = 0) { g.save(); g.translate(X(x), Y(y)); g.scale(w * K, h * KY); const r = g.createRadialGradient(0, 0, core, 0, 0, 1); r.addColorStop(0, colour); r.addColorStop(1, colour.replace(/[\d.]+\)$/, '0)')); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); } });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(SKY.w, SKY.high - SKY.low), new THREE.MeshBasicMaterial({ map: tex, fog: false, toneMapped: false, depthWrite: false })); m.position.set(0, (SKY.high + SKY.low) / 2, SKY.z); m.renderOrder = -10; return m;
}
// Lamps. list: [x, y, z, size, colour, flicker]. Stars are lamps, too.
export function lamps(list, paint) {
  const n = list.length; const at = new Float32Array(n * 3); const col = new Float32Array(n * 3); const size = new Float32Array(n); const beat = new Float32Array(n * 2);
  list.forEach(([x, y, z, s, hex, f = 0], i) => { at.set([x, y, z], i * 3); col.set(Array.isArray(hex) ? hex : rgb(hex), i * 3); size[i] = s; beat.set([f, i * 2.4], i * 2); });
  const g = new THREE.BufferGeometry(); for (const [k, a, d] of [['position', at, 3], ['color', col, 3], ['size', size, 1], ['beat', beat, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, d)); const m = new THREE.Points(g, paint.lamps); m.frustumCulled = false; return m;
}
export const stars = (roll, n, from = 24, to = 400) => Array.from({ length: n }, () => { const k = roll(); return [(roll() - 0.5) * 1100, from + (to - from) * roll() ** 1.4, SKY.z + 6, -(1.4 + k * k * 2.4), mix([0.55, 0.62, 0.8], [1, 0.95, 0.86], roll()).map((v) => v * (0.35 + 0.65 * k)), roll() < 0.3 ? 0.6 + roll() * 2 : 0]; });
// The same thing many times. list: [x, y, z, size or [x, y, z], turn, colour]
const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const UP = new THREE.Vector3(0, 1, 0); const P = new THREE.Vector3(); const S = new THREE.Vector3();
export const place = (m, i, x, y, z, k = 1, turn = 0) => m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, turn), Array.isArray(k) ? S.set(...k) : S.setScalar(k)));
export function many(geo, list, paint) {
  const m = new THREE.InstancedMesh(geo, paint, list.length); m.frustumCulled = false;
  list.forEach(([x, y, z, k = 1, turn = 0, c], i) => { place(m, i, x, y, z, k, turn); m.setColorAt(i, tint.setRGB(...(c || [1, 1, 1]))); }); return m;
}
// Tries places at random and keeps the good ones.
export function scatter(roll, n, where, make) { const list = []; for (let k = 0; k < n * 8 && list.length < n; k += 1) { const q = where(roll); if (q) list.push(make(...q)); } return list; }
export const mesh = (geo, paint, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, paint); m.position.set(x, y, z); return m; };
// A soft patch of mist, smoke or light, always turned to the camera.
export function patch(map, hex, opacity, x, y, z, w, h, add = false) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color: hex, transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.position.set(x, y, z); m.scale.set(w, h, 1); return m; }

/* ---------- Trees and stones ---------- */

export const pine = (light, green, trunk = [0.16, 0.10, 0.07]) => join([lit(put(pipe(0.07, 0.1, 0.35, 5), 0, 0.17), trunk, light), ...[[0.5, 0.62, 0.42], [0.4, 0.55, 0.72], [0.27, 0.5, 1.0]].map(([r, h, y]) => lit(put(new THREE.ConeGeometry(r, h, 7), 0, y + h * 0.1), green, light))]).scale(1, 0.8, 1); // about one high
export const leafy = (light, green, trunk = [0.2, 0.13, 0.08]) => join([lit(put(pipe(0.05, 0.08, 0.5, 5), 0, 0.25), trunk, light), lit(put(new THREE.IcosahedronGeometry(0.34, 1), 0, 0.68), green, light), lit(put(new THREE.IcosahedronGeometry(0.24, 1), 0.2, 0.52, 0.08), green, light)]);
export function stone(light, colour, seed = 1, n = 1) { const g = new THREE.IcosahedronGeometry(0.5, n); const p = g.attributes.position; for (let i = 0; i < p.count; i += 1) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const k = 0.7 + 0.6 * rough(x * 2.4 + seed * 9, y * 2.4 + z * 2.4 + seed); p.setXYZ(i, x * k, y * k * 0.8, z * k); } return lit(g, colour, light); }
// A great block of sandstone: steep walls with cracks from top to bottom, bands of colour, and a round head.
export function rock(light, x, z, r, h, seed, bands, foot = GROUND) {
  const n = 15; const rows = [[0, 1.22], [0.07, 1.06], [0.3, 1.0], [0.52, 0.97], [0.74, 0.92], [0.87, 0.82], [0.96, 0.6], [1, 0.22]]; const p = [];
  for (const [t, k] of rows) for (let i = 0; i < n; i += 1) { const a = i / n * Math.PI * 2; const crack = 0.72 + 0.56 * rough(Math.cos(a) * 2.6 + seed * 5, Math.sin(a) * 2.6 + seed); const own = 0.92 + 0.16 * rough(i * 1.7 + seed, t * 6); p.push([x + Math.cos(a) * r * k * crack * own, foot + h * t * (0.86 + 0.28 * rough(i * 0.6 + seed * 3, seed)), z + Math.sin(a) * r * k * crack * own * 0.8]); }
  const top = p.length; p.push([x, foot + h * 1.02, z]); const at = []; const add = (...l) => l.forEach((i) => at.push(...p[i]));
  for (let q = 0; q < rows.length - 1; q += 1) for (let i = 0; i < n; i += 1) { const a = q * n + i; const b = q * n + (i + 1) % n; add(a, a + n, b + n, a, b + n, b); } for (let i = 0; i < n; i += 1) { const a = (rows.length - 1) * n + i; add(a, top, (rows.length - 1) * n + (i + 1) % n); }
  return faces(at, (cx, cy) => { const k = clamp((cy - foot) / h) * (bands.length - 1) + (rough(cx * 0.3 + seed, cy * 1.2) - 0.5) * 0.7; const i = clamp(Math.floor(k), 0, bands.length - 2); return mix(bands[i], bands[i + 1], clamp(k - i)); }, light);
}
