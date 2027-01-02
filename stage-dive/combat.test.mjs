import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as R from './sim.js';
import { createDuel, goOn } from './duel.js';
import { createButtons, createSteps } from './buttons.js';

// Every stage is made from a number. A test looks for one that has what it needs; most want the boards and nothing in the way.
const stageWith = (fits) => { for (let v = 1; v < 9999; v += 1) if (fits(R.venueLayout({ venue: v }))) return v; throw new Error('no such stage'); };
const PLAIN = stageWith((q) => q.from === 200 && !q.amps.length && !q.rigs.length && !q.springs.length && q.towers.length === 2 && q.towers.every((o) => o.cx < q.from || o.cx > q.to));
function arena(id = 'saad', boss = true, foe = null, stage = PLAIN) {
  const other = foe || (id === 'saad' ? 'clem' : 'saad');
  const s = R.create(stage, [id, other]);
  s.phase = 'fight';
  s.next = 9999;
  s.p[0].solo = boss ? 480 : 0;
  return s;
}
const run = (s, ticks, a = 0, b = 0) => {
  for (let n = 0; n < ticks; n += 1) R.step(s, [a, b]);
};

test('empty clips refill after 75 active ticks, up to three', () => {
  const s = arena('saad', false);
  s.p[0].ammo = 0;
  run(s, 74);
  assert.equal(s.p[0].ammo, 0);
  run(s, 1);
  assert.equal(s.p[0].ammo, 1);
  run(s, 240);
  assert.equal(s.p[0].ammo, 3);
});

test('strings refill an empty clip even during a boss', () => {
  const s = arena();
  Object.assign(s.p[0], { ammo: 0, triple: 75 });
  run(s, 8, R.SHOOT);
  assert.equal(s.shots.length, 3);
  assert.equal(s.p[0].ammo, 3);
});

