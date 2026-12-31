import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as R from './sim.js';
import { createDuel } from './duel.js';
import { createButtons, createSteps } from './buttons.js';

function arena(id = 'saad', boss = true, foe = null) {
  const other = foe || (id === 'saad' ? 'clem' : 'saad');
  const s = R.create(12, [id, other]);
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
  s.p[1].x = 535;
  run(s, 20, R.HIT);
  run(s, 8);
  assert.ok(s.p[1].x < 510);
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
  s.p[1].x = 490;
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
  s.p[1].x = 500;
  run(s, 1, R.SHOOT);
  assert.equal(s.p[0].cast, R.STAMPEDE_WIND - 1);
  // Opponent stays grounded -> gets gored and launched!
  run(s, 32);
  assert.equal(s.p[0].shells, 1);
  assert.ok(s.p[1].wear > 0);

  // Second stampede -> opponent leaps high above the antlers and avoids it!
  const s2 = arena('adi', true, 'saad');
  s2.p[1].x = 500;
  run(s2, 1, R.SHOOT);
  run(s2, 17);
  s2.p[1].y = 190;
  run(s2, 22);
  assert.equal(s2.p[1].wear, 0);
  assert.equal(s2.p[0].shells, 1);
});

test('grounded moose stampede brakes safely at the stage cliff edge', () => {
  const s = arena('adi', true, 'saad');
  s.p[0].x = 700;
  s.p[1].x = 260;
  run(s, 1, R.RIGHT | R.SHOOT);
  run(s, 40);
  const [, rightEdge] = R.edges(s);
  assert.ok(s.p[0].x <= rightEdge);
  assert.equal(s.p[0].carried, 0);
});

test('adi tennis ball bounces off the stage deck', () => {
  const s = arena('adi', false, 'saad');
  s.p[1].x = 720;
  run(s, 1, R.SHOOT);
  let bounced = false;
  for (let n = 0; n < 45; n += 1) {
    R.step(s, [0, 0], (what) => { if (what === 'bounce') bounced = true; });
  }
  assert.equal(bounced, true);
});

test('boss hits deal far more damage and launch significantly farther than regular hits', () => {
  const norm = arena('sharkas', false, 'clem');
  norm.p[1].x = 420;
  run(norm, 12, R.HIT);

  const boss = arena('sharkas', true, 'clem');
  boss.p[1].x = 420;
  run(boss, 12, R.HIT);

  assert.ok(boss.p[1].wear > norm.p[1].wear * 1.8, `expected boss wear (${boss.p[1].wear}) > 1.8x normal (${norm.p[1].wear})`);
  assert.ok(Math.abs(boss.p[1].vx) > Math.abs(norm.p[1].vx) * 2.2, `expected boss vx (${boss.p[1].vx}) > 2.2x normal (${norm.p[1].vx})`);
});

test('saad hair dye stains hit rivals and splatters stage surfaces', () => {
  // 1. Direct hit emits dye event for the victim
  const hitState = arena('saad', false, 'sharkas');
  hitState.p[1].x = 450;
  const events = [];
  for (let n = 0; n < 24; n += 1) {
    R.step(hitState, [n === 0 ? R.SHOOT : 0, 0], (what, who, x, y, k) => events.push({ what, who, x, y, k }));
  }
  assert.ok(events.some((e) => e.what === 'dye' && e.k === 1));

  // 2. Dye shot thrown across stage arcs down and splatters the stage surface
  const splatState = arena('saad', false, 'sharkas');
  splatState.p[0].x = 280;
  splatState.p[1].x = 80; // out of the way
  const splats = [];
  for (let n = 0; n < 55; n += 1) {
    R.step(splatState, [n === 0 ? R.SHOOT : 0, 0], (what, who, x, y, k) => { if (what === 'splat') splats.push({ who, x, y, k }); });
  }
  assert.ok(splats.length >= 1);
});

