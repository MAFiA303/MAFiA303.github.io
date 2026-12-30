import { PAW_WARN, CANNON_WIND, SCREAM_WIND, STAMPEDE_WIND, HOOK_RANGE, STAMPEDE_RANGE, POUNCE_WIND, POUNCE_RANGE } from './sim.js?v=14';

// Crisp stage-anchored combat telegraphs (windup warnings & aiming lanes).
// Active beams, scream rifts, hooks, and stampede cones render as true 3D volumetric meshes in view3d.js.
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

    // 5. Adi Moose Antler Stampede frost lane + chevron arrows during windup (jumpable!)
    if (id === 'adi' && p.cast) {
      const progress = 1 - p.cast / STAMPEDE_WIND;
      const yMid = p.y - 20;
      const start = project(p.x + p.aim * 22, yMid);
      const end = project(p.x + p.aim * STAMPEDE_RANGE, yMid);
      line(start, end, 'rgba(18, 52, 82, 0.7)', 5.2);
      line(start, end, progress > 0.7 ? '#eef9ff' : '#74d2ff', 2.0 + progress * 1.4, true);
      g.setLineDash([]);
      g.strokeStyle = progress > 0.7 ? '#ffffff' : '#9ee2ff';
      g.lineWidth = 2.2 * dpr;
      for (let k = 1; k <= 3; k += 1) {
        const frac = (k * 0.28 + progress * 0.22) % 0.96;
        const [cx, cy] = project(p.x + p.aim * (22 + (STAMPEDE_RANGE - 22) * frac), yMid);
        const dir = p.aim * (end[0] >= start[0] ? 1 : -1) * p.aim;
        const sgn = end[0] >= start[0] ? 1 : -1;
        const sz = 6.5 * dpr;
        g.beginPath();
        g.moveTo(cx - sgn * sz, cy - sz);
        g.lineTo(cx + sgn * sz * 0.6, cy);
        g.lineTo(cx - sgn * sz, cy + sz);
        g.stroke();
        void dir;
      }
    }

    // 6. Where the street cat is about to land: the way through the air, and three claws at the end of it
    if (id === 'jassmin' && p.cast) {
      const k = 1 - p.cast / POUNCE_WIND; const color = k > 0.7 ? '#fff3df' : '#ff8a6a'; const hop = (q) => project(p.x + p.aim * POUNCE_RANGE * q, p.y - 22 - Math.sin(q * Math.PI) * 38);
      for (const [c, w, dots] of [['rgba(52, 14, 10, 0.72)', 4.6, []], [color, 1.8 + k * 1.2, [6 * dpr, 5 * dpr]]]) { g.setLineDash(dots); g.lineWidth = w * dpr; g.strokeStyle = c; g.beginPath(); for (let q = 0; q <= 16; q += 1) g[q ? 'lineTo' : 'moveTo'](...hop(q / 16)); g.stroke(); }
      const [x, y] = project(p.x + p.aim * POUNCE_RANGE, p.y - 24); const size = (9 + k * 7) * dpr; for (let q = -1; q <= 1; q += 1) line([x + (q * 0.55 + 0.35) * size, y - size], [x + (q * 0.55 - 0.35) * size, y + size], color, 2 + k);
    }
  }

  g.restore();
}
