import * as R from './sim.js?v=21';
import { createView, describeVenue, TINT } from './view3d.js?v=42';
import { getPortrait3D, onPortraitsReady } from './fighters3d.js?v=38';
import { createDuel, goOn, canAdvanceOnlineReady } from './duel.js?v=22';
import { connect, newCode, isCode } from './link.js?v=6';
import { createButtons, createSteps } from './buttons.js?v=4';
import { icon } from '../kvlt/draw.js?v=29';
import { WORLDS } from '../kvlt/bands.js?v=29';
import { play, wake, hush, setSound, setTune } from '../kvlt/sound.js?v=29';
import { createStageDiveTelemetry } from './telemetry.js?v=5';
import {
  PUBLIC_ROSTER, FIGHTER_SUMMARY, utcDayTag, formatDayDisplay,
  isTowerHash, parseTowerHash, formatTowerHash, resolveTowerSelection,
  buildTowerSchedule, createExhibitionDeck, createTowerRun,
  markStopStarted, resolveInterruptedRun,
  recordStopWin, recordStopLoss, isStaleDayRun, formatFightTime,
  loadActiveTowerRun, saveActiveTowerRun, clearActiveTowerRun,
  loadTowerBest, saveTowerBest,
} from './tower.js?v=2';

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
const put = (n, words) => { if (n && n.textContent !== words) n.textContent = words; };
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private window */ } return null; };
const safeStorage = (() => { try { return window.localStorage; } catch { return null; } })();

// Modes:
// - home: unobstructed AI exhibition (silent; 30 FPS demo cap)
// - watch: intentional full-rate AI exhibition spectator mode (sound honored)
// - tower: daily 5-stop progressive Fight Tower
// - warmup: optional adaptive no-win dummy drill before Tower Stop 1
// - cpu: single fight vs Easy/Normal/Hard/Expert CPU
// - practice: idle/block/attack drill (hazards off by default; also used for Tower "Practice against [name]")
// - daily: legacy #daily-YYYYMMDD seeded Soundcheck challenge (links & records preserved)
// - warm: waiting for friend on invite link
// - pair: local 2P on one keyboard
// - online: WebRTC rollback 1v1 with readiness sync
const exhibitionDeck = createExhibitionDeck();
let firstEx = exhibitionDeck.next();
let mode = 'home';
let me = -1;
let s = R.create(firstEx.venueSeed, firstEx.who);
let duel = null; let line = null; let code = '';

// Jassmin is a secret until somebody clicks Saad seven times. From then on this browser knows her.
const SECRET = 'jassmin'; const CLICKS = 7; let found = store('stage-dive-jassmin') === '1'; let knocks = 0; let foundAt = -9999;
if (found) { ROSTER.push(SECRET); view.meet(); }
const savedWho = store('stage-dive-who');
let mine = ROSTER.includes(savedWho) ? savedWho : 'saad';
let rival = other(mine);

// Practice-first single-fight selector ('practice' | 'easy' | 'normal' | 'hard' | 'expert'), saved separately from Tower
const DIFF_IDS = Object.keys(R.DIFFICULTIES);
const SINGLE_CHOICES = ['practice', ...DIFF_IDS];
const savedSingle = store('stage-dive-single-diff');
let singleChoice = SINGLE_CHOICES.includes(savedSingle) ? savedSingle : 'practice';
let diff = DIFF_IDS.includes(singleChoice) ? singleChoice : 'normal';

const DUMMIES = [['stand', 'Dummy: Stand'], ['block', 'Dummy: Block'], ['attack', 'Dummy: Attack']];
let dummyIdx = 0;
let practiceHazards = false;
let setupOpen = false;
let setupTab = 'tower'; // 'tower' | 'practice' | 'friend'
let demoPaused = calm.matches;
let homeFps = 30;
let bootDone = false;
let bootRevealed = false;
let pendingHashAction = null;

// Fight Tower state — immediately resolve any interrupted mid-fight reload so reloading cannot bypass retries/ranking
let towerDay = utcDayTag();
let towerShared = false;
let towerRun = loadActiveTowerRun(safeStorage);
if (towerRun?.inFight) {
  towerRun = resolveInterruptedRun(towerRun);
  saveActiveTowerRun(safeStorage, towerRun);
}
let towerSchedule = buildTowerSchedule(towerRun?.day || towerDay, PUBLIC_ROSTER.includes(towerRun?.fighter) ? towerRun.fighter : (PUBLIC_ROSTER.includes(mine) ? mine : 'saad'));
let towerReturnPractice = false;
let towerStopStartTick = 0;
let towerCardState = null; // null | 'between' | 'loss' | 'poster'
let towerPosterFighter = null;
let towerWarnPending = null; // { day, fighter } when confirming overwrite of an unfinished run
let warmupStep = { moved: false, hit: false, shot: false, transformed: false };

// Runtime fight state
let minds = [{ r: 5 }, { r: 9 }]; let stuck = 0; let wantsMore = false; let sorry = false;
let solos = 0; let rolls = 0; let meals = 0; let backs = 0; let shocks = 0; let away = false;
let matchId = 0; let reserved = null; let reserveTimer = 0; let hostWaitPick = 0; let netRtt = null; let dailyRun = null;
let peerReady = false; let localReadySent = false; let pendingLaunch = null;

const PLAY_MODES = new Set(['cpu', 'practice', 'daily', 'pair', 'online', 'tower']);
const telemetry = createStageDiveTelemetry({ initialCharacter: mine, jassminUnlocked: found });
let matchActive = false; let matchStartSec = 0; let lastBossKey = '';
let wasBossReady = [false, false];

function currentWinTarget() {
  if (mode === 'tower' && towerRun && !towerRun.completed) {
    return towerSchedule.stops[towerRun.stopIdx]?.wins || R.WIN;
  }
  return R.WIN;
}

function recordMatchBegin() {
  if (!PLAY_MODES.has(mode)) return;
  matchActive = true;
  matchStartSec = telemetry.durationSec();
  lastBossKey = '';
  const character = me >= 0 ? s.who[me] : s.who[0];
  const opponent = me >= 0 ? s.who[1 - me] : s.who[1];
  const difficulty = mode === 'cpu' ? diff
    : mode === 'tower' ? (towerSchedule.stops[towerRun?.stopIdx ?? 0]?.diff || 'normal')
      : mode === 'daily' ? (dailyRun?.spec?.diff || 'normal') : '';
  const seat = mode === 'online' ? (me === 0 ? 'host' : 'guest') : '';
  telemetry.trackMatchStart({ mode, character, opponent, difficulty, seat, pairSecond: mode === 'pair' ? opponent : '' });
}

/* ---------- Legacy Daily Soundcheck (preserved for #daily-YYYYMMDD links & saved records) ---------- */

