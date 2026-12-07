// Shared controller for mafium.com/blog:
// - Syncs light/dark theme toggle with homepage via localStorage('color-scheme')
// - Dispatches 'mafium:themechange' so interactive canvases redraw seamlessly
// - Provides scroll-progress fallback, native Share / Copy Link button
// - Provides reusable hover (desktop) & tap (mobile) inline concept popover engine: initGlossary(dict)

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
    el.innerHTML = `
      <div class="glossary-head">
        <div>
          <div class="glossary-cat">${entry.category || 'Concept'}</div>
          <h4 class="glossary-title">${entry.title}</h4>
        </div>
        <button type="button" class="glossary-close" aria-label="Close summary">✕</button>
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
