// Dedicated telemetry for Stage Dive (https://mafium.com/stage-dive/).
// Separate Firebase project (`stage-dive-mafium` / `stage-dive-db`) and
// separate GA4 property (never shared with mafium.com or Kvlt Following).

import { createGameTelemetry } from '../js/game-telemetry.js?v=1';

export const STAGE_DIVE_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBMLRZFSdZCZvv3TKZYFLfg42886ybSdlI',
  authDomain: 'stage-dive-mafium.firebaseapp.com',
  projectId: 'stage-dive-mafium',
  storageBucket: 'stage-dive-mafium.firebasestorage.app',
  messagingSenderId: '302779661270',
  appId: '1:302779661270:web:eea4306bb89ead10d48277',
  measurementId: 'G-1TCEJWQ7NB', // Dedicated Stage Dive GA4 property (572120216)
};

export const STAGE_DIVE_DATABASE_ID = 'stage-dive-db';
export const STAGE_DIVE_VISITED_KEY = 'stage-dive-visited-v1';

const FIGHTERS = new Set(['saad', 'sharkas', 'clem', 'bursheh', 'adi', 'hazza3', 'jassmin']);
// The log turns away a whole visit that names anybody else. Whoever is new is added here after the log has learned the name.
const LOGGED = new Set(['saad', 'sharkas', 'clem', 'bursheh', 'adi', 'hazza3', 'jassmin']);
const known = (map) => Object.fromEntries(Object.entries(map).filter(([who]) => LOGGED.has(who)));
// MODES lists all modes valid for GA4 events (excludes loading, home exhibition, watch, and warm-up drills).
// LOGGED_MODES matches the deployed Firestore security-rules allowlist (`firestore.rules` `isValidModeCountMap`)
// so adding 'tower' to GA4 never causes Firestore to reject the session document before rules are updated.
const MODES = new Set(['cpu', 'online', 'practice', 'daily', 'pair', 'tower']);
const LOGGED_MODES = new Set(['cpu', 'online', 'practice', 'daily', 'pair']);
const knownModes = (map) => Object.fromEntries(Object.entries(map).filter(([m]) => LOGGED_MODES.has(m)));
const DIFFS = new Set(['easy', 'normal', 'normal_plus', 'hard', 'expert']);
const MAX_COUNT = 5000;

function validFighter(id) {
  return typeof id === 'string' && FIGHTERS.has(id) ? id : '';
}

function validMode(id) {
  return typeof id === 'string' && MODES.has(id) ? id : '';
}

function bump(map, key) {
  if (!key) return;
  map[key] = Math.min(MAX_COUNT, (map[key] || 0) + 1);
}

function topKey(map) {
  let best = '';
  let max = 0;
  for (const [k, v] of Object.entries(map)) {
    if (v > max) { max = v; best = k; }
  }
  return best;
}

export function createStageDiveTelemetry({
  initialCharacter = '',
  jassminUnlocked = false,
  measurementId = STAGE_DIVE_FIREBASE_CONFIG.measurementId,
  ...opts
} = {}) {
  const characters = {};
  const bosses = {};
  const modes = {};
  let lastCharacter = validFighter(initialCharacter);
  let matches = 0;
  let wins = 0;
  let unlockedJassmin = Boolean(jassminUnlocked);

  const core = createGameTelemetry({
    firebaseConfig: STAGE_DIVE_FIREBASE_CONFIG,
    databaseId: STAGE_DIVE_DATABASE_ID,
    measurementId,
    visitedKey: STAGE_DIVE_VISITED_KEY,
    getSnapshot: () => ({
      lastCharacter: LOGGED.has(lastCharacter) ? lastCharacter : '',
      characters: known(characters),
      bosses: known(bosses),
      modes: knownModes(modes),
      matches,
      wins,
      jassminUnlocked: unlockedJassmin,
    }),
    getSessionEndParams: () => ({
      matches,
      wins,
      primary_character: topKey(characters) || lastCharacter || 'none',
      characters_used: Object.keys(characters).sort().join(',') || 'none',
      jassmin_unlocked: unlockedJassmin ? 1 : 0,
    }),
    ...opts,
  });

  return {
    get enabled() { return core.enabled; },
    get sessionId() { return core.sessionId; },
    durationSec: () => core.durationSec(),
    flush: (o) => core.flush(o),
    dispose: () => core.dispose(),

    trackCharacterSelect(character, slot = 'self') {
      const who = validFighter(character);
      if (!who) return;
      if (slot === 'self') lastCharacter = who;
      core.event('character_select', { character: who, slot: slot === 'opponent' ? 'opponent' : 'self' });
      if (slot === 'self') core.markDirty();
    },

    trackMatchStart({ mode, character, opponent, difficulty = '', seat = '', pairSecond = '' } = {}) {
      const m = validMode(mode);
      const who = validFighter(character);
      const opp = validFighter(opponent);
      if (!m || !who) return;

      lastCharacter = who;
      bump(characters, who);
      if (m === 'pair') {
        const second = validFighter(pairSecond || opp);
        if (second) bump(characters, second);
      }
      bump(modes, m);
      matches = Math.min(MAX_COUNT, matches + 1);
      if (who === 'jassmin' || (m === 'pair' && opp === 'jassmin')) unlockedJassmin = true;

      const params = { character: who, mode: m };
      if (opp) params.opponent = opp;
      if (DIFFS.has(difficulty)) params.difficulty = difficulty;
      if (seat === 'host' || seat === 'guest') params.seat = seat;
      core.event('match_start', params);
      core.markDirty({ immediate: matches === 1 });
    },

    trackMatchEnd({ mode, character, opponent, difficulty = '', won = false, scoreSelf = 0, scoreOpp = 0, matchDurationSec = 0 } = {}) {
      const m = validMode(mode);
      const who = validFighter(character);
      const opp = validFighter(opponent);
      if (!m || !who) return;

      if (won && wins < matches) wins = Math.min(MAX_COUNT, wins + 1);
      const params = {
        character: who,
        mode: m,
        won: won ? 1 : 0,
        score_self: Math.max(0, Math.round(scoreSelf)),
        score_opp: Math.max(0, Math.round(scoreOpp)),
        duration_sec: Math.max(0, Math.round(matchDurationSec)),
      };
      if (opp) params.opponent = opp;
      if (DIFFS.has(difficulty)) params.difficulty = difficulty;
      core.event('match_end', params);
      core.markDirty({ immediate: true });
    },

    trackBossActivate({ character, mode } = {}) {
      const who = validFighter(character);
      const m = validMode(mode);
      if (!who || !m) return;
      bump(bosses, who);
      core.event('boss_activate', { character: who, mode: m });
      core.markDirty();
    },

    trackSecretUnlock(character = 'jassmin') {
      const who = validFighter(character);
      if (!who) return;
      if (who === 'jassmin') unlockedJassmin = true;
      lastCharacter = who;
      core.event('secret_unlock', { character: who });
      core.markDirty({ immediate: true });
    },
  };
}
