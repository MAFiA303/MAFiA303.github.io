// The Oddmeter drummer (../oddmeter/drummer.js), hired for the metal band:
// same pixel body, kit and arms, without the studio around him.

const KICK_LOGO_INK = '#111111';
export const KICK_LOGO_PALETTE = {
  W: '#ffe4f6', // top-left glossy specular
  H: '#ff549c', // bright hot-pink gloss
  C: '#e61c5d', // vibrant crimson
  R: '#c2124c', // mid crimson
  D: '#7d0d36', // deep crimson shadow
  M: '#b01872', // crimson-violet bridge
  P: '#8222c4', // rich purple
  B: '#c268ff', // violet rim highlight
  V: '#6420d8', // electric violet
  K: '#3e1068', // deep plum-violet shadow
};
export const KICK_LOGO_ART = [
  '........CCRMP........',
  '......HHCCRMMPB......',
  '.....WWHCCRMMPBK.....',
  '.....WHCCRRMMPVK.....',
  '.....HCCRRMMPVPK.....',
  '.....DRCRDMKMVPK.....',
  '.....D...DMK...K.....',
  '......D...M...K......',
  '......DRRM.MPPK......',
  '..HHHR.RRM.MPK.PPBB..',
  '.HHCRDDRRRMMPKPPBVKK.',
  '.CR....DRR.MP.....VK.',
  '.RD...HCRD.MPP....VK.',
  '..D..HHRD...MPPB..K..',
  '....HHRD.....MPPVB...',
  '...HHRD.......MPVVK..',
  '...CRD.........PVVVK.',
  '...RD..H........KVVK.',
  '....HRRD......K..VK..',
  '.....DD........KVK...',
];

function drawKickLogo(ctx, cx, kickY, lit) {
  const x0 = cx - Math.floor(KICK_LOGO_ART[0].length / 2);
  const y0 = kickY - Math.floor(KICK_LOGO_ART.length / 2);
  if (!lit) ctx.fillStyle = KICK_LOGO_INK;
  for (let row = 0; row < KICK_LOGO_ART.length; row++) {
    const line = KICK_LOGO_ART[row];
    for (let col = 0; col < line.length; col++) {
      const token = line[col];
      if (token === '.') continue;
      if (lit) ctx.fillStyle = KICK_LOGO_PALETTE[token];
      ctx.fillRect(x0 + col, y0 + row, 1, 1);
    }
  }
}

export function drawLine(ctx, x0, y0, x1, y1, color, size = 1) {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  ctx.fillStyle = color;
  for (let steps = 0; steps < 160; steps++) {
    ctx.fillRect(x0, y0, size, size);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx)  { err += dx; y0 += sy; }
  }
}

export function drawEllipse(ctx, cx, cy, rx, ry, fill, stroke = null) {
  cx = Math.round(cx);
  cy = Math.round(cy);
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  const rx2 = irx * irx;
  const ry2 = iry * iry;
  const inRx = Math.max(0.5, irx - 1.15);
  const inRy = Math.max(0.5, iry - 1.15);
  const inRx2 = inRx * inRx;
  const inRy2 = inRy * inRy;

  for (let y = -iry; y <= iry; y++) {
    for (let x = -irx; x <= irx; x++) {
      const d = (x * x) / rx2 + (y * y) / ry2;
      if (d <= 1.02) {
        const isEdge = stroke && ((x * x) / inRx2 + (y * y) / inRy2 > 1.0);
        ctx.fillStyle = isEdge ? stroke : fill;
        ctx.fillRect(cx + x, cy + y, 1, 1);
      }
    }
  }
}

