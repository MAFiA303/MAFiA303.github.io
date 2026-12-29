// The rules of the fight. Two devices run this at the same time and only tell each other which buttons
// are down, so the same buttons must always give the same fight, to the last bit: no Math.random, no
// sines, no clock, no page. Sixty steps are one second.

export const W = 480; export const H = 270; export const FLOOR = 176; export const PIT = 214; // the boards, and the hands of the crowd
export const LEFT = 1; export const RIGHT = 2; export const JUMP = 4; export const HIT = 8; export const AGAIN = 16;
export const COL = 10; export const COLS = W / COL; export const FULL = 1000; export const WIN = 3;
// The stage loses a piece on both sides at each of these moments, and shakes for a while before.
export const FALLS = [900, 1620, 2340]; export const WARN = 110; const PIECE = 36; const FROM = 132; const TO = 348;

export const CAST = {
  // Quick and light. His solo leaves a trail of notes that hurts.
  saad: { run: 2.5, jump: 5.7, wind: 4, open: 5, rest: 9, reach: 31, far: 3.35, high: 3.3, gives: 1.08, solo: 210 },
  // Slow and heavy. His solo puts out the lights, and hands come up through the floor.
  sharkas: { run: 2.02, jump: 5.4, wind: 7, open: 5, rest: 12, reach: 39, far: 4.35, high: 3.8, gives: 0.85, solo: 270 },
};

const fighter = (i) => ({ x: i ? 292 : 188, y: FLOOR, vx: 0, vy: 0, face: i ? -1 : 1, ground: 1, late: 0, air: 1, hop: 0, wantJump: 0, wantHit: 0, held: 0, swing: 0, did: 0, stun: 0, root: 0, safe: 0, carried: 0, free: 0, trips: 0, tug: 0, sore: 0, solo: 0, charge: 0 });
// Whose fans stand where. Your own are next to your side of the stage, theirs are behind them, by the exit.
function seats() { const f = new Uint8Array(COLS); for (let c = 0; c < COLS; c += 1) { const left = c < COLS / 2; const near = left ? c > 5 : c < COLS - 6; f[c] = left === near ? 0 : 1; } return f; }
export function create(seed = 1, who = ['saad', 'sharkas']) { return { t: 0, seed: seed | 0 || 1, phase: 'ready', wait: 0, score: [0, 0], who: [...who], round: 0, stop: 0, won: -1, last: [0, 0], again: [0, 0], fans: seats(), p: [fighter(0), fighter(1)], notes: [], hands: [] }; }
export function copy(s) { return { ...s, score: [...s.score], who: [...s.who], last: [...s.last], again: [...s.again], fans: s.fans.slice(), p: [{ ...s.p[0] }, { ...s.p[1] }], notes: s.notes.map((n) => ({ ...n })), hands: s.hands.map((h) => ({ ...h })) }; }
// One number for a whole state, to see whether both devices still agree.
export function sum(s) {
  let h = 2166136261; const add = (v) => { h = Math.imul(h ^ (v * 4096) | 0, 16777619); };
  add(s.t); add(s.round); add(s.wait); add(s.stop); add(s.seed / 8192); s.score.forEach(add); s.fans.forEach(add); add(s.phase.length);
  for (const p of s.p) for (const k in p) add(p[k]); for (const l of [s.notes, s.hands]) { add(l.length); for (const o of l) for (const k in o) add(o[k]); }
  return h >>> 0;
}

export const fallen = (s) => { let n = 0; for (const at of FALLS) if (s.round >= at) n += 1; return n; };
export const edges = (s) => { const n = fallen(s); return n > 2 ? [W / 2, W / 2] : [FROM + n * PIECE, TO - n * PIECE]; };
export function floors(s) {
  const n = fallen(s); const list = []; const [a, b] = edges(s); if (b > a) list.push([a, b, FLOOR]);
  if (n < 1) list.push([138, 186, 126], [294, 342, 126]); if (n < 2) list.push([204, 276, 84]); return list;
}
const seat = (x) => Math.max(0, Math.min(COLS - 1, Math.floor(x / COL)));
const chance = (s) => { let x = s.seed; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; s.seed = x | 0 || 1; return (x >>> 0) / 4294967296; };
// The n nearest fans who can see it change their minds.
function convince(s, i, x, n, say) {
  const [a, b] = edges(s); let left = n;
  for (let d = 0; d < COLS && left; d += 1) for (const c of d ? [seat(x) - d, seat(x) + d] : [seat(x)]) { const at = c * COL + COL / 2; if (left && c >= 0 && c < COLS && s.fans[c] !== i && !(at > a && at < b)) { s.fans[c] = i; left -= 1; say('fan', i, at, PIT); } }
}