test('bass-drop bounce pads launch landing fighters high unless holding down', () => {
  const s = arena('saad', false, 'clem');
  const pad = R.springs(s)[0];
  assert.ok(pad, 'expected at least one bounce pad in venue layout');
  Object.assign(s.p[0], { x: pad.cx, y: pad.y - 16, vy: 5, ground: 0 });
  let bounced = false;
  for (let n = 0; n < 8; n += 1) {
    R.step(s, [0, 0], (what) => { if (what === 'spring') bounced = true; });
  }
  assert.equal(bounced, true);
  assert.ok(s.p[0].vy < -6);

  // Holding DOWN lands calmly without bouncing
  const s2 = arena('saad', false, 'clem');
  Object.assign(s2.p[0], { x: pad.cx, y: pad.y - 16, vy: 5, ground: 0 });
  let bouncedDown = false;
  for (let n = 0; n < 8; n += 1) {
    R.step(s2, [R.DOWN, 0], (what) => { if (what === 'spring') bouncedDown = true; });
  }
  assert.equal(bouncedDown, false);
  assert.equal(s2.p[0].ground, 1);
});

test('bosses can smash platforms with ground-slams or specials and remove them from floors', () => {
  const s = arena('sharkas', true, 'saad');
  const amp = R.venueLayout(s).amps[0];
  const beforeCount = R.floors(s).length;
  // Position boss right above the amp and perform a down-air SMASH onto it!
  Object.assign(s.p[0], { x: amp.cx, y: amp.y - 24, vy: 0, ground: 0 });
  let smashed = false;
  for (let n = 0; n < 30; n += 1) {
    R.step(s, [n === 0 ? (R.DOWN | R.HIT) : 0, 0], (what) => { if (what === 'smash') smashed = true; });
  }
  assert.equal(smashed, true);
  assert.ok(s.broken !== 0);
  assert.ok(R.floors(s).length < beforeCount);
});

