// The rules of the fight. Two devices run this at the same time and only tell each other which buttons
// are down, so the same buttons must always give the same fight, to the last bit: no Math.random, no
// sines, no clock, no page. Sixty steps are one second.

export const VERSION = 15; // both players need the same rules
export const SECOND = 1 / 60; // of one step
export const W = 1200; export const H = 420; export const FLOOR = 290; export const PIT = 342; // the boards, and the hands of the crowd
export const LEFT = 1; export const RIGHT = 2; export const JUMP = 4; export const HIT = 8; export const AGAIN = 16; export const DOWN = 32; export const SHOOT = 64; export const DASH = 128; export const SOLO = 256;
export const COL = 20; export const COLS = W / COL; export const FULL = 1000; export const WIN = 3; export const AMMO = 3; export const MAX_HP = 100;
// The stage loses a piece on both sides at each of these moments, and shakes for a while before. The last one takes the rest.
export const FALLS = [1500, 2280, 3060, 3840]; export const WARN = 120; export const PIECE = 40; // so wide is one piece of the boards

export const CAST = {
  // Quick and light, shoots hair color dye. Transforms into the Skull Octopus.
  saad: { run: 3.25, jump: 6.7, dash: 7.2, pace: 0.93, power: 1.06, reach: 5, gives: 1.02 },
  // Slower and heavy, shoots kittens. Transforms into Megatron of Cats.
  sharkas: { run: 2.75, jump: 6.4, dash: 6.4, pace: 1.13, power: 1.37, reach: 8, gives: 0.82 },
  // Nimble dark artist & vocalist, shoots framed art. Transforms into the Dark & Evil Pain Canvas.
  clem: { run: 3.05, jump: 6.85, dash: 6.9, pace: 1.04, power: 1.19, reach: 5, gives: 0.94 },
  // The bassist, who also does the sound: slow, heavy, with the long neck of a bass. Throws a cable, in-ears and a battery. Transforms into the Vampire.
  bursheh: { run: 2.85, jump: 6.5, dash: 6.6, pace: 1.02, power: 1.34, reach: 10, gives: 0.88 },
  // Thin and light, with the long shovel of a pizza oven. His pizzas come back, his burgers leave melted cheese behind, and it holds whoever steps into it. Transforms into the Orange Brute.
  hazza3: { run: 3.2, jump: 6.85, dash: 7.1, pace: 0.98, power: 1.0, reach: 11, gives: 1.07 },
  // A runner with a tennis racket: the fastest, with the longest reach. His ball bounces, and he returns everything. Transforms into the Moose.
  adi: { run: 3.5, jump: 6.6, dash: 7.5, pace: 1.03, power: 0.92, reach: 12, gives: 0.98 },
  // The secret one. Tall and light, with the brush of a nail polish bottle. Her peppers set people on fire, and she eats them. Transforms into the Street Cat.
  jassmin: { run: 3.15, jump: 6.8, dash: 7.0, pace: 1, power: 0.87, reach: 9, gives: 1.05 },
};
// Shared defaults. Every boss has something only it can do, and all of them are equally hard to beat: measured with the computer
// on both sides, each pairing from both ends, the same fights every time. Megatron hits hardest, so he is no harder to push than the rest.
const boss = (own = {}) => ({ time: 480, power: 1.95, kick: 1.42, reach: 2.1, firm: 0.34, run: 1.18, ...own });
export const BOSS = {
  saad: boss({ run: 1.38, power: 2.16, kick: 1.48, firm: 0.34, reach: 2.09 }),
  sharkas: boss({ power: 1.82, kick: 1.52, firm: 0.42 }),
  clem: boss({ run: 1.20, power: 2.08, kick: 1.44, firm: 0.42 }),
  bursheh: boss({ run: 1.3, power: 2.0, kick: 1.45, firm: 0.38 }),
  hazza3: boss({ run: 1.3, power: 2.14, kick: 1.45, firm: 0.36 }),
  adi: boss({ run: 1.42, power: 2.31, kick: 1.46, firm: 0.36 }),
  jassmin: boss({ run: 1.46, power: 2.24, kick: 1.45, firm: 0.38 }),
};
for (const who of Object.keys(CAST)) BOSS[who] ||= boss();
const strong = (s, i) => (s.p[i].solo ? BOSS[s.who[i]].power : 1); const long = (s, i) => (s.p[i].solo ? BOSS[s.who[i]].reach : 1);
// What one can do. Steps to wind up, to hit and to recover; how far it reaches behind, ahead, up and down; what it does.
export const JAB = 1; export const JAB2 = 2; export const BIG = 3; export const LIFT = 4; export const AIR = 5; export const SMASH = 6; export const RUSH = 7; export const FIRE = 8; export const SLIDE = 9;
export const MOVES = {
  [JAB]: { wind: 3, open: 4, rest: 9, box: [-12, 40, 56, 27], hurt: 4, far: 1.1, high: 1.6, stun: 19, stop: 4, fans: 0 },
  [JAB2]: { wind: 3, open: 4, rest: 11, box: [-12, 44, 58, 27], hurt: 5, far: 1.5, high: 1.9, stun: 21, stop: 5, fans: 1 },
  [BIG]: { wind: 6, open: 5, rest: 17, box: [-14, 50, 64, 26], hurt: 9, far: 4.3, high: 4.2, stun: 27, stop: 9, fans: 2 },
  [LIFT]: { wind: 5, open: 6, rest: 14, box: [-14, 42, 68, 0], hurt: 7, far: 0.7, high: 7.2, stun: 35, stop: 6, fans: 1 },
  [AIR]: { wind: 4, open: 8, rest: 9, box: [-14, 44, 64, -14], hurt: 7, far: 3.3, high: 3.3, stun: 24, stop: 6, fans: 1 },
  [SMASH]: { wind: 9, open: 60, rest: 16, box: [-18, 26, 36, -24], hurt: 11, far: 1.2, high: -7.5, stun: 26, stop: 10, fans: 3 },
  [RUSH]: { wind: 1, open: 10, rest: 13, box: [-10, 38, 54, 4], hurt: 8, far: 3.9, high: 3.6, stun: 24, stop: 7, fans: 1 },
  [FIRE]: { wind: 4, open: 1, rest: 9 },
  [SLIDE]: { wind: 3, open: 10, rest: 12, box: [-10, 44, 26, 0], hurt: 7, far: 2.6, high: 5.4, stun: 25, stop: 6, fans: 1 },
};
// A pepper burns for this long and costs 2 health every so many steps. A meal takes this long, and she is hungry again after a while.
const CLIMB = 36; // what one jump up a column costs of the 150 one can hold on for
export const BURN = 156; const SEAR = 24; export const MEAL = 40; const FULL_UP = 480;
// What Bursheh throws, always in this order: a cable, in-ears, a battery. All of it is live. Whoever is hit stands under current for
// so long, and as long as their feet are on the floor a jolt goes through them every so many steps. No ground, no current.
const KITS = 3; export const ZAP = 168; const JOLT = 28; const SHOCK = 26;
// What Hazza3 throws, in turn: a pizza, which flies like a frisbee and comes back to him, and a burger, which is heavy and leaves melted
// cheese where it lands. Both stick: whoever is hit, or steps into the cheese, stands glued to the floor for so many steps. They can hit
// and shoot, but not walk, jump or block. A boss tears loose twice as fast. After that nothing sticks to them for a while, so nobody is held for ever.
const FOOD = 2; export const GOO = 34; const WIPED = 40; const PIZZA = 8; const BURGER = 9; const SPREAD = 260; const stick = (s, v, by, say) => { const o = s.p[v]; if (o.wiped || o.goo) return false; o.goo = o.solo ? GOO >> 1 : GOO; say('goo', by, o.x, o.y - 26, v); return true; };
// Gear that comes down on a parachute, and for how long it helps.
export const GEAR = ['pedal', 'string', 'coffee', 'merch', 'star']; const LASTS = 540;

const fighter = (i) => ({ x: MID + (i ? START : -START), y: FLOOR, vx: 0, vy: 0, face: i ? -1 : 1, ground: 1, late: 0, air: 1, hop: 0, drop: 0, wall: 0, walled: 0, edge: 0, wantJump: 0, wantHit: 0, wantShoot: 0, wantDash: 0, wantSolo: 0, held: 0, holdBlock: 0, move: 0, mt: 0, did: 0, dash: 0, way: 0, dashed: 0, airdash: 1, stun: 0, root: 0, safe: 0, carried: 0, free: 0, trips: 0, tug: 0, sore: 0, solo: 0, cast: 0, coil: 0, reel: 0, rush: 0, aim: 1, cool: 0, recover: 0, shells: 2, fx: 0, origin: 0, end: 0, level: 0, level2: 0, charge: 0, hp: MAX_HP, shield: 100, guard: 0, guardLock: 0, crouchTicks: 0, guardBreak: 0, sticky: 0, bleed: 0, bleedTick: 0, bleedBy: 0, bruise: 0, daze: 0, dazeTime: 0, hot: 0, hotTick: 0, hotBy: 0, mark: 0, dyePops: 0, paint: 0, eat: 0, fed: 0, leap: 0, rake: 0, kit: 0, zap: 0, zapTick: 0, zapBy: 0, buzz: 0, bats: 0, sip: 0, goo: 0, wiped: 0, wear: 0, combo: 0, ammo: AMMO, load: 0, low: 0, roll: 0, rolled: 0, hang: 0, grip: 150, kick: 0, heavy: 0, triple: 0, quick: 0 });
// Whose fans stand where. Your own are next to your side of the stage, theirs are behind them, by the exit.
function seats({ left, right }) { const f = new Uint8Array(COLS); for (let c = 0; c < COLS; c += 1) { const mine = c < COLS / 2; const near = mine ? c * COL >= left + CROWD / 2 : c * COL < right - CROWD / 2; f[c] = mine === near ? 0 : 1; } return f; }
export function create(seed = 1, who = ['saad', 'sharkas']) { const v = (seed >>> 0) || 1; return { t: 0, seed: seed | 0 || 1, venue: v, seen: 1 << v % WORLDS, broken: 0, chips: [0, 0], phase: 'ready', wait: 0, score: [0, 0], who: [...who], round: 0, stop: 0, won: -1, last: [0, 0], again: [0, 0], fans: seats(venueLayout({ venue: v })), p: [fighter(0), fighter(1)], notes: [], hands: [], shots: [], fires: [], puddles: [], gear: [], next: 260 }; }
const all = (l) => l.map((o) => ({ ...o }));
export function copy(s) { return { ...s, score: [...s.score], who: [...s.who], last: [...s.last], again: [...s.again], chips: [...s.chips], fans: s.fans.slice(), p: all(s.p), notes: all(s.notes), hands: all(s.hands), shots: all(s.shots), fires: all(s.fires), puddles: all(s.puddles), gear: all(s.gear) }; }
// One number for a whole state, to see whether both devices still agree.
export function sum(s) {
  let h = 2166136261; const add = (v) => { h = Math.imul(h ^ (v * 4096) | 0, 16777619); };
  add(s.t); add(s.round); add(s.wait); add(s.stop); add(s.next); add(s.won); add(s.broken); add(s.seen); s.chips.forEach(add); add(s.seed / 8192); add((s.venue || 1) / 8192); s.score.forEach(add); s.last.forEach(add); s.again.forEach(add); s.fans.forEach(add); add(s.phase.length);
  for (const l of [s.p, s.notes, s.hands, s.shots, s.fires, s.puddles, s.gear]) { add(l.length); for (const o of l) for (const k in o) add(o[k]); } return h >>> 0;
}

export const fallen = (s) => { let n = 0; for (const at of FALLS) if (s.round >= at) n += 1; return n; };