function drawDrumShell(ctx, cx, topY, rx, ry, height, headColor, shellColor, shellDark, lugColor, rimColor = '#0b0e18') {
  cx = Math.round(cx);
  topY = Math.round(topY);
  const left = cx - rx;
  const width = rx * 2 + 1;

  ctx.fillStyle = rimColor;
  ctx.fillRect(left - 1, topY, width + 2, height + ry);
  ctx.fillStyle = shellColor;
  ctx.fillRect(left, topY, width, height);
  ctx.fillStyle = shellDark;
  ctx.fillRect(left, topY, Math.max(2, Math.floor(width * 0.2)), height);
  ctx.fillRect(left + width - Math.max(2, Math.floor(width * 0.22)), topY, Math.max(2, Math.floor(width * 0.22)), height);
  drawEllipse(ctx, cx, topY + height, rx, ry, shellDark, rimColor);
  ctx.fillStyle = lugColor;
  const lugY = topY + Math.max(3, Math.floor(height * 0.35));
  const lugH = Math.max(2, Math.floor(height * 0.4));
  ctx.fillRect(cx - Math.floor(rx * 0.62), lugY, 2, lugH);
  ctx.fillRect(cx - 1, lugY, 2, lugH);
  ctx.fillRect(cx + Math.floor(rx * 0.62) - 1, lugY, 2, lugH);
  drawEllipse(ctx, cx, topY, rx + 1, ry + 1, rimColor);
  drawEllipse(ctx, cx, topY, rx, ry, headColor, '#cbd5e1');
}

function drawCymbal(ctx, cx, cy, rx, ry, tiltPx, flash, bodyColor, highlightColor, undersideColor) {
  cx = Math.round(cx);
  cy = Math.round(cy);
  const bright = flash > 0.22;
  drawEllipse(ctx, cx, cy + 1, rx + 1, ry, '#0b0e18');
  drawEllipse(ctx, cx, cy + 1, rx, Math.max(2, ry - 1), undersideColor);
  for (let x = -rx; x <= rx; x++) {
    const nx = x / rx;
    const spanY = Math.round(Math.sqrt(Math.max(0, 1 - nx * nx)) * ry);
    const yShift = Math.round(nx * tiltPx);
    for (let y = -spanY; y <= spanY; y++) {
      const isOutline = Math.abs(x) === rx || Math.abs(y) === spanY;
      if (isOutline) {
        ctx.fillStyle = '#0b0e18';
      } else if (bright) {
        ctx.fillStyle = y <= 0 ? '#ffffff' : highlightColor;
      } else if (y < 0 && x > -rx * 0.5 && x < rx * 0.45) {
        ctx.fillStyle = highlightColor;
      } else {
        ctx.fillStyle = bodyColor;
      }
      ctx.fillRect(cx + x, cy + y + yShift, 1, 1);
    }
  }
  drawEllipse(ctx, cx, cy - 1, Math.max(3, Math.round(rx * 0.25)), 2, bright ? '#ffffff' : highlightColor, '#0b0e18');
  ctx.fillStyle = '#e2e6f0';
  ctx.fillRect(cx, cy - 3, 1, 2);
}

const PIECES = { hat: ['hat', 'left'], snare: ['snare', 'left'], kick: ['kick', 'foot'], tom: ['tom', 'right'], cowbell: ['cowbell', 'right'], clave: ['clave', 'right'], crash: ['crash', 'left'], ride: ['ride', 'right'] };

