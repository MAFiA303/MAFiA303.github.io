import { PAW_WARN, CANNON_WIND, SCREAM_WIND, STAMPEDE_WIND, HOOK_RANGE, POUNCE_WIND, BITE_WIND, SLAM_WIND, FLIGHT, BITE, FLOOR, course, swell, roost, edges } from './sim.js?v=21';

// Crisp stage-anchored combat telegraphs (windup warnings & aiming lanes).
// Active beams, scream rifts and hooks render as true 3D volumetric meshes in view3d.js.
export function drawCues(g, s, project, dpr) {
  const line = (a, b, color, width, dotted = false) => {
    g.beginPath();
    g.setLineDash(dotted ? [6 * dpr, 4 * dpr] : []);
    g.lineWidth = width * dpr;
    g.strokeStyle = color;
    g.moveTo(...a);
    g.lineTo(...b);
    g.stroke();
  };

  g.save();
  g.lineCap = 'round';

  // 1. Adam floor paw claw-warning telegraph during the full PAW_WARN window
  for (const h of s.hands) {
    if (h.k > PAW_WARN) continue;
    const [x, y] = project(h.x, h.y);
    const r = Math.max(10 * dpr, project(h.x + 21, h.y)[0] - x);
    const progress = h.k / PAW_WARN;
    g.beginPath();
    g.ellipse(x, y, r, r * 0.24, 0, 0, 2 * Math.PI);
    g.fillStyle = 'rgba(48, 19, 11, 0.88)';
    g.fill();
    g.lineWidth = (1.8 + progress * 1.1) * dpr;
    g.strokeStyle = '#ffbe49';
    g.stroke();
    for (let j = -1; j <= 1; j += 1) {
      const at = x + j * r * 0.38;
      line([at - r * 0.12, y - r * 0.26], [at + r * 0.13, y - r * (0.46 + progress * 0.48)], '#ffda68', 2);
    }
  }

  for (const [i, p] of s.p.entries()) {
    const id = s.who[i];

    // 2. Saad hook aim sightline while coiling
    if (id === 'saad' && p.coil) {
      const start = project(p.x, p.y - 20);
      const end = project(p.x + p.face * HOOK_RANGE, p.y - 17);
      line(start, end, 'rgba(255, 118, 186, 0.88)', 2, true);
      g.setLineDash([]);
      g.beginPath();
      g.arc(end[0], end[1], 5.5 * dpr, 0, Math.PI * 2);
      g.strokeStyle = '#ff87bd';
      g.lineWidth = 2 * dpr;
      g.stroke();
    }

    // 3. Adam Fusion Cannon locked sightline while winding up (duckable!)
    if (id === 'sharkas' && p.cast) {
      const progress = 1 - p.cast / CANNON_WIND;
      const y = p.y - 34;
      const a = project(p.x + 28 * p.aim, y);
      const b = project(p.x + 560 * p.aim, y);
      line(a, b, 'rgba(51, 19, 0, 0.72)', 3.6);
      line(a, b, progress > 0.72 ? '#fff0a8' : '#ffc45a', 1.2 + progress * 2.0, true);
    }

    // 4. Clem floating frame link + tightening Scream warning bounds while winding up
    if (id === 'clem') {
      const frames = s.notes.filter((n) => n.of === i);
      if (frames.length === 2) {
        const [a, b] = frames;
        const x = Math.min(a.x, b.x);
        const x2 = Math.max(a.x, b.x);
        const top = Math.min(a.y, b.y) - 27;
        const bottom = Math.max(a.y, b.y) + 27;
        if (p.cast) {
          const progress = 1 - p.cast / SCREAM_WIND;
          const from = project(x, top);
          const to = project(x2, bottom);
          g.fillStyle = `rgba(226, 18, 65, ${(0.07 + 0.16 * progress).toFixed(3)})`;
          g.fillRect(from[0], from[1], to[0] - from[0], to[1] - from[1]);
          for (const yy of [top, bottom]) line(project(x, yy), project(x2, yy), '#ff7192', 2 + progress, true);
        } else {
          line(project(a.x, a.y), project(b.x, b.y), 'rgba(255, 118, 142, 0.78)', 1.7, true);
        }
      }
    }

    // 6. The vampire: a ring under the other one's feet. It goes with them while he winds up, and stays where it is once the bats are out.
    if (id === 'bursheh' && (p.cast || p.bats)) {
      const { at, y } = roost(s, i); const k = p.bats ? 1 : 1 - p.cast / BITE_WIND; const close = p.bats ? 1 - p.bats / FLIGHT : 0; const [x0, y0] = project(at, y); const r = project(at + BITE, y)[0] - x0;
      const ring = (size, fill, edge, wide) => { g.setLineDash([]); g.beginPath(); g.ellipse(x0, y0, r * size, r * size * 0.26, 0, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (edge) { g.lineWidth = wide * dpr; g.strokeStyle = edge; g.stroke(); } };
      ring(1.06, 'rgba(8, 6, 8, 0.62)', null, 0); ring(Math.max(0.05, p.bats ? 1 : k), `rgba(190, 14, 34, ${(0.34 + k * 0.3).toFixed(2)})`, null, 0); ring(1, null, 'rgba(8, 6, 8, 0.8)', 5); ring(1, null, p.bats ? '#ffe9dc' : '#ff5a44', 2.2 + k * 1.2);
      if (p.bats) ring(1 + (1 - close) * 0.9, null, 'rgba(255, 90, 68, 0.75)', 2); // it closes as they come
      const size = (7 + k * 6) * dpr; const top = y0 - size * 2.9; for (const [c, grow] of [['rgba(8, 6, 8, 0.85)', 1.5], [p.bats ? '#fff4ea' : '#ff8a74', 1]]) { g.fillStyle = c; for (const side of [-1, 1]) { const [fx, w] = [x0 + side * r * 0.84, size * 0.42 * grow]; g.beginPath(); g.moveTo(fx - w, top - (grow - 1) * size * 0.5); g.quadraticCurveTo(fx, top - size * 0.35, fx + w, top - (grow - 1) * size * 0.5); g.quadraticCurveTo(fx + w * 0.55, top + size * 0.9, fx + side * w * 0.1, top + size * (1.5 + (grow - 1) * 0.6)); g.quadraticCurveTo(fx - w * 0.55, top + size * 0.9, fx - w, top - (grow - 1) * size * 0.5); g.fill(); } } // two teeth over it
    }

    // 5. The Moose and the street cat throw themselves forward, and the brute sends a wave through the floor. The boards they are going to sweep light up, as far as anybody
    //    can be hit, and fill until it starts. All of it comes from the rules of the fight, so it is also right in dye and at an edge.
    if ((id === 'adi' || id === 'jassmin' || id === 'hazza3') && p.cast) {
      const cat = id === 'jassmin'; const brute = id === 'hazza3'; const k = 1 - p.cast / (cat ? POUNCE_WIND : brute ? SLAM_WIND : STAMPEDE_WIND); const { places, to, y } = brute ? { ...swell(s, i), to: swell(s, i).end } : course(s, i); const [a, z] = edges(s);
      const end = y === FLOOR && z > a ? Math.max(a, Math.min(z, to)) : to; const [glow, bright] = cat ? ['255, 74, 40', '#fff0dc'] : brute ? ['255, 138, 30', '#fff2d8'] : ['96, 200, 255', '#f0faff'];
      const strip = (from, till, deep, fill, edge) => { const [x0, y0] = project(from, y); const [x1, y1] = project(till, y); const d = deep * dpr; const r = Math.sign(x1 - x0) * d * 1.6; g.setLineDash([]); g.beginPath(); g.moveTo(x0, y0 - d * 0.45); g.lineTo(x1 - r, y1 - d); g.quadraticCurveTo(x1, y1 - d, x1, y1); g.quadraticCurveTo(x1, y1 + d, x1 - r, y1 + d); g.lineTo(x0, y0 + d * 0.45); g.closePath(); g.fillStyle = fill; g.fill(); if (edge) { g.lineWidth = 1.8 * dpr; g.strokeStyle = edge; g.stroke(); } };
      strip(p.x, end, 10, 'rgba(8, 6, 8, 0.62)', null); strip(p.x, end, 8, `rgba(${glow}, 0.3)`, `rgba(${glow}, 0.95)`); strip(p.x, p.x + (end - p.x) * Math.min(1, k * 1.08), 6.5, `rgba(${glow}, ${(0.5 + k * 0.35).toFixed(2)})`, null);
      const color = k > 0.7 ? bright : `rgb(${glow})`; const [ex, ey] = project(end, y); const way = Math.sign(project(end + p.aim, y)[0] - ex) || 1;
      if (cat) { // the way through the air, and three claws where it comes down
        g.beginPath(); places.forEach(([x, h], n) => g[n ? 'lineTo' : 'moveTo'](...project(x + p.aim * 16, h - 26))); for (const [c, w, dots] of [['rgba(8, 6, 8, 0.7)', 4.4, []], [color, 1.8 + k, [6 * dpr, 5 * dpr]]]) { g.setLineDash(dots); g.lineWidth = w * dpr; g.strokeStyle = c; g.stroke(); }
        const size = (11 + k * 7) * dpr; for (const [c, w] of [['rgba(8, 6, 8, 0.8)', 6], [color, 2.6 + k * 1.2]]) for (let q = 0; q < 3; q += 1) { const x = ex - way * (9 + q * 9) * dpr; line([x + way * size * 0.35, ey - size * 1.9], [x - way * size * 0.35, ey - size * 0.35], c, w); }
      } else if (brute) { // boards that stand up, all along the way
        const [sx] = project(p.x + p.aim * 30, y); const size = (9 + k * 5) * dpr; for (const [c, w] of [['rgba(8, 6, 8, 0.8)', 5.6], [color, 2.4 + k]]) { g.setLineDash([]); g.lineWidth = w * dpr; g.strokeStyle = c; g.beginPath(); for (let q = 1; q < 5; q += 1) { const x = sx + (ex - sx) * (q / 4.4); g.moveTo(x - size * 0.9, ey - size * 0.35); g.lineTo(x, ey - size * (1.15 + k * 0.7)); g.lineTo(x + size * 0.9, ey - size * 0.35); } g.stroke(); }
      } else for (const [c, w] of [['rgba(8, 6, 8, 0.8)', 5.6], [color, 2.4 + k]]) { g.setLineDash([]); g.lineWidth = w * dpr; g.strokeStyle = c; g.beginPath(); for (let q = 0; q < 3; q += 1) { const x = ex - way * (4 + q * 12) * dpr; const size = (8 + k * 3) * dpr; g.moveTo(x - way * size, ey - size * 2.9); g.lineTo(x, ey - size * 1.7); g.lineTo(x - way * size, ey - size * 0.5); } g.stroke(); }
    }
  }

  g.restore();
}
