// The rules of the fight. Two devices run this at the same time and only tell each other which buttons
// are down, so the same buttons must always give the same fight, to the last bit: no Math.random, no
// sines, no clock, no page. Sixty steps are one second.

export const VERSION = 7; // both players need the same rules
export const W = 960; export const H = 420; export const FLOOR = 290; export const PIT = 342; // the boards, and the hands of the crowd
export const LEFT = 1; export const RIGHT = 2; export const JUMP = 4; export const HIT = 8; export const AGAIN = 16; export const DOWN = 32; export const SHOOT = 64; export const DASH = 128; export const SOLO = 256;
export const COL = 20; export const COLS = W / COL; export const FULL = 1000; export const WIN = 3; export const AMMO = 3;
// The stage loses a piece on both sides at each of these moments, and shakes for a while before. The last one takes the rest.
export const FALLS = [1500, 2280, 3060, 3840]; export const WARN = 120; export const PIECE = 40; export const FROM = 200; export const TO = 760; export const CUT = [0, 2, 3, 5, 7]; // pieces gone from either side after each fall

export const CAST = {
  // Quick and light, shoots hair color dye. Transforms into the Skull Octopus.
  saad: { run: 3.25, jump: 6.7, dash: 7.2, pace: 1, power: 1, reach: 0, gives: 1.04 },
  // Slower and heavy, shoots kittens. Transforms into Megatron of Cats.
  sharkas: { run: 2.75, jump: 6.4, dash: 6.4, pace: 1.14, power: 1.3, reach: 8, gives: 0.84 },
  // Nimble dark artist & vocalist, shoots framed art. Transforms into the Dark & Evil Pain Canvas.
  clem: { run: 3.05, jump: 6.85, dash: 6.9, pace: 1.04, power: 1.12, reach: 5, gives: 0.94 },
  // A runner with a tennis racket: the fastest, with the longest reach. His ball bounces, and he returns everything. Transforms into the Moose.
  adi: { run: 3.5, jump: 6.6, dash: 7.5, pace: 1.03, power: 0.88, reach: 12, gives: 1 },
};
// What every fighter turns into with a full meter. The rules are the same for all of them, also for the ones still to come: a
// boss stays for eight seconds, hits half again as hard, reaches twice as far, is hard to push around, and the fight holds its
// breath while it appears. A fighter's own line only says what is different about theirs. The strengths make the pairings even:
// between computer players each of them wins about half.
const boss = (own = {}) => ({ time: 480, power: 1.5, reach: 2, firm: 0.4, run: 1.15, ...own });
export const BOSS = { saad: boss({ run: 1.35, power: 2 }), sharkas: boss(), clem: boss({ run: 1.18, power: 1.3 }), adi: boss({ run: 1.4, power: 1.38 }) };
for (const who of Object.keys(CAST)) BOSS[who] ||= boss();
const strong = (s, i) => (s.p[i].solo ? BOSS[s.who[i]].power : 1); const long = (s, i) => (s.p[i].solo ? BOSS[s.who[i]].reach : 1);
// What one can do. Steps to wind up, to hit and to recover; how far it reaches behind, ahead, up and down; what it does.
export const JAB = 1; export const JAB2 = 2; export const BIG = 3; export const LIFT = 4; export const AIR = 5; export const SMASH = 6; export const RUSH = 7; export const FIRE = 8;
export const MOVES = {
  [JAB]: { wind: 3, open: 4, rest: 9, box: [-6, 36, 46, 27], hurt: 4, far: 1.1, high: 1.6, stun: 19, stop: 4, fans: 0 },
  [JAB2]: { wind: 3, open: 4, rest: 11, box: [-6, 40, 48, 27], hurt: 5, far: 1.5, high: 1.9, stun: 21, stop: 5, fans: 1 },
  [BIG]: { wind: 6, open: 5, rest: 17, box: [-8, 46, 54, 26], hurt: 9, far: 4.3, high: 4.2, stun: 27, stop: 9, fans: 2 },
  [LIFT]: { wind: 5, open: 6, rest: 14, box: [-10, 38, 58, 0], hurt: 7, far: 0.7, high: 7.2, stun: 35, stop: 6, fans: 1 },
  [AIR]: { wind: 4, open: 8, rest: 9, box: [-12, 38, 54, -8], hurt: 7, far: 3.3, high: 3.3, stun: 24, stop: 6, fans: 1 },
  [SMASH]: { wind: 9, open: 60, rest: 16, box: [-16, 20, 30, -20], hurt: 11, far: 1.2, high: -7.5, stun: 26, stop: 10, fans: 3 },
  [RUSH]: { wind: 1, open: 10, rest: 13, box: [-6, 34, 44, 4], hurt: 8, far: 3.9, high: 3.6, stun: 24, stop: 7, fans: 1 },
  [FIRE]: { wind: 4, open: 1, rest: 9 },
};
// Gear that comes down on a parachute, and for how long it helps.
export const GEAR = ['pedal', 'string', 'coffee', 'merch', 'star']; const LASTS = 540;

