/**
 * Pixel-art AI Research Lab & Close-Up Event Scenes for mafium.com/blog/ai-timeline/
 *
 * Sibling to Oddmeter's pixel-art studio drummer (`oddmeter/drummer.js`):
 * strict 1:1 square-pixel virtual buffer (`imageSmoothingEnabled = false`),
 * dark `#0b0e17` outlines, warm studio palette, and Mafium skull-octopus Easter egg.
 *
 * Modes:
 *   - Idle (no selection): Wide 3-station lab overview (Chalkboard | GPU Racks + Researcher | Radar)
 *   - Math & RSI event:    Zoomed-in Lean 4 chalkboard & proof terminal with live equation/check badge
 *   - Global Model event:  Zoomed-in GPU cluster rack + large detailed pixel country flag + researcher
 *   - Security event:      Zoomed-in security threat console + sweeping radar + flashing red beacon
 */

const VH_OVERVIEW = 86;
const VH_CLOSEUP = 76;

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

/**
 * Draw a crisp pixel country flag at (x, y) with pixel width `w` and height `h`
 * (scaled cleanly in multiples of 1px on virtual canvas OR exact px on timeline canvas).
 * Supports: US, China, UAE, Qatar, Saudi Arabia, France/Europe, Switzerland, India, Russia, South Korea, Canada, Global.
 */
