import * as R from './sim.js?v=19';
import { createView, describeVenue } from './view3d.js?v=38';
import { getPortrait3D, onPortraitsReady } from './fighters3d.js?v=35';
import { createDuel, goOn } from './duel.js?v=19';
import { connect, newCode, isCode } from './link.js?v=6';
import { createButtons, createSteps } from './buttons.js?v=4';
import { icon } from '../kvlt/draw.js?v=29';
import { WORLDS } from '../kvlt/bands.js?v=29';
import { play, wake, hush, setSound, setTune } from '../kvlt/sound.js?v=29';
import { createStageDiveTelemetry } from './telemetry.js?v=4';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const touch = matchMedia('(pointer: coarse)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const view = createView($('view'), $('words'), () => calm.matches);
const ROSTER = ['saad', 'sharkas', 'clem', 'bursheh', 'adi', 'hazza3'];
const NAME = { saad: 'Saad', sharkas: 'Adam', clem: 'Clem', bursheh: 'Bursheh', adi: 'Adi', hazza3: 'Hazza3', jassmin: 'Jassmin' };
const STUDIO = { saad: '#0d2124', sharkas: '#24160e', clem: '#240c16', bursheh: '#24374f', adi: '#122038', hazza3: '#33265a', jassmin: '#2b1110' };
const other = (who) => ROSTER[(ROSTER.indexOf(who) + 1) % ROSTER.length];
const pickOne = (l) => l[Math.floor(Math.random() * l.length)];
const put = (n, words) => { if (n.textContent !== words) n.textContent = words; };
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private window */ } return null; };

// home: two computers fight · cpu: vs CPU difficulty · practice: drill dummy · daily: seeded daily challenge · warm: waiting for friend · pair: local 2P · online: WebRTC rollback 1v1
let mode = 'home'; let me = -1; let s = R.create(Math.floor(Math.random() * 2 ** 31) || 1, ['clem', 'saad']); let duel = null; let line = null; let code = '';
// Jassmin is a secret until somebody clicks Saad seven times. From then on this browser knows her.
const SECRET = 'jassmin'; const CLICKS = 7; let found = store('stage-dive-jassmin') === '1'; let knocks = 0; let foundAt = -9999;
if (found) { ROSTER.push(SECRET); view.meet(); }
const savedWho = store('stage-dive-who');
let mine = ROSTER.includes(savedWho) ? savedWho : 'saad';
let rival = other(mine);
const DIFF_IDS = Object.keys(R.DIFFICULTIES);
const savedDiff = store('stage-dive-diff');
let diff = DIFF_IDS.includes(savedDiff) ? savedDiff : 'easy';
const DUMMIES = [['stand', 'Dummy: Stand'], ['block', 'Dummy: Block'], ['attack', 'Dummy: Attack']];
let dummyIdx = 0;
let minds = [{ r: 5 }, { r: 9 }]; let stuck = 0; let wantsMore = false; let sorry = false; let solos = 0; let rolls = 0; let meals = 0; let backs = 0; let shocks = 0; let away = false;
let matchId = 0; let reserved = null; let reserveTimer = 0; let hostWaitPick = 0; let netRtt = null; let dailyRun = null;
const PLAY_MODES = new Set(['cpu', 'practice', 'daily', 'pair', 'online']);
const telemetry = createStageDiveTelemetry({ initialCharacter: mine, jassminUnlocked: found });
let matchActive = false; let matchStartSec = 0; let lastBossKey = '';
function recordMatchBegin() {
  if (!PLAY_MODES.has(mode)) return;
  matchActive = true;
  matchStartSec = telemetry.durationSec();
  lastBossKey = '';
  const character = me >= 0 ? s.who[me] : s.who[0];
  const opponent = me >= 0 ? s.who[1 - me] : s.who[1];
  const difficulty = mode === 'cpu' ? diff : mode === 'daily' ? (dailyRun?.spec?.diff || 'normal') : '';
  const seat = mode === 'online' ? (me === 0 ? 'host' : 'guest') : '';
  telemetry.trackMatchStart({ mode, character, opponent, difficulty, seat, pairSecond: mode === 'pair' ? opponent : '' });
}

/* ---------- Daily Soundcheck (deterministic seeded daily challenge, shareable via #daily-YYYYMMDD) ---------- */

const isDailyTag = (h) => /^daily-\d{8}$/.test(h);
const todayTag = () => { const d = new Date(); return `daily-${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`; };
function dailySpec(tag) {
  let h = 2166136261;
  for (let i = 0; i < tag.length; i += 1) h = Math.imul(h ^ tag.charCodeAt(i), 16777619);
  const seed = (h >>> 0) || 1;
  const pub = ['saad', 'sharkas', 'clem', 'adi', ...(tag < 'daily-20270102' ? [] : ['bursheh']), ...(tag < 'daily-20270103' ? [] : ['hazza3'])]; // they joined on those days. Older links still mean the same fight
  const p0 = pub[seed % pub.length];
  const p1 = pub[(seed + 1 + ((seed >>> 3) % 3)) % pub.length];
  const diffs = ['normal', 'hard', 'hard', 'normal', 'expert', 'normal'];
  const tasks = [
    { id: 'win', title: 'Win the match', check: (st) => st.phase === 'over' && st.won === 0 },
    { id: 'boss', title: 'Win a round as the boss', check: (st, m) => m.bossWin },
    { id: 'clean', title: 'Win a round with half your health left', check: (st, m) => m.highHpWin },
    { id: 'rescue', title: 'Fall into the crowd, come back and win the round', check: (st, m) => m.rescueWin },
    { id: 'dye', title: 'Hit them with a shot, then win the round', check: (st, m) => m.statusWin },
    { id: 'sweep', title: 'Win two rounds in a row', check: (st, m) => m.streak >= 2 },
  ];
  const pick = tasks[(seed >>> 6) % tasks.length];
  return { tag, seed, who: [p0, p1], diff: diffs[(seed >>> 10) % diffs.length], ...pick };
}
function loadDailyLog(tag) {
  try { return JSON.parse(store(`stage-dive-${tag}`) || 'null') || { bestMs: 0 }; } catch { return { bestMs: 0 }; }
}
function saveDailyLog(tag, data) { store(`stage-dive-${tag}`, JSON.stringify(data)); }

/* ---------- Buttons ---------- */