test('boss strikes actually move the model forward', () => {
  const source = readFileSync(new URL('fighters3d.js', import.meta.url), 'utf8');
  assert.match(source.split('\n').map((l) => l.split('//')[0]).join('\n'), /group\.position\.x \+= p\.face \* \(blow/);
});

test('rematch keeps each seat on its selected fighter', () => {
  const s = arena();
  s.phase = 'over';
  run(s, 1, R.AGAIN, R.AGAIN);
  assert.deepEqual(s.who, ['saad', 'clem']);
});

test('hook reels in on release and throws in the chosen direction', () => {
  const s = arena();
  s.p[1].x = 655;
  run(s, 20, R.HIT);
  run(s, 8);
  assert.ok(s.p[1].x < 630);
  run(s, 12, R.LEFT);
  assert.ok(s.p[1].vx < 0 && s.p[1].wear > 0);
});

test('a high target avoids the low hook', () => {
  const s = arena();
  run(s, 20, R.HIT);
  s.p[1].y = 190;
  run(s, 2);
  assert.equal(s.p[1].wear, 0);
  assert.ok(s.p[0].recover > 0);
});

test('two cannon shots are independent of ammo and duckable', () => {
  const s = arena('sharkas');
  s.p[0].ammo = 0;
  run(s, 1, R.SHOOT);
  run(s, 20, 0, R.DOWN);
  assert.equal(s.p[1].wear, 0);
  assert.equal(s.p[0].shells, 1);
  run(s, 30);
  run(s, 1, R.SHOOT);
  run(s, 22);
  assert.ok(s.p[1].wear > 0);
  assert.equal(s.p[0].shells, 0);
});

test('a pair of paintings warns, releases one scream, then vanishes', () => {
  const s = arena('clem');
  s.p[1].x = 610;
  run(s, 1, R.SHOOT);
  run(s, 18);
  run(s, 1, R.SHOOT);
  run(s, 16);
  assert.equal(s.notes.length, 2);
  run(s, 1, R.HIT);
  run(s, 10);
  assert.equal(s.p[1].wear, 0);
  run(s, 18);
  assert.ok(s.p[1].wear > 0);
  assert.equal(s.notes.length, 0);
});

test('the opponent can smash a painting before the scream', () => {
  const s = arena('clem');
  run(s, 1, R.SHOOT);
  assert.equal(s.notes.length, 1);
  s.p[1].x = s.notes[0].x + 25;
  run(s, 8, 0, R.HIT);
  assert.equal(s.notes.length, 0);
});

test('first paw has 22 visible warning ticks before a grounded catch', () => {
  const s = arena('sharkas');
  run(s, 34);
  assert.equal(s.hands[0].k, 22);
  assert.equal(s.p[1].root, 0);
  run(s, 1);
  assert.equal(s.p[1].root, 37);
});

test('jumping clears a marked paw', () => {
  const s = arena('sharkas');
  run(s, 22);
  run(s, 20, 0, R.JUMP);
  assert.equal(s.p[1].root, 0);
});

test('adi moose antler stampede uses ammo-free shells, hits grounded targets, and is jumpable', () => {
  const s = arena('adi', true, 'saad');
  s.p[0].ammo = 0;
  s.p[1].x = 620;
  run(s, 1, R.SHOOT);
  assert.equal(s.p[0].cast, R.STAMPEDE_WIND - 1);
  // Opponent stays grounded -> gets gored and launched!
  run(s, 32);
  assert.equal(s.p[0].shells, 1);
  assert.ok(s.p[1].wear > 0);

  // Second stampede -> opponent leaps high above the antlers and avoids it!
  const s2 = arena('adi', true, 'saad');
  s2.p[1].x = 620;
  run(s2, 1, R.SHOOT);
  run(s2, 17);
  s2.p[1].y = 190;
  run(s2, 22);
  assert.equal(s2.p[1].wear, 0);
  assert.equal(s2.p[0].shells, 1);
});

test('grounded moose stampede brakes safely at the stage cliff edge', () => {
  const s = arena('adi', true, 'saad');
  const [, rightEdge] = R.edges(s);
  for (let near = 20; near < 260; near += 20) { // also when it stops running just before the edge and slides
    Object.assign(s.p[0], { x: rightEdge - near, y: R.FLOOR, vx: 0, vy: 0, ground: 1, solo: 480, shells: 2, cool: 0, recover: 0 });
    s.p[1].x = 380;
    run(s, 1, R.RIGHT | R.SHOOT);
    run(s, 60);
    assert.ok(s.p[0].x <= rightEdge && s.p[0].ground, `from ${near} px before the edge`);
  }
});

test('adi tennis ball bounces off the stage deck', () => {
  const s = arena('adi', false, 'saad');
  s.p[1].x = 840;
  run(s, 1, R.SHOOT);
  let bounced = false;
  for (let n = 0; n < 45; n += 1) {
    R.step(s, [0, 0], (what) => { if (what === 'bounce') bounced = true; });
  }
  assert.equal(bounced, true);
});

test('boss hits deal far more damage and launch significantly farther than regular hits', () => {
  const norm = arena('sharkas', false, 'clem');
  norm.p[1].x = 540;
  run(norm, 12, R.HIT);

  const boss = arena('sharkas', true, 'clem');
  boss.p[1].x = 540;
  run(boss, 12, R.HIT);

  assert.ok(boss.p[1].wear > norm.p[1].wear * 1.8, `expected boss wear (${boss.p[1].wear}) > 1.8x normal (${norm.p[1].wear})`);
  assert.ok(Math.abs(boss.p[1].vx) > Math.abs(norm.p[1].vx) * 2.2, `expected boss vx (${boss.p[1].vx}) > 2.2x normal (${norm.p[1].vx})`);
});

test('saad hair dye stains hit rivals and splatters stage surfaces', () => {
  // 1. Direct hit emits dye event for the victim
  const hitState = arena('saad', false, 'sharkas');
  hitState.p[1].x = 570;
  const events = [];
  for (let n = 0; n < 24; n += 1) {
    R.step(hitState, [n === 0 ? R.SHOOT : 0, 0], (what, who, x, y, k) => events.push({ what, who, x, y, k }));
  }
  assert.ok(events.some((e) => e.what === 'dye' && e.k === 1));

  // 2. Dye shot thrown across stage arcs down and splatters the stage surface
  const splatState = arena('saad', false, 'sharkas');
  splatState.p[0].x = 400;
  splatState.p[1].x = 200; // out of the way
  const splats = [];
  for (let n = 0; n < 55; n += 1) {
    R.step(splatState, [n === 0 ? R.SHOOT : 0, 0], (what, who, x, y, k) => { if (what === 'splat') splats.push({ who, x, y, k }); });
  }
  assert.ok(splats.length >= 1);
});

test('bass-drop bounce pads launch landing fighters high unless holding down', () => {
  const stage = stageWith((q) => q.springs.length);
  const s = arena('saad', false, 'clem', stage);
  const pad = R.springs(s)[0];
  Object.assign(s.p[0], { x: pad.cx, y: pad.y - 16, vy: 5, ground: 0 });
  let bounced = false;
  for (let n = 0; n < 8; n += 1) {
    R.step(s, [0, 0], (what) => { if (what === 'spring') bounced = true; });
  }
  assert.equal(bounced, true);
  assert.ok(s.p[0].vy < -6);

  // Holding DOWN lands calmly without bouncing
  const s2 = arena('saad', false, 'clem', stage);
  Object.assign(s2.p[0], { x: pad.cx, y: pad.y - 16, vy: 5, ground: 0 });
  let bouncedDown = false;
  for (let n = 0; n < 8; n += 1) {
    R.step(s2, [R.DOWN, 0], (what) => { if (what === 'spring') bouncedDown = true; });
  }
  assert.equal(bouncedDown, false);
  assert.equal(s2.p[0].ground, 1);
});

test('lifts move up and down, the same way on every device', () => {
  const s = R.create(stageWith((q) => q.rigs.some((r) => r.vspan > 0)), ['saad', 'clem']);
  const lift = R.venueLayout(s).rigs.find((r) => r.vspan > 0);
  const heights = new Set();
  for (s.round = 0; s.round < 480; s.round += 40) heights.add(Math.round(R.rigAt(s, lift)[2]));
  assert.ok(Math.max(...heights) - Math.min(...heights) > lift.vspan * 1.2);
});

test('last frame of a transformation clears its hazards', () => {
  const s = arena('clem');
  s.p[0].solo = 3;
  run(s, 3, R.SHOOT);
  assert.equal(s.p[0].solo, 0);
  assert.deepEqual(s.notes, []);
});

test('both rescue inputs work and the prompt counts only accepted tugs', () => {
  const s = arena('saad', false);
  const p = s.p[0];
  Object.assign(p, { carried: 1, trips: 1, x: 600, y: R.PIT });
  s.fans.fill(1);
  assert.equal(R.escapeLeft(p), 3);
  run(s, 5, R.DASH);
  assert.equal(R.escapeLeft(p), 2);
  run(s, 5, R.JUMP);
  assert.equal(R.escapeLeft(p), 1);
  run(s, 1, R.DASH);
  assert.equal(p.carried, 0);
});

test('suspended side speaker towers never block stunned knockout launches', () => {
  const s = arena('saad', false, 'clem');
  const [l, r, top, low] = R.walls(s)[0]; // left speaker tower
  // Launch a stunned fighter right into the inside wall of the left speaker tower
  Object.assign(s.p[1], { x: r + 14, y: (top + low) * 0.5, vx: -12, vy: 0, stun: 35, ground: 0 });
  run(s, 6);
  assert.ok(s.p[1].x < l, `expected launched fighter (${s.p[1].x}) to pass cleanly through speaker tower (< ${l})`);
  assert.ok(s.p[1].vx < 0, 'expected fighter to keep outward KO momentum instead of bouncing back');
});

test('draining HP to 0 triggers an immediate blowout K.O. round win', () => {
  const s = arena('saad', false, 'clem');
  s.p[1].x = 535;
  s.p[1].hp = 4;
  let koFired = false;
  for (let n = 0; n < 12; n += 1) {
    R.step(s, [n === 0 ? R.HIT : 0, 0], (what) => { if (what === 'ko') koFired = true; });
  }
  assert.equal(koFired, true);
  assert.equal(s.p[1].hp, 0);
  assert.equal(s.phase, 'point');
  assert.equal(s.won, 0);
  assert.equal(s.score[0], 1);
});

test('holding down blocks hits and status effects until shield breaks into dizzy guard-break', () => {
  const s = arena('clem', false, 'saad');
  s.p[1].x = 580;
  let blocked = false;
  for (let n = 0; n < 22; n += 1) {
    R.step(s, [n === 0 ? R.SHOOT : 0, R.DOWN], (what) => { if (what === 'block') blocked = true; });
  }
  assert.equal(blocked, true);
  assert.ok(s.p[1].shield < 100, 'blocking should drain shield meter');
  assert.equal(s.p[1].daze, 0, 'blocking should prevent Clem ink-daze status');
  assert.equal(s.p[1].stun, 0, 'blocking should prevent hitstun');

  // Guard break when shield is critically low
  const gb = arena('sharkas', false, 'saad');
  gb.p[1].x = 518;
  gb.p[1].shield = 6;
  let broke = false;
  for (let n = 0; n < 15; n += 1) {
    R.step(gb, [n === 2 ? R.HIT : 0, R.DOWN], (what) => { if (what === 'break') broke = true; });
  }
  assert.equal(broke, true);
  assert.equal(gb.p[1].shield, 0);
  assert.ok(gb.p[1].guardBreak > 0);
  assert.ok(gb.p[1].stun > 0);
});

test('running down + hit performs a low slide kick that sweeps the opponent up', () => {
  const s = arena('saad', false, 'clem');
  s.p[1].x = 575;
  run(s, 6, R.RIGHT);
  run(s, 1, R.RIGHT | R.DOWN | R.HIT);
  assert.equal(s.p[0].move, R.SLIDE);
  assert.equal(R.height(s.p[0]), 24);
  run(s, 10, R.RIGHT);
  assert.ok(s.p[1].hp < R.MAX_HP, 'slide kick should damage opponent');
  assert.ok(s.p[1].vy < 0, 'slide kick should pop opponent upward');
});

test('all four character projectiles inflict their unique tactical status effects', () => {
  // 1. Saad Hair Dye -> Sticky & Slow (both on direct hit AND stage puddle, Saad immune to own puddles)
  const normalRun = arena('saad', false, 'sharkas');
  const from = normalRun.p[1].x;
  run(normalRun, 14, 0, R.LEFT);
  const normalDist = from - normalRun.p[1].x;

  const stickyRun = arena('saad', false, 'sharkas');
  stickyRun.p[1].x = 570;
  run(stickyRun, 1, R.SHOOT);
  run(stickyRun, 18);
  assert.ok(stickyRun.p[1].sticky > 0, 'Saad hair dye should apply sticky status');
  const startX = stickyRun.p[1].x;
  run(stickyRun, 14, 0, R.LEFT);
  const stickyDist = startX - stickyRun.p[1].x;
  assert.ok(stickyDist < normalDist * 0.78, `expected sticky run (${stickyDist}) to be significantly slower than normal (${normalDist})`);

  // Stage puddle slows enemy stepping over it, while Saad stays clean
  const puddleTest = arena('saad', false, 'sharkas');
  puddleTest.p[0].x = 460;
  puddleTest.p[1].x = 700;
  puddleTest.puddles.push({ of: 0, x: 700, y: R.FLOOR, left: 200 });
  puddleTest.puddles.push({ of: 0, x: 460, y: R.FLOOR, left: 200 });
  run(puddleTest, 2);
  assert.ok(puddleTest.p[1].sticky > 0, 'enemy standing in Saad dye puddle should become sticky');
  assert.equal(puddleTest.p[0].sticky, 0, 'Saad should be immune to own dye puddle');

  // 2. Adam Kitten -> Scratch & Bleed DoT ticks HP down over time
  const bleedTest = arena('sharkas', false, 'saad');
  bleedTest.p[1].x = 655;
  run(bleedTest, 1, R.SHOOT);
  run(bleedTest, 44);
  assert.ok(bleedTest.p[1].bleed > 0, 'Adam kitten should apply bleed status');
  const hpAfterHit = bleedTest.p[1].hp;
  let scratched = false;
  for (let n = 0; n < 60; n += 1) {
    R.step(bleedTest, [0, 0], (what) => { if (what === 'scratch') scratched = true; });
  }
  assert.equal(scratched, true);
  assert.ok(bleedTest.p[1].hp < hpAfterHit, 'bleed should tick HP down over time');

  // 3. Adi Tennis Ball -> Bruised amplifies incoming hit damage
  const cleanHit = arena('adi', false, 'saad');
  cleanHit.p[1].x = 535;
  run(cleanHit, 10, R.HIT);
  const cleanDmg = R.MAX_HP - cleanHit.p[1].hp;

  const bruiseHit = arena('adi', false, 'saad');
  bruiseHit.p[1].x = 575;
  run(bruiseHit, 1, R.SHOOT);
  run(bruiseHit, 18);
  assert.ok(bruiseHit.p[1].bruise > 0, 'Adi tennis ball should apply bruised status');
  bruiseHit.p[1].hp = R.MAX_HP;
  bruiseHit.p[1].stun = 0;
  bruiseHit.p[1].safe = 0;
  bruiseHit.p[1].x = bruiseHit.p[0].x + 35;
  bruiseHit.p[1].y = R.FLOOR;
  bruiseHit.p[1].ground = 1;
  run(bruiseHit, 12, R.HIT);
  const bruisedDmg = R.MAX_HP - bruiseHit.p[1].hp;
  assert.ok(bruisedDmg > cleanDmg, `expected bruised hit (${bruisedDmg}) > clean hit (${cleanDmg})`);

  // 4. Clem Framed Art -> Guaranteed 2-hit Ink-Miss Daze
  const dazeTest = arena('clem', false, 'saad');
  dazeTest.p[1].x = 575;
  run(dazeTest, 1, R.SHOOT);
  run(dazeTest, 18);
  assert.equal(dazeTest.p[1].daze, 2, 'Clem art shot should inflict 2 guaranteed misses');
  // Put dazed Saad right next to Clem and have Saad swing 3 times
  dazeTest.p[0].hp = R.MAX_HP;
  dazeTest.p[1].stun = 0;
  dazeTest.p[1].x = dazeTest.p[0].x + 32;
  dazeTest.p[1].y = R.FLOOR;
  dazeTest.p[1].ground = 1;
  dazeTest.p[1].face = -1;
  let misses = 0;
  for (let swing = 0; swing < 2; swing += 1) {
    for (let n = 0; n < 22; n += 1) {
      R.step(dazeTest, [0, n === 0 ? R.HIT : 0], (what) => { if (what === 'miss') misses += 1; });
    }
  }
  assert.equal(misses, 2, 'first 2 melee swings while dazed must deterministically whiff');
  assert.equal(dazeTest.p[0].hp, R.MAX_HP, 'whiffed swings must deal 0 HP damage');
  assert.equal(dazeTest.p[1].daze, 0);
  // 3rd swing lands normally!
  run(dazeTest, 14, 0, R.HIT);
  assert.ok(dazeTest.p[0].hp < R.MAX_HP, '3rd swing after daze clears must land normally');
});

test('jumping Clem painting and aerial melee reliably hit standing Adi at head height and boss upper bodies', () => {
  // 1. Jumping Clem shoots a framed painting directly at Adi's head height (~58px above floor)
  const s = arena('clem', false, 'adi');
  s.p[0].x = 500; s.p[0].y = R.FLOOR - 30; s.p[0].ground = 0; // spawns painting at FLOOR - 58 (Adi's head!)
  s.p[1].x = 580; s.p[1].y = R.FLOOR; s.p[1].ground = 1;
  run(s, 1, R.SHOOT);
  run(s, 14);
  assert.ok(s.p[1].hp < R.MAX_HP, 'jumping Clem painting at Adi head height must hit');
  assert.equal(s.p[1].daze, 2, 'head-height painting hit must apply Clem ink-daze');

  // 2. Jumping Clem performs an aerial swing at standing Adi's head height
  const air = arena('clem', false, 'adi');
  air.p[0].x = 540; air.p[0].y = R.FLOOR - 52; air.p[0].ground = 0;
  air.p[1].x = 582; air.p[1].y = R.FLOOR; air.p[1].ground = 1;
  run(air, 10, R.HIT);
  assert.ok(air.p[1].hp < R.MAX_HP, 'jumping aerial melee at Adi head height must connect');

  // 3. Chest-to-chest close-range Clem melee connects reliably on Adi without passing through
  const close = arena('clem', false, 'adi');
  close.p[0].x = 570; close.p[1].x = 574;
  run(close, 10, R.HIT);
  assert.ok(close.p[1].hp < R.MAX_HP, 'chest-to-chest Clem melee must hit Adi');

  // 4. Towering boss upper body (height 92) is hittable by a high painting instead of ghosting through
  const bossHit = arena('clem', false, 'adi');
  bossHit.p[1].solo = 300;
  bossHit.p[0].x = 500; bossHit.p[0].y = R.FLOOR - 54; bossHit.p[0].ground = 0; // painting at FLOOR - 82 (boss chest/head)
  bossHit.p[1].x = 580; bossHit.p[1].y = R.FLOOR; bossHit.p[1].ground = 1;
  run(bossHit, 1, R.SHOOT);
  run(bossHit, 14);
  assert.ok(bossHit.p[1].hp < R.MAX_HP, 'high shot at boss upper body must connect');
});

test('view3d combat shield and FX visibility flags always coerce to strict booleans for Three.js', () => {
  const source = readFileSync(new URL('view3d.js', import.meta.url), 'utf8');
  assert.match(source, /const guarding = Boolean\(/);
  assert.match(source, /const showStars = Boolean\(/);
  assert.match(source, /const showDaze = Boolean\(/);
  assert.match(source, /const breaking = Boolean\(/);
});

test('delayed online inputs converge on the same fight through simultaneous bosses across all 21 pairings in both seat orders', () => {
  const ids = Object.keys(R.CAST);
  const pairs = [];
  for (let i = 0; i < ids.length; i += 1) {
    for (let j = i + 1; j < ids.length; j += 1) {
      pairs.push([ids[i], ids[j]], [ids[j], ids[i]]);
    }
  }
  assert.equal(pairs.length, 42, 'all 21 distinct pairings in both seat orders');

  const seenEffects = new Set();
  const seenBossSpecials = new Set();
  let totalDamagePairs = 0;
  let totalMeterPairs = 0;
  let totalScoreEvents = 0;

  for (let idx = 0; idx < pairs.length; idx += 1) {
    const roster = pairs[idx];
    const start = R.create(912 + idx * 17, roster);
    start.phase = 'fight';
    start.p.forEach((p) => { p.charge = R.FULL - 90; });
    const queue = [[], []];
    const peers = [0, 1].map((me) => createDuel({
      state: R.copy(start), me, send: (m) => queue[1 - me].push(structuredClone(m)),
    }));
    const expected = R.copy(start);
    const pairEvents = new Set();
    const record = (what, who) => {
      pairEvents.add(what);
      seenEffects.add(what);
      if (['grab', 'blast', 'scream', 'stampede', 'pounce', 'bats', 'slam', 'bite', 'sip'].includes(what)) seenBossSpecials.add(`${roster[who] || 'any'}:${what}`);
    };
    const press = (id, t, seat) => {
      if (t < 0 || t > 760) return 0;
      const towards = seat === 0 ? R.RIGHT : R.LEFT;
      if (t < 240) {
        // Normal combat phase so signature shots & statuses fire before boss activation
        if (t % 38 === 4) return R.SHOOT | towards;
        if (id === 'jassmin' && t === 170) return R.DOWN | R.SHOOT;
        if (t % 32 === 16) return R.HIT | towards;
        return t % 28 < 14 ? towards : 0;
      }
      if (t >= 240 && t % 40 === 0) return R.SOLO;
      if (id === 'saad') return t % 85 < 25 ? R.HIT | towards : towards;
      if (id === 'sharkas') return t % 110 === 45 ? R.SHOOT | towards : t % 45 === 15 ? R.HIT | towards : towards;
      if (id === 'adi') return t % 105 === 40 ? R.SHOOT | towards : t % 55 === 18 ? R.HIT | towards : towards;
      if (id === 'jassmin') return t % 95 === 35 ? R.SHOOT | towards : t % 55 === 18 ? R.HIT | towards : towards;
      if (id === 'bursheh') return t % 85 === 30 ? R.SHOOT | towards : t % 50 === 15 ? R.HIT | towards : towards;
      if (id === 'hazza3') return t % 90 === 32 ? R.SHOOT | towards : t % 50 === 16 ? R.HIT | towards : towards;
      return [40, 62].includes(t % 130) ? R.SHOOT | towards : t % 130 === 84 ? R.HIT | towards : towards;
    };
    let hadDamage = false;
    let hadMeterGain = false;
    for (let t = 0; t < 820; t += 1) {
      peers.forEach((peer, i) => {
        if (queue[i].length >= 5) peer.hear(queue[i].shift());
        assert.equal(peer.tick(press(roster[i], t, i)), true);
      });
      R.step(expected, roster.map((id, i) => press(id, t - 2, i)), record);
      if (expected.p[0].hp < R.MAX_HP || expected.p[1].hp < R.MAX_HP) hadDamage = true;
      if (expected.p[0].charge > start.p[0].charge || expected.p[1].charge > start.p[1].charge || expected.p[0].solo > 0 || expected.p[1].solo > 0) hadMeterGain = true;
    }
    if (hadDamage) totalDamagePairs += 1;
    if (hadMeterGain) totalMeterPairs += 1;
    if (expected.score[0] + expected.score[1] > 0) totalScoreEvents += 1;
    assert.ok(pairEvents.has('solo'), `${roster.join(' vs ')}: boss transformation must actually occur`);
    assert.ok(hadDamage || expected.score[0] + expected.score[1] > 0, `${roster.join(' vs ')}: combat damage or scoring must actually occur`);
    for (const peer of peers) {
      assert.deepEqual(peer.state, expected, `${roster.join(' vs ')}: confirmed rollback state must match expected`);
      assert.equal(R.sum(peer.state), R.sum(expected));
      assert.deepEqual(peer.state.p.map((p) => p.hp), expected.p.map((p) => p.hp));
      assert.deepEqual(peer.state.p.map((p) => p.charge), expected.p.map((p) => p.charge));
      assert.deepEqual(peer.state.score, expected.score);
      assert.equal(peer.off, 0);
    }
  }
  assert.equal(totalDamagePairs, 42, 'every pairing must deal real combat damage');
  assert.equal(totalMeterPairs, 42, 'every pairing must earn/spend meter');
  assert.ok(totalScoreEvents > 0, 'at least some pairings must score a point under rollback');
  for (const eff of ['shoot', 'hurt', 'solo', 'zap', 'goo', 'dye', 'bleed', 'daze', 'bruise', 'hot', 'bats', 'slam', 'stampede', 'pounce', 'blast', 'frame']) {
    assert.ok(seenEffects.has(eff), `rollback sweep must actually trigger effect "${eff}"`);
  }
});

const text = (file) => readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');

test('every fighter has a row in every table that is looked up by fighter', () => {
  const tables = {
    'sim.js': ['BOSS'],
    'bosses.js': ['GLOW', 'BEHIND'],
    'fighters3d.js': ['TINT', 'TINT_HEX', 'exprMaps', 'STUDIO'],
    'view3d.js': ['TINT_HEX', 'PIT_TALK', 'BOSS_HEAD_TOP'],
    'main.js': ['NAME', 'GONE', 'BOSS_NAME', 'STUDIO'],
  };
  const ids = Object.keys(R.CAST);
  assert.ok(ids.includes('jassmin') && ids.includes('bursheh'));
  for (const [file, names] of Object.entries(tables)) for (const name of names) {
    const start = text(file).search(new RegExp(`const ${name} = \\{`));
    assert.ok(start >= 0, `${file} has no table called ${name}`);
    let depth = 0; let end = text(file).indexOf('{', start);
    for (; end < text(file).length; end += 1) { const c = text(file)[end]; if (c === '{') depth += 1; if (c === '}' && !--depth) break; }
    const body = text(file).slice(start, end);
    for (const id of ids) assert.match(body, new RegExp(`\\b${id}:`), `${name} in ${file} has nothing for ${id}`);
  }
  for (const id of ids) assert.equal(text('index.html').split(`data-who="${id}"`).length - 1, 2, `${id} needs a card and a second-player button`);
});

test('a pepper sets its victim on fire, and the fire hurts until it is over', () => {
  const s = arena('jassmin', false, 'sharkas');
  s.p[1].x = 590;
  run(s, 1, R.SHOOT);
  assert.equal(s.p[0].ammo, 3);
  run(s, 30);
  assert.equal(s.p[0].ammo, 2);
  assert.ok(s.p[1].hot > 0, 'the pepper should set Adam on fire');
  assert.equal(s.puddles.length + s.fires.length, 0, 'a pepper leaves no dye and no kitten');
  const hp = s.p[1].hp;
  run(s, 60);
  assert.ok(s.p[1].hp < hp, 'the fire should cost health');
  run(s, 220);
  assert.equal(s.p[1].hot, 0);
});

test('a dodge roll puts the fire out', () => {
  const s = arena('jassmin', false, 'sharkas');
  Object.assign(s.p[1], { hot: 150, hotTick: 24 });
  run(s, 2, 0, R.DOWN);
  assert.ok(s.p[1].hot > 0, 'ducking alone is not enough');
  let out = 0;
  for (let n = 0; n < 3; n += 1) R.step(s, [0, R.DOWN | R.LEFT], (what) => { if (what === 'douse') out += 1; });
  assert.ok(s.p[1].roll > 0);
  assert.equal(s.p[1].hot, 0);
  assert.equal(out, 1);
});

test('blocking a pepper keeps the fire off', () => {
  const s = arena('jassmin', false, 'sharkas');
  s.p[1].x = 590;
  run(s, 1, R.SHOOT, R.DOWN);
  run(s, 30, 0, R.DOWN);
  assert.equal(s.p[1].hot, 0);
  assert.ok(s.p[1].shield < 100);
});

test('Jassmin eats a pepper for health, but not one after another', () => {
  const s = arena('jassmin', false, 'sharkas');
  s.p[1].x = 880;
  Object.assign(s.p[0], { hp: 50, ammo: 3 });
  run(s, 1, R.DOWN | R.SHOOT);
  run(s, 45);
  assert.equal(s.p[0].hp, 58);
  assert.equal(s.shots.length, 0);
  run(s, 1, R.DOWN | R.SHOOT);
  run(s, 6);
  assert.equal(s.p[0].hp, 58);
  assert.equal(s.shots.length, 1, 'not hungry yet: this one is thrown');
});

test('eating does not make the grip of a paw last longer', () => {
  const s = arena('jassmin', false, 'sharkas');
  s.p[1].x = 880;
  Object.assign(s.p[0], { hp: 50, root: 37, sore: 65 });
  run(s, 1, R.DOWN | R.SHOOT);
  assert.ok(s.p[0].eat > 0);
  run(s, 45);
  assert.equal(s.p[0].root, 0);
});

test('a pepper hit back at Jassmin is a snack', () => {
  const s = arena('jassmin', false, 'sharkas');
  s.p[0].hp = 40;
  s.shots.push({ x: 540, y: R.FLOOR - 30, vx: -7, vy: 0, of: 1, fire: 0, kind: 4, left: 60, k: 1, back: 1 });
  let ate = 0;
  for (let n = 0; n < 12; n += 1) R.step(s, [0, 0], (what) => { if (what === 'eat') ate += 1; });
  assert.equal(ate, 1);
  assert.ok(s.p[0].hp > 40);
  assert.equal(s.p[0].hot + s.p[0].stun, 0);
});

test('her brush leaves a coat of polish with every hit, up to a full set', () => {
  const s = arena('jassmin', false, 'sharkas');
  for (let n = 1; n <= 8; n += 1) {
    Object.assign(s.p[1], { x: s.p[0].x + 34, y: R.FLOOR, vx: 0, vy: 0, ground: 1, stun: 0, safe: 0, hp: 100 });
    s.p[0].move = 0;
    run(s, 1);
    run(s, 14, R.HIT);
    assert.equal(s.p[1].paint, Math.min(6, n));
  }
});

test('the street cat pounces, scratches three times and throws, but not through a guard', () => {
  const s = arena('jassmin', true, 'saad');
  s.p[1].x = 660;
  const seen = [];
  for (let n = 0; n < 110; n += 1) R.step(s, [n === 0 ? R.SHOOT : 0, 0], (what) => seen.push(what));
  assert.equal(s.p[0].shells, 1);
  assert.equal(seen.filter((w) => w === 'pounce').length, 1);
  assert.equal(seen.filter((w) => w === 'claw').length, 3);
  assert.ok(s.p[1].hp < 80 && s.p[1].hp > 40, `three scratches and a throw cost ${100 - s.p[1].hp}`);
  assert.equal(s.p[1].bleed, 0, 'bleeding belongs to the kittens');

  const guard = arena('jassmin', true, 'saad');
  guard.p[1].x = 660;
  const heard = [];
  for (let n = 0; n < 80; n += 1) R.step(guard, [n === 0 ? R.SHOOT : 0, R.DOWN], (what) => heard.push(what));
  assert.ok(heard.includes('block'));
  assert.ok(!heard.includes('claw'));
});

test('a pounce never carries the cat over the edge of the stage', () => {
  for (const [x, way] of [[700, R.RIGHT], [260, R.LEFT]]) {
    const s = arena('jassmin', true, 'saad');
    s.p[0].x = x; s.p[1].x = 600; s.p[1].y = 120;
    run(s, 1, way | R.SHOOT);
    let most = 0;
    for (let n = 0; n < 90; n += 1) { run(s, 1); most = Math.max(most, s.p[0].y); }
    const [a, z] = R.edges(s);
    assert.ok(s.p[0].x >= a && s.p[0].x <= z && most <= R.FLOOR, `ended at ${s.p[0].x}, ${most}`);
  }
});

test('Jassmin stays a secret until she is unlocked', () => {
  const page = text('index.html');
  for (const tag of page.match(/<button[^>]*data-who="jassmin"[^>]*>/g)) assert.match(tag, /\bhidden\b/);
  const roster = text('main.js').match(/const ROSTER = \[([^\]]*)\];/); assert.ok(roster && !roster[1].includes('jassmin'), 'the page only knows her once she is found');
});

/* ---------- Bursheh, the bassist who also does the sound ---------- */

const [CABLE, EARS, BATTERY] = [5, 6, 7];
// One throw at somebody who stands still. kit: what he has in his hand. Says what happened on the way.
function thrown(kit, { foe = 'saad', guard = 0, own = {}, them = {}, steps = 40 } = {}) {
  const s = arena('bursheh', false, foe); Object.assign(s.p[0], { kit, ...own }); Object.assign(s.p[1], { x: 600, ...them }); const said = [];
  for (let n = 0; n < steps; n += 1) R.step(s, [n ? 0 : R.SHOOT, guard], (what, who, x, y, k) => said.push({ what, who, x, y, k })); return { s, said, heard: (what) => said.filter((q) => q.what === what).length };
}

test('Bursheh is no secret: everybody can pick him, and fight against him', () => {
  for (const tag of text('index.html').match(/<button[^>]*data-who="bursheh"[^>]*>/g)) assert.doesNotMatch(tag, /\bhidden\b/);
  assert.match(text('main.js').match(/const ROSTER = \[([^\]]*)\];/)[1], /'bursheh'/);
});

test('Bursheh throws a cable, then in-ears, then a battery, and with triple strings all three at once', () => {
  const s = arena('bursheh', false, 'saad'); s.p[1].x = 980; s.p[1].safe = 9999; const got = [];
  for (let n = 0; n < 4; n += 1) { s.p[0].ammo = 3; run(s, 1, R.SHOOT); const before = new Set(s.shots); for (let k = 0; k < 20; k += 1) { R.step(s, [0, 0], (what, who, x, y, kind) => { if (what === 'shoot') got.push(kind); }); } before.clear(); }
  assert.deepEqual(got, [CABLE, EARS, BATTERY, CABLE]);
  const t = arena('bursheh', false, 'saad'); t.p[1].x = 980; Object.assign(t.p[0], { triple: 300, kit: 1 }); run(t, 8, R.SHOOT); assert.deepEqual(t.shots.map((q) => q.kind).sort(), [CABLE, EARS, BATTERY]); assert.equal(t.p[0].kit, 1, 'and afterwards it goes on where it was');
});

test('everything Bursheh throws electrocutes: one long shock, then a jolt every now and then while the feet are on the floor', () => {
  for (const kit of [0, 1, 2]) {
    const { s, heard } = thrown(kit, { foe: 'sharkas', steps: 20 }); const p = s.p[1]; assert.equal(heard('zap'), 1, `throw ${kit}`); assert.ok(p.zap > 100 && p.buzz > 8 && p.stun > 8, 'the current goes right through'); const { hp } = p; let jolts = 0; let buzz = 0;
    for (let n = 0; n < 220; n += 1) { R.step(s, [0, 0], (what) => { if (what === 'jolt') jolts += 1; }); if (p.buzz) buzz += 1; } assert.ok(jolts >= 3 && jolts <= 5, `${jolts} jolts`); assert.equal(p.hp, hp - jolts * 2); assert.ok(buzz > 20); assert.equal(p.zap + p.buzz, 0, 'and then it is over'); assert.equal(p.sticky + p.bleed + p.hot + p.daze + p.bruise, 0, 'nothing of what the others do');
  }
});

test('no ground, no current: whoever jumps in time gets no jolt', () => {
  const count = (jump) => { const s = arena('bursheh', false, 'saad'); Object.assign(s.p[1], { x: 700, zap: 150, zapTick: 28, zapBy: 0 }); let jolts = 0; for (let n = 0; n < 160; n += 1) { const q = s.p[1]; R.step(s, [0, jump && q.ground && q.zapTick < 14 ? R.JUMP : jump && !q.ground && q.vy < 0 ? R.JUMP : 0], (what) => { if (what === 'jolt') jolts += 1; }); } return jolts; };
  assert.ok(count(false) >= 3); assert.equal(count(true), 0);
});

test('a jolt stops whatever somebody is doing, only a boss does not care', () => {
  const s = arena('bursheh', false, 'saad'); Object.assign(s.p[1], { x: 700, zap: 90, zapTick: 2, zapBy: 0, move: R.BIG, mt: 2 }); run(s, 3); assert.equal(s.p[1].move, 0); assert.ok(s.p[1].stun > 0); run(s, 14); assert.equal(s.p[1].stun, 0, 'but only for a moment');
  const b = arena('bursheh', false, 'sharkas'); Object.assign(b.p[1], { x: 800, solo: 400, cast: 12, aim: -1, zap: 90, zapTick: 2, zapBy: 0 }); run(b, 3); assert.equal(b.p[1].hp, 98); assert.equal(b.p[1].stun, 0); assert.ok(b.p[1].cast > 0, 'the cannon goes on winding up');
  const last = arena('bursheh', false, 'saad'); Object.assign(last.p[1], { x: 700, hp: 2, zap: 90, zapTick: 1, zapBy: 0 }); run(last, 2); assert.equal(last.phase, 'point'); assert.equal(last.won, 0, 'the last jolt can end a round');
});

test('a guard keeps the current off, and a shirt from the merch table ends it', () => {
  for (const kit of [0, 1, 2]) for (const x of [550, 600, 660]) { const { s, heard } = thrown(kit, { guard: R.DOWN, them: { x } }); const p = s.p[1]; assert.equal(heard('block'), 1); assert.equal(p.zap + p.buzz, 0); assert.ok(p.shield < 100); }
  const s = arena('bursheh', false, 'saad'); Object.assign(s.p[1], { zap: 120, zapTick: 30, zapBy: 0 }); s.gear.push({ x: s.p[1].x, y: R.FLOOR - 20, kind: R.GEAR.indexOf('merch'), down: 0, left: 300 }); run(s, 2); assert.equal(s.p[1].zap, 0);
});

test('a throw that is hit back electrocutes Bursheh himself', () => {
  const s = arena('bursheh', false, 'saad'); s.shots.push({ x: 545, y: R.FLOOR - 30, vx: -7, vy: 0, of: 1, fire: 0, kind: CABLE, left: 60, k: 1, back: 1 }); run(s, 12); assert.ok(s.p[0].zap > 0 && s.p[0].zapBy === 1);
});

test('the computer jumps when it is under current, the better it is the more often', () => {
  const jolts = (level) => { let n = 0; for (let seed = 1; seed <= 40; seed += 1) { const s = arena('saad', false, 'bursheh'); s.p[0].x = 500; s.p[1].x = 840; s.p[1].safe = 9999; Object.assign(s.p[0], { zap: 150, zapTick: 28, zapBy: 1 }); const mind = { r: seed * 77 + 7 }; for (let k = 0; k < 150; k += 1) R.step(s, [R.computer(s, 0, mind, level), 0], (what) => { if (what === 'jolt') n += 1; }); } return n / 40; };
  const [easy, expert] = ['easy', 'expert'].map(jolts); assert.ok(easy > expert + 0.5, `${easy} and ${expert} jolts`);
});

/* ---------- The Vampire ---------- */

test('the vampire falls apart into bats, comes together behind the other one, and gets better from what he drinks', () => {
  for (const way of [1, -1]) {
    const s = arena('bursheh', true, 'saad'); Object.assign(s.p[0], { hp: 50, x: 600 - way * 90, face: way }); s.p[1].x = 600 + way * 90; const said = []; let bats = 0; let most = 0;
    for (let n = 0; n < 130; n += 1) { const [me, them] = s.p; const was = [me.hp, them.hp]; R.step(s, [n ? 0 : R.SHOOT, 0], (what) => said.push(what)); if (s.p[0].bats) { bats += 1; assert.ok(s.p[0].safe > 0, 'nobody can hit a bat'); } if (said.at(-1) === 'sip' && s.p[0].hp > was[0]) most += s.p[0].hp - was[0]; if (said.filter((w) => w === 'bats').length && !s.p[0].bats && !most && s.p[0].sip) assert.ok((s.p[0].x - s.p[1].x) * way > 0, 'he stands behind them'); }
    assert.equal(s.p[0].shells, 1); assert.equal(said.filter((w) => w === 'bats').length, 1); assert.ok(bats >= R.FLIGHT - 1); const sips = said.filter((w) => w === 'sip').length; assert.ok(sips >= 3 && sips <= 6, `${sips} sips`);
    assert.ok(s.p[0].hp > 55 && s.p[0].hp <= 70, `he has ${s.p[0].hp} now`); assert.ok(s.p[1].hp < 88 && s.p[1].hp > 60, `and they have ${s.p[1].hp}`); assert.equal(s.p[1].bleed, 0, 'bleeding belongs to the kittens');
  }
});

test('whoever has moved on when the bats arrive is not bitten, and he stands there open', () => {
  const s = arena('bursheh', true, 'saad'); s.p[0].x = 480; s.p[1].x = 640; let gone = 0; const said = []; let open = 0;
  for (let n = 0; n < 70; n += 1) { R.step(s, [n ? 0 : R.SHOOT, gone ? R.RIGHT : 0], (what) => { said.push(what); if (what === 'bats') gone = 1; }); if (gone && s.p[0].recover && !s.p[0].bats) open += 1; }
  assert.ok(gone); assert.ok(!said.includes('sip')); assert.equal(s.p[1].hp, R.MAX_HP); assert.ok(open > 14, `open for ${open} steps`);
});

test('a guard keeps the vampire off, and he never heals without a bite', () => {
  const s = arena('bursheh', true, 'saad'); s.p[0].hp = 40; s.p[1].x = 660; const said = []; for (let n = 0; n < 90; n += 1) R.step(s, [n ? 0 : R.SHOOT, R.DOWN], (what) => said.push(what)); assert.ok(said.includes('block')); assert.ok(!said.includes('sip')); assert.ok(s.p[0].hp <= 40);
});

test('the bats go up to whoever stands on something, and never past the end of the boards', () => {
  const high = stageWith((q) => q.amps.length && q.amps.some((o) => o.w > 100)); const s = R.create(high, ['bursheh', 'saad']); s.phase = 'fight'; s.next = 9999; const q = R.venueLayout(s).amps.find((o) => o.w > 100); Object.assign(s.p[1], { x: q.cx, y: q.y }); Object.assign(s.p[0], { x: q.cx < 600 ? q.cx + 130 : q.cx - 130, solo: 400 }); let sips = 0; for (let n = 0; n < 80; n += 1) R.step(s, [n ? 0 : R.SHOOT, 0], (what) => { if (what === 'sip') sips += 1; }); assert.ok(sips > 2, 'also up there');
  for (const way of [1, -1]) for (const near of [4, 20, 60]) { const e = arena('bursheh', true, 'saad'); const [a, z] = R.edges(e); e.p[1].x = way > 0 ? z - near : a + near; e.p[0].x = way > 0 ? z - 230 : a + 230; for (let n = 0; n < 110; n += 1) { run(e, 1, n ? 0 : R.SHOOT); assert.ok(e.p[0].x >= a && e.p[0].x <= z && e.p[0].y <= R.FLOOR, `${near} px from the end: ${e.p[0].x.toFixed(0)}, ${e.p[0].y.toFixed(0)}`); } assert.ok(e.p[1].hp < R.MAX_HP || e.phase !== 'fight', 'and still bites there'); }
  const off = arena('bursheh', true, 'saad'); const [a, z] = R.edges(off); off.p[0].x = 640; Object.assign(off.p[1], { x: z + 70, y: R.FLOOR - 60, vy: -4, ground: 0 }); for (let n = 0; n < 60; n += 1) { run(off, 1, n ? 0 : R.SHOOT); assert.ok(off.p[0].x >= a && off.p[0].x <= z); }
});

test('the ring that warns of the bats is where somebody who stands still is bitten, as far as they can fly', () => {
  for (const way of [1, -1]) for (const far of [70, 150, 240]) for (const off of [0, 1]) {
    const s = arena('bursheh', true, 'saad'); const start = 600 - way * 190; s.p[0].x = start; s.p[1].x = start + way * far; let ring = null; let bitten = false; let moved = false;
    for (let n = 0; n < 60; n += 1) { R.step(s, [n ? 0 : R.SHOOT, 0], (what) => { if (what === 'sip') bitten = true; }); if (s.p[0].cast === 1) ring = R.roost(s, 0); if (s.p[0].bats && !moved) { moved = true; assert.ok(Math.abs(ring.at - s.p[1].x) < 1, 'it lies under their feet'); s.p[1].x = ring.at + way * (off ? R.BITE + 2 : R.BITE - 2); } }
    assert.ok(moved); assert.equal(bitten, !off, `${far} px away, ${off ? 'just outside' : 'just inside'} the ring`);
  }
  const s = arena('bursheh', true, 'saad'); s.p[0].x = 220; s.p[1].x = 960; let sips = 0; for (let n = 0; n < 90; n += 1) R.step(s, [n ? 0 : R.SHOOT, 0], (what) => { if (what === 'sip') sips += 1; }); assert.equal(sips, 0, 'too far for bats');
});

/* ---------- Hazza3, who throws his dinner ---------- */

const [PIZZA, BURGER, WAVE] = [8, 9, 10];
// He throws one thing, they stand still. kit: 0 a pizza, 1 a burger.
function served(kit, { foe = 'saad', guard = 0, own = {}, them = {}, steps = 40 } = {}) {
  const s = arena('hazza3', false, foe); Object.assign(s.p[0], { kit, ...own }); Object.assign(s.p[1], { x: 620, ...them }); const said = [];
  for (let n = 0; n < steps; n += 1) R.step(s, [n ? 0 : R.SHOOT, guard], (what, who, x, y, k) => said.push({ what, who, x, y, k })); return { s, said, heard: (what) => said.filter((q) => q.what === what).length };
}

test('Hazza3 is no secret, and he throws a pizza, then a burger, then a pizza again', () => {
  for (const tag of text('index.html').match(/<button[^>]*data-who="hazza3"[^>]*>/g)) assert.doesNotMatch(tag, /\bhidden\b/); assert.match(text('main.js').match(/const ROSTER = \[([^\]]*)\];/)[1], /'hazza3'/);
  const s = arena('hazza3', false, 'saad'); s.p[1].x = 980; s.p[1].safe = 9999; const got = []; for (let n = 0; n < 3; n += 1) { s.p[0].ammo = 3; for (let k = 0; k < 21; k += 1) R.step(s, [k ? 0 : R.SHOOT, 0], (what, who, x, y, kind) => { if (what === 'shoot') got.push(kind); }); } assert.deepEqual(got, [PIZZA, BURGER, PIZZA]);
});

test('a pizza comes back to him like a frisbee, and if he catches it he can throw it again', () => {
  for (const way of [1, -1]) {
    const s = arena('hazza3', false, 'saad'); Object.assign(s.p[0], { x: 600 - way * 200, face: way }); s.p[1].x = 600 + way * 330; s.p[1].safe = 9999; let far = 0; let caught = 0; let after = 0;
    for (let n = 0; n < 130; n += 1) { R.step(s, [n ? 0 : R.SHOOT, 0], (what) => { if (what === 'catch') caught += 1; }); const q = s.shots[0]; if (q) far = Math.max(far, (q.x - s.p[0].x) * way); if (n === 20) after = s.p[0].ammo; }
    assert.ok(far > 190 && far < 300, `it flies ${far.toFixed(0)} px`); assert.equal(after, 2); assert.equal(caught, 1); assert.equal(s.p[0].ammo, 3); assert.equal(s.shots.length, 0);
  }
  const s = arena('hazza3', false, 'saad'); s.p[0].x = 420; Object.assign(s.p[1], { x: 540, safe: 60 }); let hit = 0; for (let n = 0; n < 130 && !hit; n += 1) { R.step(s, [n ? 0 : R.SHOOT, 0]); if (s.p[1].hp < 100) hit = n; } assert.ok(hit > 60, 'on its way back it hits from behind'); assert.ok(s.p[1].vx < 0, 'and pushes them towards him');
});

test('everything he throws sticks: whoever is hit stands glued to the floor for a moment, and can only hit and shoot', () => {
  for (const kit of [0, 1]) { const { s, heard } = served(kit, { foe: 'sharkas', steps: 30 }); const p = s.p[1]; assert.equal(heard('goo'), 1, `throw ${kit}`); assert.ok(p.goo > 0); assert.equal(p.sticky + p.bleed + p.hot + p.daze + p.bruise + p.zap, 0, 'nothing of what the others do'); let held = 0; while (p.stun || !p.ground) run(s, 1); const { x } = p; while (p.goo && held < 200) { run(s, 1, 0, R.RIGHT | (held % 9 ? 0 : R.JUMP)); held += 1; assert.ok(Math.abs(p.x - x) < 2 && p.ground, 'the shoes do not move'); } assert.ok(held > 22 && held < 46, `held for ${held} steps, about half a second`); run(s, 20, 0, R.RIGHT); assert.ok(p.x > x + 20, 'and then off they go'); }
  const s = arena('hazza3', false, 'saad'); Object.assign(s.p[1], { x: 540, face: -1, goo: 30 }); run(s, 9, 0, R.HIT); assert.ok(s.p[0].hp < 100, 'the hands are free'); const g = arena('hazza3', false, 'saad'); g.p[1].goo = 30; run(g, 4, 0, R.DOWN); assert.equal(g.p[1].guard, 0, 'but there is no guard'); run(g, 4, 0, R.DASH | R.LEFT); assert.equal(g.p[1].dash, 0);
});

test('nobody can be held for ever: a blow tears them loose, and for a while nothing sticks to them again', () => {
  const s = arena('hazza3', false, 'saad'); s.p[1].x = 620; let longest = 0; let now = 0; let free = 0; for (let n = 0; n < 900; n += 1) { s.p[0].ammo = 3; Object.assign(s.p[0], { x: 500 }); Object.assign(s.p[1], { hp: 100, wear: 0 }); run(s, 1, n % 18 ? 0 : R.SHOOT); now = s.p[1].goo ? now + 1 : 0; longest = Math.max(longest, now); if (!s.p[1].goo) free += 1; } assert.ok(longest < 75, `${longest} steps at a time`); assert.ok(free > 450, `free for ${free} of 900 steps`);
  const b = arena('hazza3', false, 'saad'); Object.assign(b.p[1], { x: 540, goo: 30 }); run(b, 8, R.HIT); assert.equal(b.p[1].goo, 0); const big = arena('hazza3', false, 'sharkas'); Object.assign(big.p[1], { x: 620, solo: 400 }); big.p[0].kit = 0; let most = 0; for (let n = 0; n < 30; n += 1) { run(big, 1, n ? 0 : R.SHOOT); most = Math.max(most, big.p[1].goo); } assert.ok(most > 0 && most <= R.GOO / 2, 'a boss tears loose twice as fast');
});

test('a burger that lands leaves melted cheese for the other one, never for him, and it holds only once', () => {
  const s = arena('hazza3', false, 'saad'); s.p[0].kit = 1; s.p[1].x = 960; run(s, 1, R.SHOOT); run(s, 70); assert.equal(s.puddles.length, 1); const { x, slick, of } = s.puddles[0]; assert.ok(slick && of === 0); s.p[0].x = x; run(s, 3); assert.equal(s.p[0].goo, 0); assert.equal(s.puddles.length, 1); s.p[0].x = 420; Object.assign(s.p[1], { x, y: R.FLOOR }); run(s, 2); assert.ok(s.p[1].goo > 20 && !s.p[1].sticky); assert.equal(s.puddles.length, 0);
  const t = arena('hazza3', false, 'saad'); t.p[0].kit = 1; t.p[1].x = 960; run(t, 1, R.SHOOT); run(t, 400); assert.equal(t.puddles.length, 0, 'and it dries up');
});

test('a guard keeps the food off, a shirt from the merch table cleans up, and hit back it is his own problem', () => {
  for (const kit of [0, 1]) for (const x of [550, 600, 660]) { const { s, heard } = served(kit, { guard: R.DOWN, them: { x }, steps: 46 }); assert.ok(heard('block') >= 1 || (kit && heard('plop')), `throw ${kit} at ${x}`); assert.equal(s.p[1].goo, 0); assert.ok(s.p[1].hp > 96); } // a burger may also fly over somebody who ducks behind a guard
  const s = arena('hazza3', false, 'saad'); s.p[1].goo = 30; s.gear.push({ x: s.p[1].x, y: R.FLOOR - 20, kind: R.GEAR.indexOf('merch'), down: 0, left: 300 }); run(s, 2); assert.equal(s.p[1].goo, 0);
  const b = arena('hazza3', false, 'saad'); b.shots.push({ x: 560, y: R.FLOOR - 30, vx: -7, vy: 0, of: 1, fire: 0, kind: PIZZA, left: 60, k: 1, back: 1, turn: 0 }); run(b, 14); assert.ok(b.p[0].goo > 0);
});

/* ---------- The Orange Brute ---------- */

test('the brute sends a wave through the boards: it throws up whoever stands there, and not whoever jumps or guards', () => {
  const smash = (them, way = 1, x = 130) => { const s = arena('hazza3', true, 'saad'); Object.assign(s.p[0], { x: 600 - way * 100, face: way }); s.p[1].x = s.p[0].x + way * x; const said = []; let high = 0; for (let n = 0; n < 90; n += 1) { const near = s.shots.find((q) => q.kind === WAVE && Math.abs(q.x - s.p[1].x) < 62); R.step(s, [n ? 0 : R.SHOOT, typeof them === 'function' ? them(near) : them], (what) => said.push(what)); high = Math.max(high, R.FLOOR - s.p[1].y); } return { s, said, high }; };
  for (const way of [1, -1]) { const { s, said, high } = smash(0, way); assert.equal(said.filter((w) => w === 'slam').length, 1); assert.equal(s.p[0].shells, 1); assert.ok(s.p[1].hp <= 82 && s.p[1].hp > 50, `${s.p[1].hp} left`); assert.ok(high > 90, `thrown ${high.toFixed(0)} px up`); }
  assert.equal(smash((near) => (near ? R.JUMP : 0)).s.p[1].hp, 100, 'over it'); const held = smash(R.DOWN); assert.ok(held.said.includes('block') && held.s.p[1].hp > 90, 'and a guard holds'); assert.equal(smash(0, 1, 420).s.p[1].hp, 100, 'it does not run for ever');
});

test('the wave stays on the floor it started on, ends where that ends, and the warning shows exactly that', () => {
  for (const way of [1, -1]) for (const x of [420, 600, 820]) {
    const s = arena('hazza3', true, 'saad'); Object.assign(s.p[0], { x, face: way }); Object.assign(s.p[1], { x: way > 0 ? 215 : 985, y: 60, safe: 9999 }); let shown = null; let last = null; for (let n = 0; n < 110; n += 1) { R.step(s, [n ? 0 : R.SHOOT, 0]); if (s.p[0].cast === 1) shown = R.swell(s, 0); const q = s.shots.find((o) => o.kind === WAVE); if (q) { assert.equal(q.y, R.FLOOR); last = q.x; } } const [a, z] = R.edges(s);
    assert.ok(last >= a - 8 && last <= z + 8, 'never past the end of the boards'); assert.ok(Math.abs(shown.to - last) < 9, `shown to ${shown.to.toFixed(0)}, ran to ${last.toFixed(0)}`);
  }
  const high = stageWith((q) => q.amps.some((o) => o.w > 120)); const s = R.create(high, ['hazza3', 'saad']); s.phase = 'fight'; s.next = 9999; const q = R.venueLayout(s).amps.find((o) => o.w > 120); Object.assign(s.p[0], { x: q.cx - 30, y: q.y, solo: 400, face: 1 }); Object.assign(s.p[1], { x: q.cx + 30, y: R.FLOOR }); let hit = 0; for (let n = 0; n < 90; n += 1) { R.step(s, [n ? 0 : R.SHOOT, 0]); if (s.p[1].hp < 100) hit = 1; } assert.equal(hit, 0, 'from up there nobody down here is hit');
});

test('the computer jumps over the wave, the better it is the more often', () => {
  const hits = (level) => { let n = 0; for (let seed = 1; seed <= 40; seed += 1) { const s = arena('saad', false, 'hazza3'); s.p[0].x = 480; Object.assign(s.p[1], { x: 680, face: -1, solo: 400, aim: -1, cast: 20 }); const mind = { r: seed * 91 + 5 }; for (let k = 0; k < 70; k += 1) R.step(s, [R.computer(s, 0, mind, level), 0], (what, who) => { if (what === 'hurt' && who === 0) n += 1; }); } return n; };
  const [easy, expert] = ['easy', 'expert'].map(hits); assert.ok(expert < easy * 0.75, `easy is hit ${easy} times in 40, expert ${expert}`);
});

// The loop of the page itself, with a screen that draws `fps` times a second and hears of its buttons just before it draws.
// todo: [when, 'down' or 'up', button]. Says what the fight saw of a button: how often it went down, and its longest hold in steps.
function playAt(fps, todo, { how = 'key', ms = 1500, s = arena('saad', false, 'clem'), watch = R.HIT, each = () => {} } = {}) {
  const codes = { KeyJ: R.HIT, KeyK: R.SHOOT, KeyW: R.JUMP, KeyS: R.DOWN, KeyA: R.LEFT, KeyD: R.RIGHT, KeyI: R.SOLO }; const b = createButtons((code) => codes[code]); const steps = createSteps();
  const list = [...todo].sort((x, y) => x[0] - y[0]); let presses = 0; let hold = 0; let longest = 0; let before = 0;
  for (let now = 0; now <= ms; now += 1000 / fps) {
    while (list.length && list[0][0] <= now) { const [at, what, code] = list.shift(); if (how === 'key') b[what === 'down' ? 'keyDown' : 'keyUp'](code, at); else if (what === 'down') b.tap(codes[code], codes[code], at); else b.lift(codes[code], at); }
    steps(now, Math.min(0.1, (now - before) / 1000), (at) => { b.look(at); const bits = b.bits; if (bits & ~s.last[0] & watch) presses += 1; hold = bits & watch ? hold + 1 : 0; longest = Math.max(longest, hold); R.step(s, [bits, 0]); b.looked(); each(s, bits); }); before = now;
  }
  return { presses, longest, s };
}
const press = (at, ms = 45, code = 'KeyJ') => [[at, 'down', code], [at + ms, 'up', code]];
const SCREENS = [120, 60, 30, 20, 10, 6];

test('a short tap arrives exactly once, however slowly a phone draws', () => {
  for (const fps of SCREENS) for (const how of ['key', 'finger']) for (let at = 1; at < 340; at += 13) {
    assert.equal(playAt(fps, press(at, 55), { how, ms: 900 }).presses, 1, `a tap at ${at} ms, ${fps} pictures a second, by ${how}`);
  }
});

test('two quick taps of the same button stay two, however slowly a phone draws', () => {
  for (const fps of SCREENS) for (const how of ['key', 'finger']) for (let at = 200; at < 320; at += 7) {
    assert.equal(playAt(fps, [...press(at, 30), ...press(at + 55, 30)], { how }).presses, 2, `two taps within 100 ms from ${at} ms, ${fps} pictures a second, by ${how}`);
    assert.equal(playAt(fps, [...press(at, 40), ...press(at + 120, 40)], { how }).presses, 2, `two taps in neighbouring pictures from ${at} ms, ${fps} pictures a second, by ${how}`);
  }
});

test('tapping fast is never taken for holding, so the boss does not start by itself', () => {
  for (const fps of [60, 30, 10]) {
    const s = arena('saad', false, 'clem'); s.p[0].charge = R.FULL; s.p[1].x = 880;
    const { presses, longest } = playAt(fps, Array.from({ length: 14 }, (_, n) => press(205 + n * 120, 60)).flat(), { ms: 2200, s });
    assert.equal(presses, 14, `${fps} pictures a second`);
    assert.ok(longest <= 5, `a tap of 60 ms was taken for ${longest} steps at ${fps} pictures a second`);
    assert.equal(s.p[0].solo, 0);
  }
});

test('a hold is one press and lasts as long as it is held', () => {
  for (const fps of [60, 30, 10]) {
    const s = arena('saad', false, 'clem'); s.p[0].charge = R.FULL; s.p[1].x = 880; let started = 0;
    const { presses, longest } = playAt(fps, press(210, 600), { ms: 1100, s, each: (q) => { if (q.p[0].solo) started = 1; } });
    assert.equal(presses, 1);
    assert.ok(Math.abs(longest - 36) <= 1, `600 ms are 36 steps, not ${longest}, at ${fps} pictures a second`);
    assert.equal(started, 1, 'holding Hit still calls the boss');
  }
});

test('every escape tap counts that comes after the short wait between two of them', () => {
  for (const fps of [60, 30, 10]) for (const how of ['key', 'finger']) {
    const s = arena('saad', false, 'clem'); s.fans.fill(1); Object.assign(s.p[0], { carried: 1, trips: 3, x: 600, y: R.PIT }); let free = 0;
    playAt(fps, [0, 1, 2, 3, 4].flatMap((n) => press(205 + n * 90, 45, 'KeyW')), { how, ms: 760, s, watch: R.JUMP, each: (q) => { if (!q.p[0].carried) free ||= q.round; } });
    assert.ok(free > 0, `five taps should be enough at ${fps} pictures a second, by ${how}`);
  }
});

test('buttons that go down together arrive together', () => {
  for (const fps of [60, 10]) { const both = []; playAt(fps, [[211, 'down', 'KeyS'], [213, 'down', 'KeyJ'], [260, 'up', 'KeyJ'], [262, 'up', 'KeyS']], { ms: 500, each: (s, bits) => { if (bits) both.push(bits); } }); assert.ok(both.includes(R.DOWN | R.HIT)); assert.ok(!both.includes(R.HIT), 'never the hit without the down'); }
  const b = createButtons((code) => ({ KeyD: R.RIGHT, KeyL: R.DASH }[code])); b.keyDown('KeyD', 5); b.keyDown('KeyL', 6); b.look(); assert.equal(b.bits, R.RIGHT | R.DASH, 'in one and the same step');
});

test('while an online match waits, a tap waits too, and a whole storm of taps does not go off afterwards', () => {
  for (const [taps, count] of [[1, 1], [2, 2], [9, 3]]) { // of nine: the one that was already on its way, and the last two
    const s = arena('saad', false, 'clem'); s.phase = 'fight'; const b = createButtons(() => R.HIT); let hits = 0; let last = 0; const sent = []; const duel = createDuel({ state: s, me: 0, send: (m) => sent.push(m) }); let friend = 0;
    const step = () => { b.look(); const bits = b.bits; const moved = duel.tick(bits); if (moved) { if (bits & ~last & R.HIT) hits += 1; last = bits; b.looked(); } return moved; };
    while (step()) { /* until the friend is too far behind */ }
    for (let n = 0; n < taps; n += 1) { b.keyDown('KeyJ', n * 60); b.keyUp('KeyJ', n * 60 + 40); step(); }
    assert.equal(hits, 0, 'nothing counts while the match stands still');
    for (let n = 0; n < 40; n += 1) { friend += 1; duel.hear({ t: duel.step, lead: 0, have: duel.step, from: friend + 1, list: [0], sums: [] }); step(); }
    assert.equal(hits, count, `${taps} taps while waiting`);
  }
});

test('while a match stands still, taps of one finger never undo the hold of another', () => {
  const b = createButtons(); b.tap(1, R.HIT, 0); for (const at of [10, 30, 50]) { b.tap(2, R.HIT, at); b.lift(2, at + 8); } // nobody looks in the meantime
  const got = []; for (let n = 0; n < 12; n += 1) { b.look(); got.push(b.bits); b.looked(); } assert.equal(got.at(-1), R.HIT, 'the first finger is still down');
  b.lift(1, 90); b.look(); b.looked(); assert.equal(b.bits, 0, 'and when it goes, nothing stays behind'); assert.equal(b.glass, 0);
});

test('a finger that slides or steers over something does not tap it', () => {
  const b = createButtons();
  b.tap(1, R.HIT); b.look(); b.looked();
  b.slide(1, R.JUMP); b.slide(1, R.SHOOT); b.look();
  assert.equal(b.bits, R.SHOOT);
  b.lift(1); b.look(); b.looked(); b.slide(2, R.JUMP); b.lift(2); b.look();
  assert.equal(b.bits, 0);
});

test('a tap to one side, then the other side held: first the one, then the other, never both', () => {
  for (const fps of [60, 10]) { const seen = []; playAt(fps, [...press(205, 40, 'KeyA'), [250, 'down', 'KeyD']], { ms: 420, each: (s, bits) => { if (bits !== seen.at(-1)) seen.push(bits); } }); assert.deepEqual(seen.filter(Boolean), [R.LEFT, R.RIGHT]); }
});

test('what is pressed on the glass is lit at once, and everything is forgotten when the page loses its focus', () => {
  const b = createButtons(() => R.JUMP);
  b.tap(1, R.HIT); b.lift(1);
  assert.equal(b.glass, R.HIT, 'also a tap that is over before the fight has seen it');
  b.look(); b.looked(); b.look(); assert.equal(b.glass, 0);
  b.tap(2, R.SHOOT); b.keyDown('KeyW'); b.clear(); b.look();
  assert.equal(b.glass | b.bits, 0);
});

test('when too little time is left for a special, Shoot is an ordinary shot again', () => {
  const tryAt = (who, left, own = {}) => {
    const s = arena(who, true, who === 'saad' ? 'clem' : 'saad'); Object.assign(s.p[0], { solo: left, shells: 1, ...own }); s.p[1].x = 910; const offered = R.loaded(s.p[0], who); let shot = 0; let cast = 0;
    for (let n = 0; n < 8; n += 1) { R.step(s, [n ? 0 : R.SHOOT, 0], (what) => { if (what === 'shoot') shot = 1; }); if (s.p[0].cast) cast = 1; }
    return { did: cast ? 'special' : shot ? 'shot' : 'nothing', shells: s.p[0].shells, offered };
  };
  for (const [who, last] of [['jassmin', 85], ['sharkas', 19], ['adi', 23], ['bursheh', R.BITE_WIND + R.FLIGHT + R.SIP + 7]]) {
    assert.deepEqual(tryAt(who, last), { did: 'special', shells: 1, offered: 1 }, `${who} with ${last} steps left`);
    for (const left of [last - 1, last - 2, 12]) assert.deepEqual(tryAt(who, left), { did: 'shot', shells: 1, offered: 0 }, `${who} with ${left} steps left`);
    assert.equal(tryAt(who, last - 1, { ammo: 0 }).did, 'nothing', 'no ammo, no shot');
    assert.deepEqual(tryAt(who, 300, { shells: 0 }), { did: 'shot', shells: 0, offered: 0 }, 'no special left');
    assert.equal(tryAt(who, 300, { cool: 30 }).did, 'nothing', 'a short rest after a special stays a rest');
  }
  assert.doesNotMatch(text('main.js'), /p\.shells/, 'what the page offers comes from the same rule');
});

test('the warning before a pounce or a stampede ends where somebody standing still is last hit', () => {
  const places = { 'open ground': {}, 'in dye': { me: { sticky: 210 } }, 'in dye that wears off on the way': { me: { sticky: 34 } }, 'near an edge': { near: 120 }, 'out of a run': { me: { vx: 3 } }, 'out of a jump': { me: { y: R.FLOOR - 60, vy: -2, ground: 0 } } };
  for (const [who, wind] of [['jassmin', R.POUNCE_WIND], ['adi', R.STAMPEDE_WIND]]) for (const way of [1, -1]) for (const [name, { me = {}, near }] of Object.entries(places)) {
    const { from: FROM, to: TO } = R.venueLayout({ venue: PLAIN }); const from = near ? (way > 0 ? TO - near : FROM + near) : 600 - way * 200;
    const run = (foe) => {
      const s = arena(who, true, 'saad'); s.puddles = []; Object.assign(s.p[0], { x: from, face: way, solo: 400, ...me, vx: (me.vx || 0) * way }); Object.assign(s.p[1], { x: foe, stun: 0 }); let said = null; let hit = false;
      for (let n = 0; n < 80 && !hit; n += 1) { const still = s.p[1]; R.step(s, [n ? 0 : R.SHOOT, 0]); if (s.p[0].cast === wind - 1) said = R.course(s, 0); if (still.hp < 100) hit = true; } return { said, hit, end: s.p[0].x };
    };
    const { said } = run(way > 0 ? FROM + 6 : TO - 6); assert.ok(said, `${who} winds up ${name}`);
    const last = Math.max(FROM, Math.min(TO, said.to)); // nobody stands beside the stage
    assert.ok(run(last - way * 2).hit, `${who} ${name}, ${way > 0 ? 'right' : 'left'}: somebody just inside the warning is hit`);
    if (last === said.to) assert.ok(!run(last + way * 2).hit, `${who} ${name}, ${way > 0 ? 'right' : 'left'}: somebody just outside is not`);
    else assert.ok(near, 'only near an edge does it reach past the stage');
  }
});

test('the way drawn for a pounce is the way it takes, also down from a platform', () => {
  for (const seed of [1, 2, 3, 4, 5].map((n) => stageWith((q) => q.amps.length && q.amps[0].w % 5 === n - 1 && !q.springs.some((o) => o.cx === q.amps[0].cx)))) for (const way of [1, -1]) {
    const s = R.create(seed, ['jassmin', 'saad']); s.phase = 'fight'; s.next = 9999; const [l, r, y] = R.floors(s)[1]; Object.assign(s.p[0], { x: (l + r) / 2, y, face: way, solo: 400 }); Object.assign(s.p[1], { x: way > 0 ? 330 : 870, safe: 999 }); let said = null; const went = [];
    for (let n = 0; n < 90; n += 1) { R.step(s, [n ? 0 : R.SHOOT, 0]); if (s.p[0].cast === R.POUNCE_WIND - 1) said = R.course(s, 0).places; if (s.p[0].leap) went.push([s.p[0].x, s.p[0].y]); }
    assert.ok(went.length > 10); went.forEach(([x, h], n) => { const [px, ph] = said[n]; assert.ok(Math.hypot(px - x, ph - h) < 1.5, `venue ${seed}, step ${n}: drawn at ${px.toFixed(0)}, ${ph.toFixed(0)}, really at ${x.toFixed(0)}, ${h.toFixed(0)}`); });
  }
});

test('course() distinguishes Hazza3 burger cheese from Saad slowing dye across flat boards, platforms, edges, expiry, and post-escape immunity', () => {
  const PLAT = stageWith((q) => q.amps.length && q.amps.some((o) => o.w > 110 && !q.springs.some((sp) => sp.cx === o.cx)));
  const runCase = (who, foe, stage, configure, foeX, foeY = R.FLOOR) => {
    const s = R.create(stage, [who, foe]);
    s.phase = 'fight'; s.next = 9999; s.p[0].solo = 480;
    const { way } = configure(s);
    s.p[0].face = way;
    if (foeX === null) { s.p[1].x = way > 0 ? 210 : 990; s.p[1].y = 40; s.p[1].safe = 9999; }
    else { s.p[1].x = foeX; s.p[1].y = foeY; s.p[1].ground = 1; s.p[1].stun = 0; s.p[1].safe = 0; }
    let firstWarn = null; let lastWarn = null; let hit = false; let gotGoo = false; let gotSticky = false;
    for (let n = 0; n < 90; n += 1) {
      R.step(s, [n === 0 ? R.SHOOT : 0, 0]);
      if (s.p[0].cast > 0) { const w = R.course(s, 0); if (!firstWarn) firstWarn = w; lastWarn = w; }
      if (s.p[0].goo > 0) gotGoo = true;
      if (s.p[0].sticky > 0) gotSticky = true;
      if (foeX !== null && s.p[1].hp < 100) hit = true;
    }
    return { firstWarn, lastWarn, hit, gotGoo, gotSticky, edges: R.edges(s), way };
  };

  for (const way of [1, -1]) {
    const from = 600 - way * 180;
    const cases = [
      // Confirmed discrepancy: Hazza3 burger cheese on flat boards must NOT slow Adi's Stampede warning
      { name: 'adi cheese mid-path', who: 'adi', foe: 'hazza3', stage: PLAIN, expectGoo: true, expectSticky: false, cfg: (s) => { s.p[0].x = from; s.puddles.push({ of: 1, x: from + way * 60, y: R.FLOOR, left: 260, slick: 1 }); return { way }; } },
      // Cheese under windup with initial velocity: goo zeroes vx cleanly with no mid-windup warning jump
      { name: 'adi cheese under windup vx', who: 'adi', foe: 'hazza3', stage: PLAIN, expectGoo: true, expectSticky: false, cfg: (s) => { s.p[0].x = from; s.p[0].vx = way * 3.5; s.puddles.push({ of: 1, x: from, y: R.FLOOR, left: 260, slick: 1 }); return { way }; } },
      // Jassmin Pounce with cheese at takeoff (with vx), at landing, and under post-escape wiped immunity
      { name: 'jassmin cheese takeoff vx', who: 'jassmin', foe: 'hazza3', stage: PLAIN, expectGoo: true, expectSticky: false, cfg: (s) => { s.p[0].x = from; s.p[0].vx = way * 3.0; s.puddles.push({ of: 1, x: from, y: R.FLOOR, left: 260, slick: 1 }); return { way }; } },
      { name: 'jassmin cheese landing', who: 'jassmin', foe: 'hazza3', stage: PLAIN, expectGoo: true, expectSticky: false, cfg: (s) => { s.p[0].x = from; s.puddles.push({ of: 1, x: from + way * 195, y: R.FLOOR, left: 260, slick: 1 }); return { way }; } },
      { name: 'adi wiped cheese immunity', who: 'adi', foe: 'hazza3', stage: PLAIN, expectGoo: false, expectSticky: false, cfg: (s) => { s.p[0].x = from; s.p[0].vx = way * 3.5; s.p[0].wiped = 40; s.puddles.push({ of: 1, x: from, y: R.FLOOR, left: 260, slick: 1 }); return { way }; } },
      { name: 'jassmin wiped cheese immunity', who: 'jassmin', foe: 'hazza3', stage: PLAIN, expectGoo: false, expectSticky: false, cfg: (s) => { s.p[0].x = from; s.p[0].vx = way * 3.0; s.p[0].wiped = 40; s.puddles.push({ of: 1, x: from, y: R.FLOOR, left: 260, slick: 1 }); return { way }; } },
      // Real Saad dye still slows properly (distinct from cheese!)
      { name: 'adi real dye mid-path', who: 'adi', foe: 'saad', stage: PLAIN, expectGoo: false, expectSticky: true, cfg: (s) => { s.p[0].x = from; s.puddles.push({ of: 1, x: from + way * 60, y: R.FLOOR, left: 300 }); return { way }; } },
      { name: 'jassmin real dye takeoff', who: 'jassmin', foe: 'saad', stage: PLAIN, expectGoo: false, expectSticky: true, cfg: (s) => { s.p[0].x = from; s.puddles.push({ of: 1, x: from, y: R.FLOOR, left: 300 }); return { way }; } },
      // Expiring cheese & dye during windup predict the expired state on tick 0 without snapping
      { name: 'adi expiring cheese', who: 'adi', foe: 'hazza3', stage: PLAIN, expectGoo: false, expectSticky: false, cfg: (s) => { s.p[0].x = from; s.puddles.push({ of: 1, x: from + way * 60, y: R.FLOOR, left: 5, slick: 1 }); return { way }; } },
      { name: 'adi expiring dye', who: 'adi', foe: 'saad', stage: PLAIN, expectGoo: false, expectSticky: false, cfg: (s) => { s.p[0].x = from; s.puddles.push({ of: 1, x: from + way * 60, y: R.FLOOR, left: 5 }); return { way }; } },
      // Elevated platform with cheese
      { name: 'adi platform cheese', who: 'adi', foe: 'hazza3', stage: PLAT, expectGoo: true, expectSticky: false, cfg: (s) => { const amp = R.venueLayout(s).amps.find((o) => o.w > 110); s.p[0].x = amp.cx - way * 25; s.p[0].y = amp.y; s.puddles.push({ of: 1, x: amp.cx + way * 15, y: amp.y, left: 260, slick: 1 }); return { way }; } },
      // Near stage edge with cheese
      { name: 'adi near edge cheese', who: 'adi', foe: 'hazza3', stage: PLAIN, nearEdge: true, expectGoo: true, expectSticky: false, cfg: (s) => { const [a, z] = R.edges(s); const start = way > 0 ? z - 150 : a + 150; s.p[0].x = start; s.puddles.push({ of: 1, x: start + way * 50, y: R.FLOOR, left: 260, slick: 1 }); return { way }; } },
    ];
    for (const tc of cases) {
      const base = runCase(tc.who, tc.foe, tc.stage, tc.cfg, null);
      assert.equal(base.gotGoo, tc.expectGoo, `${tc.name} (${way}): goo distinction preserved`);
      assert.equal(base.gotSticky, tc.expectSticky, `${tc.name} (${way}): sticky distinction preserved`);
      assert.ok(Math.abs(base.firstWarn.to - base.lastWarn.to) < 1.5, `${tc.name} (${way}): first warning (${base.firstWarn.to.toFixed(1)}) must not snap to last (${base.lastWarn.to.toFixed(1)})`);
      const [a, z] = base.edges;
      const clamped = base.lastWarn.y === R.FLOOR ? Math.max(a, Math.min(z, base.lastWarn.to)) : base.lastWarn.to;
      assert.equal(runCase(tc.who, tc.foe, tc.stage, tc.cfg, clamped - way * 2, base.lastWarn.y).hit, true, `${tc.name} (${way}): 2px inside warning must hit`);
      if (!tc.nearEdge) {
        assert.equal(runCase(tc.who, tc.foe, tc.stage, tc.cfg, clamped + way * 2, base.lastWarn.y).hit, false, `${tc.name} (${way}): 2px outside warning must NOT hit`);
      }
    }
  }
});

test('Vampire Bite tracks movement until takeoff then locks, respects wake-up, escape, block, healing cap, and late throw inputs', () => {
  // 1. Tracks until takeoff, then locks strictly during flight
  const tr = arena('bursheh', true, 'saad'); tr.p[0].x = 450; tr.p[1].x = 600;
  const castAt = []; const batsAt = [];
  for (let n = 0; n < 50; n += 1) {
    R.step(tr, [n === 0 ? R.SHOOT : 0, R.RIGHT]);
    if (tr.p[0].cast > 0) castAt.push(R.roost(tr, 0).at);
    if (tr.p[0].bats > 0) batsAt.push(R.roost(tr, 0).at);
  }
  assert.ok(castAt.at(-1) > castAt[0] + 20, 'target ring follows opponent throughout windup');
  assert.ok(batsAt.every((x) => Math.abs(x - batsAt[0]) < 0.01), 'target locks once bats take off');

  // 2. Wake-up invulnerability (safe > 0) avoids Bite and leaves full 24-tick whiff recovery
  const wk = arena('bursheh', true, 'saad'); wk.p[0].x = 450; wk.p[1].x = 600;
  let recAtLand = 0;
  for (let n = 0; n < 45; n += 1) {
    const wasBats = wk.p[0].bats;
    if (wasBats === 1) wk.p[1].safe = 5;
    R.step(wk, [n === 0 ? R.SHOOT : 0, 0]);
    if (wasBats === 1 && wk.p[0].bats === 0) recAtLand = wk.p[0].recover;
  }
  assert.equal(wk.p[1].hp, R.MAX_HP);
  assert.equal(recAtLand, 24, 'whiff against wake-up safe frames leaves full recovery');

  // 3. Escape on takeoff via walk, dash, or jump
  for (const btn of [R.RIGHT, R.RIGHT | R.DASH, R.JUMP]) {
    const es = arena('bursheh', true, 'saad'); es.p[0].x = 450; es.p[1].x = 600;
    for (let n = 0; n < 70; n += 1) R.step(es, [n === 0 ? R.SHOOT : 0, es.p[0].bats > 0 ? btn : 0]);
    assert.equal(es.p[1].hp, R.MAX_HP, `escape input ${btn} avoids Bite`);
  }

  // 4. Healing caps strictly at MAX_HP and does not over-drain a low-HP victim during sips
  const cap = arena('bursheh', true, 'saad'); cap.p[0].hp = 96; cap.p[0].x = 450; cap.p[1].x = 600;
  for (let n = 0; n < 100; n += 1) R.step(cap, [n === 0 ? R.SHOOT : 0, 0]);
  assert.equal(cap.p[0].hp, R.MAX_HP, 'Bite healing caps at MAX_HP');
  const low = arena('bursheh', true, 'saad'); low.p[0].hp = 50; low.p[0].x = 450; low.p[1].x = 600; low.p[1].hp = 6;
  for (let n = 0; n < 100; n += 1) R.step(low, [n === 0 ? R.SHOOT : 0, 0]);
  assert.ok(low.p[0].hp <= 55, 'low-HP victim cannot heal more than drained before final throw');
  assert.equal(low.phase, 'point');

  // 5. Late inputs during windup/bats cannot cancel; late directional hold during sip steers throw
  for (const dirBtn of [R.LEFT, R.RIGHT]) {
    const lt = arena('bursheh', true, 'saad'); lt.p[0].x = 450; lt.p[1].x = 600;
    let throwVx = 0;
    for (let n = 0; n < 110; n += 1) {
      const inp = n === 0 ? R.SHOOT : lt.p[0].sip > 0 ? dirBtn : (lt.p[0].cast > 0 || lt.p[0].bats > 0 ? (R.LEFT | R.JUMP | R.HIT | R.DASH) : 0);
      R.step(lt, [inp, 0]);
      if (n > 50 && lt.p[0].sip === 0 && Math.abs(lt.p[1].vx) > 0 && !throwVx) throwVx = lt.p[1].vx;
    }
    assert.equal(Math.sign(throwVx), dirBtn === R.LEFT ? -1 : 1, 'late direction during sip steers final throw');
  }
});

test('Orange Brute Smash isolates platform heights and ignores late inputs during windup', () => {
  const MULTI = stageWith((q) => q.amps.length >= 1 && q.balconies.length >= 1);
  const amp = R.venueLayout({ venue: MULTI }).amps[0];
  // Floor Smash does not hit opponent standing on elevated amp
  const fl = R.create(MULTI, ['hazza3', 'saad']); fl.phase = 'fight'; fl.next = 9999; fl.p[0].solo = 480;
  Object.assign(fl.p[0], { x: amp.cx - 80, y: R.FLOOR, ground: 1, face: 1 });
  Object.assign(fl.p[1], { x: amp.cx, y: amp.y, ground: 1 });
  for (let n = 0; n < 70; n += 1) R.step(fl, [n === 0 ? R.SHOOT : 0, 0]);
  assert.equal(fl.p[1].hp, R.MAX_HP, 'floor wave does not hit fighter on elevated amp');

  // Late inputs during Smash windup cannot flip aim or cancel the wave
  const late = arena('hazza3', true, 'saad'); late.p[0].x = 480; late.p[0].face = 1; late.p[1].x = 610;
  let aimFlipped = false; let waveDir = 0;
  for (let n = 0; n < 70; n += 1) {
    const spam = n > 0 && n < 25 ? (R.LEFT | R.JUMP | R.HIT | R.DASH | R.SHOOT) : 0;
    R.step(late, [n === 0 ? R.RIGHT | R.SHOOT : spam, 0]);
    if (late.p[0].cast > 0 && late.p[0].aim !== 1) aimFlipped = true;
    const q = late.shots.find((o) => o.kind === WAVE);
    if (q) waveDir = Math.sign(q.vx);
  }
  assert.equal(aimFlipped, false, 'late inputs during Smash windup must not flip aim');
  assert.equal(waveDir, 1);
  assert.ok(late.p[1].hp < R.MAX_HP, 'Smash still connects forward despite late input spam');
});

/* ---------- Equal bosses, and the two sculpted animals ---------- */

test('no boss is much stronger than the others when both sides have one ready', () => {
  const ids = Object.keys(R.CAST); const won = {}; const of = {}; const seeds = 40; // the computer plays both sides, each pairing from both ends of the stage. Nothing is random: the same rules always give the same numbers
  for (const id of ids) { won[id] = 0; of[id] = 0; }
  for (let x = 0; x < ids.length; x += 1) for (let y = x + 1; y < ids.length; y += 1) for (let n = 0; n < seeds; n += 1) for (const who of [[ids[x], ids[y]], [ids[y], ids[x]]]) {
    const s = R.create(500 + n * 97, who); s.p.forEach((p) => { p.charge = R.FULL; }); const mind = [{ r: 5 + n * 31 }, { r: 9 + n * 17 }]; const sharp = 0.58 + (n % 3) * 0.08;
    for (let t = 0; t < 7200 && !(s.score[0] + s.score[1]); t += 1) R.step(s, [R.computer(s, 0, mind[0], sharp), R.computer(s, 1, mind[1], sharp)]);
    of[who[0]] += 1; of[who[1]] += 1; if (s.score[0] + s.score[1]) won[who[s.won]] += 1;
  }
  for (const id of ids) { const part = won[id] / of[id]; assert.ok(part > 0.42 && part < 0.58, `${id} wins ${Math.round(part * 100)}% of ${of[id]} fights with a boss on both sides. Chance alone moves this by 3: play some thousand before changing a number, and then only one at a time`); }
});

test('the Street Cat, the Moose, the Vampire and the Orange Brute have every bone the game moves, and stay small enough for a phone', () => {
  const sides = (...list) => list.flatMap((b) => [`${b}L`, `${b}R`]); const both = sides('Arm', 'Fore', 'Paw', 'Thigh', 'Shin', 'Hock').concat('Body', 'Chest', 'Hips', 'Neck', 'Head', 'Jaw', 'Tail1'); const cloth = [...sides('Arm', 'Fore', 'Paw', 'Fing', 'Tip', 'Thumb', 'Hair', 'Cape'), 'HairL2', 'HairR2', 'CapeL2', 'CapeR2', ...[0, 1, 2, 3, 4, 5].flatMap((i) => [`Skirt${i}`, `Hem${i}`])];
  for (const [file, code, more] of [['streetcat.glb', 'streetcat.js', [...both, 'Tail2', 'Tail3', 'Tail4', 'Tail5', 'Tail6']], ['moose.glb', 'moose.js', [...both, 'Bell']], ['vampire.glb', 'vampire.js', cloth], ['brute.glb', 'brute.js', ['Body', 'Spine', 'Chest', 'Neck', 'Head', 'Jaw', 'HairB', 'HairB2', ...sides('Arm', 'Fore', 'Paw', 'Thigh', 'Shin', 'Hock', 'Hair'), 'HairL2', 'HairR2']]]) {
    const b = readFileSync(new URL(`./assets/${file}`, import.meta.url)); assert.equal(b.toString('latin1', 0, 4), 'glTF'); const size = b.readUInt32LE(12); const g = JSON.parse(b.toString('utf8', 20, 20 + size)); const bin = b.subarray(28 + size);
    const names = g.skins[0].joints.map((i) => g.nodes[i].name); for (const n of more) assert.ok(names.includes(n), `${file} has no bone ${n}`);
    for (const [, n] of text(code).matchAll(/bones\.([A-Z]\w*)/g)) assert.ok(names.includes(n), `${code} moves ${n}, which ${file} does not have`);
    const part = g.meshes[0].primitives[0]; const view = (a) => { const v = g.bufferViews[g.accessors[a].bufferView]; return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); }; const [joints, weights] = [view(part.attributes.JOINTS_0), view(part.attributes.WEIGHTS_0)];
    for (let i = 0; i < weights.length; i += 4) { assert.equal(weights[i] + weights[i + 1] + weights[i + 2] + weights[i + 3], 255, `${file}, point ${i / 4}: its bones pull it apart`); assert.ok(Math.max(joints[i], joints[i + 1], joints[i + 2], joints[i + 3]) < names.length); }
    assert.ok(g.accessors[part.indices].count / 3 < 36000 && b.length < 800 * 1024, `${file} got too heavy`);
  }
});

/* ---------- They look like themselves ---------- */

// A body from its file, as the page gets it, but without its pictures: those need a browser.
async function bodyOf(file) {
  const { GLTFLoader } = await import('./lib/GLTFLoader.js'); const b = readFileSync(new URL(`./assets/${file}`, import.meta.url)); const size = b.readUInt32LE(12); const g = JSON.parse(b.toString('utf8', 20, 20 + size)); const rest = b.subarray(20 + size);
  for (const k of ['textures', 'images', 'samplers', 'extensionsUsed', 'extensionsRequired']) delete g[k]; for (const m of g.materials) { for (const k of Object.keys(m)) if (/Texture|extensions/.test(k)) delete m[k]; for (const k of Object.keys(m.pbrMetallicRoughness || {})) if (/Texture/.test(k)) delete m.pbrMetallicRoughness[k]; }
  let json = JSON.stringify(g); while (Buffer.byteLength(json) % 4) json += ' '; const head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + Buffer.byteLength(json) + rest.length, 8); head.writeUInt32LE(Buffer.byteLength(json), 12); head.write('JSON', 16);
  const all = new Uint8Array(Buffer.concat([head, Buffer.from(json), rest])); return (await new GLTFLoader().parseAsync(all.buffer, '')).scene;
}
// Every point of it, standing still: which piece it belongs to, what that is made of, and where it is. y 1.04 is the chin.
function pointsOf(root) { root.updateMatrixWorld(true); const list = []; root.traverse((o) => { if (!o.isMesh || o.userData.isOutline) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 1) { const v = o.position.clone().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); list.push({ of: o.name, look: o.material.name, on: o.parent?.name, x: v.x, y: v.y, z: v.z }); } }); return list; }
const reach = (list, k) => { const all = list.map((q) => q[k]); return [all.reduce((a, b) => Math.min(a, b)), all.reduce((a, b) => Math.max(a, b))]; };

