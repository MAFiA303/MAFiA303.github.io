// Everything the graphics chip does to the picture. It gets three flat layers, the forest, the stage and the
// people, and puts them into one place: lamps that light what is near them, light from behind on every edge,
// shadows, reflections on the boards, beams, fog, glow, and a camera that is not quite sharp on what is far away.

import { createPress } from './brush.js?v=3';

const MANY = 10; // lamps at a time
const CORNERS = 'attribute vec2 a; varying vec2 p; void main() { p = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5); gl_Position = vec4(a, 0.0, 1.0); }';
const NOISE = `
float hash(vec2 q) { q = fract(q * vec2(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
float soft(vec2 q) { vec2 i = floor(q); vec2 f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float cloud(vec2 q) { return soft(q) * 0.55 + soft(q * 2.1 + 7.0) * 0.3 + soft(q * 4.3 + 3.0) * 0.15; }`;
// w is where we are in the world, in the dots everything is drawn with; y counts down.
const PLACE = `precision highp float; varying vec2 p; uniform sampler2D far, stage, men; uniform vec4 view; uniform vec2 world; uniform vec4 lamp[${MANY}]; uniform vec3 tint[${MANY}]; uniform vec4 spot[2]; uniform vec3 team[2]; uniform vec2 gate; uniform float t, ground, pit, dim;
${NOISE}
vec4 at(sampler2D s, vec2 w) { vec2 u = w / world; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) return vec4(0.0); return texture2D(s, u); }
float beam(vec2 w, vec2 from, vec2 to, float wide) { vec2 d = normalize(to - from); vec2 v = w - from; float along = dot(v, d); float off = abs(dot(v, vec2(-d.y, d.x))); float r = 5.0 + along * wide; if (along < 0.0 || off > r) return 0.0; return smoothstep(r, r * 0.25, off) * exp(-along * 0.0034) * (0.72 + 0.4 * cloud(w * 0.02 + vec2(t * 0.25, -t * 0.12))); }
void main() {
  vec2 w = view.xy + p * view.zw; vec2 off = (view.xy + view.zw * 0.5 - world * 0.5) * 0.26; vec2 f = clamp(w - off, vec2(1.0), world - 1.0);
  // The forest: further away, a little out of focus, with mist drifting through
  vec4 s = at(stage, w); vec4 m = at(men, w); vec3 back = vec3(0.0); if (s.a < 0.99) for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; back += texture2D(far, (f + vec2(cos(a), sin(a)) * (i > 3 ? 2.3 : 1.2)) / world).rgb; } back *= 0.125;
  vec2 g = gate - off * 0.0 + off; float near = exp(-length((w - g) * vec2(1.0, 0.72)) * 0.0075); float mist = cloud(vec2(f.x * 0.011 - t * 0.05, f.y * 0.03 + t * 0.02)); float low = smoothstep(ground - 190.0, ground + 30.0, w.y);
  back = back * mix(0.92, 0.62, near) + mix(vec3(0.07, 0.12, 0.13), vec3(0.95, 0.6, 0.25), near) * mist * (0.1 + 0.26 * low) + vec3(1.0, 0.62, 0.26) * near * near * 0.08; back *= 1.0 - dim * 0.88;
  vec2 ray = vec2(beam(w, spot[0].xy, spot[0].zw, 0.13), beam(w, spot[1].xy, spot[1].zw, 0.13)) * (1.0 - dim * 0.7); vec3 air = (team[0] * ray.x + team[1] * ray.y) * 0.24;
  // People get a round body out of their flat shape: the edges tell which way it is turned
  vec2 rim = vec2(0.0); vec3 n = vec3(0.0, 0.0, 1.0); if (m.a > 0.01) { float l1 = at(men, w - vec2(1.6, 0.0)).a, r1 = at(men, w + vec2(1.6, 0.0)).a, u1 = at(men, w - vec2(0.0, 1.6)).a, d1 = at(men, w + vec2(0.0, 1.6)).a; float l2 = at(men, w - vec2(4.5, 0.0)).a, r2 = at(men, w + vec2(4.5, 0.0)).a, u2 = at(men, w - vec2(0.0, 4.5)).a, d2 = at(men, w + vec2(0.0, 4.5)).a;
  rim = vec2(r1 - l1, d1 - u1) * -1.0; vec2 bend = vec2(l2 - r2, u2 - d2) * -1.0; n = normalize(vec3(-bend * 0.9 , 0.85)); } vec3 amb = mix(vec3(0.4, 0.47, 0.54), vec3(0.1, 0.13, 0.17), dim); vec3 onStage = amb; vec3 onMen = amb * (1.32 + 0.75 * smoothstep(pit - 22.0, pit + 14.0, w.y) * (1.0 - dim));
  for (int i = 0; i < ${MANY}; i++) { vec2 d = lamp[i].xy - w; float dist = length(d); float fall = lamp[i].w * pow(max(0.0, 1.0 - dist / lamp[i].z), 1.7); onStage += tint[i] * fall; onMen += tint[i] * fall * (0.35 + 0.95 * max(0.0, dot(n, normalize(vec3(d, 52.0))))); }
  vec3 lit = team[0] * ray.x + team[1] * ray.y; onMen += lit * (0.5 + 0.8 * max(0.0, -n.y)) + (ray.x + ray.y) * 0.42; onStage += lit * 0.6;
  float glows = smoothstep(0.74, 0.96, max(s.r, max(s.g, s.b))); float own = smoothstep(0.86, 1.0, max(m.r, max(m.g, m.b))) * 0.6;
  // Shadows of the people on the stage behind them, and a dark line where feet meet the boards
  float shade = s.a < 0.01 ? 0.0 : (at(men, w + vec2(5.0, -4.0)).a + at(men, w + vec2(7.0, -6.0)).a + at(men, w + vec2(4.0, -8.0)).a) * 0.333; vec3 wood = s.rgb * mix(onStage, vec3(1.25), glows) * (1.0 - 0.42 * shade * (1.0 - glows));
  float down = w.y - ground; if (down > -6.0 && down < 40.0 && s.a > 0.5) { float k = pow(1.0 - clamp(down, 0.0, 40.0) / 40.0, 1.6); vec2 q = vec2(w.x + sin(w.y * 0.8 + t * 1.6) * (0.4 + down * 0.05), 2.0 * ground - w.y - 1.0); vec4 r = at(men, q); vec3 sky = texture2D(far, clamp(vec2(q.x, ground - down * 3.0) - off, vec2(1.0), world - 1.0) / world).rgb; if (down > 0.0) wood += (r.rgb * 0.42 + sky * 0.2 * (1.0 - r.a)) * k * (1.0 - dim * 0.7); }
  vec3 c = back + air * 0.75; c = c * (1.0 - s.a) + wood; vec2 toGate = normalize(g - w + 0.001); float edge = max(0.0, dot(rim, toGate)) * m.a; float above = max(0.0, -rim.y) * m.a;
  vec3 body = m.rgb * mix(onMen, vec3(1.15), own) + (vec3(1.0, 0.72, 0.38) * edge * (0.3 + near * 0.95) + vec3(0.55, 0.7, 0.8) * above * 0.22) * (1.0 - dim * 0.6); c = c * (1.0 - m.a) + body; c += air * 0.4;
  // Fog around the crowd, in front of everybody
  float lowfog = smoothstep(pit - 34.0, pit + 70.0, w.y) * cloud(vec2(w.x * 0.013 + t * 0.09, w.y * 0.022 - t * 0.05)); c = mix(c, vec3(0.13, 0.17, 0.18) + vec3(0.5, 0.32, 0.12) * near, lowfog * 0.62 * (1.0 - dim * 0.6)); gl_FragColor = vec4(c, 1.0);
}`;
const BRIGHT = 'precision mediump float; varying vec2 p; uniform sampler2D img; void main() { vec3 c = texture2D(img, vec2(p.x, 1.0 - p.y)).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.66, 1.1, l), 1.0); }';
const BLUR = 'precision mediump float; varying vec2 p; uniform sampler2D img; uniform vec2 way; void main() { vec2 u = vec2(p.x, 1.0 - p.y); vec3 c = texture2D(img, u).rgb * 0.227; c += (texture2D(img, u + way * 1.385).rgb + texture2D(img, u - way * 1.385).rgb) * 0.316; c += (texture2D(img, u + way * 3.231).rgb + texture2D(img, u - way * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }';
const LENS = `precision highp float; varying vec2 p; uniform sampler2D img, glow, wide; uniform vec2 sun; uniform vec4 shock; uniform float t, flash, shape, jolt, dim;
${NOISE}
vec3 pic(vec2 q) { return texture2D(img, vec2(q.x, 1.0 - q.y)).rgb; }
void main() {
  vec2 q = p; vec2 v = (p - shock.xy) * vec2(shape, 1.0); float d = length(v); float ring = smoothstep(0.075, 0.0, abs(d - shock.z)) * shock.w; q -= v / max(d, 0.001) * ring * 0.035 / vec2(shape, 1.0); // a heavy hit bends the air
  float split = jolt * 0.0022 + ring * 0.006; vec3 c = vec3(pic(q + vec2(split, 0.0)).r, pic(q).g, pic(q - vec2(split, 0.0)).b); vec2 u = vec2(q.x, 1.0 - q.y);
  vec3 rays = vec3(0.0); vec2 s = (vec2(sun.x, 1.0 - sun.y) - u) / 12.0; vec2 k = u + s * hash(p * 913.0 + t); float w = 1.0; for (int i = 0; i < 12; i++) { rays += texture2D(glow, k).rgb * w; k += s; w *= 0.91; } c += rays * 0.0225 * (1.0 - dim); c += texture2D(glow, u).rgb * 0.3 + texture2D(wide, u).rgb * 0.36;
  c += flash * vec3(1.0, 0.94, 0.84) * 0.3; c = max(c, 0.0); c = clamp(c * (1.0 + c * 0.1) / (1.0 + c * 0.42) * 1.16, 0.0, 1.0); float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.16); c = mix(c * vec3(0.9, 1.03, 1.12), c * vec3(1.07, 1.0, 0.92), smoothstep(0.08, 0.6, l)); c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.42);
  vec2 e = p - 0.5; c *= 1.0 - dot(e, e) * 0.85; c += (hash(p * 731.0 + fract(t)) - 0.5) * 0.022; gl_FragColor = vec4(c, 1.0);
}`;