const L = R.LEFT; const Q = R.RIGHT; const J = R.JUMP; const B = R.DOWN; const [X, F, G, Z] = [R.HIT, R.SHOOT, R.DASH, R.SOLO];
const ALONE = { ArrowLeft: L, ArrowRight: Q, ArrowUp: J, ArrowDown: B, KeyA: L, KeyD: Q, KeyW: J, KeyS: B, Space: J, KeyJ: X, KeyK: F, KeyL: G, KeyI: Z, KeyZ: X, KeyX: F, KeyC: G, KeyV: Z, ShiftLeft: G, ShiftRight: G };
const PAIR = [{ KeyA: L, KeyD: Q, KeyW: J, KeyS: B, KeyF: X, KeyG: F, KeyH: G, KeyT: Z }, { ArrowLeft: L, ArrowRight: Q, ArrowUp: J, ArrowDown: B, KeyK: X, KeyL: F, Semicolon: G, KeyO: Z }];
const buttons = createButtons((k) => (mode === 'pair' ? PAIR[0][k] | PAIR[1][k] << 16 : ALONE[k]));
const own = () => buttons.bits | (wantsMore ? R.AGAIN : 0);
const when = (e) => { const now = performance.now(); return e.timeStamp <= now && e.timeStamp > now - 2000 ? e.timeStamp : now; };
const allUp = () => { buttons.clear(); letGo(); light(); };

addEventListener('keydown', (e) => {
  const known = mode === 'pair' ? PAIR[0][e.code] || PAIR[1][e.code] : ALONE[e.code];
  if (!known || mode === 'home' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, output')) return;
  if (e.target.closest?.('button, a') && e.code !== 'Enter' && e.code !== 'Space') e.target.blur?.();
  else if (e.target.closest?.('button, a')) return;
  e.preventDefault(); wake(); buttons.keyDown(e.code, when(e));
});
$('screen').addEventListener('pointerdown', () => { if (document.activeElement?.closest?.('button, a')) document.activeElement.blur(); });
addEventListener('keyup', (e) => { buttons.keyUp(e.code, when(e)); });
addEventListener('blur', allUp);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) $('sound').click(); });