// ---------- The stage ----------
// Every round gets a stage of its own, made from one number: how wide it is, what one can stand on, what moves and what
// hangs from the roof. The same number makes the same stage on both devices. It is made once and kept, because it is
// asked for many times in every step.
const MID = W / 2; const START = 100; // where the two begin, from the middle
const CROWD = 160; // so deep is the crowd on either side, from the boards to the exit
const FAR = 700; // nobody gets that far behind the exit without having come down. Only so that no round can go on for ever
export const WORLDS = 8; export const world = (s) => (s.venue >>> 0) % WORLDS; // the places to play in. What they look like is for the view
// How many stacks of speakers, hanging bridges, sliding ones and lifts a stage gets. Small ones are for hopping from one to the next.
const PLANS = [{ amps: 3, hang: 2, slide: 0, lift: 0 }, { amps: 1, hang: 0, slide: 3, lift: 0 }, { amps: 1, hang: 1, slide: 0, lift: 3 }, { amps: 0, hang: 6, slide: 0, lift: 0, small: 1 }, { amps: 1, hang: 1, slide: 0, lift: 0 }, { amps: 2, hang: 2, slide: 1, lift: 0 }, { amps: 1, hang: 2, slide: 1, lift: 1 }, { amps: 2, hang: 0, slide: 1, lift: 1 }];
const made = new Map();
export function venueLayout(s) {
  const id = (s.venue >>> 0) || 1; let ly = made.get(id);
  if (!ly) { if (made.size > 15) made.clear(); ly = build(id); made.set(id, ly); }
  return ly;
}
function build(id) {
  let h = Math.imul(id ^ id >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39) >>> 0; // numbers next to each other should not look alike
  const pick = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return (h >>> 8) / 16777216; };
  const ri = (lo, hi) => Math.round(lo + pick() * (hi - lo)); const odds = (k) => pick() < k; const either = () => (odds(0.5) ? 1 : -1);
  const half = ri(8, 11); const wide = half * PIECE; const from = MID - wide; const to = MID + wide; const left = from - CROWD; const right = to + CROWD;
  const twin = odds(0.45); // the same on both sides, or free
  const plan = PLANS[ri(0, PLANS.length - 1)]; const more = half > 9 ? 1 : 0;
  const towers = []; const amps = []; const balconies = []; const rigs = []; const springs = [];
  // Columns of speakers hang from the roof: beside the stage, over the crowd, and now and then over the stage itself.
  const column = (cx, top, low) => { towers.push({ cx, w: 42, top, low }); };
  const outer = () => { const top = ri(92, 144); return [ri(54, 96), top, Math.min(234, top + ri(84, 126))]; }; const one = outer(); const other = twin ? one : outer(); const there = odds(0.78);
  if (there) column(left + one[0], one[1], one[2]); if (twin ? there : odds(0.78)) column(right - other[0], other[1], other[2]);
  if (odds(0.3)) { const off = odds(0.4) ? 0 : ri(120, wide - 130); const top = ri(76, 104); const low = Math.min(190, top + ri(76, 104)); const way = either(); column(MID + off * way, top, low); if (twin && off) column(MID - off * way, top, low); }
  // Puts something somewhere, if there is room for it on its whole way. Twins get another one on the other side.
  const x = (q) => q.w / 2 + (q.span || 0) * 0.75; const dy = (q) => (q.vspan || 0) * 0.75; // so far it goes from its middle
  const free = (q) => [...amps, ...balconies, ...rigs].every((o) => Math.abs(o.cx - q.cx) > x(o) + x(q) + 12 || Math.abs(o.y - q.y) > dy(o) + dy(q) + 46) && towers.every((o) => Math.abs(o.cx - q.cx) > x(q) + 39 || q.y - dy(q) > o.low + 68 || q.y + dy(q) < o.top - 70);
  const put = (list, most, w, y, way = {}) => {
    const off = Math.round((pick() * 2 - 1) * (wide - 30)); const far = x({ w, ...way }); const at = !twin ? [off] : Math.abs(off) < far + 10 ? [0] : [off, -off]; const over = list === amps ? -26 : 60; // the ones that hang may hang over the crowd a little
    const all = at.map((d, k) => ({ cx: MID + d, w, y, ...way, ...(k && way.dir ? { dir: -way.dir } : {}) }));
    if (list.length + all.length > most || all.some((q) => q.cx - far < from - over || q.cx + far > to + over || !free(q))) return 0; list.push(...all); return all.length;
  };
  const several = (n, go, most = 14) => { for (let tries = 0, got = 0; got < n && tries < n * most; tries += 1) got += go(); };
  several(plan.amps && plan.amps + more, () => put(amps, 4, ri(92, 148), ri(212, 246)));
  several(plan.lift, () => put(rigs, 4, ri(84, 116), ri(152, 188), { span: 0, vspan: ri(40, 62), vdir: either(), phase: ri(0, 479) }));
  several(plan.slide, () => put(rigs, 4, ri(86, 142), ri(110, 206), { span: ri(64, 180), dir: either(), phase: ri(0, 479) }));
  several(plan.hang && plan.hang + more, () => (plan.small ? put(balconies, 6, ri(62, 88), ri(106, 236)) : put(balconies, 6, ri(86, 158), ri(106, 200))));
  // What nobody can get to goes again: everything has to be one double jump from the boards or from something else.
  const near = new Set(); for (let k = 0; k < 4; k += 1) for (const q of [...amps, ...rigs, ...balconies]) if (q.y + dy(q) > FLOOR - 104 || [...near].some((o) => o.y - dy(o) - q.y - dy(q) < 104 && Math.abs(o.cx - q.cx) - x(o) - x(q) < 70)) near.add(q);
  for (const list of [amps, balconies, rigs]) list.splice(0, list.length, ...list.filter((q) => near.has(q)));
  several(2 - amps.length - balconies.length - rigs.length, () => put(balconies, 6, ri(76, 124), ri(188, 224)), 90); // never quite empty
  // Pads that throw one up, on the boards or on a stack of speakers, but never where somebody starts.
  const pad = (cx, w, y) => { if (springs.length < 4 && springs.every((q) => Math.abs(q.cx - cx) > 90)) springs.push({ cx, w, y }); };
  several(ri(0, 2), () => { const off = Math.round((pick() * 2 - 1) * (wide - 70)); if (Math.abs(Math.abs(off) - START) < 54 || amps.some((q) => Math.min(Math.abs(q.cx - MID - off), twin ? Math.abs(q.cx - MID + off) : 999) < q.w / 2 + 32)) return 0; pad(MID + off, 52, FLOOR); if (twin) pad(MID - off, 52, FLOOR); return 1; });
  if (odds(0.3)) for (const q of amps.filter((o) => o.w > 103).slice(0, twin ? 2 : 1)) pad(q.cx, 48, q.y);
  return { from, to, left, right, cut: [0, 0.25, 0.5, 0.75, 1].map((k) => Math.round(half * k)), amps, balconies, rigs, springs, towers };
}
export const exits = (s) => { const { left, right } = venueLayout(s); return [left, right]; };
// Where the boards end right now. They fall piece by piece, and a boss can break off early what would fall next.
export function edges(s) { const n = fallen(s); if (n > 3) return [MID, MID]; const { from, to, cut } = venueLayout(s); return [from + Math.max(cut[n], s.chips[0]) * PIECE, to - Math.max(cut[n], s.chips[1]) * PIECE]; }
export function rigAt(s, r) {
  const k = (s.round + (r.phase || 0)) % 480;
  const spd = ((r.span || 0) / 160) * (r.dir || 1);
  const dx = (k < 240 ? k - 120 : 360 - k) * spd;
  const vx = k < 240 ? spd : -spd;
  const vspd = ((r.vspan || 0) / 160) * (r.vdir || 1);
  const dy = (k < 240 ? k - 120 : 360 - k) * vspd;
  const vy = k < 240 ? vspd : -vspd;
  return [r.cx + dx, vx, r.y + dy, vy];
}
export const drift = (s) => { const r = venueLayout(s).rigs[0]; return r ? rigAt(s, r)[0] - r.cx : 0; };
// Everything on the stage has a bit of its own that says whether a boss has broken it: 4 stacks, 6 bridges, 4 moving ones, 4 columns, 4 pads.
export const BIT = { amp: 0, bridge: 4, rig: 10, column: 14, pad: 18 }; export const whole = (s, kind, k) => !(s.broken & (1 << (BIT[kind] + k)));
// The hanging columns are solid: one can hold on to them, climb them and stand on them.
export const walls = (s) => (fallen(s) > 2 ? [] : venueLayout(s).towers.filter((_, k) => whole(s, 'column', k)).map((q) => [q.cx - q.w / 2, q.cx + q.w / 2, q.top, q.low]));
// The pads that still have something under them.
export function springs(s) {
  const n = fallen(s); const [a, z] = edges(s); const ly = venueLayout(s);
  return ly.springs.filter((q, k) => whole(s, 'pad', k) && (q.y === FLOOR ? q.cx > a + 8 && q.cx < z - 8 : n < 2 && whole(s, 'amp', ly.amps.findIndex((o) => o.cx === q.cx))));
}
// Everything one can stand on: from, to, height, whether one can drop through it, and how fast it moves (vx, vy).
export function floors(s) {
  const n = fallen(s); const list = []; const [a, z] = edges(s); const ly = venueLayout(s); const flat = (q) => list.push([q.cx - q.w / 2, q.cx + q.w / 2, q.y, 1, 0, 0]);
  if (z > a) list.push([a, z, FLOOR, 0, 0, 0]);
  if (n < 2) ly.amps.forEach((q, k) => { if (whole(s, 'amp', k)) flat(q); });
  if (n < 3) ly.rigs.forEach((q, k) => { if (whole(s, 'rig', k)) { const [cx, vx, cy, vy] = rigAt(s, q); list.push([cx - q.w / 2, cx + q.w / 2, cy, 1, vx, vy]); } });
  if (n < 1) ly.balconies.forEach((q, k) => { if (whole(s, 'bridge', k)) flat(q); });
  for (const [l, r, top] of walls(s)) list.push([l - 2, r + 2, top, 1, 0, 0]);
  return list;
}
// A boss breaks whatever it hits. Coming down hard on the boards (slam), it also breaks off the end of the stage: never more
// than what falls next anyway, and never the piece it stands on.
function smash(s, who, x0, x1, y0, y1, say, slam = false) {
  const n = fallen(s); const ly = venueLayout(s); const l = Math.min(x0, x1); const r = Math.max(x0, x1);
  const hit = (kind, k, cx, w, top, low = top) => {
    if (!whole(s, kind, k) || cx + w / 2 < l || cx - w / 2 > r || low < y0 || top > y1) return;
    s.broken |= 1 << (BIT[kind] + k); say('smash', who, cx, top, BIT[kind] + k);
    for (const f of s.p) if (f.ground && Math.abs(f.y - top) < 4 && Math.abs(f.x - cx) < w / 2 + 10) f.ground = 0;
  };
  if (n < 2) ly.amps.forEach((q, k) => hit('amp', k, q.cx, q.w, q.y));
  if (n < 1) ly.balconies.forEach((q, k) => hit('bridge', k, q.cx, q.w, q.y));
  if (n < 3) { ly.rigs.forEach((q, k) => { const [cx, , cy] = rigAt(s, q); hit('rig', k, cx, q.w, cy); }); ly.towers.forEach((q, k) => hit('column', k, q.cx, q.w, q.top, q.low)); }
  ly.springs.forEach((q, k) => hit('pad', k, q.cx, q.w, q.y));
  if (!slam || n > 2 || y0 > FLOOR || y1 < FLOOR) return; const [a, z] = edges(s); const x = s.p[who].x;
  [a, z - PIECE].forEach((at, k) => { const off = Math.max(ly.cut[n], s.chips[k]); if (off < ly.cut[n + 1] && at < r && at + PIECE > l && (x < at - 4 || x > at + PIECE + 4)) { s.chips[k] = off + 1; say('chip', who, at + PIECE / 2, FLOOR, k); } });
}
const seat = (x) => Math.max(0, Math.min(COLS - 1, Math.floor(x / COL)));
const chance = (s) => { let x = s.seed; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; s.seed = x | 0 || 1; return (x >>> 0) / 4294967296; };
// The n nearest fans who can see it change their minds.
function convince(s, i, x, n, say) {
  const [a, b] = edges(s); const [first, last] = exits(s); let left = n;
  for (let d = 0; d < COLS && left; d += 1) for (const c of d ? [seat(x) - d, seat(x) + d] : [seat(x)]) { const at = c * COL + COL / 2; if (left && at > first && at < last && s.fans[c] !== i && !(at > a && at < b)) { s.fans[c] = i; left -= 1; say('fan', i, at, PIT); } }
}

// On to the next place. Every world comes up once before any of them comes back, in an order nobody knows.
export function newPlace(s) {
  const list = () => [...Array(WORLDS).keys()].filter((w) => !(s.seen >> w & 1)); if (!list().length) s.seen = 1 << world(s);
  const left = list(); const next = left[Math.floor(chance(s) * left.length)];
  Object.assign(s, { seen: s.seen | 1 << next, venue: (1 + Math.floor(chance(s) * 2 ** 27)) * WORLDS + next, broken: 0, chips: [0, 0] }); const ly = venueLayout(s);
  s.fans = seats(ly); for (const p of s.p) p.x = Math.max(ly.from, Math.min(ly.to, p.x));
}
function newRound(s, keepPlace = false) {
  const keep = s.p.map((p) => p.charge); // what somebody has saved for the boss goes on into the next round, like in Mortal Kombat. A rematch empties it first
  Object.assign(s, { phase: 'ready', wait: 0, round: 0, stop: 0, won: -1, p: [fighter(0), fighter(1)], notes: [], hands: [], shots: [], fires: [], puddles: [], gear: [], next: 260 });
  s.p.forEach((p, i) => { p.charge = Math.max(0, Math.min(FULL, keep[i])); }); if (!keepPlace) newPlace(s);
}
// Out is who comes down behind the last fans, or is carried there. In the air one can still come back, however far out.
const beyond = (s, x) => { const { left, right } = venueLayout(s); return x < left ? left - x : x > right ? x - right : 0; };
const gone = (s, p) => { const far = beyond(s, p.x); return far > FAR || (far > 0 && p.y >= PIT); };
// The round is decided, but nobody stops in the air: the loser goes on falling until they are gone, the winner comes down.
function falling(s) {
  const lose = s.p[1 - s.won]; const win = s.p[s.won];
  if (lose.y < H + 200) { lose.vy = Math.min(9, lose.vy + 0.3); lose.x += lose.vx; lose.y += lose.vy; }
  if (win.ground || win.y >= PIT) return; const was = win.y; win.vy = Math.min(7.4, Math.max(0, win.vy) + 0.3); win.y = Math.min(PIT, win.y + win.vy);
  const under = floors(s).find(([l, r, y]) => win.x >= l - 8 && win.x <= r + 8 && was <= y + 1 && win.y >= y - 1); if (under) { win.y = under[2]; win.vy = 0; win.ground = 1; }
}

