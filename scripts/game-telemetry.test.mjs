import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildCommitPayload,
  createForegroundClock,
  createGameTelemetry,
  detectDevice,
  detectOs,
  detectReferrer,
  isLocalHost,
  OPT_OUT_KEY,
} from '../js/game-telemetry.js';
import {
  createStageDiveTelemetry,
  STAGE_DIVE_DATABASE_ID,
  STAGE_DIVE_FIREBASE_CONFIG,
  STAGE_DIVE_VISITED_KEY,
} from '../stage-dive/telemetry.js';
import {
  createKvltTelemetry,
  KVLT_DATABASE_ID,
  KVLT_FIREBASE_CONFIG,
  KVLT_VISITED_KEY,
} from '../kvlt/telemetry.js';

function makeFakeEnv({
  href = 'https://mafium.com/stage-dive/',
  referrer = 'https://mafium.com/',
  visibilityEntries = null,
  withNativeFetchLater = false,
  storageInit = {},
} = {}) {
  const url = new URL(href);
  const store = new Map(Object.entries(storageInit));
  const listeners = { doc: new Map(), win: new Map() };
  const scripts = [];
  const beacons = [];
  const fetches = [];
  let nowMs = 0;

  const doc = {
    visibilityState: 'visible',
    referrer,
    head: { appendChild(el) { scripts.push(el); } },
    querySelector(sel) {
      const m = sel.match(/script\[src="([^"]+)"\]/);
      return m ? scripts.find((s) => s.src === m[1]) || null : null;
    },
    createElement(tag) {
      return { tag, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
    },
    addEventListener(type, fn) {
      if (!listeners.doc.has(type)) listeners.doc.set(type, []);
      listeners.doc.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = listeners.doc.get(type);
      if (arr) listeners.doc.set(type, arr.filter((f) => f !== fn));
    },
  };

  const win = {
    document: doc,
    location: {
      protocol: url.protocol,
      host: url.host,
      hostname: url.hostname,
      pathname: url.pathname,
      search: url.search,
      hash: url.hash,
    },
    history: {
      state: null,
      replaceState(_st, _t, next) {
        const u = new URL(next, url.origin);
        win.location.pathname = u.pathname;
        win.location.search = u.search;
        win.location.hash = u.hash;
      },
    },
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); },
    },
    navigator: {
      language: 'en-US',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      maxTouchPoints: 0,
    },
    screen: { width: 1440, height: 900 },
    matchMedia: () => ({ matches: false }),
    performance: {
      now: () => nowMs,
      getEntriesByType: (t) => (t === 'visibility-state' && visibilityEntries ? visibilityEntries : []),
    },
    fetch: (u, init) => { fetches.push({ url: u, init }); return Promise.resolve({ ok: true }); },
    addEventListener(type, fn) {
      if (!listeners.win.has(type)) listeners.win.set(type, []);
      listeners.win.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = listeners.win.get(type);
      if (arr) listeners.win.set(type, arr.filter((f) => f !== fn));
    },
  };

  if (withNativeFetchLater) {
    win.fetchLater = (u, init) => {
      const entry = { url: u, init, aborted: false };
      init?.signal?.addEventListener('abort', () => { entry.aborted = true; });
      beacons.push(entry);
      return { activated: false };
    };
  }

  return {
    win,
    doc,
    store,
    scripts,
    beacons,
    fetches,
    advanceMs(ms) { nowMs += ms; },
    setVisibility(state) {
      doc.visibilityState = state;
      for (const fn of [...(listeners.doc.get('visibilitychange') || [])]) fn();
    },
    firePageHide() {
      for (const fn of [...(listeners.win.get('pagehide') || [])]) fn();
    },
  };
}

function makeFakeAdapter() {
  const creates = [];
  const updates = [];
  return {
    creates,
    updates,
    async createSession(sessionId, payload) {
      creates.push({ sessionId, payload: structuredClone(payload) });
      return { uid: 'anon-uid-1', token: 'fake-id-token-123456' };
    },
    async updateSession(sessionId, fields) {
      updates.push({ sessionId, fields: structuredClone(fields) });
      return { uid: 'anon-uid-1', token: 'fake-id-token-123456' };
    },
  };
}