const PADS = { hit: X, jump: J, shoot: F, dash: G, solo: Z };
let page = fitPage();
const spot = (x, y) => (page.turned ? [y, innerWidth - x] : [x, y]);
const boxOf = (n) => { const r = n.getBoundingClientRect(); return page.turned ? { left: r.top, top: innerWidth - r.right, right: r.bottom, bottom: innerWidth - r.left, width: r.height, height: r.width } : r; };
let lit = 0;
const light = () => {
  const b = buttons.glass; if (b === lit) return; lit = b;
  for (const id in PADS) $(id).classList.toggle('on', !!(b & PADS[id]));
};
const touched = (e, how = 'slide') => {
  const [x, y] = spot(e.clientX, e.clientY); let best = 1.35; let bit = 0;
  for (const id in PADS) { const r = boxOf($(id)); const far = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2) / (r.width / 2); if (far < best) { best = far; bit = PADS[id]; } }
  buttons[how](e.pointerId, bit, when(e)); light();
};
// Forgiving downward guard dead zone so thumb drift while holding Down to block never fires accidental rolls!
const REACH = 46; const base = $('stick').querySelector('.base'); const knob = base.firstElementChild; let thumb = null;
const steer = (e) => {
  const [x, y] = spot(e.clientX, e.clientY); const { k } = page;
  if (!thumb) thumb = { id: e.pointerId, x, y };
  let dx = (x - thumb.x) / k; let dy = (y - thumb.y) / k; const far = Math.hypot(dx, dy);
  if (far > REACH) { const over = 1 - REACH / far; thumb.x += dx * over * k; thumb.y += dy * over * k; dx *= 1 - over; dy *= 1 - over; }
  const zone = boxOf($('stick'));
  base.style.left = `${(thumb.x - zone.left) / k}px`; base.style.top = `${(thumb.y - zone.top) / k}px`; knob.style.transform = `translate(${dx}px, ${dy}px)`;
  const downHeld = dy > Math.max(18, Math.abs(dx) * 0.72);
  const sideThresh = downHeld ? Math.max(20, dy * 0.90) : Math.max(10, Math.abs(dy) * 0.45);
  const side = Math.abs(dx) > sideThresh ? (dx < 0 ? L : Q) : 0;
  buttons.slide(e.pointerId, side | (downHeld ? B : 0), when(e));
  $('stick').classList.add('held');
};
const letGo = () => { thumb = null; $('stick').classList.remove('held'); for (const n of [base, knob]) n.removeAttribute('style'); };
$('pad').addEventListener('pointerdown', (e) => {
  e.preventDefault(); wake(); try { e.target.releasePointerCapture(e.pointerId); } catch { /* none */ }
  if (!e.target.closest('#stick')) touched(e, 'tap'); else if (!thumb) steer(e);
});
addEventListener('pointermove', (e) => { if (thumb?.id === e.pointerId) steer(e); else if (buttons.has(e.pointerId)) touched(e); });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { if (thumb?.id === e.pointerId) letGo(); if (buttons.lift(e.pointerId, when(e))) light(); });
for (const on of [window, root]) on.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
for (const type of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(type, (e) => { if (!e.target.closest?.('output')) e.preventDefault(); }, { passive: false });

/* ---------- Sound ---------- */

let loud = store('stage-dive-mute') !== '1';
const drawSound = () => { setSound(loud ? 0.7 : 0); put($('sound'), loud ? 'Mute' : 'Unmute'); };
drawSound();
setTune(WORLDS.orphic.tune);
$('sound').addEventListener('click', () => { loud = !loud; store('stage-dive-mute', loud ? '0' : '1'); drawSound(); wake(); $('sound').blur(); });

const NOISE = {
  frame: () => play('tap'), shatter: () => play('glass'), blast: () => play('drop'), scream: () => play('glass'), stampede: () => play('drop'), splat: () => play('tap'), dye: () => play('buy'), dyePop: () => play('gear'), empty: () => play('tap'), spring: () => play('tap', true), smash: () => play('drop'), chip: () => play('drop'), block: () => play('tap', true), break: () => play('glass'), ko: () => play('drop'), miss: () => play('tap'), hot: () => play('buy'), sear: () => play('tap'), douse: () => play('tap', true), chili: () => play('tap'), eat: () => play('gear'), paint: () => play('tap', true), pounce: () => play('drop'), claw: () => play('buy'), zap: () => { play('tap', true); play('buy'); }, jolt: () => play('tap', true), clack: () => play('tap'), bats: () => play('drop'), bite: () => play('buy'), sip: () => play('tap'), goo: () => { play('tap'); play('buy'); }, loose: () => play('tap', true), plop: () => play('tap'), catch: () => play('tap', true), slam: () => play('drop'), bleed: () => play('buy'), scratch: () => play('tap'), bruise: () => play('buy'), daze: () => play('glass'),
  swing: (who, k) => { if (k !== R.JAB2) play('tap'); }, shoot: () => play('tap'), tug: () => play('tap'),
  hurt: (who, k) => play(k > 7 ? 'drop' : 'buy'), bat: () => play('tap', true), clash: () => { play('tap', true); play('buy'); },
  throw: () => play('tap', true), caught: () => play('buy'), quake: () => play('drop'), take: () => play('gear'),
  solo: (who) => {
    const id = s.who[who];
    if (id === 'saad') play('solo', 'saad');
    else if (id === 'clem') { play('glass'); play('solo', 'clem'); }
    else if (id === 'bursheh') { play('drop'); play('solo', 'bursheh'); }
    else play('drop');
  },
  grab: () => play('drop'), crack: () => play('buy'), fall: () => play('drop'), point: () => play('drop'), over: () => play('trophy'), bounce: () => play('tap'),
};
const GONE = {
  saad: [
    'Saad is outside, tuning',
    'Saad finished tomorrow’s solo early',
    'The green half left four bars ago',
    'Saad’s goths carried him to the merch table',
    'Security walked Saad out',
  ],
  sharkas: [
    'Adam is outside with the lantern',
    'First the sharkas left, then Adam',
    'Mum asked if Adam has eaten',
    'The cemetery wants its wristbands back',
    'The cats are singing backing outside',
  ],
  clem: [
    'Clem is still holding that note outside',
    'Every glass in the venue just gave up',
    'Clem went outside to varnish the canvas',
    'The gallery critics carried Clem out',
    'Every dog in town asked for Clem’s setlist',
  ],
  bursheh: [
    'Bursheh is outside, coiling cables',
    'The beard left first, Bursheh right behind it',
    'Somebody muted Bursheh',
    'Bursheh went to buy batteries',
    'Nobody heard the bassist leave',
  ],
  hazza3: [
    'Hazza3 is outside, finishing the pizza',
    'Somebody ordered Hazza3 to go',
    'Hazza3 went to get the fries',
    'The puffer jacket broke the fall',
    'Hazza3 will be there in thirty minutes',
  ],
  adi: [
    'Adi is outside, still running',
    'Adi said sorry and left',
    'Adi went to get his ball back',
    'Adi is explaining tie-breaks to security',
    'Adi ran home. It is in Canada',
  ],
  jassmin: [
    'Jassmin is outside, feeding the cat',
    'Jassmin’s nails were not dry yet',
    'Jassmin went to buy more peppers',
    'The street cat walked Jassmin home',
    'Security asked Jassmin for the same red',
  ],
};
let joke = '';
function happened(what, who, x, y, k) {
  view.event(what, who, x, y, s, k);
  if (mode !== 'home') NOISE[what]?.(who, k);
  if (what === 'point') {
    joke = pickOne(GONE[s.who[1 - who]]);
    if (dailyRun && mode === 'daily') {
      if (who === 0) {
        dailyRun.streak += 1;
        if (s.p[0].solo > 0) dailyRun.bossWin = true;
        if (s.p[0].hp >= 50) dailyRun.highHpWin = true;
        if (dailyRun.rescued) dailyRun.rescueWin = true;
        if (dailyRun.didStatus) dailyRun.statusWin = true;
      } else dailyRun.streak = 0;
      dailyRun.rescued = dailyRun.didStatus = false;
      checkDailyComplete();
    }
  }
  if (what === 'throw' && who === 0 && dailyRun) dailyRun.rescued = true;
  if (what === 'fight' && dailyRun?.done) show({}); // the next round is on, and nothing lies over it
  if ((what === 'dye' || what === 'bleed' || what === 'daze' || what === 'bruise' || what === 'hot' || what === 'zap' || what === 'goo') && who === 0 && dailyRun) dailyRun.didStatus = true;
  if (what === 'over' && dailyRun && mode === 'daily') { if (dailyRun.done) dailyDone(); else checkDailyComplete(); }
  if (what === 'over' && matchActive && PLAY_MODES.has(mode)) {
    matchActive = false;
    const character = me >= 0 ? s.who[me] : s.who[0];
    const opponent = me >= 0 ? s.who[1 - me] : s.who[1];
    const difficulty = mode === 'cpu' ? diff : mode === 'daily' ? (dailyRun?.spec?.diff || 'normal') : '';
    telemetry.trackMatchEnd({
      mode,
      character,
      opponent,
      difficulty,
      won: me >= 0 && s.won === me,
      scoreSelf: me >= 0 ? s.score[me] : s.score[0],
      scoreOpp: me >= 0 ? s.score[1 - me] : s.score[1],
      matchDurationSec: Math.max(0, telemetry.durationSec() - matchStartSec),
    });
  }
  if (what === 'solo' && PLAY_MODES.has(mode) && (me < 0 || who === me)) {
    const bossKey = `${s.score[0]}-${s.score[1]}-${who}-${Math.floor(s.t / 30)}`;
    if (bossKey !== lastBossKey) {
      lastBossKey = bossKey;
      telemetry.trackBossActivate({ character: s.who[who], mode });
    }
  }
  if (what === 'solo' && who === me) solos += 1;
  if (what === 'douse' && who === me) rolls += 1;
  if (what === 'zap' && me >= 0 && who === 1 - me) shocks += 1;
  if (what === 'eat' && who === me) meals += 1;
  if (who === me && me >= 0) { if (offStage(s.p[me])) away = true; else if (what === 'land' && away) { away = false; backs += 1; } }
}

function checkDailyComplete() {
  if (!dailyRun || dailyRun.done) return;
  if (!dailyRun.spec.check(s, dailyRun)) return;
  dailyRun.done = true;
  const { tag } = dailyRun.spec; const log = loadDailyLog(tag); dailyRun.ms = Math.round(s.t * R.SECOND * 1000); // counted in steps of the fight, so waiting for a figure to load costs nobody anything
  if (!log.bestMs || dailyRun.ms <= log.bestMs) { log.bestMs = dailyRun.ms; saveDailyLog(tag, log); } dailyRun.best = log.bestMs;
  play('trophy'); dailyDone();
}
function dailyDone() {
  const { ms, best, spec } = dailyRun; const sec = (v) => (v / 1000).toFixed(1);
  show({ note: { title: ms === best ? `Done in ${sec(ms)} seconds, your best today` : `Done in ${sec(ms)} seconds. Your best today: ${sec(best)}`, line: true, go: 'Send to a friend', act: () => shareDaily(spec.tag) } });
}

/* ---------- Words & Hybrid Bottom Battle HUD ---------- */

const CROWD = { saad: 'The goth girls are yours', sharkas: 'Mums, trees, cats and the dead are yours', clem: 'The dark artists & choir are yours', bursheh: 'The sound crew and the speakers are yours', adi: 'The geese and the running club are yours', hazza3: 'The cooks and the fries are yours' };
const SPECIAL = { sharkas: 'Cannon', bursheh: 'Bite', adi: 'Stampede', hazza3: 'Smash', jassmin: 'Pounce' };
const BOSS_NAME = { saad: 'Skull Octopus', sharkas: 'Megatron of Cats', clem: 'Pain Canvas', bursheh: 'The Vampire', adi: 'The Moose', hazza3: 'The Orange Brute', jassmin: 'Street Cat' };
const KEYNAMES = {
  warm: [[['WASD', 'move'], ['S', 'block'], ['S+J', 'lift'], ['Run+S+J', 'slide'], ['J', 'hit'], ['K', 'shoot'], ['L', 'dash'], ['I', 'boss']]],
  pair: [[['WASD', 'move'], ['S', 'block'], ['F', 'hit'], ['G', 'shoot'], ['H', 'dash'], ['T', 'boss']], [['Arrows', 'move'], ['↓', 'block'], ['K', 'hit'], ['L', 'shoot'], [';', 'dash'], ['O', 'boss']]],
};

// In the air beside the boards, with nothing under the feet but the crowd. From there one can still come back.
function offStage(p) { const [a, z] = R.edges(s); return !p.ground && !p.carried && !p.stun && z > a && p.y > 200 && (p.x < a - 12 || p.x > z + 12); }
function fightHint() {
  const who = me < 0 ? [0, 1] : [me];
  const messages = [];
  for (const i of who) {
    const p = s.p[i]; const id = s.who[i];
    const prefix = me < 0 ? `${NAME[id]} · ` : '';
    const [hit, shoot] = touch.matches ? ['Hit', 'Shoot'] : me >= 0 ? ['J', 'K'] : i ? ['K', 'L'] : ['F', 'G'];
    if (p.carried) {
      const keys = touch.matches ? 'Jump or Dash' : me >= 0 ? 'W or L' : i ? '↑ or ;' : 'W or H';
      messages.push(`${prefix}Tap ${keys} ×${R.escapeLeft(p)}`);
    } else if (backs < 2 && offStage(p)) {
      const [jump, dash] = touch.matches ? ['Jump', 'Dash'] : me >= 0 ? ['W', 'L'] : i ? ['↑', ';'] : ['W', 'H'];
      messages.push(prefix + (p.hang ? `${touch.matches ? 'Hold on and tap' : 'Hold on and press'} ${jump} to climb up` : `Come back: ${jump}, then ${dash}`));
    } else if (p.solo && !s.stop) {
      if (id === 'saad' && (!p.cool || p.reel)) messages.push(prefix + (p.reel ? 'Aim the throw' : p.coil ? 'Release to hook' : p.cool ? '' : `Hold ${hit} to hook`));
      const specials = R.loaded(p, id); if (specials && !p.cool && !p.cast && !p.rush && !p.leap && !p.rake && !p.bats && !p.sip) messages.push(`${prefix}${shoot} · ${SPECIAL[id]} ×${specials}`);
      if (id === 'clem' && !p.cast && !p.cool) {
        const frames = s.notes.filter((n) => n.of === i).length;
        messages.push(prefix + (frames === 2 ? `${hit} · Scream` : `${shoot} · Place frame ${frames + 1}/2`));
      }
    } else if (p.zap > 20 && !p.solo && (shocks < 4 || me < 0)) {
      messages.push(`${prefix}${touch.matches ? 'Jump' : me < 0 && i ? '↑' : 'W'} · No current in the air`);
    } else if (p.hot > 30 && !p.solo && (rolls < 2 || me < 0)) {
      messages.push(`${prefix}Put it out: ${touch.matches ? 'down + Dash + side' : me < 0 && i ? '↓ + ; + ←/→' : 'S + L + A/D'}`);
    } else if (!p.solo && p.charge >= R.FULL && (solos < 2 || me < 0)) {
      const key = touch.matches ? 'Boss' : me >= 0 ? 'I' : i ? 'O' : 'T';
      messages.push(`${prefix}${key} · ${BOSS_NAME[id]} READY`);
    } else if (id === SECRET && !p.solo && p.hp <= 70 && p.ammo && !p.fed && (meals < 1 || me < 0)) {
      messages.push(`${prefix}${touch.matches ? 'Stick down + Shoot' : me < 0 && i ? '↓ + L' : `S + ${shoot}`} · Eat a pepper`);
    }
  }
  return messages.filter(Boolean).join('     /     ');
}

function words() {
  const [A, C] = [s.who[0], s.who[1]].map((w) => NAME[w]);
  let big = ''; let small = '';
  const you = me >= 0 ? s.who[me] : null;
  const win = s.won >= 0 ? NAME[s.who[s.won]] : '';
  const first = !(s.score[0] + s.score[1]);
  if (mode !== 'home') {
    const sub = mode === 'daily' && dailyRun ? dailyRun.spec.title : mode === 'cpu' ? R.DIFFICULTIES[diff].short : mode === 'practice' ? 'Practice' : '';
    if (s.phase === 'ready') { big = s.wait < 64 ? (first ? `${A} vs ${C}` : 'Next round') : ''; small = [describeVenue(s.venue), sub, first && you ? (mode === 'online' && you !== mine ? `${NAME[mine]} is taken, you are ${NAME[you]}` : `You are ${NAME[you]}`) : ''].filter(Boolean).join(' · '); }
    if (s.phase === 'fight' && s.round < 40) big = 'Fight';
    if (s.phase === 'point') { big = `${win} wins the round`; small = joke; }
    if (s.phase === 'fight') small = fightHint() || (dailyRun && first && s.round < 260 ? dailyRun.spec.title : ''); // what the daily one is about stays a little longer
    if (s.phase === 'over') { big = `${win} wins`; small = wantsMore ? 'Waiting for your friend' : mode === 'online' && s.again[1 - me] ? 'Your friend wants to play again' : ''; }
    if (mode === 'online' && stuck > 50) small = 'Waiting for your friend’s device';
    if (dailyRun?.done && !$('note').hidden) big = ''; // the note is where the big words are
    if (!view.ready(s.who)) small = 'Loading'; if (view.lost(s.who)) big = small = '';
  }
  put($('big'), big); put($('small'), small);
  $('big').style.color = win && (s.phase === 'point' || s.phase === 'over') ? `var(--${{ sharkas: 'adam' }[s.who[s.won]] || s.who[s.won]})` : '';
  const again = s.phase === 'over' && mode !== 'home' && !wantsMore;
  if ($('again').hidden === again) $('again').hidden = !again;
  const keys = !touch.matches && mode !== 'home' && $('note').hidden && (mode === 'warm' || mode === 'cpu' || mode === 'practice' || mode === 'daily' || first);
  if ($('keys').hidden === keys) { $('keys').hidden = !keys; clearHud(); }
  // Quiet online connection warning pill (hidden on healthy connections!)
  const netWarn = mode === 'online' && ((netRtt !== null && netRtt > 150) || stuck > 18);
  $('net').hidden = !netWarn;
  if (netWarn) put($('net'), stuck > 18 ? 'Syncing…' : `${netRtt} ms`);
  bars();
}

function paintPortraitInto(canvas, id) {
  const src = getPortrait3D(id);
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  if (src) {
    g.drawImage(src, 0, 0, canvas.width, canvas.height);
  } else {
    g.fillStyle = STUDIO[id];
    g.fillRect(0, 0, canvas.width, canvas.height);
  }
}

const sides = [0, 1].map((i) => {
  const n = $('hud').children[i];
  const c = n.querySelector('.face');
  return {
    n, c, id: '', lastHp: -1, kickTimer: 0,
    picks: [...n.querySelectorAll('.won i')],
    hp: n.querySelector('.pct'),
    hpBar: n.querySelector('.hurt i'),
    solo: n.querySelector('.solo i'),
    row: n.querySelector('.solo'),
    readyTag: n.querySelector('.ready-tag'),
    shots: [...n.querySelectorAll('.shots i')],
    got: n.querySelector('.got'),
    had: '',
    statusEl: n.querySelector('.status'),
    hadStatus: '',
  };
});

function bars() {
  if ($('hud').hidden === (mode !== 'home')) { $('hud').hidden = mode === 'home'; clearHud(); }
  if (mode === 'home') return;
  sides.forEach((q, i) => {
    const p = s.p[i];
    const id = s.who[i];
    if (q.id !== id) {
      q.id = id;
      paintPortraitInto(q.c, id);
      q.n.dataset.who = id;
      put(q.n.querySelector('.name'), NAME[id]);
    }
    q.picks.forEach((n, k) => n.classList.toggle('on', s.score[i] > k));

    const hpVal = Math.max(0, Math.round(p.hp));
    if (hpVal !== q.lastHp) {
      if (q.lastHp >= 0 && hpVal < q.lastHp) {
        q.hp.classList.add('kick');
        clearTimeout(q.kickTimer);
        q.kickTimer = setTimeout(() => q.hp.classList.remove('kick'), 120);
      }
      q.lastHp = hpVal;
      put(q.hp, `${hpVal}`);
      q.hp.dataset.heat = hpVal <= 25 ? '3' : hpVal <= 50 ? '2' : hpVal <= 75 ? '1' : '0';
      q.hpBar.parentElement.dataset.heat = q.hp.dataset.heat;
    }

    for (const [n, v] of [[q.hpBar, p.hp / R.MAX_HP], [q.solo, p.solo ? p.solo / R.BOSS[id].time : p.charge / R.FULL]]) {
      const k = Math.round(Math.max(0, Math.min(1, v)) * 100) / 100;
      if (n.k !== k) { n.k = k; n.style.transform = `scaleX(${k})`; }
    }
    const isBanked = !p.solo && p.charge >= R.FULL;
    const isActive = p.solo > 0;
    q.row.classList.toggle('banked', isBanked);
    q.row.classList.toggle('active', isActive);
    if (q.readyTag) {
      put(q.readyTag, isActive ? 'BOSS' : isBanked ? 'READY' : '');
      q.readyTag.classList.toggle('active', isActive);
      q.readyTag.classList.toggle('banked', isBanked);
    }

    const shots = R.loaded(p, id) || (p.solo && id === 'clem' ? s.notes.filter((n) => n.of === i).length : p.ammo);
    q.shots.forEach((n, k) => n.classList.toggle('on', shots > k));

    const tags = [];
    if (p.mark > 0) tags.push(['marked', 'DYE MARK']);
    if (p.sticky > 0) tags.push(['sticky', 'SLOW']);
    if (p.bleed > 0) tags.push(['bleed', 'BLEED']);
    if (p.bruise > 0) tags.push(['bruise', 'BRUISED']);
    if (p.daze > 0) tags.push(['daze', `MISS ×${p.daze}`]);
    if (p.hot > 0) tags.push(['hot', 'BURN']);
    if (p.zap > 0) tags.push(['zap', 'SHOCK']);
    if (p.goo > 0) tags.push(['goo', 'STUCK']);
    if (p.guardBreak > 0) tags.push(['broken', 'BROKEN']);
    else if (p.low && !p.guard) tags.push(['empty', 'NO SHIELD']);
    const statusKey = tags.map((x) => x.join(':')).join('|');
    if (q.statusEl && statusKey !== q.hadStatus) {
      q.hadStatus = statusKey;
      q.statusEl.replaceChildren(...tags.map(([cls, txt]) => {
        const b = document.createElement('b');
        b.className = cls;
        b.textContent = txt;
        return b;
      }));
    }

    const has = [['pedal', p.heavy], ['string', p.triple], ['coffee', p.quick]]
      .filter((x) => x[1] > 0 && (x[1] > 90 || x[1] % 20 < 12))
      .map((x) => x[0]).join(' ');
    if (has !== q.had) {
      q.had = has;
      q.got.replaceChildren(...has.split(' ').filter(Boolean).map((k) => {
        const c = document.createElement('canvas'); c.width = 24; c.height = 24;
        if (k === 'coffee') {
          const g = c.getContext('2d');
          g.fillStyle = '#f2ead6'; g.fillRect(5, 8, 12, 13); g.fillRect(17, 11, 3, 6);
          g.fillStyle = '#5a3420'; g.fillRect(6, 9, 10, 3);
        } else c.getContext('2d').drawImage(icon(k), 0, 0, 24, 24);
        return c;
      }));
    }
  });
  if (me >= 0) {
    const full = Math.floor((s.p[me].solo ? s.p[me].solo / R.BOSS[s.who[me]].time : s.p[me].charge / R.FULL) * 50) / 50;
    if ($('solo').k !== full) { $('solo').k = full; $('solo').style.setProperty('--full', full); $('solo').classList.toggle('full', full >= 1); }
  }
  $('charge').disabled = mode !== 'practice' || !['ready', 'fight'].includes(s.phase) || !!s.p[0].solo || s.p[0].charge >= R.FULL;
  $('pad').classList.toggle('rescue', me >= 0 && !!s.p[me].carried);
  $('pad').classList.toggle('off', s.phase === 'over');
}

$('again').addEventListener('click', () => {
  if (mode === 'daily' && dailyRun) { startDaily(dailyRun.spec.tag); return; }
  wantsMore = true; wake(); $('again').blur();
});

/* ---------- From one screen to the next ---------- */

function show({ home = false, note = null }) {
  $('home').hidden = !home;
  $('leave').hidden = home;
  $('charge').hidden = mode !== 'practice';
  $('dummy').hidden = mode !== 'practice';
  $('venue').hidden = mode === 'online' || mode === 'daily';
  const away = home || !touch.matches || !!note?.middle; if ($('pad').hidden !== away) { $('pad').hidden = away; clearHud(); }
  $('note').hidden = !note;
  if (note) {
    put($('note-title'), note.title); put($('note-text'), note.text || '');
    $('guest-pick').hidden = !note.pick;
    if (note.pick) renderGuestPick();
    $('address').hidden = !note.address; put($('address'), note.address || '');
    $('note-go').hidden = !note.go; put($('note-go'), note.go || '');
    $('note-go').onclick = note.act || null;
    $('note').classList.toggle('middle', !!note.middle);
    $('note').classList.toggle('line', !!note.line);
  }
  $('keys').replaceChildren(...KEYNAMES[mode === 'pair' ? 'pair' : 'warm'].map((list) => {
    const row = document.createElement('span');
    row.append(...list.flatMap(([k, what]) => { const n = document.createElement('kbd'); n.textContent = k; return [n, ` ${what} `]; }));
    return row;
  }));
  $('hud').classList.toggle('off', !!note && !note.line && touch.matches);
  view.setLobby(home);
  fit();
}

function renderGuestPick() {
  $('guest-pick').replaceChildren(...ROSTER.map((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.pick = id;
    b.textContent = NAME[id];
    b.setAttribute('aria-pressed', String(id === mine));
    b.onclick = () => { mine = id; store('stage-dive-who', mine); telemetry.trackCharacterSelect(mine, 'self'); chosen(); renderGuestPick(); };
    return b;
  }));
}

function begin(next, who, seat, seed = Math.random() * 2 ** 31, { resumed = false } = {}) {
  allUp();
  mode = next; me = seat; duel = null; s = R.create(seed, who);
  wantsMore = false; stuck = 0; solos = 0; joke = ''; sorry = false; netRtt = null; matchActive = false;
  if (next !== 'daily') dailyRun = null;
  view.clear();
  view.setLobby(next === 'home');
  minds = [{ r: 5 + (seed | 0) }, { r: 9 + (seed | 0) }];
  if (PLAY_MODES.has(next) && !resumed) recordMatchBegin();
}

function clearReserve() { clearTimeout(reserveTimer); reserved = null; clearTimeout(hostWaitPick); }

function home() {
  clearReserve();
  line?.close(true); line = null; code = '';
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  begin('home', [mine, rival], -1);
  hush();
  show({ home: true });
}
$('leave').addEventListener('click', home);
$('venue').addEventListener('click', () => {
  if (mode === 'online' || mode === 'daily') return;
  R.newPlace(s);
  $('venue').blur();
});

const fill = () => {
  if (!touch.matches || document.fullscreenElement) return;
  Promise.resolve(root.requestFullscreen?.({ navigationUI: 'hide' })).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
};
addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse' && !e.target.closest?.('a, #note-go')) fill(); });

const whoCanvases = [];
for (const b of $('who').children) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  paintPortraitInto(c, b.dataset.who);
  whoCanvases.push([c, b.dataset.who]);
  b.prepend(c);
  if (b.dataset.who === 'saad') b.addEventListener('pointerdown', () => knock(c));
  b.addEventListener('click', (e) => {
    if (b.dataset.who === 'saad' && !e.detail) knock(c);
    if (b.dataset.who === 'saad' && performance.now() - foundAt < 1200) return;
    mine = b.dataset.who;
    store('stage-dive-who', mine);
    if (rival === mine) rival = other(mine);
    telemetry.trackCharacterSelect(mine, 'self');
    chosen();
  });
}
function settle(latest) { if (getPortrait3D(SECRET) || performance.now() > latest) requestAnimationFrame(() => { foundAt = performance.now(); }); else setTimeout(settle, 80, latest); }
function knock(face) {
  if (found) return; knocks += 1; const near = knocks - (CLICKS - 4);
  if (near === 0) { wake(); view.meet(); }
  if (knocks < CLICKS) { if (near > 0 && !calm.matches) face.animate([0, -1, 1, -1, 0].map((k) => ({ transform: `translateX(${k * near}px) rotate(${k * near * 1.5}deg)` })), 220); return; }
  found = true; foundAt = Infinity; settle(performance.now() + 5000); store('stage-dive-jassmin', '1'); ROSTER.push(SECRET);
  mine = SECRET; rival = 'saad'; store('stage-dive-who', mine);
  telemetry.trackSecretUnlock(SECRET);
  put($('home').querySelector('p'), 'You found Jassmin.'); $('who').classList.add('found');
  wake(); play('trophy'); chosen();
  setTimeout(() => { if (mode === 'home') begin('home', [mine, rival], -1); }, 900);
}
for (const b of $('vs').querySelectorAll('button')) {
  b.addEventListener('click', () => {
    if (b.dataset.who === mine) return;
    rival = b.dataset.who;
    telemetry.trackCharacterSelect(rival, 'opponent');
    chosen();
  });
}
for (const b of $('diff').querySelectorAll('button')) {
  b.addEventListener('click', () => {
    diff = b.dataset.diff;
    store('stage-dive-diff', diff);
    chosen();
  });
}
onPortraitsReady(() => {
  for (const [c, who] of whoCanvases) paintPortraitInto(c, who);
  for (const q of sides) if (q.id) paintPortraitInto(q.c, q.id);
});
const chosen = () => {
  for (const b of $('who').children) { b.hidden = b.dataset.who === SECRET && !found; b.setAttribute('aria-pressed', String(b.dataset.who === mine)); }
  for (const b of $('vs').querySelectorAll('button')) {
    const same = b.dataset.who === mine;
    b.hidden = same || (b.dataset.who === SECRET && !found);
    b.setAttribute('aria-pressed', String(b.dataset.who === rival));
  }
  for (const b of $('diff').querySelectorAll('button')) {
    b.setAttribute('aria-pressed', String(b.dataset.diff === diff));
  }
};
chosen();

