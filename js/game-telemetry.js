// Shared privacy-first game telemetry engine (separate GA4 property + separate
// Firebase Firestore Enterprise session log per game).
// Skips local/private hosts, `?embed=1`, and `#count-off` opted-out browsers.

export const FIREBASE_SDK_VERSION = '13.4.0';
export const OPT_OUT_KEY = 'oddmeter-visits-off';
export const OPT_OUT_HASH = '#count-off';
export const OPT_IN_HASH = '#count-on';
export const GTAG_ORIGIN = 'https://www.googletagmanager.com/gtag/js';

const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const TIMEZONE_RE = /^[A-Za-z0-9/_+-]{1,64}$/;
const LOCALE_RE = /^[A-Za-z0-9_-]{1,35}$/;
const HOST_RE = /^[a-z0-9.-]{1,64}$/;
const GA4_ID_RE = /^G-[A-Z0-9]{4,20}$/;

export function isLocalHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  return (
    host === '' ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.test') ||
    host === '::1' ||
    host === '0.0.0.0' ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  );
}

export function makeSessionId(length = 20) {
  const bytes = new Uint8Array(length);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = '';
  for (let i = 0; i < length; i += 1) out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  return out;
}

export function detectTimezone() {
  try {
    const tz = String(Intl.DateTimeFormat().resolvedOptions().timeZone || '').trim();
    if (TIMEZONE_RE.test(tz)) return tz;
  } catch { /* fallback below */ }
  return 'UTC';
}

export function detectLocale(nav = globalThis.navigator) {
  try {
    const raw = String(nav?.language || '').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 35);
    return LOCALE_RE.test(raw) ? raw : '';
  } catch {
    return '';
  }
}

export function detectReferrer(referrer) {
  try {
    const host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, '');
    return HOST_RE.test(host) ? host : '';
  } catch {
    return '';
  }
}

export function detectDevice(win = globalThis.window) {
  let coarse = false;
  try { coarse = Boolean(win?.matchMedia?.('(pointer: coarse)')?.matches); } catch { /* treat as desktop */ }
  if (!coarse) return 'desktop';
  const shortSide = Math.min(Number(win?.screen?.width) || 0, Number(win?.screen?.height) || 0);
  return shortSide > 0 && shortSide < 600 ? 'phone' : 'tablet';
}

export function detectOs(nav = globalThis.navigator) {
  try {
    const platform = String(nav?.userAgentData?.platform || '').toLowerCase();
    if (platform.includes('android')) return 'android';
    if (platform.includes('ios') || platform.includes('iphone') || platform.includes('ipad')) return 'ios';
    if (platform.includes('win')) return 'windows';
    if (platform.includes('mac')) return 'macos';
    if (platform.includes('linux') || platform.includes('chrome os')) return 'linux';
  } catch { /* fall through to UA */ }

  const agent = String(nav?.userAgent || '');
  if (/android/i.test(agent)) return 'android';
  if (/iphone|ipad|ipod/i.test(agent)) return 'ios';
  if (/macintosh/i.test(agent) && Number(nav?.maxTouchPoints) > 1) return 'ios';
  if (/windows/i.test(agent)) return 'windows';
  if (/macintosh|mac os x/i.test(agent)) return 'macos';
  if (/linux|cros/i.test(agent)) return 'linux';
  return 'other';
}

// Converts a JS primitive / list / flat map into Firestore REST Value JSON.
export function toFirestoreValue(value) {
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number' && Number.isFinite(value)) {
    return { integerValue: String(Math.max(0, Math.round(value))) };
  }
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map((item) => toFirestoreValue(item)) } };
  }
  if (value && typeof value === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: '' };
}

export function buildCommitPayload({ projectId, databaseId, sessionId, fields }) {
  const fieldPaths = Object.keys(fields);
  const encoded = {};
  for (const key of fieldPaths) encoded[key] = toFirestoreValue(fields[key]);
  return {
    writes: [
      {
        update: {
          name: `projects/${projectId}/databases/${databaseId}/documents/sessions/${sessionId}`,
          fields: encoded,
        },
        updateMask: { fieldPaths },
        updateTransforms: [
          { fieldPath: 'endedAt', setToServerValue: 'REQUEST_TIME' },
        ],
        currentDocument: { exists: true },
      },
    ],
  };
}