function newRound(s) { s.phase = 'ready'; s.wait = 0; s.round = 0; s.stop = 0; s.won = -1; s.fans = seats(); const keep = s.p.map((p) => p.charge); s.p = [fighter(0), fighter(1)]; s.p.forEach((p, i) => { p.charge = Math.floor(keep[i] / 2); }); s.notes = []; s.hands = []; }

// buttons: [player 0, player 1]. say(what, who, x, y, strength) is for sounds and sparks only.
export function step(s, buttons, say = () => {}) {
  s.t += 1; const down = [0, 1].map((i) => buttons[i] & ~s.last[i]); s.last = [buttons[0], buttons[1]];
  if (s.phase === 'over') {
    for (const i of [0, 1]) if (buttons[i] & AGAIN) s.again[i] = 1;
    if (s.again[0] && s.again[1]) { s.who.reverse(); s.score = [0, 0]; s.again = [0, 0]; s.p.forEach((p) => { p.charge = 0; }); newRound(s); } return;
  }
  if (s.phase === 'ready') { s.wait += 1; if (s.wait >= 100) { s.phase = 'fight'; s.wait = 0; say('fight', -1, W / 2, FLOOR); } return; }
  if (s.phase === 'point') { s.wait += 1; if (s.wait >= 120) { if (Math.max(...s.score) >= WIN) { s.phase = 'over'; s.wait = 0; say('over', s.won, W / 2, FLOOR); } else newRound(s); } return; }
  for (const i of [0, 1]) { const p = s.p[i]; if (down[i] & JUMP) p.wantJump = 7; if (down[i] & HIT) p.wantHit = 7; p.held = buttons[i] & HIT ? p.held + 1 : 0; }
  if (s.stop > 0) { s.stop -= 1; return; } // everything stands still for a moment when a hit lands
  s.round += 1; for (const at of FALLS) { if (s.round === at - WARN) say('crack', -1, W / 2, FLOOR); if (s.round === at) say('fall', FALLS.indexOf(at), W / 2, FLOOR); }
  for (const i of [0, 1]) move(s, i, buttons[i], down[i], say);
  fight(s, say); solos(s, say);
  const out = s.p.map((p) => p.x < -12 || p.x > W + 12);
  if (out[0] || out[1]) { if (out[0] && out[1]) { newRound(s); return; } s.won = out[0] ? 1 : 0; s.score[s.won] += 1; s.phase = 'point'; s.wait = 0; const p = s.p[1 - s.won]; say('point', s.won, Math.max(10, Math.min(W - 10, p.x)), Math.min(PIT, p.y)); }
}

function thrown(p, high, say, i) { p.carried = 0; p.free = 0; p.stun = 0; p.vy = -high; p.ground = 0; p.late = 0; p.air = 1; p.hop = 0; say('throw', i, p.x, PIT, high); }