const fighter = (i) => ({ x: i ? 580 : 380, y: FLOOR, vx: 0, vy: 0, face: i ? -1 : 1, ground: 1, late: 0, air: 1, hop: 0, drop: 0, wall: 0, walled: 0, wantJump: 0, wantHit: 0, wantShoot: 0, wantDash: 0, held: 0, move: 0, mt: 0, did: 0, dash: 0, way: 0, dashed: 0, airdash: 1, stun: 0, root: 0, safe: 0, carried: 0, free: 0, trips: 0, tug: 0, sore: 0, solo: 0, charge: 0, wear: 0, combo: 0, ammo: AMMO, load: 0, low: 0, roll: 0, rolled: 0, hang: 0, grip: 150, kick: 0, heavy: 0, triple: 0, quick: 0 });
// Whose fans stand where. Your own are next to your side of the stage, theirs are behind them, by the exit.
function seats() { const f = new Uint8Array(COLS); for (let c = 0; c < COLS; c += 1) { const left = c < COLS / 2; const near = left ? c > 4 : c < COLS - 5; f[c] = left === near ? 0 : 1; } return f; }
export function create(seed = 1, who = ['saad', 'sharkas']) { const v = (seed >>> 0) || 1; return { t: 0, seed: seed | 0 || 1, venue: v, phase: 'ready', wait: 0, score: [0, 0], who: [...who], round: 0, stop: 0, won: -1, last: [0, 0], again: [0, 0], fans: seats(), p: [fighter(0), fighter(1)], notes: [], hands: [], shots: [], fires: [], gear: [], next: 260 }; }
const all = (l) => l.map((o) => ({ ...o }));
export function copy(s) { return { ...s, score: [...s.score], who: [...s.who], last: [...s.last], again: [...s.again], fans: s.fans.slice(), p: all(s.p), notes: all(s.notes), hands: all(s.hands), shots: all(s.shots), fires: all(s.fires), gear: all(s.gear) }; }
// One number for a whole state, to see whether both devices still agree.
export function sum(s) {
  let h = 2166136261; const add = (v) => { h = Math.imul(h ^ (v * 4096) | 0, 16777619); };
  add(s.t); add(s.round); add(s.wait); add(s.stop); add(s.next); add(s.seed / 8192); add((s.venue || 1) / 8192); s.score.forEach(add); s.fans.forEach(add); add(s.phase.length);
  for (const l of [s.p, s.notes, s.hands, s.shots, s.fires, s.gear]) { add(l.length); for (const o of l) for (const k in o) add(o[k]); } return h >>> 0;
}

export const fallen = (s) => { let n = 0; for (const at of FALLS) if (s.round >= at) n += 1; return n; };
export const edges = (s) => { const n = fallen(s); return n > 3 ? [W / 2, W / 2] : [FROM + CUT[n] * PIECE, TO - CUT[n] * PIECE]; };
// Procedural per-round stage platform generator derived deterministically from s.venue!
// Every round generates a fresh competitive platform architecture (6 distinct archetypes + seeded height/width/spacing variance).
export function venueLayout(s) {
  let h = (s.venue >>> 0) || 1;
  const pick = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return (h >>> 8) / 16777216; };
  const ri = (lo, hi) => Math.round(lo + pick() * (hi - lo));
  const arch = (s.venue >>> 0) % 6;
  const wTop = ri(106, 146);
  const wLow = 264;
  const wGap = ri(98, 118);
  const towers = [
    { cx: wGap, w: 38, top: wTop, low: wLow },
    { cx: W - wGap, w: 38, top: wTop, low: wLow },
  ];
  if (arch === 1) {
    const aY = ri(234, 246); const bY = ri(186, 204); const rY = ri(118, 134); const bOff = ri(155, 195);
    return {
      name: 'Tri-Tier Battlefield',
      amps: [{ cx: W / 2, w: ri(104, 124), y: aY }],
      balconies: [{ cx: W / 2 - bOff, w: ri(84, 102), y: bY }, { cx: W / 2 + bOff, w: ri(84, 102), y: bY }],
      rigs: [{ cx: W / 2, w: ri(106, 128), y: rY, span: ri(75, 110), dir: 1, phase: 0 }],
      towers,
    };
  }
  if (arch === 2) {
    const aY = ri(236, 248); const aOff = ri(155, 185);
    return {
      name: 'Twin Sky-Bridges',
      amps: [{ cx: W / 2 - aOff, w: ri(80, 96), y: aY }, { cx: W / 2 + aOff, w: ri(80, 96), y: aY }],
      balconies: [],
      rigs: [
        { cx: W / 2, w: ri(104, 124), y: ri(124, 140), span: ri(115, 150), dir: 1, phase: 0 },
        { cx: W / 2, w: ri(104, 124), y: ri(192, 208), span: ri(115, 150), dir: -1, phase: 240 },
      ],
      towers,
    };
  }
  if (arch === 3) {
    const aOff = ri(165, 195); const bOff = ri(92, 118);
    return {
      name: 'Concert Pyramid',
      amps: [{ cx: W / 2 - aOff, w: ri(82, 96), y: ri(236, 246) }, { cx: W / 2 + aOff, w: ri(82, 96), y: ri(236, 246) }],
      balconies: [{ cx: W / 2 - bOff, w: ri(76, 92), y: ri(176, 192) }, { cx: W / 2 + bOff, w: ri(76, 92), y: ri(176, 192) }],
      rigs: [{ cx: W / 2, w: ri(92, 112), y: ri(112, 128), span: ri(55, 90), dir: 1, phase: 0 }],
      towers,
    };
  }
  if (arch === 4) {
    const aOff = ri(148, 172); const aY = ri(212, 226);
    return {
      name: 'Canyon Shuttle',
      amps: [{ cx: W / 2 - aOff, w: ri(84, 96), y: aY }, { cx: W / 2 + aOff, w: ri(84, 96), y: aY }],
      balconies: [
        { cx: W / 2, w: ri(116, 144), y: ri(118, 134) },
        { cx: W / 2 - 210, w: ri(68, 82), y: ri(152, 168) },
        { cx: W / 2 + 210, w: ri(68, 82), y: ri(152, 168) },
      ],
      rigs: [{ cx: W / 2, w: ri(96, 114), y: ri(186, 200), span: ri(125, 165), dir: 1, phase: 0 }],
      towers,
    };
  }
  if (arch === 5) {
    const bOut = ri(195, 222); const bIn = ri(86, 108);
    return {
      name: 'Sky Matrix',
      amps: [{ cx: W / 2, w: ri(92, 110), y: ri(238, 248) }],
      balconies: [
        { cx: W / 2 - bOut, w: ri(72, 86), y: ri(126, 144) },
        { cx: W / 2 + bOut, w: ri(72, 86), y: ri(126, 144) },
        { cx: W / 2 - bIn, w: ri(74, 88), y: ri(184, 198) },
        { cx: W / 2 + bIn, w: ri(74, 88), y: ri(184, 198) },
      ],
      rigs: [{ cx: W / 2, w: ri(106, 126), y: ri(130, 146), span: ri(80, 120), dir: -1, phase: 120 }],
      towers,
    };
  }
  const aOff = ri(138, 162); const bOff = ri(192, 222);
  return {
    name: 'Classic Arena',
    amps: [{ cx: W / 2 - aOff, w: ri(84, 98), y: ri(226, 238) }, { cx: W / 2 + aOff, w: ri(84, 98), y: ri(226, 238) }],
    balconies: [{ cx: W / 2 - bOff, w: ri(70, 86), y: ri(118, 136) }, { cx: W / 2 + bOff, w: ri(70, 86), y: ri(118, 136) }],
    rigs: [{ cx: W / 2, w: ri(112, 132), y: ri(168, 184), span: ri(100, 132), dir: 1, phase: 0 }],
    towers,
  };
}
export function rigAt(s, r) {
  const k = (s.round + (r.phase || 0)) % 480;
  const spd = (r.span / 160) * (r.dir || 1);
  const dx = (k < 240 ? k - 120 : 360 - k) * spd;
  const vx = k < 240 ? spd : -spd;
  return [r.cx + dx, vx];
}
export const drift = (s) => { const r = venueLayout(s).rigs[0]; return r ? rigAt(s, r)[0] - r.cx : 0; };
// Speaker towers suspended over the crowd: solid walls you can cling to AND land/stand on top of!
export const walls = (s) => {
  if (fallen(s) >= 3) return [];
  return venueLayout(s).towers.map((tw) => [tw.cx - tw.w / 2, tw.cx + tw.w / 2, tw.top, tw.low]);
};
// Everything one can stand on: from, to, height, whether one can drop through it, and how fast it moves.
export function floors(s) {
  const n = fallen(s); const list = []; const [a, b] = edges(s); const ly = venueLayout(s);
  if (b > a) list.push([a, b, FLOOR, 0, 0]);
  if (n < 2) for (const am of ly.amps) list.push([am.cx - am.w / 2, am.cx + am.w / 2, am.y, 1, 0]);
  if (n < 3) for (const r of ly.rigs) { const [cx, vx] = rigAt(s, r); list.push([cx - r.w / 2, cx + r.w / 2, r.y, 1, vx]); }
  if (n < 1) for (const bl of ly.balconies) list.push([bl.cx - bl.w / 2, bl.cx + bl.w / 2, bl.y, 1, 0]);
  for (const [l, r, top] of walls(s)) list.push([l - 2, r + 2, top, 1, 0]);
  return list;
}
const seat = (x) => Math.max(0, Math.min(COLS - 1, Math.floor(x / COL)));
const chance = (s) => { let x = s.seed; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; s.seed = x | 0 || 1; return (x >>> 0) / 4294967296; };
// The n nearest fans who can see it change their minds.
function convince(s, i, x, n, say) {
  const [a, b] = edges(s); let left = n;
  for (let d = 0; d < COLS && left; d += 1) for (const c of d ? [seat(x) - d, seat(x) + d] : [seat(x)]) { const at = c * COL + COL / 2; if (left && c >= 0 && c < COLS && s.fans[c] !== i && !(at > a && at < b)) { s.fans[c] = i; left -= 1; say('fan', i, at, PIT); } }
}