$('cpu').addEventListener('click', () => { wake(); $('cpu').blur(); begin('cpu', [mine, rival], 0); show({}); });
$('practice').addEventListener('click', () => { wake(); $('practice').blur(); dummyIdx = 0; put($('dummy'), DUMMIES[0][1]); begin('practice', [mine, rival], 0); show({}); });
$('dummy').addEventListener('click', () => { dummyIdx = (dummyIdx + 1) % DUMMIES.length; put($('dummy'), DUMMIES[dummyIdx][1]); $('dummy').blur(); });
$('charge').addEventListener('click', () => { if (mode === 'practice' && !s.p[0].solo) s.p[0].charge = R.FULL; $('charge').blur(); });
$('pair').addEventListener('click', () => { wake(); $('pair').blur(); begin('pair', [mine, rival], -1); show({ note: null }); });

function startDaily(tag = todayTag()) {
  const spec = dailySpec(tag);
  clearReserve(); line?.close(true); line = null; // one cannot do this and wait for a friend at the same time
  dailyRun = { spec, done: false, bossWin: false, highHpWin: false, rescueWin: false, statusWin: false, rescued: false, didStatus: false, streak: 0 };
  wake();
  begin('daily', spec.who, 0, spec.seed);
  show({});
}
async function shareDaily(tag) {
  const url = `${location.origin}${location.pathname}${location.search}#${tag}`; $('note-go').blur();
  if (shares()) { try { await navigator.share({ title: 'Stage Dive', text: 'Today’s Soundcheck in Stage Dive', url }); } catch { /* changed their mind */ } return; }
  try { await navigator.clipboard.writeText(url); put($('note-go'), 'Copied!'); } catch { put($('note-go'), 'Link ready'); }
}
$('daily').addEventListener('click', () => { $('daily').blur(); startDaily(todayTag()); });