function move(s, i, b, down, say) {
  const p = s.p[i]; const c = CAST[s.who[i]]; for (const k of ['wantJump', 'wantHit', 'safe', 'tug', 'sore', 'late']) if (p[k] > 0) p[k] -= 1;
  p.charge = Math.min(FULL, p.charge + 1);
  if (p.carried) {
    // Hand over hand to the nearest exit, unless they shake free or pass over their own people.
    p.carried += 1; p.x += (p.x < W / 2 ? -1 : 1) * 0.85; p.y = PIT; p.vx = 0; p.swing = 0;
    if (p.x > 0 && p.x < W && s.fans[seat(p.x)] === i) { s.fans[seat(p.x)] = 1 - i; thrown(p, 7, say, i); p.safe = 12; return; }
    if (down & JUMP && !p.tug) { p.tug = 4; p.free += 1; say('tug', i, p.x, PIT); if (p.free >= Math.min(7, 2 + p.trips)) { thrown(p, 6.4, say, i); p.vx = p.x < W / 2 ? 1.6 : -1.6; p.safe = 18; p.wantJump = 0; } }
    return;
  }
  const dir = (b & RIGHT ? 1 : 0) - (b & LEFT ? 1 : 0); const fast = p.solo && s.who[i] === 'saad' ? 1.55 : 1; const top = c.run * fast;
  if (p.stun > 0) { p.stun -= 1; p.vx *= p.ground ? 0.88 : 0.982; } else {
    if (p.root > 0) { p.root -= 1; p.vx = 0; } else if (dir) { if (!p.swing) p.face = dir; const push = (p.ground ? 0.55 : 0.3) * fast; if (p.vx * dir < top) p.vx = dir > 0 ? Math.min(top, p.vx + push) : Math.max(-top, p.vx - push); else p.vx *= 0.97; if (p.swing && p.ground) p.vx *= 0.86; } else p.vx *= p.ground ? 0.76 : 0.95;
    if (p.wantJump && !p.root) {
      if (p.ground || p.late) { p.vy = -c.jump; p.ground = 0; p.late = 0; p.hop = 1; p.wantJump = 0; say('jump', i, p.x, p.y); } else if (p.air) { p.vy = -c.jump * 0.94; p.air = 0; p.hop = 1; p.wantJump = 0; say('flip', i, p.x, p.y); }
    }
    if (p.hop && !(b & JUMP) && p.vy < -2.6) p.vy = -2.6; // a short press is a small jump
    if (!p.swing && p.charge >= FULL && p.held >= 16) { p.solo = c.solo; p.charge = 0; p.wantHit = 0; say('solo', i, p.x, p.y); }
    if (p.wantHit && !p.swing) { p.swing = 1; p.did = 0; p.wantHit = 0; if (dir) p.face = dir; say('swing', i, p.x, p.y); }
  }
  if (p.swing) { p.swing += 1; if (p.swing > c.wind + c.open + c.rest || p.stun) p.swing = 0; }
  p.vy = Math.min(6.2, p.vy + 0.28); if (p.vy >= 0) p.hop = 0; const was = p.y; p.x += p.vx; p.y += p.vy; if (p.y < 26) { p.y = 26; p.vy = Math.max(0, p.vy); }
  const [a, z] = edges(s); if (p.y > FLOOR + 4 && was > FLOOR + 2 && p.x > a && p.x < z) { p.x = p.x < (a + z) / 2 ? a : z; p.vx = 0; } // the side of the stage
  const stood = p.ground; p.ground = 0;
  if (p.vy >= 0) for (const [l, r, y] of floors(s)) if (p.x >= l - 5 && p.x <= r + 5 && was <= y + 0.01 && p.y >= y) { p.y = y; if (!stood && p.vy > 3) say('land', i, p.x, y); p.vy = 0; p.ground = 1; p.air = 1; break; }
  if (stood && !p.ground && p.vy >= 0) p.late = 6; // a moment to jump after running off the edge
  if (p.y >= PIT) {
    p.y = PIT; const at = seat(p.x);
    if (s.fans[at] === i) { s.fans[at] = 1 - i; thrown(p, 7, say, i); } // your own throw you back, and one of them has had enough of you
    else { p.carried = 1; p.free = 0; p.trips += 1; p.stun = 0; p.vx = 0; p.vy = 0; say('caught', i, p.x, PIT); }
  }
}

