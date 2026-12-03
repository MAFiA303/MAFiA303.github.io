// Firebase / Google Analytics 4 web stream for mafium.com (Property 566809418,
// separate from the Android game property 550302706).
// Skips local/private addresses, `?embed=1` iframes, and browsers opted out
// via `#count-off` (`#count-on` re-enables; shares key with Oddmeter).
(() => {
  const MEASUREMENT_ID = 'G-Q7D6SCRXYG';
  const OPT_OUT_KEY = 'oddmeter-visits-off';
  const OPT_OUT_HASH = '#count-off';
  const OPT_IN_HASH = '#count-on';

  const loc = window.location;
  if (!loc || !document?.head) return;

  const host = String(loc.hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (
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
  ) {
    return;
  }

  if (new URLSearchParams(loc.search || '').get('embed') === '1') return;

  let storage = null;
  try { storage = window.localStorage; } catch { /* Storage is optional. */ }

  const arrivalHash = loc.hash;
  if (arrivalHash === OPT_OUT_HASH || arrivalHash === OPT_IN_HASH) {
    try {
      if (arrivalHash === OPT_OUT_HASH) storage?.setItem(OPT_OUT_KEY, '1');
      else storage?.removeItem(OPT_OUT_KEY);
    } catch { /* Storage is optional. */ }
    try {
      window.history?.replaceState?.(window.history.state, '', `${loc.pathname}${loc.search}`);
    } catch { /* Keep going. */ }
  }

  let optedOut = arrivalHash === OPT_OUT_HASH;
  if (!optedOut) {
    try { optedOut = storage?.getItem(OPT_OUT_KEY) === '1'; } catch { /* Count by default. */ }
  }
  if (optedOut) {
    window[`ga-disable-${MEASUREMENT_ID}`] = true;
    return;
  }

  delete window[`ga-disable-${MEASUREMENT_ID}`];
  window.dataLayer = Array.isArray(window.dataLayer) ? window.dataLayer : [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }
  const src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`;
  if (!document.querySelector(`script[src="${src}"]`)) {
    const pageLocation = `${loc.protocol}//${loc.host}${loc.pathname || '/'}${loc.search || ''}`;
    window.gtag('js', new Date());
    window.gtag('config', MEASUREMENT_ID, { page_location: pageLocation });

    const script = document.createElement('script');
    script.async = true;
    script.src = src;
    script.setAttribute('fetchpriority', 'low');
    if ('fetchPriority' in script) script.fetchPriority = 'low';
    document.head.appendChild(script);
  }
})();