export function drawPixelFlag(ctx, x, y, w, h, country, { outline = '#090b12', border = true } = {}) {
  const bx = Math.round(x);
  const by = Math.round(y);
  const bw = Math.round(w);
  const bh = Math.round(h);
  const key = (country || 'US').toLowerCase();

  if (border) {
    ctx.fillStyle = outline;
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
  }

  if (key.includes('china')) {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#fde047';
    const s = Math.max(2, Math.round(bh * 0.28));
    ctx.fillRect(bx + Math.max(1, Math.round(bw * 0.12)), by + Math.max(1, Math.round(bh * 0.16)), s, s);
    ctx.fillRect(bx + Math.round(bw * 0.42), by + Math.round(bh * 0.16), Math.max(1, Math.round(s * 0.5)), Math.max(1, Math.round(s * 0.5)));
    ctx.fillRect(bx + Math.round(bw * 0.46), by + Math.round(bh * 0.46), Math.max(1, Math.round(s * 0.5)), Math.max(1, Math.round(s * 0.5)));
  } else if (key.includes('uae') || key === 'gulf') {
    const rw = Math.max(2, Math.round(bw * 0.26));
    const sh = Math.max(1, Math.floor(bh / 3));
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(bx + rw, by, bw - rw, sh);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx + rw, by + sh, bw - rw, sh);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(bx + rw, by + sh * 2, bw - rw, bh - sh * 2);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx, by, rw, bh);
  } else if (key.includes('qatar')) {
    const ww = Math.max(3, Math.round(bw * 0.32));
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx, by, ww, bh);
    ctx.fillStyle = '#881337';
    ctx.fillRect(bx + ww, by, bw - ww, bh);
    const teeth = Math.max(3, Math.floor(bh / 2));
    for (let i = 0; i < teeth; i += 2) {
      ctx.fillRect(bx + ww - 1, by + i * 2, 1, 1);
    }
  } else if (key.includes('saudi')) {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx + Math.round(bw * 0.2), by + Math.round(bh * 0.32), Math.round(bw * 0.6), Math.max(1, Math.round(bh * 0.16)));
    ctx.fillRect(bx + Math.round(bw * 0.22), by + Math.round(bh * 0.62), Math.round(bw * 0.56), Math.max(1, Math.round(bh * 0.12)));
  } else if (key.includes('france')) {
    const sw = Math.max(2, Math.floor(bw / 3));
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(bx, by, sw, bh);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx + sw, by, sw, bh);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx + sw * 2, by, bw - sw * 2, bh);
  } else if (key.includes('switz')) {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#f8fafc';
    const armW = Math.max(2, Math.round(bw * 0.18));
    const armL = Math.max(4, Math.round(bh * 0.62));
    ctx.fillRect(bx + Math.round((bw - armW) / 2), by + Math.round((bh - armL) / 2), armW, armL);
    ctx.fillRect(bx + Math.round((bw - armL) / 2), by + Math.round((bh - armW) / 2), armL, armW);
  } else if (key.includes('europe')) {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#fde047';
    const cx = bx + Math.round(bw / 2);
    const cy = by + Math.round(bh / 2);
    const rx = Math.max(2, Math.round(bw * 0.25));
    const ry = Math.max(2, Math.round(bh * 0.28));
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1.5, 1.5);
    }
  } else if (key.includes('india')) {
    const sh = Math.max(1, Math.floor(bh / 3));
    ctx.fillStyle = '#f97316';
    ctx.fillRect(bx, by, bw, sh);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx, by + sh, bw, sh);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(bx, by + sh * 2, bw, bh - sh * 2);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(bx + Math.round(bw / 2) - 1, by + sh, 2, Math.max(2, sh));
  } else if (key.includes('russia')) {
    const sh = Math.max(1, Math.floor(bh / 3));
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx, by, bw, sh);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(bx, by + sh, bw, sh);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx, by + sh * 2, bw, bh - sh * 2);
  } else if (key.includes('korea') || key.includes('asia')) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx, by, bw, bh);
    const cw = Math.max(3, Math.round(bw * 0.34));
    const ch = Math.max(2, Math.round(bh * 0.25));
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx + Math.round((bw - cw) / 2), by + Math.round(bh / 2 - ch), cw, ch);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(bx + Math.round((bw - cw) / 2), by + Math.round(bh / 2), cw, ch);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(bx + 1, by + 1, 2, 1);
    ctx.fillRect(bx + bw - 3, by + 1, 2, 1);
    ctx.fillRect(bx + 1, by + bh - 2, 2, 1);
    ctx.fillRect(bx + bw - 3, by + bh - 2, 2, 1);
  } else if (key.includes('canada')) {
    const sw = Math.max(2, Math.round(bw * 0.24));
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx, by, sw, bh);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx + sw, by, bw - sw * 2, bh);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx + bw - sw, by, sw, bh);
    const mx = bx + Math.round(bw / 2);
    const my = by + Math.round(bh / 2);
    ctx.fillRect(mx - 1, my - 2, 3, 4);
    ctx.fillRect(mx - 2, my - 1, 5, 2);
  } else if (key.includes('global')) {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(bx + 2, by + 1, bw - 4, bh - 2);
    ctx.fillStyle = '#4ce3a8';
    ctx.fillRect(bx + 3, by + 2, Math.max(2, Math.round(bw * 0.28)), Math.max(2, Math.round(bh * 0.45)));
    ctx.fillRect(bx + Math.round(bw * 0.56), by + Math.round(bh * 0.35), Math.max(2, Math.round(bw * 0.26)), Math.max(2, Math.round(bh * 0.4)));
  } else {
    // US flag
    const stripes = Math.max(5, Math.min(7, bh));
    for (let r = 0; r < bh; r++) {
      const idx = Math.floor((r / bh) * stripes);
      ctx.fillStyle = idx % 2 === 0 ? '#dc2626' : '#f8fafc';
      ctx.fillRect(bx, by + r, bw, 1);
    }
    const cw = Math.max(4, Math.round(bw * 0.45));
    const ch = Math.max(3, Math.round(bh * 0.52));
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(bx, by, cw, ch);
    ctx.fillStyle = '#f8fafc';
    for (let sy = 1; sy < ch - 1; sy += 2) {
      for (let sx = 1; sx < cw - 1; sx += 2) {
        ctx.fillRect(bx + sx, by + sy, 1, 1);
      }
    }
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

// Tiny crisp 3x5 pixel bitmap font for real short data on lab monitors/chalkboards!
const PIX_FONT = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '101', '101', '101'],
  N: ['110', '101', '101', '101', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '111', '001'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '101', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['110', '001', '010', '100', '111'],
  '3': ['110', '001', '010', '001', '110'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '110', '001', '110'],
  '6': ['011', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '110'],
  '$': ['010', '111', '100', '111', '010'],
  '.': ['000', '000', '000', '000', '010'],
  '-': ['000', '000', '111', '000', '000'],
  '/': ['001', '001', '010', '100', '100'],
  '+': ['000', '010', '111', '010', '000'],
  ' ': ['000', '000', '000', '000', '000'],
};

function drawPixText(g, text, x, y, color, align = 'left') {
  const clean = String(text || '').toUpperCase().replace(/[^A-Z0-9$.\-/+ ]/g, '').trim();
  if (!clean) return;
  const totalW = clean.length * 4 - 1;
  let sx = Math.round(align === 'center' ? x - totalW / 2 : (align === 'right' ? x - totalW : x));
  const sy = Math.round(y);
  g.fillStyle = color;
  for (const ch of clean) {
    const bmp = PIX_FONT[ch] || PIX_FONT[' '];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (bmp[r][c] === '1') g.fillRect(sx + c, sy + r, 1, 1);
      }
    }
    sx += 4;
  }
}

