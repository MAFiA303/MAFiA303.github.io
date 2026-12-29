// Everything here is made in the browser: nothing is a recording. Picking is a
// soft knock on the guitar, and while somebody solos it sounds like them. The
// loud amp is kept for big moments.

import { riffOf, step as playStep } from './riffs.js?v=29';

let ctx = null; let rig = null; let out = null; let loud = 0.8;
let tune = { root: 45, notes: [0] }; let step = 0; let last = -1; let lastTap = -1;

// 0 is silent, 1 is full volume. Ears hear the square as an even slope.
export const setSound = (v) => { loud = v * v * 0.8; if (out) out.gain.setTargetAtTime(loud, ctx.currentTime, 0.03); };
export const setTune = (v) => { tune = v; step = 0; };

const RATE = 48000; // everything is worked out at this rate, whatever the speakers run at

// One plucked string. The loop filter's delay is set exactly, so every note is in tune.
// It is worked out in full detail and handed over with every two dots made one: no speaker in here
// lets anything through that would need more.
let desk = new Float32Array(0); // where all strings are worked out, so that none leaves half a megabyte behind
function string(midi, ring, soft, rate = RATE) {
  const P = rate / (440 * 2 ** ((midi - 69) / 12)); const M = Math.floor(P - 0.5); const m = P - M;
  const h2 = (0.25 + m * m - m) / 2; const h1 = m - 2 * h2; const h0 = 1 - h1 - h2;
  const keep = 10 ** ((-3 * P) / (rate * ring)); const n = Math.floor((rate * Math.min(2.6, ring * 0.9)) / 2) * 2; if (desk.length < n) desk = new Float32Array(n); const d = desk;
  // The pick: a rounded push a fifth of the way along the string, with a little grit.
  const wide = P * soft; const back = Math.round(P * 0.2); let low = 0; let top = 0; const a = keep * h0; const b = keep * h1; const c = keep * h2;
  const push = (k) => (k >= 0 && k < wide ? 0.5 - 0.5 * Math.cos((k / wide) * Math.PI * 2) : 0); const picked = Math.min(n, Math.max(M + 3, Math.ceil(P * 1.3)));
  for (let k = 0; k < picked; k += 1) {
    let v = 0;
    if (k < P * 1.3) { low += ((Math.random() * 2 - 1) - low) * 0.25; v = push(k) - push(k - back) + (k < P ? low * 0.16 : 0); }
    if (k > M + 2) v += a * d[k - M] + b * d[k - M - 1] + c * d[k - M - 2];
    d[k] = v; top = Math.max(top, Math.abs(v));
  }
  // From here on the string only feeds itself, so it can only get quieter.
  for (let k = picked, q = picked - M; k < n; k += 1, q += 1) d[k] = a * d[q] + b * d[q - 1] + c * d[q - 2];
  const out = new Float32Array(n / 2); const fade = Math.min(n, Math.floor(rate * 0.08)) / 2; const level = 0.5 / top;
  for (let k = 0, q = 0; k < out.length; k += 1, q += 2) out[k] = (d[q] + d[q + 1]) * level; for (let k = 1; k <= fade; k += 1) out[out.length - k] *= k / fade;
  return out;
}