// buttons: [player 0, player 1]. say(what, who, x, y, strength) is for sounds and sparks only.
// Optional solo-only `opts` ({ winTarget, noHazards, keepPlace }) never alters online state shape or sum(s).
export function step(s, buttons, say = () => {}, opts = null) {
  const winTarget = opts?.winTarget || WIN;
  const noHazards = Boolean(opts?.noHazards);
  const keepPlace = Boolean(opts?.keepPlace);
  s.t += 1; const down = [0, 1].map((i) => buttons[i] & ~s.last[i]); s.last = [buttons[0], buttons[1]];
  if (s.phase === 'over') {
    for (const i of [0, 1]) if (buttons[i] & AGAIN) s.again[i] = 1;
    if (s.again[0] && s.again[1]) { s.score = [0, 0]; s.again = [0, 0]; s.p.forEach((p) => { p.charge = 0; }); newRound(s, keepPlace); } return;
  }
  if (s.phase === 'ready') { s.wait += 1; if (s.wait >= 90) { s.phase = 'fight'; s.wait = 0; s.p.forEach((p, i) => { p.holdBlock = buttons[i] & HIT ? 1 : 0; p.held = 0; p.wantSolo = 0; }); say('fight', -1, W / 2, FLOOR); } return; }
  if (s.phase === 'point') { s.wait += 1; falling(s); if (s.wait >= 130) { if (Math.max(...s.score) >= winTarget) { s.phase = 'over'; s.wait = 0; say('over', s.won, W / 2, FLOOR); } else newRound(s, keepPlace); } return; }
  for (const i of [0, 1]) {
    const p = s.p[i]; const d = down[i];
    if (d & JUMP) p.wantJump = 7; if (d & HIT) p.wantHit = 9; if (d & SHOOT) p.wantShoot = 9; if (d & DASH) p.wantDash = 7; if (d & SOLO) p.wantSolo = 7;
    if (buttons[i] & HIT) { if (!p.holdBlock) p.held += 1; } else { p.holdBlock = 0; p.held = 0; }
  }
  if (s.stop > 0) { s.stop -= 1; return; } // everything stands still for a moment when a hit lands
  s.round += 1;
  if (noHazards) {
    // Keep rig period (480) & passive meter parity intact while suppressing automatic stage collapses in idle drills.
    if (s.round >= 1200) s.round -= 480;
  } else {
    for (const at of FALLS) { if (s.round === at - WARN) say('crack', -1, W / 2, FLOOR); if (s.round === at) say('fall', FALLS.indexOf(at), W / 2, FLOOR); }
  }
  for (const i of [0, 1]) move(s, i, buttons[i], down[i], say);
  fight(s, say); solos(s, say); flying(s, say); statuses(s, say); if (!noHazards) gear(s, say);
  const ko = s.p.map((p) => p.hp <= 0);
  const out = s.p.map((p) => gone(s, p));
  const dead = [out[0] || ko[0], out[1] || ko[1]];
  if (dead[0] || dead[1]) {
    if (dead[0] && dead[1]) { newRound(s, keepPlace); return; }
    if (opts?.drillReset) { newRound(s, true); s.p.forEach((p) => { p.charge = 0; }); s.phase = 'fight'; s.wait = 0; return; }
    s.won = dead[0] ? 1 : 0; s.score[s.won] += 1; s.phase = 'point'; s.wait = 0;
    const loser = s.p[1 - s.won]; const winner = s.p[s.won]; const at = [loser.x, Math.min(PIT, loser.y)]; const away = out[1 - s.won] ? (loser.x < MID ? -1 : 1) : loser.x < winner.x ? -1 : 1;
    Object.assign(winner, { stun: 0, move: 0, dash: 0, roll: 0, hang: 0, carried: 0 }); Object.assign(loser, { carried: 0, ground: 0, stun: 90, move: 0, dash: 0, roll: 0, hang: 0, low: 0, guard: 0 });
    if (out[1 - s.won]) Object.assign(loser, { vx: away * 2.2, vy: -2.6 }); // let go behind the last fans
    else { Object.assign(loser, { vx: away * 11.5, vy: -6.2 }); say('ko', s.won, loser.x, loser.y - 28); }
    say('point', s.won, ...at);
  }
}

const times = (p, c) => { const m = MOVES[p.move]; const k = c.pace * (p.quick ? 0.8 : 1); return [Math.round(m.wind * k), Math.round(m.wind * k) + m.open, Math.round(m.wind * k) + m.open + Math.round(m.rest * k)]; };
// 0 winding up, 1 hitting, 2 recovering
// Matched 1:1 to 3D cartoon fighter heights (HERO_SCALE 1.30 / PX 0.032 -> ~62px standing, ~92px boss, 24px crouch/roll/slide, 72px boss crouch)!
export const height = (p) => (p.solo ? (p.low || p.roll || p.move === SLIDE ? 72 : 92) : (p.low || p.roll || p.move === SLIDE ? 24 : 62)); // how tall somebody is right now
export const stage = (p, who) => { const [a, b] = times(p, CAST[who]); return p.mt <= a ? 0 : p.mt <= b ? 1 : 2; };
const begin = (p, what) => { p.move = what; p.mt = 0; p.did = 0; p.wantHit = 0; };

function thrown(p, high, say, i) { Object.assign(p, { carried: 0, free: 0, stun: 0, eat: 0, root: 0, goo: 0, vy: -high, ground: 0, late: 0, air: 1, airdash: 1, hop: 0, move: 0, dash: 0, low: 0, guard: 0, crouchTicks: 0, roll: 0, hang: 0, grip: 150 }); say('throw', i, p.x, PIT, high); }