const isDailyTag = (h) => /^daily-\d{8}$/.test(h);
const todayDailyTag = () => `daily-${utcDayTag()}`;
function dailySpec(tag) {
  let h = 2166136261;
  for (let i = 0; i < tag.length; i += 1) h = Math.imul(h ^ tag.charCodeAt(i), 16777619);
  const seed = (h >>> 0) || 1;
  const pub = ['saad', 'sharkas', 'clem', 'adi', ...(tag < 'daily-20270102' ? [] : ['bursheh']), ...(tag < 'daily-20270103' ? [] : ['hazza3'])];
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
  if (e.code === 'Escape' && setupOpen) { e.preventDefault(); closeSetup(); return; }
  const known = mode === 'pair' ? PAIR[0][e.code] || PAIR[1][e.code] : ALONE[e.code];
  if (!known || mode === 'home' || mode === 'watch' || !bootDone || towerCardState || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, output')) return;
  if (e.target.closest?.('button, a') && e.code !== 'Enter' && e.code !== 'Space') e.target.blur?.();
  else if (e.target.closest?.('button, a')) return;
  e.preventDefault(); if (loud) wake(); buttons.keyDown(e.code, when(e));
});
$('screen').addEventListener('pointerdown', () => { if (document.activeElement?.closest?.('button, a')) document.activeElement.blur(); });
addEventListener('keyup', (e) => { buttons.keyUp(e.code, when(e)); });
addEventListener('blur', allUp);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat && !e.target.closest?.('input, textarea')) $('sound').click(); });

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
  e.preventDefault(); if (loud) wake(); try { e.target.releasePointerCapture(e.pointerId); } catch { /* none */ }
  if (!e.target.closest('#stick')) touched(e, 'tap'); else if (!thumb) steer(e);
});
addEventListener('pointermove', (e) => { if (thumb?.id === e.pointerId) steer(e); else if (buttons.has(e.pointerId)) touched(e); });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { if (thumb?.id === e.pointerId) letGo(); if (buttons.lift(e.pointerId, when(e))) light(); });
for (const on of [window, root]) on.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
for (const type of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(type, (e) => { if (!e.target.closest?.('output')) e.preventDefault(); }, { passive: false });

/* ---------- Sound (silent on loading/auto-exhibition, distinct priority cues, multi-hit throttle) ---------- */

let loud = store('stage-dive-mute') !== '1';
let audioEpoch = 0;
const lastCueAt = {};
const canSound = () => bootDone && loud && mode !== 'home';
const drawSound = () => {
  setSound(loud ? 0.7 : 0);
  put($('sound'), loud ? 'Sound: On' : 'Sound: Off');
  $('sound').setAttribute('aria-pressed', String(loud));
};
drawSound();
setTune(WORLDS.orphic.tune);
$('sound').addEventListener('click', () => {
  loud = !loud;
  store('stage-dive-mute', loud ? '0' : '1');
  drawSound();
  if (!loud) hush();
  else if (mode !== 'home') wake();
  $('sound').blur();
});

function playThrottled(group, minMs, fn) {
  if (!canSound()) return;
  const now = performance.now();
  if (now - (lastCueAt[group] || 0) < minMs) return;
  lastCueAt[group] = now;
  fn();
}

function silenceAndResetAudio() {
  audioEpoch += 1;
  hush();
}

const NOISE = {
  // Distinct high-priority cues: guard break, incoming boss specials, KO, victory
  break: () => { play('glass'); play('drum', 'snare'); },
  ko: () => { play('drop'); play('drum', 'crash'); },
  bats: () => { play('drum', 'crash'); play('drop'); },
  slam: () => { play('drum', 'crash'); play('drop'); },
  stampede: () => play('drum', 'crash'),
  pounce: () => play('drum', 'crash'),
  blast: () => { play('drum', 'crash'); play('drop'); },
  scream: () => { play('glass'); play('drum', 'crash'); },
  grab: () => play('drum', 'kick'),
  // Throttled multi-hit & tick sounds so rapid combos / DoTs never machine-gun
  hurt: (who, k) => playThrottled('hurt', 80, () => play(k > 7 ? 'drop' : 'buy')),
  sip: () => playThrottled('multi', 95, () => play('tap')),
  claw: () => playThrottled('multi', 95, () => play('buy')),
  scratch: () => playThrottled('dot', 140, () => play('tap')),
  jolt: () => playThrottled('dot', 110, () => play('tap', true)),
  sear: () => playThrottled('dot', 140, () => play('tap')),
  swing: (who, k) => { if (k !== R.JAB2) playThrottled('swing', 75, () => play('tap')); },
  // Standard combat & stage cues
  frame: () => play('tap'), shatter: () => play('glass'), splat: () => play('tap'),
  dye: () => play('buy'), dyePop: () => play('gear'), empty: () => play('drum', 'hat'),
  spring: () => play('tap', true), smash: () => play('drop'), chip: () => play('drop'),
  block: () => playThrottled('block', 75, () => play('drum', 'hat')),
  miss: () => play('tap'), hot: () => play('buy'), douse: () => play('tap', true),
  chili: () => play('tap'), eat: () => play('gear'), paint: () => play('tap', true),
  zap: () => playThrottled('status', 90, () => { play('tap', true); play('buy'); }),
  clack: () => play('tap'), bite: () => play('buy'),
  goo: () => playThrottled('status', 90, () => { play('tap'); play('buy'); }),
  loose: () => play('tap', true), plop: () => play('tap'), catch: () => play('tap', true),
  bleed: () => play('buy'), bruise: () => play('buy'), daze: () => play('glass'),
  shoot: () => playThrottled('shoot', 70, () => play('tap')),
  tug: () => playThrottled('tug', 70, () => play('tap')),
  bat: () => play('tap', true), clash: () => { play('drum', 'snare'); play('buy'); },
  throw: () => play('tap', true), caught: () => play('buy'), quake: () => play('drop'), take: () => play('gear'),
  solo: (who) => {
    const id = s.who[who];
    if (id === 'saad') play('solo', 'saad');
    else if (id === 'clem') { play('glass'); play('solo', 'clem'); }
    else if (id === 'bursheh') { play('drop'); play('solo', 'bursheh'); }
    else { play('drum', 'crash'); play('drop'); }
  },
  crack: () => play('buy'), fall: () => play('drop'),
  point: () => {
    // Avoid overlapping point & match-over victory fanfare on deciding round
    const winT = currentWinTarget();
    if (Math.max(s.score[0], s.score[1]) < winT) play('drop');
  },
  over: () => { play('trophy'); },
  bounce: () => play('tap'),
};

const GONE = {
  saad: ['Saad is outside, tuning', 'Saad finished tomorrow’s solo early', 'The green half left four bars ago', 'Saad’s goths carried him to the merch table', 'Security walked Saad out'],
  sharkas: ['Adam is outside with the lantern', 'First the sharkas left, then Adam', 'Mum asked if Adam has eaten', 'The cemetery wants its wristbands back', 'The cats are singing backing outside'],
  clem: ['Clem is still holding that note outside', 'Every glass in the venue just gave up', 'Clem went outside to varnish the canvas', 'The gallery critics carried Clem out', 'Every dog in town asked for Clem’s setlist'],
  bursheh: ['Bursheh is outside, coiling cables', 'The beard left first, Bursheh right behind it', 'Somebody muted Bursheh', 'Bursheh went to buy batteries', 'Nobody heard the bassist leave'],
  hazza3: ['Hazza3 is outside, finishing the pizza', 'Somebody ordered Hazza3 to go', 'Hazza3 went to get the fries', 'The puffer jacket broke the fall', 'Hazza3 will be there in thirty minutes'],
  adi: ['Adi is outside, still running', 'Adi said sorry and left', 'Adi went to get his ball back', 'Adi is explaining tie-breaks to security', 'Adi ran home. It is in Canada'],
  jassmin: ['Jassmin is outside, feeding the cat', 'Jassmin’s nails were not dry yet', 'Jassmin went to buy more peppers', 'The street cat walked Jassmin home', 'Security asked Jassmin for the same red'],
};

let joke = '';
function happened(what, who, x, y, k) {
  view.event(what, who, x, y, s, k);
  if (canSound()) NOISE[what]?.(who, k);

  if (mode === 'warmup' && who === 0) {
    if (what === 'swing') warmupStep.hit = true;
    if (what === 'shoot') warmupStep.shot = true;
    if (what === 'solo') warmupStep.transformed = true;
  }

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
  if (what === 'fight' && dailyRun?.done) show({});
  if ((what === 'dye' || what === 'bleed' || what === 'daze' || what === 'bruise' || what === 'hot' || what === 'zap' || what === 'goo') && who === 0 && dailyRun) dailyRun.didStatus = true;

  if (what === 'over') {
    // Capture the fought Tower stop BEFORE handleTowerFightOver advances stopIdx so telemetry logs the fought difficulty!
    const foughtTowerStop = mode === 'tower' && towerRun && !towerRun.completed
      ? towerSchedule.stops[Math.min(towerSchedule.stops.length - 1, towerRun.stopIdx)]
      : null;
    if (matchActive && PLAY_MODES.has(mode)) {
      matchActive = false;
      const character = me >= 0 ? s.who[me] : s.who[0];
      const opponent = me >= 0 ? s.who[1 - me] : s.who[1];
      const difficulty = mode === 'cpu' ? diff
        : mode === 'tower' ? (foughtTowerStop?.diff || 'normal')
          : mode === 'daily' ? (dailyRun?.spec?.diff || 'normal') : '';
      telemetry.trackMatchEnd({
        mode, character, opponent, difficulty,
        won: me >= 0 && s.won === me,
        scoreSelf: me >= 0 ? s.score[me] : s.score[0],
        scoreOpp: me >= 0 ? s.score[1 - me] : s.score[1],
        matchDurationSec: Math.max(0, telemetry.durationSec() - matchStartSec),
      });
    }
    if (dailyRun && mode === 'daily') { if (dailyRun.done) dailyDone(); else checkDailyComplete(); }
    if (mode === 'tower' && towerRun && !towerRun.completed) handleTowerFightOver(s.won === 0);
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
  const { tag } = dailyRun.spec; const log = loadDailyLog(tag); dailyRun.ms = Math.round(s.t * R.SECOND * 1000);
  if (!log.bestMs || dailyRun.ms <= log.bestMs) { log.bestMs = dailyRun.ms; saveDailyLog(tag, log); } dailyRun.best = log.bestMs;
  if (canSound()) play('trophy'); dailyDone();
}
function dailyDone() {
  const { ms, best, spec } = dailyRun; const sec = (v) => (v / 1000).toFixed(1);
  show({ note: { title: ms === best ? `Done in ${sec(ms)} seconds, your best today` : `Done in ${sec(ms)} seconds. Your best today: ${sec(best)}`, line: true, go: 'Send to a friend', act: () => shareDaily(spec.tag) } });
}

/* ---------- Words & Bottom Battle HUD ---------- */

const SPECIAL = { sharkas: 'Cannon', bursheh: 'Bite', adi: 'Stampede', hazza3: 'Smash', jassmin: 'Pounce' };
const BOSS_NAME = { saad: 'Skull Octopus', sharkas: 'Megatron of Cats', clem: 'Pain Canvas', bursheh: 'The Vampire', adi: 'The Moose', hazza3: 'The Orange Brute', jassmin: 'Street Cat' };
const KEYNAMES = {
  warm: [[['WASD', 'move'], ['S', 'block'], ['S+J', 'lift'], ['Run+S+J', 'slide'], ['J', 'hit'], ['K', 'shoot'], ['L', 'dash'], ['I', 'boss']]],
  pair: [[['WASD', 'move'], ['S', 'block'], ['F', 'hit'], ['G', 'shoot'], ['H', 'dash'], ['T', 'boss']], [['Arrows', 'move'], ['↓', 'block'], ['K', 'hit'], ['L', 'shoot'], [';', 'dash'], ['O', 'boss']]],
};

function offStage(p) { const [a, z] = R.edges(s); return !p.ground && !p.carried && !p.stun && z > a && p.y > 200 && (p.x < a - 12 || p.x > z + 12); }

function warmupHint() {
  const isTouch = touch.matches;
  if (!warmupStep.moved) return isTouch ? 'Move across the stage with the left stick' : 'Move with A / D (or ← / →)';
  if (!warmupStep.hit) return isTouch ? 'Tap Hit to strike the dummy' : 'Try Hit · press J';
  if (!warmupStep.shot) return isTouch ? 'Tap Shoot to fire your signature attack' : 'Try Shoot · press K';
  if (!warmupStep.transformed) return isTouch ? 'Tap Fill boss, then Boss to transform' : 'Press Fill boss, then I to transform';
  return 'Ready. Hit Start Fight 1.';
}

function fightHint() {
  if (mode === 'warmup') return warmupHint();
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
  return messages.filter(Boolean).join('   /   ');
}

function updateExhibitionHeader() {
  const showBar = mode === 'home' || mode === 'watch';
  $('home-bar').hidden = !showBar;
  if (showBar) {
    put($('ex-match'), `${NAME[s.who[0]]} vs ${NAME[s.who[1]]}`);
    put($('ex-venue'), describeVenue(s.venue));
  }
}

function words() {
  updateExhibitionHeader();
  const [A, C] = [s.who[0], s.who[1]].map((w) => NAME[w]);
  let big = ''; let small = '';
  const you = me >= 0 ? s.who[me] : null;
  const win = s.won >= 0 ? NAME[s.who[s.won]] : '';
  const first = !(s.score[0] + s.score[1]);
  const liveFight = mode !== 'home' && mode !== 'watch';

  if (liveFight && !towerCardState) {
    const stop = mode === 'tower' && towerRun ? towerSchedule.stops[towerRun.stopIdx] : null;
    const sub = mode === 'tower' && stop ? `Fight ${stop.index + 1} of 5 · ${stop.headliner ? 'Headliner' : stop.label}`
      : mode === 'warmup' ? 'Warm up · Idle rival'
        : mode === 'daily' && dailyRun ? dailyRun.spec.title
          : mode === 'cpu' ? R.DIFFICULTIES[diff].short
            : mode === 'practice' ? 'Practice' : '';
    if (s.phase === 'ready') {
      const waitingOnline = mode === 'online' && !canAdvanceOnlineReady({ localReady: localReadySent, peerReady, phase: s.phase, t: s.t });
      big = s.wait < 64 ? (first ? (stop?.headliner ? `HEADLINER · ${C}` : `${A} vs ${C}`) : 'Next round') : '';
      const onlineNote = waitingOnline ? (localReadySent ? 'Waiting for opponent…' : 'Getting stage ready…') : '';
      small = [onlineNote, describeVenue(s.venue), sub, first && you ? (mode === 'online' && you !== mine ? `${NAME[mine]} is taken, you are ${NAME[you]}` : `You are ${NAME[you]}`) : ''].filter(Boolean).join(' · ');
    }
    if (s.phase === 'fight' && s.round < 40 && mode !== 'warmup') big = 'Fight';
    if (s.phase === 'point') { big = `${win} wins the round`; small = joke; }
    if (s.phase === 'fight') {
      small = fightHint() || (mode === 'tower' && stop && first && s.round < 240 ? stop.tip : '') || (dailyRun && first && s.round < 260 ? dailyRun.spec.title : '');
    }
    if (s.phase === 'over' && mode !== 'tower') {
      big = `${win} wins`;
      small = wantsMore ? 'Waiting for your friend' : mode === 'online' && s.again[1 - me] ? 'Your friend wants to play again' : '';
    }
    if (mode === 'online' && stuck > 50) small = 'Waiting for your friend’s device';
    if (mode === 'online' && !peerReady && s.phase === 'ready') small = 'Syncing stage with your friend…';
    if (dailyRun?.done && !$('note').hidden) big = '';
    if (!view.ready(s.who) || !view.bossReady(s.who)) small = 'Preparing fighters…';
    if (view.lost(s.who)) big = small = '';
  }

  put($('big'), big); put($('small'), small);
  $('big').style.color = win && (s.phase === 'point' || s.phase === 'over') ? `var(--${{ sharkas: 'adam' }[s.who[s.won]] || s.who[s.won]})` : '';
  const again = s.phase === 'over' && liveFight && mode !== 'tower' && !wantsMore;
  if ($('again').hidden === again) $('again').hidden = !again;
  const keys = !touch.matches && liveFight && !towerCardState && $('note').hidden && (mode === 'warm' || mode === 'cpu' || mode === 'practice' || mode === 'warmup' || mode === 'tower' || mode === 'daily' || first);
  if ($('keys').hidden === keys) { $('keys').hidden = !keys; clearHud(); }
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
    g.fillStyle = STUDIO[id] || '#11161a';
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
  const showHud = mode !== 'home' && mode !== 'watch' && !towerCardState;
  if ($('hud').hidden === showHud) { $('hud').hidden = !showHud; clearHud(); }
  if (!showHud) return;
  const winTarget = currentWinTarget();
  sides.forEach((q, i) => {
    const p = s.p[i];
    const id = s.who[i];
    if (q.id !== id) {
      q.id = id;
      paintPortraitInto(q.c, id);
      q.n.dataset.who = id;
      put(q.n.querySelector('.name'), NAME[id]);
    }
    q.picks.forEach((n, k) => {
      n.hidden = k >= winTarget;
      n.classList.toggle('on', s.score[i] > k);
    });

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
    // Distinct Boss Ready audio edge trigger for player's fighter (once per fill)
    if (isBanked && !wasBossReady[i] && s.phase === 'fight' && (me === i || (me < 0 && mode === 'pair'))) {
      if (canSound()) play('gold');
    }
    wasBossReady[i] = isBanked;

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
  const drillMode = mode === 'practice' || mode === 'warmup';
  $('charge').disabled = !drillMode || !['ready', 'fight'].includes(s.phase) || !!s.p[0].solo || s.p[0].charge >= R.FULL;
  $('pad').classList.toggle('rescue', me >= 0 && !!s.p[me].carried);
  $('pad').classList.toggle('off', s.phase === 'over');
}

$('again').addEventListener('click', () => {
  if (mode === 'daily' && dailyRun) { startDaily(dailyRun.spec.tag); return; }
  wantsMore = true; if (loud) wake(); $('again').blur();
});

/* ---------- Screen & Panel State Management ---------- */

function updateDockLabel() {
  const active = towerRun && !towerRun.completed;
  put($('open-tower'), active ? `Continue · Fight ${towerRun.stopIdx + 1}/5` : 'Fight Tower');
  $('demo-toggle').hidden = !calm.matches && !demoPaused;
  put($('demo-toggle'), demoPaused ? 'Play demo' : 'Pause demo');
}

function show({ home = false, note = null, towerCard = false } = {}) {
  const isHome = home && mode === 'home';
  const isWatch = mode === 'watch';
  const isDrill = mode === 'practice' || mode === 'warmup';
  $('dock').hidden = !isHome || setupOpen || !!note;
  $('home').hidden = !isHome || !setupOpen;
  $('setup-scrim').hidden = !isHome || !setupOpen;
  $('tower-card').hidden = !towerCard;
  $('leave').hidden = isHome;
  put($('leave'), isWatch ? 'Back' : 'Leave');
  $('watch-next').hidden = !isWatch;
  $('tower-start-btn').hidden = mode !== 'warmup';
  $('tower-back-btn').hidden = !(mode === 'practice' && towerReturnPractice);
  $('charge').hidden = !isDrill;
  $('dummy').hidden = mode !== 'practice';
  $('hazards').hidden = mode !== 'practice';
  $('venue').hidden = isHome || isWatch || mode === 'online' || mode === 'daily' || mode === 'tower' || mode === 'warmup';

  const padHidden = isHome || isWatch || towerCard || !touch.matches || !!note?.middle;
  if ($('pad').hidden !== padHidden) { $('pad').hidden = padHidden; clearHud(); }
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
  view.setLobby(mode === 'home');
  updateDockLabel();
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

function begin(next, who, seat, seed = Math.random() * 2 ** 31, { resumed = false, earlyMeter = false, headliner = '' } = {}) {
  allUp();
  mode = next; me = seat; duel = null; s = R.create(seed, who);
  wantsMore = false; stuck = 0; solos = 0; joke = ''; sorry = false; netRtt = null; matchActive = false;
  wasBossReady = [false, false];
  towerCardState = null;
  if (next !== 'daily') dailyRun = null;
  if (next !== 'practice') towerReturnPractice = false;
  if (earlyMeter) {
    s.phase = 'fight';
    s.wait = 0;
    s.p[0].charge = 760;
    s.p[1].charge = 760;
  }
  view.clear();
  view.setHeadliner(headliner);
  view.setLobby(next === 'home');
  minds = [{ r: 5 + (seed | 0) }, { r: 9 + (seed | 0) }];
  if (PLAY_MODES.has(next) && !resumed) recordMatchBegin();
}

function clearReserve() { clearTimeout(reserveTimer); reserved = null; clearTimeout(hostWaitPick); }

function startNextExhibition({ earlyMeter = false } = {}) {
  const draw = exhibitionDeck.next();
  view.prepareVenue(draw.venueSeed);
  begin(mode === 'watch' ? 'watch' : 'home', draw.who, -1, draw.venueSeed, { earlyMeter });
  if (mode === 'watch') {
    s.phase = 'fight';
    s.wait = 0;
  }
}

function home({ keepExhibition = false } = {}) {
  clearReserve();
  line?.close(true); line = null; code = '';
  peerReady = false; localReadySent = false; pendingLaunch = null;
  towerCardState = null;
  setupOpen = false;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  silenceAndResetAudio();
  if (!keepExhibition || mode !== 'home') {
    const draw = exhibitionDeck.next();
    begin('home', draw.who, -1, draw.venueSeed, { earlyMeter: true });
  } else {
    view.setHeadliner('');
    view.setLobby(true);
  }
  show({ home: true });
}

$('leave').addEventListener('click', () => {
  // Leaving an active Tower fight counts as an interrupted attempt & marks the run unranked (consistent with reload).
  if (mode === 'tower' && towerRun && !towerRun.completed && towerRun.inFight) {
    towerRun = resolveInterruptedRun(towerRun);
    saveActiveTowerRun(safeStorage, towerRun);
  }
  home();
});
$('venue').addEventListener('click', () => {
  if (mode === 'online' || mode === 'daily' || mode === 'tower' || mode === 'warmup') return;
  R.newPlace(s);
  $('venue').blur();
});

const fill = () => {
  if (!touch.matches || document.fullscreenElement) return;
  Promise.resolve(root.requestFullscreen?.({ navigationUI: 'hide' })).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
};
addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse' && !e.target.closest?.('a, #note-go')) fill(); });

/* ---------- Setup Drawer (Tower / Practice / Play a Friend) ---------- */

const setlistCanvases = [];
const whoCanvases = [];
for (const b of $('who').children) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  paintPortraitInto(c, b.dataset.who);
  whoCanvases.push([c, b.dataset.who]);
  b.prepend(c);
  if (b.dataset.who === 'saad') b.addEventListener('pointerdown', () => { if (setupTab !== 'tower') knock(c); });
  b.addEventListener('click', (e) => {
    if (b.dataset.who === 'saad' && !e.detail && setupTab !== 'tower') knock(c);
    if (b.dataset.who === 'saad' && performance.now() - foundAt < 1200) return;
    if (setupTab === 'tower' && !PUBLIC_ROSTER.includes(b.dataset.who)) return;
    mine = b.dataset.who;
    store('stage-dive-who', mine);
    if (rival === mine) rival = other(mine);
    telemetry.trackCharacterSelect(mine, 'self');
    if (setupTab === 'tower') {
      towerWarnPending = null;
      refreshTowerSetup();
    }
    chosen();
  });
}

function settle(latest) { if (getPortrait3D(SECRET) || performance.now() > latest) requestAnimationFrame(() => { foundAt = performance.now(); }); else setTimeout(settle, 80, latest); }
function knock(face) {
  if (found) return; knocks += 1; const near = knocks - (CLICKS - 4);
  if (near === 0) { if (loud) wake(); view.meet(); }
  if (knocks < CLICKS) { if (near > 0 && !calm.matches) face.animate([0, -1, 1, -1, 0].map((k) => ({ transform: `translateX(${k * near}px) rotate(${k * near * 1.5}deg)` })), 220); return; }
  found = true; foundAt = Infinity; settle(performance.now() + 5000); store('stage-dive-jassmin', '1'); ROSTER.push(SECRET);
  mine = SECRET; rival = 'saad'; store('stage-dive-who', mine);
  telemetry.trackSecretUnlock(SECRET);
  put($('setup-sub'), 'You found Jassmin.'); $('who').classList.add('found');
  if (loud) { wake(); play('trophy'); }
  chosen();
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
    singleChoice = b.dataset.diff;
    store('stage-dive-single-diff', singleChoice);
    if (DIFF_IDS.includes(singleChoice)) diff = singleChoice;
    chosen();
  });
}

onPortraitsReady(() => {
  for (const [c, who] of whoCanvases) paintPortraitInto(c, who);
  for (const [c, who] of setlistCanvases) paintPortraitInto(c, who);
  for (const q of sides) if (q.id) paintPortraitInto(q.c, q.id);
  if (towerPosterFighter && $('tc-portrait')) paintPortraitInto($('tc-portrait'), towerPosterFighter);
});

function activeTowerFighter() {
  return PUBLIC_ROSTER.includes(mine) ? mine : 'saad';
}

function chosen() {
  const towerPick = setupTab === 'tower';
  const selected = towerPick ? activeTowerFighter() : mine;
  for (const b of $('who').children) {
    b.hidden = b.dataset.who === SECRET && (!found || towerPick);
    b.setAttribute('aria-pressed', String(b.dataset.who === selected));
  }
  put($('who-detail'), `${NAME[selected]} · ${FIGHTER_SUMMARY[selected]}`);
  $('vs').hidden = setupTab === 'tower' || (setupTab === 'friend' && touch.matches);
  for (const b of $('vs').querySelectorAll('button')) {
    const same = b.dataset.who === selected;
    b.hidden = same || (b.dataset.who === SECRET && !found);
    b.setAttribute('aria-pressed', String(b.dataset.who === rival));
  }
  for (const b of $('diff').querySelectorAll('button')) {
    b.setAttribute('aria-pressed', String(b.dataset.diff === singleChoice));
  }
  put($('single-go'), singleChoice === 'practice' ? 'Start Practice' : `Fight CPU · ${R.DIFFICULTIES[singleChoice].short}`);
}

function renderSetlist(ol, schedule, clearedIndices, activeIdx) {
  ol.replaceChildren();
  schedule.stops.forEach((st, idx) => {
    const li = document.createElement('li');
    const isDone = clearedIndices.includes(idx);
    const isNext = idx === activeIdx;
    if (isDone) li.classList.add('done');
    if (isNext) li.classList.add('next');
    if (st.headliner) li.classList.add('headliner');
    const num = document.createElement('span');
    num.className = 'sl-num';
    num.textContent = isDone ? '✓' : String(idx + 1);
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    paintPortraitInto(c, st.rival);
    setlistCanvases.push([c, st.rival]);
    const info = document.createElement('div');
    info.className = 'sl-info';
    const nm = document.createElement('b');
    nm.className = 'sl-name';
    nm.textContent = st.headliner ? `${NAME[st.rival]} · Headliner` : NAME[st.rival];
    const vn = document.createElement('span');
    vn.className = 'sl-venue';
    vn.textContent = describeVenue(st.venueSeed);
    info.append(nm, vn);
    const tag = document.createElement('span');
    tag.className = 'sl-tag';
    const diffShort = st.diff === 'normal_plus' ? 'Normal+' : R.DIFFICULTIES[st.diff].short;
    tag.textContent = `${diffShort} · ${st.wins === 1 ? '1 rd' : `FT${st.wins}`}`;
    li.append(num, c, info, tag);
    ol.append(li);
  });
}

function refreshTowerSetup() {
  const today = utcDayTag();
  const picked = activeTowerFighter();
  const hasSaved = towerRun && !towerRun.completed;
  const sameSaved = hasSaved && towerRun.fighter === picked && towerRun.day === towerDay;
  const staleSaved = hasSaved && isStaleDayRun(towerRun, today);

  const showDay = sameSaved ? towerRun.day : towerDay;
  const sched = buildTowerSchedule(showDay, picked);
  towerSchedule = sched;

  setlistCanvases.length = 0;
  const cleared = sameSaved ? towerRun.cleared : [];
  const nextIdx = sameSaved ? towerRun.stopIdx : 0;
  renderSetlist($('tower-setlist'), sched, cleared, nextIdx);

  put($('tower-date'), `${formatDayDisplay(showDay)}${towerShared && !sameSaved ? ' · Shared' : (staleSaved && sameSaved ? ' · Saved' : '')}`);
  const best = loadTowerBest(safeStorage, showDay, picked);
  put($('tower-best'), best ? `Best: ${best.retries} ${best.retries === 1 ? 'retry' : 'retries'} · ${best.reliable ? formatFightTime(best.activeTicks) : 'Unranked'}` : '');

  const nextStop = sched.stops[nextIdx] || sched.stops[0];
  put($('tower-tip'), `Next vs ${NAME[nextStop.rival]}: ${nextStop.tip}`);

  $('tower-warn').hidden = !towerWarnPending;
  if (towerWarnPending) {
    put($('tower-warn-text'), `Replace unfinished ${NAME[towerRun.fighter]} run (Fight ${towerRun.stopIdx + 1}/5, ${formatDayDisplay(towerRun.day)}) with ${NAME[towerWarnPending.fighter]} (${formatDayDisplay(towerWarnPending.day)})?`);
    put($('tower-warn-yes'), towerWarnPending.day === today ? 'Start today’s lineup' : 'Start this lineup');
  }

  if (sameSaved) {
    put($('tower-go'), `Continue · Fight ${towerRun.stopIdx + 1} of 5`);
    $('tower-warm').hidden = towerRun.stopIdx > 0;
    $('tower-reset').hidden = false;
    put($('tower-reset'), staleSaved ? 'Switch to today’s lineup' : 'Restart lineup');
  } else {
    put($('tower-go'), 'Start tower');
    $('tower-warm').hidden = false;
    $('tower-reset').hidden = true;
  }
}

function openSetup(tab, { sharedTower = null } = {}) {
  if (mode !== 'home') {
    clearReserve();
    line?.close(true); line = null; code = '';
    silenceAndResetAudio();
    begin('home', exhibitionDeck.next().who, -1, undefined, { earlyMeter: true });
  }
  setupTab = tab;
  setupOpen = true;
  towerWarnPending = null;
  $('panel-tower').hidden = tab !== 'tower';
  $('panel-practice').hidden = tab !== 'practice';
  $('panel-friend').hidden = tab !== 'friend';

  if (tab === 'tower') {
    put($('setup-title'), 'Fight Tower');
    put($('setup-sub'), '');
    const resolved = resolveTowerSelection({ shared: sharedTower, savedRun: towerRun, today: utcDayTag(), defaultFighter: mine });
    towerDay = resolved.day;
    towerShared = resolved.shared;
    mine = resolved.fighter;
    if (rival === mine) rival = other(mine);
    refreshTowerSetup();
  } else if (tab === 'practice') {
    put($('setup-title'), 'Practice & Single Fight');
    put($('setup-sub'), '');
  } else {
    put($('setup-title'), 'Play a Friend');
    put($('setup-sub'), touch.matches ? 'Send a link to fight online.' : 'Send a link, or share this keyboard.');
  }
  chosen();
  show({ home: true });
}

function closeSetup() {
  if (!setupOpen) return;
  setupOpen = false;
  towerWarnPending = null;
  show({ home: true });
}

$('open-tower').addEventListener('click', () => { if (loud) wake(); openSetup('tower'); });
$('open-practice').addEventListener('click', () => { if (loud) wake(); openSetup('practice'); });
$('open-friend').addEventListener('click', () => { if (loud) wake(); openSetup('friend'); });
$('open-watch').addEventListener('click', () => {
  if (loud) wake();
  setupOpen = false;
  mode = 'watch';
  view.setLobby(false);
  if (s.phase === 'over' || s.phase === 'point') startNextExhibition({ earlyMeter: false });
  show({ home: false });
});
$('watch-next').addEventListener('click', () => {
  startNextExhibition({ earlyMeter: false });
  $('watch-next').blur();
});
$('demo-toggle').addEventListener('click', () => {
  demoPaused = !demoPaused;
  updateDockLabel();
  $('demo-toggle').blur();
});
$('setup-back').addEventListener('click', closeSetup);
$('setup-scrim').addEventListener('click', closeSetup);

/* ---------- Fight Tower Flow (Warm-Up, Stops 1-5, Retry, Practice Rival, Concert Poster) ---------- */

async function ensurePairWarm(who, venueSeed) {
  await view.waitWarm();
  view.prepareVenue(venueSeed);
  if (!view.ready(who) || !view.bossReady(who)) {
    const deadline = performance.now() + 8000;
    while ((!view.ready(who) || !view.bossReady(who)) && !view.lost(who) && !view.bossLost(who) && performance.now() < deadline) {
      await new Promise((r) => setTimeout(r, 60));
    }
  }
  await view.warmUpAssets(who, { venue: venueSeed });
}

async function launchTowerStop(stopIdx) {
  const stop = towerSchedule.stops[stopIdx];
  if (!stop) return;
  setupOpen = false;
  towerCardState = null;
  if (loud) wake();
  const who = [towerSchedule.fighter, stop.rival];
  await ensurePairWarm(who, stop.venueSeed);
  // Persist inFight BEFORE gameplay starts so any reload, close, or crash mid-fight counts as an interrupted attempt!
  if (towerRun && !towerRun.completed) {
    towerRun = markStopStarted(towerRun);
    saveActiveTowerRun(safeStorage, towerRun);
  }
  begin('tower', who, 0, stop.venueSeed, { headliner: stop.headliner ? NAME[stop.rival] : '' });
  towerStopStartTick = s.t;
  show({});
  if (stop.headliner) {
    view.event('over', 0, R.W / 2, R.FLOOR, s, 0);
    if (canSound()) play('chord', 0.8);
  }
}

async function launchTowerWarmup() {
  const stop = towerSchedule.stops[0];
  if (!stop) return;
  setupOpen = false;
  towerCardState = null;
  warmupStep = { moved: false, hit: false, shot: false, transformed: false };
  if (loud) wake();
  const who = [towerSchedule.fighter, stop.rival];
  await ensurePairWarm(who, stop.venueSeed);
  begin('warmup', who, 0, stop.venueSeed);
  s.phase = 'fight';
  s.wait = 0;
  show({});
}

function startOrContinueTower() {
  const picked = activeTowerFighter();
  const hasSaved = towerRun && !towerRun.completed;
  const sameSaved = hasSaved && towerRun.fighter === picked && towerRun.day === towerSchedule.day;
  if (sameSaved) {
    launchTowerStop(towerRun.stopIdx);
    return;
  }
  if (hasSaved) {
    towerWarnPending = { day: towerSchedule.day, fighter: picked };
    if (mode !== 'home') begin('home', exhibitionDeck.next().who, -1, undefined, { earlyMeter: true });
    setupTab = 'tower';
    setupOpen = true;
    $('panel-tower').hidden = false;
    $('panel-practice').hidden = true;
    $('panel-friend').hidden = true;
    refreshTowerSetup();
    show({ home: true });
    return;
  }
  towerRun = createTowerRun(towerSchedule);
  saveActiveTowerRun(safeStorage, towerRun);
  launchTowerStop(0);
}

$('tower-go').addEventListener('click', () => { $('tower-go').blur(); startOrContinueTower(); });
$('tower-warm').addEventListener('click', () => { $('tower-warm').blur(); launchTowerWarmup(); });
$('tower-reset').addEventListener('click', () => {
  const today = utcDayTag();
  towerWarnPending = { day: today, fighter: activeTowerFighter() };
  refreshTowerSetup();
});
$('tower-warn-yes').addEventListener('click', () => {
  const target = towerWarnPending;
  towerWarnPending = null;
  if (!target) return;
  towerDay = target.day;
  towerSchedule = buildTowerSchedule(target.day, target.fighter);
  towerRun = createTowerRun(towerSchedule);
  saveActiveTowerRun(safeStorage, towerRun);
  launchTowerStop(0);
});
$('tower-warn-no').addEventListener('click', () => {
  towerWarnPending = null;
  refreshTowerSetup();
});
$('tower-start-btn').addEventListener('click', () => {
  $('tower-start-btn').blur();
  startOrContinueTower();
});
$('tower-back-btn').addEventListener('click', () => {
  $('tower-back-btn').blur();
  towerReturnPractice = false;
  if (towerRun && !towerRun.completed) launchTowerStop(towerRun.stopIdx);
  else home();
});

function handleTowerFightOver(playerWon) {
  const elapsedTicks = Math.max(0, s.t - towerStopStartTick);
  if (playerWon) {
    towerRun = recordStopWin(towerRun, elapsedTicks);
    if (towerRun.completed) {
      const { best, isNewBest } = saveTowerBest(safeStorage, towerRun.day, towerRun.fighter, towerRun);
      clearActiveTowerRun(safeStorage);
      showTowerPoster(best, isNewBest);
    } else {
      saveActiveTowerRun(safeStorage, towerRun);
      showTowerBetween();
    }
  } else {
    towerRun = recordStopLoss(towerRun, elapsedTicks);
    saveActiveTowerRun(safeStorage, towerRun);
    showTowerLoss();
  }
}

function showTowerBetween() {
  towerCardState = 'between';
  towerPosterFighter = null;
  const nextStop = towerSchedule.stops[towerRun.stopIdx];
  $('tower-card').classList.remove('poster');
  $('tc-portrait').hidden = true;
  $('tc-stats').hidden = true;
  put($('tc-kicker'), `Fight ${towerRun.stopIdx} of 5 cleared`);
  put($('tc-title'), `Up next: ${NAME[nextStop.rival]}`);
  put($('tc-sub'), `${describeVenue(nextStop.venueSeed)} · ${nextStop.headliner ? 'Headliner · First to 2' : `${nextStop.diff === 'normal_plus' ? 'Normal+' : R.DIFFICULTIES[nextStop.diff].short} · ${nextStop.wins === 1 ? '1 round' : `First to ${nextStop.wins}`}`}`);
  setlistCanvases.length = 0;
  renderSetlist($('tc-setlist'), towerSchedule, towerRun.cleared, towerRun.stopIdx);
  put($('tc-tip'), nextStop.tip);
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button'; nextBtn.className = 'go'; nextBtn.textContent = nextStop.headliner ? 'Face the Headliner' : 'Next fight';
  nextBtn.onclick = () => launchTowerStop(towerRun.stopIdx);
  const leaveBtn = document.createElement('button');
  leaveBtn.type = 'button'; leaveBtn.className = 'sec-btn'; leaveBtn.textContent = 'Leave';
  leaveBtn.onclick = () => home();
  $('tc-actions').replaceChildren(nextBtn, leaveBtn);
  show({ towerCard: true });
}

function showTowerLoss() {
  towerCardState = 'loss';
  towerPosterFighter = null;
  const stop = towerSchedule.stops[towerRun.stopIdx];
  $('tower-card').classList.remove('poster');
  $('tc-portrait').hidden = true;
  $('tc-stats').hidden = true;
  put($('tc-kicker'), `Fight ${towerRun.stopIdx + 1} of 5`);
  put($('tc-title'), `${NAME[stop.rival]} took that round`);
  put($('tc-sub'), 'Earlier wins stay saved.');
  setlistCanvases.length = 0;
  renderSetlist($('tc-setlist'), towerSchedule, towerRun.cleared, towerRun.stopIdx);
  put($('tc-tip'), `Tip vs ${NAME[stop.rival]}: ${stop.tip}`);
  const retryBtn = document.createElement('button');
  retryBtn.type = 'button'; retryBtn.className = 'go'; retryBtn.textContent = 'Retry this fight';
  retryBtn.onclick = () => launchTowerStop(towerRun.stopIdx);
  const pracBtn = document.createElement('button');
  pracBtn.type = 'button'; pracBtn.className = 'sec-btn'; pracBtn.textContent = `Practice against ${NAME[stop.rival]}`;
  pracBtn.onclick = async () => {
    towerReturnPractice = true;
    dummyIdx = 0; practiceHazards = false;
    put($('dummy'), DUMMIES[0][1]);
    put($('hazards'), 'Hazards: Off'); $('hazards').classList.remove('on');
    await ensurePairWarm([towerSchedule.fighter, stop.rival], stop.venueSeed);
    begin('practice', [towerSchedule.fighter, stop.rival], 0, stop.venueSeed);
    towerReturnPractice = true;
    show({});
  };
  const leaveBtn = document.createElement('button');
  leaveBtn.type = 'button'; leaveBtn.className = 'sec-btn'; leaveBtn.textContent = 'Leave';
  leaveBtn.onclick = () => home();
  $('tc-actions').replaceChildren(retryBtn, pracBtn, leaveBtn);
  show({ towerCard: true });
}

function showTowerPoster(best, isNewBest) {
  towerCardState = 'poster';
  towerPosterFighter = towerRun.fighter;
  const finalStop = towerSchedule.stops[towerSchedule.stops.length - 1];
  const card = $('tower-card');
  card.classList.add('poster');
  card.style.setProperty('--hero-c', TINT[towerRun.fighter] || '#f3cf7c');
  const portrait = $('tc-portrait');
  portrait.hidden = false;
  paintPortraitInto(portrait, towerRun.fighter);

  put($('tc-kicker'), `STAGE DIVE · ${formatDayDisplay(towerRun.day)}`);
  put($('tc-title'), `${NAME[towerRun.fighter]} headlined the show`);
  put($('tc-sub'), `${BOSS_NAME[towerRun.fighter]} · Live at ${describeVenue(finalStop.venueSeed)}`);

  const statsEl = $('tc-stats');
  statsEl.hidden = false;
  const timeText = towerRun.reliable ? formatFightTime(towerRun.activeTicks) : 'Unranked';
  const retriesText = `${towerRun.retries} ${towerRun.retries === 1 ? 'retry' : 'retries'}`;
  const bestText = best ? `${best.retries}r · ${best.reliable ? formatFightTime(best.activeTicks) : 'Unranked'}` : '—';
  statsEl.replaceChildren();
  const appendMeta = (txt, cls = '') => {
    const sNode = document.createElement('span');
    if (cls) sNode.className = cls;
    sNode.textContent = txt;
    statsEl.append(sNode);
  };
  appendMeta(retriesText);
  appendMeta(timeText);
  appendMeta(`Best ${bestText}`, isNewBest ? 'best-mark' : '');
  if (isNewBest) appendMeta('NEW BEST', 'best-tag');

  setlistCanvases.length = 0;
  renderSetlist($('tc-setlist'), towerSchedule, [0, 1, 2, 3, 4], -1);
  put($('tc-tip'), '');

  const shareBtn = document.createElement('button');
  shareBtn.type = 'button'; shareBtn.className = 'go'; shareBtn.textContent = 'Share lineup';
  shareBtn.onclick = () => shareTowerLineup(towerRun.day, towerRun.fighter, shareBtn);
  const pickBtn = document.createElement('button');
  pickBtn.type = 'button'; pickBtn.className = 'sec-btn'; pickBtn.textContent = 'Another fighter';
  pickBtn.onclick = () => { towerRun = null; home(); openSetup('tower'); };
  const homeBtn = document.createElement('button');
  homeBtn.type = 'button'; homeBtn.className = 'sec-btn'; homeBtn.textContent = 'Home';
  homeBtn.onclick = () => { towerRun = null; home(); };
  $('tc-actions').replaceChildren(shareBtn, pickBtn, homeBtn);
  show({ towerCard: true });
}

async function shareTowerLineup(day, fighter, btn) {
  const url = `${location.origin}${location.pathname}${location.search}#${formatTowerHash(day, fighter)}`;
  btn.blur();
  if (shares()) {
    try { await navigator.share({ title: 'Stage Dive — Fight Tower', text: `Try ${NAME[fighter]}’s ${formatDayDisplay(day)} Fight Tower lineup`, url }); return; }
    catch { /* cancelled */ }
  }
  try { await navigator.clipboard.writeText(url); put(btn, 'Link copied'); }
  catch { put(btn, 'Link ready'); }
}

/* ---------- Practice / CPU / Local / Daily Actions ---------- */

$('single-go').addEventListener('click', async () => {
  if (loud) wake();
  $('single-go').blur();
  setupOpen = false;
  const seed = Math.floor(Math.random() * 2 ** 31) || 1;
  await ensurePairWarm([mine, rival], seed);
  if (singleChoice === 'practice') {
    dummyIdx = 0; practiceHazards = false;
    put($('dummy'), DUMMIES[0][1]);
    put($('hazards'), 'Hazards: Off'); $('hazards').classList.remove('on');
    begin('practice', [mine, rival], 0, seed);
    show({});
  } else {
    diff = singleChoice;
    begin('cpu', [mine, rival], 0, seed);
    show({});
  }
});

$('dummy').addEventListener('click', () => { dummyIdx = (dummyIdx + 1) % DUMMIES.length; put($('dummy'), DUMMIES[dummyIdx][1]); $('dummy').blur(); });
$('hazards').addEventListener('click', () => {
  practiceHazards = !practiceHazards;
  put($('hazards'), practiceHazards ? 'Hazards: On' : 'Hazards: Off');
  $('hazards').classList.toggle('on', practiceHazards);
  $('hazards').blur();
});
$('charge').addEventListener('click', () => { if ((mode === 'practice' || mode === 'warmup') && !s.p[0].solo) s.p[0].charge = R.FULL; $('charge').blur(); });
$('pair').addEventListener('click', async () => {
  if (loud) wake(); $('pair').blur(); setupOpen = false;
  const seed = Math.floor(Math.random() * 2 ** 31) || 1;
  await ensurePairWarm([mine, rival], seed);
  begin('pair', [mine, rival], -1, seed);
  show({ note: null });
});

async function startDaily(tag = todayDailyTag()) {
  const spec = dailySpec(tag);
  clearReserve(); line?.close(true); line = null;
  setupOpen = false;
  dailyRun = { spec, done: false, bossWin: false, highHpWin: false, rescueWin: false, statusWin: false, rescued: false, didStatus: false, streak: 0 };
  if (loud) wake();
  await ensurePairWarm(spec.who, spec.seed);
  begin('daily', spec.who, 0, spec.seed);
  show({});
}
async function shareDaily(tag) {
  const url = `${location.origin}${location.pathname}${location.search}#${tag}`; $('note-go').blur();
  if (shares()) { try { await navigator.share({ title: 'Stage Dive', text: 'Today’s Soundcheck in Stage Dive', url }); } catch { /* cancelled */ } return; }
  try { await navigator.clipboard.writeText(url); put($('note-go'), 'Copied'); } catch { put($('note-go'), 'Link ready'); }
}

/* ---------- Online Play (with Readiness Sync & Reconnect Preservation) ---------- */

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
  setupOpen = false;
  begin('warm', [mine, rival], 0); sent = false;
  show({ note: { title, text: 'The fight starts as soon as they open it.', address: shares() ? '' : address(), go: shares() ? 'Send the link' : 'Copy the link', act: send } });
}

function sendOnlineReady(mid) {
  if (localReadySent || !line || mid !== matchId) return;
  localReadySent = true;
  line.send({ ready: true, mid }, true);
}

function start(seed, who, seat, mid = 0, resumed = null) {
  if (who.includes(SECRET)) view.meet();
  peerReady = Boolean(resumed); // reconnect resumes immediately without re-gating
  localReadySent = Boolean(resumed);
  begin('online', who, seat, seed, { resumed: !!resumed });
  matchId = mid || Math.floor(Math.random() * 2 ** 30) || 1;
  const startedMid = matchId;
  if (resumed) { s = goOn(resumed.state); matchActive = s.phase !== 'over'; }
  duel = createDuel({ state: s, me: seat, matchId, send: (m, sure) => line?.send(m, !!sure), say: happened });
  show({});
  if (!resumed) {
    ensurePairWarm(who, seed).then(() => { if (mode === 'online' && matchId === startedMid) sendOnlineReady(startedMid); });
  }
}

$('online').addEventListener('click', () => {
  if (loud) wake(); $('online').blur(); clearReserve(); line?.close(true); code = newCode(); invite();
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
        hostWaitPick = setTimeout(() => launchFresh(null), 2500);
      },
      hear(m, sure) {
        if (sure && m.ready) { if (!m.mid || m.mid === matchId) peerReady = true; return; }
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
  if (loud) wake(); fill();
  const waiting = (text) => show({ note: { title: 'Looking for your friend', text, middle: true } });
  waiting('They need to have the game open.');
  if (line) { line.retry(); return; }
  line = connect({
    code, host: false,
    on: {
      open() { waiting('Found them.'); line?.send({ pick: mine, v: R.VERSION }, true); },
      hear(m, sure) {
        if (sure && m.ready) { if (!m.mid || m.mid === matchId) peerReady = true; return; }
        if (sure && (m.go || m.resume) && m.v !== R.VERSION) {
          line?.close(true); line = null;
          show({ note: { title: 'One of you has an older version', text: 'Both reload the page and send a new link.', go: 'Reload', act: () => location.reload(), middle: true } });
        } else if (sure && m.resume) start(m.resume.state.seed, m.who, 1, m.mid, m.resume);
        else if (sure && m.go) start(m.go, m.who, 1, m.mid);
        else if (sure && (m.truth || m.ack)) duel?.hear(m);
        else if (!sure) duel?.hear(m);
      },
      gone(voluntary) {
        begin('home', exhibitionDeck.next().who, -1); hush();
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
    setupOpen = false;
    show({ note: { title: 'Your friend wants to fight', text: 'Pick your fighter, then hit Fight.', pick: true, go: 'Fight', act: join, middle: true } });
  } else if (isDailyTag(tag)) {
    startDaily(tag);
  } else if (isTowerHash(tag)) {
    const parsed = parseTowerHash(tag);
    if (parsed) {
      openSetup('tower', { sharedTower: parsed });
    }
  }
}
addEventListener('hashchange', () => { if (bootDone) openFromHash(); else pendingHashAction = openFromHash; });

/* ---------- Startup Loader & Complete Boss Warm-Up ---------- */

const bootEl = $('boot');
const bootMsg = $('boot-msg');
const bootBar = $('boot-bar');
const bootErr = $('boot-err');
const bootErrText = $('boot-err-text');
const bootRetry = $('boot-retry');
const bootSimple = $('boot-simple');
const bootSegs = Array.from({ length: 6 }, (_, i) => $(`boot-seg-${i}`));
const bootDiag = { startedAt: window.__sdBoot?.startedAt || performance.now(), firstFeedbackMs: 0, firstFrameMs: 0, playableMs: 0, allWarmMs: 0, networkBytes: 0, decodeMs: {} };

function updateBootUi() {
  const st = view.loadStatus();
  const ws = view.warmStatus();
  const totalDone = st.fightersDone + st.bossesDone;
  if (bootBar) bootBar.value = Math.min(12, totalDone) + (ws.shared ? 1 : 0);

  let phase = 'Loading the stage…';
  if (st.fightersDone < st.fightersTotal) {
    phase = `Getting fighters ready · ${st.fightersDone} of ${st.fightersTotal}`;
    bootSegs.forEach((seg, i) => { seg?.classList.toggle('on', i < st.fightersDone); seg?.classList.remove('boss'); });
  } else if (st.bossesDone < st.bossesTotal) {
    phase = `Warming up bosses · ${st.bossesDone} of ${st.bossesTotal}`;
    bootSegs.forEach((seg, i) => { seg?.classList.add('on'); seg?.classList.toggle('boss', i < st.bossesDone); });
  } else if (!ws.shared) {
    phase = 'Preparing stage graphics…';
    bootSegs.forEach((seg) => { seg?.classList.add('on', 'boss'); });
  } else {
    phase = 'Ready';
    bootSegs.forEach((seg) => { seg?.classList.add('on', 'boss'); });
  }
  if (window.__sdBoot) window.__sdBoot.phase = phase;
  put(bootMsg, phase);

  // Keep edge indicator visible until ACTUAL GPU preparation finishes (never hide early when decode hits 12/12!)
  if (bootRevealed) {
    const warmDone = ws.fightersDone + ws.bossesDone;
    const stillWarming = !ws.allWarm && st.fightersFailed.length === 0 && st.bossesFailed.length === 0;
    $('warm-pill').hidden = !stillWarming;
    if (stillWarming) {
      put($('warm-pill'), totalDone < 12 ? `Loading roster · ${totalDone}/12` : `Preparing graphics · ${warmDone}/12`);
    }
  }

  // Error handling: never silently skip a fighter; offer simple effects only when bosses fail
  if (!bootRevealed && (st.fightersFailed.length || st.bossesFailed.length)) {
    bootErr.hidden = false;
    if (st.fightersFailed.length) {
      put(bootErrText, `Could not load ${st.fightersFailed.map((id) => NAME[id]).join(', ')}. Retry to keep your invite, fighter, and saved run.`);
      bootSimple.hidden = true;
    } else {
      put(bootErrText, `Some boss models did not finish loading (${st.bossesFailed.map((id) => NAME[id]).join(', ')}). Retry, or continue with simple boss effects.`);
      bootSimple.hidden = false;
    }
  }
}

bootRetry.onclick = () => {
  bootErr.hidden = true;
  view.retryLoad();
  updateBootUi();
};
bootSimple.onclick = () => {
  bootErr.hidden = true;
  view.useSimpleBosses();
  updateBootUi();
};

const yieldFrame = () => new Promise((r) => requestAnimationFrame(r));

async function revealHome() {
  if (bootRevealed) return;
  bootRevealed = true;
  bootDone = true;
  if (window.__sdBoot) window.__sdBoot.ok = true;
  // Render one complete frame of the opening exhibition BEFORE revealing the stage
  begin('home', firstEx.who, -1, firstEx.venueSeed, { earlyMeter: true });
  view.draw(s, 0.016, -1);
  bootDiag.firstFrameMs = Math.round(performance.now() - bootDiag.startedAt);
  bootDiag.playableMs = bootDiag.firstFrameMs;

  if (isCode(location.hash.slice(1)) || isDailyTag(location.hash.slice(1)) || isTowerHash(location.hash.slice(1))) {
    openFromHash();
  } else if (pendingHashAction) {
    const fn = pendingHashAction; pendingHashAction = null; fn();
  } else {
    show({ home: true });
  }

  if (calm.matches) {
    bootEl.hidden = true;
  } else {
    bootEl.classList.add('out');
    setTimeout(() => { bootEl.hidden = true; }, 230);
  }
  updateBootUi();
}

async function runStartup() {
  if (window.__sdBoot?.noWebGL) return;
  bootDiag.firstFeedbackMs = Math.round(performance.now() - bootDiag.startedAt);
  view.prepareVenue(firstEx.venueSeed);
  view.onLoadProgress(updateBootUi);
  updateBootUi();

  // Fast first view (Plan §1.4): reveal the opening exhibition as soon as its pair + both bosses + venue are ready & warmed,
  // unless an opening fighter/boss failed (in which case keep #boot open with Retry / Continue with simple effects).
  // Remaining public fighters & bosses finish decoding and warming in short background batches with an honest edge pill.
  let lastProgressCount = -1;
  let lastProgressAt = performance.now();

  while (true) {
    const st = view.loadStatus();
    const count = st.fightersDone + st.bossesDone;
    if (count !== lastProgressCount) { lastProgressCount = count; lastProgressAt = performance.now(); }
    updateBootUi();

    const openingReady = view.ready(firstEx.who) && view.bossReady(firstEx.who);
    const hasFailure = st.fightersFailed.length > 0 || st.bossesFailed.length > 0;
    if (openingReady && !hasFailure) break;
    if (performance.now() - lastProgressAt > 10000) {
      bootErr.hidden = false;
      put(bootErrText, `Still waiting during: ${bootMsg.textContent}. Retry without losing your link or progress.`);
      bootSimple.hidden = st.fightersDone < st.fightersTotal;
      lastProgressAt = performance.now();
    }
    await new Promise((r) => setTimeout(r, 35));
  }

  // Warm the opening exhibition pair + shared combat/boss/world FX while #boot hides the canvas, then reveal immediately!
  put(bootMsg, 'Preparing stage graphics…');
  await view.warmUpAssets(firstEx.who, { venue: firstEx.venueSeed, allowScene: true });
  updateBootUi();
  await yieldFrame();
  await revealHome();

  // Finish warming the remaining 4 public fighters & bosses strictly inside the isolated offscreen warmScene (allowScene: false)
  const rest = PUBLIC_ROSTER.filter((id) => !firstEx.who.includes(id));
  for (let i = 0; i < rest.length; i += 2) {
    const batch = rest.slice(i, i + 2);
    while (!view.ready(batch) || !view.bossReady(batch)) {
      if (view.lost(batch) || view.bossLost(batch)) break;
      await new Promise((r) => setTimeout(r, 80));
    }
    await view.warmUpAssets(batch);
    updateBootUi();
    await yieldFrame();
  }
  updateBootUi();

  // Surface a clear non-blocking recovery banner if any background boss/fighter failed after reveal
  const stEnd = view.loadStatus();
  if (stEnd.fightersFailed.length || stEnd.bossesFailed.length) {
    if (stEnd.fightersFailed.length) {
      show({ note: { title: 'Some fighters did not load', text: `${stEnd.fightersFailed.map((id) => NAME[id]).join(', ')} could not load. Retry to keep your progress.`, go: 'Retry', act: () => { view.retryLoad(); show({ home: mode === 'home' }); }, line: true } });
    } else {
      show({ note: { title: `Simple boss effects available (${stEnd.bossesFailed.map((id) => NAME[id]).join(', ')})`, text: '', go: 'Continue with simple effects', act: () => { view.useSimpleBosses(); show({ home: mode === 'home' }); }, line: true } });
    }
  }

  // Capture honest network byte & decode metrics for local diagnostics
  try {
    const entries = performance.getEntriesByType('resource').filter((e) => /stage-dive\/assets\//.test(e.name));
    bootDiag.networkBytes = entries.reduce((sum, e) => sum + (e.transferSize || e.encodedBodySize || 0), 0);
  } catch { /* ignore */ }
  bootDiag.decodeMs = view.loadStatus().decodeMs;
  bootDiag.allWarmMs = Math.round(performance.now() - bootDiag.startedAt);
}

/* ---------- Simulation Clock & Main Loop ---------- */

function advance() {
  if (!view.ready(s.who)) return true; // nobody fights before both figures are on stage
  if (!bootDone) return true;
  if (mode === 'home' && demoPaused) return true;
  if (towerCardState) return true;

  if (mode === 'home' || mode === 'watch') {
    R.step(s, [R.computer(s, 0, minds[0], 0.7), R.computer(s, 1, minds[1], 0.7)], happened);
    // Rotate exhibition cleanly after a decided round (wait until background GPU warm-up completes so opening pair stays isolated)
    if (s.phase === 'point' && s.wait >= 115 && !setupOpen && view.warmStatus().allWarm) {
      startNextExhibition({ earlyMeter: false });
    }
    return true;
  }

  if (mode === 'tower') {
    const stop = towerSchedule.stops[towerRun?.stopIdx ?? 0];
    const cpuArg = stop?.diff === 'normal_plus' ? R.TOWER_MID : (stop?.diff || 'normal');
    R.step(s, [own(), R.computer(s, 1, minds[1], cpuArg)], happened, { winTarget: stop?.wins || R.WIN });
    if (s.phase === 'ready') wantsMore = false;
  } else if (mode === 'warmup') {
    const inp = own();
    if (inp & (L | Q)) warmupStep.moved = true;
    R.step(s, [inp, 0], happened, { noHazards: true, drillReset: true, keepPlace: true });
  } else if (mode === 'cpu') {
    R.step(s, [own(), R.computer(s, 1, minds[1], diff)], happened);
    if (s.phase === 'ready') wantsMore = false;
  } else if (mode === 'practice') {
    const drillOpts = practiceHazards ? { keepPlace: true } : { noHazards: true, drillReset: true, keepPlace: true };
    R.step(s, [own(), R.computer(s, 1, minds[1], DUMMIES[dummyIdx][0])], happened, drillOpts);
    if (s.phase === 'ready') wantsMore = false;
  } else if (mode === 'daily') {
    R.step(s, [own(), R.computer(s, 1, minds[1], dailyRun?.spec.diff || 'normal')], happened);
    if (s.phase === 'ready') wantsMore = false;
  } else if (mode === 'warm') {
    R.step(s, [own(), sent ? R.computer(s, 1, minds[1], 'easy') : 0], happened);
    if (s.phase === 'ready') wantsMore = false;
  } else if (mode === 'pair') {
    const more = wantsMore ? R.AGAIN : 0;
    R.step(s, [buttons.bits & 0xffff | more, buttons.bits >> 16 | more], happened);
    if (s.phase === 'ready') wantsMore = false;
  } else if (duel) {
    // Synchronize BOTH local and remote readiness before shared countdown advances on fresh online fights
    if (!canAdvanceOnlineReady({ localReady: localReadySent, peerReady, phase: s.phase, t: s.t })) return true;
    const moved = duel.tick(own());
    stuck = moved ? 0 : stuck + 1;
    s = duel.state;
    if (s.phase === 'ready') wantsMore = false;
    if (!matchActive && s.phase === 'ready' && s.score[0] === 0 && s.score[1] === 0) recordMatchBegin();
    return moved;
  }
  if (!matchActive && PLAY_MODES.has(mode) && s.phase === 'ready' && s.score[0] === 0 && s.score[1] === 0) recordMatchBegin();
  return true;
}

let lastLobby = 0; let before = 0; const steps = createSteps();
function frame(now) {
  requestAnimationFrame(frame);
  if (!bootDone || document.hidden) return;
  if (mode === 'home') {
    if (homeFps > 0 && now - lastLobby < 1000 / homeFps - 0.6) return;
    lastLobby = now;
  }
  const took = (now - before) / 1000;
  const dt = Math.min(0.1, Math.max(0, took));
  before = now;
  if (mode !== 'home') view.keepUp(took);
  steps(now, dt, (at) => { buttons.look(at); if (advance()) buttons.looked(); });
  light();
  view.draw(s, dt, me);
  words();
  if (mode !== 'home' && !sorry && view.lost(s.who)) {
    sorry = true;
    show({ note: { title: 'A fighter did not load', text: 'This happens when the connection is weak.', go: 'Reload', act: () => location.reload(), middle: true } });
  }
}

setInterval(() => { if (document.hidden && duel) duel.again(); }, 400);
setInterval(async () => { if (mode === 'online' && line?.live) netRtt = await line.rtt(); }, 2000);
addEventListener('pagehide', () => line?.bye(false));
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); allUp(); } else { before = performance.now(); } });

function clearHud() {
  const hud = $('hud'); const shown = !hud.hidden && !hud.classList.contains('off');
  const room = boxOf($('room'));
  const above = [document.querySelector('header'), $('keys')].filter((n) => n && n.getClientRects().length).map((n) => boxOf(n).bottom - room.top);
  const topEdge = Math.max(0, ...above);
  $('screen').style.setProperty('--call-top', `${Math.max(8, Math.round(topEdge + 6))}px`);

  // Reframe the 3D stage cleanly around the open Setup drawer (side drawer on wide desktop, bottom sheet on narrow/landscape)
  let bottomClear = shown ? room.bottom - boxOf(hud).top : 0;
  let leftClear = 0;
  if (!$('home').hidden) {
    const hr = boxOf($('home'));
    const isSide = hr.width < room.width * 0.65 && hr.height > room.height * 0.65;
    if (isSide) leftClear = Math.max(0, hr.right - room.left);
    else bottomClear = Math.max(bottomClear, room.bottom - hr.top);
  } else if (!$('dock').hidden) {
    bottomClear = Math.max(bottomClear, room.bottom - boxOf($('dock')).top);
  }
  const round = [...document.querySelectorAll('#pad button')].filter((n) => n.getClientRects().length).map((n) => room.right - boxOf(n).left);
  view.keepClear(bottomClear, topEdge, Math.max(0, ...round), touch.matches && !$('pad').hidden, leftClear);
}
function fit() {
  page = fitPage();
  const r = boxOf($('room'));
  view.size(r.width, r.height, Math.min(2, devicePixelRatio || 1));
  clearHud();
}
new ResizeObserver(fit).observe($('room'));
for (const on of [window, window.visualViewport]) on?.addEventListener('resize', fit);

chosen();
fit();
runStartup();
requestAnimationFrame((now) => { before = now; requestAnimationFrame(frame); });

if (['localhost', '127.0.0.1'].includes(location.hostname)) {
  window.stageDive = {
    get s() { return s; },
    get duel() { return duel; },
    get mode() { return mode; },
    get bootDone() { return bootDone; },
    get bootDiag() { return bootDiag; },
    get towerRun() { return towerRun; },
    get towerSchedule() { return towerSchedule; },
    setHomeFps(fps) { homeFps = fps; },
    openSetup,
    closeSetup,
    get link() { return address(); },
    get net() { return { rtt: netRtt, ...(duel?.stats || {}) }; },
    view,
    R,
  };
}