function newRound(s) {
  // Advance venue seed deterministically every round so BOTH the platforms and venue stay fresh!
  const keep = s.p.map((p) => p.charge);
  const nextArch = ((s.venue >>> 0) + 1) % 6;
  const nextBiome = (Math.floor((s.venue >>> 0) / 6) + 1) % 5;
  const mix = ((Math.imul(s.venue || 1, 1664525) + 1013904223) >>> 0) % 4096;
  const nextVenue = ((mix * 30 + nextBiome * 6 + nextArch) >>> 0) || 1;
  Object.assign(s, { venue: nextVenue, phase: 'ready', wait: 0, round: 0, stop: 0, won: -1, fans: seats(), p: [fighter(0), fighter(1)], notes: [], hands: [], shots: [], fires: [], gear: [], next: 260 });
  s.p.forEach((p, i) => { p.charge = Math.floor(keep[i] / 2); });
}

// buttons: [player 0, player 1]. say(what, who, x, y, strength) is for sounds and sparks only.
export function step(s, buttons, say = () => {}) {
  s.t += 1; const down = [0, 1].map((i) => buttons[i] & ~s.last[i]); s.last = [buttons[0], buttons[1]];
  if (s.phase === 'over') {
    for (const i of [0, 1]) if (buttons[i] & AGAIN) s.again[i] = 1;
    if (s.again[0] && s.again[1]) { s.who.reverse(); s.score = [0, 0]; s.again = [0, 0]; s.p.forEach((p) => { p.charge = 0; }); newRound(s); } return;
  }
  if (s.phase === 'ready') { s.wait += 1; if (s.wait >= 90) { s.phase = 'fight'; s.wait = 0; say('fight', -1, W / 2, FLOOR); } return; }
  if (s.phase === 'point') { s.wait += 1; if (s.wait >= 130) { if (Math.max(...s.score) >= WIN) { s.phase = 'over'; s.wait = 0; say('over', s.won, W / 2, FLOOR); } else newRound(s); } return; }
  for (const i of [0, 1]) { const p = s.p[i]; const d = down[i]; if (d & JUMP) p.wantJump = 7; if (d & HIT) p.wantHit = 9; if (d & SHOOT) p.wantShoot = 9; if (d & DASH) p.wantDash = 7; p.held = buttons[i] & HIT ? p.held + 1 : 0; }
  if (s.stop > 0) { s.stop -= 1; return; } // everything stands still for a moment when a hit lands
  s.round += 1; for (const at of FALLS) { if (s.round === at - WARN) say('crack', -1, W / 2, FLOOR); if (s.round === at) say('fall', FALLS.indexOf(at), W / 2, FLOOR); }
  for (const i of [0, 1]) move(s, i, buttons[i], down[i], say);
  fight(s, say); solos(s, say); flying(s, say); gear(s, say);
  const out = s.p.map((p) => p.x < -16 || p.x > W + 16);
  if (out[0] || out[1]) { if (out[0] && out[1]) { newRound(s); return; } s.won = out[0] ? 1 : 0; s.score[s.won] += 1; s.phase = 'point'; s.wait = 0; const p = s.p[1 - s.won]; say('point', s.won, Math.max(10, Math.min(W - 10, p.x)), Math.min(PIT, p.y)); }
}