// Minimal fetchLater() fallback for browsers without native fetchLater (Firefox/Safari).
// Uses fetch(..., { keepalive: true }) on visibilitychange -> hidden.
function ensureFetchLater(win, doc) {
  if (typeof win.fetchLater === 'function') return { fn: win.fetchLater.bind(win), native: true };
  const fallback = function fetchLater(url, init = {}) {
    let timeoutHandle = null;
    let activated = false;

    function sendNow() {
      if (!(init.signal && init.signal.aborted)) {
        try {
          if (typeof win.fetch === 'function') {
            win.fetch(url, Object.assign({}, init, { keepalive: true })).catch(() => {});
            activated = true;
          } else if (typeof win.navigator?.sendBeacon === 'function' && init.method === 'POST' && !init.headers) {
            activated = win.navigator.sendBeacon(url, init.body);
          }
        } catch { /* Non-critical telemetry. */ }
      }
      destroy();
    }

    function onVis() {
      if (doc.visibilityState === 'hidden') sendNow();
    }

    function destroy() {
      doc.removeEventListener('visibilitychange', onVis);
      clearTimeout(timeoutHandle);
    }

    if (doc.visibilityState === 'hidden') {
      queueMicrotask(sendNow);
    } else {
      doc.addEventListener('visibilitychange', onVis);
      if (typeof init.activateAfter === 'number' && init.activateAfter >= 0) {
        timeoutHandle = setTimeout(sendNow, init.activateAfter);
      }
    }

    if (init.signal) init.signal.addEventListener('abort', destroy);

    return {
      get activated() { return activated; },
    };
  };
  try { win.fetchLater = fallback; } catch { /* read-only global in tests */ }
  return { fn: fallback, native: false };
}

// Calculates active foreground duration in whole seconds.
// Uses PerformanceTimeline `visibility-state` entries where supported, with a
// visibilitychange accumulator fallback for Firefox/Safari.
export function createForegroundClock({ win = globalThis.window, doc = win?.document, perf = win?.performance } = {}) {
  const nowMs = () => (typeof perf?.now === 'function' ? perf.now() : Date.now());
  let visibleSince = doc?.visibilityState === 'hidden' ? null : nowMs();
  let accumulatedMs = 0;

  const onVisibility = () => {
    const t = nowMs();
    if (doc?.visibilityState === 'hidden') {
      if (visibleSince !== null) {
        accumulatedMs += Math.max(0, t - visibleSince);
        visibleSince = null;
      }
    } else if (visibleSince === null) {
      visibleSince = t;
    }
  };
  doc?.addEventListener?.('visibilitychange', onVisibility);

  function totalMs() {
    if (typeof perf?.getEntriesByType === 'function') {
      let entries = [];
      try { entries = perf.getEntriesByType('visibility-state') || []; } catch { entries = []; }
      if (entries.length > 0) {
        let total = 0;
        const current = nowMs();
        for (let i = 0; i < entries.length; i += 1) {
          if (entries[i].name === 'visible') {
            const start = entries[i].startTime;
            const end = i + 1 < entries.length ? entries[i + 1].startTime : current;
            if (end > start) total += (end - start);
          }
        }
        return total;
      }
    }
    const extra = visibleSince !== null ? Math.max(0, nowMs() - visibleSince) : 0;
    return accumulatedMs + extra;
  }

  let highWaterSec = 0;
  return {
    seconds() {
      const sec = Math.max(0, Math.min(86400, Math.floor(totalMs() / 1000)));
      if (sec > highWaterSec) highWaterSec = sec;
      return highWaterSec;
    },
    dispose() {
      doc?.removeEventListener?.('visibilitychange', onVisibility);
    },
  };
}

