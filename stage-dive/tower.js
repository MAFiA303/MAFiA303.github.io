// Deterministic daily Fight Tower schedule, exhibition rotation deck, and checkpoint storage.
// Pure module (no DOM or WebGL dependency) so all 6 picks × 30 dates, retries, midnight rollover,
// storage failure, and secret-fighter exclusion are directly unit-testable.

export const PUBLIC_ROSTER = Object.freeze(['saad', 'sharkas', 'clem', 'bursheh', 'adi', 'hazza3']);
export const TOWER_VERSION = 1;
export const TOWER_WORLDS = 8;

export const TOWER_STOPS = Object.freeze([
  Object.freeze({ index: 0, diff: 'easy', wins: 1, label: 'Opener', headliner: false }),
  Object.freeze({ index: 1, diff: 'normal', wins: 1, label: 'Second Act', headliner: false }),
  Object.freeze({ index: 2, diff: 'normal_plus', wins: 1, label: 'Support Act', headliner: false }),
  Object.freeze({ index: 3, diff: 'hard', wins: 2, label: 'Co-Headliner', headliner: false }),
  Object.freeze({ index: 4, diff: 'expert', wins: 2, label: 'Headliner', headliner: true }),
]);

export const RIVAL_TIPS = Object.freeze({
  saad: 'Dodge the green dye and jump away from the octopus arm.',
  sharkas: 'Duck the kitten cannon and jump away from the big paws.',
  clem: 'Hit one of her picture frames to stop her scream.',
  bursheh: 'Jump when the ground shocks. Block or move when bats come.',
  adi: 'Jump over the Moose, then hit him as he lands.',
  hazza3: 'Watch for pizzas coming back. Jump over the ground wave.',
});

export const FIGHTER_SUMMARY = Object.freeze({
  saad: 'Shoots sticky dye. Boss: Skull Octopus',
  sharkas: 'Throws kittens that scratch. Boss: Megatron of Cats',
  clem: 'Art that makes you miss. Boss: Pain Canvas',
  bursheh: 'Throws electric cables. Boss: The Vampire',
  adi: 'Serves tennis balls. Boss: The Moose',
  hazza3: 'Throws sticky pizza. Boss: The Orange Brute',
  jassmin: 'Throws hot peppers. Boss: Street Cat',
});

export const ACTIVE_TOWER_KEY = 'stage-dive-tower-active-v1';
export const towerBestKey = (day, fighter) => `stage-dive-tower-best-v1-${day}-${fighter}`;

function fnv1a(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0) || 1;
}

function makeRng(seed) {
  let x = (seed >>> 0) || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    x = (x >>> 0) || 1;
    return x / 4294967296;
  };
}