const address = () => `${location.origin}${location.pathname}${location.search}#${code}`;
async function send() {
  const url = address(); $('note-go').blur();
  if (shares()) {
    try { await navigator.share({ title: 'Stage Dive', text: 'Fight me in Stage Dive', url }); if (mode === 'warm') waitFor('Waiting for your friend'); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); if (mode === 'warm') waitFor('Copied. Now send it to your friend'); }
  catch { $('address').hidden = false; put($('address'), url); getSelection().selectAllChildren($('address')); put($('note-text'), 'Copy the marked link and send it.'); sent = true; }
}

let sent = false;
const shares = () => touch.matches && !!navigator.share;
function waitFor(title) { sent = true; show({ note: { title, line: true, go: shares() ? 'Send again' : 'Copy again', act: send } }); }
function invite(title = 'Send this link to your friend') {
  begin('warm', [mine, rival], 0); sent = false;
  show({ note: { title, text: 'The fight starts as soon as they open it.', address: shares() ? '' : address(), go: shares() ? 'Send the link' : 'Copy the link', act: send } });
}
function start(seed, who, seat, mid = 0, resumed = null) {
  if (who.includes(SECRET)) view.meet();
  begin('online', who, seat, seed, { resumed: !!resumed });
  matchId = mid || Math.floor(Math.random() * 2 ** 30) || 1;
  if (resumed) { s = goOn(resumed.state); matchActive = s.phase !== 'over'; }
  duel = createDuel({ state: s, me: seat, matchId, send: (m, sure) => line?.send(m, !!sure), say: happened });
  show({});
}