export function buildRig(c, to) {
  const filter = (type, f, q = 0.7, gain = 0) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; return b; };
  const level = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
  const chain = (...nodes) => { nodes.reduce((a, b) => { a.connect(b); return b; }); return nodes[0]; };
  const push = (k) => { const d = c.createWaveShaper(); d.oversample = '4x'; d.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh(((i - 1024) / 1024) * k)); return d; };
  const speaker = (v, wet = 1) => { const g = level(v); g.connect(to); if (wet) g.connect(level(wet)).connect(room); return g; };
  // The room: a short, dark echo.
  const length = Math.floor(c.sampleRate * 1.5); const air = c.createBuffer(2, length, c.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) { const d = air.getChannelData(ch); let low = 0; for (let i = 0; i < length; i += 1) { const t = i / length; low += ((Math.random() * 2 - 1) - low) * (0.32 - 0.24 * t); const left = 1 - t; d[i] = low * left * left * left * (i < 300 ? i / 300 : 1); } }
  const room = c.createConvolver(); room.buffer = air; const wet = level(0.34); room.connect(wet).connect(to);
  const clean = chain(filter('highpass', 75), filter('peaking', 1500, 0.6, 5), filter('lowpass', 3600, 0.6), speaker(0.42));
  // The amp: pushed gently, with the fizz cut off steeply as a real speaker does.
  const amp = chain(filter('highpass', 85), level(4), push(3.2), filter('peaking', 1300, 0.7, 5), filter('lowpass', 2900, 0.7), filter('lowpass', 3400, 0.7), speaker(0.15));
  // The same amp under a palm: short, thick and nearly dry.
  const palm = chain(filter('highpass', 60), filter('lowpass', 1000, 0.5), level(6), push(3.2), filter('peaking', 140, 0.8, 4), filter('peaking', 1200, 0.8, 4), filter('lowpass', 2300, 0.7), filter('lowpass', 3000, 0.7), speaker(0.078, 0.2));
  // A singing lead with a short echo.
  const leadOut = speaker(0.2, 0.7); const echo = c.createDelay(1); echo.delayTime.value = 0.31; leadOut.connect(echo); chain(echo, filter('lowpass', 1600), level(0.32), echo); echo.connect(level(0.3)).connect(to);
  const lead = chain(filter('highpass', 150), level(3), push(2), filter('peaking', 900, 0.7, 4), filter('lowpass', 2600, 0.6), leadOut);
  // Everything open, and as wide as the hall.
  const wide = chain(filter('highpass', 110), filter('peaking', 2200, 0.7, 3), filter('lowpass', 3600, 0.6), speaker(0.26, 2.2));
  const cache = new Map(); let held = 0; const MOST = 20e6; // bytes of finished notes; past that the oldest go
  const ringing = []; const layers = [];

  function pluck(midi, { at = c.currentTime, gain = 0.5, ring = 2.4, soft = 0.18, pan = 0, cents = 0, slide = 0, glide = 0.09, into = clean } = {}) {
    midi = Math.round(midi) || 45; // one bad number would silence everything after it
    // Three takes of each note, so repeats never sound copied.
    const key = `${midi} ${ring} ${soft} ${Math.floor(Math.random() * 3)}`; let b = cache.get(key);
    if (!b) { const d = string(midi, ring, soft); b = c.createBuffer(1, d.length, RATE / 2); b.copyToChannel(d, 0); cache.set(key, b); held += b.length * 4; for (const [old, x] of cache) { if (held < MOST) break; cache.delete(old); held -= x.length * 4; } }
    const src = c.createBufferSource(); src.buffer = b; src.detune.value = cents; if (slide) { src.detune.setValueAtTime(cents - slide * 100, at); src.detune.linearRampToValueAtTime(cents, at + glide); } const g = c.createGain(); g.gain.setValueAtTime(gain, at);
    if (c.createStereoPanner && pan) { const p = c.createStereoPanner(); p.pan.value = pan; src.connect(g).connect(p).connect(into); } else src.connect(g).connect(into);
    src.start(at); return g;
  }
  // Keeps only so many notes ringing; the oldest are let go.
  const keep = (list, most, note, at) => { list.push(note); if (list.length > most) list.shift().gain.setTargetAtTime(0, at, 0.09); };

  // A palm on the guitar: the few low tones of its body, and strings too damped
  // to ring. Ten takes, none quite alike, so a thousand picks don't wear out.
  let lastTake = 0; const takes = Array.from({ length: 10 }, (_, take) => {
    const n = Math.floor(RATE * 0.2); const b = c.createBuffer(1, n, RATE); const d = b.getChannelData(0); const vary = (a, z) => a + Math.random() * (z - a);
    const damped = string([40, 45, 50, 55, 59][take % 5], 0.14, 0.32); const body = [[112, 0.028, 0.45], [207, 0.024, 1], [301, 0.019, 0.8], [446, 0.014, 0.5], [688, 0.009, 0.28]].map(([f, sec, k]) => [f * vary(0.96, 1.04) * Math.PI * 2, sec * vary(0.9, 1.15), k * vary(0.75, 1.25)]);
    // Every tone of the body is a wheel that turns and shrinks a little with each step, which saves working out sines.
    for (const [w, sec, k] of body) { const shrink = Math.exp(-1 / (sec * RATE)); const turn = 2 * shrink * Math.cos(w / RATE); const loss = shrink * shrink; let y0 = 0; let y1 = k * shrink * Math.sin(w / RATE); for (let i = 0; i < n; i += 1) { d[i] += y0; const y2 = turn * y1 - loss * y0; y0 = y1; y1 = y2; } }
    const grow = Math.exp(-1 / (0.001 * RATE)); const die = Math.exp(-1 / (0.004 * RATE)); let soft = 1; let hiss = 0.5; let low = 0; let top = 0;
    for (let i = 0; i < n; i += 1) { low += ((Math.random() * 2 - 1) - low) * 0.2; const v = (d[i] * (1 - soft) + low * hiss + (damped[i >> 1] || 0) * 0.65) * Math.min(1, (n - i) / 900); d[i] = v; soft *= grow; hiss *= die; if (v > top) top = v; else if (-v > top) top = -v; }
    for (let i = 0; i < n; i += 1) d[i] /= top; return b;
  });
  function knock({ at = c.currentTime, gain = 0.3, pitch = 1 } = {}) {
    lastTake = (lastTake + 1 + Math.floor(Math.random() * 8)) % 10; const src = c.createBufferSource(); src.buffer = takes[lastTake]; src.playbackRate.value = pitch * (0.96 + Math.random() * 0.08); src.connect(level(gain)).connect(to); src.start(at);
  }
  // Drum skins and a brushed cymbal, played with soft hands.
  function skin(f, { at = c.currentTime, gain = 0.3, sec = 0.2 } = {}) {
    for (const [m, k, long] of [[1, 1, sec], [1.6, 0.4, sec * 0.55]]) { const o = c.createOscillator(); const g = c.createGain(); o.frequency.setValueAtTime(f * m * 1.35, at); o.frequency.exponentialRampToValueAtTime(f * m, at + 0.05); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain * k, at + 0.004); g.gain.exponentialRampToValueAtTime((gain * k) / 1000, at + long); o.connect(g).connect(to); g.connect(room); o.start(at); o.stop(at + long); }
  }
  const hiss = c.createBuffer(1, RATE / 2, RATE); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3 * Math.min(1, i / 200); }
  const brushed = chain(filter('highpass', 1800), filter('lowpass', 5200, 0.5), to);
  function brush({ at = c.currentTime, gain = 0.05 } = {}) { const src = c.createBufferSource(); src.buffer = hiss; src.connect(level(gain)).connect(brushed); src.start(at); }

  // A slow doom guitar: tuned low, thick fuzz, one note at a time. Every note slides up
  // into place and pushes the last one aside.
  const fuzz = chain(filter('highpass', 48), filter('lowpass', 1500, 0.5), level(7), push(2.6), filter('peaking', 180, 0.8, 3), filter('peaking', 700, 0.7, 4), filter('lowpass', 1700, 0.7), filter('lowpass', 2200, 0.7), level(0.52), speaker(0.15, 0.8));
  let slow = [];
  function doom(midi, { at = c.currentTime, gain = 0.5, ring = 2.6, slide = 2, five = false, sour = false } = {}) {
    for (const g of slow) { g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(0, at, 0.045); }
    slow = (sour ? [[0, 1], [7, 0.45], [15, 0.4]] : five ? [[0, 1], [7, 0.6]] : [[0, 1], [12, 0.22]]).map(([n, k]) => pluck(midi + n, { at, gain: gain * k, ring, soft: 0.3, slide, into: fuzz }));
  }

  return {
    c, pluck, knock, skin, brush, doom, to, room,
    note(midi, opts) { keep(ringing, 5, pluck(midi, opts), opts?.at ?? c.currentTime); },
    chord(root, { at = c.currentTime, gain = 1, ring = 3 } = {}) { for (const [n, k] of [[0, 1], [7, 0.8], [12, 0.6]]) for (const cents of [-4, 4]) pluck(root + n, { at: at + (n / 12) * 0.018, gain: gain * k * 0.42, ring, soft: 0.22, cents, into: amp }); },
    chug(root, { at = c.currentTime, gain = 1 } = {}) { for (const [n, k] of [[0, 1], [7, 0.75]]) pluck(root + n, { at, gain: gain * k * 0.5, ring: 0.34, soft: 0.3, into: palm }); },
    sing(midi, opts) { return pluck(midi, { ring: 1.1, soft: 0.26, ...opts, into: lead }); },
    layer(midi, { at = c.currentTime, gain = 0.2 } = {}) { for (const d of [-1, 1]) keep(layers, 18, pluck(midi, { at: at + (d > 0 ? 0.012 : 0), gain, ring: 3.2, soft: 0.24, cents: d * 6, pan: d * 0.7, into: wide }), at); },
  };
}