// Hits throw further the longer a round lasts.
const wild = (s) => 1 + Math.min(1, s.round / 2400) * 0.75;
function hurt(s, v, dir, far, high, stun, say) {
  const p = s.p[v]; const c = CAST[s.who[v]]; const k = wild(s) * c.gives; p.carried = 0; p.free = 0; p.root = 0; p.swing = 0; p.hop = 0; p.ground = 0; p.vx = dir * far * k; p.vy = -high * Math.min(1.35, k); p.y -= 1; p.stun = Math.round(stun * Math.min(1.4, k)); p.safe = 9; p.charge = Math.min(FULL, p.charge + 70); say('hurt', v, p.x, p.y - 26, far);
}
function fight(s, say) {
  const hits = [];
  for (const i of [0, 1]) {
    const p = s.p[i]; const o = s.p[1 - i]; const c = CAST[s.who[i]]; if (!p.swing || p.did || p.swing <= c.wind || p.swing > c.wind + c.open || o.safe) continue;
    const dive = !p.ground && p.vy > 0.6; const dx = (o.x - p.x) * p.face; const dy = o.y - p.y; if (dx > -10 && dx < c.reach + 8 && dy > -46 && dy < (dive ? 62 : 40)) hits.push([i, dive]);
  }
  for (const [i, dive] of hits) {
    const p = s.p[i]; const c = CAST[s.who[i]]; const o = s.p[1 - i]; const k = dive ? 1.3 : 1; p.did = 1; p.charge = Math.min(FULL, p.charge + 130);
    hurt(s, 1 - i, p.face, c.far * k, c.high * (dive ? 0.9 : 1), 17 + c.far * 2, say); convince(s, i, o.x, dive ? 5 : 3, say); s.stop = dive || c.far > 4 ? 7 : 5; if (dive) p.vy = -3.2; // hop off somebody's head
  }
}
function solos(s, say) {
  for (const i of [0, 1]) {
    const p = s.p[i]; const o = s.p[1 - i]; if (!p.solo) continue; p.solo -= 1;
    if (s.who[i] === 'saad') { if (p.solo % 6 === 0) s.notes.push({ x: p.x, y: p.y - 14 - (p.solo / 6 % 3) * 11, left: 85, of: i }); } else if (p.solo % 40 === 20 && !o.carried) s.hands.push({ x: o.x + o.vx * 12 + (chance(s) - 0.5) * 16, y: o.ground ? o.y : FLOOR, k: 0, of: i });
  }
  s.notes = s.notes.filter((n) => { n.left -= 1; const v = 1 - n.of; const o = s.p[v]; if (n.left > 0 && !o.sore && !o.safe && Math.abs(o.x - n.x) < 12 && n.y > o.y - 52 && n.y < o.y + 6) { hurt(s, v, o.x < n.x ? -1 : 1, 2.6, 3, 15, say); o.sore = 26; convince(s, n.of, o.x, 1, say); return false; } return n.left > 0; });
  s.hands = s.hands.filter((h) => { h.k += 1; const o = s.p[1 - h.of]; if (h.k === 24) say('hand', h.of, h.x, h.y); if (h.k > 24 && h.k < 40 && !o.root && !o.sore && o.ground && Math.abs(o.x - h.x) < 17 && Math.abs(o.y - h.y) < 5) { o.root = 46; o.sore = 90; o.vx = 0; h.k = 40; say('grab', 1 - h.of, h.x, h.y); } return h.k < 40 + 46; });
}

// Somebody to warm up with while a friend is on the way. `mind` is a small object of its own.
export function computer(s, i, mind, sharp = 0.6) {
  const p = s.p[i]; const o = s.p[1 - i]; mind.r = Math.imul(mind.r | 1, 1103515245) + 12345 | 0; const dice = (mind.r >>> 8 & 65535) / 65536; let b = 0; const [a, z] = edges(s);
  if (s.phase === 'over') return AGAIN; if (s.phase !== 'fight') return 0; if (p.carried) return s.t % (sharp > 0.7 ? 9 : 14) < 3 ? JUMP : 0;
  const home = z > a ? (a + z) / 2 : W / 2; const off = z > a && (p.x < a + 4 || p.x > z - 4);
  if (off && !p.ground) { b |= p.x < home ? RIGHT : LEFT; if (p.vy > 1 && s.t % 12 < 4) b |= JUMP; return b; }
  if (s.t >= (mind.until || 0)) { mind.until = s.t + 10 + Math.floor(dice * 22); mind.go = dice < 0.12 ? 0 : dice < 0.24 ? -1 : 1; mind.jump = dice > 1 - sharp * 0.4 || o.y < p.y - 20; }
  const d = o.x - p.x; const near = Math.abs(d) < CAST[s.who[i]].reach + 4; let way = Math.sign(d) * mind.go; if (p.ground && z > a && ((p.x < a + 14 && way < 0) || (p.x > z - 14 && way > 0))) way = 0;
  if (!near || mind.go < 0) b |= way > 0 ? RIGHT : way < 0 ? LEFT : 0; else b |= d > 0 ? RIGHT : LEFT; if (mind.jump && s.t % 30 < 12) b |= JUMP;
  if (near && Math.abs(o.y - p.y) < 50 && dice < sharp * 0.35) b |= HIT; if (p.charge >= FULL && s.t % 90 < 45) b |= HIT; return b;
}
