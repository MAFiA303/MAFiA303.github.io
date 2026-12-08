/**
 * Pixel-art AI Research Lab stage for mafium.com/blog/ai-timeline/
 *
 * Sibling to Oddmeter's pixel-art studio drummer (`oddmeter/drummer.js`):
 * crisp 1:1 square-pixel virtual buffer (`imageSmoothingEnabled = false`),
 * warm studio-charcoal palette, dark `#0b0e17` sprite outlines, Mafium
 * skull-octopus wall emblem, and three live stations reacting in real time
 * to every milestone, hover, chain selection, and Time Line scrub:
 *   - Left:   Math & Lean 4 chalkboard + proof terminal
 *   - Center: Global GPU server racks + world-origin pixel flag marquee + researcher
 *   - Right:  Cyber security radar scope + rotating red-alert beacon
 */

const VH = 82;
const MIN_SCENE_VW = 236;

// Miniature 11x11 pixel Mafium skull-octopus wall plaque (Oddmeter family signature)
const MAFIUM_PAL = {
  H: '#ff549c',
  C: '#df2b68',
  M: '#b01872',
  P: '#8d6be6',
  V: '#5c3ab8',
  W: '#ffe4f6',
};
const MAFIUM_ART = [
  '...HCMMP...',
  '..WHCMMPV..',
  '..HCMMPPV..',
  '..C.CMP.V..',
  '...CCMMP...',
  '.H.C.M.P.V.',
  'HC.C.M.P.PV',
  '.C.H.M.V.V.',
  '..H..M..V..',
];

// Crisp 9x6 pixel flags for model origin countries
function drawPixelFlag(g, x, y, country, lit) {
  const bx = Math.round(x);
  const by = Math.round(y);
  g.fillStyle = '#0b0e17';
  g.fillRect(bx - 1, by - 1, 11, 8);

  const key = (country || 'US').toLowerCase();
  if (key.includes('china')) {
    g.fillStyle = '#dc2626';
    g.fillRect(bx, by, 9, 6);
    g.fillStyle = '#fde047';
    g.fillRect(bx + 1, by + 1, 2, 2);
    g.fillRect(bx + 4, by + 1, 1, 1);
    g.fillRect(bx + 4, by + 3, 1, 1);
  } else if (key.includes('uae') || key.includes('gulf')) {
    g.fillStyle = '#16a34a';
    g.fillRect(bx + 2, by, 7, 2);
    g.fillStyle = '#f8fafc';
    g.fillRect(bx + 2, by + 2, 7, 2);
    g.fillStyle = '#18181b';
    g.fillRect(bx + 2, by + 4, 7, 2);
    g.fillStyle = '#dc2626';
    g.fillRect(bx, by, 2, 6);
  } else if (key.includes('qatar')) {
    g.fillStyle = '#f8fafc';
    g.fillRect(bx, by, 3, 6);
    g.fillStyle = '#881337';
    g.fillRect(bx + 3, by, 6, 6);
    g.fillRect(bx + 2, by + 1, 1, 1);
    g.fillRect(bx + 2, by + 3, 1, 1);
    g.fillRect(bx + 2, by + 5, 1, 1);
  } else if (key.includes('saudi')) {
    g.fillStyle = '#15803d';
    g.fillRect(bx, by, 9, 6);
    g.fillStyle = '#f8fafc';
    g.fillRect(bx + 2, by + 2, 5, 1);
    g.fillRect(bx + 2, by + 4, 5, 1);
  } else if (key.includes('france') || key.includes('europe')) {
    g.fillStyle = '#2563eb';
    g.fillRect(bx, by, 3, 6);
    g.fillStyle = '#f8fafc';
    g.fillRect(bx + 3, by, 3, 6);
    g.fillStyle = '#dc2626';
    g.fillRect(bx + 6, by, 3, 6);
  } else if (key.includes('switz')) {
    g.fillStyle = '#dc2626';
    g.fillRect(bx, by, 9, 6);
    g.fillStyle = '#f8fafc';
    g.fillRect(bx + 4, by + 1, 1, 4);
    g.fillRect(bx + 2, by + 2, 5, 2);
  } else if (key.includes('india')) {
    g.fillStyle = '#f97316';
    g.fillRect(bx, by, 9, 2);
    g.fillStyle = '#f8fafc';
    g.fillRect(bx, by + 2, 9, 2);
    g.fillStyle = '#16a34a';
    g.fillRect(bx, by + 4, 9, 2);
    g.fillStyle = '#1d4ed8';
    g.fillRect(bx + 4, by + 2, 1, 2);
  } else if (key.includes('russia')) {
    g.fillStyle = '#f8fafc';
    g.fillRect(bx, by, 9, 2);
    g.fillStyle = '#2563eb';
    g.fillRect(bx, by + 2, 9, 2);
    g.fillStyle = '#dc2626';
    g.fillRect(bx, by + 4, 9, 2);
  } else if (key.includes('korea') || key.includes('asia')) {
    g.fillStyle = '#f8fafc';
    g.fillRect(bx, by, 9, 6);
    g.fillStyle = '#dc2626';
    g.fillRect(bx + 3, by + 1, 3, 2);
    g.fillStyle = '#2563eb';
    g.fillRect(bx + 3, by + 3, 3, 2);
    g.fillStyle = '#0f172a';
    g.fillRect(bx + 1, by + 1, 1, 1);
    g.fillRect(bx + 7, by + 1, 1, 1);
    g.fillRect(bx + 1, by + 4, 1, 1);
    g.fillRect(bx + 7, by + 4, 1, 1);
  } else if (key.includes('canada')) {
    g.fillStyle = '#dc2626';
    g.fillRect(bx, by, 2, 6);
    g.fillStyle = '#f8fafc';
    g.fillRect(bx + 2, by, 5, 6);
    g.fillStyle = '#dc2626';
    g.fillRect(bx + 7, by, 2, 6);
    g.fillRect(bx + 4, by + 2, 1, 2);
    g.fillRect(bx + 3, by + 2, 3, 1);
  } else {
    // US / default
    for (let r = 0; r < 6; r++) {
      g.fillStyle = r % 2 === 0 ? '#dc2626' : '#f8fafc';
      g.fillRect(bx, by + r, 9, 1);
    }
    g.fillStyle = '#1d4ed8';
    g.fillRect(bx, by, 4, 3);
    g.fillStyle = '#f8fafc';
    g.fillRect(bx + 1, by + 1, 1, 1);
    g.fillRect(bx + 3, by + 1, 1, 1);
  }

  if (lit) {
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fillRect(bx, by, 9, 1);
  }
}