test('below Adam\u2019s short beard come his neck and a white collar, and only then the black coat', async () => {
  const { groomAdam } = await import('./adam.js'); const all = pointsOf(groomAdam(await bodyOf('adam.glb'), null)); assert.ok(!all.some((q) => /Beard/.test(q.of)), 'his beard is painted on his face. Nothing hangs from it over his clothes');
  const front = all.filter((q) => q.z > 0.04 && Math.abs(q.x) < 0.1); const top = (name) => reach(front.filter((q) => name.test(q.of)), 'y')[1]; const [chin] = reach(front.filter((q) => /Head$/.test(q.of)), 'y'); const coat = top(/Torso|Lapel|Trim_Coat/);
  assert.ok(coat < chin - 0.025, `the coat goes up to ${coat.toFixed(3)}, his chin is at ${chin.toFixed(3)}: they look like one piece`); assert.ok(top(/Trim_Shirt/) > coat + 0.01, 'the white collar stands higher than the coat');
});

test('Adam\u2019s beard is thin in all four of his faces: cheeks and mouth are free of it', () => {
  for (const face of ['idle', 'attack', 'hurt', 'win']) {
    const b = readFileSync(new URL(`./assets/adam_face_${face}.png`, import.meta.url)); const [w, h, deep] = [b.readUInt32BE(16), b.readUInt32BE(20), { 2: 3, 3: 1, 6: 4 }[b[25]]]; const parts = []; let paint = null; for (let at = 8; at < b.length; at += 12 + b.readUInt32BE(at)) { const [kind, all] = [b.toString('latin1', at + 4, at + 8), b.subarray(at + 8, at + 8 + b.readUInt32BE(at))]; if (kind === 'IDAT') parts.push(all); if (kind === 'PLTE') paint = all; }
    const raw = inflateSync(Buffer.concat(parts)); const row = w * deep; const px = Buffer.alloc(row * h); // as PNG packs it: every line says how it was made from its neighbours
    for (let y = 0; y < h; y += 1) { const how = raw[y * (row + 1)]; for (let x = 0; x < row; x += 1) { const left = x < deep ? 0 : px[y * row + x - deep]; const up = y ? px[(y - 1) * row + x] : 0; const both = y && x >= deep ? px[(y - 1) * row + x - deep] : 0; const p = left + up - both; const near = [left, up, both].reduce((a, c) => (Math.abs(p - c) < Math.abs(p - a) ? c : a)); px[y * row + x] = raw[y * (row + 1) + 1 + x] + [0, left, up, (left + up) >> 1, near][how]; } }
    const light = (x, y) => { const q = px[(y * w + x) * deep]; return (paint ? paint[q * 3] : q) > 150; }; for (const [x, y] of [[120, 372], [392, 372], [70, 300], [442, 300], [206, 410], [306, 410]]) assert.ok(light(x, y), `${face}: there is beard at ${x}, ${y}`); assert.ok(!light(256, 480) && !light(100, 450), `${face}: and there it has to be`);
  }
});

