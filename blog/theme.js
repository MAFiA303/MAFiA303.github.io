import { startLogoSwimIntro } from '../js/logo-swim.js?v=8';

// Shared controller for mafium.com/blog:
// - Syncs light/dark theme toggle with homepage via localStorage('color-scheme')
// - Runs the living Mafium skull-octopus tentacle animation on masthead wordmark
// - Dispatches 'mafium:themechange' so interactive canvases redraw seamlessly
// - Provides scroll-progress fallback, native Share / Copy Link button
// - Provides reusable hover (desktop) & tap (mobile) inline concept popover engine: initGlossary(dict)

const wmMark = document.querySelector('.wordmark-mark');
const wmLink = wmMark?.closest('.wordmark') ?? wmMark;
if (wmMark) {
  startLogoSwimIntro({
    container: wmMark,
    trigger: wmLink,
    keyBg: [11, 10, 13],
    fillBg: '#0b0a0d',
    cacheKey: 'mafium-blog-wm',
    contentScale: 0.935,
    clipToBox: true,
    canvasClass: 'logo-swim-canvas',
  });
}

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');

export function isDarkActive() {
  const content = colorSchemeMeta?.content;
  if (content === 'dark') return true;
  if (content === 'light') return false;
  return darkQuery.matches;
}

export function themeToken(name) {
  const suffix = isDarkActive() ? 'dark' : 'light';
  return getComputedStyle(document.documentElement)
    .getPropertyValue(`--${name}-${suffix}`)
    .trim();
}

function notifyThemeChange() {
  requestAnimationFrame(() => {
    window.dispatchEvent(new Event('mafium:themechange'));
  });
}

function applyStoredScheme(value) {
  if (!colorSchemeMeta) return;
  colorSchemeMeta.content = value === 'light' || value === 'dark' ? value : 'light dark';
  notifyThemeChange();
}

const themeToggle = document.getElementById('theme-toggle');
themeToggle?.addEventListener('click', () => {
  const target = isDarkActive() ? 'light' : 'dark';
  const osScheme = darkQuery.matches ? 'dark' : 'light';
  try {
    if (target === osScheme) {
      localStorage.removeItem('color-scheme');
      applyStoredScheme(null);
    } else {
      localStorage.setItem('color-scheme', target);
      applyStoredScheme(target);
    }
  } catch {
    applyStoredScheme(target === osScheme ? null : target);
  }
});

window.addEventListener('storage', (event) => {
  if (event.key === 'color-scheme') applyStoredScheme(event.newValue);
});

darkQuery.addEventListener('change', notifyThemeChange);

// Scroll progress fallback when animation-timeline: scroll() is unsupported
const progressEl = document.getElementById('scroll-progress');
if (progressEl && !CSS.supports('animation-timeline', 'scroll()')) {
  const updateProgress = () => {
    if (reducedMotionQuery.matches) {
      progressEl.style.transform = 'scaleX(0)';
      return;
    }
    const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.max(0, Math.min(1, window.scrollY / scrollable));
    progressEl.style.transform = `scaleX(${ratio})`;
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });
  updateProgress();
}

// Native Share API on mobile, copy-link fallback on desktop
for (const btn of document.querySelectorAll('[data-share-btn]')) {
  btn.addEventListener('click', async () => {
    const shareData = {
      title: document.title,
      text: document.querySelector('meta[name="description"]')?.content || document.title,
      url: window.location.href,
    };
    const labelEl = btn.querySelector('[data-share-label]') || btn;
    const orig = labelEl.textContent;
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      labelEl.textContent = 'Link copied ✓';
      setTimeout(() => { labelEl.textContent = orig; }, 2000);
    } catch {
      window.prompt('Copy link to share:', window.location.href);
    }
  });
}