test('elevator rigs move vertically and deterministically', () => {
  const s = R.create(3, ['saad', 'clem']); // arch === 3 -> Elevator Pyramid
  const elev = R.venueLayout(s).rigs.find((r) => r.vspan > 0);
  assert.ok(elev, 'expected a vertical elevator rig in arch 3');
  const y0 = R.rigAt(s, elev)[2];
  s.round = 120;
  const y1 = R.rigAt(s, elev)[2];
  assert.notEqual(y0, y1);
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
  Object.assign(p, { carried: 1, trips: 1, x: 480, y: R.PIT });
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
  s.p[1].x = 415;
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
  s.p[1].x = 460;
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
  gb.p[1].x = 398;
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
  s.p[1].x = 455;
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
  run(normalRun, 14, 0, R.LEFT);
  const normalDist = 610 - normalRun.p[1].x;

  const stickyRun = arena('saad', false, 'sharkas');
  stickyRun.p[1].x = 450;
  run(stickyRun, 1, R.SHOOT);
  run(stickyRun, 18);
  assert.ok(stickyRun.p[1].sticky > 0, 'Saad hair dye should apply sticky status');
  const startX = stickyRun.p[1].x;
  run(stickyRun, 14, 0, R.LEFT);
  const stickyDist = startX - stickyRun.p[1].x;
  assert.ok(stickyDist < normalDist * 0.78, `expected sticky run (${stickyDist}) to be significantly slower than normal (${normalDist})`);

  // Stage puddle slows enemy stepping over it, while Saad stays clean
  const puddleTest = arena('saad', false, 'sharkas');
  puddleTest.p[0].x = 340;
  puddleTest.p[1].x = 580;
  puddleTest.puddles.push({ of: 0, x: 580, y: R.FLOOR, left: 200 });
  puddleTest.puddles.push({ of: 0, x: 340, y: R.FLOOR, left: 200 });
  run(puddleTest, 2);
  assert.ok(puddleTest.p[1].sticky > 0, 'enemy standing in Saad dye puddle should become sticky');
  assert.equal(puddleTest.p[0].sticky, 0, 'Saad should be immune to own dye puddle');

  // 2. Adam Kitten -> Scratch & Bleed DoT ticks HP down over time
  const bleedTest = arena('sharkas', false, 'saad');
  bleedTest.p[1].x = 535;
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
  cleanHit.p[1].x = 415;
  run(cleanHit, 10, R.HIT);
  const cleanDmg = R.MAX_HP - cleanHit.p[1].hp;

  const bruiseHit = arena('adi', false, 'saad');
  bruiseHit.p[1].x = 455;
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
  dazeTest.p[1].x = 455;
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
  s.p[0].x = 380; s.p[0].y = R.FLOOR - 30; s.p[0].ground = 0; // spawns painting at FLOOR - 58 (Adi's head!)
  s.p[1].x = 460; s.p[1].y = R.FLOOR; s.p[1].ground = 1;
  run(s, 1, R.SHOOT);
  run(s, 14);
  assert.ok(s.p[1].hp < R.MAX_HP, 'jumping Clem painting at Adi head height must hit');
  assert.equal(s.p[1].daze, 2, 'head-height painting hit must apply Clem ink-daze');

  // 2. Jumping Clem performs an aerial swing at standing Adi's head height
  const air = arena('clem', false, 'adi');
  air.p[0].x = 420; air.p[0].y = R.FLOOR - 52; air.p[0].ground = 0;
  air.p[1].x = 462; air.p[1].y = R.FLOOR; air.p[1].ground = 1;
  run(air, 10, R.HIT);
  assert.ok(air.p[1].hp < R.MAX_HP, 'jumping aerial melee at Adi head height must connect');

  // 3. Chest-to-chest close-range Clem melee connects reliably on Adi without passing through
  const close = arena('clem', false, 'adi');
  close.p[0].x = 450; close.p[1].x = 454;
  run(close, 10, R.HIT);
  assert.ok(close.p[1].hp < R.MAX_HP, 'chest-to-chest Clem melee must hit Adi');

  // 4. Towering boss upper body (height 92) is hittable by a high painting instead of ghosting through
  const bossHit = arena('clem', false, 'adi');
  bossHit.p[1].solo = 300;
  bossHit.p[0].x = 380; bossHit.p[0].y = R.FLOOR - 54; bossHit.p[0].ground = 0; // painting at FLOOR - 82 (boss chest/head)
  bossHit.p[1].x = 460; bossHit.p[1].y = R.FLOOR; bossHit.p[1].ground = 1;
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

test('delayed online inputs converge on the same fight through simultaneous bosses across all fighters', () => {
  for (const roster of [['saad', 'clem'], ['sharkas', 'saad'], ['clem', 'adi'], ['adi', 'sharkas'], ['jassmin', 'saad'], ['adi', 'jassmin']]) {
    const start = R.create(912, roster);
    start.phase = 'fight';
    start.p.forEach((p) => { p.charge = R.FULL; });
    const queue = [[], []];
    const peers = [0, 1].map((me) => createDuel({
      state: R.copy(start), me, send: (m) => queue[1 - me].push(structuredClone(m)),
    }));
    const expected = R.copy(start);
    const press = (id, t) => {
      if (t < 0 || t > 800) return 0;
      if (!t) return R.SOLO;
      if (id === 'saad') return t % 85 < 25 ? R.HIT : 0;
      if (id === 'sharkas') return t % 120 === 63 ? R.SHOOT : 0;
      if (id === 'adi') return t % 115 === 55 ? R.SHOOT : t % 75 === 22 ? R.HIT : 0;
      if (id === 'jassmin') return t % 90 === 40 ? R.SHOOT : t % 200 === 150 ? R.DOWN | R.SHOOT : t % 60 === 22 ? R.HIT : t % 50 < 20 ? R.RIGHT : 0;
      return [55, 80].includes(t % 155) ? R.SHOOT : t % 155 === 99 ? R.HIT : 0;
    };
    for (let t = 0; t < 900; t += 1) {
      peers.forEach((peer, i) => {
        if (queue[i].length >= 5) peer.hear(queue[i].shift());
        assert.equal(peer.tick(press(roster[i], t)), true);
      });
      R.step(expected, roster.map((id) => press(id, t - 2)));
    }
    for (const peer of peers) {
      assert.deepEqual(peer.state, expected);
      assert.equal(peer.off, 0);
    }
  }
});

const text = (file) => readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');

test('every fighter has a row in every table that is looked up by fighter', () => {
  const tables = {
    'sim.js': ['BOSS'],
    'bosses.js': ['GLOW', 'BEHIND'],
    'fighters3d.js': ['TINT', 'TINT_HEX', 'exprMaps', 'STUDIO'],
    'view3d.js': ['TINT_HEX', 'PIT_TALK'],
    'main.js': ['NAME', 'GONE', 'BOSS_NAME', 'STUDIO'],
  };
  const ids = Object.keys(R.CAST);
  assert.ok(ids.includes('jassmin'));
  for (const [file, names] of Object.entries(tables)) for (const name of names) {
    const start = text(file).search(new RegExp(`const ${name} = \\{`));
    assert.ok(start >= 0, `${file} has no table called ${name}`);
    let depth = 0; let end = text(file).indexOf('{', start);
    for (; end < text(file).length; end += 1) { const c = text(file)[end]; if (c === '{') depth += 1; if (c === '}' && !--depth) break; }
    const body = text(file).slice(start, end);
    for (const id of ids) assert.match(body, new RegExp(`\\b${id}:`), `${name} in ${file} has nothing for ${id}`);
  }
  for (const id of ids) assert.equal(text('index.html').split(`data-who="${id}"`).length - 1, 2, `${id} needs a card and a vs button`);
});

test('a pepper sets its victim on fire, and the fire hurts until it is over', () => {
  const s = arena('jassmin', false, 'sharkas');
  s.p[1].x = 470;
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
  s.p[1].x = 470;
  run(s, 1, R.SHOOT, R.DOWN);
  run(s, 30, 0, R.DOWN);
  assert.equal(s.p[1].hot, 0);
  assert.ok(s.p[1].shield < 100);
});

test('Jassmin eats a pepper for health, but not one after another', () => {
  const s = arena('jassmin', false, 'sharkas');
  s.p[1].x = 760;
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
  s.p[1].x = 760;
  Object.assign(s.p[0], { hp: 50, root: 37, sore: 65 });
  run(s, 1, R.DOWN | R.SHOOT);
  assert.ok(s.p[0].eat > 0);
  run(s, 45);
  assert.equal(s.p[0].root, 0);
});

test('a pepper hit back at Jassmin is a snack', () => {
  const s = arena('jassmin', false, 'sharkas');
  s.p[0].hp = 40;
  s.shots.push({ x: 420, y: R.FLOOR - 30, vx: -7, vy: 0, of: 1, fire: 0, kind: 4, left: 60, k: 1, back: 1 });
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
  s.p[1].x = 540;
  const seen = [];
  for (let n = 0; n < 110; n += 1) R.step(s, [n === 0 ? R.SHOOT : 0, 0], (what) => seen.push(what));
  assert.equal(s.p[0].shells, 1);
  assert.equal(seen.filter((w) => w === 'pounce').length, 1);
  assert.equal(seen.filter((w) => w === 'claw').length, 3);
  assert.ok(s.p[1].hp < 80 && s.p[1].hp > 40, `three scratches and a throw cost ${100 - s.p[1].hp}`);
  assert.equal(s.p[1].bleed, 0, 'bleeding belongs to the kittens');

  const guard = arena('jassmin', true, 'saad');
  guard.p[1].x = 540;
  const heard = [];
  for (let n = 0; n < 80; n += 1) R.step(guard, [n === 0 ? R.SHOOT : 0, R.DOWN], (what) => heard.push(what));
  assert.ok(heard.includes('block'));
  assert.ok(!heard.includes('claw'));
});

test('a pounce never carries the cat over the edge of the stage', () => {
  for (const [x, way] of [[700, R.RIGHT], [260, R.LEFT]]) {
    const s = arena('jassmin', true, 'saad');
    s.p[0].x = x; s.p[1].x = 480; s.p[1].y = 120;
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
  assert.match(text('main.js'), /const ROSTER = \['saad', 'sharkas', 'clem', 'adi'\];/);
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
    const s = arena('saad', false, 'clem'); s.p[0].charge = R.FULL; s.p[1].x = 760;
    const { presses, longest } = playAt(fps, Array.from({ length: 14 }, (_, n) => press(205 + n * 120, 60)).flat(), { ms: 2200, s });
    assert.equal(presses, 14, `${fps} pictures a second`);
    assert.ok(longest <= 5, `a tap of 60 ms was taken for ${longest} steps at ${fps} pictures a second`);
    assert.equal(s.p[0].solo, 0);
  }
});

test('a hold is one press and lasts as long as it is held', () => {
  for (const fps of [60, 30, 10]) {
    const s = arena('saad', false, 'clem'); s.p[0].charge = R.FULL; s.p[1].x = 760; let started = 0;
    const { presses, longest } = playAt(fps, press(210, 600), { ms: 1100, s, each: (q) => { if (q.p[0].solo) started = 1; } });
    assert.equal(presses, 1);
    assert.ok(Math.abs(longest - 36) <= 1, `600 ms are 36 steps, not ${longest}, at ${fps} pictures a second`);
    assert.equal(started, 1, 'holding Hit still calls the boss');
  }
});

test('every escape tap counts that comes after the short wait between two of them', () => {
  for (const fps of [60, 30, 10]) for (const how of ['key', 'finger']) {
    const s = arena('saad', false, 'clem'); s.fans.fill(1); Object.assign(s.p[0], { carried: 1, trips: 3, x: 480, y: R.PIT }); let free = 0;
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
    const s = arena(who, true, who === 'saad' ? 'clem' : 'saad'); Object.assign(s.p[0], { solo: left, shells: 1, ...own }); s.p[1].x = 790; const offered = R.loaded(s.p[0], who); let shot = 0; let cast = 0;
    for (let n = 0; n < 8; n += 1) { R.step(s, [n ? 0 : R.SHOOT, 0], (what) => { if (what === 'shoot') shot = 1; }); if (s.p[0].cast) cast = 1; }
    return { did: cast ? 'special' : shot ? 'shot' : 'nothing', shells: s.p[0].shells, offered };
  };
  for (const [who, last] of [['jassmin', 85], ['sharkas', 19], ['adi', 23]]) {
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
    const from = near ? (way > 0 ? R.TO - near : R.FROM + near) : 480 - way * 200;
    const run = (foe) => {
      const s = arena(who, true, 'saad'); s.puddles = []; Object.assign(s.p[0], { x: from, face: way, solo: 400, ...me, vx: (me.vx || 0) * way }); Object.assign(s.p[1], { x: foe, stun: 0 }); let said = null; let hit = false;
      for (let n = 0; n < 80 && !hit; n += 1) { const still = s.p[1]; R.step(s, [n ? 0 : R.SHOOT, 0]); if (s.p[0].cast === wind - 1) said = R.course(s, 0); if (still.hp < 100) hit = true; } return { said, hit, end: s.p[0].x };
    };
    const { said } = run(way > 0 ? R.FROM + 6 : R.TO - 6); assert.ok(said, `${who} winds up ${name}`);
    const last = Math.max(R.FROM, Math.min(R.TO, said.to)); // nobody stands beside the stage
    assert.ok(run(last - way * 2).hit, `${who} ${name}, ${way > 0 ? 'right' : 'left'}: somebody just inside the warning is hit`);
    if (last === said.to) assert.ok(!run(last + way * 2).hit, `${who} ${name}, ${way > 0 ? 'right' : 'left'}: somebody just outside is not`);
    else assert.ok(near, 'only near an edge does it reach past the stage');
  }
});

test('the way drawn for a pounce is the way it takes, also down from a platform', () => {
  for (const seed of [12, 7, 9, 10, 11]) for (const way of [1, -1]) {
    const s = R.create(seed, ['jassmin', 'saad']); s.phase = 'fight'; s.next = 9999; const [l, r, y] = R.floors(s)[1]; Object.assign(s.p[0], { x: (l + r) / 2, y, face: way, solo: 400 }); Object.assign(s.p[1], { x: way > 0 ? 170 : 790 }); let said = null; const went = [];
    for (let n = 0; n < 90; n += 1) { R.step(s, [n ? 0 : R.SHOOT, 0]); if (s.p[0].cast === R.POUNCE_WIND - 1) said = R.course(s, 0).places; if (s.p[0].leap) went.push([s.p[0].x, s.p[0].y]); }
    assert.ok(went.length > 10); went.forEach(([x, h], n) => { const [px, ph] = said[n]; assert.ok(Math.hypot(px - x, ph - h) < 1.5, `venue ${seed}, step ${n}: drawn at ${px.toFixed(0)}, ${ph.toFixed(0)}, really at ${x.toFixed(0)}, ${h.toFixed(0)}`); });
  }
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

test('the Street Cat and the Moose have every bone the game moves, and stay small enough for a phone', () => {
  const both = ['Arm', 'Fore', 'Paw', 'Thigh', 'Shin', 'Hock'].flatMap((b) => [`${b}L`, `${b}R`]).concat('Body', 'Chest', 'Hips', 'Neck', 'Head', 'Jaw', 'Tail1');
  for (const [file, code, more] of [['streetcat.glb', 'streetcat.js', ['Tail2', 'Tail3', 'Tail4', 'Tail5', 'Tail6']], ['moose.glb', 'moose.js', ['Bell']]]) {
    const b = readFileSync(new URL(`./assets/${file}`, import.meta.url)); assert.equal(b.toString('latin1', 0, 4), 'glTF'); const size = b.readUInt32LE(12); const g = JSON.parse(b.toString('utf8', 20, 20 + size)); const bin = b.subarray(28 + size);
    const names = g.skins[0].joints.map((i) => g.nodes[i].name); for (const n of [...both, ...more]) assert.ok(names.includes(n), `${file} has no bone ${n}`);
    for (const [, n] of text(code).matchAll(/bones\.([A-Z]\w*)/g)) assert.ok(names.includes(n), `${code} moves ${n}, which ${file} does not have`);
    const part = g.meshes[0].primitives[0]; const view = (a) => { const v = g.bufferViews[g.accessors[a].bufferView]; return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); }; const [joints, weights] = [view(part.attributes.JOINTS_0), view(part.attributes.WEIGHTS_0)];
    for (let i = 0; i < weights.length; i += 4) { assert.equal(weights[i] + weights[i + 1] + weights[i + 2] + weights[i + 3], 255, `${file}, point ${i / 4}: its bones pull it apart`); assert.ok(Math.max(joints[i], joints[i + 1], joints[i + 2], joints[i + 3]) < names.length); }
    assert.ok(g.accessors[part.indices].count / 3 < 36000 && b.length < 800 * 1024, `${file} got too heavy`);
  }
});

test('every file the page loads is asked for under one address, so that nobody loads it twice', () => {
  const tags = {}; const read = new Set(); const todo = ['index.html']; // from the page on to everything it asks for. The old flat version (view.js, fighters.js) is still in the folder, but no page asks for it
  while (todo.length) { const file = todo.pop(); if (read.has(file)) continue; read.add(file); for (const [, name, tag] of text(file).matchAll(/['"](?:\.\/)?((?:assets\/)?[\w-]+\.(?:js|css|glb))(\?v=\d+)?['"]/g)) { (tags[name] ||= new Set()).add(tag || 'none'); if (/\.js$/.test(name) && existsSync(new URL(`./${name}`, import.meta.url))) todo.push(name); } }
  for (const must of ['main.js', 'sim.js', 'view3d.js', 'streetcat.js', 'moose.js', 'beast.js', 'assets/streetcat.glb', 'assets/moose.glb']) assert.ok(tags[must], `${must} is part of the page`);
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
    await new Promise((ok) => setTimeout(ok, 5)); assert.equal(f.lost(['saad', 'clem']), true); assert.equal(f.lost(['sharkas', 'adi']), true, 'Adi stands on the same body'); assert.equal(f.lost(['sharkas', 'jassmin']), false, 'these two are still on their way'); assert.equal(f.ready(['sharkas', 'jassmin']), false);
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
  s.p[1].x = 760;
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
  s2.p[1].x = 760;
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
  s.p[1].x = 460;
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
  s.p[1].x = 450;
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
  ref.shots.push({ x: 390, y: R.FLOOR - 26, vx: -7, vy: 0, of: 1, fire: 0, kind: 0, left: 50, k: 1.5, back: 1 });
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