test('Kvlt and Stage Dive use completely separate Firebase projects, DBs, GA4 Measurement IDs, visited keys, and exclude shared mafium analytics.js', () => {
  assert.notEqual(KVLT_FIREBASE_CONFIG.projectId, STAGE_DIVE_FIREBASE_CONFIG.projectId);
  assert.notEqual(KVLT_FIREBASE_CONFIG.appId, STAGE_DIVE_FIREBASE_CONFIG.appId);
  assert.notEqual(KVLT_DATABASE_ID, STAGE_DIVE_DATABASE_ID);
  assert.notEqual(KVLT_VISITED_KEY, STAGE_DIVE_VISITED_KEY);
  assert.match(KVLT_FIREBASE_CONFIG.measurementId, /^G-[A-Z0-9]{6,}$/);
  assert.match(STAGE_DIVE_FIREBASE_CONFIG.measurementId, /^G-[A-Z0-9]{6,}$/);
  assert.notEqual(KVLT_FIREBASE_CONFIG.measurementId, STAGE_DIVE_FIREBASE_CONFIG.measurementId);
  assert.notEqual(KVLT_FIREBASE_CONFIG.measurementId, 'G-Q7D6SCRXYG');
  assert.notEqual(STAGE_DIVE_FIREBASE_CONFIG.measurementId, 'G-Q7D6SCRXYG');

  const sdHtml = readFileSync(new URL('../stage-dive/index.html', import.meta.url), 'utf8');
  const kvltHtml = readFileSync(new URL('../kvlt/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(sdHtml, /js\/analytics\.js/, 'stage-dive must not load shared mafium.com analytics.js');
  assert.doesNotMatch(kvltHtml, /js\/analytics\.js/, 'kvlt must not load shared mafium.com analytics.js');
});

test('localhost, private IPs, ?embed=1, and #count-off disable telemetry completely', () => {
  for (const host of ['', 'localhost', 'foo.localhost', '127.0.0.1', '192.168.1.26', '10.0.0.5', '172.16.0.1', '::1']) {
    assert.equal(isLocalHost(host), true, `${host} must be treated as local`);
  }
  assert.equal(isLocalHost('mafium.com'), false);

  const localEnv = makeFakeEnv({ href: 'http://127.0.0.1:8765/stage-dive/' });
  const localAdapter = makeFakeAdapter();
  const tLocal = createStageDiveTelemetry({ win: localEnv.win, doc: localEnv.doc, adapter: localAdapter, bootDelayMs: 0, heartbeatMs: 0 });
  assert.equal(tLocal.enabled, false);
  assert.equal(localAdapter.creates.length, 0);

  const embedEnv = makeFakeEnv({ href: 'https://mafium.com/stage-dive/?embed=1' });
  const tEmbed = createStageDiveTelemetry({ win: embedEnv.win, doc: embedEnv.doc, adapter: makeFakeAdapter(), bootDelayMs: 0, heartbeatMs: 0 });
  assert.equal(tEmbed.enabled, false);

  const offEnv = makeFakeEnv({ href: 'https://mafium.com/kvlt/#count-off' });
  const tOff = createKvltTelemetry({ win: offEnv.win, doc: offEnv.doc, adapter: makeFakeAdapter(), bootDelayMs: 0, heartbeatMs: 0 });
  assert.equal(tOff.enabled, false);
  assert.equal(offEnv.store.get(OPT_OUT_KEY), '1');
  assert.equal(offEnv.win.location.hash, '');

  const onEnv = makeFakeEnv({ href: 'https://mafium.com/kvlt/#count-on', storageInit: { [OPT_OUT_KEY]: '1' } });
  const tOn = createKvltTelemetry({ win: onEnv.win, doc: onEnv.doc, adapter: makeFakeAdapter(), bootDelayMs: 0, heartbeatMs: 0 });
  assert.equal(tOn.enabled, true);
  assert.equal(onEnv.store.get(OPT_OUT_KEY), undefined);
  tOn.dispose();
});

test('createForegroundClock excludes backgrounded time via visibility-state entries and via fallback', () => {
  const perfEntries = [
    { name: 'visible', startTime: 0 },
    { name: 'hidden', startTime: 10000 },
    { name: 'visible', startTime: 70000 },
  ];
  const env1 = makeFakeEnv({ visibilityEntries: perfEntries });
  env1.advanceMs(95000);
  const c1 = createForegroundClock({ win: env1.win, doc: env1.doc, perf: env1.win.performance });
  assert.equal(c1.seconds(), 35, '10s + 25s visible, excluding 60s hidden');
  c1.dispose();

  const env2 = makeFakeEnv();
  const c2 = createForegroundClock({ win: env2.win, doc: env2.doc, perf: env2.win.performance });
  env2.advanceMs(12000);
  assert.equal(c2.seconds(), 12);
  env2.setVisibility('hidden');
  env2.advanceMs(120000);
  assert.equal(c2.seconds(), 12, 'hidden time must not inflate foreground seconds');
  env2.setVisibility('visible');
  env2.advanceMs(8000);
  assert.equal(c2.seconds(), 20);
  c2.dispose();
});

test('Stage Dive telemetry logs characters, bosses, modes, matches, wins, secret unlock, GA4 send_to, and exit fetchLater beacon', async () => {
  const env = makeFakeEnv({ href: 'https://mafium.com/stage-dive/', withNativeFetchLater: true });
  const adapter = makeFakeAdapter();
  const t = createStageDiveTelemetry({
    initialCharacter: 'saad',
    jassminUnlocked: false,
    measurementId: 'G-STAGE12345',
    win: env.win,
    doc: env.doc,
    adapter,
    bootDelayMs: 0,
    heartbeatMs: 0,
    debounceMs: 10,
  });

  await Promise.resolve();
  assert.equal(t.enabled, true);
  assert.equal(env.scripts.length, 1);
  assert.match(env.scripts[0].src, /id=G-STAGE12345/);
  assert.equal(adapter.creates.length, 1);

  const created = adapter.creates[0].payload;
  assert.deepEqual(Object.keys(created).sort(), [
    'bosses', 'characters', 'device', 'durationSec', 'jassminUnlocked',
    'lastCharacter', 'locale', 'matches', 'modes', 'os', 'referrer',
    'returning', 'timezone', 'wins',
  ]);
  assert.equal(created.lastCharacter, 'saad');
  assert.equal(created.returning, false);

  env.advanceMs(15000);
  t.trackMatchStart({ mode: 'cpu', character: 'saad', opponent: 'clem', difficulty: 'normal' });
  t.trackBossActivate({ character: 'saad', mode: 'cpu' });
  env.advanceMs(30000);
  t.trackMatchEnd({ mode: 'cpu', character: 'saad', opponent: 'clem', difficulty: 'normal', won: true, scoreSelf: 3, scoreOpp: 1, matchDurationSec: 30 });
  t.trackSecretUnlock('jassmin');
  t.trackMatchStart({ mode: 'pair', character: 'jassmin', opponent: 'adi', pairSecond: 'adi' });
  await t.flush({ force: true });

  const latest = adapter.updates.at(-1).fields;
  assert.deepEqual(latest.characters, { saad: 1, jassmin: 1, adi: 1 });
  assert.deepEqual(latest.bosses, { saad: 1 });
  assert.deepEqual(latest.modes, { cpu: 1, pair: 1 });
  assert.equal(latest.matches, 2);
  assert.equal(latest.wins, 1);
  assert.equal(latest.jassminUnlocked, true);
  assert.equal(latest.durationSec, 45);

  env.advanceMs(10000);
  env.setVisibility('hidden');
  const activeBeacon = env.beacons.findLast((b) => !b.aborted);
  assert.ok(activeBeacon, 'native fetchLater holds a non-aborted exit beacon');
  assert.match(activeBeacon.url, /stage-dive-mafium\/databases\/stage-dive-db\/documents:commit$/);
  const parsed = JSON.parse(activeBeacon.init.body);
  assert.equal(parsed.writes[0].update.fields.durationSec.integerValue, '55');
  assert.deepEqual(parsed.writes[0].updateTransforms, [{ fieldPath: 'endedAt', setToServerValue: 'REQUEST_TIME' }]);

  const gaEvents = env.win.dataLayer.filter((args) => args[0] === 'event').map((args) => ({ name: args[1], params: args[2] }));
  const endEv = gaEvents.find((e) => e.name === 'game_session_end');
  assert.ok(endEv, 'game_session_end emitted to GA4');
  assert.equal(endEv.params.send_to, 'G-STAGE12345');
  assert.equal(endEv.params.transport_type, 'beacon');
  assert.equal(endEv.params.duration_sec, 55);
  assert.equal(endEv.params.characters_used, 'adi,jassmin,saad');

  t.dispose();
});

test('a fighter the visit log does not know yet is counted in Analytics, and never turns a whole visit away', async () => {
  const env = makeFakeEnv({ href: 'https://mafium.com/stage-dive/' }); const adapter = makeFakeAdapter(); const allowed = new Set(['', 'saad', 'sharkas', 'clem', 'adi', 'jassmin']); // the names in the rules of the log
  const t = createStageDiveTelemetry({ initialCharacter: 'bursheh', measurementId: 'G-STAGE12345', win: env.win, doc: env.doc, adapter, bootDelayMs: 0, heartbeatMs: 0, debounceMs: 10 }); await Promise.resolve();
  t.trackMatchStart({ mode: 'cpu', character: 'bursheh', opponent: 'saad', difficulty: 'easy' }); t.trackBossActivate({ character: 'bursheh', mode: 'cpu' }); t.trackMatchStart({ mode: 'pair', character: 'bursheh', opponent: 'adi', pairSecond: 'adi' }); await t.flush({ force: true });
  for (const fields of [adapter.creates[0].payload, adapter.updates.at(-1).fields]) { assert.ok(allowed.has(fields.lastCharacter)); for (const map of [fields.characters, fields.bosses]) for (const who of Object.keys(map)) assert.ok(allowed.has(who), `the log does not know ${who}`); }
  assert.equal(adapter.updates.at(-1).fields.matches, 2, 'his matches still count'); assert.deepEqual(adapter.updates.at(-1).fields.characters, { adi: 1 });
  const said = env.win.dataLayer.map((a) => Array.from(a)).filter(([what, name]) => what === 'event' && name === 'match_start'); assert.equal(said.length, 2); assert.equal(said[0][2].character, 'bursheh'); t.dispose();
});

test('Kvlt telemetry tracks heroes, guest solos, bands, monotonic picks/tours across resets, and keepalive fallback', async () => {
  const env = makeFakeEnv({ href: 'https://mafium.com/kvlt/', withNativeFetchLater: false });
  const adapter = makeFakeAdapter();
  const t = createKvltTelemetry({
    initialHeroes: ['saad'],
    initialTopBand: 'orphic',
    initialActiveBand: 'orphic',
    initialTours: 2,
    measurementId: 'G-KVLT98765',
    win: env.win,
    doc: env.doc,
    adapter,
    bootDelayMs: 0,
    heartbeatMs: 0,
    debounceMs: 10,
  });

  await Promise.resolve();
  assert.equal(adapter.creates.length, 1);
  assert.deepEqual(Object.keys(adapter.creates[0].payload).sort(), [
    'activeBand', 'device', 'durationSec', 'heroesUnlocked', 'locale',
    'os', 'picks', 'referrer', 'returning', 'solos', 'timezone', 'topBand', 'tours',
  ]);

  env.advanceMs(20000);
  t.trackPick();
  t.trackPick();
  t.trackHeroRecruit('sharkas', 'orphic');
  t.trackHeroUpgrade('sharkas', 2);
  t.trackSolo({ character: 'saad', guest: false, band: 'orphic', atHome: true });
  t.trackSolo({ character: 'clem', guest: true, band: 'orphic', atHome: true });
  t.trackBandUnlock('a7x');
  t.trackBandSelect('immortal');
  t.trackBreakUp(3);
  // Simulating a save reset where tours drops back to 1 must NOT decrease telemetry tours.
  t.syncState({ heroes: [], top: 'garage', active: 'garage', tourCount: 1 });
  await t.flush({ force: true });

  const latest = adapter.updates.at(-1).fields;
  assert.deepEqual(latest.heroesUnlocked, ['saad', 'sharkas']);
  assert.deepEqual(latest.solos, { saad: 1, clem: 1 });
  assert.equal(latest.picks, 2);
  assert.equal(latest.tours, 3);

  env.advanceMs(15000);
  env.setVisibility('hidden');
  await Promise.resolve();
  assert.equal(env.fetches.length, 1, 'fallback fetchLater delivers exactly one keepalive POST on hide');
  assert.equal(env.fetches[0].init.keepalive, true);
  const body = JSON.parse(env.fetches[0].init.body);
  assert.equal(body.writes[0].update.fields.durationSec.integerValue, '35');
  assert.match(env.fetches[0].url, /kvlt-mafium\/databases\/kvlt-db\/documents:commit$/);

  t.dispose();
});

test('environment helpers detect device, os, referrer, and buildCommitPayload shapes cleanly', () => {
  assert.equal(detectReferrer('https://www.reddit.com/r/metal/comments/123?x=1'), 'reddit.com');
  assert.equal(detectReferrer('not-a-url'), '');
  assert.equal(detectDevice({ matchMedia: () => ({ matches: true }), screen: { width: 390, height: 844 } }), 'phone');
  assert.equal(detectDevice({ matchMedia: () => ({ matches: true }), screen: { width: 820, height: 1180 } }), 'tablet');
  assert.equal(detectOs({ userAgentData: { platform: 'macOS' } }), 'macos');
  assert.equal(detectOs({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)' }), 'ios');

  const commit = buildCommitPayload({
    projectId: 'kvlt-mafium',
    databaseId: 'kvlt-db',
    sessionId: 'abc123def456ghi78901',
    fields: { durationSec: 42, heroesUnlocked: ['saad'], solos: { saad: 2 } },
  });
  assert.equal(commit.writes[0].currentDocument.exists, true);
  assert.deepEqual(commit.writes[0].updateMask.fieldPaths, ['durationSec', 'heroesUnlocked', 'solos']);
});