function move(s, i, b, down, say) {
  const p = s.p[i]; const who = s.who[i]; const c = CAST[who]; for (const k of ['fx', 'recover', 'cool', 'wantJump', 'wantHit', 'wantShoot', 'wantDash', 'wantSolo', 'safe', 'tug', 'sore', 'late', 'drop', 'walled', 'dashed', 'rolled', 'heavy', 'triple', 'quick', 'guardBreak', 'sticky', 'bruise', 'dazeTime', 'fed', 'mark', 'wiped']) if (p[k] > 0) p[k] -= 1;
  if (p.dazeTime === 0 && p.daze > 0) p.daze = 0;
  if (!p.solo) p.charge = Math.min(FULL, p.charge + (s.round & 1)); // no meter for the next one while this one is on
  if (p.triple) { p.ammo = AMMO; p.load = 0; } else if (p.ammo < AMMO) { p.load += 1; if (p.load >= 75) { p.load = 0; p.ammo += 1; } }
  if (p.carried) {
    // Hand over hand to the nearest exit, unless they shake free or pass over their own people.
    p.carried += 1; p.x += (p.x < MID ? -1 : 1) * 1.35; p.y = PIT; p.vx = 0; p.guard = 0; p.low = 0; p.crouchTicks = 0;
    if (!beyond(s, p.x) && s.fans[seat(p.x)] === i) { s.fans[seat(p.x)] = 1 - i; thrown(p, 8.3, say, i); p.safe = 14; return; }
    if (down & (JUMP | DASH) && !p.tug) { p.tug = 4; p.free += 1; say('tug', i, p.x, PIT); if (escapeLeft(p) <= 0) { thrown(p, 7.8, say, i); p.vx = p.x < MID ? 2.4 : -2.4; p.safe = 20; p.wantJump = 0; p.wantDash = 0; } }
    return;
  }
  if (p.bats) { flight(s, i, say); if (p.bats) return; }
  if (p.kick > 0) p.kick -= 1; if (!p.walled) p.wall = 0; const steer = (b & RIGHT ? 1 : 0) - (b & LEFT ? 1 : 0); const dir = p.kick && steer === p.wall ? 0 : steer; const slow = p.sticky > 0 ? 0.65 : 1; const fast = (p.solo ? BOSS[who].run : 1) * (p.quick ? 1.28 : 1) * slow; const top = c.run * fast; const part = p.move ? stage(p, who) : -1; const landed = p.did && part === 2; // a hit that landed may go on into a jump, a dash or the next hit
  if (p.goo > 0 && p.ground && !p.stun) { p.goo -= 1; p.vx = 0; p.wantJump = p.wantDash = 0; if (!p.goo) { p.wiped = WIPED; say('loose', i, p.x, p.y); } } // glued to the floor. In the air it waits until they come down
  if (!p.stun && !p.roll && !p.dash) special(s, i, b, say);
  if (p.stun > 0) {
    p.stun -= 1; p.low = 0; p.guard = 0; p.crouchTicks = 0; p.vx = p.vx * (p.ground ? (p.goo ? 0.5 : 0.86) : Math.abs(p.vx) > 5.5 ? 0.965 : 0.984) + dir * 0.05;
  } else if (p.rush > 0) {
    p.rush -= 1; p.vx = p.aim * CHARGE * dyed(p); p.vy = 0; p.low = p.guard = p.crouchTicks = p.wantHit = p.wantShoot = p.wantDash = 0;
    smash(s, i, p.x - p.aim * 16, p.x + p.aim * 46, p.y - 46, p.y - 3, say);
    const o = s.p[1 - i];
    if (!p.did && !o.safe && !o.carried && Math.abs(o.x - (p.x + p.aim * HORNS[0])) < HORNS[1] && o.y > p.y - 42 && o.y - height(o) < p.y + 4) {
      p.did = 1; p.rush = 0; p.recover = 14; p.vx = p.aim * 2.5;
      hurt(s, 1 - i, i, p.aim, { hurt: 19, far: 8.6, high: 6.8, stun: 34 }, say);
      convince(s, i, o.x, 2, say); s.stop = 10; say('stampede', i, o.x, o.y - 26, 1);
    } else if (p.rush === 0) { p.recover = 18; p.vx *= 0.35; }
  } else if (p.leap > 0) { // the cat is in the air, claws first
    p.leap -= 1; p.vx = p.aim * LEAP * dyed(p); smash(s, i, p.x, p.x + p.aim * 40, p.y - height(p), p.y - 3, say); p.low = p.guard = p.crouchTicks = p.wantHit = p.wantShoot = p.wantDash = 0; const o = s.p[1 - i];
    if (p.ground) { p.leap = 0; p.vx = 0; p.recover = 16; smash(s, i, p.x - 60, p.x + 60, p.y - 14, p.y + 14, say, true); } else if (!o.safe && !o.carried && Math.abs(o.x - (p.x + p.aim * CLAWS[0])) < CLAWS[1] && o.y > p.y - 56 && o.y - height(o) < p.y + 26) {
      p.leap = 0;
      if (hurt(s, 1 - i, i, p.aim, { hurt: 3, far: 0, high: 0, stun: 40 }, say)) { p.rake = RAKE; p.vx = 0; Object.assign(o, { vx: 0, vy: 0, stun: RAKE + 6 }); } else { p.recover = 24; p.vx = -p.aim * 3; p.vy = -2.6; } // a guard throws it off
    } else if (!p.leap) p.recover = 10;
  } else if (p.eat > 0) {
    p.eat -= 1; p.vx *= p.ground ? 0.8 : 0.96; p.low = p.guard = p.crouchTicks = p.wantHit = p.wantShoot = p.wantDash = 0; if (p.root) p.root -= 1; if (p.eat === 12) meal(p, i, 8, say);
  } else if (p.cast || p.reel || p.recover || p.coil || p.rake || p.sip) {
    p.vx *= p.ground ? 0.83 : 0.95; p.low = p.guard = p.crouchTicks = p.wantHit = p.wantShoot = p.wantDash = 0; if (p.root) p.root -= 1;
  } else if (p.roll > 0) { // over the shoulder, under everything
    p.roll -= 1; p.guard = 0; p.crouchTicks = 0; p.vx = p.way * (p.roll > 7 ? 4.9 : 2.2 + p.roll * 0.3) * slow; if (!p.ground || (p.roll < 9 && p.wantJump) || (p.roll < 7 && p.wantHit)) p.roll = 0;
  } else if (p.dash > 0) {
    p.dash -= 1; p.guard = 0; p.crouchTicks = 0; p.vx = p.way * c.dash * (p.dash > 6 ? 1 : 0.55 + p.dash * 0.07) * (p.quick ? 1.1 : 1) * (p.sticky > 0 ? 0.72 : 1); p.vy = 0;
    if (p.wantHit) { p.dash = 0; const what = b & DOWN && p.ground ? SLIDE : RUSH; begin(p, what); p.face = p.way; p.vx = p.way * c.dash * (what === SLIDE ? 0.95 : 0.8) * (p.sticky > 0 ? 0.75 : 1); say('swing', i, p.x, p.y, what); }
    if (p.wantJump && (p.ground || p.late || p.air)) p.dash = 0;
  } else {
    const free = !p.move || landed; const stuck = p.root > 0 || (p.goo > 0 && p.ground); const before = p.low;
    // Separate crouching (p.low) from active shield protection (p.guard) so running empty stays crouched calmly with zero bobbing!
    p.low = b & DOWN && p.ground && !p.move && !stuck && !p.guardBreak ? 1 : 0;
    if (p.low) {
      p.crouchTicks = Math.min(60, p.crouchTicks + 1);
      if (p.guardLock === 0 && p.shield > 0) {
        p.guard = 1;
        p.shield = Math.max(0, p.shield - 0.22);
        if (p.shield <= 0) { p.guard = 0; p.guardLock = 1; say('empty', i, p.x, p.y - 24); }
      } else {
        p.guard = 0;
      }
    } else {
      p.crouchTicks = 0;
      p.guard = 0;
      if (!(b & DOWN) && p.guardLock === 1) p.guardLock = 2;
      if (!p.guardBreak) p.shield = Math.min(100, p.shield + 0.55);
      if (p.guardLock === 2 && p.shield >= 20) p.guardLock = 0;
    }
    if (p.low && !before) say('duck', i, p.x, p.y);
    // Deliberate roll: Down + Dash + direction immediately, OR a sideways flick after crouch is established (never on first diagonal frame!)
    if (p.low && dir && !p.rolled && !p.wantHit && (p.wantDash || (p.crouchTicks >= 2 && (down & (LEFT | RIGHT)) && Math.abs(p.vx) < 0.8))) { Object.assign(p, { roll: 21, rolled: 44, way: dir, face: dir, low: 0, guard: 0, crouchTicks: 0, safe: Math.max(p.safe, 14), wantDash: 0 }); say('roll', i, p.x, p.y); if (p.hot) { p.hot = 0; say('douse', i, p.x, p.y - 20); } } // stop, drop and roll
    if (stuck) { if (p.root) p.root -= 1; p.vx = 0; } else if (p.low) { p.vx *= 0.84; if (dir) p.face = dir; } else if (p.move && p.ground && part < 2) p.vx *= p.move === SLIDE ? 0.95 : p.move === RUSH ? 0.94 : 0.8; else if (dir) {
      if (!p.move) p.face = dir; const push = (p.ground ? 0.72 : 0.42) * fast; if (p.ground && p.vx * dir < 0) p.vx *= 0.6; if (p.vx * dir < top) p.vx = dir > 0 ? Math.min(top, p.vx + push) : Math.max(-top, p.vx - push); else p.vx *= 0.965;
    } else p.vx *= p.ground ? 0.72 : 0.955;
    const jMul = p.sticky > 0 ? 0.88 : 1;
    if (p.wantJump && !stuck && free) {
      if (b & DOWN && p.ground && standing(s, p)?.[3]) { p.drop = 12; p.ground = 0; p.wantJump = 0; p.low = 0; p.guard = 0; p.crouchTicks = 0; p.y += 1; } else if (p.ground || p.late) { Object.assign(p, { vy: -c.jump * jMul, ground: 0, late: 0, hop: 1, wantJump: 0, move: 0, low: 0, guard: 0, crouchTicks: 0 }); say('jump', i, p.x, p.y); } else if (p.walled && p.wall && steer === p.wall && (p.edge || p.grip > CLIMB)) { // towards it: up, and at the end of the stage back onto the boards
        Object.assign(p, { vy: -c.jump * jMul, vx: 0, grip: p.edge ? p.grip : p.grip - CLIMB, hop: 0, wantJump: 0, walled: 0, hang: 0, kick: 0, move: 0, air: 1, airdash: 1 }); say('jump', i, p.x, p.y);
      } else if (p.walled && p.wall) { Object.assign(p, { vy: -c.jump * jMul, vx: -p.wall * 4.3, face: -p.wall, hop: 1, wantJump: 0, walled: 0, hang: 0, kick: 11, move: 0, air: 1, airdash: 1 }); say('jump', i, p.x, p.y); } else if (p.air) { // the second jump turns on the spot
        Object.assign(p, { vy: -c.jump * 0.95 * jMul, air: 0, hop: 1, wantJump: 0, move: 0 }); if (dir) { p.vx = dir * Math.max(top * 0.95, p.vx * dir); p.face = dir; } say('flip', i, p.x, p.y);
      }
    }
    if (p.wantDash && !stuck && !p.roll && free && !p.dashed && (p.ground || p.airdash)) { if (!p.ground) p.airdash = 0; Object.assign(p, { way: dir || p.face, dash: 11, dashed: 30, wantDash: 0, move: 0, low: 0, guard: 0, crouchTicks: 0, hop: 0, safe: Math.max(p.safe, 9) }); p.face = p.way; say('dash', i, p.x, p.y); }
    if (p.hop && !(b & JUMP) && p.vy < -2.8) { p.vy = -2.8; p.hop = 0; } // a short press is a small jump
    if ((!p.move || part === 2) && p.charge >= FULL && (p.wantSolo || p.held >= 20) && !p.solo) { p.solo = BOSS[who].time; p.shells = 2; p.held = 0; p.wantSolo = 0; p.charge = 0; p.wantHit = 0; p.move = 0; p.low = 0; p.guard = 0; p.crouchTicks = 0; p.cast = p.coil = p.reel = p.rush = p.leap = p.rake = p.sip = p.eat = p.cool = p.recover = 0; s.stop = 40; smash(s, i, p.x - 42, p.x + 42, p.y - 14, p.y + 14, say); say('solo', i, p.x, p.y); }
    if (p.wantHit && !p.roll) {
      const next = part === 2 && p.ground && !(b & DOWN) ? { [JAB]: JAB2, [JAB2]: BIG }[p.move] : 0;
      const sliding = p.ground && (b & DOWN) && (dir !== 0 || Math.abs(p.vx) > 1.2);
      const what = p.ground ? (b & DOWN ? (sliding ? SLIDE : LIFT) : next || JAB) : b & DOWN ? SMASH : AIR;
      if (!p.move || next || (landed && what !== p.move)) {
        if (dir) p.face = dir;
        p.low = 0; p.guard = 0; p.crouchTicks = 0;
        begin(p, what);
        if (what === SLIDE && !stuck) { p.vx = p.face * c.dash * 0.92 * slow; }
        else if (p.ground && !stuck) p.vx += p.face * (what === BIG ? 3 : 1.7) * slow;
        if (what === SMASH) { p.vy = -2.4; p.vx *= 0.4; }
        say('swing', i, p.x, p.y, what);
      }
    }
    if (who === 'jassmin' && p.wantShoot && free && p.ground && b & DOWN && !p.solo && !p.fed && !p.roll && p.ammo > 0) { if (!p.triple) p.ammo -= 1; Object.assign(p, { wantShoot: 0, eat: MEAL, fed: FULL_UP, move: 0, low: 0, guard: 0, crouchTicks: 0 }); } // she likes them hot
    if (p.wantShoot && free && p.ammo > 0 && !(p.solo && (who === 'clem' || loaded(p, who)))) { p.wantShoot = 0; p.low = 0; p.guard = 0; p.crouchTicks = 0; if (dir) p.face = dir; p.move = FIRE; p.mt = 0; p.did = 0; p.way = b & DOWN && !p.ground ? 1 : 0; }
  }
  if (p.move) {
    p.mt += 1; const [w, o, r] = times(p, c); if (p.stun) p.move = 0; else if (p.move === FIRE && p.mt === w + 1) shoot(s, i, say); else if (p.move === SMASH && p.mt > w && p.mt <= o) { if (p.ground) { p.mt = o + 1; quake(s, i, say); } else { p.vy = 10; p.vx *= 0.8; } } else if (p.mt > r) p.move = 0;
  }
  // Up slowly, a moment of rest at the top, then down fast. Faster still with down held.
  if (!p.dash && !p.hang && !p.rush && !p.sip) { if (p.move !== SMASH || part === 0) p.vy = sink(p); if (b & DOWN && !p.stun && !p.move && !p.ground && p.vy > -1 && p.vy < 8.6) p.vy = 8.6; }
  if (p.vy >= 0) p.hop = 0; const wasX = p.x; const was = p.y; p.x += p.vx; p.y += p.vy; if (p.y < 20) { p.y = 20; p.vy = Math.max(0, p.vy); }
  const [a, z] = edges(s); let side = 0; let edge = 0;
  // Grounded Moose stampede skids to a stop at the stage cliff so you never accidentally charge to your own KO
  if (p.rush > 0 && p.ground && z > a && ((p.aim < 0 && p.x < a + 6) || (p.aim > 0 && p.x > z - 6))) { p.x = p.aim < 0 ? a + 6 : z - 6; p.rush = 0; p.recover = 14; p.vx = 0; }
  if (p.recover > 0 && p.ground && was === FLOOR && z > a && ((wasX >= a + 6 && p.x < a + 6) || (wasX <= z - 6 && p.x > z - 6))) { p.x = p.x < a + 6 ? a + 6 : z - 6; p.vx = 0; } // nor slide over it afterwards, or from the kick of the cannon
  if (p.leap > 0 && z > a && p.y <= FLOOR + 8 && was <= FLOOR && ((p.aim < 0 && wasX >= a + 6 && p.x < a + 6) || (p.aim > 0 && wasX <= z - 6 && p.x > z - 6))) { p.x = p.aim < 0 ? a + 6 : z - 6; p.vx = 0; } // a cat knows where the edge is
  // Solid stage deck underside & side edges (never clip through the stage!)
  if (z > a && was > FLOOR + 4 && p.y <= FLOOR + 4 && p.vy < 0 && p.x > a - 9 && p.x < z + 9) { p.y = FLOOR + 5; p.vy = 0.4; }
  if (z > a && p.y > FLOOR + 4 && was > FLOOR + 1 && p.x > a - 11 && p.x < z + 11) { side = wasX < (a + z) / 2 ? 1 : -1; edge = 1; p.x = side > 0 ? a - 11 : z + 11; if (p.stun) p.vx *= -0.45; else p.vx = 0; }
  // The columns are only in the way of somebody who has control: whoever is sent flying goes past them.
  if (!p.stun) for (const [l, r, top, low] of walls(s)) {
    if (p.y > top + 8 && p.y - height(p) < low && p.x > l - 11 && p.x < r + 11) {
      const fromLeft = wasX <= l - 9 || (wasX < (l + r) * 0.5 && p.x < (l + r) * 0.5);
      if (fromLeft) { p.x = l - 11; side = 1; if (p.vx > 0) p.vx = 0; }
      else { p.x = r + 11; side = -1; if (p.vx < 0) p.vx = 0; }
    } else if (!p.ground && dir) {
      const at = dir > 0 ? l - 11 : r + 11;
      if (Math.abs(p.x - at) < 6 && p.y > top + 12 && p.y < low + 28) { side = dir; p.x = at; p.vx = 0; }
    }
  }
  // Leaning on a wall: hang still for a moment, then slide down slowly until the grip is gone. Jumping pushes off, or climbs when one keeps leaning on it.
  if (side) { p.wall = side; p.walled = 8; p.edge = edge; } if (side && dir === side && !p.stun && !p.move && p.vy > -2 && p.grip > 0) { if (!p.hang) say('cling', i, p.x + side * 9, p.y - 34); p.hang += 1; p.grip -= 1; p.face = side; p.air = 1; p.airdash = 1; p.dash = 0; p.vy = b & DOWN ? 3.4 : p.hang < 26 ? 0 : Math.min(1.5, 0.3 + (p.hang - 26) * 0.018); } else p.hang = 0;
  const stood = p.ground; p.ground = 0;
  if (p.vy >= 0) for (const [l, r, y, thin, d, dy = 0] of floors(s)) if (!(thin && p.drop) && p.x >= l - 8 && p.x <= r + 8 && was <= y + 4.5 + Math.abs(dy) && p.y >= y - 1.5 - Math.abs(dy)) {
    p.y = y; if (p.stun > 8 && p.vy > 4.2) { p.vy *= -0.48; say('land', i, p.x, y, 3); break; } // too fast to land on your feet
    // Bass-drop subwoofer bounce pad! Hold DOWN to land calmly, otherwise launch sky-high!
    const sp = !p.stun && !(b & DOWN) && p.move !== SMASH && !p.rush && !p.cast && !p.reel && !p.leap && !p.rake && springs(s).find((q) => Math.abs(p.x - q.cx) <= q.w * 0.56 && Math.abs(y - q.y) < 3);
    if (sp && (!stood || p.vy > 1.2)) {
      Object.assign(p, { vy: -10.0, ground: 0, late: 0, air: 1, airdash: 1, hop: 0, grip: 150, move: p.move === AIR ? 0 : p.move });
      say('spring', i, sp.cx, sp.y);
      break;
    }
    if (!stood) say('land', i, p.x, y, p.vy > 6 ? 2 : 1); p.vy = 0; p.ground = 1; p.air = 1; p.airdash = 1; p.grip = 150; p.x += d; if (p.move === AIR) p.move = 0; break;
  }
  if (stood && !p.ground && p.vy >= 0) p.late = 7; // a moment to jump after running off the edge
  if (p.y >= PIT) {
    p.y = PIT; const at = seat(p.x); if (beyond(s, p.x)) return; // nobody stands there who could catch them
    if (s.fans[at] === i) { s.fans[at] = 1 - i; thrown(p, 8.3, say, i); } // your own throw you back, and one of them has had enough of you
    else { Object.assign(p, { carried: 1, free: 0, trips: p.trips + 1, stun: 0, vx: 0, vy: 0, move: 0, dash: 0, low: 0, guard: 0, crouchTicks: 0, roll: 0, eat: 0, leap: 0, rake: 0, sip: 0 }); say('caught', i, p.x, PIT); }
  }
}
const standing = (s, p) => floors(s).find(([l, r, y]) => p.x >= l - 8 && p.x <= r + 8 && Math.abs(p.y - y) < 1.5);

function meal(p, i, much, say) { p.hp = Math.min(MAX_HP, p.hp + much); p.wear = Math.max(0, p.wear - much); say('eat', i, p.x, p.y - 58, much); }

