// Live, theme-aware miniature visuals directly derived from each mafium.com blog post.
// Zero dependencies; syncs automatically with <meta name="color-scheme"> and prefers-color-scheme.

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function isDark() {
  const m = document.querySelector('meta[name="color-scheme"]')?.content;
  if (m === 'dark') return true;
  if (m === 'light') return false;
  return darkQuery.matches;
}

function getPalette() {
  const dark = isDark();
  return dark
    ? {
        bg: '#0e0d11',
        surface: '#141219',
        ink: '#f2eef2',
        muted: '#9c96a4',
        rule: '#26222d',
        ruleStrong: '#3b3646',
        cyan: '#38bdf8',
        cobalt: '#8d6be6',
        amber: '#f59e0b',
        vermilion: '#df2b68',
        emerald: '#34d399',
        crimson: '#fb7185',
      }
    : {
        bg: '#efecf0',
        surface: '#ffffff',
        ink: '#16131a',
        muted: '#645d6b',
        rule: '#dcd6e0',
        ruleStrong: '#c2b9c8',
        cyan: '#0e7490',
        cobalt: '#5c3ab8',
        amber: '#b45309',
        vermilion: '#b3154d',
        emerald: '#147a4b',
        crimson: '#be123c',
      };
}

function prepCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 20 || rect.height < 20) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: rect.width, h: rect.height };
}

// 1. Mini 3-lane country-coded swimlane map for "The Living AI Horizon"
function drawAiTimelinePreview(canvas, c) {
  const prep = prepCanvas(canvas);
  if (!prep) return;
  const { ctx, w, h } = prep;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, w, h);

  const padL = 16;
  const padR = 16;
  const padT = 18;
  const sparkH = 26;
  const padB = sparkH + 14;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const lanes = [
    { color: c.cyan, pts: [0.16, 0.28, 0.36, 0.56, 0.69, 0.81, 0.90, 0.96], hi: 6 },
    {
      color: c.cobalt,
      pts: [0.05, 0.14, 0.22, 0.31, 0.38, 0.48, 0.57, 0.65, 0.76, 0.85, 0.92, 0.96],
      colors: [c.amber, c.cobalt, c.emerald, c.cobalt, c.amber, c.emerald, c.amber, '#2dd4bf', c.cobalt, c.emerald, '#60a5fa', c.crimson],
      hi: 9,
    },
    { color: c.vermilion, pts: [0.09, 0.25, 0.35, 0.45, 0.56, 0.63, 0.72, 0.80, 0.88, 0.95], hi: 8 },
  ];

  // Subtle vertical year/quarter lines
  ctx.strokeStyle = c.rule;
  ctx.lineWidth = 1;
  for (const frac of [0.03, 0.27, 0.50, 0.74, 0.97]) {
    const x = Math.round(padL + frac * plotW) + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, padT - 4);
    ctx.lineTo(x, padT + plotH);
    ctx.stroke();
  }

  ctx.font = '500 9.5px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = c.muted;
  ctx.textAlign = 'left';
  ctx.fillText('2025', padL + 4, 12);
  ctx.textAlign = 'center';
  ctx.fillText('2026', padL + plotW * 0.50, 12);
  ctx.textAlign = 'right';
  ctx.fillText('DEC 2026', w - padR, 12);

  const laneH = plotH / lanes.length;
  const coords = lanes.map((lane, i) => {
    const cy = padT + laneH * (i + 0.5);
    return lane.pts.map((f, idx) => ({
      x: padL + f * plotW,
      y: cy + (i === 1 ? ((idx % 3) - 1) * 5 : (idx % 2 === 0 ? -3.5 : 3.5)),
      col: lane.colors ? lane.colors[idx] : lane.color,
    }));
  });

  // Lane guide rails
  lanes.forEach((lane, i) => {
    const cy = padT + laneH * (i + 0.5);
    ctx.strokeStyle = lane.color;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(padL, cy);
    ctx.lineTo(w - padR, cy);
    ctx.stroke();
    ctx.globalAlpha = 1;
  });

  // Causal Bezier arcs across 3 lanes
  const arcs = [
    [coords[0][0], coords[0][6], c.cyan, 1.8, 0.8],
    [coords[1][8], coords[0][6], c.cobalt, 1.5, 0.65],
    [coords[0][6], coords[0][7], c.cyan, 1.5, 0.75],
    [coords[2][6], coords[2][9], c.vermilion, 1.5, 0.65],
    [coords[0][5], coords[2][9], c.vermilion, 1.2, 0.45],
    [coords[1][2], coords[1][9], c.emerald, 1.2, 0.5],
  ];
  for (const [p1, p2, col, lw, alpha] of arcs) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2 - 18;
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(mx, my, p2.x, p2.y);
    ctx.stroke();
    ctx.restore();
  }

  // Nodes
  lanes.forEach((lane, li) => {
    coords[li].forEach((p, idx) => {
      const isHi = idx === lane.hi;
      if (isHi) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
        ctx.fillStyle = p.col;
        ctx.globalAlpha = 0.24;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, isHi ? 4.8 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = isHi ? p.col : c.surface;
      ctx.strokeStyle = p.col;
      ctx.lineWidth = isHi ? 2 : 1.5;
      ctx.fill();
      ctx.stroke();
    });
  });

  // Mini stacked monthly velocity sparkline + acceleration line
  const bars = [1, 3, 2, 4, 4, 2, 6, 4, 5, 2, 3, 4, 1, 5, 4, 3, 3, 2, 4, 3, 6, 7, 11, 5];
  const maxBar = Math.max(...bars);
  const barY0 = h - 7;
  const barW = plotW / bars.length;
  bars.forEach((val, idx) => {
    const bh = Math.max(2, (val / maxBar) * (sparkH - 4));
    ctx.fillStyle = idx >= 18 ? c.vermilion : idx % 3 === 0 ? c.cyan : c.cobalt;
    ctx.globalAlpha = idx >= 18 ? 0.72 : 0.45;
    ctx.fillRect(padL + idx * barW + 1, barY0 - bh, Math.max(2, barW - 2), bh);
  });
  ctx.globalAlpha = 1;
}