// Browsers allow no sound before the first tap or key press, and opening the speakers takes them a moment.
// So the first tap is drawn first, the engine is built right behind it in two steps, and then plays what was asked for.
let tries = 3; let coming = 0; const asked = [];
function build() {
  try {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume().catch(() => {}); coming = setTimeout(build, 20); return; }
    out = ctx.createGain(); out.gain.value = loud;
    const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -16; soft.ratio.value = 3; out.connect(soft).connect(ctx.destination); rig = buildRig(ctx, out);
  } catch { tries -= 1; coming = 0; ctx?.close?.().catch(() => {}); ctx = null; out = null; return; }
  wake(); for (const [name, arg, at] of asked.splice(0)) if (performance.now() - at < 1000) play(name, arg);
}
export function wake() {
  if (!loud) return;
  if (!rig) { if (tries && navigator.userActivation?.hasBeenActive !== false) coming ||= setTimeout(build, 40); return; }
  if (ctx.state !== 'running') { wokeAt ||= performance.now(); ctx.resume().catch(() => {}); } heard();
}
// The engine takes power even in silence. It rests when nothing has played for a while, and at once when
// the page is out of sight. The next sound wakes it.
const REST = 8000; let wokeAt = 0; let heardAt = 0; let resting = 0;
function heard() { heardAt = performance.now(); resting ||= setTimeout(rest, REST); }
function rest() {
  resting = 0; if (!rig) return; const left = REST - (performance.now() - heardAt);
  if (left > 50 || playing) { resting = setTimeout(rest, Math.max(500, left)); return; }
  wokeAt = 0; if (ctx.state === 'running') ctx.suspend().catch(() => {});
}
export function hush() { playing = null; heardAt = -9e9; clearTimeout(resting); rest(); }

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const low = () => (tune.root > 44 ? tune.root - 12 : tune.root); // the band's lowest string