// Everything that hits: Hybrid 100 HP + knockback scaling + crouch-guard blocking (with guard break!) + bruise amplification!
function hurt(s, v, by, dir, m, say, k = 1, canBlock = true) {
  const p = s.p[v]; const c = CAST[s.who[v]]; const o = s.p[by]; const boost = k * (o.heavy ? 1.4 : 1);
  // Active shield guard absorbs hits & blocks status effects; breaking it triggers Guard Break dizzy stun and locks rearm until shield >= 20!
  if (canBlock && p.guard && p.shield > 0 && !p.stun && !p.carried && !p.guardBreak) {
    const drain = Math.max(8, Math.round(m.hurt * boost * 2.2));
    p.shield = Math.max(0, p.shield - drain);
    if (p.shield <= 0) {
      Object.assign(p, { low: 0, guard: 0, guardLock: 2, crouchTicks: 0, guardBreak: 65, stun: 65, vy: -4.2, vx: dir * 2.8, ground: 0, move: 0, cast: 0, coil: 0, reel: 0, rush: 0, leap: 0, rake: 0, sip: 0, eat: 0 });
      s.stop = 10;
      say('break', v, p.x, p.y - 30);
      return false;
    }
    const chip = Math.floor(m.hurt * boost * 0.2);
    if (chip > 0 && p.hp > 1) p.hp = Math.max(1, p.hp - chip);
    p.vx += dir * Math.min(3.2, m.far * 0.35);
    if (!o.solo) o.charge = Math.min(FULL, o.charge + Math.round(m.hurt * 0.7));
    s.stop = Math.max(3, Math.round((m.stop || 4) * 0.5));
    say('block', v, p.x, p.y - 24, drain);
    return false;
  }
  const bruiseDmg = p.bruise > 0 ? 1.35 : 1;
  const bruisePush = p.bruise > 0 ? 1.25 : 1;
  const dmg = Math.max(1, Math.round(m.hurt * boost * bruiseDmg));
  const bossKick = o.solo ? BOSS[s.who[by]].kick : 1; const firm = p.solo ? BOSS[s.who[v]].firm : 1;
  const missing = MAX_HP - p.hp;
  const push = (0.72 + Math.max(p.wear, missing) * 0.026) * c.gives * boost * firm * bruisePush;
  p.combo = p.stun > 0 || p.root > 0 ? p.combo + 1 : 1;
  p.wear = Math.min(140, p.wear + dmg);
  p.hp = Math.max(0, p.hp - dmg);
  const spike = m.high < 0; const air = !p.ground && !p.carried; const cap = o.solo ? 2.15 : 1.5; const lift = o.solo ? 1.15 : 1;
  const high = spike ? (air ? 7.5 * Math.min(1.4, push * lift) : -4.6 * Math.min(cap, push * lift)) : -m.high * Math.min(cap, (m.high > 5 ? 0.8 + push * 0.25 : push) * lift);
  Object.assign(p, { cast: 0, coil: 0, reel: 0, rush: 0, leap: 0, rake: 0, sip: 0, eat: 0, carried: 0, free: 0, root: 0, goo: 0, wiped: p.goo ? WIPED : p.wiped, move: 0, dash: 0, low: 0, guard: 0, crouchTicks: 0, roll: 0, hang: 0, hop: 0, ground: 0, wall: 0, air: 1, airdash: 1, safe: p.combo > 7 ? 40 : 3, vx: dir * m.far * push * bossKick * (1 + Math.min(8, p.combo - 1) * 0.07), vy: high, stun: Math.round(m.stun * firm * (0.86 + p.wear * 0.006) * Math.max(0.3, 1.09 - p.combo * 0.09)) });
  if (high < 0) p.y -= 1;
  if (!p.solo) p.charge = Math.min(FULL, p.charge + m.hurt);
  if (!o.solo) o.charge = Math.min(FULL, o.charge + m.hurt * 2);
  say('hurt', v, p.x, p.y - 26, dmg);
  if (p.combo > 2) say('combo', by, p.x, p.y - 60, p.combo);
  return true;
}
const reach = (p, who) => { const [back, front, up, low] = MOVES[p.move].box; const far = p.solo ? BOSS[who].reach : 1; const f = (front + CAST[who].reach) * far + (p.heavy ? 6 : 0); return [p.face > 0 ? p.x + back : p.x - f, p.face > 0 ? p.x + f : p.x - back, p.y - up * far, p.y - low]; };
const swinging = (s, i) => { const p = s.p[i]; return p.move && p.move !== FIRE && stage(p, s.who[i]) === 1; };
const hurtHalfW = (o) => (o.solo ? 26 : 16);
const guardH = (o) => (o.guard ? (o.solo ? 78 : 36) : height(o));
const inside = (o, [l, r, t, b], h = height(o)) => o.x + hurtHalfW(o) > l && o.x - hurtHalfW(o) < r && o.y > t && o.y - h < b;
function fight(s, say) {
  // The strikes of a boss go through everything in their way, but not through what is under its own feet.
  for (const i of [0, 1]) if (s.p[i].solo && s.p[i].move !== SMASH && swinging(s, i)) { const [l, r, t, b] = reach(s.p[i], s.who[i]); smash(s, i, l, r, t, Math.min(b, s.p[i].y - 3), say); }
  const hits = [0, 1].filter((i) => { const p = s.p[i]; const o = s.p[1 - i]; return swinging(s, i) && !p.did && !o.safe && inside(o, reach(p, s.who[i]), guardH(o)); });
  if (hits.length > 1) { // steel on steel
    for (const i of hits) { const p = s.p[i]; const d = p.x < s.p[1 - i].x ? -1 : 1; Object.assign(p, { move: 0, vx: d * 4.4, vy: -2, ground: 0, safe: 8, air: 1 }); } s.stop = 8; say('clash', -1, (s.p[0].x + s.p[1].x) / 2, s.p[0].y - 28); return;
  }
  for (const i of hits) {
    const p = s.p[i]; const o = s.p[1 - i]; const m = MOVES[p.move]; p.did = 1;
    // Clem's Ink Daze debuff makes the victim's next 1-2 melee swings whiff cleanly through a dark-art illusion!
    if (p.daze > 0 && !p.solo) {
      p.daze -= 1;
      if (p.daze <= 0) p.dazeTime = 0;
      say('miss', i, o.x, o.y - 34);
      continue;
    }
    const landed = hurt(s, 1 - i, i, p.face, m, say, CAST[s.who[i]].power * strong(s, i));
    if (landed && m.fans) convince(s, i, o.x, m.fans, say);
    // Saad's Dye Hard: landing a normal guitar strike on a direct-dye-marked rival pops the mark for +90 boss meter, +2 burst dmg, and 1 nearby crowd fan (max 2/round)!
    if (landed && s.who[i] === 'saad' && !p.solo && o.mark > 0 && p.dyePops < 2) {
      o.mark = 0; p.dyePops += 1; p.charge = Math.min(FULL, p.charge + 90);
      if (o.hp > 0) { o.hp = Math.max(0, o.hp - 2); o.wear = Math.min(140, o.wear + 2); }
      convince(s, i, o.x, 1, say);
      say('dyePop', i, o.x, o.y - 44, p.dyePops);
    }
    if (landed && s.who[i] === 'jassmin') { if (p.solo) say('claw', i, o.x, o.y - 34, 3); else { o.paint = Math.min(6, o.paint + 1); say('paint', i, o.x, o.y - 34, o.paint); } } // one more coat
    if (landed) s.stop = m.stop + (p.solo ? 2 : 0);
    p.air = 1; p.airdash = 1;
    if (p.solo && p.move === SMASH) smash(s, i, p.x - 24, p.x + p.face * 95, p.y - 68, p.y + 14, say);
    if (landed && p.move === SMASH) { p.vy = -5.2; p.move = 0; }
  } // hop off their head
}
function quake(s, i, say) { const p = s.p[i]; const o = s.p[1 - i]; say('quake', i, p.x, p.y); if (p.solo) smash(s, i, p.x - 76, p.x + 76, p.y - 14, p.y + 14, say, true); if (o.ground && !o.safe && Math.abs(o.x - p.x) < 58 * long(s, i) && Math.abs(o.y - p.y) < 8) { hurt(s, 1 - i, i, o.x < p.x ? -1 : 1, { hurt: 7, far: 2.6, high: 4.6, stun: 24 }, say, CAST[s.who[i]].power * strong(s, i)); convince(s, i, o.x, 1, say); s.stop = 5; } }

function shoot(s, i, say) {
  const p = s.p[i]; const who = s.who[i]; const kind = { sharkas: 1, clem: 2, adi: 3, jassmin: 4, bursheh: 5 + p.kit, hazza3: PIZZA + p.kit }[who] || 0; const fire = kind === 1;
  if (!p.triple) p.ammo -= 1; const slant = p.way; const many = p.triple ? [-1, 0, 1] : [0];
  for (const n of many) {
    if (kind === 1) s.shots.push({ x: p.x + p.face * 16, y: p.y - 32, vx: p.face * (slant ? 3 : 5) + n * p.face * 1.1 + p.vx * 0.3, vy: slant ? 3 : -3.4 + n * 0.7, of: i, fire: 1, kind: 1, left: 110, k: strong(s, i) });
    else if (kind === 2) s.shots.push({ x: p.x + p.face * 18, y: p.y - 28, vx: p.face * (slant ? 5.6 : 7.4), vy: (slant ? 4.8 : 0) + n * 1.4, of: i, fire: 0, kind: 2, left: 72, k: strong(s, i) });
    else if (kind === 3) s.shots.push({ x: p.x + p.face * 20, y: p.y - 42, vx: p.face * (slant ? 5.4 : 7.6), vy: (slant ? 4.6 : 0.4) + n * 1.3, of: i, fire: 0, kind: 3, left: 84, k: strong(s, i) });
    else if (kind === 4) s.shots.push({ x: p.x + p.face * 18, y: p.y - 40, vx: p.face * (slant ? 5.6 : 7.9), vy: (slant ? 4.6 : -1.5) + n * 1.4, of: i, fire: 0, kind: 4, left: 84, k: strong(s, i) });
    else if (kind >= PIZZA) { // the pizza turns round on its way, unless it is thrown down from a jump; the burger comes down in an arc
      const q = p.triple ? PIZZA + (n + 2) % 2 : kind; const flat = q === PIZZA; const [fast, up, high] = flat ? [8.6, -0.5, 34] : [6.3, -3.1, 38];
      s.shots.push({ x: p.x + p.face * 18, y: p.y - high, vx: p.face * (slant ? 5.4 : fast), vy: (slant ? 4.6 : up) + n * (flat ? 0.9 : 0.4), of: i, fire: 0, kind: q, left: 116, k: strong(s, i), turn: flat && !slant ? -p.face * 0.165 : 0 });
    } else if (kind > 4) { // the cable whirls, the in-ears are light, the battery comes down in an arc
      const q = p.triple ? 6 + n : kind; const [fast, up, high] = [[7.2, -0.9, 40], [8.4, -0.7, 40], [7.3, -1.5, 33]][q - 5]; // never so high that it flies over somebody who guards
      s.shots.push({ x: p.x + p.face * 18, y: p.y - high, vx: p.face * (slant ? 5.5 : fast), vy: (slant ? 4.6 : up) + n * 0.8, of: i, fire: 0, kind: q, left: 84, k: strong(s, i) });
    } else s.shots.push({ x: p.x + p.face * 18, y: p.y - 26, vx: p.face * (slant ? 6.4 : 9), vy: (slant ? 5.8 : -0.5) + n * 1.5, of: i, fire: 0, kind: 0, left: 78, k: strong(s, i) });
  }
  if ((who === 'bursheh' || who === 'hazza3') && !p.triple) p.kit = (p.kit + 1) % (who === 'bursheh' ? KITS : FOOD);
  if (!p.ground) { p.vx -= p.face * 0.8; if (slant) p.vy = Math.min(p.vy, -1.6); } say('shoot', i, p.x + p.face * 18, p.y - 28, kind);
}
const LIVE = { hurt: 4, far: 0.9, high: 1.2, stun: SHOCK }; // what the current does at once: it holds on to them
const SLAP = { [PIZZA]: { hurt: 4, far: 1.7, high: 1.7, stun: 15 }, [BURGER]: { hurt: 5.5, far: 2, high: 2.6, stun: 18 } };
// The wave the brute sends through the boards. It stays on the floor it started on and ends where that ends, or after a while. Where it
// goes is asked by the fight and by the warning, so the warning shows who will really be hit.
const WAVE = 10; const SURGE = 7.6; const RUN = 34; const CREST = 24; const floorAt = (s, x, y) => floors(s).find(([l, r, top]) => x > l && x < r && Math.abs(top - y) < 5);
export function swell(s, i) { const p = s.p[i]; let x = p.x + p.aim * 30; let y = p.ground ? p.y : standing(s, p)?.[2] ?? p.y; const from = x; for (let n = 0; n < RUN && floorAt(s, x + p.aim * SURGE, y); n += 1) x += p.aim * SURGE; return { from, to: x, end: x + p.aim * CREST, y }; } // end: so far somebody who stands there is hit
function surge(s, q, say) {
  q.left -= 1; if (q.left < 0 || !floorAt(s, q.x + q.vx, q.y)) return false; q.x += q.vx; const v = 1 - q.of; const o = s.p[v]; smash(s, q.of, q.x - 14, q.x + 14, q.y - 62, q.y - 3, say);
  if (q.did || o.safe || o.carried || o.y < q.y - 15 || o.y > q.y + 6 || Math.abs(o.x - q.x) > CREST) return true; q.did = 1;
  if (hurt(s, v, q.of, q.vx > 0 ? 1 : -1, { hurt: 20, far: 4.6, high: 7.6, stun: 34 }, say)) { convince(s, q.of, o.x, 2, say); s.stop = 9; } return true;
}
function flying(s, say) {
  s.shots = s.shots.filter((q) => {
    if (q.kind === WAVE) return surge(s, q, say);
    q.left -= 1; const wasX = q.x; const was = q.y; if (q.fire) q.vy = Math.min(7, q.vy + 0.21); else if (q.kind === 3) q.vy = Math.min(7, q.vy + 0.2); else if (q.kind === 0) q.vy = Math.min(7, q.vy + 0.06); else if (q.kind > 3) q.vy = Math.min(7, q.vy + [0.13, 0.1, 0.06, 0.16, 0.011, 0.2][q.kind - 4]); if (q.turn) q.vx += q.turn; q.x += q.vx; q.y += q.vy + (q.kind === 2 ? ((q.left & 15) < 8 ? -0.35 : 0.35) : 0); if (q.left <= 0 || beyond(s, q.x) > FAR) return false;
    if (q.y > PIT + 2) { if (q.kind === 0) say('splat', q.of, q.x, PIT, 2); return false; }
    const v = 1 - q.of; const o = s.p[v];
    const pr = [7, 8, 10, 6, 7, 11, 8, 6, 12, 9][q.kind];
    if (q.turn && q.turn * q.vx > 0 && !s.p[q.of].stun && !s.p[q.of].carried && Math.abs(q.x - s.p[q.of].x) < 16 && Math.abs(q.y - s.p[q.of].y + 34) < 32) { const own = s.p[q.of]; own.ammo = Math.min(AMMO, own.ammo + 1); say('catch', q.of, q.x, q.y); return false; } // back in his hand
    if (swinging(s, v) && (!q.back || s.who[v] === 'adi')) { const [l, r, t, b] = reach(o, s.who[v]); if (Math.max(wasX, q.x) + pr > l - 4 && Math.min(wasX, q.x) - pr < r + 4 && Math.max(was, q.y) + pr > t - 4 && Math.min(was, q.y) - pr < b + 4) { Object.assign(q, { of: v, vx: o.face * Math.abs(q.vx) * 1.25, vy: q.fire ? -3 : 0, left: 70, k: Math.min(3.4, q.k * 1.5), back: 1, ...(q.turn ? { turn: 0 } : {}) }); say('bat', v, q.x, q.y); s.stop = 4; return true; } } // hit it back
    const hw = hurtHalfW(o); const oh = guardH(o);
    if (!o.safe && !o.carried && Math.max(wasX, q.x) + pr > o.x - hw && Math.min(wasX, q.x) - pr < o.x + hw && Math.max(was, q.y) + pr > o.y - oh && Math.min(was, q.y) - pr < o.y + 3) {
      if (q.kind === 4 && s.who[v] === 'jassmin') { meal(o, v, 5, say); return false; } // hit back at her: thank you
      const hitM = q.fire ? { hurt: 6, far: 2.2, high: 3, stun: 20 } : (q.kind > 1 ? { hurt: q.kind === 2 ? 5 : 4.5, far: 2.0, high: 2.4, stun: 17 } : { hurt: 4, far: 1.7, high: 1.6, stun: 14 });
      const landed = hurt(s, v, q.of, q.vx > 0 ? 1 : -1, SLAP[q.kind] || (q.kind > 4 ? LIVE : hitM), say, q.k);
      s.stop = 3;
      if (q.fire) s.fires.push({ x: q.x, y: o.y, left: 1, of: q.of });
      if (landed) {
        // Every fighter's signature projectile applies a distinct tactical status effect!
        if (q.kind === 0) {
          o.sticky = 210;
          if (!q.back && s.who[q.of] === 'saad') o.mark = 120; // Saad Dye Hard: 2s pick mark (direct, unblocked, non-reflected only!)
          say('dye', q.of, o.x, o.y - 26, v);
        } // Saad: Sticky & Slow hair dye
        else if (q.kind === 1) { o.bleed = 210; o.bleedTick = 50; o.bleedBy = q.of; say('bleed', q.of, o.x, o.y - 26, v); } // Adam: Kitten scratch & bleed
        else if (q.kind === 2) { o.daze = 2; o.dazeTime = 115; say('daze', q.of, o.x, o.y - 26, v); } // Clem: Ink daze (next 2 hits whiff!)
        else if (q.kind === 4) { if (!o.hot) o.hotTick = SEAR; o.hot = BURN; o.hotBy = q.of; say('hot', q.of, o.x, o.y - 26, v); } // Jassmin: on fire until it is over, or until they roll
        else if (q.kind >= PIZZA) stick(s, v, q.of, say); // Hazza3: melted cheese
        else if (q.kind > 4) { o.zap = ZAP; o.zapTick = JOLT; o.zapBy = q.of; o.buzz = o.stun; say('zap', q.of, o.x, o.y - 26, v); } // Bursheh: electrocuted, whatever it was
        else if (q.kind === 3) { o.bruise = 240; say('bruise', q.of, o.x, o.y - 26, v); } // Adi: Bruised (+35% dmg & +25% knockback!)
      }
      return false;
    }
    if (q.kind === 0) {
      // Saad's hair dye splatters solid speaker towers, platforms, and stage planks — leaving sticky slowing puddles!
      const dropPuddle = (px, py) => {
        s.puddles.push({ of: q.of, x: px, y: py, left: 300 });
        if (s.puddles.length > 6) s.puddles.shift();
      };
      for (const [l, r, top, low] of walls(s)) if (q.x > l - 5 && q.x < r + 5 && q.y > top + 4 && q.y < low) { say('splat', q.of, q.vx > 0 ? l : r, q.y, q.vx > 0 ? 1 : -1); return false; }
      if (q.vy > 0) for (const [l, r, y] of floors(s)) if (q.x > l - 4 && q.x < r + 4 && was <= y + 2 && q.y >= y - 1) { dropPuddle(q.x, y); say('splat', q.of, q.x, y, 0); return false; }
      if (q.y > FLOOR && q.x > edges(s)[0] && q.x < edges(s)[1]) { dropPuddle(q.x, FLOOR); say('splat', q.of, q.x, FLOOR, 0); return false; }
      return true;
    }
    if (q.kind === BURGER && q.vy > 0) for (const [l, r, y] of floors(s)) if (q.x > l && q.x < r && was <= y + 2 && q.y >= y - 1) { s.puddles.push({ of: q.of, x: q.x, y, left: SPREAD, slick: 1 }); if (s.puddles.length > 6) s.puddles.shift(); say('plop', q.of, q.x, y, q.kind); return false; }
    if (q.kind > 3 && q.vy > 0 && floors(s).some(([l, r, y]) => q.x > l && q.x < r && was <= y + 2 && q.y >= y - 1)) { say(q.kind === 4 ? 'chili' : 'clack', q.of, q.x, q.y, q.kind); return false; }
    if (q.kind === 3 && q.vy > 0) for (const [l, r, y] of floors(s)) if (q.x > l && q.x < r && was <= y + 2 && q.y >= y - 1) {
      q.y = y - 1;
      const sp = springs(s).find((bPad) => Math.abs(q.x - bPad.cx) <= bPad.w * 0.58 && Math.abs(y - bPad.y) < 3);
      if (sp) { q.vy = -8.6; say('spring', q.of, sp.cx, sp.y); } else { q.vy *= -0.86; say('bounce', q.of, q.x, y); }
      return true;
    } // a tennis ball comes up again (and rockets off bass bounce pads!)
    if (q.fire && q.vy > 0) for (const [l, r, y] of floors(s)) if (q.x > l && q.x < r && was <= y && q.y >= y) { s.fires.push({ x: q.x, y, left: 95, of: q.of }); say('burn', q.of, q.x, y); return false; }
    return !(q.y > FLOOR && q.x > edges(s)[0] && q.x < edges(s)[1]);
  });
  s.fires = s.fires.filter((f) => { f.left -= 1; const v = 1 - f.of; const o = s.p[v]; if (f.left > 8 && !o.sore && !o.safe && !o.carried && Math.abs(o.x - f.x) < 20 && Math.abs(o.y - f.y) < 14) { const landed = hurt(s, v, f.of, o.x < f.x ? -1 : 1, { hurt: 4, far: 1.2, high: 3.6, stun: 14 }, say); if (landed) { o.bleed = 180; o.bleedTick = 50; o.bleedBy = f.of; say('bleed', f.of, o.x, o.y - 26, v); } o.sore = 40; } return f.left > 0; });
}