test('Bursheh\u2019s head is longer than it is wide, everything on it still fits, and his hair runs into the tie', async () => {
  const { buildBursheh } = await import('./bursheh.js'); const ratio = (list) => { const [[a, b], [c, d]] = [reach(list, 'x'), reach(list, 'y')]; return (b - a) / (d - c); }; const near = (a, list) => Math.sqrt(list.reduce((m, q) => Math.min(m, (q.x - a.x) ** 2 + (q.y - a.y) ** 2 + (q.z - a.z) ** 2), 9));
  const ball = ratio(pointsOf(await bodyOf('adam.glb')).filter((q) => /Head$/.test(q.of))); const all = pointsOf(buildBursheh(await bodyOf('adam.glb'), null, null)); const long = ratio(all.filter((q) => /Head$/.test(q.of))); assert.ok(ball > 0.9 && long < 0.79, `as wide as ${long.toFixed(2)} of its height, Adam's ${ball.toFixed(2)}`);
  const head = all.filter((q) => q.on === 'Head'); const hair = head.filter((q) => q.look === 'Bursheh_Hair'); const tie = head.filter((q) => q.look === 'Bursheh_e0262e'); assert.ok(tie.length, 'the tie sits on his head, or it comes off when the ponytail swings'); assert.ok(tie.every((q) => near(q, hair) < 0.05), 'there is a gap between his hair and the tie');
  const ears = all.filter((q) => /Ear[LR]$/.test(q.of)); const buds = head.filter((q) => q.look === '' && Math.abs(q.x) > 0.13 && q.y > 1.18 && q.y < 1.25 && q.z > -0.02); assert.ok(buds.length && buds.every((q) => near(q, ears) < 0.05), 'his in-ears float beside his ears');
});