function extractScreenTag(ev) {
  if (!ev) return '';
  const hay = `${ev.shortTitle || ''} ${ev.title || ''}`;
  // Extract punchy real metric / token for the lab screen!
  const dollar = hay.match(/\$\d+(?:\.\d+)?[BM]/i);
  if (dollar) return dollar[0].toUpperCase();
  const params = hay.match(/\b\d+(?:\.\d+)?[BT]\b/i);
  if (params) return params[0].toUpperCase();
  const ratio = hay.match(/\b\d+\/\d+\b/);
  if (ratio) return ratio[0];
  const rsa = hay.match(/RSA-\d+/i);
  if (rsa) return rsa[0].toUpperCase();
  const cvss = hay.match(/CVSS\s*10/i);
  if (cvss) return 'CVSS 10';
  if (/erh.+abc|abc.+erh/i.test(hay)) return 'ERH+ABC';
  if (/abc\s+conjecture/i.test(hay)) return 'ABC LEAN';
  if (/riemann/i.test(hay)) return 'ZETA 0';
  if (/yang.?mills/i.test(hay)) return 'YM 4D';
  if (/vp.+vnp/i.test(hay)) return 'VP VNP';
  if (/lean\s*4/i.test(hay)) return 'LEAN 4';
  if (/cnsa/i.test(hay)) return 'CNSA 2';
  if (/146\s+firefox|146\s+bugs/i.test(hay)) return '146 BUGS';
  if (/81\s+u\.?s\.?\s+gov/i.test(hay)) return '81 GOV';
  if (/cyber\s+command/i.test(hay)) return 'CYBERCOM';
  if (/4,300/i.test(hay)) return '4.3K GIT';
  if (/terraform/i.test(hay)) return 'HCP TF';
  if (/nano\s+banana\s+3/i.test(hay)) return 'NANO 3';
  if (/gpt-6\.3/i.test(hay)) return 'GPT 6.3';
  if (/glm-5\.3/i.test(hay)) return 'GLM 5.3';
  if (/deepseek.?r1/i.test(hay)) return 'R1 RL';
  if (/deepseek.?v4/i.test(hay)) return 'V4';
  if (/deepseek.?v3/i.test(hay)) return 'V3.2';
  const short = (ev.shortTitle || '').replace(/[^a-zA-Z0-9 .+-\/]/g, '').trim();
  return short.slice(0, 8).replace(/[-. /]+$/, '');
}