// Ongoing status ticks: Saad sticky stage dye puddles & Adam kitten scratch bleed DoT!
function statuses(s, say) {
  const [a, z] = edges(s);
  s.puddles = s.puddles.filter((pd) => {
    pd.left -= 1;
    if (pd.left <= 0) return false;
    if (pd.y === FLOOR && (pd.x < a || pd.x > z)) return false;
    const v = 1 - pd.of; const o = s.p[v];
    if (o.ground && !o.carried && !o.safe && Math.abs(o.x - pd.x) < 28 && Math.abs(o.y - pd.y) < 5) {
      if (!pd.slick) o.sticky = Math.max(o.sticky, 45); else if (stick(s, v, pd.of, say)) return false; // it is on their shoes now
    }
    return true;
  });
  for (let i = 0; i < 2; i += 1) {
    const p = s.p[i];
    if (p.bleed > 0) {
      p.bleed -= 1;
      p.bleedTick -= 1;
      if (p.bleedTick <= 0 && p.hp > 0) {
        p.bleedTick = 50;
        p.hp = Math.max(0, p.hp - 3);
        p.wear = Math.min(140, p.wear + 3);
        say('scratch', p.bleedBy, p.x, p.y - 26, i);
      }
    }
    if (p.buzz > 0) p.buzz -= 1;
    if (p.zap > 0) { // a jolt stops whatever they are doing. A boss only feels it
      p.zap -= 1; if (p.ground && !p.carried && !p.stun) p.zapTick -= 1;
      if (p.zapTick <= 0 && p.hp > 0) { p.zapTick = JOLT; p.hp = Math.max(0, p.hp - 2); p.wear = Math.min(140, p.wear + 2); p.buzz = 10; if (!p.solo) Object.assign(p, { stun: Math.max(p.stun, 9), move: 0, dash: 0, roll: 0, low: 0, guard: 0, crouchTicks: 0, eat: 0, vx: p.vx * 0.3 }); say('jolt', p.zapBy, p.x, p.y - 26, i); }
    }
    if (p.hot > 0) {
      p.hot -= 1; p.hotTick -= 1;
      if (p.hotTick <= 0 && p.hp > 0) { p.hotTick = SEAR; p.hp = Math.max(0, p.hp - 2); p.wear = Math.min(140, p.wear + 2); say('sear', p.hotBy, p.x, p.y - 26, i); }
    }
  }
}

function gear(s, say) {
  s.next -= 1; if (s.next <= 0) { s.next = 330 + Math.floor(chance(s) * 170); if (s.gear.length < 2 && fallen(s) < 4) { const [a, z] = edges(s); s.gear.push({ x: a + 24 + chance(s) * (z - a - 48), y: -40, kind: Math.floor(chance(s) * GEAR.length), down: 0, left: 620 }); say('gear', -1, s.gear.at(-1).x, 0); } }
  s.gear = s.gear.filter((g) => {
    g.left -= 1; const was = g.y; if (!g.down) g.y += 1.35; const under = floors(s).find(([l, r, y]) => g.x > l && g.x < r && was <= y + 0.6 && g.y >= y - 0.6); if (under) { g.y = under[2]; g.down = 1; g.x += under[4]; } else g.down = 0; if (g.y > PIT) return false;
    for (const i of g.left % 2 ? [0, 1] : [1, 0]) { const p = s.p[i]; if (p.carried || p.stun || Math.abs(p.x - g.x) > 20 || g.y < p.y - 58 || g.y - 18 > p.y) continue; const k = GEAR[g.kind]; if (k === 'pedal') p.heavy = LASTS; if (k === 'string') p.triple = LASTS; if (k === 'coffee') p.quick = LASTS; if (k === 'star') p.charge = FULL; if (k === 'merch') { convince(s, i, p.x, 6, say); p.wear = Math.max(0, p.wear - 35); p.hp = Math.min(MAX_HP, p.hp + 22); p.sticky = p.bleed = p.bruise = p.daze = p.dazeTime = p.hot = p.paint = p.mark = p.zap = p.buzz = p.goo = 0; } say('take', i, p.x, p.y - 60, g.kind); return false; }
    return g.left > 0;
  });
}
// All timing and effects used by combat live in the rollback state. The view only reads them.
export const PAW_WARN = 22;
export const CANNON_WIND = 18;
export const SCREAM_WIND = 22;
export const STAMPEDE_WIND = 18;
export const STAMPEDE_RUN = 15;
export const POUNCE_WIND = 20;
export const SLAM_WIND = 22; // both fists over his head
export const BITE_WIND = 20; export const FLIGHT = 14; export const SIP = 30; export const BITE = 34; const BAT_RANGE = 280; const BEHIND = 27; // how long the vampire winds up, flies and drinks; how close to where they stood somebody still is to be bitten; how far bats get; and where he stands then
const RAKE = 28;
export const HOOK_RANGE = 206;
// What has to be left of a boss's time for a special to begin. With less, Shoot is an ordinary shot again.
const NEEDS = { sharkas: CANNON_WIND, adi: STAMPEDE_WIND + 4, jassmin: POUNCE_WIND + 64, bursheh: BITE_WIND + FLIGHT + SIP + 6, hazza3: SLAM_WIND + 6 }; const WIND = { sharkas: CANNON_WIND, adi: STAMPEDE_WIND, jassmin: POUNCE_WIND, bursheh: BITE_WIND, hazza3: SLAM_WIND };
export const loaded = (p, who) => (p.solo > (NEEDS[who] ?? Infinity) ? p.shells : 0); // how many specials there still are. The fight, the page and the computer all ask here
// Two of them throw themselves forward. The fight moves them with these numbers and the warning is drawn with them, so it shows who will really be hit.
const LEAP = 6.6; const CHARGE = 11.5; const CLAWS = [16, 38]; const HORNS = [14, 32]; // speed; and where the claws and the antlers are, and how far they reach from there
const dyed = (p) => (p.sticky > 0 ? 0.78 : 1); const sink = (p) => Math.min(7.4, p.vy + (p.stun ? 0.3 : p.vy < -1.3 ? 0.31 : p.vy < 1.1 ? 0.2 : 0.42));
export function course(s, i) { // for somebody who is winding up: every place on the way, the last place where a still opponent is hit, and how high the ground is there
  const p = { ...s.p[i] }; const cat = s.who[i] === 'jassmin'; const [a, z] = edges(s); const ground = floors(s); const puddles = s.puddles.filter((q) => q.of !== i).map((q) => ({ ...q })); const [ahead, wide] = cat ? CLAWS : HORNS; const places = []; let to = p.x;
  const tickMoveStart = () => {
    if (p.safe > 0) p.safe -= 1;
    if (p.sticky > 0) p.sticky -= 1;
    if (p.wiped > 0) p.wiped -= 1;
    if (p.goo > 0 && p.ground && !p.stun) { p.goo -= 1; p.vx = 0; if (!p.goo) p.wiped = WIPED; }
  };
  const tickStatuses = () => {
    for (let k = puddles.length - 1; k >= 0; k -= 1) {
      const pd = puddles[k]; pd.left -= 1;
      if (pd.left <= 0 || (pd.y === FLOOR && (pd.x < a || pd.x > z))) { puddles.splice(k, 1); continue; }
      if (p.ground && !p.carried && !p.safe && Math.abs(p.x - pd.x) < 28 && Math.abs(p.y - pd.y) < 5) {
        if (!pd.slick) p.sticky = Math.max(p.sticky, 45);
        else if (!p.wiped && !p.goo) { p.goo = p.solo ? GOO >> 1 : GOO; puddles.splice(k, 1); }
      }
    }
  };
  const go = () => {
    const wasX = p.x; const was = p.y; if (!p.rush) p.vy = sink(p); p.x += p.vx; p.y += p.vy; const over = (p.aim < 0 && p.x < a + 6 && wasX >= a + 6) || (p.aim > 0 && p.x > z - 6 && wasX <= z - 6);
    if (over && z > a && (p.rush ? p.ground : p.leap && was <= FLOOR)) { p.x = p.aim < 0 ? a + 6 : z - 6; if (p.rush) p.rush = 0; else p.vx = 0; }
    p.ground = 0; if (p.vy >= 0) for (const [l, r, y] of ground) if (p.x >= l - 8 && p.x <= r + 8 && was <= y + 4.5 && p.y >= y - 1.5) { p.y = y; p.vy = 0; p.ground = 1; break; }
  };
  for (; p.cast > 0; p.cast -= 1) {
    tickMoveStart();
    p.vx *= p.ground ? 0.83 : 0.95;
    go();
    if (p.cast === 1) { if (cat) { p.leap = 40; p.vy = -4.6; p.ground = 0; } else { p.rush = STAMPEDE_RUN; p.vy = 0; } }
    tickStatuses();
  }
  if (!p.leap && !p.rush) { if (cat) { p.leap = 40; p.vy = -4.6; p.ground = 0; } else { p.rush = STAMPEDE_RUN; p.vy = 0; } }
  places.push([p.x, p.y]);
  while (cat ? p.leap > 0 && !p.ground : p.rush > 0) {
    tickMoveStart();
    if (cat) p.leap -= 1; else p.rush -= 1;
    p.vx = p.aim * (cat ? LEAP : CHARGE) * dyed(p);
    to = p.x + p.aim * (ahead + wide);
    if (!cat && !p.rush) break;
    go();
    tickStatuses();
    places.push([p.x, p.y]);
  }
  return { places, to, y: p.y };
}
// The vampire flies to where the other one is at this moment, also up and down, and comes together again right behind them. He never
// leaves the boards: at the end of the stage he stays in front. at, y: where they are. x: where he will stand. aim: which way he looks then.
// Once he is under way that is settled.
export function roost(s, i) {
  const p = s.p[i]; if (p.bats) return { at: p.end + p.aim * BEHIND, x: p.end, y: p.level2, aim: p.aim }; const o = s.p[1 - i]; const [a, z] = edges(s); const [lo, hi] = z > a ? [a + 10, z - 10] : exits(s); const inside2 = (x) => Math.max(lo, Math.min(hi, x));
  const way = o.x < p.x ? -1 : 1; const at = Math.max(Math.min(lo, o.x), Math.min(Math.max(hi, o.x), p.x + way * Math.min(BAT_RANGE, Math.abs(o.x - p.x)))); const past = at + way * BEHIND; const x = inside2(past) === past ? past : inside2(at - way * BEHIND);
  return { at, x, y: Math.max(70, Math.min(FLOOR, o.y)), aim: at < x ? -1 : 1 };
}
function flight(s, i, say) {
  const p = s.p[i]; const o = s.p[1 - i]; p.bats -= 1; const k = 1 - p.bats / FLIGHT; const e = k * k * (3 - 2 * k); // in an arc, slowly at first and at the end
  Object.assign(p, { x: p.origin + (p.end - p.origin) * e, y: p.level + (p.level2 - p.level) * e - 120 * k * (1 - k), vx: 0, vy: 0, ground: 0, wantHit: 0, wantShoot: 0, wantDash: 0, wantJump: 0 }); if (p.bats) return;
  p.face = p.aim; const at = p.end + p.aim * BEHIND; p.recover = 24;
  if (o.safe || o.carried || Math.abs(o.x - at) > BITE || o.y < p.y - 46 || o.y > p.y + 46) return; // they have moved on
  if (hurt(s, 1 - i, i, p.aim, { hurt: 3, far: 0, high: 0, stun: 40 }, say)) { p.recover = 0; p.sip = SIP; Object.assign(o, { vx: 0, vy: 0, stun: SIP + 6 }); say('bite', i, o.x, o.y - 50); } else p.vx = -p.aim * 2.4; // a guard keeps him off
}
const direction = (b) => Number(!!(b & RIGHT)) - Number(!!(b & LEFT));
export const escapeLeft = (p) => Math.min(6, 2 + p.trips) - p.free;
const myFrames = (s, i) => s.notes.filter((n) => n.of === i);

