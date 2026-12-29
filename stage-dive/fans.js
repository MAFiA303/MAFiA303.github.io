// The crowd. Everybody in it comes from Kvlt Following: goths for Saad, mums and the dead for Adam. A line of
// light around them says whose they are, so nobody has to know the faces.

import { sheet, oval } from '../kvlt/draw.js?v=29';
import { LOOK } from '../kvlt/crowd.js?v=29b'; // the same file under a new name: older copies do not lend them out
import { picture, LOOKS } from '../kvlt/goths.js?v=29';
import { TINT } from './fighters.js?v=2';

const WIDE = 72; const TALL = 92; const FEET = 84; const done = new Map();
const SIGNS = [['SAAD', '*'], ['LEFTY', '*'], ['MARRY', 'ME']]; const POSES = ['up', 'bang', 'scream', 'up'];
// who is one of Saad's or Adam's, n which one, up whether they jump or cheer, f one of two pictures, row how far to the front
export function fan(who, n, up, f, row) {
  const key = `${who} ${n % 24} ${up} ${f} ${row}`; let c = done.get(key); if (c) return c; let g; [c, g] = sheet(WIDE, TALL); const [body, b] = sheet(WIDE, TALL);
  if (who === 'saad') { const sign = n % 5 === 1; b.drawImage(picture(n % LOOKS, sign ? 'sign' : up ? 'scream' : POSES[n % 4], f, sign ? SIGNS[(n >> 1) % 3] : null), WIDE / 2 - 32, FEET - 76); } else { b.translate(WIDE / 2, FEET - 34); const kind = n % 3 === 1 ? 'dead' : n % 11 === 5 ? 'tape' : 'mum'; LOOK[kind].body(b, up || f ? 1 : 0, n % 3, TINT.sharkas); LOOK[kind].glow?.(b, f, n % 3, TINT.sharkas); b.setTransform(1, 0, 0, 1, 0, 0); }
  const [shade, k] = sheet(WIDE, TALL); k.drawImage(body, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#07060a'; k.fillRect(0, 0, WIDE, TALL); for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(shade, x, y); // a dark edge, then the light
  k.clearRect(0, 0, WIDE, TALL); k.globalCompositeOperation = 'source-over'; k.drawImage(c, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = TINT[who]; k.fillRect(0, 0, WIDE, TALL); g.clearRect(0, 0, WIDE, TALL); g.globalAlpha = row ? 0.75 : 1; for (const [x, y] of [[-1, 0], [1, 0], [0, -1]]) g.drawImage(shade, x, y); g.globalAlpha = 1;
  const [dark, q] = sheet(WIDE, TALL); q.drawImage(body, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#07060a'; q.fillRect(0, 0, WIDE, TALL); for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(dark, x, y); g.drawImage(body, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = TINT[who]; g.globalAlpha = 0.1; g.fillRect(0, 0, WIDE, TALL); g.fillStyle = '#060809'; g.globalAlpha = row * 0.2; g.fillRect(0, 0, WIDE, TALL); done.set(key, c); return c;
}
export const FAN = { x: WIDE / 2, y: FEET }; export const glowUnder = (g, c, x, y) => { g.fillStyle = c; oval(g, c, x, y, 9, 2); };