function loadGtag(win, doc, loc, measurementId) {
  if (!GA4_ID_RE.test(String(measurementId || ''))) return false;
  try { delete win[`ga-disable-${measurementId}`]; } catch { /* ignore */ }
  if (!Array.isArray(win.dataLayer)) win.dataLayer = [];
  if (typeof win.gtag !== 'function') {
    win.gtag = function gtag() {
      win.dataLayer.push(arguments);
    };
  }
  const src = `${GTAG_ORIGIN}?id=${encodeURIComponent(measurementId)}`;
  const existing = typeof doc.querySelector === 'function' ? doc.querySelector(`script[src="${src}"]`) : null;
  if (!existing) {
    const pageLocation = `${loc.protocol || 'https:'}//${loc.host || loc.hostname}${loc.pathname || '/'}${loc.search || ''}`;
    win.gtag('js', new Date());
    win.gtag('config', measurementId, { page_location: pageLocation });
    if (typeof doc.createElement === 'function' && doc.head) {
      const script = doc.createElement('script');
      script.async = true;
      script.src = src;
      script.setAttribute?.('fetchpriority', 'low');
      if ('fetchPriority' in script) script.fetchPriority = 'low';
      doc.head.appendChild(script);
    }
  }
  return true;
}

export function createFirebaseSessionAdapter({
  firebaseConfig,
  databaseId,
  sdkBase = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`,
} = {}) {
  let readyPromise = null;

  async function ensureSdk() {
    if (readyPromise) return readyPromise;
    readyPromise = (async () => {
      const [appMod, authMod, fsMod] = await Promise.all([
        import(`${sdkBase}/firebase-app.js`),
        import(`${sdkBase}/firebase-auth.js`),
        import(`${sdkBase}/firebase-firestore.js`),
      ]);
      const appName = firebaseConfig.projectId;
      const existing = appMod.getApps().find((a) => a.name === appName);
      const app = existing ?? appMod.initializeApp(firebaseConfig, appName);
      const auth = authMod.getAuth(app);
      const db = fsMod.getFirestore(app, databaseId);
      let user = auth.currentUser;
      if (!user) {
        const cred = await authMod.signInAnonymously(auth);
        user = cred.user;
      }
      return { auth, db, fsMod, user };
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
    return readyPromise;
  }

  return {
    async createSession(sessionId, payload) {
      const { db, fsMod, user } = await ensureSdk();
      const token = await user.getIdToken();
      await fsMod.setDoc(fsMod.doc(db, 'sessions', sessionId), {
        ...payload,
        ownerUid: user.uid,
        startedAt: fsMod.serverTimestamp(),
        endedAt: fsMod.serverTimestamp(),
      });
      return { uid: user.uid, token };
    },
    async updateSession(sessionId, fields) {
      const { db, fsMod, user } = await ensureSdk();
      const token = await user.getIdToken();
      await fsMod.updateDoc(fsMod.doc(db, 'sessions', sessionId), {
        ...fields,
        endedAt: fsMod.serverTimestamp(),
      });
      return { uid: user.uid, token };
    },
  };
}

export function createGameTelemetry({
  firebaseConfig,
  databaseId,
  measurementId = firebaseConfig?.measurementId || '',
  visitedKey,
  getSnapshot,
  getSessionEndParams,
  adapter = null,
  win = globalThis.window,
  doc = win?.document,
  location = win?.location,
  enabled = true,
  heartbeatMs = 45000,
  debounceMs = 2500,
  bootDelayMs = 1200,
} = {}) {
  const noop = {
    enabled: false,
    sessionId: '',
    gaEnabled: false,
    event() {},
    markDirty() {},
    flush() { return Promise.resolve(); },
    durationSec() { return 0; },
    dispose() {},
  };

  if (!enabled || !win || !doc || !location || !firebaseConfig?.projectId || !databaseId) return noop;
  if (isLocalHost(location.hostname)) return noop;
  if (new URLSearchParams(location.search || '').get('embed') === '1') return noop;

  let storage = null;
  try { storage = win.localStorage; } catch { /* Storage is optional. */ }

  const arrivalHash = location.hash;
  if (arrivalHash === OPT_OUT_HASH || arrivalHash === OPT_IN_HASH) {
    try {
      if (arrivalHash === OPT_OUT_HASH) storage?.setItem(OPT_OUT_KEY, '1');
      else storage?.removeItem(OPT_OUT_KEY);
    } catch { /* Storage is optional. */ }
    if (win.location?.hash === arrivalHash) {
      try { win.history?.replaceState?.(win.history.state, '', `${location.pathname}${location.search}`); } catch { /* ignore */ }
    }
  }

  let optedOut = arrivalHash === OPT_OUT_HASH;
  if (!optedOut) {
    try { optedOut = storage?.getItem(OPT_OUT_KEY) === '1'; } catch { /* count by default */ }
  }
  if (optedOut) {
    if (GA4_ID_RE.test(String(measurementId || ''))) {
      try { win[`ga-disable-${measurementId}`] = true; } catch { /* ignore */ }
    }
    return noop;
  }

  let returning = false;
  if (visitedKey) {
    try {
      returning = storage?.getItem(visitedKey) === '1';
      storage?.setItem(visitedKey, '1');
    } catch { /* Storage is optional. */ }
  }

  const gaEnabled = loadGtag(win, doc, location, measurementId);
  const sessionId = makeSessionId(20);
  const clock = createForegroundClock({ win, doc, perf: win.performance });
  const { fn: fetchLaterFn, native: nativeFetchLater } = ensureFetchLater(win, doc);
  const cloud = adapter || createFirebaseSessionAdapter({ firebaseConfig, databaseId });
  const commitUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${encodeURIComponent(databaseId)}/documents:commit`;

  const meta = {
    timezone: detectTimezone(),
    locale: detectLocale(win.navigator),
    device: detectDevice(win),
    os: detectOs(win.navigator),
    referrer: detectReferrer(doc.referrer),
    returning,
  };

  let created = false;
  let creating = null;
  let cachedToken = '';
  let lastSentKey = '';
  let lastSentDuration = -1;
  let lastBeaconKey = '';
  let lastGaDuration = -1;
  let debounceTimer = null;
  let bootTimer = null;
  let heartbeatTimer = null;
  let laterController = null;
  let disposed = false;

  function emitGa(name, params = {}, { beacon = false } = {}) {
    if (!gaEnabled || typeof name !== 'string' || !name) return;
    const payload = { ...params, send_to: measurementId };
    if (beacon) payload.transport_type = 'beacon';
    try { win.gtag?.('event', name, payload); } catch { /* Non-critical. */ }
  }

  function currentDynamicFields() {
    const snap = typeof getSnapshot === 'function' ? (getSnapshot() || {}) : {};
    return {
      ...snap,
      durationSec: clock.seconds(),
    };
  }

  function queueExitBeacon() {
    if (!created || !cachedToken || disposed) return;
    const fields = currentDynamicFields();
    const body = JSON.stringify(buildCommitPayload({
      projectId: firebaseConfig.projectId,
      databaseId,
      sessionId,
      fields,
    }));
    const beaconKey = `${cachedToken.slice(-12)}|${body}`;
    if (beaconKey === lastBeaconKey && doc.visibilityState === 'hidden') return;
    lastBeaconKey = beaconKey;
    if (laterController) {
      try { laterController.abort(); } catch { /* ignore */ }
    }
    laterController = typeof AbortController === 'function' ? new AbortController() : null;
    try {
      fetchLaterFn(commitUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cachedToken}`,
        },
        body,
        ...(laterController ? { signal: laterController.signal } : {}),
      });
    } catch { /* Quota or network errors must never surface to the game. */ }
  }

  async function ensureCreated() {
    if (created || disposed) return created;
    if (creating) return creating;
    creating = (async () => {
      try {
        const dyn = currentDynamicFields();
        const res = await cloud.createSession(sessionId, { ...meta, ...dyn });
        created = true;
        cachedToken = res?.token || '';
        lastSentDuration = dyn.durationSec;
        lastSentKey = JSON.stringify(dyn);
        queueExitBeacon();
        return true;
      } catch {
        return false;
      } finally {
        creating = null;
      }
    })();
    return creating;
  }

  async function flush({ force = false } = {}) {
    if (disposed) return;
    clearTimeout(debounceTimer);
    debounceTimer = null;
    if (!created) {
      await ensureCreated();
      return;
    }
    const dyn = currentDynamicFields();
    const key = JSON.stringify(dyn);
    if (!force && key === lastSentKey) return;
    if (!force && dyn.durationSec - lastSentDuration < 5 && JSON.stringify({ ...dyn, durationSec: 0 }) === JSON.stringify({ ...JSON.parse(lastSentKey || '{}'), durationSec: 0 })) {
      return;
    }
    try {
      const res = await cloud.updateSession(sessionId, dyn);
      if (res?.token) cachedToken = res.token;
      lastSentDuration = dyn.durationSec;
      lastSentKey = key;
      queueExitBeacon();
    } catch { /* Non-critical. */ }
  }

  function markDirty({ immediate = false } = {}) {
    if (disposed) return;
    if (created) queueExitBeacon();
    if (immediate) {
      flush({ force: true });
      return;
    }
    if (debounceTimer) return;
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      flush();
    }, debounceMs);
  }

  function sendGaSessionEnd() {
    if (!gaEnabled || disposed) return;
    const sec = clock.seconds();
    if (sec === lastGaDuration && sec > 0) return;
    lastGaDuration = sec;
    const extra = typeof getSessionEndParams === 'function' ? (getSessionEndParams() || {}) : {};
    emitGa('game_session_end', {
      duration_sec: sec,
      timezone: meta.timezone,
      device: meta.device,
      os: meta.os,
      returning: meta.returning ? 1 : 0,
      ...extra,
    }, { beacon: true });
  }

  const onVisibilityChange = () => {
    if (doc.visibilityState === 'hidden') {
      sendGaSessionEnd();
      if (created) {
        queueExitBeacon();
        if (nativeFetchLater) flush({ force: true });
      }
    }
  };
  const onPageHide = () => {
    sendGaSessionEnd();
    if (created) queueExitBeacon();
  };

  doc.addEventListener?.('visibilitychange', onVisibilityChange);
  win.addEventListener?.('pagehide', onPageHide);

  // Lazy boot: avoid any Firebase SDK work during first-frame render / asset download.
  const startSession = () => {
    if (disposed) return;
    emitGa('session_info', {
      timezone: meta.timezone,
      device: meta.device,
      os: meta.os,
      returning: meta.returning ? 1 : 0,
    });
    ensureCreated();
  };
  if (bootDelayMs <= 0) {
    startSession();
  } else {
    bootTimer = setTimeout(() => {
      if (typeof win.requestIdleCallback === 'function') {
        win.requestIdleCallback(startSession, { timeout: 2500 });
      } else {
        startSession();
      }
    }, bootDelayMs);
  }

  if (heartbeatMs > 0) {
    heartbeatTimer = setInterval(() => {
      if (disposed || doc.visibilityState === 'hidden') return;
      if (created) {
        queueExitBeacon();
        if (clock.seconds() - lastSentDuration >= 30) flush();
      }
    }, heartbeatMs);
  }

  return {
    enabled: true,
    sessionId,
    gaEnabled,
    meta,
    event: emitGa,
    markDirty,
    flush,
    durationSec: () => clock.seconds(),
    dispose() {
      disposed = true;
      clearTimeout(bootTimer);
      clearTimeout(debounceTimer);
      clearInterval(heartbeatTimer);
      if (laterController) {
        try { laterController.abort(); } catch { /* ignore */ }
      }
      doc.removeEventListener?.('visibilitychange', onVisibilityChange);
      win.removeEventListener?.('pagehide', onPageHide);
      clock.dispose();
    },
  };
}