// Returns null where a browser cannot do this; the plain picture is used then.
export function createLight(canvas, world) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) return null; let kit = null; let size = [0, 0]; let gone = false;
  function make() {
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const program = (first, src) => { const q = gl.createProgram(); gl.attachShader(q, shader(gl.VERTEX_SHADER, first)); gl.attachShader(q, shader(gl.FRAGMENT_SHADER, src)); gl.bindAttribLocation(q, 0, 'a'); gl.linkProgram(q); const at = {}; for (let i = 0; i < gl.getProgramParameter(q, gl.ACTIVE_UNIFORMS); i += 1) { const name = gl.getActiveUniform(q, i).name.replace('[0]', ''); at[name] = gl.getUniformLocation(q, name); } return { q, at }; };
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const texture = (kind) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, kind], [gl.TEXTURE_MAG_FILTER, kind], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
    const press = createPress(gl, program, texture); kit = { place: program(CORNERS, PLACE), bright: program(CORNERS, BRIGHT), blur: program(CORNERS, BLUR), lens: program(CORNERS, LENS), far: texture(gl.LINEAR), stage: press.paper(...world), men: press.paper(...world), rooms: {}, texture, buffer }; size = [0, 0];
  }
  function room(name, w, h) { const x = kit.texture(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); const old = kit.rooms[name]; if (old) { gl.deleteTexture(old.x); gl.deleteFramebuffer(old.f); } kit.rooms[name] = { x, f, w, h }; }
  try { make(); } catch (e) { console.warn('No lighting:', e.message); return null; } canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gone = true; }); canvas.addEventListener('webglcontextrestored', () => { make(); gone = false; });
  const lamps = new Float32Array(MANY * 4); const tints = new Float32Array(MANY * 3);
  const to = (r) => { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : canvas.width, r ? r.h : canvas.height); }; const use = (unit, x) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); }; const fill = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  const load = (unit, x, c) => { use(unit, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };
  return {
    get stage() { return kit.stage; }, get men() { return kit.men; },
    // o: { far (a canvas, only when it changed), built (the stage has been painted again), view, lamps: [[x, y, radius, strength, [r, g, b]]], spots, teams, gate, ground, pit, t, dim, flash, jolt, shock }
    draw(o) {
      if (gone) return; const { width: w, height: h } = canvas; if (size[0] !== w || size[1] !== h) { size = [w, h]; const q = [Math.max(2, w >> 2), Math.max(2, h >> 2)]; const e = [Math.max(2, w >> 3), Math.max(2, h >> 3)]; room('all', w, h); room('a', ...q); room('b', ...q); room('c', ...e); room('d', ...e); } const { all, a, b, c, d } = kit.rooms;
      lamps.fill(0); tints.fill(0); lamps.forEach((_, i) => { if (i % 4 === 2) lamps[i] = 1; }); o.lamps.slice(0, MANY).forEach(([x, y, r, k, tint], i) => { lamps.set([x, y, r, k], i * 4); tints.set(tint, i * 3); });
      if (o.built) kit.stage.print(); kit.men.print(); gl.bindBuffer(gl.ARRAY_BUFFER, kit.buffer); for (let i = 1; i < 3; i += 1) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); let { q, at } = kit.place; gl.useProgram(q); if (o.far) load(0, kit.far, o.far); else use(0, kit.far); use(1, kit.stage.x); use(2, kit.men.x); gl.uniform1i(at.far, 0); gl.uniform1i(at.stage, 1); gl.uniform1i(at.men, 2); gl.uniform4fv(at.view, o.view); gl.uniform2fv(at.world, world); gl.uniform4fv(at.lamp, lamps); gl.uniform3fv(at.tint, tints); gl.uniform4fv(at.spot, o.spots); gl.uniform3fv(at.team, o.teams); gl.uniform2fv(at.gate, o.gate); gl.uniform1f(at.t, o.t % 600); gl.uniform1f(at.ground, o.ground); gl.uniform1f(at.pit, o.pit); gl.uniform1f(at.dim, o.dim); to(all); fill();
      ({ q, at } = kit.bright); gl.useProgram(q); use(0, all.x); gl.uniform1i(at.img, 0); to(a); fill(); ({ q, at } = kit.blur); gl.useProgram(q); gl.uniform1i(at.img, 0); for (const [from, dest, dx, dy] of [[a, b, 1, 0], [b, a, 0, 1], [a, c, 1.5, 0], [c, d, 0, 1.5], [d, c, 2.6, 0], [c, d, 0, 2.6]]) { use(0, from.x); gl.uniform2f(at.way, dx / from.w, dy / from.h); to(dest); fill(); }
      ({ q, at } = kit.lens); gl.useProgram(q); use(0, all.x); use(1, a.x); use(2, d.x); gl.uniform1i(at.img, 0); gl.uniform1i(at.glow, 1); gl.uniform1i(at.wide, 2); gl.uniform2f(at.sun, (o.gate[0] - o.view[0]) / o.view[2], (o.gate[1] - o.view[1]) / o.view[3]); gl.uniform4fv(at.shock, o.shock); gl.uniform1f(at.t, o.t % 60); gl.uniform1f(at.flash, o.flash); gl.uniform1f(at.shape, w / h); gl.uniform1f(at.jolt, o.jolt); gl.uniform1f(at.dim, o.dim); to(null); fill();
    },
  };
}