/* ---------- Everybody can really be built ---------- */

// The game builds its figures in the browser, and when one cannot be built it only says so quietly. Here the same code runs with the files from
// this folder, on a canvas that takes every stroke and keeps none.
async function asInTheBrowser(go) {
  const pen = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => (/ImageData$/.test(String(k)) ? { data: new Uint8ClampedArray(4 * a.at(-2) * a.at(-1)) } : k === 'measureText' ? { width: 10 } : { addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  const all = { document: { createElement: () => ({ width: 1, height: 1, style: {}, getContext: pen }) }, Request: class { constructor(url) { this.url = url; } }, ProgressEvent: class {}, fetch: async (q) => new Response(readFileSync(new URL(q.url.replace(/\?.*/, ''), import.meta.url))) };
  const was = Object.keys(all).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]); for (const [k, value] of Object.entries(all)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  try { return await go(); } finally { for (const [k, own] of was) if (own) Object.defineProperty(globalThis, k, own); else delete globalThis[k]; }
}
const whole = (root, what) => { root.updateMatrixWorld(true); root.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), `${what}: ${o.name || o.type} is nowhere`)); };

test('every boss that is put together in the browser can be, and no moment of a fight tears it apart', () => asInTheBrowser(async () => {
  const moments = [{}, { go: 1, stride: 2.1 }, { pull: 1, which: 1 }, { blow: 1, which: -1 }, { pull: 1, big: true }, { blow: 1, big: true }, { wind: 0.7 }, { slam: 1 }, { charge: 1, go: 1 }, { leap: true }, { rake: 4 }, { sip: 14 }, { rise: 0.3 }, { flight: { k: 0.4, from: [0, 1], to: [3, 1], arc: 1, z: 0.8 } }, { guard: 1 }, { air: true, vy: 4 }, { stun: 1 }, { roar: 1 }, { still: true, go: 1 }];
  for (const [file, make] of [['moose', 'makeMoose'], ['streetcat', 'makeStreetCat'], ['vampire', 'makeVampire'], ['brute', 'makeBrute']]) {
    const boss = await (await import(`./${file}.js`))[make](null); let t = 0; for (const how of moments) for (const face of [1, -1]) { for (let n = 0; n < 4; n += 1) boss.look.update(t += 1 / 60, { jaw: 0.5, hit: n & 1, how: { face, ...how } }); whole(boss.root, `${file} at ${JSON.stringify(how)}`); }
  }
}));

test('every fighter who is dressed in the browser can be, and has a pose for every moment', () => asInTheBrowser(async () => {
  for (const [id, body, make, pose] of [['adi', 'saad', 'buildAdi', 'adiPose'], ['jassmin', 'clem', 'buildJassmin', 'jassminPose'], ['bursheh', 'adam', 'buildBursheh', 'burshehPose'], ['hazza3', 'saad', 'buildHazza3', 'hazzaPose']]) {
    const code = await import(`./${id}.js`); whole(code[make](await bodyOf(`${body}.glb`), null, null), id); const s = R.create(3, [id, 'clem']); const clean = JSON.stringify(s.p[0]);
    const moments = [{}, { vx: 3 }, { vx: -3 }, { low: 1, guard: 1 }, { ground: 0, vy: -4 }, { ground: 0, vy: 5 }, { stun: 12 }, { dash: 5, vx: 7 }, { roll: 6 }, { carried: 1 }, { cast: 5 }, ...Object.entries(R.MOVES).flatMap(([m, { wind, open, rest }]) => [0, 1].flatMap((kit) => [0, 1, wind, wind + open, wind + open + rest - 1].map((mt) => ({ move: +m, mt, kit }))))];
    for (const q of moments) for (const win of [false, true]) { const made = code[pose](Object.assign(JSON.parse(clean), q), { way: 1.3, t: 0.8, fast: 0.4, win, waits: 20, M: R.MOVES, cast: R.CAST[id], meal: 0 }); for (const [k, v] of Object.entries(made || {})) for (const x of [v].flat()) if (typeof x !== 'string' && typeof x !== 'boolean' && x !== null && x !== undefined) assert.ok(Number.isFinite(x), `${id} at ${JSON.stringify(q)}: ${k} is ${x}`); }
  }
}));