/* ---------- A riff, in time, for as long as somebody plays it ---------- */

let playing = null; let clock = 0; // { id, riff, part, i, next, until, loop }
function roll() {
  const t = rig.c.currentTime; if (playing && playing.next < t - 0.3) playing = null; // the tab was asleep
  while (playing && playing.next < t + 0.14) {
    if (playing.next > playing.until) { playing = null; break; }
    playStep(rig, playing.riff, playing.part[playing.i], playing.next); const [first] = playing.part[playing.i]; if (first && 'cdel'.includes(first[0])) [, playing.chord] = first; playing.next += playing.riff.sec; playing.i += 1;
    if (playing.i === playing.part.length) { if (playing.then) { playing.part = playing.then; playing.then = null; playing.i = 0; } else if (playing.loop) playing.i = 0; else playing = null; }
  }
  if (!playing) { clearInterval(clock); clock = 0; }
}
// Starts a riff, or keeps the same one going for `sec` more seconds. The first note comes at once.
function jam(id, part, sec) {
  const t = rig.c.currentTime; if (playing?.solid) return; if (playing?.id === id && playing.part === riffOf(id)[part]) { playing.until = Math.max(playing.until, t + sec); return; }
  const riff = riffOf(id); playing = { id, riff, part: riff[part], i: 0, next: t + 0.01, until: t + sec, loop: true, chord: 0 }; roll(); clock ||= setInterval(roll, 40);
}
// What a soloist walks on to, and what your picks keep alive.
const SOLO = { sharkas: ['orphic', 'loop'], mikael: ['opeth', 'quiet'], james: ['metallica', 'loop'], devin: ['devin', 'loop'], john: ['dream', 'loop'], clem: ['clem', 'loop'], bursheh: ['bursheh', 'loop'] };
const JAM = 0.75; // how long it goes on after a pick