export function createDrummer() {
  const KIT = {
    crash:     { dx: -64, y: 24, r: 15, flash: 0, tilt: 0, color: '#fde047', sound: 'click',     accent: true  },
    hat:       { dx: -49, y: 42, r: 12, flash: 0, tilt: 0, color: '#e2e6f0', sound: 'hat',       accent: false },
    snare:     { dx: -31, y: 52, r: 13, flash: 0, tilt: 0, color: '#4ce3a8', sound: 'snare',     accent: false, rim: false },
    tom:       { dx: -15, y: 39, r: 11, flash: 0, tilt: 0, color: '#ff5d4f', sound: 'click',     accent: false },
    kick:      { dx:   0, y: 57, r: 16, flash: 0, tilt: 0, color: '#ffb04f', sound: 'kick',      accent: true  },
    cowbell:   { dx:  17, y: 34, r:  9, flash: 0, tilt: 0, color: '#6cb4ff', sound: 'cowbell',   accent: false },
    woodblock: { dx:  35, y: 42, r:  9, flash: 0, tilt: 0, color: '#c98a5b', sound: 'woodblock', accent: false },
    clave:     { dx:  50, y: 36, r:  9, flash: 0, tilt: 0, color: '#4fdce3', sound: 'clave',     accent: false },
    ride:      { dx:  64, y: 25, r: 15, flash: 0, tilt: 0, color: '#fde047', sound: 'hat',       accent: true  },
  };

  const hands = {
    left:  { restDx: -27, restY: 45, targetDx: -27, targetY: 45, prevDx: -27, prevY: 36, strike: 0, color: '#e2e6f0' },
    right: { restDx:  19, restY: 40, targetDx:  19, targetY: 40, prevDx:  19, prevY: 32, strike: 0, color: '#6cb4ff' },
  };

  let downbeatFlash = 0;
  const countInFlash = 0;
  let headNod = 0;
  let tick = 0;
  let playing = false;
  let quiet = 0;

  function hit(name) {
    const [id, limb] = PIECES[name];
    const piece = KIT[id];
    piece.flash = 1; piece.tilt = Math.random() > 0.5 ? 1 : -1;
    playing = true; quiet = 0;
    if (id === 'crash' || id === 'ride') downbeatFlash = 1;
    if (limb === 'foot') { headNod = 1; return; }
    let side = limb;
    if (hands[side].strike > 0.72 && Math.abs(piece.dx) < 34) side = side === 'left' ? 'right' : 'left';
    const h = hands[side];
    h.prevDx = h.targetDx; h.prevY = h.targetY;
    h.targetDx = piece.dx; h.targetY = piece.y - 2; h.strike = 1; h.color = piece.color;
  }

  function step(dt) {
    tick += dt * 60; quiet += dt;
    if (quiet > 1) playing = false;
    downbeatFlash = Math.max(0, downbeatFlash - dt * 3.8);
    headNod = Math.max(0, headNod - dt * 5.6);
    for (const h of Object.values(hands)) h.strike = Math.max(0, h.strike - dt * 5.6);
    for (const p of Object.values(KIT)) p.flash = Math.max(0, p.flash - dt * 4.8);
  }

  // `guest` is another drummer on the same stool: { body(g, x, y), shirt, skin }.
  // `cx` is the middle of the kit and `y0` the top of its 80 pixel tall box.
  function draw(g, cx, y0, reduce, guest) {
    const allMuted = false;
    // 6. Raised 2.5D Wooden Drum Riser + Patterned Studio Drum Rug
    const riserW = 166;
    const riserX = cx - Math.floor(riserW / 2);
    g.fillStyle = 'rgba(0, 0, 0, 0.45)';
    g.fillRect(riserX - 2, y0 + 77, riserW + 4, 3);
    g.fillStyle = '#0b0e17';
    g.fillRect(riserX - 1, y0 + 49, riserW + 2, 29);
    g.fillStyle = '#2d2238';
    g.fillRect(riserX, y0 + 50, riserW, 21);
    g.fillStyle = '#3c2142';
    g.fillRect(cx - 75, y0 + 52, 150, 17);
    g.fillStyle = downbeatFlash > 0.25 ? '#ff5d4f' : '#5e315d';
    g.fillRect(cx - 73, y0 + 53, 146, 1);
    g.fillRect(cx - 73, y0 + 67, 146, 1);
    g.fillRect(cx - 73, y0 + 53, 1, 15);
    g.fillRect(cx + 72, y0 + 53, 1, 15);
    g.fillStyle = '#2d1836';
    g.fillRect(cx - 71, y0 + 55, 142, 11);
    g.fillStyle = '#c9a67d';
    for (let y = y0 + 53; y <= y0 + 67; y += 3) {
      g.fillRect(cx - 77, y, 2, 1);
      g.fillRect(cx + 75, y, 2, 1);
    }
    // Riser front wooden apron (houses Beat LEDs!)
    g.fillStyle = '#3f3152';
    g.fillRect(riserX, y0 + 71, riserW, 1);
    g.fillStyle = '#14101d';
    g.fillRect(riserX, y0 + 72, riserW, 6);


    // 7. HERO PIXEL DRUMMER (bigger, expressive close-up behind the kit at `cx`)
    const nodY = reduce ? 0 : Math.round(headNod * 2.2);
    const breathY = (!playing || allMuted) && !reduce ? Math.round(Math.sin(tick * 0.08) * 0.6) : 0;
    const dy = y0 + nodY + breathY;
    const blink = (Math.floor(tick) % 160) > 154;

    // Drum throne stem
    g.fillStyle = '#475569';
    g.fillRect(cx - 1, y0 + 50, 3, 14);

    if (guest) guest.body(g, cx, dy); else {
    // Shaded Studio Hoodie Torso
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 14, 31 + dy, 28, 22);
    g.fillStyle = '#2f3fa8';
    g.fillRect(cx - 13, 32 + dy, 26, 20);
    g.fillStyle = '#586ee8';
    g.fillRect(cx - 12, 32 + dy, 24, 4);
    g.fillStyle = '#1e2870';
    g.fillRect(cx - 13, 36 + dy, 3, 15);
    g.fillRect(cx + 10, 36 + dy, 3, 15);
    g.fillStyle = '#1b224a';
    g.fillRect(cx - 5, 32 + dy, 10, 3);
    g.fillStyle = '#cbd5e1';
    g.fillRect(cx - 3, 35 + dy, 1, 5);
    g.fillRect(cx + 2, 35 + dy, 1, 5);
    g.fillStyle = downbeatFlash > 0.2 ? '#fde047' : '#ff5d4f';
    g.fillRect(cx - 4, 41 + dy, 2, 4);
    g.fillStyle = '#38bdf8';
    g.fillRect(cx - 1, 39 + dy, 2, 6);
    g.fillStyle = '#4ce3a8';
    g.fillRect(cx + 2, 40 + dy, 2, 5);

    // Neck
    g.fillStyle = '#d49d7a';
    g.fillRect(cx - 3, 28 + dy, 6, 4);

    // Over-Ear Studio Headphone Arch
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 11, 10 + dy, 22, 4);
    g.fillRect(cx - 12, 13 + dy, 3, 6);
    g.fillRect(cx + 9, 13 + dy, 3, 6);
    g.fillStyle = '#38bdf8';
    g.fillRect(cx - 9, 11 + dy, 18, 2);
    g.fillStyle = '#bae6fd';
    g.fillRect(cx - 5, 11 + dy, 10, 1);

    // Head Silhouette & Layered Hair (20x16 px hero head!)
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 10, 13 + dy, 20, 16);
    g.fillStyle = '#1b2240';
    g.fillRect(cx - 9, 14 + dy, 18, 5);
    g.fillStyle = '#2d3966';
    g.fillRect(cx - 7, 14 + dy, 8, 2);
    g.fillRect(cx + 2, 15 + dy, 5, 2);
    // Face skin + warm cheek/chin shading
    g.fillStyle = '#f6d2b4';
    g.fillRect(cx - 9, 18 + dy, 18, 10);
    g.fillStyle = '#e6b896';
    g.fillRect(cx - 9, 26 + dy, 18, 2);
    g.fillStyle = '#f2a494';
    g.fillRect(cx - 8, 24 + dy, 2, 1);
    g.fillRect(cx + 6, 24 + dy, 2, 1);

    // Over-Ear Headphone Cups
    const cupLed = countInFlash > 0.2 ? '#ffb04f' : (downbeatFlash > 0.25 ? '#fde047' : '#ff5d4f');
    g.fillStyle = '#0b0e17';
    g.fillRect(cx - 13, 17 + dy, 4, 8);
    g.fillRect(cx + 9, 17 + dy, 4, 8);
    g.fillStyle = '#1e293b';
    g.fillRect(cx - 12, 18 + dy, 2, 6);
    g.fillRect(cx + 10, 18 + dy, 2, 6);
    g.fillStyle = cupLed;
    g.fillRect(cx - 12, 20 + dy, 2, 2);
    g.fillRect(cx + 10, 20 + dy, 2, 2);

    // Expressive Eyes & Mouth
    if (allMuted) {
      g.fillStyle = '#1e293b';
      g.fillRect(cx - 6, 21 + dy, 3, 1);
      g.fillRect(cx + 3, 21 + dy, 3, 1);
      g.fillStyle = '#9a5b42';
      g.fillRect(cx - 2, 25 + dy, 4, 1);
      const zb = reduce ? 0 : Math.round(Math.sin(tick * 0.1) * 2);
      g.fillStyle = '#94a3b8';
      g.fillRect(cx + 14, y0 + 11 + zb, 4, 1);
      g.fillRect(cx + 16, y0 + 12 + zb, 1, 1);
      g.fillRect(cx + 14, y0 + 13 + zb, 4, 1);
    } else if (downbeatFlash > 0.35) {
      g.fillStyle = '#0b0e17';
      g.fillRect(cx - 6, 21 + dy, 1, 1); g.fillRect(cx - 5, 20 + dy, 1, 1); g.fillRect(cx - 4, 21 + dy, 1, 1);
      g.fillRect(cx + 3, 21 + dy, 1, 1); g.fillRect(cx + 4, 20 + dy, 1, 1); g.fillRect(cx + 5, 21 + dy, 1, 1);
      g.fillStyle = '#9a3412';
      g.fillRect(cx - 3, 24 + dy, 6, 2);
      g.fillStyle = '#ffffff';
      g.fillRect(cx - 2, 24 + dy, 4, 1);
    } else if (blink) {
      g.fillStyle = '#0b0e17';
      g.fillRect(cx - 6, 21 + dy, 3, 1);
      g.fillRect(cx + 3, 21 + dy, 3, 1);
      g.fillStyle = '#9a5b42';
      g.fillRect(cx - 2, 25 + dy, 4, 1);
    } else {
      g.fillStyle = '#0b0e17';
      g.fillRect(cx - 6, 20 + dy, 2, 3);
      g.fillRect(cx + 4, 20 + dy, 2, 3);
      g.fillStyle = '#ffffff';
      g.fillRect(cx - 6, 20 + dy, 1, 1);
      g.fillRect(cx + 4, 20 + dy, 1, 1);
      g.fillStyle = '#9a5b42';
      g.fillRect(cx - 2, 25 + dy, 4, 1);
    }

    }

    // 8. FULL 2.5D PIXEL DRUM KIT (layered cleanly back-to-front!)
    const drawStand = (sx, topY, bottomY) => {
      g.fillStyle = '#475569';
      g.fillRect(sx, topY, 2, bottomY - topY);
      g.fillStyle = '#94a3b8';
      g.fillRect(sx, topY, 1, bottomY - topY);
      drawLine(g, sx, bottomY - 4, sx - 6, bottomY, '#64748b', 1);
      drawLine(g, sx + 1, bottomY - 4, sx + 7, bottomY, '#64748b', 1);
    };
    drawStand(cx + KIT.crash.dx, y0 + KIT.crash.y + 2, y0 + 64);
    drawStand(cx + KIT.hat.dx, y0 + KIT.hat.y + 3, y0 + 66);
    drawStand(cx + KIT.ride.dx, y0 + KIT.ride.y + 2, y0 + 64);
    drawStand(cx + KIT.woodblock.dx + 8, y0 + KIT.clave.y + 2, y0 + 64);

    // Crash Cymbal (left) & Ride Cymbal (right)
    const crashTilt = reduce ? 0 : Math.sin(KIT.crash.flash * 12) * KIT.crash.flash * 3;
    drawCymbal(g, cx + KIT.crash.dx, y0 + KIT.crash.y, 14, 4, crashTilt, KIT.crash.flash, '#eab308', '#fef08a', '#92400e');
    const rideTilt = reduce ? 0 : Math.sin(KIT.ride.flash * 12) * KIT.ride.flash * 2.5;
    drawCymbal(g, cx + KIT.ride.dx, y0 + KIT.ride.y, 14, 4, rideTilt, KIT.ride.flash, '#d97706', '#fde68a', '#78350f');

    // Hi-Hat (dual silver ellipses)
    const hatOpen = !reduce && KIT.hat.flash > 0.22 ? 2 : 0;
    drawCymbal(g, cx + KIT.hat.dx, y0 + KIT.hat.y + 2, 10, 3, 0, KIT.hat.flash * 0.5, '#94a3b8', '#cbd5e1', '#475569');
    drawCymbal(g, cx + KIT.hat.dx, y0 + KIT.hat.y - hatOpen, 11, 3, reduce ? 0 : (KIT.hat.flash > 0.2 ? 1 : 0), KIT.hat.flash, '#cbd5e1', '#ffffff', '#64748b');

    // High Tom / Click Drum (coral shell)
    const tomBounce = !reduce && KIT.tom.flash > 0.22 ? 1 : 0;
    drawDrumShell(
      g,
      cx + KIT.tom.dx,
      y0 + KIT.tom.y + tomBounce,
      10,
      4,
      9,
      KIT.tom.flash > 0.22 ? '#ffffff' : '#f1f5f9',
      KIT.tom.flash > 0.22 ? '#ff857a' : '#ff5d4f',
      '#b83227',
      '#e2e6f0',
    );
    if (KIT.tom.flash > 0.22) {
      drawEllipse(g, cx + KIT.tom.dx, y0 + KIT.tom.y + tomBounce, 7, 2, '#ff5d4f');
    }

    // Mounted Cowbell (blue steel bell)
    const cbShift = !reduce && KIT.cowbell.flash > 0.2 ? (KIT.cowbell.tilt > 0 ? 1 : -1) : 0;
    const cbx = cx + KIT.cowbell.dx + cbShift;
    const cby = y0 + KIT.cowbell.y;
    g.fillStyle = '#64748b';
    g.fillRect(cbx - 1, cby + 5, 2, 12);
    g.fillStyle = '#0b0e17';
    g.fillRect(cbx - 6, cby - 5, 12, 12);
    g.fillStyle = KIT.cowbell.flash > 0.22 ? '#ffffff' : '#6cb4ff';
    g.fillRect(cbx - 4, cby - 4, 8, 3);
    g.fillRect(cbx - 5, cby - 1, 10, 6);
    g.fillStyle = '#93c5fd';
    g.fillRect(cbx - 3, cby - 3, 3, 7);
    g.fillStyle = '#1e3a8a';
    g.fillRect(cbx - 4, cby + 3, 8, 2);

    // Woodblock (warm walnut block on right rack)
    const wbY = y0 + KIT.woodblock.y + (!reduce && KIT.woodblock.flash > 0.22 ? 1 : 0);
    g.fillStyle = '#0b0e17';
    g.fillRect(cx + KIT.woodblock.dx - 7, wbY - 4, 14, 9);
    g.fillStyle = KIT.woodblock.flash > 0.22 ? '#fde68a' : '#c98a5b';
    g.fillRect(cx + KIT.woodblock.dx - 6, wbY - 3, 12, 7);
    g.fillStyle = '#e6b087';
    g.fillRect(cx + KIT.woodblock.dx - 6, wbY - 3, 12, 2);
    g.fillStyle = '#451a03';
    g.fillRect(cx + KIT.woodblock.dx - 5, wbY, 10, 2);

    // Clave / Jam Block (electric cyan)
    const clY = y0 + KIT.clave.y + (!reduce && KIT.clave.flash > 0.22 ? 1 : 0);
    g.fillStyle = '#0b0e17';
    g.fillRect(cx + KIT.clave.dx - 6, clY - 3, 13, 7);
    g.fillStyle = KIT.clave.flash > 0.22 ? '#ffffff' : '#4fdce3';
    g.fillRect(cx + KIT.clave.dx - 5, clY - 2, 11, 5);
    g.fillStyle = '#a5f3fc';
    g.fillRect(cx + KIT.clave.dx - 5, clY - 2, 11, 1);

    // Floor Tom (front-right)
    drawDrumShell(
      g,
      cx + 35,
      y0 + 52,
      11,
      4,
      14,
      '#eef2f7',
      '#334155',
      '#1e293b',
      '#cbd5e1',
    );
    g.fillStyle = '#64748b';
    g.fillRect(cx + 25, y0 + 64, 1, 6);
    g.fillRect(cx + 45, y0 + 64, 1, 6);

    // Snare Drum (front-left)
    const snY = y0 + KIT.snare.y + (!reduce && KIT.snare.flash > 0.22 ? 1 : 0);
    drawStand(cx + KIT.snare.dx, snY + 9, y0 + 69);
    const snRimFlash = KIT.snare.flash > 0.22;
    drawDrumShell(
      g,
      cx + KIT.snare.dx,
      snY,
      12,
      4,
      9,
      snRimFlash ? '#ffffff' : '#f1f5f9',
      snRimFlash ? (KIT.snare.rim ? '#ff84be' : '#4ce3a8') : '#2bb583',
      '#136e4d',
      '#e2e6f0',
      snRimFlash && KIT.snare.rim ? '#ff84be' : '#0b0e18',
    );
    if (snRimFlash) {
      drawEllipse(g, cx + KIT.snare.dx, snY, 8, 2, KIT.snare.rim ? '#ff84be' : '#4ce3a8');
    }

    // Center bass drum with pixel-art Mafium skull-octopus printed on the head.
    const kickLit = KIT.kick.flash > 0.3;
    const kickPunch = !reduce && kickLit;
    const kickR = kickPunch ? 16 : 15;
    const kickY = y0 + KIT.kick.y;
    drawLine(g, cx - 14, kickY + 6, cx - 19, kickY + 13, '#94a3b8', 1);
    drawLine(g, cx + 14, kickY + 6, cx + 19, kickY + 13, '#94a3b8', 1);
    drawEllipse(g, cx, kickY + 1, kickR + 1, kickR, '#0b0e17');
    drawEllipse(g, cx, kickY, kickR, kickR, kickPunch ? '#ffb04f' : '#29324a', '#0b0e17');
    drawEllipse(g, cx, kickY, kickR - 2, kickR - 2, kickPunch ? '#fffbeb' : '#f2efe6', kickPunch ? '#fde047' : '#94a3b8');
    g.fillStyle = kickPunch ? '#fde68a' : '#dcd7c8';
    g.fillRect(cx - 9, kickY + 9, 18, 2);
    g.fillStyle = '#cbd5e1';
    for (const [lx, ly] of [[-13, -5], [12, -5], [-13, 4], [12, 4], [0, -14]]) {
      g.fillRect(cx + lx, kickY + ly, 2, 2);
    }
    drawKickLogo(g, cx, kickY, kickLit);

    // 9. ARTICULATED PIXEL ARMS + OUTLINED DRUMSTICKS + MOTION SMEAR ARCS
    const drawArm = (side, shoulderX, shoulderY) => {
      const h = hands[side];
      const s = h.strike;
      const lift = reduce
        ? 0
        : (s > 0.72 ? (1 - s) * 10 : (s > 0.14 ? Math.sin(((s - 0.14) / 0.58) * Math.PI) * 8 : 0));
      const blend = Math.min(1, s * 2.4);
      const tipX = cx + h.restDx + (h.targetDx - h.restDx) * blend;
      const tipY = y0 + h.restY + (h.targetY - h.restY) * blend - lift;

      const elbowX = side === 'left' ? shoulderX - 10 : shoulderX + 10;
      const elbowY = shoulderY + 7 - Math.round(lift * 0.4);
      const handX = Math.round(elbowX + (tipX - elbowX) * 0.44);
      const handY = Math.round(elbowY + (tipY - elbowY) * 0.44) - 1;

      if (!reduce && s > 0.55) {
        g.save();
        g.globalAlpha = (s - 0.55) * 1.4;
        drawLine(g, handX, handY, tipX, tipY - 7, h.color, 1);
        drawLine(g, handX, handY, tipX, tipY - 4, '#ffffff', 1);
        g.restore();
      }

      drawLine(g, shoulderX, shoulderY, elbowX, elbowY, '#0b0e17', 4);
      drawLine(g, shoulderX, shoulderY, elbowX, elbowY, guest ? guest.shirt : '#2f3fa8', 2);
      drawLine(g, elbowX, elbowY, handX, handY, '#0b0e17', 3);
      drawLine(g, elbowX, elbowY, handX, handY, guest ? guest.skin : '#495fd4', 2);
      g.fillStyle = '#0b0e17';
      g.fillRect(handX - 2, handY - 2, 5, 5);
      g.fillStyle = guest ? guest.skin : '#f6d2b4';
      g.fillRect(handX - 1, handY - 1, 3, 3);
      drawLine(g, handX, handY + 1, tipX, tipY + 1, '#0b0e17', 1);
      drawLine(g, handX, handY, tipX, tipY, '#fef3c7', 1);
      g.fillStyle = s > 0.42 ? h.color : '#fde68a';
      g.fillRect(Math.round(tipX) - 1, Math.round(tipY) - 1, 2, 2);
    };

    if (!allMuted) {
      drawArm('left', cx - 13, 35 + dy);
      drawArm('right', cx + 13, 35 + dy);
    } else {
      drawLine(g, cx - 13, 35 + dy, cx - 18, 44 + dy, '#2f3fa8', 2);
      drawLine(g, cx + 13, 35 + dy, cx + 18, 44 + dy, '#2f3fa8', 2);
    }

  }

  return { hit, step, draw };
}