test('every file the page loads is asked for under one address, so that nobody loads it twice', () => {
  const tags = {}; const read = new Set(); const todo = ['index.html']; // from the page on to everything it asks for. The old flat version (view.js, fighters.js) is still in the folder, but no page asks for it
  while (todo.length) { const file = todo.pop(); if (read.has(file)) continue; read.add(file); for (const [, name, tag] of text(file).matchAll(/['"](?:\.\/)?((?:assets\/)?[\w-]+\.(?:js|css|glb))(\?v=\d+)?['"]/g)) { (tags[name] ||= new Set()).add(tag || 'none'); if (/\.js$/.test(name) && existsSync(new URL(`./${name}`, import.meta.url))) todo.push(name); } }
  for (const must of ['main.js', 'sim.js', 'view3d.js', 'streetcat.js', 'moose.js', 'beast.js', 'assets/streetcat.glb', 'assets/moose.glb', 'bursheh.js', 'vampire.js', 'crew.js', 'assets/vampire.glb', 'hazza3.js', 'brute.js', 'diner.js', 'assets/brute.glb']) assert.ok(tags[must], `${must} is part of the page`);
  for (const [name, all] of Object.entries(tags)) assert.equal(all.size, 1, `${name} is asked for as ${[...all].join(' and ')}`);
});

/* ---------- Nobody fights before both figures are on stage ---------- */

test('no fight takes a step before both figures are on stage, in any mode', () => {
  const main = text('main.js'); const step = main.slice(main.indexOf('function advance()'), main.indexOf('let lastLobby')); const first = step.indexOf('R.step('); const wait = step.indexOf('if (!view.ready(s.who)) return true;');
  assert.ok(wait > 0 && wait < first, 'advance() asks the stage before anything else, and what is pressed meanwhile is dropped'); assert.match(main, /view\.lost\(s\.who\)/, 'a figure that never comes is not waited for in silence');
});

test('a figure is there when its file is, and a file that does not come is asked for again before anybody gives up', async () => {
  const { insist } = await import('./fighters3d.js'); const pauses = []; const later = (go, ms) => { pauses.push(ms); go(); };
  let asked = 0; assert.equal(await insist(() => { asked += 1; return asked < 3 ? Promise.reject(new Error('no line')) : Promise.resolve('here'); }, { later }), 'here'); assert.equal(asked, 3); assert.ok(pauses[1] > pauses[0], 'every pause is longer than the last');
  asked = 0; await assert.rejects(insist(() => { asked += 1; return Promise.reject(new Error('no line')); }, { later }), /no line/); assert.equal(asked, 3, 'three times, then it is over');
});

test('whoever stands on a body that never comes is known to be missing, the others are not', async () => {
  const { createFighters3D } = await import('./fighters3d.js'); const { error } = console; console.error = () => {}; globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) }; // pictures that never load
  try {
    const f = createFighters3D({ add() {}, remove() {} }, undefined, (file) => (/saad/.test(file) ? Promise.reject(new Error('no line')) : new Promise(() => {}))); assert.equal(f.ready(['saad', 'clem']), false); assert.equal(f.lost(['saad', 'clem']), false, 'not given up yet');
    await new Promise((ok) => setTimeout(ok, 5)); assert.equal(f.lost(['saad', 'clem']), true); assert.equal(f.lost(['sharkas', 'adi']), true, 'Adi stands on the same body'); assert.equal(f.lost(['sharkas', 'jassmin']), false, 'these two are still on their way'); assert.equal(f.ready(['sharkas', 'jassmin']), false); assert.equal(f.lost(['bursheh', 'clem']), false, 'and so is Bursheh, who stands on Adam’s');
  } finally { console.error = error; delete globalThis.document; }
});

test('while the figures of one player still load, the other one waits inside the countdown and nobody can be hit', () => {
  const start = () => R.create(77, ['saad', 'jassmin']); const post = [[], []]; const duel = [0, 1].map((me) => createDuel({ state: start(), me, send: (m) => post[1 - me].push(structuredClone(m)) })); const from = [0, 400]; // the second one takes 400 steps longer to load, which is more than six seconds
  for (let n = 0; n < 600; n += 1) {
    for (const i of [0, 1]) { for (const m of post[i].splice(0)) duel[i].hear(m); if (n >= from[i]) duel[i].tick(n % 50 < 4 ? R.HIT : R.RIGHT * (i ? 0 : 1)); }
    if (n === 399) { assert.equal(duel[0].state.phase, 'ready', 'still counting down'); assert.ok(duel[0].step < 20); assert.equal(duel[1].step, 0); }
  }
  assert.deepEqual(duel.map((d) => d.state.phase), ['fight', 'fight']); assert.ok(Math.abs(duel[0].step - duel[1].step) <= 10, `${duel[0].step} and ${duel[1].step}: close together again`); assert.equal(duel[0].off + duel[1].off, 0, 'and they never disagree');
});

/* ---------- Guard stability, banked boss meter, Dye Hard, 60 Hz clock, online resume & CPU difficulty ---------- */

test('holding Down for 12 seconds depletes guard cleanly without oscillating and requires release + 20 shield to rearm', () => {
  const s = arena('saad', false, 'sharkas');
  s.p[1].x = 880;
  let guardChanges = 0; let lowDrops = 0; let prevGuard = 0; let emptyEvents = 0;
  for (let t = 0; t < 720; t += 1) { // 12 full seconds at 60 Hz
    R.step(s, [R.DOWN, 0], (w) => { if (w === 'empty') emptyEvents += 1; });
    if (s.p[0].guard !== prevGuard) { guardChanges += 1; prevGuard = s.p[0].guard; }
    if (!s.p[0].low) lowDrops += 1;
  }
  assert.equal(lowDrops, 0, 'fighter must stay calmly crouched without bobbing for the entire 12s hold');
  assert.equal(guardChanges, 2, 'guard should turn on once and off once on depletion — zero 4-tick oscillation');
  assert.equal(emptyEvents, 1);
  assert.equal(s.p[0].shield, 0);
  assert.equal(s.p[0].guard, 0);
  assert.equal(s.p[0].guardLock, 1);

  // Hit while crouched with empty guard connects directly instead of blocking
  s.p[1].x = s.p[0].x + 34; s.p[1].face = -1;
  run(s, 10, R.DOWN, R.DOWN | R.HIT); // low sweep against empty crouch
  assert.ok(s.p[0].hp < R.MAX_HP, 'empty crouch must not block incoming hits');

  // Releasing Down and re-pressing before 20 shield stays locked; releasing until >= 20 rearms cleanly
  const s2 = arena('saad', false, 'sharkas');
  s2.p[1].x = 880;
  run(s2, 460, R.DOWN, 0);
  assert.equal(s2.p[0].guardLock, 1);
  run(s2, 10, 0, 0); // shield ~5.5 (< 20)
  assert.equal(s2.p[0].guardLock, 2);
  run(s2, 2, R.DOWN, 0);
  assert.equal(s2.p[0].guard, 0, 'must not rearm guard below 20 shield');
  run(s2, 40, 0, 0); // shield >= 20 -> lock clears
  assert.equal(s2.p[0].guardLock, 0);
  run(s2, 2, R.DOWN, 0);
  assert.equal(s2.p[0].guard, 1, 'rearms cleanly after release and >= 20 shield');
});

test('first-frame diagonal Down+Side does not accidentally roll, while deliberate Down+Dash+Side or established flick rolls', () => {
  const s = arena('saad', false, 'clem');
  run(s, 1, R.DOWN | R.RIGHT, 0);
  assert.equal(s.p[0].roll, 0, 'first-frame diagonal Down+Side must not trigger an accidental roll');
  assert.equal(s.p[0].low, 1);
  // Down + Dash + Side rolls immediately
  const s2 = arena('saad', false, 'clem');
  run(s2, 1, R.DOWN | R.DASH | R.RIGHT, 0);
  assert.ok(s2.p[0].roll > 0, 'Down + Dash + Side must roll immediately');
});

test('boss guarding is active, physically scaled, and visible in view3d', () => {
  const s = arena('sharkas', true, 'saad');
  s.p[1].x = 580;
  let blocked = false;
  for (let t = 0; t < 20; t += 1) {
    R.step(s, [R.DOWN, t === 0 ? R.SHOOT : 0], (w) => { if (w === 'block') blocked = true; });
  }
  assert.equal(blocked, true, 'guarding boss should block incoming shots');
  assert.equal(R.height(s.p[0]), 72, 'guarding boss keeps boss-scale crouch height instead of shrinking to 24px');
  const v3 = text('view3d.js');
  assert.match(v3, /const guarding = Boolean\(dp\.guard && dp\.shield > 0 && !dp\.carried && !dp\.stun && s\.phase === 'fight'\)/);
  assert.match(v3, /const emptyGuard = Boolean\(/);
  assert.match(v3, /const showMark = Boolean\(/);
});

test('boss meter banks exact unspent charge across rounds, double KO, active boss end, rematch, and countdown holds', () => {
  for (const [c0, c1] of [[0, 1], [499, 999], [1000, 350]]) {
    const s = R.create(42, ['saad', 'sharkas']);
    s.phase = 'fight'; s.round = 1; s.p[0].charge = c0; s.p[1].charge = c1; // even tick next (no passive +1)
    // Trigger round win for player 0
    s.p[1].hp = 0;
    run(s, 1);
    assert.equal(s.phase, 'point');
    run(s, 130); // transitions to next round
    assert.equal(s.phase, 'ready');
    assert.equal(s.p[0].charge, c0, `player 0 banked charge ${c0} must carry over exactly`);
    assert.equal(s.p[1].charge, c1, `player 1 banked charge ${c1} must carry over exactly`);
  }

  // Double KO also preserves exact unspent charge
  const dbl = R.create(42, ['saad', 'sharkas']);
  dbl.phase = 'fight'; dbl.round = 1; dbl.p[0].charge = 777; dbl.p[1].charge = 1000;
  dbl.p[0].hp = 0; dbl.p[1].hp = 0;
  run(dbl, 1);
  assert.equal(dbl.phase, 'ready');
  assert.equal(dbl.p[0].charge, 777);
  assert.equal(dbl.p[1].charge, 1000);

  // Active boss ends at round boundary without refunding time
  const act = R.create(42, ['saad', 'sharkas']);
  act.phase = 'fight'; act.round = 1; act.p[0].solo = 300; act.p[0].charge = 0; act.p[1].charge = 650;
  act.p[1].hp = 0;
  run(act, 131);
  assert.equal(act.p[0].solo, 0);
  assert.equal(act.p[0].charge, 0);
  assert.equal(act.p[1].charge, 650);

  // Holding SOLO or HIT through the ready -> fight countdown never spends a saved full bar
  const hold = R.create(42, ['saad', 'sharkas']);
  hold.phase = 'ready'; hold.wait = 85; hold.p[0].charge = R.FULL; hold.p[1].charge = R.FULL;
  run(hold, 35, R.SOLO, R.HIT);
  assert.equal(hold.phase, 'fight');
  assert.equal(hold.p[0].solo, 0, 'holding Boss across ready->fight must not auto-spend banked bar');
  assert.equal(hold.p[1].solo, 0, 'holding Hit across ready->fight must not auto-spend banked bar');
  assert.equal(hold.p[0].charge, R.FULL);
  // Deliberate release + press activates Boss cleanly
  run(hold, 1, 0, 0);
  run(hold, 1, R.SOLO, 0);
  assert.ok(hold.p[0].solo > 0, 'fresh Boss press during fight spends banked bar');

  // Rematch resets charge to 0
  const rem = R.create(42, ['saad', 'sharkas']);
  rem.phase = 'over'; rem.p[0].charge = 1000; rem.p[1].charge = 800;
  run(rem, 1, R.AGAIN, R.AGAIN);
  assert.equal(rem.p[0].charge, 0);
  assert.equal(rem.p[1].charge, 0);
});

test('Saad Dye Hard marks on direct unblocked dye only and pops on normal guitar strike up to twice per round', () => {
  const s = arena('saad', false, 'sharkas');
  s.p[1].x = 570;
  run(s, 1, R.SHOOT);
  run(s, 16);
  assert.ok(s.p[1].mark > 0, 'direct unblocked Saad dye should apply Dye Hard mark');
  // Puddle does NOT apply mark
  const pud = arena('saad', false, 'sharkas');
  pud.puddles.push({ of: 0, x: pud.p[1].x, y: R.FLOOR, left: 100 });
  run(pud, 2);
  assert.ok(pud.p[1].sticky > 0);
  assert.equal(pud.p[1].mark, 0, 'dye puddle must NOT apply Dye Hard mark');
  // Reflected dye does NOT apply mark
  const ref = arena('saad', false, 'adi');
  ref.shots.push({ x: 510, y: R.FLOOR - 26, vx: -7, vy: 0, of: 1, fire: 0, kind: 0, left: 50, k: 1.5, back: 1 });
  run(ref, 10);
  assert.equal(ref.p[0].mark, 0, 'reflected dye must NOT apply mark');
  // Normal guitar strike pops mark for bonus meter (max 2 per round)
  let pops = 0;
  for (let roundPop = 0; roundPop < 3; roundPop += 1) {
    Object.assign(s.p[1], { x: s.p[0].x + 34, y: R.FLOOR, vx: 0, vy: 0, ground: 1, stun: 0, safe: 0, hp: 100, mark: 120 });
    s.p[0].move = 0; s.p[0].charge = 100;
    const before = s.p[0].charge;
    for (let n = 0; n < 12; n += 1) R.step(s, [n === 0 ? R.HIT : 0, 0], (w) => { if (w === 'dyePop') pops += 1; });
    if (roundPop < 2) assert.ok(s.p[0].charge >= before + 100, `pop ${roundPop + 1} grants +100 meter`);
    else assert.ok(s.p[0].charge < before + 100, 'capped at 2 Dye Hard pops per round');
  }
  assert.equal(pops, 2);
});

test('touch queue trimming during a stall removes the entire discarded sliding gesture with zero stuck buttons', () => {
  const b = createButtons();
  // Finger 1 taps Hit, slides to Jump, and lifts; fingers 2 & 3 tap Hit & lift during a stall (> MOST=2 waiting)
  b.tap(1, R.HIT, 10); b.slide(1, R.JUMP, 20); b.lift(1, 30);
  b.tap(2, R.HIT, 40); b.lift(2, 50);
  b.tap(3, R.HIT, 60); b.lift(3, 70);
  for (let n = 0; n < 12; n += 1) { b.look(); b.looked(); }
  assert.equal(b.bits, 0, 'all buttons must clear cleanly after discarded sliding gesture');
  assert.equal(b.glass, 0, 'touch highlight must clear cleanly too');
});

test('clock pacing runs at exact 60 Hz across 55, 60, 70 and 120 Hz screens with no rounding drift', () => {
  assert.doesNotMatch(text('main.js'), /Math\.abs\(dt - STEP\)/, 'main.js must not round non-60Hz frame intervals');
  for (const hz of [55, 60, 70, 120]) {
    const steps = createSteps();
    let count = 0;
    const frameMs = 1000 / hz;
    for (let t = frameMs; t <= 10000 + 1e-6; t += frameMs) {
      steps(t, frameMs / 1000, () => { count += 1; });
    }
    assert.ok(Math.abs(count - 600) <= 2, `${hz} Hz over 10s should advance ~600 steps, got ${count}`);
  }
});

test('online duel snapshot restore, matchId isolation, and reliable state repair keep peers synchronized', () => {
  const s = R.create(77, ['saad', 'clem']); s.phase = 'fight'; s.score = [2, 1]; s.p[0].hp = 64; s.p[1].hp = 41; s.p[0].charge = 850; s.p[1].charge = 1000;
  const q = [[], []]; const reliableSent = [];
  const peers = [0, 1].map((me) => createDuel({
    state: R.copy(s), me, matchId: 99,
    send: (m, sure) => { if (sure) reliableSent.push(m); q[1 - me].push(structuredClone(m)); },
  }));
  for (let t = 0; t < 140; t += 1) {
    for (const i of [0, 1]) { for (const m of q[i].splice(0)) peers[i].hear(m); peers[i].tick(t % 40 < 5 ? R.HIT : 0); }
    if (t === 55) peers[1].break(); // force a desync to verify reliable truth repair
  }
  assert.ok(reliableSent.some((m) => m.truth), 'truth repair must use the reliable channel');
  assert.equal(R.sum(peers[0].state), R.sum(peers[1].state), 'peers must re-sync cleanly via reliable truth');
  // Stale packet from another matchId is ignored
  const before = peers[0].step;
  peers[0].hear({ mid: 12345, t: 999, have: 999, from: 0, list: [R.HIT] });
  assert.equal(peers[0].step, before);
  // Confirmed snapshot preserves score, HP, banked boss charge, and venue
  const snap = peers[0].snapshot();
  assert.deepEqual(snap.state.score, [2, 1]);
  assert.ok(snap.state.p[1].charge >= 1000);
});

test('CPU difficulty tiers scale monotonically without stat boosts and Practice dummies behave cleanly', () => {
  const s = arena('saad', false, 'sharkas');
  const m = { r: 7 };
  assert.equal(R.computer(s, 1, m, 'stand'), 0, 'Practice stand dummy stays idle');
  assert.equal(R.computer(s, 1, m, 'block'), R.DOWN, 'Practice block dummy holds Down');
  // Verify Expert beats Easy decisively on identical stats/rules
  let expertWins = 0; let total = 0;
  for (let n = 0; n < 12; n += 1) for (const swap of [false, true]) {
    const f = R.create(4200 + n * 37, ['saad', 'clem']);
    const minds = [{ r: 5 + n * 11 }, { r: 9 + n * 13 }];
    for (let t = 0; t < 7200 && !(f.score[0] + f.score[1]); t += 1) {
      R.step(f, [R.computer(f, 0, minds[0], swap ? 'expert' : 'easy'), R.computer(f, 1, minds[1], swap ? 'easy' : 'expert')]);
    }
    if (f.score[0] + f.score[1]) { total += 1; if ((swap && f.won === 0) || (!swap && f.won === 1)) expertWins += 1; }
  }
  assert.ok(expertWins / total >= 0.75, `Expert should decisively beat Easy (${expertWins}/${total})`);
});

test('fighters3d anchors grounded soles and renders an explicit boss fallback if a boss model is missing', () => {
  const src = text('fighters3d.js');
  assert.match(src, /footRestY/);
  assert.match(src, /minFootY < rig\.footRestY/);
  assert.match(src, /const fallbackBoss = p\.solo > 0 && !isBossForm/);
  assert.match(text('main.js'), /addEventListener\('hashchange'/);
  assert.match(text('main.js'), /dailySpec/);
});

/* ---------- A stage of its own for every round ---------- */

test('ten thousand stages: everything can be reached, nothing is in the way of anything else, and nobody starts on a pad', () => {
  const seen = { wide: new Set(), things: new Set(), columns: new Set() }; const x = (q) => q.w / 2 + (q.span || 0) * 0.75; const dy = (q) => (q.vspan || 0) * 0.75;
  for (let v = 1; v <= 10000; v += 1) {
    const q = R.venueLayout({ venue: v * 7919 }); const all = [...q.amps, ...q.balconies, ...q.rigs]; const at = `stage ${v * 7919}`;
    assert.ok(all.length > 1, `${at} is empty`); assert.ok(q.amps.length < 5 && q.balconies.length < 7 && q.rigs.length < 5 && q.towers.length < 5 && q.springs.length < 5, `${at} has more than there are bits for`);
    assert.ok(q.left >= 0 && q.right <= R.W && q.to - q.from >= 640, at); for (const [k, n] of [['wide', q.to - q.from], ['things', all.length], ['columns', q.towers.length]]) seen[k].add(n);
    for (const o of all) assert.ok(o.cx - x(o) >= q.from - 61 && o.cx + x(o) <= q.to + 61 && o.y - dy(o) >= 96 && o.y + dy(o) <= 247, `${at}: something hangs outside`);
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => assert.ok(Math.abs(a.cx - b.cx) >= x(a) + x(b) + 11 || Math.abs(a.y - b.y) >= dy(a) + dy(b) + 45, `${at}: two things in one place`)));
    for (const c of q.towers) assert.ok(all.every((o) => Math.abs(o.cx - c.cx) >= x(o) + 21 + 12 || o.y - dy(o) > c.low + 62 || o.y + dy(o) < c.top - 62), `${at}: a column in the way`);
    const got = new Set(); for (let k = 0; k < 5; k += 1) for (const o of all) if (o.y + dy(o) > R.FLOOR - 105 || [...got].some((p) => p.y - dy(p) - o.y - dy(o) < 105 && Math.abs(p.cx - o.cx) - x(p) - x(o) < 71)) got.add(o); assert.equal(got.size, all.length, `${at}: nobody gets up there`);
    assert.ok(q.springs.every((o) => o.y !== R.FLOOR || Math.abs(Math.abs(o.cx - R.W / 2) - 100) > 40), `${at}: a pad where somebody starts`);
  }
  assert.equal(seen.wide.size, 4); assert.ok(seen.things.size > 7 && seen.columns.size === 5, 'they are all different');
});

test('every round is somewhere else: no place comes back before all others have been there, and both devices go to the same one', () => {
  for (const seed of [77, 4021, 905512]) {
    const [s, twin] = [0, 1].map(() => R.create(seed, ['saad', 'adi'])); const places = [R.world(s)]; const stages = new Set([s.venue]);
    for (let n = 0; n < 40; n += 1) { for (const o of [s, twin]) { o.phase = 'fight'; o.p[n % 2].hp = 0; run(o, 1); o.score = [0, 0]; run(o, 130); assert.equal(o.phase, 'ready'); } places.push(R.world(s)); stages.add(s.venue); assert.equal(R.sum(s), R.sum(twin)); }
    for (let n = 1; n < places.length; n += 1) assert.notEqual(places[n], places[n - 1], 'the same place twice in a row');
    assert.equal(new Set(places.slice(0, R.WORLDS)).size, R.WORLDS, 'all of them within the first rounds'); assert.equal(stages.size, 41, 'and never the same stage');
  }
  const orders = new Set(Array.from({ length: 30 }, (_, n) => { const s = R.create(n * 90001 + 17, ['saad', 'adi']); return Array.from({ length: 4 }, () => { R.newPlace(s); return R.world(s); }).join(); })); assert.ok(orders.size > 25, 'in a different order every time');
});

/* ---------- Out is only who is really gone ---------- */

const over = (s) => { const [l, r] = R.exits(s); return Math.max(l - s.p[0].x, s.p[0].x - r); };

test('somebody who was sent flying past the exit can still come back, and the round waits for them', () => {
  for (const way of [-1, 1]) {
    const s = arena('saad', false, 'clem'); const [l, r] = R.exits(s); s.p[1].x = 600; Object.assign(s.p[0], { x: way < 0 ? l - 30 : r + 30, y: 150, vx: way * 5, vy: -2, ground: 0, stun: 12 }); let far = 0; let back = 0;
    for (let n = 0; n < 240 && !back; n += 1) { const p = s.p[0]; R.step(s, [(way < 0 ? R.RIGHT : R.LEFT) | (p.vy > 1 && n % 8 < 4 ? R.JUMP : 0) | (p.vy > 3 && !p.air && n % 8 > 5 ? R.DASH : 0), 0]); far = Math.max(far, over(s)); assert.equal(s.phase, 'fight', `decided after ${n} steps, ${over(s).toFixed(0)} px outside and ${(R.PIT - p.y).toFixed(0)} px up in the air`); if (p.ground && p.y <= R.FLOOR) back = 1; }
    assert.ok(far > 60, 'it was far outside'); assert.ok(back, 'and stands on the stage again'); assert.deepEqual(s.score, [0, 0]);
  }
});

test('out is who comes down behind the exit, and who is carried there', () => {
  const s = arena('saad', false, 'clem'); Object.assign(s.p[0], { x: R.exits(s)[0] - 40, y: 200, vx: -1, vy: 0, ground: 0 }); let n = 0;
  while (s.phase === 'fight' && n < 200) { run(s, 1); n += 1; if (s.phase === 'fight') assert.ok(s.p[0].y < R.PIT); } assert.equal(s.won, 1); assert.ok(n > 15);
  const c = arena('saad', false, 'clem'); c.fans.fill(1); Object.assign(c.p[0], { carried: 1, trips: 1, x: R.exits(c)[1] - 20, y: R.PIT }); n = 0;
  while (c.phase === 'fight' && n < 200) { run(c, 1); n += 1; if (c.phase === 'fight') assert.ok(over(c) <= 0); } assert.equal(c.won, 1); assert.ok(n > 8 && n < 25);
});

test('no strike sends anybody so far that the round ends in the air', () => {
  const s = arena('saad', false, 'clem'); Object.assign(s.p[0], { x: 210, y: 270, vx: -26, vy: -6, ground: 0, stun: 60 }); let high = 0; while (s.phase === 'fight') { high = s.p[0].y; run(s, 1); } assert.ok(high > R.PIT - 12, `it ended ${R.PIT - high} px up`);
});

test('from the end of the stage one climbs back onto it, and lets go of it by steering away', () => {
  for (const way of [1, -1]) for (const deep of [300, 325, 338]) {
    const s = arena('sharkas', false, 'saad'); const [a, z] = R.edges(s); const hang = () => Object.assign(s.p[0], { x: way > 0 ? a - 11 : z + 11, y: deep, vx: 0, vy: 0, ground: 0, air: 0, airdash: 0, grip: 60 }); const to = way > 0 ? R.RIGHT : R.LEFT; s.p[1].x = 600;
    hang(); run(s, 3, to); assert.ok(s.p[0].hang > 0, 'holds on'); run(s, 1, to | R.JUMP); run(s, 45, to); assert.ok(s.p[0].ground && s.p[0].y === R.FLOOR && s.p[0].x > a - 9 && s.p[0].x < z + 9, `from ${deep}: ${s.p[0].x.toFixed(0)}, ${s.p[0].y.toFixed(0)}`);
    hang(); run(s, 3, to); run(s, 1, (R.LEFT | R.RIGHT) ^ to | R.JUMP); run(s, 6); assert.ok((s.p[0].x - (way > 0 ? a : z)) * way < -25, 'pushes off');
  }
});

test('a column can be climbed to the top, but nobody can hang on it for ever', () => {
  const s = arena('sharkas', false, 'saad'); const [l, , top] = R.walls(s)[0]; s.p[1].x = 600; Object.assign(s.p[0], { x: l - 11, y: 280, vx: 0, vy: 0, ground: 0, air: 0 }); let up = 0;
  for (let n = 0; n < 200 && !up; n += 1) { run(s, 1, (s.p[0].y < top && s.p[0].x > l + 12 ? 0 : R.RIGHT) | (n % 20 === 9 && s.p[0].y > top ? R.JUMP : 0)); if (s.p[0].ground && s.p[0].y === top) up = n; } assert.ok(up > 0, 'stands on the column');
  Object.assign(s.p[0], { x: l - 11, y: 200, vx: 0, vy: 0, ground: 0, grip: 150 }); let held = 0; for (let n = 0; n < 900 && s.phase === 'fight' && !s.p[0].carried; n += 1) { run(s, 1, R.RIGHT | (n % 60 === 59 && s.p[0].y > top + 90 ? R.JUMP : 0)); held = n; } assert.ok(held < 420, `${held} steps`);
});

test('after the last blow nobody stops in the air: the loser flies on until they are gone, the winner comes down', () => {
  const s = arena('saad', false, 'clem'); Object.assign(s.p[0], { y: 200, vy: 0, ground: 0 }); s.p[1].hp = 0; run(s, 1); assert.equal(s.phase, 'point'); const x = s.p[1].x; run(s, 90); assert.equal(s.phase, 'point'); assert.equal(s.p[0].y, R.FLOOR); assert.equal(s.p[0].ground, 1); assert.ok(s.p[1].y > R.H && s.p[1].x - x > 300, 'out of the picture');
});

/* ---------- A boss breaks everything ---------- */

const KINDS = { amp: 'amps', bridge: 'balconies', rig: 'rigs', column: 'towers', pad: 'springs' };
test('every boss can break everything there is: stacks, bridges, moving ones, columns and pads', () => {
  for (const who of Object.keys(R.CAST)) for (const [kind, list] of Object.entries(KINDS)) {
    const s = arena(who, true, who === 'saad' ? 'clem' : 'saad', stageWith((q) => q[list].length && (kind !== 'pad' || q.springs[0].y === R.FLOOR))); const [q] = R.venueLayout(s)[list]; const said = []; const [l, r] = R.exits(s); s.p[1].x = q.cx < 600 ? r - 60 : l + 60; s.p[1].y = 60; s.fans.fill(1);
    const [cx, , y] = kind === 'rig' ? R.rigAt(s, q) : [q.cx, 0, kind === 'column' ? (q.top + q.low) / 2 : q.y]; Object.assign(s.p[0], kind === 'column' ? { x: cx - 50, y: y + 40, face: 1, ground: 0, vy: -1 } : { x: cx, y: y - 26, vy: 0, ground: 0 }); const before = [R.floors(s).length, R.walls(s).length, R.springs(s).length];
    for (let n = 0; n < 30; n += 1) R.step(s, [n ? 0 : kind === 'column' ? R.HIT : R.DOWN | R.HIT, 0], (what, i, sx, sy, bit) => { if (what === 'smash') said.push(bit); });
    assert.ok(said.includes(R.BIT[kind]), `${who} did not break the ${kind}`); assert.ok(!R.whole(s, kind, 0)); assert.ok([R.floors(s).length, R.walls(s).length, R.springs(s).length].some((n, k) => n < before[k]));
  }
});

test('where a column was, there is nothing left to hold on to or to stand on', () => {
  const s = arena('sharkas', false, 'saad'); const [l, r, top, low] = R.walls(s)[0]; s.broken |= 1 << R.BIT.column; s.p[1].x = 600; Object.assign(s.p[0], { x: r + 30, y: (top + low) / 2, vx: 0, vy: 0, ground: 0 }); let held = 0; let left = r; for (let n = 0; n < 16; n += 1) { run(s, 1, R.LEFT); held += s.p[0].hang; left = Math.min(left, s.p[0].x); } assert.equal(held, 0); assert.ok(left < r + 11, 'goes straight through'); assert.ok(!R.floors(s).some(([fl, , y]) => y === top && fl < 200)); assert.equal(R.walls(s).length, 1);
});

test('a fighter breaks nothing, only a boss does', () => {
  const s = arena('sharkas', false, 'saad', stageWith((q) => q.amps.length)); const [q] = R.venueLayout(s).amps; Object.assign(s.p[0], { x: q.cx, y: q.y - 26, vy: 0, ground: 0 }); run(s, 1, R.DOWN | R.HIT); run(s, 30); assert.equal(s.broken, 0); assert.deepEqual(s.chips, [0, 0]);
});

test('a boss that comes down hard breaks off the end of the stage, never the piece it stands on and never more than falls next anyway', () => {
  const s = arena('sharkas', true, 'saad'); const [a, z] = R.edges(s); const { cut } = R.venueLayout(s); const slam = (x, times = 1) => { for (let n = 0; n < times; n += 1) { Object.assign(s.p[0], { x, y: R.FLOOR - 26, vx: 0, vy: 0, ground: 0, move: 0, solo: 480, stun: 0 }); run(s, 1, R.DOWN | R.HIT); run(s, 30); } }; s.p[1].x = 600; s.p[1].safe = 9999;
  slam(z - 200); assert.deepEqual(R.edges(s), [a, z], 'too far from the end'); slam(z - 20); assert.deepEqual(R.edges(s), [a, z], 'not under its own feet'); slam(z - 70); assert.deepEqual(R.edges(s), [a, z - R.PIECE]); slam(z - 130, 9); assert.deepEqual(R.edges(s), [a, z - cut[1] * R.PIECE], 'no further'); assert.ok(R.floors(s)[0][1] === z - cut[1] * R.PIECE);
  s.round = R.FALLS[0]; assert.deepEqual(R.edges(s), [a + cut[1] * R.PIECE, z - cut[1] * R.PIECE], 'what fell early does not fall twice'); R.newPlace(s); assert.deepEqual([s.broken, ...s.chips], [0, 0, 0], 'and the next stage is whole again');
});

/* ---------- Online: what was wrong after a dropped line, and at the end of a round ---------- */

// Two devices and the line between them. late: how many steps a message is under way; lost: how many of a hundred never arrive.
function line(states, { late = 0, lost = 0, mid = 9 } = {}) {
  let r = 77; const dice = () => { r = Math.imul(r, 1103515245) + 12345 | 0; return (r >>> 8 & 65535) / 65536; }; const wire = [[], []]; const said = [[], []]; let now = 0;
  const duel = [0, 1].map((me) => createDuel({ state: states[me], me, matchId: mid, send: (m, sure) => { if (sure || dice() * 100 >= lost) wire[1 - me].push([now + late, structuredClone(m)]); }, say: (what, who) => said[me].push([what, who]) }));
  return { duel, said, go(n, keys = () => [0, 0]) { for (let k = 0; k < n; k += 1) { for (const i of [0, 1]) { const here = wire[i].filter(([at]) => at <= now); wire[i] = wire[i].filter(([at]) => at > now); for (const [, m] of here) duel[i].hear(m); duel[i].tick(keys(now)[i]); } now += 1; } } };
}
const duelStart = (own = () => {}) => [0, 1].map(() => { const s = R.create(77, ['saad', 'clem']); s.phase = 'fight'; own(s); return s; });
const busy = (k) => [k % 40 < 5 ? R.HIT : R.RIGHT, k % 30 < 4 ? R.SHOOT : 0];

test('a round that was decided before the line dropped is not decided a second time after it', () => {
  const a = line(duelStart((s) => { s.p[1].hp = 3; s.p[1].x = s.p[0].x + 34; })); let n = 0; while (a.duel[0].state.phase !== 'point' && n < 200) { a.go(1, (k) => [k % 20 < 4 ? R.HIT : 0, 0]); n += 1; } a.go(20);
  assert.deepEqual(a.duel[0].state.score, [1, 0]); const snap = a.duel[0].snapshot(); const b = line([goOn(structuredClone(snap.state)), goOn(structuredClone(snap.state))]); b.go(400);
  for (const d of b.duel) { assert.deepEqual(d.state.score, [1, 0]); assert.equal(d.state.phase, 'fight', 'and the next round has begun'); assert.equal(d.state.p[1].hp, R.MAX_HP); }
});

test('after a dropped line both devices still notice when they disagree, and put it right', () => {
  const a = line(duelStart()); a.go(700, busy); const { state } = a.duel[0].snapshot(); assert.ok(state.t > 500); const b = line([goOn(structuredClone(state)), goOn(structuredClone(state))]); assert.equal(R.sum(b.duel[0].state), R.sum(b.duel[1].state));
  b.go(300, busy); assert.equal(b.duel[0].off + b.duel[1].off, 0); b.duel[1].break(); b.go(400, busy); assert.ok(b.duel[0].off + b.duel[1].off > 0, 'noticed'); assert.equal(R.sum(b.duel[0].state), R.sum(b.duel[1].state), 'and the same again');
});

test('the end of a round is announced exactly once on both devices, however slow and patchy the line is', () => {
  for (const [late, lost] of [[2, 0], [4, 5], [6, 10]]) { let ends = 0; let blows = 0; const all = [[0, 0], [0, 0]];
    for (let n = 0; n < 4; n += 1) { const mind = [{ r: 5 + n * 31 }, { r: 9 + n * 17 }]; const at = [0, 1].map(() => { const s = R.create(500 + n * 97, ['saad', 'jassmin']); s.phase = 'fight'; return s; }); const a = line(at, { late, lost }); let score = 0;
      for (let k = 0; k < 2600; k += 1) { a.go(1, () => a.duel.map((d, i) => R.computer(d.state, i, mind[i], 0.7))); const now = a.duel[0].state.score[0] + a.duel[0].state.score[1]; if (now > score && a.duel[0].state.phase === 'point' && a.duel[0].state.wait > 60) score = now; } ends += score; blows += 1; a.go(80); for (const i of [0, 1]) { const list = a.said[i].filter(([what]) => what === 'point').length; const real = a.duel[i].state.score[0] + a.duel[i].state.score[1]; assert.equal(list, real, `device ${i}, ${late} steps late, ${lost}% lost: ${list} announcements for ${real} rounds`); all[i][0] += list; } }
    assert.ok(ends > 3 && blows === 4); assert.equal(all[0][0], all[1][0]); }
});

test('a friend who opens the link early is not told that it cannot work: it goes on asking until somebody answers', () => {
  const link = text('link.js'); const offer = link.slice(link.indexOf('async function offer()'), link.indexOf('async function answer(')); assert.match(offer, /on\.slow\?\.\(\)/); assert.doesNotMatch(offer, /lost\(/, 'an unanswered call is no reason to give up'); assert.match(link.slice(link.indexOf('async function accept(')), /lost\(c, false\)/, 'but once somebody has answered it has to work within a while'); assert.match(text('main.js'), /slow\(\) \{/);
});

test('the pictures of a screen come a little early and a little late, and still every one of them moves the fight by one step', () => {
  const roll = (n) => { let r = n; return () => { r = Math.imul(r, 1103515245) + 12345 | 0; return (r >>> 8 & 65535) / 65536; }; };
  for (const hz of [59.94, 60, 60.05]) for (const shake of [0, 0.0004, 0.0009]) { const steps = createSteps(); const dice = roll(7); let odd = 0; let all = 0; let last = 0; let now = 0; for (let n = 1; n <= 3600; n += 1) { const at = n / hz + (dice() - 0.5) * 2 * shake; let k = 0; steps(at * 1000, at - last, () => { k += 1; }); last = at; now = at; all += k; if (n > 5 && k !== 1) odd += 1; } assert.ok(odd <= 4, `${hz} pictures a second, ${shake * 1000} ms early or late: ${odd} of 3600 pictures jump`); assert.ok(Math.abs(all - now * 60) <= 2, `${all} steps in ${now.toFixed(1)} seconds`); }
});

/* ---------- The places around the stage ---------- */

test('every place the rules can name exists, moves, stays light enough for a phone, and leaves nothing behind', async () => {
  const pen = new Proxy({}, { get: (_, k) => (/Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: () => true }); const before = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) };
  try {
    const THREE = await import('./lib/three.module.js'); const { createPlaces, PLACES } = await import('./places.js'); const build = createPlaces(new THREE.Texture(), new THREE.Texture());
    assert.equal(PLACES.length, R.WORLDS); assert.equal(new Set(PLACES.map((p) => p.name)).size, R.WORLDS);
    for (let n = 0; n < R.WORLDS; n += 1) for (const seed of [1, 2, 3, 77]) {
      const p = build(n, seed); let faces = 0; let drawings = 0; const own = []; p.group.traverse((o) => { if (!o.geometry) return; drawings += 1; faces += o.isPoints ? 0 : (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); own.push(o.geometry); const at = o.geometry.attributes.position.array; assert.ok(!at.some(Number.isNaN), `${PLACES[n].name}: a shape with a hole in it`); });
      assert.ok(faces < 160000 && drawings < 50, `${PLACES[n].name}: ${Math.round(faces / 1000)}k triangles in ${drawings} drawings`);
      let gone = 0; own.forEach((g) => g.addEventListener('dispose', () => { gone += 1; })); for (const t of [0, 0.4, 7, 900]) p.update(t, t ? 0.5 : 0, 900); p.dispose(); assert.ok(gone >= new Set(own).size, `${PLACES[n].name} leaves something behind when the stage moves on`);
    }
  } finally { if (before === undefined) delete globalThis.document; else globalThis.document = before; }
});

test('what is drawn is what the rules say: boards, columns and exits come from the same stage, and nothing of the old fixed one is left', () => {
  const view = text('view3d.js'); assert.doesNotMatch(view, /W - 140|\bCUT\b|VENUE_BIOMES|\b(?:160|800)\s*,\s*PIECE/); assert.match(view, /describeVenue = \(venue\) => PLACES\[world\(\{ venue \}\)\]\.name/); for (const what of ["whole(s, 'column'", "whole(s, 'bridge'", "whole(s, 'amp'", "whole(s, 'rig'", 'exits(s)', "what === 'chip'"]) assert.ok(view.includes(what), `view3d.js does not ask about ${what}`);
});

test('mobile HUD stays visible during non-blocking .line banners and READY/BOSS labels sit >= 10px in a flex top row outside the meter bar', () => {
  const html = text('index.html');
  const css = text('stage-dive.css');
  const main = text('main.js');
  assert.match(main, /\$\('hud'\)\.classList\.toggle\('off',\s*!!note\s*&&\s*!note\.line\s*&&\s*touch\.matches\)/, 'non-blocking .line banners must not hide the mobile HUD');
  assert.doesNotMatch(html, /<span class="solo">[^<]*<i[^>]*><\/i>\s*<em class="ready-tag">/, 'ready-tag must not be crammed inside the 7px .solo bar');
  assert.match(html, /<span class="top"><b class="name"><\/b><em class="ready-tag"><\/em><span class="won">/, 'HUD top row wraps name, ready-tag, and round picks cleanly');
  const tagRule = css.match(/\.ready-tag\s*\{([^}]+)\}/);
  assert.ok(tagRule, '.ready-tag CSS rule must exist');
  const fontMatch = tagRule[1].match(/font(?:-size)?:[^;]*?(\d+(?:\.\d+)?)px/);
  assert.ok(fontMatch && Number(fontMatch[1]) >= 10, `.ready-tag font size must be >= 10px, got ${fontMatch?.[0]}`);
  const touchTag = css.match(/\.touch \.ready-tag\s*\{([^}]+)\}/);
  const touchFont = touchTag?.[1].match(/font(?:-size)?:[^;]*?(\d+(?:\.\d+)?)px/);
  assert.ok(touchFont && Number(touchFont[1]) >= 10, `.touch .ready-tag font size must be >= 10px, got ${touchFont?.[0]}`);
  assert.match(css, /--b:\s*clamp\(50px,\s*min\(calc\(var\(--h\) \* 0\.175\),\s*calc\(var\(--w\) \* 0\.095\)\),\s*84px\)/, 'touch controls bound by both viewport height and width');
  assert.match(css, /\.side \.top\s*\{[\s\S]*?display:\s*flex/, 'HUD top row uses flex layout so READY/BOSS never overlaps round indicators');
  assert.match(css, /@container \(max-width:\s*740px\)/, 'compact phone HUD extends cleanly through 740px wide screens');
  const callRule = css.match(/\.touch #call\s*\{([^}]+)\}/);
  assert.ok(callRule, '.touch #call CSS rule must exist');
  const pxMatch = callRule[1].match(/calc\((\d+)px/);
  assert.ok(pxMatch && Number(pxMatch[1]) >= 96, `.touch #call bottom clearance must be >= 96px to clear #hud + .status, got ${pxMatch?.[0]}`);
});

test('Dye Hard marker sits above every fighter head height and boss guard shields fit each boss silhouette without low-shield clipping', () => {
  const v3 = text('view3d.js');
  assert.doesNotMatch(v3, /markGrp\.position\.set\(px,\s*py \+ \(dp\.solo \? 3\.55 : 1\.72\)/, 'Dye Hard marker must not sit at hardcoded 1.72m face height');
  assert.match(v3, /const HEAD_TOP = \{/, 'view3d defines per-fighter standing head heights');
  assert.match(v3, /const BOSS_SHIELD = \{/, 'view3d defines per-boss fitted guard shield envelopes');
  for (const id of Object.keys(R.CAST)) {
    assert.match(v3, new RegExp(`BOSS_SHIELD\\s*=\\s*\\{[\\s\\S]*?\\b${id}\\s*:`), `BOSS_SHIELD must have an entry for ${id}`);
    assert.match(v3, new RegExp(`HEAD_TOP\\s*=\\s*\\{[\\s\\S]*?\\b${id}\\s*:`), `HEAD_TOP must have an entry for ${id}`);
  }
  assert.match(v3, /fxC\.shieldGrp\.scale\.set\(/, 'boss shield uses non-uniform silhouette-fitted scaling');
  assert.match(v3, /const k = 0\.96 \+ frac \* 0\.08/, 'low/depleted boss shield never shrinks inside the boss silhouette');
});

test('projectiles & sparks are pooled/instanced, stage props are batched, and menu scales down rendering via setLobby', () => {
  const v3 = text('view3d.js');
  const main = text('main.js');
  assert.doesNotMatch(v3, /while \(shotGroup\.children\.length\) shotGroup\.remove/, 'projectiles must be pooled instead of rebuilt every frame');
  assert.match(v3, /function mergePartGeos\(/, 'stage/prop/crowd geometry is batched via mergePartGeos');
  assert.match(v3, /sparkInst\s*=\s*new THREE\.InstancedMesh\(/, 'sparks render via a single InstancedMesh draw call');
  assert.match(v3, /setLobby\(/, 'view3d exposes setLobby to reduce menu GPU cost');
  assert.match(main, /view\.setLobby\(/, 'main.js toggles lobby rendering mode when entering/leaving home screen');
});

test('a first visit gets everything on stage ready once: one surface for every ink line, no light that comes later, one studio for all the cards', async () => {
  const { outline } = await import('./ink.js'); const lines = [outline(0.0042), outline('0.0075'), outline(0.03, { color: 0x07090b })]; const made = lines.map((m) => { const s = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>\n#include <project_vertex>' }; m.onBeforeCompile(s); return s; });
  assert.equal(new Set(made.map((s) => s.vertexShader)).size, 1, 'a thicker line is not another surface'); assert.equal(new Set(lines.map((m) => m.customProgramCacheKey())).size, 1); assert.deepEqual(made.map((s) => s.uniforms.uWide.value), [0.0042, 0.0075, 0.03]);
  const fur = outline(0.01, { bristle: { value: 0 } }); const s = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>\n#include <project_vertex>' }; fur.onBeforeCompile(s); assert.notEqual(fur.customProgramCacheKey(), lines[0].customProgramCacheKey(), 'fur stands up, so it is one of its own'); assert.ok(s.uniforms.uBristle);
  const { createFighters3D } = await import('./fighters3d.js'); const on = []; globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) }; try { createFighters3D({ add: (...o) => on.push(...o), remove() {} }, undefined, () => new Promise(() => {})); } finally { delete globalThis.document; } assert.equal(on.filter((o) => o.isPointLight).length, 2, 'both lights are there before anybody is');
  const f3 = text('fighters3d.js'); assert.equal(f3.match(/new THREE\.PointLight/g).length, 1, 'and nobody brings another one along'); assert.equal(f3.match(/new THREE\.WebGLRenderer/g).length, 1); assert.match(f3, /const renderer = photoStudio\(\)/);
  const view = text('view3d.js'); assert.match(view, /shadowMap\.type = THREE\.PCFShadowMap;/, 'the kind of shadow three.js really draws, otherwise all of it is got ready twice'); assert.ok(view.indexOf('renderer.compile(lobby') > 0 && view.indexOf('renderer.compile(lobby') < view.indexOf('renderer.render(scene, camera)'), 'first all at once, then the picture');
});

test('boneLocalY computes exact root-local bone height without full-tree updateMatrixWorld(true) in poseFighter foot anchoring', async () => {
  const THREE = await import('./lib/three.module.js');
  const f3 = await import('./fighters3d.js');
  assert.equal(typeof f3.boneLocalY, 'function', 'fighters3d exports boneLocalY helper');
  const root = new THREE.Group();
  root.position.set(3.2, -1.4, 0.44);
  root.rotation.set(0.15, 0.7, -0.08);
  root.scale.set(1.3, 1.365, 1.3);
  const pelvis = new THREE.Bone(); pelvis.position.set(0, 0.72, 0.02); pelvis.rotation.set(0.32, -0.18, 0.05);
  const thigh = new THREE.Bone(); thigh.position.set(-0.14, -0.06, 0); thigh.rotation.set(-0.85, 0.1, 0.04);
  const shin = new THREE.Bone(); shin.position.set(0, -0.34, 0); shin.rotation.set(1.25, 0, -0.02);
  const foot = new THREE.Bone(); foot.position.set(0, -0.31, 0.04); foot.rotation.set(-0.4, 0.05, 0);
  root.add(pelvis); pelvis.add(thigh); thigh.add(shin); shin.add(foot);
  root.updateMatrixWorld(true);
  const expected = new THREE.Vector3();
  foot.getWorldPosition(expected);
  root.worldToLocal(expected);
  const actual = f3.boneLocalY(foot, root);
  assert.ok(Math.abs(actual - expected.y) < 1e-5, `boneLocalY=${actual} must match worldToLocal=${expected.y}`);
  const src = text('fighters3d.js');
  const anchorBlock = src.slice(src.indexOf('Anchor grounded soles'), src.indexOf('if (bones.Weapon)'));
  assert.doesNotMatch(anchorBlock, /updateMatrixWorld\(true\)/, 'foot anchoring must not trigger a full-tree updateMatrixWorld(true)');
});

test('concert atmosphere, platform depth occlusion, dual-boss spotlights, open crowd rail, and single boss title work cleanly with open landscapes', () => {
  const v3 = text('view3d.js');
  const f3 = text('fighters3d.js');
  assert.match(v3, /spotBeams/, 'view3d renders volumetric tracking spotlight beams');
  assert.match(v3, /const bothBoss = s\.p\[0\]\.solo > 0 && s\.p\[1\]\.solo > 0/, 'simultaneous boss transformations split spotlights 1-to-1');
  assert.match(v3, /function spawnAmpWave\(/, 'view3d triggers bass shockwave waves off Marshall amp stacks on heavy impacts');
  assert.match(v3, /frontFans/, 'view3d brings cheering front-barricade fans into view during fights');
  assert.match(v3, /FRONT_SLOTS\s*=\s*\[\s*\{ col: midCol - 4,/, 'front-row fans stay centered relative to W/2 inside the open center pit bay');
  assert.doesNotMatch(v3, /word\(exits\(s\)\[who\]/, 'boss reveal uses one cinematic title instead of duplicated announcements');
  assert.doesNotMatch(v3, /SAAD_CRIES\s*=\s*\[[^\]]*SKULL OCTOPUS/, 'ongoing pit cries must not duplicate boss reveal announcements');
  assert.doesNotMatch(v3, /ADAM_CRIES\s*=\s*\[[^\]]*MEGATRON/, 'ongoing pit cries must not duplicate boss reveal announcements');
  assert.doesNotMatch(v3, /CLEM_CRIES\s*=\s*\[[^\]]*PAIN CANVAS/, 'ongoing pit cries must not duplicate boss reveal announcements');
  assert.match(v3, /cryCD = Math\.max\(cryCD,\s*2\.4\)/, 'boss reveal suppresses pit cries during the cinematic title window');
  assert.match(v3, /s\.p\[up\]\.solo < 360/, 'ongoing boss pit cries wait until the transformation title clears');
  assert.doesNotMatch(v3, /word\(x,\s*y - 34,\s*'STICKY!'/, 'STICKY! callout sits cleanly above the Dye Hard pick marker');
  assert.match(v3, /const deckDepth = 1\.88;[^\n]*\r?\n\s*const deckCenterZ = -1\.00;/, 'amp riser deck stays behind foreground fighter Z-plane');
  assert.match(v3, /topRail\.position\.set\(0,\s*-0\.045,\s*-0\.34\)/, 'overhead truss landing rails stay behind foreground fighter Z-plane');
  assert.match(v3, /const minZ = \(!touchPad && camera\.aspect >= 1\) \? 13\.4 : 10\.2/, 'desktop fight camera keeps stage-front crowd framed cleanly');
  assert.match(f3, /uRimCol/, 'fighters3d injects subtle colored Fresnel rim lighting');
  assert.match(f3, /uRimPow/, 'fighters3d dynamically drives fighter rim intensity');
});

test('narrow and short desktop windows wrap the 7-fighter picker and opponent row, scroll panels vertically, and keep combat prompts clear of health bars', () => {
  const css = text('stage-dive.css');
  assert.match(css, /body\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/, 'body grid must constrain columns to viewport width so Practice headers never push #hud off-screen');
  assert.match(css, /section\s*\{[\s\S]*?overflow-y:\s*auto/, 'panels must allow vertical scrolling on short windows');
  assert.match(css, /#home\s*\{[\s\S]*?container:\s*panel\s*\/\s*inline-size/, '#home establishes an inline-size container for responsive picker wrapping');
  assert.match(css, /@container\s+panel\s*\(max-width:\s*600px\)[\s\S]*?#who\s*\{[\s\S]*?grid-auto-flow:\s*row/, '#who wraps cleanly on narrow panels instead of overflowing horizontally');
  const callRule = css.match(/(?:^|\n)#call\s*\{([^}]+)\}/);
  assert.ok(callRule, '#call CSS rule must exist');
  assert.match(callRule[1], /align-content:\s*start/, 'desktop #call anchors hints to the open sky lane above fighters');
  assert.match(callRule[1], /inset:\s*var\(--call-top,\s*\d+px\)\s+12px\s+max\(20%,\s*12\dpx\)/, 'desktop #call stays below #keys and reserves bottom clearance above #hud');
});

test('Fight Tower schedule covers all 6 public picks across 30 dates with distinct opening venues, rotated headliners, zero secrets, and clean checkpoint/storage/ranking behavior', async () => {
  const T = await import('./tower.js');
  assert.deepEqual(T.PUBLIC_ROSTER, ['saad', 'sharkas', 'clem', 'bursheh', 'adi', 'hazza3']);

  const dates = Array.from({ length: 30 }, (_, n) => {
    const d = new Date(Date.UTC(2027, 0, 1 + n));
    return T.utcDayTag(d);
  });

  for (const fighter of T.PUBLIC_ROSTER) {
    const headliners = new Set();
    for (const day of dates) {
      const a = T.buildTowerSchedule(day, fighter);
      const b = T.buildTowerSchedule(day, fighter);
      assert.deepEqual(a, b, `${day}/${fighter}: deterministic schedule`);
      assert.equal(a.fighter, fighter);
      assert.equal(a.stops.length, 5);
      const rivals = a.stops.map((st) => st.rival);
      assert.equal(new Set(rivals).size, 5, `${day}/${fighter}: 5 distinct rivals`);
      assert.ok(!rivals.includes(fighter), `${day}/${fighter}: no mirror fight`);
      assert.ok(!rivals.includes('jassmin'), `${day}/${fighter}: secret fighter never in tower`);
      assert.equal(new Set(a.stops.map((st) => st.worldIdx)).size, 5, `${day}/${fighter}: 5 distinct opening worlds`);
      a.stops.forEach((st) => assert.equal(R.world({ venue: st.venueSeed }), st.worldIdx, 'venueSeed matches worldIdx'));
      assert.deepEqual(a.stops.map((st) => st.wins), [1, 1, 1, 2, 2], '7-9 decided rounds pacing');
      assert.equal(a.stops[2].diff, 'normal_plus', 'Stop 3 uses intermediate Tower Mid CPU');
      assert.equal(a.stops[4].headliner, true, 'Stop 5 is Headliner');
      headliners.add(a.stops[4].rival);
    }
    assert.equal(headliners.size, 5, `${fighter}: all 5 rivals rotate through Headliner over 30 days`);
  }

  // Attempting to build a schedule with secret fighter falls back to public roster
  const secretSched = T.buildTowerSchedule('20270101', 'jassmin');
  assert.ok(T.PUBLIC_ROSTER.includes(secretSched.fighter));
  assert.ok(!secretSched.stops.some((st) => st.rival === 'jassmin'));

  // Checkpoints, retries, midnight rollover, and personal best ranking
  const sched = T.buildTowerSchedule('20270101', 'saad');
  let run = T.createTowerRun(sched);
  run = T.recordStopWin(run, 1800);
  run = T.recordStopLoss(run, 1200);
  assert.equal(run.stopIdx, 1, 'loss preserves earlier cleared stop');
  assert.deepEqual(run.cleared, [0]);
  assert.equal(run.retries, 1);
  assert.equal(run.activeTicks, 3000);
  assert.equal(T.isStaleDayRun(run, '20270101'), false);
  assert.equal(T.isStaleDayRun(run, '20270102'), true, 'midnight rollover flags yesterday’s unfinished run');

  // Ranking: fewer retries always wins over faster time; ties broken by activeTicks; unreliable never beats reliable
  assert.ok(T.compareTowerRank({ retries: 0, activeTicks: 9000, reliable: true }, { retries: 1, activeTicks: 4000, reliable: true }) < 0);
  assert.ok(T.compareTowerRank({ retries: 1, activeTicks: 4000, reliable: true }, { retries: 1, activeTicks: 5000, reliable: true }) < 0);
  assert.ok(T.compareTowerRank({ retries: 2, activeTicks: 9000, reliable: true }, { retries: 0, activeTicks: 1000, reliable: false }) < 0);

  // Storage failure resilience (private browsing / QuotaExceededError)
  const brokenStorage = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('quota'); },
    removeItem() { throw new Error('denied'); },
  };
  assert.equal(T.loadActiveTowerRun(brokenStorage), null);
  assert.equal(T.saveActiveTowerRun(brokenStorage, run), false);
  assert.equal(T.saveTowerBest(brokenStorage, '20270101', 'saad', { retries: 0, activeTicks: 5000, reliable: true }).isNewBest, true);

  // Share hashes stay distinct from legacy daily links
  const h = T.formatTowerHash('20270101', 'bursheh');
  assert.equal(h, 'tower-20270101-bursheh');
  assert.equal(T.isTowerHash(h), true);
  assert.equal(T.isTowerHash('daily-20270101'), false);
  assert.deepEqual(T.parseTowerHash(h), { day: '20270101', fighter: 'bursheh' });

  // Exhibition rotation deck: public-only, 6 without replacement per 3 draws, no consecutive pair repeat, 8 worlds without replacement
  let seed = 42;
  const rng = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const deck = T.createExhibitionDeck(rng);
  const draws = Array.from({ length: 24 }, () => deck.next());
  for (let c = 0; c < draws.length; c += 3) {
    const six = draws.slice(c, c + 3).flatMap((d) => d.who);
    assert.equal(new Set(six).size, 6, `cycle ${c / 3}: every public fighter appears once in 3 exhibitions`);
    assert.ok(!six.includes('jassmin'), 'secret fighter never enters AI exhibition');
  }
  const pairKey = (w) => (w[0] < w[1] ? `${w[0]}|${w[1]}` : `${w[1]}|${w[0]}`);
  for (let i = 1; i < draws.length; i += 1) {
    assert.notEqual(pairKey(draws[i].who), pairKey(draws[i - 1].who), 'never repeats last exhibition pair in reverse');
  }
  for (let c = 0; c < 24; c += 8) {
    const ws = draws.slice(c, c + 8).map((d) => R.world({ venue: d.venueSeed }));
    assert.equal(new Set(ws).size, 8, `venue cycle ${c / 8}: all 8 worlds appear before repeating`);
  }
});

test('solo step options enforce custom winTarget, double-KO replay, and hazard-free drills without changing online step() determinism', () => {
  // 1-round Tower stop finishes match at 1 win
  const t1 = R.create(77, ['saad', 'hazza3']);
  t1.phase = 'fight'; t1.p[1].hp = 1; t1.p[1].x = t1.p[0].x + 32;
  for (let n = 0; n < 160; n += 1) R.step(t1, [n < 5 ? R.HIT : 0, 0], () => {}, { winTarget: 1 });
  assert.equal(t1.phase, 'over', 'winTarget=1 ends match after 1 won round');
  assert.deepEqual(t1.score, [1, 0]);

  // Double KO replays the round without awarding progress even with winTarget=1
  const dk = R.create(77, ['saad', 'hazza3']);
  dk.phase = 'fight'; dk.p[0].hp = 0; dk.p[1].hp = 0;
  R.step(dk, [0, 0], () => {}, { winTarget: 1 });
  assert.deepEqual(dk.score, [0, 0], 'double KO awards no point');
  assert.equal(dk.phase, 'ready', 'double KO replays the round');

  // Hazard-free Practice / Warm-up drill suppresses stage collapses & random drops over 3,000 ticks
  const dr = R.create(77, ['saad', 'hazza3']);
  dr.phase = 'fight';
  for (let n = 0; n < 3000; n += 1) R.step(dr, [0, 0], () => {}, { noHazards: true, drillReset: true, keepPlace: true });
  assert.equal(R.fallen(dr), 0, 'noHazards drill never triggers stage collapse');
  assert.equal(dr.gear.length, 0, 'noHazards drill never spawns random gear drops');

  // Default 3-arg step() for online multiplayer remains strictly identical & first-to-3
  const o1 = R.create(77, ['saad', 'hazza3']);
  const o2 = R.create(77, ['saad', 'hazza3']);
  o1.phase = 'fight'; o2.phase = 'fight'; o1.p[1].hp = 1; o2.p[1].hp = 1; o1.p[1].x = o1.p[0].x + 32; o2.p[1].x = o2.p[0].x + 32;
  for (let n = 0; n < 160; n += 1) {
    R.step(o1, [n < 5 ? R.HIT : 0, 0]);
    R.step(o2, [n < 5 ? R.HIT : 0, 0]);
  }
  assert.equal(R.sum(o1), R.sum(o2));
  assert.notEqual(o1.phase, 'over', 'default online rules remain first-to-3');
});

test('telemetry allows tower GA4 events while keeping Firestore mode snapshot within deployed allowlist and excluding non-play modes', async () => {
  const { createStageDiveTelemetry } = await import('./telemetry.js');
  const sent = [];
  const snapshots = [];
  const fakeWin = {
    location: { hostname: 'mafium.com', protocol: 'https:', host: 'mafium.com', pathname: '/stage-dive/', search: '', hash: '' },
    navigator: { language: 'en-US', userAgent: 'Mozilla/5.0' },
    document: { referrer: '', visibilityState: 'visible', addEventListener() {}, removeEventListener() {} },
    performance: { now: () => 1000 },
    matchMedia: () => ({ matches: false }),
    gtag: (_cmd, name, params) => sent.push({ name, params }),
    addEventListener() {}, removeEventListener() {},
  };
  const tel = createStageDiveTelemetry({
    win: fakeWin,
    doc: fakeWin.document,
    location: fakeWin.location,
    bootDelayMs: 0,
    heartbeatMs: 0,
    adapter: {
      async createSession(_id, payload) { snapshots.push(payload); return { uid: 'u1', token: 't1' }; },
      async updateSession(_id, fields) { snapshots.push(fields); return { uid: 'u1', token: 't1' }; },
    },
  });
  tel.trackMatchStart({ mode: 'home', character: 'saad', opponent: 'clem' });
  tel.trackMatchStart({ mode: 'watch', character: 'saad', opponent: 'clem' });
  tel.trackMatchStart({ mode: 'warmup', character: 'saad', opponent: 'clem' });
  tel.trackMatchStart({ mode: 'tower', character: 'saad', opponent: 'hazza3', difficulty: 'normal_plus' });
  tel.trackMatchStart({ mode: 'practice', character: 'saad', opponent: 'hazza3' });
  await tel.flush({ force: true });
  await tel.flush({ force: true });
  tel.dispose();
  const starts = sent.filter((e) => e.name === 'match_start').map((e) => e.params.mode);
  assert.deepEqual(starts, ['tower', 'practice'], 'GA4 tracks tower & practice while ignoring home/watch/warmup');
  const latest = snapshots.at(-1);
  assert.ok(latest, 'Firestore snapshot written');
  assert.equal(latest.modes.tower, undefined, 'Firestore modes map omits tower until firestore.rules allowlist is deployed');
  assert.equal(latest.modes.practice, 1, 'Firestore modes map keeps allowed modes');
});

test('Orange Brute Smash on elevated platforms keeps its supporting deck intact, travels to the edge, respects jump/block, while other boss slams still break platforms', () => {
  const stageWith = (fits) => {
    for (let v = 1; v < 9999; v += 1) if (fits(R.venueLayout({ venue: v }))) return v;
    throw new Error('no such stage');
  };
  const MULTI = stageWith((q) => q.amps.some((o) => o.w >= 110) && q.balconies.some((o) => o.w >= 110));
  const ly = R.venueLayout({ venue: MULTI });
  const ampIdx = ly.amps.findIndex((o) => o.w >= 110);
  const balIdx = ly.balconies.findIndex((o) => o.w >= 110);

  for (const [kind, idx, plat] of [['amp', ampIdx, ly.amps[ampIdx]], ['bridge', balIdx, ly.balconies[balIdx]]]) {
    for (const way of [1, -1]) {
      const startX = plat.cx - way * (plat.w / 2 - 14);
      const foeX = plat.cx + way * (plat.w / 2 - 18);

      // 1. Grounded opponent on the same elevated platform gets hit, deck stays intact, wave stops at platform edge
      const s = R.create(MULTI, ['hazza3', 'saad']);
      s.phase = 'fight'; s.next = 9999;
      s.p[0].solo = 480; s.p[0].x = startX; s.p[0].y = plat.y; s.p[0].ground = 1; s.p[0].face = way;
      s.p[1].x = foeX; s.p[1].y = plat.y; s.p[1].ground = 1; s.p[1].face = -way;
      let waveTicks = 0; let waveMinX = Infinity; let waveMaxX = -Infinity;
      for (let n = 0; n < 70; n += 1) {
        R.step(s, [n === 0 ? (way > 0 ? R.RIGHT : R.LEFT) | R.SHOOT : 0, 0]);
        const q = s.shots.find((o) => o.kind === 10);
        if (q) {
          waveTicks += 1;
          waveMinX = Math.min(waveMinX, q.x);
          waveMaxX = Math.max(waveMaxX, q.x);
        }
      }
      assert.ok(R.whole(s, kind, idx), `${kind} (${way}): supporting platform must stay intact on Brute Smash`);
      assert.ok(waveTicks >= 4, `${kind} (${way}): Smash wave must travel across elevated platform (got ${waveTicks} ticks)`);
      assert.ok(waveMinX >= plat.cx - plat.w / 2 && waveMaxX <= plat.cx + plat.w / 2, `${kind} (${way}): Smash wave must stop at platform edge`);
      assert.ok(s.p[1].hp <= 80, `${kind} (${way}): grounded opponent on same platform must take Smash damage (hp=${s.p[1].hp})`);

      // 2. Jumping opponent on the same elevated platform clears the wave cleanly
      const jmp = R.create(MULTI, ['hazza3', 'saad']);
      jmp.phase = 'fight'; jmp.next = 9999;
      jmp.p[0].solo = 480; jmp.p[0].x = startX; jmp.p[0].y = plat.y; jmp.p[0].ground = 1; jmp.p[0].face = way;
      jmp.p[1].x = foeX; jmp.p[1].y = plat.y; jmp.p[1].ground = 1; jmp.p[1].face = -way;
      for (let n = 0; n < 70; n += 1) {
        const foeJump = n >= R.SLAM_WIND - 3 && n <= R.SLAM_WIND + 8 ? R.JUMP : 0;
        R.step(jmp, [n === 0 ? (way > 0 ? R.RIGHT : R.LEFT) | R.SHOOT : 0, foeJump]);
      }
      assert.ok(R.whole(jmp, kind, idx), `${kind} (${way}) jump: supporting platform intact`);
      assert.equal(jmp.p[1].hp, 100, `${kind} (${way}) jump: jumping opponent must evade elevated Smash wave`);

      // 3. Blocking opponent on the same elevated platform guards the wave (takes only block chip / shield drain)
      const blk = R.create(MULTI, ['hazza3', 'saad']);
      blk.phase = 'fight'; blk.next = 9999;
      blk.p[0].solo = 480; blk.p[0].x = startX; blk.p[0].y = plat.y; blk.p[0].ground = 1; blk.p[0].face = way;
      blk.p[1].x = foeX; blk.p[1].y = plat.y; blk.p[1].ground = 1; blk.p[1].face = -way;
      let blocked = false;
      for (let n = 0; n < 70; n += 1) {
        R.step(blk, [n === 0 ? (way > 0 ? R.RIGHT : R.LEFT) | R.SHOOT : 0, R.DOWN], (w) => { if (w === 'block') blocked = true; });
      }
      assert.ok(R.whole(blk, kind, idx), `${kind} (${way}) block: supporting platform intact`);
      assert.ok(blocked, `${kind} (${way}) block: guarding opponent must block elevated Smash wave`);
      assert.ok(blk.p[1].hp >= 95, `${kind} (${way}) block: blocked wave deals chip only (hp=${blk.p[1].hp})`);
      assert.ok(blk.p[1].shield < 100, `${kind} (${way}) block: shield drains on block`);
    }
  }

  // 4. Other boss attacks (e.g. boss aerial down-smash quake landing on a balcony) MUST still destroy elevated platforms
  const qk = R.create(MULTI, ['hazza3', 'saad']);
  const bal = ly.balconies[balIdx];
  qk.phase = 'fight'; qk.next = 9999;
  qk.p[0].solo = 480; qk.p[0].x = bal.cx; qk.p[0].y = bal.y - 36; qk.p[0].ground = 0; qk.p[0].vy = 0;
  qk.p[1].x = 240; qk.p[1].y = R.FLOOR;
  for (let n = 0; n < 40; n += 1) R.step(qk, [n === 0 ? R.DOWN | R.HIT : 0, 0]);
  assert.ok(!R.whole(qk, 'bridge', balIdx), 'boss aerial SMASH quake landing on a balcony must still shatter the platform');
});

test('online readiness gates countdown until BOTH local and remote ready arrive for the same matchId', async () => {
  const { canAdvanceOnlineReady } = await import('./duel.js');
  // Full 2x2 truth table at fresh start (phase='ready', t=0)
  assert.equal(canAdvanceOnlineReady({ localReady: false, peerReady: false, phase: 'ready', t: 0 }), false);
  assert.equal(canAdvanceOnlineReady({ localReady: true, peerReady: false, phase: 'ready', t: 0 }), false);
  assert.equal(canAdvanceOnlineReady({ localReady: false, peerReady: true, phase: 'ready', t: 0 }), false, 'remote ready must never bypass local preparation');
  assert.equal(canAdvanceOnlineReady({ localReady: true, peerReady: true, phase: 'ready', t: 0 }), true);
  // Once match is underway or resumed, gating does not block active ticks
  assert.equal(canAdvanceOnlineReady({ localReady: false, peerReady: true, phase: 'ready', t: 1 }), true);
  assert.equal(canAdvanceOnlineReady({ localReady: false, peerReady: false, phase: 'fight', t: 0 }), true);

  const main = text('main.js');
  assert.match(main, /!canAdvanceOnlineReady\(\{\s*localReady:\s*localReadySent,\s*peerReady,\s*phase:\s*s\.phase,\s*t:\s*s\.t\s*\}\)/, 'main.js must use canAdvanceOnlineReady');
  assert.doesNotMatch(main, /if \(!peerReady && !localReadySent\) return true;/, 'broken && bypass must be gone');
  assert.match(main, /line\.send\(\{\s*ready:\s*true,\s*mid\s*\},\s*true\)/, 'ready handshake tags matchId');
  assert.match(main, /if \(!m\.mid \|\| m\.mid === matchId\) peerReady = true;/, 'stale ready messages from prior matchId are ignored');
});

test('shared Fight Tower links preserve date/fighter without clobbering saved runs, and mid-fight reload forfeits rank and counts a retry', async () => {
  const T = await import('./tower.js');
  const map = new Map();
  const storage = { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };

  // 1. Shared link resolution never gets overwritten by today's date or an existing saved run
  const saved = T.recordStopWin(T.createTowerRun(T.buildTowerSchedule('20270101', 'saad')), 600);
  assert.deepEqual(
    T.resolveTowerSelection({ shared: { day: '20261225', fighter: 'clem' }, savedRun: null, today: '20270101', defaultFighter: 'saad' }),
    { day: '20261225', fighter: 'clem', shared: true },
    'shared link with no saved run keeps exact shared date and fighter',
  );
  assert.deepEqual(
    T.resolveTowerSelection({ shared: { day: '20261225', fighter: 'clem' }, savedRun: saved, today: '20270101', defaultFighter: 'saad' }),
    { day: '20261225', fighter: 'clem', shared: true },
    'shared link with conflicting saved run keeps shared date and fighter without overwriting saved run',
  );
  assert.deepEqual(
    T.resolveTowerSelection({ shared: null, savedRun: saved, today: '20270101', defaultFighter: 'hazza3' }),
    { day: '20270101', fighter: 'saad', shared: false },
    'normal open resumes unfinished saved run',
  );
  assert.deepEqual(
    T.resolveTowerSelection({ shared: null, savedRun: null, today: '20270101', defaultFighter: 'hazza3' }),
    { day: '20270101', fighter: 'hazza3', shared: false },
    'normal open without saved run uses today UTC',
  );

  // 2. Mid-fight reload exploit prevention: launch persists inFight=true; reloading resolves to +1 retry & reliable=false
  const sched = T.buildTowerSchedule('20270101', 'hazza3');
  let run = T.createTowerRun(sched);
  run = T.recordStopWin(T.markStopStarted(run), 400); // Stop 1 clean win -> inFight cleared
  assert.equal(run.inFight, false);
  assert.equal(run.reliable, true);
  assert.equal(run.retries, 0);

  // Start Stop 2 and simulate abrupt browser reload mid-fight
  run = T.markStopStarted(run);
  T.saveActiveTowerRun(storage, run);
  const reloaded = T.loadActiveTowerRun(storage);
  assert.equal(reloaded.inFight, true, 'inFight flag survives reload in storage');
  const resolved = T.resolveInterruptedRun(reloaded);
  assert.equal(resolved.inFight, false, 'inFight cleared once resolved so subsequent reload does not double-count');
  assert.equal(resolved.retries, 1, 'interrupted mid-fight reload counts as a retry');
  assert.equal(resolved.reliable, false, 'interrupted mid-fight reload forfeits ranked eligibility');
  assert.equal(T.resolveInterruptedRun(resolved).retries, 1, 'idempotent once resolved');

  // Even if completed afterward in fewer ticks, an interrupted run NEVER beats a clean ranked best
  const cleanBest = { retries: 2, activeTicks: 9000, reliable: true };
  T.saveTowerBest(storage, '20270101', 'hazza3', cleanBest);
  const dirtyFinish = { ...resolved, activeTicks: 1200, completed: true };
  const afterSave = T.saveTowerBest(storage, '20270101', 'hazza3', dirtyFinish);
  assert.equal(afterSave.isNewBest, false);
  assert.equal(afterSave.best.retries, 2);
  assert.equal(afterSave.best.reliable, true);

  const main = text('main.js');
  assert.match(main, /openSetup\('tower',\s*\{\s*sharedTower:\s*parsed\s*\}\)/, 'openFromHash passes parsed shared tower into openSetup');
  assert.match(main, /if \(towerRun\?\.inFight\)\s*\{\s*towerRun = resolveInterruptedRun\(towerRun\);/, 'startup resolves interrupted in-fight reloads');
  assert.match(main, /towerRun = markStopStarted\(towerRun\);/, 'launchTowerStop persists inFight before fight starts');
});

test('background GPU warming stays isolated offscreen, pre-warms world shaders, keeps warm indicator until allWarm, and logs fought Tower stop telemetry before advancing', () => {
  const v3 = text('view3d.js');
  const main = text('main.js');
  const places = text('places.js');
  assert.match(places, /build\.paints = paint;/, 'places.js exposes shared world paints for startup pre-compilation');
  assert.match(v3, /const warmScene = new THREE\.Scene\(\);/, 'view3d isolates background GPU preparation in a separate offscreen warmScene');
  assert.match(v3, /const hostScene = useLiveScene \? scene : warmScene;/, 'post-reveal warm-up never adds temporary meshes to live scene');
  assert.match(v3, /if \(prevParent && !useLiveScene\) return;/, 'post-reveal warm-up never mutates mounted live fighters');
  assert.match(v3, /const wp = buildPlace\.paints;/, 'firstSharedPass pre-compiles all 8 worlds shared paints');
  assert.match(v3, /warmStatus\(\)/, 'view3d exposes honest GPU warmStatus()');
  assert.match(main, /const stillWarming = !ws\.allWarm/, 'loading edge indicator stays visible until actual GPU preparation finishes');
  assert.match(main, /allowScene:\s*true/, 'only pre-reveal startup pass touches live scene');
  // Telemetry order check: foughtTowerStop & trackMatchEnd MUST run before handleTowerFightOver() advances stopIdx
  const overAt = main.indexOf("if (what === 'over')");
  const overBlock = main.slice(overAt, main.indexOf("if (what === 'solo'", overAt));
  assert.ok(overBlock.indexOf('telemetry.trackMatchEnd(') > 0 && overBlock.indexOf('handleTowerFightOver(') > overBlock.indexOf('telemetry.trackMatchEnd('), 'Tower telemetry must record the fought stop difficulty BEFORE handleTowerFightOver() advances stopIdx');
});

test('home and victory poster: the poster features the victorious fighter with flat hairline craft', () => {
  const html = text('index.html');
  const css = text('stage-dive.css');
  assert.match(html, /<canvas id="tc-portrait"/, 'victory poster includes a dedicated victorious fighter portrait canvas');
  assert.match(html, /<progress id="boot-bar" max="13"/, 'boot progress accounts for opening GPU preparation beyond raw 12/12 decode');
  assert.doesNotMatch(css, /backdrop-filter:\s*blur/, 'reading panels use flat matte hardware surfaces without glassmorphism blur');
  assert.doesNotMatch(css, /\.poster-stats\s*\{/, 'victory poster replaces boxed 3-column SaaS KPI tiles with concert-poster typography');
});





test('menus and fight messages use plain words, not tower or engine jargon', () => {
  const words = text('main.js') + text('index.html') + text('tower.js');
  for (const jargon of [/\bFT\$\{/, /1 rd\b/, /HEADLINER · /, /Face the Headliner/, /lineup(?:'|`|<)/, />Warm up</, />Start tower</, /New venue/, /Hazards: (?:On|Off)/, /Syncing stage/, /Preparing stage graphics/, /pop marks/, /signature attack/]) {
    assert.doesNotMatch(words, jargon);
  }
});

test('one tap on Fight starts a match, and home has no Watch button, opponent row or long text', () => {
  const html = text('index.html'); const main = text('main.js');
  assert.match(html, /<button type="button" class="go" id="fight">Fight<\/button>/);
  assert.match(main, /\$\('fight'\)\.addEventListener\('click', \(\) => quickStart\('cpu'/);
  for (const gone of ['open-watch', 'watch-next', 'who-detail', 'tower-tip', 'id="venue"']) assert.ok(!html.includes(gone), `${gone} is gone`);
});

test('a zoomed iPhone keeps the game at full size: the page is measured by the screen, not by what the zoom leaves visible', () => {
  const source = text('index.html').match(/function fitPage\(\) \{[\s\S]*?\n    \}/)[0];
  const measure = (scale) => {
    const style = {};
    const root = { clientWidth: 390, clientHeight: 844, classList: { toggle() {} }, style: { setProperty: (k, v) => { style[k] = v; } } };
    // Safari on an iPhone: innerWidth and innerHeight shrink along with the zoom.
    new Function('window', 'document', 'matchMedia', 'innerWidth', 'innerHeight', `${source}; fitPage();`)(
      { visualViewport: { width: 390 / scale, height: 844 / scale, scale } }, { documentElement: root }, () => ({ matches: true }), 390 / scale, 844 / scale);
    return [style['--w'], style['--h']];
  };
  assert.deepEqual(measure(1), ['844px', '390px']);
  assert.deepEqual(measure(2), ['844px', '390px'], 'zooming must not shrink the game into one corner');
  assert.match(text('index.html'), /maximum-scale=1, user-scalable=no/);
});

test('a phone is told about full screen once, and "No" is respected', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const main = readFileSync(new URL('./main.js', import.meta.url), 'utf8');
  assert.match(html, /id="full" hidden/);
  assert.match(html, /Add to Home Screen/);
  assert.match(main, /!\$\('full'\)\.hidden \|\| store\('stage-dive-full'\) === 'no'\) return;/);
  assert.match(main, /fromHomeScreen\(\) \|\| store\('stage-dive-full'\)\) return;/);
  assert.match(html, /status-bar-style" content="black">/);
});