const times = (p, c) => { const m = MOVES[p.move]; const k = c.pace * (p.quick ? 0.8 : 1); return [Math.round(m.wind * k), Math.round(m.wind * k) + m.open, Math.round(m.wind * k) + m.open + Math.round(m.rest * k)]; };
// 0 winding up, 1 hitting, 2 recovering
export const height = (p) => (p.low || p.roll ? 24 : 48); // how tall somebody is right now
export const stage = (p, who) => { const [a, b] = times(p, CAST[who]); return p.mt <= a ? 0 : p.mt <= b ? 1 : 2; };
const begin = (p, what) => { p.move = what; p.mt = 0; p.did = 0; p.wantHit = 0; };

function thrown(p, high, say, i) { Object.assign(p, { carried: 0, free: 0, stun: 0, vy: -high, ground: 0, late: 0, air: 1, airdash: 1, hop: 0, move: 0, dash: 0, low: 0, roll: 0, hang: 0, grip: 150 }); say('throw', i, p.x, PIT, high); }

function move(s, i, b, down, say) {
  const p = s.p[i]; const who = s.who[i]; const c = CAST[who]; for (const k of ['wantJump', 'wantHit', 'wantShoot', 'wantDash', 'safe', 'tug', 'sore', 'late', 'drop', 'walled', 'dashed', 'rolled', 'heavy', 'triple', 'quick']) if (p[k] > 0) p[k] -= 1;
  if (!p.solo) p.charge = Math.min(FULL, p.charge + (s.round & 1)); // no meter for the next one while this one is on if (p.triple) p.ammo = AMMO; else if (p.ammo < AMMO) { p.load += 1; if (p.load >= 75) { p.load = 0; p.ammo += 1; } }
  if (p.carried) {
    // Hand over hand to the nearest exit, unless they shake free or pass over their own people.
    p.carried += 1; p.x += (p.x < W / 2 ? -1 : 1) * 1.35; p.y = PIT; p.vx = 0;
    if (p.x > 0 && p.x < W && s.fans[seat(p.x)] === i) { s.fans[seat(p.x)] = 1 - i; thrown(p, 8.3, say, i); p.safe = 14; return; }
    if (down & (JUMP | DASH) && !p.tug) { p.tug = 4; p.free += 1; say('tug', i, p.x, PIT); if (p.free >= Math.min(6, 2 + p.trips)) { thrown(p, 7.8, say, i); p.vx = p.x < W / 2 ? 2.4 : -2.4; p.safe = 20; p.wantJump = 0; p.wantDash = 0; } }
    return;
  }
  if (p.kick > 0) p.kick -= 1; if (!p.walled) p.wall = 0; const steer = (b & RIGHT ? 1 : 0) - (b & LEFT ? 1 : 0); const dir = p.kick && steer === p.wall ? 0 : steer; const fast = (p.solo ? BOSS[who].run : 1) * (p.quick ? 1.28 : 1); const top = c.run * fast; const part = p.move ? stage(p, who) : -1; const landed = p.did && part === 2; // a hit that landed may go on into a jump, a dash or the next hit
  if (p.stun > 0) { p.stun -= 1; p.vx = p.vx * (p.ground ? 0.86 : Math.abs(p.vx) > 5.5 ? 0.965 : 0.984) + dir * 0.05; } else if (p.roll > 0) { // over the shoulder, under everything
    p.roll -= 1; p.vx = p.way * (p.roll > 7 ? 4.9 : 2.2 + p.roll * 0.3); if (!p.ground || (p.roll < 9 && p.wantJump) || (p.roll < 7 && p.wantHit)) p.roll = 0;
  } else if (p.dash > 0) {
    p.dash -= 1; p.vx = p.way * c.dash * (p.dash > 6 ? 1 : 0.55 + p.dash * 0.07) * (p.quick ? 1.1 : 1); p.vy = 0;
    if (p.wantHit) { p.dash = 0; begin(p, RUSH); p.face = p.way; p.vx = p.way * c.dash * 0.8; say('swing', i, p.x, p.y, RUSH); }
    if (p.wantJump && (p.ground || p.late || p.air)) p.dash = 0;
  } else {
    const free = !p.move || landed; const stuck = p.root > 0; const before = p.low; p.low = b & DOWN && p.ground && !p.move && !stuck ? 1 : 0; if (p.low && !before) say('duck', i, p.x, p.y);
    if (p.low && dir && !p.rolled && (down & (DOWN | LEFT | RIGHT) || p.wantDash)) { Object.assign(p, { roll: 21, rolled: 44, way: dir, face: dir, low: 0, safe: Math.max(p.safe, 14), wantDash: 0 }); say('roll', i, p.x, p.y); }
    if (stuck) { p.root -= 1; p.vx = 0; } else if (p.low) { p.vx *= 0.84; if (dir) p.face = dir; } else if (p.move && p.ground && part < 2) p.vx *= p.move === RUSH ? 0.94 : 0.8; else if (dir) {
      if (!p.move) p.face = dir; const push = (p.ground ? 0.72 : 0.42) * fast; if (p.ground && p.vx * dir < 0) p.vx *= 0.6; if (p.vx * dir < top) p.vx = dir > 0 ? Math.min(top, p.vx + push) : Math.max(-top, p.vx - push); else p.vx *= 0.965;
    } else p.vx *= p.ground ? 0.72 : 0.955;
    if (p.wantJump && !stuck && free) {
      if (b & DOWN && p.ground && standing(s, p)?.[3]) { p.drop = 12; p.ground = 0; p.wantJump = 0; p.y += 1; } else if (p.ground || p.late) { Object.assign(p, { vy: -c.jump, ground: 0, late: 0, hop: 1, wantJump: 0, move: 0 }); say('jump', i, p.x, p.y); } else if (p.walled && p.wall) { Object.assign(p, { vy: -c.jump, vx: -p.wall * 4.3, face: -p.wall, hop: 1, wantJump: 0, walled: 0, hang: 0, kick: 11, move: 0, air: 1, airdash: 1 }); say('jump', i, p.x, p.y); } else if (p.air) { // the second jump turns on the spot
        Object.assign(p, { vy: -c.jump * 0.95, air: 0, hop: 1, wantJump: 0, move: 0 }); if (dir) { p.vx = dir * Math.max(top * 0.95, p.vx * dir); p.face = dir; } say('flip', i, p.x, p.y);
      }
    }
    if (p.wantDash && !stuck && !p.roll && free && !p.dashed && (p.ground || p.airdash)) { if (!p.ground) p.airdash = 0; Object.assign(p, { way: dir || p.face, dash: 11, dashed: 30, wantDash: 0, move: 0, hop: 0, safe: Math.max(p.safe, 9) }); p.face = p.way; say('dash', i, p.x, p.y); }
    if (p.hop && !(b & JUMP) && p.vy < -2.8) { p.vy = -2.8; p.hop = 0; } // a short press is a small jump
    if ((!p.move || part === 2) && p.charge >= FULL && (b & SOLO || p.held >= 20) && !p.solo) { p.solo = BOSS[who].time; p.charge = 0; p.wantHit = 0; p.move = 0; s.stop = 40; say('solo', i, p.x, p.y); }
    if (p.wantHit) {
      const next = part === 2 && p.ground && !(b & DOWN) ? { [JAB]: JAB2, [JAB2]: BIG }[p.move] : 0; const what = p.ground ? (b & DOWN ? LIFT : next || JAB) : b & DOWN ? SMASH : AIR;
      if (!p.move || next || (landed && what !== p.move)) { if (dir) p.face = dir; begin(p, what); if (p.ground && !stuck) p.vx += p.face * (what === BIG ? 3 : 1.7); if (what === SMASH) { p.vy = -2.4; p.vx *= 0.4; } say('swing', i, p.x, p.y, what); }
    }
    if (p.wantShoot && free && p.ammo > 0) { p.wantShoot = 0; if (dir) p.face = dir; p.move = FIRE; p.mt = 0; p.did = 0; p.way = b & DOWN && !p.ground ? 1 : 0; }
  }
  if (p.move) {
    p.mt += 1; const [w, o, r] = times(p, c); if (p.stun) p.move = 0; else if (p.move === FIRE && p.mt === w + 1) shoot(s, i, say); else if (p.move === SMASH && p.mt > w && p.mt <= o) { if (p.ground) { p.mt = o + 1; quake(s, i, say); } else { p.vy = 10; p.vx *= 0.8; } } else if (p.mt > r) p.move = 0;
  }
  // Up slowly, a moment of rest at the top, then down fast. Faster still with down held.
  if (!p.dash && !p.hang) { const g = p.stun ? 0.3 : p.vy < -1.3 ? 0.31 : p.vy < 1.1 ? 0.2 : 0.42; if (p.move !== SMASH || part === 0) p.vy = Math.min(7.4, p.vy + g); if (b & DOWN && !p.stun && !p.move && !p.ground && p.vy > -1 && p.vy < 8.6) p.vy = 8.6; }
  if (p.vy >= 0) p.hop = 0; const wasX = p.x; const was = p.y; p.x += p.vx; p.y += p.vy; if (p.y < 20) { p.y = 20; p.vy = Math.max(0, p.vy); }
  const [a, z] = edges(s); let side = 0;
  // Solid stage deck underside & side edges (never clip through the stage!)
  if (z > a && was > FLOOR + 4 && p.y <= FLOOR + 4 && p.vy < 0 && p.x > a - 9 && p.x < z + 9) { p.y = FLOOR + 5; p.vy = 0.4; }
  if (z > a && p.y > FLOOR + 4 && was > FLOOR + 1 && p.x > a - 11 && p.x < z + 11) { side = wasX < (a + z) / 2 ? 1 : -1; p.x = side > 0 ? a - 11 : z + 11; if (p.stun) p.vx *= -0.45; else p.vx = 0; }
  // Solid side speaker towers: block walking/flying through them while supporting wall-cling & wall-jump!
  for (const [l, r, top, low] of walls(s)) {
    if (p.y > top + 8 && p.y - height(p) < low && p.x > l - 11 && p.x < r + 11) {
      const fromLeft = wasX <= l - 9 || (wasX < (l + r) * 0.5 && p.x < (l + r) * 0.5);
      if (fromLeft) { p.x = l - 11; side = 1; if (p.vx > 0) p.vx = p.stun ? -p.vx * 0.45 : 0; }
      else { p.x = r + 11; side = -1; if (p.vx < 0) p.vx = p.stun ? -p.vx * 0.45 : 0; }
    } else if (!p.stun && !p.ground && dir) {
      const at = dir > 0 ? l - 11 : r + 11;
      if (Math.abs(p.x - at) < 6 && p.y > top + 12 && p.y < low + 28) { side = dir; p.x = at; p.vx = 0; }
    }
  }
  // Leaning on a wall: hang still for a moment, then slide down slowly until the grip is gone. Jumping pushes off.
  if (side) { p.wall = side; p.walled = 8; } if (side && dir === side && !p.stun && !p.move && p.vy > -2 && p.grip > 0) { if (!p.hang) say('cling', i, p.x + side * 9, p.y - 34); p.hang += 1; p.grip -= 1; p.face = side; p.air = 1; p.airdash = 1; p.dash = 0; p.vy = b & DOWN ? 3.4 : p.hang < 26 ? 0 : Math.min(1.5, 0.3 + (p.hang - 26) * 0.018); } else p.hang = 0;
  const stood = p.ground; p.ground = 0;
  if (p.vy >= 0) for (const [l, r, y, thin, d] of floors(s)) if (!(thin && p.drop) && p.x >= l - 8 && p.x <= r + 8 && was <= y + 4.0 && p.y >= y - 0.5) {
    p.y = y; if (p.stun > 8 && p.vy > 4.2) { p.vy *= -0.48; say('land', i, p.x, y, 3); break; } // too fast to land on your feet
    if (!stood) say('land', i, p.x, y, p.vy > 6 ? 2 : 1); p.vy = 0; p.ground = 1; p.air = 1; p.airdash = 1; p.grip = 150; p.x += d; if (p.move === AIR) p.move = 0; break;
  }
  if (stood && !p.ground && p.vy >= 0) p.late = 7; // a moment to jump after running off the edge
  if (p.y >= PIT) {
    p.y = PIT; const at = seat(p.x);
    if (s.fans[at] === i) { s.fans[at] = 1 - i; thrown(p, 8.3, say, i); } // your own throw you back, and one of them has had enough of you
    else { Object.assign(p, { carried: 1, free: 0, trips: p.trips + 1, stun: 0, vx: 0, vy: 0, move: 0, dash: 0, low: 0, roll: 0 }); say('caught', i, p.x, PIT); }
  }
}
const standing = (s, p) => floors(s).find(([l, r, y]) => p.x >= l - 8 && p.x <= r + 8 && Math.abs(p.y - y) < 1.5);