$('online').addEventListener('click', () => {
  wake(); $('online').blur(); clearReserve(); line?.close(true); code = newCode(); invite();
  let launched = false;
  const launchFresh = (guestWho) => {
    if (launched) return;
    launched = true; clearTimeout(hostWaitPick);
    const seed = Math.floor(Math.random() * 2 ** 31);
    const picked = guestWho && Object.prototype.hasOwnProperty.call(R.CAST, guestWho) && guestWho !== mine ? guestWho : rival;
    const who = [mine, picked];
    const mid = Math.floor(Math.random() * 2 ** 30) || 1;
    start(seed, who, 0, mid);
    line.send({ go: seed, who, mid, v: R.VERSION }, true);
  };
  line = connect({
    code, host: true,
    on: {
      open() {
        launched = false;
        if (reserved && Date.now() < reserved.until) {
          const r = reserved; clearReserve();
          start(r.snap.state.seed, r.who, 0, r.mid, r.snap);
          line.send({ resume: r.snap, who: r.who, mid: r.mid, v: R.VERSION }, true);
          launched = true;
          return;
        }
        clearReserve();
        hostWaitPick = setTimeout(() => launchFresh(null), 2500); // their choice is on its way. On a slow line that can take a moment
      },
      hear(m, sure) {
        if (sure && m.pick !== undefined) {
          if (m.v && m.v !== R.VERSION) {
            line?.close(true); line = null;
            show({ note: { title: 'One of you has an older version', text: 'Both reload the page and send a new link.', go: 'Reload', act: () => location.reload(), middle: true } });
            return;
          }
          launchFresh(m.pick);
          return;
        }
        if (sure && (m.truth || m.ack)) { duel?.hear(m); return; }
        if (!sure) duel?.hear(m);
      },
      gone(voluntary) {
        clearTimeout(hostWaitPick);
        if (!voluntary && mode === 'online' && duel && s.phase !== 'over') {
          // Unexpected drop: reserve the seat for 15 seconds with the last mutually confirmed state!
          reserved = { snap: duel.snapshot(), who: [...s.who], mid: matchId, until: Date.now() + 15000 };
          clearTimeout(reserveTimer);
          reserveTimer = setTimeout(() => { reserved = null; if (mode === 'warm') waitFor('Your friend is gone. The same link still works'); }, 15000);
          begin('warm', [mine, rival], 0);
          waitFor('Connection dropped · Holding seat (15s)');
        } else {
          clearReserve();
          begin('warm', [mine, rival], 0);
          waitFor('Your friend is gone. The same link still works');
        }
      },
      stuck() {}, busy() {},
    },
  });
});