// =========================================================================
// REUSABLE INLINE GLOSSARY POPOVER ENGINE (HOVER ON DESKTOP + TAP ON MOBILE)
// =========================================================================
export function initGlossary(dictionary) {
  let pop = null;
  let activeTrigger = null;
  let hideTimer = null;
  let pinnedByClick = false;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  function ensurePopover() {
    if (pop) return pop;
    pop = document.createElement('div');
    pop.className = 'glossary-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-live', 'polite');
    pop.hidden = true;
    document.body.appendChild(pop);

    pop.addEventListener('mouseenter', () => clearTimeout(hideTimer));
    pop.addEventListener('mouseleave', () => {
      if (!pinnedByClick) scheduleHide();
    });
    return pop;
  }

  function closePopover() {
    clearTimeout(hideTimer);
    if (activeTrigger) activeTrigger.classList.remove('is-open');
    activeTrigger = null;
    pinnedByClick = false;
    if (pop) pop.hidden = true;
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!pinnedByClick) closePopover();
    }, 180);
  }

  function positionPopover(trigger) {
    if (!pop || pop.hidden || !trigger) return;
    const rect = trigger.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const pad = 12;
    const gap = 8;

    let left = rect.left + rect.width / 2 - popRect.width / 2;
    left = Math.max(pad, Math.min(window.innerWidth - popRect.width - pad, left));

    let top = rect.bottom + gap;
    if (top + popRect.height > window.innerHeight - pad) {
      const above = rect.top - popRect.height - gap;
      if (above >= pad) top = above;
      else top = Math.max(pad, window.innerHeight - popRect.height - pad);
    }

    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }

  function openPopover(trigger, { pin = false } = {}) {
    const key = trigger?.dataset?.term;
    const entry = key && dictionary[key];
    if (!entry) return;

    clearTimeout(hideTimer);
    if (activeTrigger && activeTrigger !== trigger) {
      activeTrigger.classList.remove('is-open');
    }
    activeTrigger = trigger;
    pinnedByClick = pin || pinnedByClick;
    trigger.classList.add('is-open');

    const el = ensurePopover();
    const spokenText = (entry.summary + (entry.why ? ' ' + entry.why : '')).replace(/"/g, '&quot;');
    el.innerHTML = `
      <div class="glossary-head">
        <div>
          <div class="glossary-cat">${entry.category || 'Concept'}</div>
          <h4 class="glossary-title">${entry.title}</h4>
        </div>
        <div class="glossary-actions">
          <button type="button" class="tts-btn" data-tts-id="term-${key}" data-tts-text="${spokenText}" aria-label="Listen to summary" title="Listen (Ava Neural)">${SPEAKER_SVG}</button>
          <button type="button" class="glossary-close" aria-label="Close summary">✕</button>
        </div>
      </div>
      <p class="glossary-summary">${entry.summary}</p>
      ${entry.why ? `<p class="glossary-why"><strong>Why it matters here:</strong> ${entry.why}</p>` : ''}
      ${entry.url ? `<a class="glossary-link" href="${entry.url}" target="_blank" rel="noopener noreferrer">${entry.linkLabel || 'Read on Wikipedia'} ↗</a>` : ''}
    `;
    el.querySelector('.glossary-close')?.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopover();
    });

    el.hidden = false;
    positionPopover(trigger);
  }

  // Event delegation so dynamically rendered .term buttons always work
  document.addEventListener('mouseover', (e) => {
    if (!finePointer.matches) return;
    const trigger = e.target.closest?.('.term[data-term]');
    if (!trigger) return;
    if (activeTrigger === trigger && pop && !pop.hidden) {
      clearTimeout(hideTimer);
      return;
    }
    pinnedByClick = false;
    openPopover(trigger, { pin: false });
  });

  document.addEventListener('mouseout', (e) => {
    if (!finePointer.matches || pinnedByClick) return;
    const trigger = e.target.closest?.('.term[data-term]');
    if (!trigger) return;
    const to = e.relatedTarget;
    if (to && (trigger.contains(to) || pop?.contains(to))) return;
    scheduleHide();
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest?.('.term[data-term]');
    if (trigger) {
      e.preventDefault();
      e.stopPropagation();
      if (activeTrigger === trigger && pop && !pop.hidden && pinnedByClick) {
        closePopover();
      } else {
        openPopover(trigger, { pin: true });
      }
      return;
    }
    if (pop && !pop.hidden && !pop.contains(e.target)) {
      closePopover();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pop && !pop.hidden) closePopover();
  });

  window.addEventListener('scroll', () => {
    if (activeTrigger && pop && !pop.hidden) positionPopover(activeTrigger);
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (activeTrigger && pop && !pop.hidden) positionPopover(activeTrigger);
  });
}