// Everything that hits: the more somebody has taken, the further they fly.
function hurt(s, v, by, dir, m, say, k = 1) {
  const p = s.p[v]; const c = CAST[s.who[v]]; const o = s.p[by]; const boost = k * (o.heavy ? 1.4 : 1); const firm = p.solo ? BOSS[s.who[v]].firm : 1; const push = (0.72 + p.wear * 0.028) * c.gives * boost * firm; p.combo = p.stun > 0 || p.root > 0 ? p.combo + 1 : 1; p.wear = Math.min(140, p.wear + m.hurt * boost);
  const spike = m.high < 0; const air = !p.ground && !p.carried; const high = spike ? (air ? 7.5 * Math.min(1.2, push) : -4.6 * Math.min(1.5, push)) : -m.high * Math.min(1.5, m.high > 5 ? 0.8 + push * 0.25 : push);
  Object.assign(p, { carried: 0, free: 0, root: 0, move: 0, dash: 0, low: 0, roll: 0, hang: 0, hop: 0, ground: 0, wall: 0, air: 1, airdash: 1, safe: p.combo > 7 ? 40 : 3, vx: dir * m.far * push * (1 + Math.min(8, p.combo - 1) * 0.07), vy: high, stun: Math.round(m.stun * firm * (0.86 + p.wear * 0.006) * Math.max(0.3, 1.09 - p.combo * 0.09)) }); if (high < 0) p.y -= 1; if (!p.solo) p.charge = Math.min(FULL, p.charge + m.hurt); if (!o.solo) o.charge = Math.min(FULL, o.charge + m.hurt * 2);
  say('hurt', v, p.x, p.y - 26, m.hurt * boost); if (p.combo > 2) say('combo', by, p.x, p.y - 60, p.combo);
}
const reach = (p, who) => { const [back, front, up, low] = MOVES[p.move].box; const far = p.solo ? BOSS[who].reach : 1; const f = (front + CAST[who].reach) * far + (p.heavy ? 6 : 0); return [p.face > 0 ? p.x + back : p.x - f, p.face > 0 ? p.x + f : p.x - back, p.y - up * far, p.y - low]; };
const swinging = (s, i) => { const p = s.p[i]; return p.move && p.move !== FIRE && stage(p, s.who[i]) === 1; };
const inside = (o, [l, r, t, b]) => o.x + 11 > l && o.x - 11 < r && o.y > t && o.y - height(o) < b;
function fight(s, say) {
  const hits = [0, 1].filter((i) => { const p = s.p[i]; const o = s.p[1 - i]; return swinging(s, i) && !p.did && !o.safe && inside(o, reach(p, s.who[i])); });
  if (hits.length > 1) { // steel on steel
    for (const i of hits) { const p = s.p[i]; const d = p.x < s.p[1 - i].x ? -1 : 1; Object.assign(p, { move: 0, vx: d * 4.4, vy: -2, ground: 0, safe: 8, air: 1 }); } s.stop = 8; say('clash', -1, (s.p[0].x + s.p[1].x) / 2, s.p[0].y - 28); return;
  }
  for (const i of hits) { const p = s.p[i]; const o = s.p[1 - i]; const m = MOVES[p.move]; p.did = 1; hurt(s, 1 - i, i, p.face, m, say, CAST[s.who[i]].power * strong(s, i)); if (m.fans) convince(s, i, o.x, m.fans, say); s.stop = m.stop; p.air = 1; p.airdash = 1; if (p.move === SMASH) { p.vy = -5.2; p.move = 0; } } // hop off their head
}
function quake(s, i, say) { const p = s.p[i]; const o = s.p[1 - i]; say('quake', i, p.x, p.y); if (o.ground && !o.safe && Math.abs(o.x - p.x) < 58 * long(s, i) && Math.abs(o.y - p.y) < 8) { hurt(s, 1 - i, i, o.x < p.x ? -1 : 1, { hurt: 7, far: 2.6, high: 4.6, stun: 24 }, say, CAST[s.who[i]].power * strong(s, i)); convince(s, i, o.x, 1, say); s.stop = 5; } }