function join() {
  wake(); fill();
  const waiting = (text) => show({ note: { title: 'Looking for your friend', text, middle: true } });
  waiting('They need to have the game open.');
  if (line) { line.retry(); return; }
  line = connect({
    code, host: false,
    on: {
      open() { waiting('Found them.'); line?.send({ pick: mine, v: R.VERSION }, true); },
      hear(m, sure) {
        if (sure && (m.go || m.resume) && m.v !== R.VERSION) {
          line?.close(true); line = null;
          show({ note: { title: 'One of you has an older version', text: 'Both reload the page and send a new link.', go: 'Reload', act: () => location.reload(), middle: true } });
        } else if (sure && m.resume) start(m.resume.state.seed, m.who, 1, m.mid, m.resume);
        else if (sure && m.go) start(m.go, m.who, 1, m.mid);
        else if (sure && (m.truth || m.ack)) duel?.hear(m);
        else if (!sure) duel?.hear(m);
      },
      gone(voluntary) {
        begin('home', ['saad', 'sharkas'], -1); hush();
        show({ note: { title: voluntary ? 'Your friend left the match' : 'Connection dropped', text: voluntary ? '' : 'Your seat is held for 15 seconds if they are still open.', go: 'Reconnect', act: join, middle: true } });
      },
      slow() { waiting('No answer yet. Ask them to open the game again.'); },
      stuck() { show({ note: { title: 'You cannot reach each other', text: 'Some mobile networks block direct links. Try again or switch one device to Wi-Fi.', go: 'Try again', act: join, middle: true } }); },
      busy() { line?.close(true); line = null; show({ note: { title: 'Two people are already playing here', text: '', go: 'Start my own', act: home, middle: true } }); },
    },
  });
}