// =========================================================================
// REUSABLE PER-PARAGRAPH NEURAL TTS ($0 STATIC AVA MP3 + BROWSER FALLBACK)
// =========================================================================
export const SPEAKER_SVG = `<svg viewBox="0 0 18 18" width="15" height="15" aria-hidden="true"><path d="M3.2 7.1h2.6l3.4-2.8v9.4L5.8 10.9H3.2a.7.7 0 0 1-.7-.7V7.8a.7.7 0 0 1 .7-.7Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M12.1 6.4a3.6 3.6 0 0 1 0 5.2M14.2 4.5a6.2 6.2 0 0 1 0 9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const STOP_SVG = `<svg viewBox="0 0 18 18" width="14" height="14" aria-hidden="true"><rect x="4.5" y="4.5" width="9" height="9" rx="2" fill="currentColor"/></svg>`;
const LOAD_SVG = `<svg viewBox="0 0 18 18" width="14" height="14" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="22 14"><animateTransform attributeName="transform" type="rotate" from="0 9 9" to="360 9 9" dur="0.75s" repeatCount="indefinite"/></circle></svg>`;

export function ttsButtonHtml(clipId = '', label = 'Listen to this paragraph') {
  const idAttr = clipId ? ` data-tts-id="${clipId}"` : '';
  return `<button type="button" class="tts-btn"${idAttr} aria-label="${label}" title="${label} (Ava Neural)">${SPEAKER_SVG}</button>`;
}

export function initParagraphTTS({
  audioBase = './audio',
  voiceLabel = 'Ava Neural',
} = {}) {
  const RATE_KEY = 'mafium-tts-rate';
  const RATES = [1, 1.25, 1.5, 0.9];
  let rate = 1;
  try {
    const savedRate = parseFloat(localStorage.getItem(RATE_KEY) || '1');
    if (RATES.includes(savedRate)) rate = savedRate;
  } catch {}

  const audioCache = new Map();
  let currentAudio = null;
  let currentBtn = null;
  let currentHost = null;
  let usingSpeech = false;
  let isPaused = false;
  let dock = null;

  let cachedVoices = [];
  function refreshVoices() {
    if (!('speechSynthesis' in window)) return [];
    const list = window.speechSynthesis.getVoices() || [];
    if (list.length) cachedVoices = list;
    return cachedVoices;
  }

  function pickNaturalFemaleVoice() {
    const voices = refreshVoices();
    if (!voices.length) return null;
    const enVoices = voices.filter(v => /^en/i.test(v.lang));
    const pool = enVoices.length ? enVoices : voices;
    const isMale = /\b(david|mark|guy|george|daniel|james|richard|sean|ryan|christopher|andrew|brian|roger|steffan|eric|davis|tony|jason|liam|connor|william|thomas|ravi|prabhat|male)\b/i;
    const prefs = [
      /Ava.*Natural|AvaMultilingual/i,
      /Emma.*Natural|Aria.*Natural|Jenny.*Natural|Sonia.*Natural/i,
      /Microsoft (Ava|Emma|Aria|Jenny|Sonia|Libby|Natasha|Clara|Zira|Hazel|Susan|Linda)/i,
      /Google US English/i,
      /Google UK English Female/i,
      /\b(Samantha|Ava|Allison|Nora|Karen|Victoria|Moira|Tessa|Zira|Fiona|Serena|Catherine|Martha)\b/i,
      /female|woman/i,
    ];
    for (const rx of prefs) {
      const match = pool.find(v => rx.test(v.name) && !isMale.test(v.name));
      if (match) return match;
    }
    const nonMale = pool.find(v => /^en-US/i.test(v.lang) && !isMale.test(v.name))
      || pool.find(v => !isMale.test(v.name));
    return nonMale || pool[0] || null;
  }

  if ('speechSynthesis' in window) {
    refreshVoices();
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    } catch {}
  }

  function ensureDock() {
    if (dock) return dock;
    dock = document.createElement('div');
    dock.className = 'tts-dock';
    dock.hidden = true;
    dock.innerHTML = `
      <span class="tts-wave" aria-hidden="true"></span>
      <span class="tts-dock-label" data-dock-voice>${voiceLabel}</span>
      <button type="button" class="tts-dock-btn" data-dock-toggle aria-label="Pause or resume">Pause</button>
      <button type="button" class="tts-dock-btn" data-dock-rate aria-label="Playback speed">${rate}×</button>
      <button type="button" class="tts-dock-btn" data-dock-stop aria-label="Stop audio">✕</button>
    `;
    document.body.appendChild(dock);

    dock.querySelector('[data-dock-toggle]').addEventListener('click', () => {
      if (currentAudio) {
        if (currentAudio.paused) {
          currentAudio.play().catch(() => {});
          isPaused = false;
        } else {
          currentAudio.pause();
          isPaused = true;
        }
        syncDock();
      } else if (usingSpeech && 'speechSynthesis' in window) {
        if (isPaused) {
          window.speechSynthesis.resume();
          isPaused = false;
        } else {
          window.speechSynthesis.pause();
          isPaused = true;
        }
        syncDock();
      }
    });

    dock.querySelector('[data-dock-rate]').addEventListener('click', () => {
      const nextIdx = (RATES.indexOf(rate) + 1) % RATES.length;
      rate = RATES[nextIdx];
      try { localStorage.setItem(RATE_KEY, String(rate)); } catch {}
      if (currentAudio) currentAudio.playbackRate = rate;
      syncDock();
    });

    dock.querySelector('[data-dock-stop]').addEventListener('click', () => stopAll());
    return dock;
  }

  function syncDock(customLabel) {
    const el = ensureDock();
    el.querySelector('[data-dock-voice]').textContent = customLabel || voiceLabel;
    el.querySelector('[data-dock-toggle]').textContent = isPaused ? 'Play' : 'Pause';
    el.querySelector('[data-dock-rate]').textContent = `${rate}×`;
    el.classList.toggle('is-paused', isPaused);
  }

  function clearActiveUi() {
    if (currentBtn) {
      currentBtn.classList.remove('is-playing', 'is-loading');
      currentBtn.innerHTML = SPEAKER_SVG;
      currentBtn.setAttribute('aria-pressed', 'false');
    }
    if (currentHost) currentHost.classList.remove('is-speaking');
    currentBtn = null;
    currentHost = null;
    isPaused = false;
    if (dock) dock.hidden = true;
  }

  function stopAll() {
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      } catch {}
      currentAudio = null;
    }
    if (usingSpeech && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    usingSpeech = false;
    clearActiveUi();
  }

  function extractTextForBtn(btn) {
    if (btn.dataset.ttsText) return btn.dataset.ttsText.trim();
    const host = btn.closest('.speakable');
    if (host) {
      const clone = host.cloneNode(true);
      clone.querySelectorAll('.tts-btn').forEach(el => el.remove());
      return (clone.textContent || '').replace(/\s+/g, ' ').trim();
    }
    return '';
  }

  function playWithBrowserFallback(btn, text) {
    if (!('speechSynthesis' in window) || !text) {
      clearActiveUi();
      return;
    }
    try { window.speechSynthesis.cancel(); } catch {}
    usingSpeech = true;
    isPaused = false;
    const utt = new SpeechSynthesisUtterance(text);
    const voice = pickNaturalFemaleVoice();
    if (voice) utt.voice = voice;
    utt.lang = voice?.lang || 'en-US';
    utt.rate = rate;
    utt.onstart = () => {
      if (currentBtn !== btn) return;
      btn.classList.remove('is-loading');
      btn.classList.add('is-playing');
      btn.innerHTML = STOP_SVG;
      btn.setAttribute('aria-pressed', 'true');
      const el = ensureDock();
      el.hidden = false;
      syncDock(voice ? voice.name.split(' ').slice(0, 2).join(' ') : 'Browser Voice');
    };
    utt.onend = () => { if (currentBtn === btn) stopAll(); };
    utt.onerror = () => { if (currentBtn === btn) stopAll(); };
    window.speechSynthesis.speak(utt);
  }

  function playForButton(btn) {
    if (currentBtn === btn) {
      stopAll();
      return;
    }
    stopAll();
    currentBtn = btn;
    currentHost = btn.closest('.speakable');
    if (currentHost) currentHost.classList.add('is-speaking');
    btn.classList.add('is-loading');
    btn.innerHTML = LOAD_SVG;

    const clipId = btn.dataset.ttsId;
    const fallbackText = extractTextForBtn(btn);

    if (clipId && audioBase) {
      const url = `${audioBase}/${encodeURIComponent(clipId)}.mp3`;
      let audio = audioCache.get(url);
      if (!audio) {
        audio = new Audio(url);
        audio.preload = 'auto';
        audioCache.set(url, audio);
      }
      currentAudio = audio;
      if (audio.readyState > 0) {
        try { audio.currentTime = 0; } catch {}
      }
      audio.playbackRate = rate;

      let fellBack = false;
      const triggerFallback = () => {
        if (fellBack || currentBtn !== btn) return;
        fellBack = true;
        audioCache.delete(url);
        if (currentAudio === audio) currentAudio = null;
        playWithBrowserFallback(btn, fallbackText);
      };

      audio.onended = () => { if (currentAudio === audio) stopAll(); };
      audio.onerror = triggerFallback;

      const startPlay = audio.play();
      if (startPlay && typeof startPlay.then === 'function') {
        startPlay.then(() => {
          if (currentBtn !== btn) return;
          btn.classList.remove('is-loading');
          btn.classList.add('is-playing');
          btn.innerHTML = STOP_SVG;
          btn.setAttribute('aria-pressed', 'true');
          isPaused = false;
          const el = ensureDock();
          el.hidden = false;
          syncDock(voiceLabel);
        }).catch((err) => {
          if (err && err.name === 'AbortError' && currentBtn !== btn) return;
          triggerFallback();
        });
      }
    } else {
      playWithBrowserFallback(btn, fallbackText);
    }
  }

  function hydrateButtons() {
    for (const b of document.querySelectorAll('.tts-btn')) {
      if (!b.innerHTML.trim()) b.innerHTML = SPEAKER_SVG;
    }
  }
  hydrateButtons();

  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('.tts-btn');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    playForButton(btn);
  });

  window.addEventListener('beforeunload', stopAll);
  return { stop: stopAll, hydrateButtons };
}
