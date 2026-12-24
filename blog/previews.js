// Live, theme-aware miniature visuals directly derived from each mafium.com blog post.
// Zero dependencies; syncs automatically with <meta name="color-scheme"> and prefers-color-scheme.
import { drawPixelFlag } from './ai-timeline/lab-stage.js?v=2';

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
  const dpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3));
  const bw = Math.round(rect.width * dpr);
  const bh = Math.round(rect.height * dpr);
  canvas.width = bw;
  canvas.height = bh;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(bw / rect.width, 0, 0, bh / rect.height, 0, 0);
  return { ctx, w: rect.width, h: rect.height };
}

// 1. Mini Pixel-Art AI Lab + 3-lane pixel-sprite console preview for "AI Timeline (2025–2026)"
function drawAiTimelinePreview(canvas, c) {
  const prep = prepCanvas(canvas);
  if (!prep) return;
  const { ctx, w, h } = prep;
  const dark = isDark();
  const out = dark ? '#090b12' : '#1f1c18';

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = dark ? '#0f1118' : '#f5f2ed';
  ctx.fillRect(0, 0, w, h);

  // Top mini pixel-art AI Lab diorama strip (3 stations: Chalkboard | GPU Racks + Flag | Security Radar)
  const labH = Math.round(h * 0.34);
  ctx.fillStyle = '#121624';
  ctx.fillRect(0, 0, w, labH);
  ctx.fillStyle = '#1e1827';
  ctx.fillRect(0, labH - 12, w, 12);
  ctx.fillStyle = '#292e3b';
  ctx.fillRect(0, labH - 1, w, 1);

  const cx = Math.round(w / 2);
  // Left chalkboard + emerald check
  const bx = Math.max(12, Math.round(w * 0.12));
  ctx.fillStyle = '#5c3c28';
  ctx.fillRect(bx, 10, 44, 24);
  ctx.fillStyle = '#14322a';
  ctx.fillRect(bx + 2, 12, 40, 20);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(bx + 6, 16, 14, 2);
  ctx.fillRect(bx + 6, 21, 10, 2);
  ctx.fillStyle = '#4ce3a8';
  ctx.fillRect(bx + 30, 23, 3, 3);
  ctx.fillRect(bx + 33, 20, 3, 3);
  ctx.fillRect(bx + 36, 17, 3, 3);

  // Center twin GPU racks + pixel researcher + glowing LEDs
  const drawMiniRack = (rx) => {
    ctx.fillStyle = '#1b2236';
    ctx.fillRect(rx, 10, 18, labH - 16);
    for (let s = 0; s < 4; s++) {
      ctx.fillStyle = '#0d111e';
      ctx.fillRect(rx + 2, 13 + s * 8, 14, 5);
      ctx.fillStyle = s % 2 === 0 ? '#4ce3a8' : '#ffb04f';
      ctx.fillRect(rx + 4, 15 + s * 8, 3, 2);
      ctx.fillStyle = '#6cb4ff';
      ctx.fillRect(rx + 9, 15 + s * 8, 3, 2);
    }
  };
  drawMiniRack(cx - 34);
  drawMiniRack(cx + 16);
  // Mini researcher silhouette + headphones
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(cx - 6, labH - 28, 12, 2);
  ctx.fillStyle = '#f2c29b';
  ctx.fillRect(cx - 5, labH - 25, 10, 8);
  ctx.fillStyle = '#2d3b96';
  ctx.fillRect(cx - 8, labH - 17, 16, 11);
  ctx.fillStyle = '#df2b68';
  ctx.fillRect(cx - 2, labH - 13, 4, 3);

  // Right security radar + red beacon
  const sx = Math.min(w - 56, Math.round(w * 0.72));
  ctx.fillStyle = '#1f263b';
  ctx.fillRect(sx, 10, 38, 22);
  ctx.fillStyle = '#240d16';
  ctx.fillRect(sx + 2, 12, 34, 18);
  ctx.fillStyle = '#ff5d4f';
  ctx.fillRect(sx + 7, 16, 8, 8);
  ctx.fillStyle = '#2d0f1a';
  ctx.fillRect(sx + 9, 18, 4, 4);
  ctx.fillStyle = '#ff5d4f';
  ctx.fillRect(sx + 20, 15, 12, 2);
  ctx.fillRect(sx + 20, 20, 9, 2);
  ctx.fillRect(sx + 20, 25, 6, 2);

  // Lower 3 Hardware Track Lanes with Pixel Sprites & PCB Circuit Traces
  const padL = 14;
  const padR = 14;
  const padT = labH + 10;
  const padB = 10;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const coral = dark ? '#ff5d4f' : '#d93829';
  const amber = dark ? '#ffb04f' : '#c7770a';
  const emerald = dark ? '#4ce3a8' : '#138a5c';
  const lanes = [
    { kind: 'math', color: c.cyan, pts: [0.16, 0.34, 0.56, 0.72, 0.88], hi: 4 },
    {
      kind: 'models',
      color: amber,
      pts: [0.08, 0.23, 0.38, 0.52, 0.67, 0.81, 0.93],
      flags: ['China', 'US', 'UAE', 'China', 'France', 'India', 'Russia'],
      hi: 1,
    },
    { kind: 'sec', color: coral, pts: [0.12, 0.30, 0.48, 0.68, 0.86, 0.94], hi: 5 },
  ];

  const laneH = plotH / lanes.length;
  const coords = lanes.map((lane, i) => {
    const cy = Math.round(padT + laneH * (i + 0.5));
    // Left Oddmeter-style colored bar + thick 2px rail
    ctx.fillStyle = lane.color;
    ctx.fillRect(4, Math.round(padT + i * laneH) + 3, 3, Math.max(6, Math.round(laneH) - 6));
    ctx.fillStyle = c.rule;
    ctx.fillRect(padL, cy - 1, plotW, 2);
    return lane.pts.map((f, idx) => ({
      x: Math.round(padL + f * plotW),
      y: cy + (idx % 2 === 0 ? -4 : 4),
      col: lane.color,
      flag: lane.flags ? lane.flags[idx] : null,
    }));
  });

  // Stepped PCB circuit traces
  const traces = [
    [coords[0][0], coords[0][4], c.cyan],
    [coords[1][0], coords[0][2], c.cyan],
    [coords[2][3], coords[2][5], coral],
  ];
  for (const [p1, p2, col] of traces) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.85;
    const midX = Math.round((p1.x + p2.x) / 2);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(midX - 5, p1.y);
    ctx.lineTo(midX + 5, p2.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.restore();
  }

  // Pixel sprites: bright cyan Math gems, miniature pixel country flags for Models, coral Security shields
  lanes.forEach((lane, li) => {
    coords[li].forEach((p, idx) => {
      const hi = idx === lane.hi;
      if (p.flag) {
        const fw = hi ? 13 : 11;
        const fh = hi ? 8 : 7;
        drawPixelFlag(ctx, p.x - fw / 2, p.y - fh / 2, fw, fh, p.flag, { outline: out, border: true });
        return;
      }
      const sz = hi ? 8 : 6;
      const x0 = Math.round(p.x - sz / 2);
      const y0 = Math.round(p.y - sz / 2);
      ctx.fillStyle = out;
      ctx.fillRect(x0 - 1, y0 - 1, sz + 2, sz + 2);
      ctx.fillStyle = p.col;
      ctx.fillRect(x0, y0, sz, sz);
      if (hi) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x0 + 2, y0 + 2, 2, 2);
      }
    });
  });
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
  ctx.font = '500 11px "IBM Plex Mono", ui-monospace, monospace';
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
  ctx.font = '500 11px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  let labelEnd = -Infinity;
  for (const z of ZETA_ZEROS) {
    const x = toX(z);
    ctx.beginPath();
    ctx.arc(x, midY, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.vermilion;
    ctx.fill();
    ctx.fillStyle = c.muted;
    // On narrow screens, skip a label that would touch the one before it.
    const label = z.toFixed(1);
    const half = ctx.measureText(label).width / 2;
    if (x - half < labelEnd + 4) continue;
    ctx.fillText(label, x, midY + 16);
    labelEnd = x + half;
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