function shoot(s, i, say) {
  const p = s.p[i]; const who = s.who[i]; const kind = { sharkas: 1, clem: 2, adi: 3 }[who] || 0; const fire = kind === 1;
  if (!p.triple) p.ammo -= 1; const slant = p.way; const many = p.triple ? [-1, 0, 1] : [0];
  for (const n of many) {
    if (kind === 1) s.shots.push({ x: p.x + p.face * 16, y: p.y - 32, vx: p.face * (slant ? 3 : 5) + n * p.face * 1.1 + p.vx * 0.3, vy: slant ? 3 : -3.4 + n * 0.7, of: i, fire: 1, kind: 1, left: 110, k: strong(s, i) });
    else if (kind === 2) s.shots.push({ x: p.x + p.face * 18, y: p.y - 28, vx: p.face * (slant ? 5.6 : 7.4), vy: (slant ? 4.8 : 0) + n * 1.4, of: i, fire: 0, kind: 2, left: 72, k: strong(s, i) });
    else if (kind === 3) s.shots.push({ x: p.x + p.face * 20, y: p.y - 42, vx: p.face * (slant ? 5.4 : 7.6), vy: (slant ? 4.6 : 0.4) + n * 1.3, of: i, fire: 0, kind: 3, left: 84, k: strong(s, i) });
    else s.shots.push({ x: p.x + p.face * 18, y: p.y - 26, vx: p.face * (slant ? 6.4 : 9), vy: (slant ? 6 : 0) + n * 1.5, of: i, fire: 0, kind: 0, left: 56, k: strong(s, i) });
  }
  if (!p.ground) { p.vx -= p.face * 0.8; if (slant) p.vy = Math.min(p.vy, -1.6); } say('shoot', i, p.x + p.face * 18, p.y - 28, kind);
}
function flying(s, say) {
  s.shots = s.shots.filter((q) => {
    q.left -= 1; const was = q.y; if (q.fire) q.vy = Math.min(7, q.vy + 0.21); else if (q.kind === 3) q.vy = Math.min(7, q.vy + 0.2); q.x += q.vx; q.y += q.vy + (q.kind === 2 ? ((q.left & 15) < 8 ? -0.35 : 0.35) : 0); if (q.left <= 0 || q.x < -10 || q.x > W + 10 || q.y > PIT + 6) return false; const v = 1 - q.of; const o = s.p[v];
    if (swinging(s, v) && (!q.back || s.who[v] === 'adi')) { const [l, r, t, b] = reach(o, s.who[v]); if (q.x > l - 6 && q.x < r + 6 && q.y > t - 6 && q.y < b + 6) { Object.assign(q, { of: v, vx: o.face * Math.abs(q.vx) * 1.25, vy: q.fire ? -3 : 0, left: 70, k: Math.min(3.4, q.k * 1.5), back: 1 }); say('bat', v, q.x, q.y); s.stop = 4; return true; } } // hit it back
    if (!o.safe && !o.carried && Math.abs(o.x - q.x) < 14 && q.y > o.y - height(o) - 1 && q.y < o.y + 2) { const hitM = q.fire ? { hurt: 7, far: 2.2, high: 3, stun: 20 } : (q.kind > 1 ? { hurt: q.kind === 2 ? 5.5 : 4.5, far: 2.0, high: 2.4, stun: 17 } : { hurt: 4, far: 1.7, high: 1.6, stun: 14 }); hurt(s, v, q.of, q.vx > 0 ? 1 : -1, hitM, say, q.k); s.stop = 3; if (q.fire) s.fires.push({ x: q.x, y: o.y, left: 1, of: q.of }); return false; }
    if (q.kind === 3 && q.vy > 0) for (const [l, r, y] of floors(s)) if (q.x > l && q.x < r && was <= y && q.y >= y) { q.y = y - 1; q.vy *= -0.86; say('bounce', q.of, q.x, y); return true; } // a tennis ball comes up again
    if (q.fire && q.vy > 0) for (const [l, r, y] of floors(s)) if (q.x > l && q.x < r && was <= y && q.y >= y) { s.fires.push({ x: q.x, y, left: 95, of: q.of }); say('burn', q.of, q.x, y); return false; }
    return !(q.y > FLOOR && q.x > edges(s)[0] && q.x < edges(s)[1]);
  });
  s.fires = s.fires.filter((f) => { f.left -= 1; const v = 1 - f.of; const o = s.p[v]; if (f.left > 8 && !o.sore && !o.safe && !o.carried && Math.abs(o.x - f.x) < 20 && Math.abs(o.y - f.y) < 14) { hurt(s, v, f.of, o.x < f.x ? -1 : 1, { hurt: 4, far: 1.2, high: 3.6, stun: 14 }, say); o.sore = 40; } return f.left > 0; });
}

