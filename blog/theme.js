// Shared controller for mafium.com/blog:
// - Syncs light/dark theme toggle with homepage via localStorage('color-scheme')
// - Dispatches 'mafium:themechange' so interactive canvases redraw seamlessly
// - Provides scroll-progress fallback & mobile-friendly Share / Copy Link button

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