function special(s, i, b, say) {
  const p = s.p[i]; const who = s.who[i];
  if (!p.solo || p.root || p.dash || p.roll || p.recover || p.cast || p.reel || p.rush || p.leap || p.rake || p.sip) return;
  if (who === 'saad') {
    if (p.held >= 14 && !p.cool && p.solo > 20 && (!p.move || stage(p, who) === 2)) {
      p.coil = 1;
      p.move = p.wantHit = p.wantShoot = 0;
    }
    if (p.coil && (!(b & HIT) || p.held >= 50 || p.solo <= 20)) {
      const o = s.p[1 - i]; const distance = (o.x - p.x) * p.face;
      p.coil = 0; p.cool = 70; p.fx = 12; p.aim = p.face;
      p.origin = p.x; p.level = p.y - 17; p.end = p.x + p.face * HOOK_RANGE; smash(s, i, p.x, p.end, p.level - 12, p.level + 12, say);
      if (!o.carried && !o.safe && distance >= 0 && distance <= HOOK_RANGE && o.y >= p.y - 30 && o.y - height(o) <= p.y) {
        p.reel = 16; p.end = o.x;
        Object.assign(o, { stun: 18, vx: 0, vy: 0, move: 0, dash: 0, roll: 0, hang: 0, cast: 0, coil: 0, rush: 0, leap: 0, rake: 0, sip: 0, eat: 0 });
        say('grab', 1 - i, o.x, o.y);
      } else p.recover = 23;
    }
    return;
  }
  if (p.move || p.cool) return;
  if (p.wantShoot && loaded(p, who)) {
    p.cast = WIND[who]; p.aim = direction(b) || p.face; p.face = p.aim; p.wantShoot = p.wantHit = 0; p.low = 0; p.guard = 0; p.crouchTicks = 0;
    return;
  }
  if (who !== 'clem') return;
  const mine = myFrames(s, i);
  if (p.wantShoot) {
    p.wantShoot = 0;
    const offset = mine.length === 1 ? 202 : 26;
    const x = Math.max(16, Math.min(W - 16, p.x + (direction(b) || p.face) * offset));
    if (mine.length === 2) { const old = s.notes.indexOf(mine[0]); if (old >= 0) s.notes.splice(old, 1); }
    const rem = myFrames(s, i);
    if (rem.length && Math.abs(rem[0].x - x) < 30) return;
    s.notes.push({ of: i, x, y: p.y - 32, left: 240 });
    p.cool = 12;
    say('frame', i, x, p.y - 32);
  } else if (p.wantHit && mine.length === 2 && p.solo > SCREAM_WIND) {
    p.wantHit = 0; p.cast = SCREAM_WIND; p.aim = direction(b) || p.face;
  }
}

function firePower(s, i, say) {
  const p = s.p[i]; const o = s.p[1 - i]; const who = s.who[i];
  if (who === 'adi') {
    p.shells -= 1; p.rush = STAMPEDE_RUN; p.did = 0; p.fx = STAMPEDE_RUN + 4;
    p.origin = p.x; p.level = p.y - 26; p.end = p.x + p.aim * CHARGE * STAMPEDE_RUN;
    p.cool = 42;
    say('stampede', i, p.x, p.y - 26, 0);
    return;
  }
  if (who === 'jassmin') { Object.assign(p, { shells: p.shells - 1, leap: 40, vy: -4.6, ground: 0, late: 0, hop: 0, cool: 42 }); say('pounce', i, p.x, p.y); return; }
  if (who === 'bursheh') { const to = roost(s, i); Object.assign(p, { shells: p.shells - 1, bats: FLIGHT, safe: FLIGHT + 2, origin: p.x, level: p.y, end: to.x, level2: to.y, aim: to.aim, ground: 0, late: 0, hop: 0, cool: 42 }); say('bats', i, p.x, p.y - 40); return; }
  if (who === 'hazza3') { const { from, y } = swell(s, i); Object.assign(p, { shells: p.shells - 1, recover: 22, cool: 46, fx: 18, vx: 0 }); s.stop = 5; smash(s, i, p.x - 46, p.x + 46, p.y - 14, y < FLOOR ? y - 3 : p.y + 14, say, true); s.shots.push({ x: from, y, vx: p.aim * SURGE, vy: 0, of: i, fire: 0, kind: WAVE, left: RUN, k: 1, did: 0 }); say('slam', i, p.x + p.aim * 26, p.y); return; }
  const cannon = who === 'sharkas';
  if (cannon) {
    p.shells -= 1; p.origin = p.x; p.level = p.y - 34; p.end = p.x + p.aim * 560;
    p.vx = -p.aim * 3; p.recover = 23;
  } else {
    const mine = myFrames(s, i);
    if (mine.length !== 2) return;
    const [a, b] = mine;
    p.origin = Math.min(a.x, b.x); p.end = Math.max(a.x, b.x); p.level = a.y; p.level2 = b.y;
    s.notes = s.notes.filter((n) => n.of !== i);
    p.recover = 12; p.cool = 65;
  }
  p.fx = 14;
  say(cannon ? 'blast' : 'scream', i, cannon ? p.origin : (p.origin + p.end) / 2, cannon ? p.level : (p.level + p.level2) / 2);
  const left = Math.min(p.origin, p.end); const right = Math.max(p.origin, p.end);
  const top = cannon ? p.level - 5 : Math.min(p.level, p.level2) - 27;
  const bottom = cannon ? p.level + 5 : Math.max(p.level, p.level2) + 27;
  smash(s, i, left, right, top - 24, bottom + 24, say);
  if (!o.safe && !o.carried && inside(o, [left, right, top, bottom])) {
    hurt(s, 1 - i, i, p.aim, cannon
      ? { hurt: 22, far: 9.0, high: 4.6, stun: 36 }
      : { hurt: 18, far: 7.6, high: 6.6, stun: 34 }, say);
    convince(s, i, o.x, 2, say);
    s.stop = 10;
  }
}

function solos(s, say) {
  s.notes = s.notes.filter((n) => {
    const j = 1 - n.of; const o = s.p[j];
    if (--n.left <= 0 || s.p[n.of].solo <= 1) return false;
    if (!swinging(s, j)) return true;
    const [l, r, t, b] = reach(o, s.who[j]);
    if (n.x < l - 12 || n.x > r + 12 || n.y < t - 14 || n.y > b + 14) return true;
    say('shatter', j, n.x, n.y);
    return false;
  });
  for (const i of [0, 1]) {
    const p = s.p[i]; const o = s.p[1 - i]; const who = s.who[i];
    if (!p.solo) continue;
    if (p.stun || p.carried || p.root) p.coil = p.cast = p.reel = p.rush = p.leap = p.rake = p.sip = 0;
    if (who === 'clem') {
      if (p.vy > 2.4 && !p.ground && !p.stun && p.move !== SMASH) p.vy = 2.4;
      if (myFrames(s, i).length < 2) p.cast = 0;
    }
    if (p.cast && --p.cast === 0) firePower(s, i, say);
    if (p.reel && !o.carried) {
      p.reel -= 1;
      o.vx = (p.x + p.aim * 29 - o.x) * 0.28;
      o.vy = -0.32;
      if (!p.reel) {
        const dir = direction(s.last[i]) || p.aim;
        p.face = dir;
        hurt(s, 1 - i, i, dir, { hurt: 14, far: 9.2, high: 4.8, stun: 30 }, say);
        convince(s, i, o.x, 2, say);
        p.recover = 12; s.stop = 9;
      }
    } else p.reel = 0;
    if (p.rake && !o.carried) { // hanging on to them: one, two, three, and off they go
      p.rake -= 1; o.vx = (p.x + p.aim * 26 - o.x) * 0.3; if (o.y > p.y + 40) p.rake = 0;
      if (p.rake && p.rake % 8 === 4) { o.hp = Math.max(1, o.hp - 5); o.wear = Math.min(140, o.wear + 5); s.stop = 3; say('claw', i, o.x, o.y - 34, p.rake >> 3); }
      if (!p.rake) { const dir = direction(s.last[i]) || p.aim; p.face = dir; hurt(s, 1 - i, i, dir, { hurt: 6, far: 8.4, high: 5.4, stun: 31 }, say); convince(s, i, o.x, 2, say); p.recover = 14; s.stop = 9; }
    } else p.rake = 0;
    if (p.sip && !o.carried) { // he lifts them off their feet and drinks: what leaves them is his now
      p.sip -= 1; p.vx = 0; p.vy = p.sip > 8 ? -0.5 : 0; o.vx = (p.x + p.aim * BEHIND - o.x) * 0.3; o.vy = (p.y - o.y) * 0.3 - 0.3;
      if (p.sip && p.sip % 6 === 0) { const much = Math.min(3, o.hp - 1); o.hp -= much; o.wear = Math.min(140, o.wear + much); p.hp = Math.min(MAX_HP, p.hp + much); p.wear = Math.max(0, p.wear - much); s.stop = 2; say('sip', i, o.x, o.y - 50, p.sip / 6); }
      if (!p.sip) { const dir = direction(s.last[i]) || p.aim; p.face = dir; hurt(s, 1 - i, i, dir, { hurt: 6, far: 8.4, high: 5.2, stun: 31 }, say); convince(s, i, o.x, 2, say); p.recover = 14; s.stop = 9; }
    } else p.sip = 0;
    if (who === 'sharkas' && p.solo % 80 === 68 && !o.carried && !p.carried) {
      s.hands.push({ x: o.x + o.vx * 10, y: standing(s, o)?.[2] ?? FLOOR, k: 0, of: i });
    }
    if (!--p.solo) p.cast = p.reel = p.coil = p.rush = p.leap = p.rake = p.bats = p.sip = p.cool = p.recover = 0;
  }
  s.hands = s.hands.filter((h) => {
    if (!s.p[h.of].solo) return false;
    const o = s.p[1 - h.of];
    h.k += 1;
    if (h.k === PAW_WARN) say('hand', h.of, h.x, h.y);
    if (h.k > PAW_WARN && h.k < 39 && !o.root && !o.sore && !o.safe && o.ground && !o.carried && Math.abs(o.x - h.x) < 21 && Math.abs(o.y - h.y) < 5) {
      Object.assign(o, { root: 37, sore: 65, vx: 0, move: 0, dash: 0, roll: 0, low: 0, guard: 0, crouchTicks: 0, cast: 0, coil: 0, rush: 0, leap: 0, rake: 0, sip: 0, eat: 0 });
      h.k = 40;
      say('grab', 1 - h.of, h.x, h.y);
    }
    return h.k < 56;
  });
}