function gear(s, say) {
  s.next -= 1; if (s.next <= 0) { s.next = 330 + Math.floor(chance(s) * 170); if (s.gear.length < 2 && fallen(s) < 4) { const [a, z] = edges(s); s.gear.push({ x: a + 24 + chance(s) * (z - a - 48), y: -40, kind: Math.floor(chance(s) * GEAR.length), down: 0, left: 620 }); say('gear', -1, s.gear.at(-1).x, 0); } }
  s.gear = s.gear.filter((g) => {
    g.left -= 1; const was = g.y; if (!g.down) g.y += 1.35; const under = floors(s).find(([l, r, y]) => g.x > l && g.x < r && was <= y + 0.6 && g.y >= y - 0.6); if (under) { g.y = under[2]; g.down = 1; g.x += under[4]; } else g.down = 0; if (g.y > PIT) return false;
    for (const i of g.left % 2 ? [0, 1] : [1, 0]) { const p = s.p[i]; if (p.carried || p.stun || Math.abs(p.x - g.x) > 20 || g.y < p.y - 58 || g.y - 18 > p.y) continue; const k = GEAR[g.kind]; if (k === 'pedal') p.heavy = LASTS; if (k === 'string') p.triple = LASTS; if (k === 'coffee') p.quick = LASTS; if (k === 'star') p.charge = FULL; if (k === 'merch') { convince(s, i, p.x, 6, say); p.wear = Math.max(0, p.wear - 35); } say('take', i, p.x, p.y - 60, g.kind); return false; }
    return g.left > 0;
  });
}
function solos(s, say) {
  for (const i of [0, 1]) {
    const p = s.p[i]; const o = s.p[1 - i]; if (!p.solo) continue; p.solo -= 1;
    if (s.who[i] === 'saad') { if (p.solo % 5 === 0 && !p.carried) s.notes.push({ x: p.x, y: p.y - 12 - (p.solo / 5 % 3) * 14, left: 90, of: i }); p.dashed = Math.min(p.dashed, 6); }
    else if (s.who[i] === 'clem') { if (p.vy > 2.4 && !p.ground) p.vy = 2.4; if (p.solo % 11 === 0 && !p.carried) s.notes.push({ x: p.x + p.face * 20, y: p.y - 18 - ((p.solo / 11) % 3) * 14, left: 105, of: i }); }
    else if (s.who[i] === 'adi') { if (p.solo % 9 === 0 && !p.carried) s.notes.push({ x: p.x - p.face * (2 + ((p.solo / 9) * 3 % 4) * 11), y: p.y - 14 - ((p.solo / 9) % 3) * 15, left: 100, of: i }); p.dashed = Math.min(p.dashed, 12); }
    else if (p.solo % 30 === 15 && !o.carried) s.hands.push({ x: o.x + o.vx * 10 + (chance(s) - 0.5) * 20, y: (standing(s, o) || [0, 0, FLOOR])[2], k: 0, of: i });
  }
  s.notes = s.notes.filter((n) => { n.left -= 1; const v = 1 - n.of; const o = s.p[v]; if (n.left > 0 && !o.sore && !o.safe && !o.carried && Math.abs(o.x - n.x) < 14 && n.y > o.y - height(o) - 3 && n.y < o.y + 6) { hurt(s, v, n.of, o.x < n.x ? -1 : 1, { hurt: 6, far: 2.5, high: 3.4, stun: 18 }, say); o.sore = 24; convince(s, n.of, o.x, 1, say); return false; } return n.left > 0; });
  s.hands = s.hands.filter((h) => { h.k += 1; const o = s.p[1 - h.of]; if (h.k === 22) say('hand', h.of, h.x, h.y); if (h.k > 22 && h.k < 40 && !o.root && !o.sore && !o.safe && o.ground && Math.abs(o.x - h.x) < 18 && Math.abs(o.y - h.y) < 5) { Object.assign(o, { root: 44, sore: 80, vx: 0, move: 0, dash: 0 }); h.k = 40; say('grab', 1 - h.of, h.x, h.y); } return h.k < 84; });
}