function shuffleWith(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function utcDayTag(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function formatDayDisplay(dayTag) {
  if (!/^\d{8}$/.test(dayTag || '')) return String(dayTag || '');
  return `${dayTag.slice(0, 4)}-${dayTag.slice(4, 6)}-${dayTag.slice(6, 8)} UTC`;
}

export function daySerial(dayTag) {
  if (!/^\d{8}$/.test(dayTag || '')) return 0;
  const y = Number(dayTag.slice(0, 4));
  const m = Number(dayTag.slice(4, 6)) - 1;
  const d = Number(dayTag.slice(6, 8));
  return Math.floor(Date.UTC(y, m, d) / 86400000);
}

const TOWER_HASH_RE = /^tower-(\d{8})-(saad|sharkas|clem|bursheh|adi|hazza3)$/;
export const isTowerHash = (h) => TOWER_HASH_RE.test(h || '');
export function parseTowerHash(h) {
  const m = TOWER_HASH_RE.exec(h || '');
  return m ? { day: m[1], fighter: m[2] } : null;
}
export const formatTowerHash = (day, fighter) => `tower-${day}-${PUBLIC_ROSTER.includes(fighter) ? fighter : 'saad'}`;

// Deterministic daily schedule for any public fighter on any UTC date.
// Guarantees:
// - Strictly public roster on both sides (secret fighters never appear)
// - Every other public fighter appears exactly once (5 stops, no mirror)
// - Headliner rotates cleanly across consecutive days
// - Five distinct opening venues (worldIdx 0..7, no repeated opening world in a run)
export function buildTowerSchedule(dayTag, playerFighter) {
  const day = /^\d{8}$/.test(dayTag || '') ? dayTag : utcDayTag();
  const fighter = PUBLIC_ROSTER.includes(playerFighter) ? playerFighter : 'saad';
  const rivals = PUBLIC_ROSTER.filter((id) => id !== fighter);
  const fIdx = PUBLIC_ROSTER.indexOf(fighter);
  const serial = daySerial(day);

  // Rotate headliner deterministically across consecutive UTC dates so every rival headlines regularly
  const headlinerIdx = ((serial + fIdx * 2) % rivals.length + rivals.length) % rivals.length;
  const headliner = rivals[headlinerIdx];
  const rest = rivals.filter((id) => id !== headliner);

  const rng = makeRng(fnv1a(`stage-dive-tower-v${TOWER_VERSION}|${day}|${fighter}`));
  const order = [...shuffleWith(rest, rng), headliner];
  const worlds = shuffleWith([...Array(TOWER_WORLDS).keys()], rng).slice(0, TOWER_STOPS.length);

  const stops = TOWER_STOPS.map((meta, idx) => {
    const rival = order[idx];
    const worldIdx = worlds[idx];
    const base = 1 + Math.floor(rng() * 0x07ffffff);
    const venueSeed = base * TOWER_WORLDS + worldIdx;
    return {
      ...meta,
      rival,
      worldIdx,
      venueSeed,
      tip: RIVAL_TIPS[rival] || '',
    };
  });

  return {
    version: TOWER_VERSION,
    day,
    fighter,
    stops,
  };
}

// Exhibition pairing deck: shuffles the 6 public fighters without replacement into 3 pairs so every
// fighter appears once every 3 exhibitions, never repeating the previous pair (in either order).
// Independently shuffles all 8 worlds without replacement.
export function createExhibitionDeck(rng = Math.random) {
  let pairs = [];
  let lastPairKey = '';
  let worldBag = [];

  const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

  function refillPairs() {
    let list = shuffleWith(PUBLIC_ROSTER, rng);
    let next = [[list[0], list[1]], [list[2], list[3]], [list[4], list[5]]];
    if (lastPairKey && pairKey(next[0][0], next[0][1]) === lastPairKey) {
      // Swap pair 0 with pair 1 so the opening pair never repeats the last pair in reverse
      [next[0], next[1]] = [next[1], next[0]];
    }
    pairs = next;
  }

  function nextWorldSeed() {
    if (!worldBag.length) worldBag = shuffleWith([...Array(TOWER_WORLDS).keys()], rng);
    const w = worldBag.shift();
    const base = 1 + Math.floor(rng() * 0x07ffffff);
    return base * TOWER_WORLDS + w;
  }

  return {
    next() {
      if (!pairs.length) refillPairs();
      const pair = pairs.shift();
      lastPairKey = pairKey(pair[0], pair[1]);
      return { who: pair, venueSeed: nextWorldSeed() };
    },
  };
}

export function resolveTowerSelection({ shared = null, savedRun = null, today = utcDayTag(), defaultFighter = 'saad' } = {}) {
  if (shared && /^\d{8}$/.test(shared.day || '') && PUBLIC_ROSTER.includes(shared.fighter)) {
    return { day: shared.day, fighter: shared.fighter, shared: true };
  }
  if (savedRun && !savedRun.completed) {
    return { day: savedRun.day, fighter: savedRun.fighter, shared: false };
  }
  return {
    day: /^\d{8}$/.test(today || '') ? today : utcDayTag(),
    fighter: PUBLIC_ROSTER.includes(defaultFighter) ? defaultFighter : 'saad',
    shared: false,
  };
}

export function createTowerRun(schedule) {
  return {
    version: schedule.version,
    day: schedule.day,
    fighter: schedule.fighter,
    stopIdx: 0,
    cleared: [],
    retries: 0,
    activeTicks: 0,
    reliable: true,
    inFight: false,
    completed: false,
    completedAt: 0,
  };
}

export function markStopStarted(run) {
  if (!run || run.completed) return run;
  return { ...run, inFight: true };
}

export function resolveInterruptedRun(run) {
  if (!run || run.completed || !run.inFight) return run;
  return {
    ...run,
    retries: run.retries + 1,
    reliable: false,
    inFight: false,
  };
}

export function recordStopWin(run, ticks = 0) {
  const next = {
    ...run,
    cleared: run.cleared.includes(run.stopIdx) ? [...run.cleared] : [...run.cleared, run.stopIdx],
    activeTicks: run.activeTicks + Math.max(0, Math.round(ticks)),
    inFight: false,
  };
  if (next.stopIdx + 1 >= TOWER_STOPS.length) {
    next.stopIdx = TOWER_STOPS.length;
    next.completed = true;
    next.completedAt = Date.now();
  } else {
    next.stopIdx += 1;
  }
  return next;
}

export function recordStopLoss(run, ticks = 0) {
  return {
    ...run,
    retries: run.retries + 1,
    activeTicks: run.activeTicks + Math.max(0, Math.round(ticks)),
    inFight: false,
  };
}

export function isStaleDayRun(run, todayTag = utcDayTag()) {
  return Boolean(run && !run.completed && run.day !== todayTag);
}

// Lower retries ranks strictly ahead; ties broken by fewer active fight ticks.
// Returns < 0 if `a` beats `b`, > 0 if `b` beats `a`, 0 if tied.
export function compareTowerRank(a, b) {
  if (!a?.reliable && !b?.reliable) return 0;
  if (a?.reliable && !b?.reliable) return -1;
  if (!a?.reliable && b?.reliable) return 1;
  if (a.retries !== b.retries) return a.retries - b.retries;
  return a.activeTicks - b.activeTicks;
}

export function formatFightTime(ticks) {
  const totalSec = Math.max(0, ticks / 60);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec - mins * 60;
  return mins > 0 ? `${mins}m ${secs.toFixed(1).padStart(4, '0')}s` : `${secs.toFixed(1)}s`;
}

function safeGet(storage, key) {
  try { return storage?.getItem?.(key) ?? null; } catch { return null; }
}
function safeSet(storage, key, val) {
  try { storage?.setItem?.(key, val); return true; } catch { return false; }
}
function safeDel(storage, key) {
  try { storage?.removeItem?.(key); return true; } catch { return false; }
}

export function loadActiveTowerRun(storage) {
  const raw = safeGet(storage, ACTIVE_TOWER_KEY);
  if (!raw) return null;
  try {
    const o = JSON.parse(raw);
    if (!o || o.version !== TOWER_VERSION || !/^\d{8}$/.test(o.day || '') || !PUBLIC_ROSTER.includes(o.fighter)) return null;
    if (typeof o.stopIdx !== 'number' || o.stopIdx < 0 || o.stopIdx > TOWER_STOPS.length) return null;
    return {
      version: TOWER_VERSION,
      day: o.day,
      fighter: o.fighter,
      stopIdx: o.stopIdx,
      cleared: Array.isArray(o.cleared) ? o.cleared.filter((n) => Number.isInteger(n) && n >= 0 && n < TOWER_STOPS.length) : [],
      retries: Math.max(0, Number(o.retries) || 0),
      activeTicks: Math.max(0, Number(o.activeTicks) || 0),
      reliable: o.reliable !== false,
      inFight: Boolean(o.inFight),
      completed: Boolean(o.completed),
      completedAt: Number(o.completedAt) || 0,
    };
  } catch {
    return null;
  }
}

export function saveActiveTowerRun(storage, run) {
  if (!run) return safeDel(storage, ACTIVE_TOWER_KEY);
  return safeSet(storage, ACTIVE_TOWER_KEY, JSON.stringify(run));
}

export function clearActiveTowerRun(storage) {
  return safeDel(storage, ACTIVE_TOWER_KEY);
}

export function loadTowerBest(storage, day, fighter) {
  const raw = safeGet(storage, towerBestKey(day, fighter));
  if (!raw) return null;
  try {
    const o = JSON.parse(raw);
    if (!o || typeof o.retries !== 'number' || typeof o.activeTicks !== 'number') return null;
    return { retries: Math.max(0, o.retries), activeTicks: Math.max(0, o.activeTicks), reliable: o.reliable !== false };
  } catch {
    return null;
  }
}

export function saveTowerBest(storage, day, fighter, run) {
  const prev = loadTowerBest(storage, day, fighter);
  const candidate = { retries: run.retries, activeTicks: run.activeTicks, reliable: Boolean(run.reliable) };
  if (!prev || compareTowerRank(candidate, prev) < 0) {
    safeSet(storage, towerBestKey(day, fighter), JSON.stringify(candidate));
    return { best: candidate, isNewBest: candidate.reliable };
  }
  return { best: prev, isNewBest: false };
}