function openFromHash() {
  const tag = location.hash.slice(1);
  if (isCode(tag)) {
    if (line && code === tag) return;
    line?.close(true); line = null; code = tag;
    show({ note: { title: 'Your friend wants to fight', text: 'Pick your fighter, then hit Fight.', pick: true, go: 'Fight', act: join, middle: true } });
  } else if (isDailyTag(tag)) {
    startDaily(tag);
  }
}
addEventListener('hashchange', openFromHash);

/* ---------- Time ---------- */

// One sixtieth of a second. Says whether the fight used the buttons: online it sometimes has to wait for the friend.
function advance() {
  if (!view.ready(s.who)) return true; // nobody fights before both figures are on stage: on a slow line they come some seconds after the page. What is pressed meanwhile is dropped
  if (mode === 'home') R.step(s, [R.computer(s, 0, minds[0], 0.7), R.computer(s, 1, minds[1], 0.7)], happened);
  else if (mode === 'cpu') { R.step(s, [own(), R.computer(s, 1, minds[1], diff)], happened); if (s.phase === 'ready') wantsMore = false; }
  else if (mode === 'practice') { R.step(s, [own(), R.computer(s, 1, minds[1], DUMMIES[dummyIdx][0])], happened); if (s.phase === 'ready') wantsMore = false; }
  else if (mode === 'daily') { R.step(s, [own(), R.computer(s, 1, minds[1], dailyRun?.spec.diff || 'normal')], happened); if (s.phase === 'ready') wantsMore = false; }
  else if (mode === 'warm') { R.step(s, [own(), sent ? R.computer(s, 1, minds[1], 'easy') : 0], happened); if (s.phase === 'ready') wantsMore = false; }
  else if (mode === 'pair') { const more = wantsMore ? R.AGAIN : 0; R.step(s, [buttons.bits & 0xffff | more, buttons.bits >> 16 | more], happened); if (s.phase === 'ready') wantsMore = false; }
  else if (duel) { const moved = duel.tick(own()); stuck = moved ? 0 : stuck + 1; s = duel.state; if (s.phase === 'ready') wantsMore = false; if (!matchActive && s.phase === 'ready' && s.score[0] === 0 && s.score[1] === 0) recordMatchBegin(); return moved; }
  if (!matchActive && PLAY_MODES.has(mode) && s.phase === 'ready' && s.score[0] === 0 && s.score[1] === 0) recordMatchBegin();
  return true;
}

let lastLobby = 0; let before = 0; const steps = createSteps();
function frame(now) {
  requestAnimationFrame(frame);
  if (mode === 'home') {
    if (now - lastLobby < 1000 / 20 - 0.6) return;
    lastLobby = now;
  }
  const took = (now - before) / 1000;
  const dt = Math.min(0.1, Math.max(0, took));
  before = now;
  if (mode !== 'home') view.keepUp(took);
  // Accumulate exact elapsed time at fixed 60 Hz (no 2.5ms rounding drift on 55/70/120 Hz screens!).
  steps(now, dt, (at) => { buttons.look(at); if (advance()) buttons.looked(); });
  light();
  view.draw(s, dt, me);
  words();
  if (mode !== 'home' && !sorry && view.lost(s.who)) { sorry = true; show({ note: { title: 'A fighter did not load', text: 'This happens when the connection is weak.', go: 'Reload', act: () => location.reload(), middle: true } }); }
}

setInterval(() => { if (document.hidden && duel) duel.again(); }, 400);
setInterval(async () => { if (mode === 'online' && line?.live) netRtt = await line.rtt(); }, 2000);
addEventListener('pagehide', () => line?.bye(false));
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); allUp(); } });

function clearHud() {
  const hud = $('hud'); const shown = !hud.hidden && !hud.classList.contains('off');
  const room = boxOf($('room')); const above = [document.querySelector('header'), $('keys')].filter((n) => n.getClientRects().length).map((n) => boxOf(n).bottom - room.top);
  const round = [...document.querySelectorAll('#pad button')].filter((n) => n.getClientRects().length).map((n) => room.right - boxOf(n).left);
  view.keepClear(shown ? room.bottom - boxOf(hud).top : 0, Math.max(0, ...above), Math.max(0, ...round), touch.matches && !$('pad').hidden);
}
function fit() {
  page = fitPage();
  const r = boxOf($('room'));
  view.size(r.width, r.height, Math.min(2, devicePixelRatio || 1));
  clearHud();
}
new ResizeObserver(fit).observe($('room'));
for (const on of [window, window.visualViewport]) on?.addEventListener('resize', fit);

if (isCode(location.hash.slice(1)) || isDailyTag(location.hash.slice(1))) openFromHash();
else show({ home: true });

requestAnimationFrame((now) => { before = now; requestAnimationFrame(frame); });
if (['localhost', '127.0.0.1'].includes(location.hostname)) {
  window.stageDive = { get s() { return s; }, get duel() { return duel; }, get mode() { return mode; }, get link() { return address(); }, get net() { return { rtt: netRtt, ...(duel?.stats || {}) }; }, view, R };
}