function drawEllipse(g, cx, cy, rx, ry, fill, stroke = null) {
  cx = Math.round(cx);
  cy = Math.round(cy);
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  const rx2 = irx * irx;
  const ry2 = iry * iry;
  const inRx2 = Math.max(0.5, irx - 1.15) ** 2;
  const inRy2 = Math.max(0.5, iry - 1.15) ** 2;
  for (let y = -iry; y <= iry; y++) {
    for (let x = -irx; x <= irx; x++) {
      const d = (x * x) / rx2 + (y * y) / ry2;
      if (d <= 1.02) {
        const edge = stroke && ((x * x) / inRx2 + (y * y) / inRy2 > 1.0);
        g.fillStyle = edge ? stroke : fill;
        g.fillRect(cx + x, cy + y, 1, 1);
      }
    }
  }
}

function drawLine(g, x0, y0, x1, y1, color) {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  g.fillStyle = color;
  for (let i = 0; i < 160; i++) {
    g.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
  }
}

function computeViewport(cssW, cssH, dpr = 1) {
  const safeW = Math.max(1, Math.floor(cssW));
  const safeH = Math.max(1, Math.floor(cssH));
  const safeDpr = Math.min(Math.max(1, dpr || 1), 2);
  const scale = Math.min(safeH / VH, safeW / MIN_SCENE_VW);
  const vw = Math.max(MIN_SCENE_VW, Math.ceil(safeW / scale));
  const vh = Math.max(VH, Math.ceil(safeH / scale));
  const drawW = vw * scale;
  const drawH = vh * scale;
  return {
    cssW: safeW,
    cssH: safeH,
    dpr: safeDpr,
    canvasW: Math.floor(safeW * safeDpr),
    canvasH: Math.floor(safeH * safeDpr),
    vw,
    vh,
    scale,
    drawW,
    drawH,
    ox: Math.floor((safeW - drawW) / 2),
    oy: Math.floor((safeH - drawH) / 2),
  };
}