// Somebody to warm up with while a friend is on the way. `mind` is a small object of its own.
export function computer(s, i, mind, sharp = 0.6) {
  const p = s.p[i]; const o = s.p[1 - i]; const roll = () => { mind.r = Math.imul(mind.r | 1, 1103515245) + 12345 | 0; return (mind.r >>> 8 & 65535) / 65536; }; const dice = roll(); let b = 0; const [a, z] = edges(s);
  if (s.phase === 'over') return AGAIN; if (s.phase !== 'fight') return 0; if (p.carried) return s.t % (sharp > 0.7 ? 8 : 13) < 3 ? JUMP : 0;
  const home = z > a ? (a + z) / 2 : W / 2; const off = z > a && (p.x < a - 2 || p.x > z + 2); if (p.hang) return p.hang > 16 + mind.act * 30 ? (p.wall > 0 ? RIGHT : LEFT) | (s.t % 2 ? JUMP : 0) : p.wall > 0 ? RIGHT : LEFT; if (off && p.vy > 0 && walls(s).some(([l, r]) => Math.abs(p.x - (p.x < home ? r + 11 : l - 11)) < 16) && p.grip > 40) return p.x < home ? LEFT : RIGHT; if (off) { b |= p.x < home ? RIGHT : LEFT; if (p.vy > 0.5 && s.t % 10 < 4) b |= JUMP; if (p.vy > 2 && !p.air && s.t % 16 < 3) b |= DASH; return b; }
  if (s.t >= (mind.until || 0)) { mind.until = s.t + 8 + Math.floor(roll() * 20); const g = s.gear.find((q) => q.y > 60); mind.goal = g && roll() < 0.6 ? 'gear' : roll() < 0.16 ? 'back' : 'near'; mind.jump = roll() < sharp * 0.34 || o.y < p.y - 34; mind.act = roll(); }
  const g = s.gear[0]; const goal = mind.goal === 'gear' && g ? g.x : o.x; const d = goal - p.x; const near = Math.abs(o.x - p.x) < (44 + CAST[s.who[i]].reach) * long(s, i) && Math.abs(o.y - p.y) < 46 * long(s, i); let way = Math.sign(d) * (mind.goal === 'back' ? -1 : 1); if (p.ground && z > a && ((p.x < a + 18 && way < 0) || (p.x > z - 18 && way > 0))) way = 0;
  if (!near || mind.goal !== 'near') b |= way > 0 ? RIGHT : way < 0 ? LEFT : 0; else b |= o.x > p.x ? RIGHT : LEFT; if (mind.jump && s.t % 26 < 13) b |= JUMP;
  if (near && s.t % 7 < 3 && dice < sharp) { b |= HIT; if (mind.act < 0.22) b |= DOWN; } else if (!near && Math.abs(o.y - p.y) < 30 && (o.x - p.x) * p.face > 0 && dice < sharp * 0.05) b |= SHOOT; else if (!near && dice < sharp * 0.03) b |= DASH;
  const danger = s.shots.some((q) => q.of !== i && !q.fire && (p.x - q.x) * q.vx > 0 && Math.abs(p.x - q.x) < 90) || (o.move && o.move < 4 && Math.abs(o.x - p.x) < 60 && o.mt < 6); if (danger && p.ground && mind.act < sharp * 0.4) return DOWN | (mind.act < sharp * 0.15 ? (o.x > p.x ? RIGHT : LEFT) : 0);
  if (!p.ground && p.y < o.y - 40 && Math.abs(o.x - p.x) < 18 && dice < sharp * 0.4) b |= DOWN | HIT; if (p.charge >= FULL && s.t % 60 < 3) b |= SOLO; return b;
}