// A run up and down a scale that carries on where the last pick left it.
let run = { i: 4, dir: 1, at: 0 }; let doomAt = 0; let finger = 0;
function shred(r, at, scale, count, gap, steps, opts) {
  if (run.at > at + 1) run.at = at; let t = Math.max(at, run.at); if (t - at > 0.2) return;
  for (let k = 0; k < count; k += 1) { const by = pickOne(steps) * run.dir; run.i += by; if (run.i > 14) { run.i = 13; run.dir = -1; } else if (run.i < 1) { run.i = 2; run.dir = 1; } r.sing(tune.root + 12 + scale[run.i % 7] + 12 * Math.floor(run.i / 7), { at: t, ...opts, gain: opts.gain * (k ? 0.85 : 1) }); t += gap; }
  run.at = t;
}
// What your picks sound like while each of them has the stage.
const HANDS = {
  // Two or three quick notes for each slow one the band manages. Left-handed, so from the other side.
  saad(r, at, quick) { if (at - doomAt > 2.3 || at < doomAt) { doomAt = at; r.chord(low(), { at, gain: 0.26, ring: 2.4 }); } shred(r, at, [0, 2, 3, 5, 7, 8, 11], quick > 0.4 ? 2 : 3, 0.07, [2, -1, 1, 1], { gain: 0.115, pan: 0.45 }); },
  // Every pick adds two more strings to the wall, out of the chord that is standing.
  devin(r, at, quick) { for (const i of [0, 1]) r.layer(36 + (playing?.chord || 0) + pickOne([12, 16, 19, 24, 28, 31]), { at: at + i * 0.03, gain: 0.2 - quick * 0.08 }); },
  // Your picks are his drums, one after the other.
  qais(r) { finger = (finger + 1) % 16; SOUNDS.drum(r, ['kick', 'hat', 'snare', 'hat', 'kick', 'kick', 'snare', 'hat', 'kick', 'snare', 'kick', 'hat', 'snare', 'snare', 'kick', 'crash'][finger]); },
};
const SKINS = { kick: [62, 0.4, 0.24], snare: [186, 0.2, 0.15], hat: [252, 0.16, 0.12], crash: [118, 0.26, 0.26] };
let lastHand = -1;
const SOUNDS = {
  // Picking and buying: soft knocks, a little quieter the faster they come.
  tap(r, squeal) {
    const now = r.c.currentTime; if (now >= lastTap && now - lastTap < 0.05) return; const quick = Math.min(1, Math.max(0, 1 - (now - lastTap) / 0.3)); lastTap = now;
    r.knock({ gain: 0.34 - quick * 0.08 }); if (squeal) r.knock({ at: now + 0.07, gain: 0.24, pitch: 1.5 });
  },
  hand(r, { id, loud }) {
    const now = r.c.currentTime; if (now >= lastTap && now - lastTap < 0.05) return; const quick = Math.min(1, Math.max(0, 1 - (now - lastTap) / 0.3)); lastTap = now; lastHand = now; HANDS[id]?.(r, now, quick); if (!SOLO[id]) return;
    // The band plays, and your pick is heard on top of it. Mikael is quiet until he isn't.
    const [riff, part] = SOLO[id]; jam(riff, id === 'mikael' && loud ? 'loop' : part, JAM); if (id !== 'devin') r.knock({ gain: 0.13 - quick * 0.04 });
  },
  buy(r) { r.knock({ gain: 0.32, pitch: 0.78 }); },
  // One note of the band's own melody, for solos.
  note(r) {
    const now = r.c.currentTime; if ((now >= last && now - last < 0.06) || (now >= lastHand && now - lastHand < 0.4)) return; if (now - last > 3) step = 0; // your own picks go first
    const quick = Math.min(1, Math.max(0, 1 - (now - last) / 0.3)); last = now; const n = tune.notes[step % tune.notes.length]; step += 1;
    r.note(tune.root + n, { gain: (0.5 - quick * 0.14) * (0.88 + Math.random() * 0.12), soft: 0.15, pan: ((step % 5) - 2) * 0.12, cents: Math.random() * 4 - 2 });
  },
  gear(r) { const t = r.c.currentTime; r.pluck(tune.root + 12, { at: t, gain: 0.3, ring: 0.3 }); r.pluck(tune.root + 19, { at: t + 0.09, gain: 0.3, ring: 0.9 }); },
  trophy(r) { const t = r.c.currentTime; [12, 19, 24].forEach((n, i) => r.pluck(tune.root + n, { at: t + i * 0.1, gain: 0.24, ring: 1.6, soft: 0.3 })); },
  gold(r) { const t = r.c.currentTime; [12, 15, 19, 24, 27].forEach((n, i) => r.pluck(tune.root + n, { at: t + i * 0.075, gain: 0.26, ring: 1.8, soft: 0.28 })); },
  poser(r) { const t = r.c.currentTime; [7, 3, -2].forEach((n, i) => r.pluck(tune.root + n, { at: t + i * 0.17, gain: 0.34, ring: 0.8, soft: 0.25 })); },
  // A soloist walks on. Two bars or so, then it is up to you.
  solo(r, id) {
    const t = r.c.currentTime; if (SOLO[id]) { jam(...SOLO[id], 2.4); return; }
    if (id === 'saad') { doomAt = t; r.chord(low(), { at: t, gain: 0.3, ring: 2.6 }); shred(r, t + 0.1, [0, 2, 3, 5, 7, 8, 11], 16, 0.075, [2, -1, 1, 1], { gain: 0.12, pan: 0.45 }); return; }
    ['snare', 'snare', 'kick', 'snare', 'kick', 'kick', 'snare', 'crash'].forEach((name, i) => { const [f, gain, sec] = SKINS[name]; r.skin(f, { at: t + i * 0.11, gain, sec }); });
  },
  // The band whose stage this is says hello, once. The apocalypse lets nobody interrupt it.
  riff(r, id) { const riff = riffOf(id); const t = r.c.currentTime; playing = { id: `${id} hello`, riff, part: riff.start || riff.loop, then: riff.start && riff.quiet === undefined ? riff.loop : null, i: 0, next: t + 0.02, until: t + 60, loop: false, chord: 0, solid: id === 'doomsday' }; roll(); clock ||= setInterval(roll, 40); },
  // One note for each thing that is running.
  combo(r, n = 3) { const t = r.c.currentTime; [0, 7, 12, 15, 19, 24].slice(0, n + 1).forEach((k, i) => r.pluck(tune.root + k, { at: t + i * 0.055, gain: 0.3, ring: 1.8, soft: 0.24, pan: (i % 2) * 0.4 - 0.2 })); },
  drum(r, name) { const [f, gain, sec] = SKINS[name]; const loose = 0.96 + Math.random() * 0.08; r.skin(f * loose, { gain: gain * (0.8 + Math.random() * 0.2), sec }); if (name === 'crash') r.brush(); },
  // The band's slow hit while Adam wakes the dead, unless the riff has it already.
  doom(r) { const at = r.c.currentTime; if (playing || (at >= lastHand && at - lastHand < 0.12)) return; doomAt = at; r.doom(low(), { at, gain: 0.52, ring: 3, five: true, slide: 1 }); },
  // Bursheh goes down a floor.
  drop(r) { r.skin(58, { gain: 0.4, sec: 0.5 }); r.brush({ gain: 0.03 }); },
  // Everything else here is minor. Luck is not.
  lucky(r, later = 0) { const t = r.c.currentTime + later; [12, 16, 19, 24, 28, 31].forEach((n, i) => r.pluck(tune.root + n, { at: t + i * 0.06, gain: 0.25, ring: 1.7, soft: 0.28, pan: (i % 2) * 0.5 - 0.25 })); },
  // Clem's last note, and every glass in the room.
  glass(r) { const t = r.c.currentTime; [36, 43, 39, 48, 41, 46, 51].forEach((n, i) => r.pluck(tune.root + n, { at: t + i * 0.045 + Math.random() * 0.03, gain: 0.13, ring: 0.7, soft: 0.2, pan: Math.random() * 1.2 - 0.6 })); },
  chord(r, gain = 1) { r.chord(tune.root > 44 ? tune.root - 12 : tune.root, { gain }); },
  // Something large, humming quietly overhead.
  ship(r) { const t = r.c.currentTime; for (const f of [73.4, 77.8, 110]) { const o = r.c.createOscillator(); const g = r.c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.06, t + 2.4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 2.6); o.connect(g); g.connect(r.to); g.connect(r.room); o.start(t); o.stop(t + 2.7); } },
  split(r) { const t = r.c.currentTime; [12, 10, 7, 3, 0].forEach((n, i) => r.pluck(tune.root + n, { at: t + i * 0.24, gain: 0.36, ring: 2 })); r.chord(tune.root > 44 ? tune.root - 12 : tune.root, { at: t + 1.25, gain: 0.8 }); },
};
export const perform = (r, name, arg) => SOUNDS[name](r, arg);
export function play(name, arg) {
  if (!loud || document.hidden) return; if (!rig) { if (asked.length < 4) asked.push([name, arg, performance.now()]); wake(); return; }
  // While it is still waking up, notes may line up for a moment, but not for longer.
  if (ctx.state === 'running') wokeAt = 0; else { wake(); if (performance.now() - wokeAt > 400) return; }
  heard(); perform(rig, name, arg);
}