export function createLabStage({ canvas, badgeEl = null, onClickStation = null } = {}) {
  if (!canvas) return { setEvent() {}, setProgress() {}, destroy() {} };
  const ctx = canvas.getContext('2d');
  const buf = document.createElement('canvas');
  const g = buf.getContext('2d');

  let vp = computeViewport(600, 148, 1);
  let rafId = 0;
  let lastTime = 0;
  let tick = 0;
  let ro = null;

  // Live lab state driven by timeline
  const state = {
    lane: null,        // 'math-rsi' | 'models' | 'security' | null
    country: 'US',
    title: '',
    progress: 0.72,    // 0..1 across 2025-2026 (controls lab intensity)
    mathFlash: 0,
    modelFlash: 0,
    secFlash: 0,
    lookDir: 0,        // -1 left (math), 0 center (models), +1 right (security)
    typingBurst: 0,
    alertLevel: 0,
    isLight: false,
  };

  const particles = [];

  function reducedMotion() {
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  }

  function detectLight() {
    const meta = document.querySelector('meta[name="color-scheme"]')?.content || '';
    if (meta === 'light') return true;
    if (meta === 'dark') return false;
    return Boolean(window.matchMedia?.('(prefers-color-scheme: light)').matches);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(1, Math.floor(rect.width || canvas.clientWidth || 600));
    const cssH = Math.max(1, Math.floor(rect.height || canvas.clientHeight || 148));
    const dpr = Math.min(Math.max(1, window.devicePixelRatio || 1), 2);
    vp = computeViewport(cssW, cssH, dpr);
    if (canvas.width !== vp.canvasW || canvas.height !== vp.canvasH) {
      canvas.width = vp.canvasW;
      canvas.height = vp.canvasH;
    }
    if (buf.width !== vp.vw || buf.height !== vp.vh) {
      buf.width = vp.vw;
      buf.height = vp.vh;
    }
    state.isLight = detectLight();
  }

  function spawnSparks(dx, y, color, count = 8) {
    if (reducedMotion()) return;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const sp = 14 + Math.random() * 24;
      particles.push({
        dx,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 12,
        life: 0.34 + Math.random() * 0.24,
        max: 0.58,
        color,
        size: Math.random() > 0.5 ? 2 : 1,
      });
    }
  }

  function setEvent(ev, { pulse = true } = {}) {
    if (!ev) {
      state.lane = null;
      state.lookDir = 0;
      state.title = '';
      if (badgeEl) {
        badgeEl.textContent = 'TAP A STATION';
        badgeEl.dataset.lane = 'idle';
      }
      return;
    }
    state.lane = ev.category;
    state.country = ev.country || ev.region || 'US';
    state.title = ev.shortTitle || ev.title || '';
    state.typingBurst = 1.0;

    // Derive 0..1 progress from date
    const minTs = Date.parse('2025-01-01T00:00:00Z');
    const maxTs = Date.parse('2026-12-31T00:00:00Z');
    const ts = Date.parse((ev.date || '2026-06-01') + 'T12:00:00Z');
    if (Number.isFinite(ts)) {
      state.progress = Math.max(0.05, Math.min(1, (ts - minTs) / (maxTs - minTs)));
    }

    if (ev.category === 'math-rsi') {
      state.lookDir = -1;
      if (pulse) {
        state.mathFlash = 1.0;
        spawnSparks(-78, 30, '#38bdf8', 9);
        spawnSparks(-64, 42, '#4ce3a8', 6);
      }
      if (badgeEl) {
        badgeEl.textContent = `LEAN 4 · ${state.title}`;
        badgeEl.dataset.lane = 'math-rsi';
      }
    } else if (ev.category === 'models') {
      state.lookDir = 0;
      if (pulse) {
        state.modelFlash = 1.0;
        spawnSparks(0, 26, '#ffb04f', 9);
        spawnSparks(14, 34, '#8d6be6', 6);
      }
      if (badgeEl) {
        badgeEl.textContent = `${state.country.toUpperCase()} · ${state.title}`;
        badgeEl.dataset.lane = 'models';
      }
    } else if (ev.category === 'security') {
      state.lookDir = 1;
      state.alertLevel = 1.0;
      if (pulse) {
        state.secFlash = 1.0;
        spawnSparks(78, 22, '#ff5d4f', 11);
      }
      if (badgeEl) {
        badgeEl.textContent = `ALERT · ${state.title}`;
        badgeEl.dataset.lane = 'security';
      }
    }
  }

  function setProgress(ratio) {
    state.progress = Math.max(0, Math.min(1, ratio));
  }

  function step(dt) {
    tick += dt * 60;
    state.mathFlash = Math.max(0, state.mathFlash - dt * 1.6);
    state.modelFlash = Math.max(0, state.modelFlash - dt * 1.6);
    state.secFlash = Math.max(0, state.secFlash - dt * 1.4);
    state.typingBurst = Math.max(0, state.typingBurst - dt * 1.2);
    state.alertLevel = Math.max(state.lane === 'security' ? 0.55 : 0, state.alertLevel - dt * 0.9);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.dx += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 42 * dt;
    }
  }

  function render() {
    const { vw, vh } = vp;
    const cx = Math.floor(vw / 2);
    const y0 = vh - VH;
    const reduce = reducedMotion();
    const wallBottom = y0 + 57;

    // 1. Studio Wall & Ceiling Truss (Oddmeter sibling architecture)
    g.fillStyle = state.isLight ? '#171c2b' : '#121624';
    g.fillRect(0, 0, vw, wallBottom);

    // Subtle vertical lab paneling
    g.fillStyle = '#181e30';
    for (let x = 0; x < vw; x += 12) g.fillRect(x, y0 + 7, 1, wallBottom - (y0 + 7));
    g.fillStyle = '#0d101b';
    g.fillRect(0, y0, vw, 7);
    g.fillStyle = '#252d44';
    g.fillRect(0, y0 + 6, vw, 1);
    for (let x = 4; x < vw; x += 16) {
      g.fillStyle = '#1d2438';
      g.fillRect(x, y0 + 1, 8, 4);
    }

    // Overhead status light rail (3 color zones reacting to stations!)
    const railW = 92;
    const railX = cx - Math.floor(railW / 2);
    g.fillStyle = '#090b12';
    g.fillRect(railX - 1, y0 + 8, railW + 2, 6);
    g.fillStyle = '#1e2538';
    g.fillRect(railX, y0 + 9, railW, 4);
    const activeSegs = Math.max(2, Math.round(state.progress * 14));
    for (let i = 0; i < 14; i++) {
      const sx = railX + 4 + i * 6;
      const lit = i < activeSegs;
      const col = i < 5 ? '#38bdf8' : (i < 10 ? '#ffb04f' : '#ff5d4f');
      g.fillStyle = lit ? col : '#262f47';
      g.fillRect(sx, y0 + 10, 4, 2);
    }

    // Ambient wall glow behind active station
    if (state.mathFlash > 0.05 || state.lane === 'math-rsi') {
      g.fillStyle = `rgba(56, 189, 248, ${0.06 + state.mathFlash * 0.14})`;
      g.fillRect(cx - 118, y0 + 8, 72, 48);
    }
    if (state.modelFlash > 0.05 || state.lane === 'models') {
      g.fillStyle = `rgba(141, 107, 230, ${0.06 + state.modelFlash * 0.14})`;
      g.fillRect(cx - 38, y0 + 14, 76, 44);
    }
    if (state.secFlash > 0.05 || state.lane === 'security') {
      g.fillStyle = `rgba(255, 93, 79, ${0.07 + state.secFlash * 0.18})`;
      g.fillRect(cx + 46, y0 + 8, 72, 48);
    }

    // Wall baseboard & warm wood studio floor (direct Oddmeter continuity!)
    g.fillStyle = '#0b0e17';
    g.fillRect(0, wallBottom - 1, vw, 2);
    g.fillStyle = '#1e1827';
    g.fillRect(0, wallBottom, vw, vh - wallBottom);
    g.fillStyle = '#261f33';
    for (let y = wallBottom + 5; y < vh; y += 7) g.fillRect(0, y, vw, 1);
    g.fillStyle = '#16111e';
    for (let y = wallBottom; y < vh; y += 14) {
      const off = (y % 28 === 0) ? 0 : 18;
      for (let x = off; x < vw; x += 36) g.fillRect(x, y, 1, 7);
    }

    // Wide-screen side props (bookshelf + warm floor lamp + potted plants, like Oddmeter!)
    if (vw >= 310) {
      // Left warm floor lamp
      const lx = cx - 134;
      g.fillStyle = '#475569';
      g.fillRect(lx + 3, y0 + 28, 2, 31);
      g.fillRect(lx, y0 + 58, 8, 2);
      g.fillStyle = '#0b0e17';
      g.fillRect(lx - 2, y0 + 19, 12, 10);
      g.fillStyle = '#d97706';
      g.fillRect(lx - 1, y0 + 20, 10, 8);
      g.fillStyle = '#f59e0b';
      g.fillRect(lx, y0 + 21, 8, 4);
      g.fillStyle = '#fef08a';
      g.fillRect(lx + 1, y0 + 26, 6, 2);
    }

    if (vw >= 340) {
      // Right potted lab plant
      const px = cx + 126;
      g.fillStyle = '#0b0e17';
      g.fillRect(px + 2, y0 + 47, 12, 13);
      g.fillStyle = '#9a4f38';
      g.fillRect(px + 3, y0 + 48, 10, 11);
      g.fillStyle = '#b96548';
      g.fillRect(px + 2, y0 + 48, 12, 2);
      drawEllipse(g, px + 8, y0 + 41, 7, 5, '#15803d', '#0b0e17');
      drawEllipse(g, px + 5, y0 + 37, 4, 4, '#22c55e', '#0b0e17');
      drawEllipse(g, px + 11, y0 + 38, 4, 4, '#4ade80', '#0b0e17');
    }

    if (vw >= 430) {
      // Far left & far right subtle acoustic/server wall panels + framed Mafium emblem!
      const drawWallPanel = (wx, wy) => {
        g.fillStyle = '#0b0e17';
        g.fillRect(wx - 1, wy - 1, 22, 18);
        g.fillStyle = '#1b2236';
        g.fillRect(wx, wy, 20, 16);
        g.fillStyle = '#252f49';
        for (let r = 2; r < 14; r += 4) {
          for (let c = 2; c < 18; c += 4) g.fillRect(wx + c, wy + r, 2, 2);
        }
      };
      drawWallPanel(cx - 178, y0 + 16);
      drawWallPanel(cx + 158, y0 + 16);

      // Bookshelf far left
      const bx = cx - 178;
      g.fillStyle = '#0b0e17';
      g.fillRect(bx - 1, y0 + 39, 26, 22);
      g.fillStyle = '#2b2236';
      g.fillRect(bx, y0 + 40, 24, 20);
      g.fillStyle = '#191423';
      g.fillRect(bx + 2, y0 + 42, 20, 7);
      g.fillRect(bx + 2, y0 + 51, 20, 7);
      const bookCols = ['#38bdf8', '#ffb04f', '#df2b68', '#4ce3a8', '#8d6be6', '#e2e6f0'];
      for (let i = 0; i < 6; i++) {
        g.fillStyle = bookCols[i];
        g.fillRect(bx + 3 + i * 3, y0 + 43, 2, 6);
        g.fillStyle = bookCols[(i + 2) % bookCols.length];
        g.fillRect(bx + 3 + i * 3, y0 + 52, 2, 6);
      }

      // Mafium skull-octopus framed poster on right wall!
      const mx = cx + 160;
      const my = y0 + 39;
      g.fillStyle = '#0b0e17';
      g.fillRect(mx - 2, my - 2, 15, 13);
      g.fillStyle = '#161322';
      g.fillRect(mx - 1, my - 1, 13, 11);
      for (let r = 0; r < MAFIUM_ART.length; r++) {
        const row = MAFIUM_ART[r];
        for (let c = 0; c < row.length; c++) {
          const ch = row[c];
          if (ch !== '.') {
            g.fillStyle = MAFIUM_PAL[ch];
            g.fillRect(mx + c, my + r, 1, 1);
          }
        }
      }
    }

    // =========================================================================
    // STATION 1 (LEFT): MATH & LEAN 4 CHALKBOARD + PROOF TERMINAL
    // =========================================================================
    const mathX = cx - 108;
    const mathActive = state.lane === 'math-rsi' || state.mathFlash > 0.15;

    // Hanging chalkboard
    g.fillStyle = '#0b0e17';
    g.fillRect(mathX - 1, y0 + 13, 54, 29);
    g.fillStyle = '#5c3c28'; // wooden frame
    g.fillRect(mathX, y0 + 14, 52, 27);
    g.fillStyle = '#14322a'; // dark chalkboard green
    g.fillRect(mathX + 2, y0 + 16, 48, 23);
    g.fillStyle = '#1a3f35';
    g.fillRect(mathX + 2, y0 + 16, 48, 2);

    // Pixel chalk formulas (fill progressively with state.progress!)
    const eqLines = Math.max(2, Math.round(state.progress * 4));
    g.fillStyle = mathActive ? '#e0f2fe' : '#94b8ad';
    // Line 1: zeta(s) = 0
    g.fillRect(mathX + 5, y0 + 19, 3, 1);
    g.fillRect(mathX + 6, y0 + 20, 1, 2);
    g.fillRect(mathX + 5, y0 + 22, 3, 1);
    g.fillRect(mathX + 10, y0 + 20, 2, 1);
    g.fillRect(mathX + 10, y0 + 22, 2, 1);
    g.fillRect(mathX + 14, y0 + 19, 7, 1);
    g.fillRect(mathX + 15, y0 + 21, 5, 1);
    // Line 2: Sigma proof line
    if (eqLines >= 2) {
      g.fillStyle = mathActive ? '#7dd3fc' : '#7ea89d';
      g.fillRect(mathX + 5, y0 + 26, 4, 1);
      g.fillRect(mathX + 6, y0 + 27, 2, 1);
      g.fillRect(mathX + 5, y0 + 28, 4, 1);
      g.fillRect(mathX + 11, y0 + 27, 12, 1);
      g.fillRect(mathX + 25, y0 + 26, 5, 1);
      g.fillRect(mathX + 25, y0 + 28, 5, 1);
    }
    // Line 3: Lean 4 kernel verified badge on right side of board!
    if (eqLines >= 3) {
      g.fillStyle = mathActive ? '#38bdf8' : '#648f85';
      g.fillRect(mathX + 5, y0 + 32, 16, 1);
      g.fillRect(mathX + 5, y0 + 35, 11, 1);
    }
    // Animated emerald Lean 4 checkmark on chalkboard!
    const chkBright = mathActive || (!reduce && (Math.floor(tick / 45) % 3 === 0));
    g.fillStyle = chkBright ? '#4ce3a8' : '#2d6b57';
    drawLine(g, mathX + 36, y0 + 29, mathX + 39, y0 + 33, chkBright ? '#4ce3a8' : '#2d6b57');
    drawLine(g, mathX + 39, y0 + 33, mathX + 46, y0 + 24, chkBright ? '#4ce3a8' : '#2d6b57');
    if (state.mathFlash > 0.25) {
      g.fillStyle = '#ffffff';
      g.fillRect(mathX + 45, y0 + 24, 2, 2);
    }

    // Chalk tray + Math desk + Lean 4 CRT Terminal
    g.fillStyle = '#7c5238';
    g.fillRect(mathX + 4, y0 + 40, 44, 2);
    g.fillStyle = '#f8fafc';
    g.fillRect(mathX + 10, y0 + 39, 4, 1);
    g.fillStyle = '#38bdf8';
    g.fillRect(mathX + 17, y0 + 39, 3, 1);

    // Math desk
    g.fillStyle = '#0b0e17';
    g.fillRect(mathX - 2, y0 + 50, 52, 19);
    g.fillStyle = '#2d243b';
    g.fillRect(mathX - 1, y0 + 51, 50, 3);
    g.fillStyle = '#1e1829';
    g.fillRect(mathX + 1, y0 + 54, 4, 14);
    g.fillRect(mathX + 43, y0 + 54, 4, 14);

    // Lean 4 proof monitor on desk
    g.fillStyle = '#0b0e17';
    g.fillRect(mathX + 5, y0 + 38, 22, 13);
    g.fillStyle = '#283148';
    g.fillRect(mathX + 6, y0 + 39, 20, 11);
    g.fillStyle = mathActive ? '#0a2230' : '#0c1522';
    g.fillRect(mathX + 8, y0 + 41, 16, 7);
    // Scrolling proof lines inside monitor
    const scrollOff = reduce ? 0 : Math.floor(tick / 12) % 3;
    g.fillStyle = mathActive ? '#38bdf8' : '#2c6b8c';
    g.fillRect(mathX + 10, y0 + 42 + (scrollOff === 2 ? 1 : 0), 9, 1);
    g.fillStyle = mathActive ? '#4ce3a8' : '#266b56';
    g.fillRect(mathX + 10, y0 + 44, 12, 1);
    g.fillRect(mathX + 10, y0 + 46, 7, 1);
    // Monitor stand + stack of math papers
    g.fillStyle = '#475569';
    g.fillRect(mathX + 14, y0 + 50, 4, 2);
    g.fillStyle = '#e2e8f0';
    g.fillRect(mathX + 31, y0 + 48, 12, 3);
    g.fillStyle = '#94a3b8';
    g.fillRect(mathX + 32, y0 + 49, 10, 1);

    // =========================================================================
    // STATION 2 (CENTER): GLOBAL GPU SERVER RACKS + FLAG MARQUEE + RESEARCHER
    // =========================================================================
    const modelActive = state.lane === 'models' || state.modelFlash > 0.15;

    // Twin GPU Server Racks flanking center
    const drawRack = (rx, seed) => {
      g.fillStyle = '#0b0e17';
      g.fillRect(rx - 1, y0 + 18, 22, 42);
      g.fillStyle = '#1b2236';
      g.fillRect(rx, y0 + 19, 20, 40);
      g.fillStyle = '#28324d';
      g.fillRect(rx + 1, y0 + 20, 18, 2);
      for (let slot = 0; slot < 6; slot++) {
        const sy = y0 + 24 + slot * 6;
        g.fillStyle = '#0d111e';
        g.fillRect(rx + 2, sy, 16, 4);
        // Blinking GPU LEDs (speed scales with state.progress!)
        const speed = modelActive ? 5 : 14;
        const phase = reduce ? slot : Math.floor(tick / speed + slot * 2 + seed);
        for (let b = 0; b < 4; b++) {
          const on = ((phase + b) % 3 === 0) || (modelActive && b < 3);
          const col = b === 0 ? '#4ce3a8' : (b === 1 ? '#6cb4ff' : (b === 2 ? '#ffb04f' : '#8d6be6'));
          g.fillStyle = on ? col : '#202940';
          g.fillRect(rx + 4 + b * 3, sy + 1, 2, 2);
        }
      }
    };
    drawRack(cx - 42, 0);
    drawRack(cx + 22, 5);

    // Overhead Country Flag LED Marquee between the twin racks!
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 17, y0 + 16, 34, 15);
    g.fillStyle = '#181e30';
    g.fillRect(cx - 16, y0 + 17, 32, 13);
    g.fillStyle = modelActive ? '#ffb04f' : '#334155';
    g.fillRect(cx - 15, y0 + 18, 30, 1);
    // Draw live country pixel flag centered in marquee!
    drawPixelFlag(g, cx - 4, y0 + 21, state.country, modelActive);
    // Side activity dots next to flag
    const flagBlink = !reduce && (Math.floor(tick / 10) % 2 === 0);
    g.fillStyle = modelActive ? '#4ce3a8' : (flagBlink ? '#38bdf8' : '#2a3550');
    g.fillRect(cx - 12, y0 + 23, 2, 2);
    g.fillRect(cx + 10, y0 + 23, 2, 2);

    // Center Platform Rug (echoing Oddmeter's studio rug!)
    g.fillStyle = '#2d1b38';
    g.fillRect(cx - 34, y0 + 62, 68, 12);
    g.fillStyle = (modelActive || state.mathFlash > 0.2 || state.secFlash > 0.2) ? '#df2b68' : '#532d59';
    g.fillRect(cx - 32, y0 + 63, 64, 1);
    g.fillRect(cx - 32, y0 + 72, 64, 1);

    // HERO PIXEL RESEARCHER (behind center workbench, turning eyes toward active station!)
    const breathY = reduce ? 0 : Math.round(Math.sin(tick * 0.07) * 0.6);
    const py = y0 + breathY;
    const blink = !reduce && (Math.floor(tick) % 170) > 164;

    // Chair back
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 9, py + 48, 18, 16);
    g.fillStyle = '#252d42';
    g.fillRect(cx - 8, py + 49, 16, 13);

    // Hoodie torso (Oddmeter indigo/crimson sibling style!)
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 10, py + 46, 20, 15);
    g.fillStyle = '#2d3b96';
    g.fillRect(cx - 9, py + 47, 18, 13);
    g.fillStyle = '#4e63db';
    g.fillRect(cx - 8, py + 47, 16, 3);
    g.fillStyle = '#cbd5e1';
    g.fillRect(cx - 3, py + 50, 1, 4);
    g.fillRect(cx + 2, py + 50, 1, 4);

    // Neck + Headphones + Head (14x12 pixel head)
    g.fillStyle = '#d49d7a';
    g.fillRect(cx - 2, py + 44, 4, 3);

    // Studio headphones
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 9, py + 32, 18, 3);
    g.fillRect(cx - 10, py + 35, 3, 6);
    g.fillRect(cx + 7, py + 35, 3, 6);
    g.fillStyle = '#38bdf8';
    g.fillRect(cx - 7, py + 33, 14, 1);
    g.fillStyle = '#ff5d4f';
    g.fillRect(cx - 9, py + 36, 2, 4);
    g.fillRect(cx + 7, py + 36, 2, 4);

    // Head + hair + expressive eyes looking toward active lane!
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 7, py + 34, 14, 11);
    g.fillStyle = '#f2c29b';
    g.fillRect(cx - 6, py + 36, 12, 8);
    g.fillStyle = '#201824'; // hair
    g.fillRect(cx - 6, py + 34, 12, 3);
    g.fillRect(cx - 6, py + 36, 2, 2);
    g.fillRect(cx + 4, py + 36, 2, 2);

    const eyeShift = state.lookDir; // -1, 0, +1
    if (!blink) {
      g.fillStyle = '#0f172a';
      g.fillRect(cx - 4 + eyeShift, py + 39, 2, 2);
      g.fillRect(cx + 2 + eyeShift, py + 39, 2, 2);
      g.fillStyle = '#ffffff';
      g.fillRect(cx - 4 + eyeShift, py + 39, 1, 1);
      g.fillRect(cx + 2 + eyeShift, py + 39, 1, 1);
    } else {
      g.fillStyle = '#9a6b52';
      g.fillRect(cx - 4 + eyeShift, py + 40, 2, 1);
      g.fillRect(cx + 2 + eyeShift, py + 40, 2, 1);
    }

    // Center Workbench + Glowing Laptop + Steaming Coffee Mug
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 26, y0 + 57, 52, 15);
    g.fillStyle = '#332842';
    g.fillRect(cx - 25, y0 + 58, 50, 3);
    g.fillStyle = '#20192b';
    g.fillRect(cx - 24, y0 + 61, 48, 10);

    // Laptop screen (back facing viewer with glowing mini Mafium dot!)
    const typeJitter = (!reduce && state.typingBurst > 0.1) ? (Math.floor(tick / 4) % 2) : 0;
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 10, y0 + 49, 20, 10);
    g.fillStyle = '#334155';
    g.fillRect(cx - 9, y0 + 50, 18, 8);
    g.fillStyle = '#475569';
    g.fillRect(cx - 8, y0 + 50, 16, 1);
    // Glowing Mafium crimson-violet emblem on laptop lid!
    g.fillStyle = '#df2b68';
    g.fillRect(cx - 2, y0 + 53, 2, 2);
    g.fillStyle = '#8d6be6';
    g.fillRect(cx, y0 + 53, 2, 2);
    // Hands typing beside laptop
    g.fillStyle = '#f2c29b';
    g.fillRect(cx - 13, y0 + 55 + typeJitter, 3, 2);
    g.fillRect(cx + 10, y0 + 56 - typeJitter, 3, 2);

    // Steaming coffee mug on desk (signature Oddmeter studio prop!)
    g.fillStyle = '#f8fafc';
    g.fillRect(cx + 16, y0 + 53, 5, 5);
    g.fillStyle = '#78350f';
    g.fillRect(cx + 17, y0 + 54, 3, 2);
    if (!reduce) {
      const steam = Math.floor((tick / 14) % 5);
      g.fillStyle = 'rgba(226, 232, 240, 0.45)';
      g.fillRect(cx + 18, y0 + 50 - steam, 1, 2);
    }

    // =========================================================================
    // STATION 3 (RIGHT): SECURITY RADAR SCOPE + ROTATING RED-ALERT BEACON
    // =========================================================================
    const secX = cx + 56;
    const secActive = state.lane === 'security' || state.secFlash > 0.15;

    // Security Desk
    g.fillStyle = '#0b0e17';
    g.fillRect(secX - 2, y0 + 50, 52, 19);
    g.fillStyle = '#2d243b';
    g.fillRect(secX - 1, y0 + 51, 50, 3);
    g.fillStyle = '#1e1829';
    g.fillRect(secX + 1, y0 + 54, 4, 14);
    g.fillRect(secX + 43, y0 + 54, 4, 14);

    // Wall Security Threat Board / Shield Monitor
    g.fillStyle = '#0b0e17';
    g.fillRect(secX + 2, y0 + 14, 44, 24);
    g.fillStyle = '#1f263b';
    g.fillRect(secX + 3, y0 + 15, 42, 22);
    g.fillStyle = secActive ? '#240d16' : '#0c121e';
    g.fillRect(secX + 5, y0 + 17, 38, 18);

    // Pixel Radar Circle inside left half of security screen
    const rCx = secX + 15;
    const rCy = y0 + 26;
    drawEllipse(g, rCx, rCy, 7, 7, secActive ? '#2d0f1a' : '#0d2220', secActive ? '#ff5d4f' : '#266b56');
    const sweepAng = reduce ? 0.6 : (tick * (secActive ? 0.14 : 0.05)) % (Math.PI * 2);
    drawLine(
      g,
      rCx,
      rCy,
      rCx + Math.round(Math.cos(sweepAng) * 6),
      rCy + Math.round(Math.sin(sweepAng) * 6),
      secActive ? '#ff84be' : '#4ce3a8'
    );
    // Blinking radar threat blip
    const blipOn = secActive || (!reduce && Math.floor(tick / 18) % 2 === 0);
    if (blipOn) {
      g.fillStyle = '#ff5d4f';
      g.fillRect(rCx + 2, rCy - 3, 2, 2);
    }

    // Pixel Shield / Alert Bars on right half of security screen
    const bars = secActive ? 4 : Math.max(1, Math.round(state.progress * 3));
    for (let b = 0; b < 4; b++) {
      g.fillStyle = b < bars ? (secActive ? '#ff5d4f' : '#df2b68') : '#242c42';
      g.fillRect(secX + 27, y0 + 20 + b * 3, 12 - b * 2, 2);
    }

    // Physical Rotating Red-Alert Beacon Lamp on Security Desk!
    const bx = secX + 32;
    const by = y0 + 40;
    const beaconFlash = secActive && (!reduce ? (Math.floor(tick / 7) % 2 === 0) : true);
    if (beaconFlash) {
      g.fillStyle = 'rgba(255, 93, 79, 0.25)';
      drawEllipse(g, bx + 4, by + 3, 11, 8, 'rgba(255, 93, 79, 0.22)');
    }
    g.fillStyle = '#0b0e17';
    g.fillRect(bx, by + 6, 9, 5);
    g.fillStyle = '#334155';
    g.fillRect(bx + 1, by + 7, 7, 3);
    g.fillStyle = '#0b0e17';
    g.fillRect(bx + 1, by, 7, 7);
    g.fillStyle = beaconFlash ? '#ff5d4f' : (secActive ? '#b3154d' : '#5e1a2f');
    g.fillRect(bx + 2, by + 1, 5, 5);
    if (beaconFlash) {
      g.fillStyle = '#fde047';
      g.fillRect(bx + 3, by + 2, 3, 2);
    }

    // Small Cyber Console Terminal on left of security desk
    g.fillStyle = '#0b0e17';
    g.fillRect(secX + 5, y0 + 40, 20, 11);
    g.fillStyle = '#252e44';
    g.fillRect(secX + 6, y0 + 41, 18, 9);
    g.fillStyle = '#0b0f1c';
    g.fillRect(secX + 8, y0 + 43, 14, 5);
    g.fillStyle = secActive ? '#ff5d4f' : '#ffb04f';
    g.fillRect(secX + 10, y0 + 44, 6, 1);
    g.fillRect(secX + 10, y0 + 46, 10, 1);

    // =========================================================================
    // LIVE PIXEL PARTICLES
    // =========================================================================
    for (const p of particles) {
      g.fillStyle = p.color;
      g.globalAlpha = Math.max(0, Math.min(1, p.life / p.max));
      g.fillRect(Math.round(cx + p.dx), Math.round(y0 + p.y), p.size, p.size);
    }
    g.globalAlpha = 1;

    // =========================================================================
    // BLIT CRISP 1:1 SQUARE PIXELS TO SCREEN
    // =========================================================================
    ctx.setTransform(vp.dpr, 0, 0, vp.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0d101b';
    ctx.fillRect(0, 0, vp.cssW, vp.cssH);
    ctx.drawImage(buf, 0, 0, vw, vh, vp.ox, vp.oy, vp.drawW, vp.drawH);
  }

  // Click any of the 3 stations to trigger/jump to that lane (like Oddmeter Tap Kit!)
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / Math.max(1, rect.width);
    const lane = xRatio < 0.34 ? 'math-rsi' : (xRatio > 0.66 ? 'security' : 'models');
    if (lane === 'math-rsi') {
      state.mathFlash = 1.0;
      spawnSparks(-78, 30, '#38bdf8', 10);
    } else if (lane === 'models') {
      state.modelFlash = 1.0;
      spawnSparks(0, 26, '#ffb04f', 10);
    } else {
      state.secFlash = 1.0;
      spawnSparks(78, 22, '#ff5d4f', 10);
    }
    onClickStation?.(lane);
  });

  function loop(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    step(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  resize();
  render();
  if (!reducedMotion()) {
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener('resize', () => { resize(); render(); });
  window.addEventListener('mafium:themechange', () => { resize(); render(); });
  if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
    ro = new ResizeObserver(() => { resize(); render(); });
    ro.observe(canvas.parentElement);
  }

  return {
    setEvent,
    setProgress,
    resize() { resize(); render(); },
    destroy() {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    },
  };
}