function computeViewport(cssW, cssH, vhTarget, minVw, dpr = 1) {
  const safeW = Math.max(1, Math.floor(cssW));
  const safeH = Math.max(1, Math.floor(cssH));
  const safeDpr = Math.min(Math.max(1, dpr || 1), 2);
  const scale = Math.min(safeH / vhTarget, safeW / minVw);
  const vw = Math.max(minVw, Math.ceil(safeW / scale));
  const vh = Math.max(vhTarget, Math.ceil(safeH / scale));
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
  if (!canvas) return { setEvent() {}, setProgress() {}, resize() {}, destroy() {} };
  const ctx = canvas.getContext('2d');
  const buf = document.createElement('canvas');
  const g = buf.getContext('2d');

  let vp = computeViewport(480, 230, VH_OVERVIEW, 148, 1);
  let rafId = 0;
  let lastTime = 0;
  let tick = 0;
  let ro = null;

  const state = {
    ev: null,
    lane: null,
    country: 'US',
    screenTag: '',
    minTs: Date.parse('2025-01-01T00:00:00Z'),
    maxTs: Date.parse('2026-12-31T00:00:00Z'),
    progress: 0.65,
    flash: 0,
  };

  const particles = [];

  function reducedMotion() {
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(1, Math.floor(rect.width || canvas.clientWidth || 460));
    const cssH = Math.max(1, Math.floor(rect.height || canvas.clientHeight || 226));
    const dpr = Math.min(Math.max(1, window.devicePixelRatio || 1), 2);
    const isClose = Boolean(state.lane);
    vp = computeViewport(cssW, cssH, isClose ? VH_CLOSEUP : VH_OVERVIEW, isClose ? 132 : 162, dpr);
    if (canvas.width !== vp.canvasW || canvas.height !== vp.canvasH) {
      canvas.width = vp.canvasW;
      canvas.height = vp.canvasH;
    }
    if (buf.width !== vp.vw || buf.height !== vp.vh) {
      buf.width = vp.vw;
      buf.height = vp.vh;
    }
  }

  function spawnSparks(dx, y, color, count = 9) {
    if (reducedMotion()) return;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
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
    const prevLane = state.lane;
    state.ev = ev || null;
    if (!ev) {
      state.lane = null;
      state.screenTag = '';
      if (badgeEl) {
        badgeEl.textContent = 'AI LAB · CLICK A STATION';
        badgeEl.dataset.lane = 'idle';
      }
      if (prevLane !== null) resize();
      return;
    }

    state.lane = ev.category;
    state.country = ev.country || ev.region || 'US';
    state.screenTag = extractScreenTag(ev);

    const ts = Date.parse((ev.date || '2026-06-01') + 'T12:00:00Z');
    if (Number.isFinite(ts) && state.maxTs > state.minTs) {
      state.progress = Math.max(0.05, Math.min(1, (ts - state.minTs) / (state.maxTs - state.minTs)));
    }

    if (prevLane === null) resize();
    if (pulse) {
      state.flash = 1.0;
      const sparkCol = ev.category === 'math-rsi' ? '#4ce3a8' : (ev.category === 'models' ? '#ffb04f' : '#ff5d4f');
      spawnSparks(0, 26, sparkCol, 10);
    }

    if (badgeEl) {
      if (ev.category === 'math-rsi') {
        badgeEl.textContent = `MATH & LEAN 4 · ${ev.dateLabel}`;
      } else if (ev.category === 'models') {
        badgeEl.textContent = `${state.country.toUpperCase()} · ${ev.org}`;
      } else {
        badgeEl.textContent = `SECURITY ALERT · ${ev.dateLabel}`;
      }
      badgeEl.dataset.lane = ev.category;
    }
  }

  function setRange(minTs, maxTs) {
    if (Number.isFinite(minTs) && Number.isFinite(maxTs) && maxTs > minTs) {
      state.minTs = minTs;
      state.maxTs = maxTs;
    }
  }

  function setProgress(ratio) {
    state.progress = Math.max(0, Math.min(1, ratio));
  }

  function drawRoomShell(vw, vh, y0, wallBottom) {
    g.fillStyle = '#121624';
    g.fillRect(0, 0, vw, wallBottom);
    g.fillStyle = '#181e30';
    for (let x = 0; x < vw; x += 12) g.fillRect(x, y0 + 6, 1, wallBottom - (y0 + 6));
    g.fillStyle = '#0d101b';
    g.fillRect(0, y0, vw, 6);
    g.fillStyle = '#252d44';
    g.fillRect(0, y0 + 5, vw, 1);

    g.fillStyle = '#0b0e17';
    g.fillRect(0, wallBottom - 1, vw, 2);
    g.fillStyle = '#1e1827';
    g.fillRect(0, wallBottom, vw, vh - wallBottom);
    g.fillStyle = '#261f33';
    for (let y = wallBottom + 5; y < vh; y += 7) g.fillRect(0, y, vw, 1);
  }

  function drawMafiumPoster(mx, my) {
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
  // CLOSE-UP 1: MATH & LEAN 4 CHALKBOARD + VERIFICATION TERMINAL
  // =========================================================================
  function renderMathCloseup(vw, vh, cx, y0, reduce) {
    const wallBottom = y0 + 54;
    drawRoomShell(vw, vh, y0, wallBottom);

    // Soft cyan wash behind board
    g.fillStyle = `rgba(56, 189, 248, ${0.07 + state.flash * 0.14})`;
    g.fillRect(cx - 60, y0 + 8, 120, 44);

    // Big hero wooden-framed chalkboard
    const bx = cx - 48;
    const by = y0 + 11;
    g.fillStyle = '#0b0e17';
    g.fillRect(bx - 1, by - 1, 98, 38);
    g.fillStyle = '#63402a';
    g.fillRect(bx, by, 96, 36);
    g.fillStyle = '#14322a';
    g.fillRect(bx + 3, by + 3, 90, 30);
    g.fillStyle = '#1a3f35';
    g.fillRect(bx + 3, by + 3, 90, 2);

    // Real event metric/name written in chalk!
    drawPixText(g, state.screenTag || 'LEAN 4', bx + 8, by + 8, '#e0f2fe', 'left');

    // Chalk formula bars underneath
    g.fillStyle = '#7dd3fc';
    g.fillRect(bx + 8, by + 17, 36, 1);
    g.fillRect(bx + 8, by + 20, 24, 1);
    g.fillStyle = '#5eead4';
    g.fillRect(bx + 8, by + 24, 30, 1);
    g.fillRect(bx + 8, by + 27, 18, 1);

    // Large animated emerald Lean 4 kernel verified badge on right of board!
    const pulse = !reduce && (state.flash > 0.2 || Math.floor(tick / 28) % 2 === 0);
    drawEllipse(g, bx + 74, by + 18, 11, 11, '#0e2822', pulse ? '#4ce3a8' : '#2a6b56');
    drawLine(g, bx + 68, by + 18, bx + 72, by + 22, '#4ce3a8');
    drawLine(g, bx + 72, by + 22, bx + 80, by + 13, '#4ce3a8');
    drawLine(g, bx + 68, by + 19, bx + 72, by + 23, '#4ce3a8');
    drawLine(g, bx + 72, by + 23, bx + 80, by + 14, '#4ce3a8');
    if (state.flash > 0.3) {
      g.fillStyle = '#ffffff';
      g.fillRect(bx + 79, by + 12, 2, 2);
    }

    // Chalk ledge + desk + proof terminal + steaming mug
    g.fillStyle = '#7c5238';
    g.fillRect(bx + 5, by + 34, 86, 2);
    g.fillStyle = '#f8fafc';
    g.fillRect(bx + 12, by + 33, 6, 1);
    g.fillStyle = '#38bdf8';
    g.fillRect(bx + 22, by + 33, 5, 1);

    // Desk
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 56, y0 + 53, 112, 18);
    g.fillStyle = '#332842';
    g.fillRect(cx - 55, y0 + 54, 110, 3);
    g.fillStyle = '#20192b';
    g.fillRect(cx - 53, y0 + 57, 106, 13);

    // Compact Lean 4 terminal on desk left
    const tx = cx - 44;
    g.fillStyle = '#0b0e17';
    g.fillRect(tx, y0 + 40, 28, 15);
    g.fillStyle = '#283148';
    g.fillRect(tx + 1, y0 + 41, 26, 13);
    g.fillStyle = '#0a2230';
    g.fillRect(tx + 3, y0 + 43, 22, 9);
    const sc = reduce ? 0 : Math.floor(tick / 10) % 3;
    g.fillStyle = '#38bdf8';
    g.fillRect(tx + 5, y0 + 45 + (sc === 2 ? 1 : 0), 12, 1);
    g.fillStyle = '#4ce3a8';
    g.fillRect(tx + 5, y0 + 48, 16, 1);
    g.fillRect(tx + 5, y0 + 50, 9, 1);

    // Stack of printed papers + coffee mug on desk right
    g.fillStyle = '#e2e8f0';
    g.fillRect(cx + 8, y0 + 50, 18, 4);
    g.fillStyle = '#94a3b8';
    g.fillRect(cx + 10, y0 + 52, 14, 1);

    g.fillStyle = '#f8fafc';
    g.fillRect(cx + 34, y0 + 48, 6, 6);
    g.fillStyle = '#78350f';
    g.fillRect(cx + 35, y0 + 49, 4, 2);
    if (!reduce) {
      const st = Math.floor((tick / 14) % 5);
      g.fillStyle = 'rgba(226, 232, 240, 0.45)';
      g.fillRect(cx + 36, y0 + 45 - st, 1, 2);
    }

    if (vw >= 152) drawMafiumPoster(cx + 56, y0 + 18);
  }

  // =========================================================================
  // CLOSE-UP 2: GLOBAL MODEL GPU CLUSTER + LARGE PIXEL COUNTRY FLAG + RESEARCHER
  // =========================================================================
  function renderModelsCloseup(vw, vh, cx, y0, reduce) {
    const wallBottom = y0 + 54;
    drawRoomShell(vw, vh, y0, wallBottom);

    g.fillStyle = `rgba(141, 107, 230, ${0.07 + state.flash * 0.14})`;
    g.fillRect(cx - 58, y0 + 8, 116, 46);

    // Twin detailed GPU server towers left & right
    const drawTower = (rx, seed) => {
      g.fillStyle = '#0b0e17';
      g.fillRect(rx - 1, y0 + 11, 28, 46);
      g.fillStyle = '#1b2236';
      g.fillRect(rx, y0 + 12, 26, 44);
      g.fillStyle = '#2b3654';
      g.fillRect(rx + 1, y0 + 13, 24, 2);
      for (let s = 0; s < 6; s++) {
        const sy = y0 + 17 + s * 6;
        g.fillStyle = '#0d111e';
        g.fillRect(rx + 3, sy, 20, 4);
        const phase = reduce ? s : Math.floor(tick / 6 + s * 2 + seed);
        for (let b = 0; b < 5; b++) {
          const on = ((phase + b) % 3 === 0) || state.flash > 0.25;
          const col = b === 0 ? '#4ce3a8' : (b === 1 ? '#6cb4ff' : (b === 2 ? '#ffb04f' : '#9b7bf0'));
          g.fillStyle = on ? col : '#202940';
          g.fillRect(rx + 5 + b * 3, sy + 1, 2, 2);
        }
      }
    };
    drawTower(cx - 54, 0);
    drawTower(cx + 28, 4);

    // LARGE CRISP PIXEL COUNTRY FLAG MARQUEE CENTER-TOP!
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 22, y0 + 10, 44, 29);
    g.fillStyle = '#181e30';
    g.fillRect(cx - 21, y0 + 11, 42, 27);
    g.fillStyle = '#ffb04f';
    g.fillRect(cx - 20, y0 + 12, 40, 1);

    // Big 24x15 pixel flag!
    drawPixelFlag(g, cx - 12, y0 + 15, 24, 14, state.country, { outline: '#0b0e17', border: true });

    // Real model metric / country short code right under the flag!
    drawPixText(g, state.screenTag || state.country.slice(0, 7), cx, y0 + 32, '#fde68a', 'center');

    // Hero pixel researcher seated at center desk beneath the flag!
    const breath = reduce ? 0 : Math.round(Math.sin(tick * 0.08) * 0.5);
    const py = y0 + breath;
    const blink = !reduce && (Math.floor(tick) % 160) > 154;

    // Hoodie + headphones + head
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 10, py + 47, 20, 14);
    g.fillStyle = '#2d3b96';
    g.fillRect(cx - 9, py + 48, 18, 12);
    g.fillStyle = '#4e63db';
    g.fillRect(cx - 8, py + 48, 16, 2);
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 8, py + 39, 16, 10);
    g.fillStyle = '#f2c29b';
    g.fillRect(cx - 6, py + 41, 12, 7);
    g.fillStyle = '#201824';
    g.fillRect(cx - 6, py + 39, 12, 3);
    g.fillStyle = '#38bdf8';
    g.fillRect(cx - 7, py + 38, 14, 1);
    g.fillStyle = '#ff5d4f';
    g.fillRect(cx - 8, py + 41, 2, 4);
    g.fillRect(cx + 6, py + 41, 2, 4);
    if (!blink) {
      g.fillStyle = '#0f172a';
      g.fillRect(cx - 4, py + 44, 2, 2);
      g.fillRect(cx + 2, py + 44, 2, 2);
      g.fillStyle = '#ffffff';
      g.fillRect(cx - 4, py + 44, 1, 1);
      g.fillRect(cx + 2, py + 44, 1, 1);
    }

    // Center workbench + glowing Mafium laptop
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 32, y0 + 57, 64, 14);
    g.fillStyle = '#332842';
    g.fillRect(cx - 31, y0 + 58, 62, 3);
    g.fillStyle = '#20192b';
    g.fillRect(cx - 29, y0 + 61, 58, 9);

    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 10, y0 + 50, 20, 9);
    g.fillStyle = '#334155';
    g.fillRect(cx - 9, y0 + 51, 18, 7);
    g.fillStyle = '#df2b68';
    g.fillRect(cx - 2, y0 + 54, 2, 2);
    g.fillStyle = '#8d6be6';
    g.fillRect(cx, y0 + 54, 2, 2);
  }

  // =========================================================================
  // CLOSE-UP 3: SECURITY RADAR CONSOLE + RED ALERT BEACON
  // =========================================================================
  function renderSecurityCloseup(vw, vh, cx, y0, reduce) {
    const wallBottom = y0 + 54;
    drawRoomShell(vw, vh, y0, wallBottom);

    const pulse = !reduce && (Math.floor(tick / 8) % 2 === 0);
    g.fillStyle = `rgba(255, 93, 79, ${0.08 + state.flash * 0.16 + (pulse ? 0.04 : 0)})`;
    g.fillRect(cx - 60, y0 + 8, 120, 44);

    // Wide Security Threat Wall Monitor
    const mx = cx - 48;
    const my = y0 + 11;
    g.fillStyle = '#0b0e17';
    g.fillRect(mx - 1, my - 1, 98, 36);
    g.fillStyle = '#1f263b';
    g.fillRect(mx, my, 96, 34);
    g.fillStyle = '#240d16';
    g.fillRect(mx + 3, my + 3, 90, 28);

    // Left half: Large sweeping pixel radar
    const rCx = mx + 21;
    const rCy = my + 17;
    drawEllipse(g, rCx, rCy, 11, 11, '#2b0d19', '#ff5d4f');
    drawEllipse(g, rCx, rCy, 6, 6, '#2b0d19', '#7f1d38');
    const ang = reduce ? 0.7 : (tick * 0.11) % (Math.PI * 2);
    drawLine(g, rCx, rCy, rCx + Math.round(Math.cos(ang) * 10), rCy + Math.round(Math.sin(ang) * 10), '#ff84be');
    if (pulse || reduce) {
      g.fillStyle = '#fde047';
      g.fillRect(rCx + 3, rCy - 4, 2, 2);
      g.fillStyle = '#ff5d4f';
      g.fillRect(rCx - 5, rCy + 3, 2, 2);
    }

    // Right half: Real threat metric + alert bars
    drawPixText(g, state.screenTag || 'ALERT', mx + 40, my + 7, '#fecaca', 'left');
    for (let b = 0; b < 4; b++) {
      g.fillStyle = b === 0 ? '#ff5d4f' : '#df2b68';
      const wBar = 40 - b * 6 + (pulse && b % 2 === 0 ? 4 : 0);
      g.fillRect(mx + 40, my + 15 + b * 4, Math.min(46, wBar), 2);
    }

    // Security console desk + rotating red-alert dome beacon
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 56, y0 + 53, 112, 18);
    g.fillStyle = '#332842';
    g.fillRect(cx - 55, y0 + 54, 110, 3);
    g.fillStyle = '#20192b';
    g.fillRect(cx - 53, y0 + 57, 106, 13);

    // Physical glowing alarm dome on desk right
    const bx = cx + 24;
    const by = y0 + 40;
    if (pulse || state.flash > 0.2) {
      drawEllipse(g, bx + 5, by + 4, 14, 9, 'rgba(255, 93, 79, 0.24)');
    }
    g.fillStyle = '#0b0e17';
    g.fillRect(bx, by + 9, 12, 5);
    g.fillStyle = '#334155';
    g.fillRect(bx + 1, by + 10, 10, 3);
    g.fillStyle = '#0b0e17';
    g.fillRect(bx + 1, by, 10, 10);
    g.fillStyle = pulse ? '#ff5d4f' : '#b3154d';
    g.fillRect(bx + 2, by + 1, 8, 8);
    if (pulse) {
      g.fillStyle = '#fde047';
      g.fillRect(bx + 4, by + 2, 4, 3);
    }

    // Terminal keyboard on desk left
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 42, y0 + 46, 36, 9);
    g.fillStyle = '#252e44';
    g.fillRect(cx - 41, y0 + 47, 34, 7);
    g.fillStyle = '#0b0f1c';
    g.fillRect(cx - 39, y0 + 49, 30, 3);
    g.fillStyle = '#ff5d4f';
    g.fillRect(cx - 37, y0 + 50, 8, 1);
    g.fillStyle = '#ffb04f';
    g.fillRect(cx - 26, y0 + 50, 14, 1);
  }

  // =========================================================================
  // IDLE OVERVIEW: COMPACT COZY 3-STATION LAB (MATH | MODELS + RESEARCHER | SEC)
  // =========================================================================
  function renderOverview(vw, vh, cx, y0, reduce) {
    const wallBottom = y0 + 60;
    drawRoomShell(vw, vh, y0, wallBottom);

    // Overhead status LED rail
    g.fillStyle = '#090b12';
    g.fillRect(cx - 42, y0 + 8, 84, 5);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i < 4 ? '#38bdf8' : (i < 8 ? '#ffb04f' : '#ff5d4f');
      g.fillRect(cx - 38 + i * 6, y0 + 10, 4, 2);
    }

    // Left: Chalkboard + check
    const lx = cx - 76;
    g.fillStyle = '#0b0e17';
    g.fillRect(lx - 1, y0 + 17, 38, 25);
    g.fillStyle = '#5c3c28';
    g.fillRect(lx, y0 + 18, 36, 23);
    g.fillStyle = '#14322a';
    g.fillRect(lx + 2, y0 + 20, 32, 19);
    g.fillStyle = '#7dd3fc';
    g.fillRect(lx + 5, y0 + 24, 13, 1);
    g.fillRect(lx + 5, y0 + 28, 9, 1);
    g.fillRect(lx + 5, y0 + 32, 12, 1);
    drawLine(g, lx + 22, y0 + 29, lx + 25, y0 + 32, '#4ce3a8');
    drawLine(g, lx + 25, y0 + 32, lx + 30, y0 + 25, '#4ce3a8');
    g.fillStyle = '#2d243b';
    g.fillRect(lx, y0 + 52, 36, 15);

    // Center: Twin GPU racks + cycling pixel flag + researcher
    const drawMiniRack = (rx, seed) => {
      g.fillStyle = '#0b0e17';
      g.fillRect(rx - 1, y0 + 18, 18, 42);
      g.fillStyle = '#1b2236';
      g.fillRect(rx, y0 + 19, 16, 40);
      for (let s = 0; s < 5; s++) {
        g.fillStyle = '#0d111e';
        g.fillRect(rx + 2, y0 + 22 + s * 7, 12, 4);
        const on = reduce ? (s % 2 === 0) : ((Math.floor(tick / 14 + s + seed) % 2) === 0);
        g.fillStyle = on ? (s % 2 === 0 ? '#4ce3a8' : '#ffb04f') : '#24304c';
        g.fillRect(rx + 4, y0 + 23 + s * 7, 2, 2);
        g.fillStyle = !on ? '#6cb4ff' : '#24304c';
        g.fillRect(rx + 8, y0 + 23 + s * 7, 2, 2);
      }
    };
    drawMiniRack(cx - 32, 0);
    drawMiniRack(cx + 16, 3);

    const cycleFlags = ['US', 'China', 'UAE', 'Qatar', 'France', 'India', 'Russia'];
    const flagName = reduce ? 'US' : cycleFlags[Math.floor(tick / 120) % cycleFlags.length];
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 11, y0 + 18, 22, 13);
    g.fillStyle = '#181e30';
    g.fillRect(cx - 10, y0 + 19, 20, 11);
    drawPixelFlag(g, cx - 6, y0 + 21, 12, 7, flagName, { outline: '#0b0e17', border: true });

    // Researcher
    const breath = reduce ? 0 : Math.round(Math.sin(tick * 0.07) * 0.6);
    const py = y0 + breath;
    g.fillStyle = '#2d3b96';
    g.fillRect(cx - 8, py + 47, 16, 13);
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 7, py + 37, 14, 10);
    g.fillStyle = '#f2c29b';
    g.fillRect(cx - 5, py + 39, 10, 7);
    g.fillStyle = '#201824';
    g.fillRect(cx - 5, py + 37, 10, 3);
    g.fillStyle = '#38bdf8';
    g.fillRect(cx - 6, py + 36, 12, 1);
    g.fillStyle = '#0f172a';
    g.fillRect(cx - 3, py + 42, 2, 2);
    g.fillRect(cx + 1, py + 42, 2, 2);
    // Desk + laptop + mug
    g.fillStyle = '#332842';
    g.fillRect(cx - 22, y0 + 58, 44, 12);
    g.fillStyle = '#334155';
    g.fillRect(cx - 8, y0 + 51, 16, 8);
    g.fillStyle = '#df2b68';
    g.fillRect(cx - 1, y0 + 54, 2, 2);
    g.fillStyle = '#f8fafc';
    g.fillRect(cx + 12, y0 + 54, 5, 4);

    // Right: Security radar + beacon
    const rx = cx + 40;
    g.fillStyle = '#0b0e17';
    g.fillRect(rx - 1, y0 + 17, 38, 25);
    g.fillStyle = '#1f263b';
    g.fillRect(rx, y0 + 18, 36, 23);
    g.fillStyle = '#0c121e';
    g.fillRect(rx + 2, y0 + 20, 32, 19);
    drawEllipse(g, rx + 12, y0 + 29, 6, 6, '#0d2220', '#266b56');
    const sw = reduce ? 0.6 : (tick * 0.06) % (Math.PI * 2);
    drawLine(g, rx + 12, y0 + 29, rx + 12 + Math.round(Math.cos(sw) * 5), y0 + 29 + Math.round(Math.sin(sw) * 5), '#4ce3a8');
    g.fillStyle = '#ff5d4f';
    g.fillRect(rx + 22, y0 + 24, 9, 2);
    g.fillRect(rx + 22, y0 + 29, 7, 2);
    g.fillRect(rx + 22, y0 + 34, 5, 2);
    g.fillStyle = '#2d243b';
    g.fillRect(rx, y0 + 52, 36, 15);
    g.fillStyle = '#b3154d';
    g.fillRect(rx + 24, y0 + 46, 5, 6);

    if (vw >= 186) {
      drawMafiumPoster(cx + 80, y0 + 22);
    }
  }

  function step(dt) {
    tick += dt * 60;
    state.flash = Math.max(0, state.flash - dt * 1.6);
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
    const y0 = vh - (state.lane ? VH_CLOSEUP : VH_OVERVIEW);
    const reduce = reducedMotion();

    if (state.lane === 'math-rsi') renderMathCloseup(vw, vh, cx, y0, reduce);
    else if (state.lane === 'models') renderModelsCloseup(vw, vh, cx, y0, reduce);
    else if (state.lane === 'security') renderSecurityCloseup(vw, vh, cx, y0, reduce);
    else renderOverview(vw, vh, cx, y0, reduce);

    // Sparks
    for (const p of particles) {
      g.fillStyle = p.color;
      g.globalAlpha = Math.max(0, Math.min(1, p.life / p.max));
      g.fillRect(Math.round(cx + p.dx), Math.round(y0 + p.y), p.size, p.size);
    }
    g.globalAlpha = 1;

    ctx.setTransform(vp.dpr, 0, 0, vp.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0d101b';
    ctx.fillRect(0, 0, vp.cssW, vp.cssH);
    ctx.drawImage(buf, 0, 0, vw, vh, vp.ox, vp.oy, vp.drawW, vp.drawH);
  }

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / Math.max(1, rect.width);
    const lane = state.lane || (xRatio < 0.34 ? 'math-rsi' : (xRatio > 0.66 ? 'security' : 'models'));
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
  if (!reducedMotion()) rafId = requestAnimationFrame(loop);

  window.addEventListener('resize', () => { resize(); render(); });
  window.addEventListener('mafium:themechange', () => { resize(); render(); });
  if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
    ro = new ResizeObserver(() => { resize(); render(); });
    ro.observe(canvas.parentElement);
  }

  return {
    setEvent,
    setRange,
    setProgress,
    resize() { resize(); render(); },
    destroy() {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    },
  };
}