// Four named rock-show CPU difficulty levels with real observation lag & decision cadence (same HP/damage/meter rules!).
// back: how often it finds its way back when it is sent off the stage. The rest of the time it does what people do, and forgets to jump.
export const DIFFICULTIES = {
  easy: { id: 'easy', name: 'Soundcheck', short: 'Easy', sharp: 0.30, delay: 27, cadence: 16, block: 0.14, boss: 0.35, escapeMod: 18, back: 0.45 },
  normal: { id: 'normal', name: 'Opening Act', short: 'Normal', sharp: 0.36, delay: 22, cadence: 13, block: 0.24, boss: 0.55, escapeMod: 15, back: 0.65 },
  hard: { id: 'hard', name: 'Headliner', short: 'Hard', sharp: 0.62, delay: 9, cadence: 4, block: 0.46, boss: 1.0, escapeMod: 10, back: 0.85 },
  expert: { id: 'expert', name: 'Encore', short: 'Expert', sharp: 0.78, delay: 6, cadence: 2, block: 0.64, boss: 1.15, escapeMod: 8, back: 1 },
};
export const TOWER_MID = { id: 'normal_plus', name: 'Support Act', short: 'Normal+', sharp: 0.49, delay: 15, cadence: 8, block: 0.35, boss: 0.78, escapeMod: 12, back: 0.75 };
// How quickly the computer reaches for its special when the distance is right. Each boss should show what only it can do.
const EAGER = { sharkas: 0.18, clem: 0.6, adi: 0.22, jassmin: 0.24, bursheh: 0.22, hazza3: 0.22 };
// Somebody to warm up with while a friend is on the way. `mind` is a small object of its own.
// Accepts either a raw numeric sharpness (legacy tests/home demo) or a difficulty key ('easy'|'normal'|'hard'|'expert') or Practice mode ('stand'|'block'|'attack').
export function computer(s, i, mind, sharp = 0.6) {
  const p = s.p[i]; const realO = s.p[1 - i]; const roll = () => { mind.r = Math.imul(mind.r | 1, 1103515245) + 12345 | 0; return (mind.r >>> 8 & 65535) / 65536; }; const dice = roll(); let b = 0; const [a, z] = edges(s);
  if (s.phase === 'over') return AGAIN; if (s.phase !== 'fight') { mind.obs = null; mind.hold = 0; mind.cd = 0; return 0; }
  // Practice drill dummies: Stand still, Guard-block drills, or Predictable attack drills
  if (sharp === 'stand') return 0;
  if (sharp === 'block') return p.ground && !p.guardBreak && p.guardLock === 0 && p.shield > 0 ? DOWN : 0;
  if (sharp === 'attack') {
    const dx = realO.x - p.x; const way = dx > 0 ? RIGHT : LEFT;
    if (Math.abs(dx) > 52) return way;
    return s.t % 42 < 4 ? way | HIT : 0;
  }
  const cfg = sharp && typeof sharp === 'object' ? sharp : typeof sharp === 'string' ? (DIFFICULTIES[sharp] || DIFFICULTIES.normal) : null;
  const skill = cfg ? cfg.sharp : sharp;
  const escapeMod = cfg ? cfg.escapeMod : (skill > 0.7 ? 8 : 13);
  if (p.carried) return s.t % escapeMod < 3 ? JUMP : 0;
  const home = z > a ? (a + z) / 2 : MID; const off = z > a && (p.x < a - 2 || p.x > z + 2);
  if (!off && !p.hang) mind.slip = null; else if (off && cfg) mind.slip ??= roll() > cfg.back; // decided once for every fall
  if (off && mind.slip) return p.x < home ? RIGHT : LEFT;
  if (p.hang) { // a wall on the way home is climbed, any other pushed off from
    const hold = p.wall > 0 ? RIGHT : LEFT; const up = p.wall > 0 === p.x < home && (p.edge || p.grip > CLIMB);
    return p.hang > 16 + (mind.act || 0.5) * 30 ? (up ? hold : LEFT + RIGHT - hold) | (s.t % 2 ? JUMP : 0) : hold;
  }
  if (off && p.vy > 0 && walls(s).some(([l, r]) => Math.abs(p.x - (p.x < home ? r + 11 : l - 11)) < 16) && p.grip > 40) return p.x < home ? LEFT : RIGHT;
  if (off) { b |= p.x < home ? RIGHT : LEFT; if (p.vy > 0.5 && s.t % 10 < 4) b |= JUMP; if (p.vy > 2 && !p.air && s.t % 16 < 3) b |= DASH; return b; }
  // For named difficulty tiers, observe the opponent through a real reaction-delay ring buffer!
  let o = realO;
  if (cfg) {
    mind.obs ||= [];
    mind.obs.push({ x: realO.x, y: realO.y, vx: realO.vx, low: realO.low, root: realO.root, move: realO.move, mt: realO.mt, cast: realO.cast, coil: realO.coil, rush: realO.rush, leap: realO.leap, bats: realO.bats, solo: realO.solo, mark: realO.mark });
    if (mind.obs.length > cfg.delay + 1) mind.obs.shift();
    o = mind.obs[0];
    if (mind.cd > 0) mind.cd -= 1;
  }
  const bossMul = cfg ? cfg.boss : 1;
  const blockMul = cfg ? cfg.block : skill * 0.45;
  const canAct = !cfg || mind.cd <= 0;
  if (s.t >= (mind.until || 0)) { mind.until = s.t + (cfg ? Math.max(10, cfg.cadence * 2) : 8) + Math.floor(roll() * 20); const g = s.gear.find((q) => q.y > 60); mind.goal = g && roll() < 0.6 ? 'gear' : roll() < (cfg && cfg.id === 'easy' ? 0.28 : 0.16) ? 'back' : 'near'; mind.jump = roll() < skill * 0.34 || o.y < p.y - 34; mind.act = roll(); }
  // Aim boss specials with the same buttons as a human. A slower bot sometimes misses its window.
  if (p.solo && !p.stun && !p.root && !p.recover && !p.cast && !p.rush && !p.leap && !p.rake && !p.bats && !p.sip) {
    const dx = o.x - p.x; const aim = dx > 0 ? RIGHT : LEFT; const range = Math.abs(dx);
    const aligned = Math.abs(o.y - p.y) < 32;
    if (s.who[i] === 'saad') {
      if (p.reel) return realO.x < MID ? LEFT : RIGHT;
      if (p.coil) return aim;
      if (!p.cool && canAct && (p.held >= 1 || (aligned && range > 82 && range < 185 && dice < skill * 0.3 * bossMul))) return aim | HIT;
    }
    if (s.who[i] === 'sharkas' && loaded(p, 'sharkas') && aligned && !o.low && canAct && (o.root || (range > 100 && range < 320 && dice < EAGER.sharkas * skill * bossMul))) { if (cfg) mind.cd = cfg.cadence; return aim | SHOOT; }
    if (s.who[i] === 'adi' && loaded(p, 'adi') && !p.cool && aligned && canAct && range > 65 && range < 205 && dice < EAGER.adi * skill * bossMul) { if (cfg) mind.cd = cfg.cadence; return aim | SHOOT; }
    if (s.who[i] === 'jassmin' && loaded(p, 'jassmin') && !p.cool && aligned && canAct && range > 90 && range < 250 && dice < EAGER.jassmin * skill * bossMul) { if (cfg) mind.cd = cfg.cadence; return aim | SHOOT; }
    if (s.who[i] === 'bursheh' && loaded(p, 'bursheh') && !p.cool && canAct && range > 60 && range < 290 && Math.abs(o.y - p.y) < 120 && dice < EAGER.bursheh * skill * bossMul) { if (cfg) mind.cd = cfg.cadence; return aim | SHOOT; }
    if (s.who[i] === 'hazza3' && loaded(p, 'hazza3') && !p.cool && p.ground && canAct && range > 55 && range < 250 && Math.abs(o.y - p.y) < 12 && dice < EAGER.hazza3 * skill * bossMul) { if (cfg) mind.cd = cfg.cadence; return aim | SHOOT; }
    if (s.who[i] === 'clem' && !p.cool && canAct) {
      const n = myFrames(s, i).length;
      if (n === 2 && dice < skill * 0.5 * bossMul) return aim | HIT;
      if (n < 2 && aligned && range < 220 && dice < EAGER.clem * skill * bossMul) return aim | SHOOT;
    }
  }
  if (p.ground && !p.root && canAct && dice < skill * 0.22) {
    if (s.hands.some((h) => h.of !== i && h.k > 5 && h.k < PAW_WARN && Math.abs(h.x - p.x) < 25)) return JUMP;
    if (s.puddles.some((pd) => pd.of !== i && Math.abs(pd.x - p.x) < 26 && Math.abs(pd.y - p.y) < 6)) return JUMP | (o.x > p.x ? RIGHT : LEFT);
    if (o.cast && s.who[1 - i] === 'sharkas') return DOWN;
    if (s.who[1 - i] === 'jassmin' && (o.cast || o.leap)) return DOWN; // a guard stops the cat
    if (s.who[1 - i] === 'bursheh' && (o.cast || o.bats)) return DOWN; // and the vampire
    if (o.cast || o.coil || o.rush) return JUMP;
  }
  if (p.ground && !p.root && !p.stun && canAct && dice < skill * 0.5 && s.shots.some((q) => q.kind === WAVE && q.of !== i && (p.x - q.x) * q.vx > 0 && Math.abs(p.x - q.x) < 74 && Math.abs(p.y - q.y) < 8)) return JUMP; // over the wave
  if (p.zap > 12 && p.zapTick < 12 && p.ground && !p.solo && !p.stun && !p.move && canAct && dice < skill * 0.24) return JUMP | (b & (LEFT | RIGHT)); // off the floor before the next jolt
  if (p.hot > 40 && p.ground && !p.rolled && !p.move && !p.solo && !p.stun && canAct && dice < skill * 0.08) return DOWN | DASH | (p.x < home ? RIGHT : LEFT);
  if (s.who[i] === 'jassmin' && p.hp < 75 && !p.fed && !p.solo && p.ammo && p.ground && Math.abs(o.x - p.x) > 130 && canAct && dice < skill * 0.1) return DOWN | SHOOT;
  // Whoever is off the stage is waited for at the end of it, and not jumped after.
  const g = s.gear[0]; const goal = mind.goal === 'gear' && g ? g.x : z > a ? Math.max(a + 14, Math.min(z - 14, o.x)) : o.x; const d = goal !== o.x && Math.abs(goal - p.x) < 6 ? 0 : goal - p.x;
  const near = Math.abs(o.x - p.x) < (44 + CAST[s.who[i]].reach) * long(s, i) && Math.abs(o.y - p.y) < 46 * long(s, i); let way = Math.sign(d) * (mind.goal === 'back' ? -1 : 1); if (p.ground && z > a && ((p.x < a + 18 && way < 0) || (p.x > z - 18 && way > 0))) way = 0;
  if (!near || mind.goal !== 'near') b |= way > 0 ? RIGHT : way < 0 ? LEFT : 0; else b |= o.x > p.x ? RIGHT : LEFT; if (mind.jump && s.t % 26 < 13) b |= JUMP;
  const wantStrike = canAct && near && (s.t % 7 < 3) && dice < skill;
  if (wantStrike) {
    if (cfg) mind.cd = cfg.cadence;
    b |= HIT; if (mind.act < 0.26) b |= DOWN;
  } else if (canAct && !near && p.ground && Math.abs(o.y - p.y) < 20 && Math.abs(o.x - p.x) < 92 && dice < skill * 0.04) {
    if (cfg) mind.cd = cfg.cadence;
    b |= DOWN | HIT | (o.x > p.x ? RIGHT : LEFT);
  } else if (canAct && !near && Math.abs(o.y - p.y) < 30 && (o.x - p.x) * p.face > 0 && dice < skill * 0.055) {
    if (cfg) mind.cd = cfg.cadence;
    b |= SHOOT;
  } else if (canAct && !near && dice < skill * 0.03) {
    b |= DASH;
  }
  const danger = s.shots.some((q) => q.of !== i && !q.fire && q.kind !== WAVE && (p.x - q.x) * q.vx > 0 && Math.abs(p.x - q.x) < 90) || (o.move && o.move < 4 && Math.abs(o.x - p.x) < 60 && o.mt < 6);
  if (danger && p.ground && p.guardLock === 0 && p.shield > 30 && mind.act < blockMul) return DOWN;
  if (!p.ground && p.y < o.y - 40 && Math.abs(o.x - p.x) < 18 && canAct && dice < skill * 0.4) b |= DOWN | HIT;
  if (p.charge >= FULL && (s.t % (cfg && cfg.id === 'easy' ? 140 : 60) < 3) && (!cfg || cfg.id !== 'expert' || realO.hp < 85 || p.hp < 65)) b |= SOLO;
  return b;
}
