// Dedicated telemetry for Kvlt Following (https://mafium.com/kvlt/).
// Separate Firebase project (`kvlt-mafium` / `kvlt-db`) and
// separate GA4 property (never shared with mafium.com or Stage Dive).

import { createGameTelemetry } from '../js/game-telemetry.js?v=1';

export const KVLT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDsQLzyKjuODNBl4YR7MYpVc2-xICbYiWE',
  authDomain: 'kvlt-mafium.firebaseapp.com',
  projectId: 'kvlt-mafium',
  storageBucket: 'kvlt-mafium.firebasestorage.app',
  messagingSenderId: '165945782510',
  appId: '1:165945782510:web:cb8c60a355f5497b5a43ff',
  measurementId: 'G-QVCCCFZXWF', // Dedicated Kvlt Following GA4 property (572156002)
};

export const KVLT_DATABASE_ID = 'kvlt-db';
export const KVLT_VISITED_KEY = 'kvlt-visited-v1';

const HEROES = new Set(['saad', 'sharkas', 'mikael', 'james', 'devin', 'john']);
const SOLISTS = new Set(['saad', 'sharkas', 'mikael', 'james', 'devin', 'john', 'clem', 'bursheh', 'qais']);
const BANDS = new Set([
  'garage', 'immortal', 'orphic', 'a7x', 'btbam', 'meshuggah', 'megadeth',
  'maiden', 'metallica', 'sabbath', 'gojira', 'opeth', 'devin', 'dream', 'mafium',
]);
const MAX_SOLOS = 5000;
const MAX_PICKS = 1000000;
const MAX_TOURS = 1000;

function validBand(id) {
  return typeof id === 'string' && BANDS.has(id) ? id : 'garage';
}

function normalizeHeroes(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const id of list) {
    if (typeof id === 'string' && HEROES.has(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out.slice(0, 6);
}

function topKey(map) {
  let best = '';
  let max = 0;
  for (const [k, v] of Object.entries(map)) {
    if (v > max) { max = v; best = k; }
  }
  return best;
}

export function createKvltTelemetry({
  initialHeroes = [],
  initialTopBand = 'garage',
  initialActiveBand = 'garage',
  initialTours = 1,
  measurementId = KVLT_FIREBASE_CONFIG.measurementId,
  ...opts
} = {}) {
  const solos = {};
  let heroesUnlocked = normalizeHeroes(initialHeroes);
  let topBand = validBand(initialTopBand);
  let activeBand = validBand(initialActiveBand);
  let picks = 0;
  let tours = Math.max(1, Math.min(MAX_TOURS, Math.floor(Number(initialTours) || 1)));
  let solosTotal = 0;

  const core = createGameTelemetry({
    firebaseConfig: KVLT_FIREBASE_CONFIG,
    databaseId: KVLT_DATABASE_ID,
    measurementId,
    visitedKey: KVLT_VISITED_KEY,
    getSnapshot: () => ({
      heroesUnlocked: [...heroesUnlocked],
      solos: { ...solos },
      topBand,
      activeBand,
      picks,
      tours,
    }),
    getSessionEndParams: () => ({
      picks,
      tours,
      top_band: topBand,
      active_band: activeBand,
      heroes_count: heroesUnlocked.length,
      heroes_unlocked: heroesUnlocked.join(',') || 'none',
      primary_character: topKey(solos) || heroesUnlocked[0] || 'none',
      solos_total: solosTotal,
    }),
    ...opts,
  });

  return {
    get enabled() { return core.enabled; },
    get sessionId() { return core.sessionId; },
    durationSec: () => core.durationSec(),
    flush: (o) => core.flush(o),
    dispose: () => core.dispose(),

    syncState({ heroes, top, active, tourCount } = {}) {
      if (heroes !== undefined) {
        const merged = new Set([...heroesUnlocked, ...normalizeHeroes(heroes)]);
        heroesUnlocked = [...merged].slice(0, 6);
      }
      if (top !== undefined) topBand = validBand(top);
      if (active !== undefined) activeBand = validBand(active);
      if (tourCount !== undefined) {
        const nextTours = Math.max(1, Math.min(MAX_TOURS, Math.floor(Number(tourCount) || 1)));
        if (nextTours > tours) tours = nextTours;
      }
    },

    trackPick() {
      if (picks < MAX_PICKS) picks += 1;
      // Avoid writing to Firestore on every click; flush only on milestones & heartbeat.
      if (picks === 1) core.markDirty({ immediate: true });
      else if (picks % 50 === 0) core.markDirty();
    },

    trackHeroRecruit(character, band = activeBand) {
      if (typeof character !== 'string' || !HEROES.has(character)) return;
      if (!heroesUnlocked.includes(character)) heroesUnlocked = [...heroesUnlocked, character].slice(0, 6);
      core.event('hero_recruit', { character, band: validBand(band) });
      core.markDirty({ immediate: true });
    },

    trackHeroUpgrade(character, level = 1) {
      if (typeof character !== 'string' || !HEROES.has(character)) return;
      core.event('hero_upgrade', { character, level: Math.max(1, Math.round(level)) });
      core.markDirty();
    },

    trackSolo({ character, guest = false, band = activeBand, atHome = false } = {}) {
      if (typeof character !== 'string' || !SOLISTS.has(character)) return;
      solos[character] = Math.min(MAX_SOLOS, (solos[character] || 0) + 1);
      solosTotal += 1;
      if (!guest && HEROES.has(character) && !heroesUnlocked.includes(character)) {
        heroesUnlocked = [...heroesUnlocked, character].slice(0, 6);
      }
      core.event('hero_solo', {
        character,
        is_guest: guest ? 1 : 0,
        band: validBand(band),
        at_home: atHome ? 1 : 0,
      });
      core.markDirty({ immediate: solosTotal === 1 });
    },

    trackBandUnlock(band) {
      const b = validBand(band);
      topBand = b;
      activeBand = b;
      core.event('band_unlock', { band: b });
      core.markDirty({ immediate: true });
    },

    trackBandSelect(band) {
      const b = validBand(band);
      activeBand = b;
      core.event('band_select', { band: b });
      core.markDirty();
    },

    trackBreakUp(newTours) {
      const nextTours = Math.max(1, Math.min(MAX_TOURS, Math.floor(Number(newTours) || 1)));
      if (nextTours > tours) tours = nextTours;
      core.event('band_breakup', { tours });
      core.markDirty({ immediate: true });
    },
  };
}