// 2. Mini 2D Lattice & Post-Quantum Shift visual for "The 2026 Encryption Shake-Up"
function drawEncryptionPreview(canvas, c) {
  const prep = prepCanvas(canvas);
  if (!prep) return;
  const { ctx, w, h } = prep;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.44;
  const cy = h * 0.54;
  const s = Math.min(w, h) * 0.145;

  // Orthogonal good basis (b1, b2) & skewed public basis (p1, p2)
  const b1 = [s, -s * 0.18];
  const b2 = [s * 0.22, -s * 0.96];

  // Faint lattice grid lines
  ctx.strokeStyle = c.rule;
  ctx.lineWidth = 1;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * b1[0] - 5 * b2[0], cy + i * b1[1] - 5 * b2[1]);
    ctx.lineTo(cx + i * b1[0] + 5 * b2[0], cy + i * b1[1] + 5 * b2[1]);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 6 * b1[0] + i * b2[0], cy - 6 * b1[1] + i * b2[1]);
    ctx.lineTo(cx + 6 * b1[0] + i * b2[0], cy + 6 * b1[1] + i * b2[1]);
    ctx.stroke();
  }

  // Lattice points
  ctx.fillStyle = c.muted;
  for (let i = -5; i <= 5; i++) {
    for (let j = -4; j <= 4; j++) {
      const px = cx + i * b1[0] + j * b2[0];
      const py = cy + i * b1[1] + j * b2[1];
      if (px < 8 || px > w - 8 || py < 8 || py > h - 8) continue;
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function arrow(x1, y1, x2, y2, col, lw = 2.2) {
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const hl = 7;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
  }

  // Long skewed public-key basis vectors (crimson/vermilion)
  const p1 = [2 * b1[0] + b2[0], 2 * b1[1] + b2[1]];
  const p2 = [3 * b1[0] + 2 * b2[0], 3 * b1[1] + 2 * b2[1]];
  ctx.save();
  ctx.setLineDash([4, 3]);
  arrow(cx, cy, cx + p1[0], cy + p1[1], c.vermilion, 1.8);
  arrow(cx, cy, cx + p2[0], cy + p2[1], c.vermilion, 1.8);
  ctx.restore();

  // Short orthogonal private-key basis vectors (emerald)
  arrow(cx, cy, cx + b1[0], cy + b1[1], c.emerald, 2.4);
  arrow(cx, cy, cx + b2[0], cy + b2[1], c.emerald, 2.4);

  // Target noisy vector (cipher point) + closest lattice point ring
  const nearX = cx + b1[0] + b2[0];
  const nearY = cy + b1[1] + b2[1];
  const targetX = nearX + s * 0.34;
  const targetY = nearY - s * 0.22;

  ctx.beginPath();
  ctx.arc(targetX, targetY, s * 0.48, 0, Math.PI * 2);
  ctx.fillStyle = c.cobalt;
  ctx.globalAlpha = 0.14;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = c.cobalt;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(targetX, targetY, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = c.cobalt;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(nearX, nearY, 5, 0, Math.PI * 2);
  ctx.fillStyle = c.emerald;
  ctx.fill();

  // Minimal corner formula label
  ctx.font = '500 10px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = c.muted;
  ctx.textAlign = 'left';
  ctx.fillText('ML-KEM · 2D Lattice', 14, 18);
  ctx.textAlign = 'right';
  ctx.fillStyle = c.emerald;
  ctx.fillText('RSA → PQC', w - 14, h - 12);
}

// 3. Live Hardy Z(t) critical-line zero curve for "Zeta Shift Lab"
const ZETA_ZEROS = [14.1347, 21.022, 25.0109, 30.4249, 32.9351, 37.5862];

function riemannTheta(t) {
  return (t / 2) * Math.log(t / (2 * Math.PI)) - t / 2 - Math.PI / 8 + 1 / (48 * t) + 7 / (5760 * t * t * t);
}

function hardyZ(t) {
  const theta = riemannTheta(t);
  const N = Math.floor(Math.sqrt(t / (2 * Math.PI)));
  let sum = 0;
  for (let n = 1; n <= N; n++) {
    sum += Math.cos(theta - t * Math.log(n)) / Math.sqrt(n);
  }
  const p = Math.sqrt(t / (2 * Math.PI)) - N;
  const denom = Math.cos(2 * Math.PI * p);
  const psi = Math.abs(denom) > 1e-6 ? Math.cos(2 * Math.PI * (p * p - p - 1 / 16)) / denom : 0;
  const rem = (N % 2 === 0 ? -1 : 1) * Math.pow(t / (2 * Math.PI), -0.25) * psi;
  return 2 * sum + rem;
}

function drawZetaPreview(canvas, c) {
  const prep = prepCanvas(canvas);
  if (!prep) return;
  const { ctx, w, h } = prep;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, w, h);

  const padX = 18;
  const padY = 22;
  const plotW = w - padX * 2;
  const plotH = h - padY * 2;
  const midY = padY + plotH * 0.54;
  const scaleY = plotH * 0.145;
  const tMin = 8;
  const tMax = 40;
  const toX = (t) => padX + ((t - tMin) / (tMax - tMin)) * plotW;
  const toY = (z) => midY - z * scaleY;

  // Vertical guide grid
  ctx.strokeStyle = c.rule;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let t = 10; t <= 40; t += 5) {
    const x = Math.round(toX(t)) + 0.5;
    ctx.moveTo(x, padY * 0.6);
    ctx.lineTo(x, h - padY * 0.6);
  }
  ctx.stroke();

  // Critical axis Z(t) = 0
  ctx.strokeStyle = c.muted;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(padX, Math.round(midY) + 0.5);
  ctx.lineTo(w - padX, Math.round(midY) + 0.5);
  ctx.stroke();
  ctx.setLineDash([]);

  // Filled area + Hardy Z(t) curve
  const steps = Math.max(200, Math.round(plotW));
  ctx.beginPath();
  ctx.moveTo(toX(tMin), midY);
  for (let i = 0; i <= steps; i++) {
    const t = tMin + (i / steps) * (tMax - tMin);
    ctx.lineTo(toX(t), toY(hardyZ(t)));
  }
  ctx.lineTo(toX(tMax), midY);
  ctx.closePath();
  ctx.fillStyle = c.cyan;
  ctx.globalAlpha = 0.11;
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = c.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = tMin + (i / steps) * (tMax - tMin);
    const x = toX(t);
    const y = toY(hardyZ(t));
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Non-trivial Riemann zeros along Z(t) = 0
  ctx.font = '500 9.5px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  for (const z of ZETA_ZEROS) {
    const x = toX(z);
    ctx.beginPath();
    ctx.arc(x, midY, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.vermilion;
    ctx.fill();
    ctx.fillStyle = c.muted;
    ctx.fillText(z.toFixed(1), x, midY + 16);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = c.muted;
  ctx.fillText('Hardy Z(t) · Re s = ½', 14, 16);
}

const RENDERERS = {
  'ai-timeline': drawAiTimelinePreview,
  'encryption-shift': drawEncryptionPreview,
  'zeta-shift': drawZetaPreview,
};

export function renderAllBlogPreviews() {
  const c = getPalette();
  for (const canvas of document.querySelectorAll('canvas[data-preview]')) {
    const fn = RENDERERS[canvas.dataset.preview];
    if (fn) fn(canvas, c);
  }
}

export function initBlogPreviews() {
  const draw = () => requestAnimationFrame(renderAllBlogPreviews);
  draw();
  window.addEventListener('resize', draw, { passive: true });
  window.addEventListener('mafium:themechange', draw);
  darkQuery.addEventListener('change', draw);

  // Also observe <meta name="color-scheme"> directly so homepage theme toggle redraws immediately
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    new MutationObserver(draw).observe(meta, { attributes: true, attributeFilter: ['content'] });
  }
}
