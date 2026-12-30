// The two fighters, with arms and legs that move. Everybody has a skeleton: a pose says where hips, feet and
// hands go and how the guitar is held, and what is on the screen always moves on from the pose before.
// Heads are the ones from Kvlt Following. They are never mirrored, and nobody plays the wrong way round.

import { rect, line, oval, poly, portrayed, shirtOf, skinOf } from '../kvlt/draw.js?v=29';
import { sheet, stamp, quad, rope } from './brush.js?v=3';
import { BODIES } from '../kvlt/bodies.js?v=29';
import { CAST, JAB, JAB2, BIG, LIFT, AIR, SMASH, RUSH, FIRE, MOVES } from './sim.js?v=3';


const D = '#07060a'; const SIZE = 150; const MID = 75; const BASE = 108; // one fighter's sheet, and where the feet stand in it
export const TINT = { saad: '#35e0c0', sharkas: '#ff9234' };
const WEAR = { saad: { legs: '#2b3046', boots: '#e8e4da', left: true, axe: ['gates', '#d39a26', '#14100a'] }, sharkas: { legs: '#23222c', boots: '#8d92a0', coat: true, axe: ['explorer', '#9a3b22', '#d8a05a'] } };

// A guitar lying down: held at 0,0 by the neck, with its body at the far end.
function paintAxe(id) {
  const [c, g] = sheet(64, 40); g.translate(12, 20); const [shape, paint, trim] = WEAR[id].axe; const at = (pts) => pts.map(([q, r]) => [35 - q * 0.36, r * 0.36]); const o = BODIES[shape];
  line(g, D, -8, 0, 28, 0, 5); line(g, '#5a3a26', -7, 0, 28, 0, 3); for (let i = 0; i < 5; i += 1) rect(g, '#c9ced8', 2 + i * 5, -1, 1, 2);
  rect(g, D, -12, -4, 7, 8); rect(g, paint, -11, -3, 5, 6); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) poly(g, D, at(o).map(([x, y]) => [x + dx, y + dy])); poly(g, paint, at(o)); if (id === 'saad') for (const r of [-7, 7]) { const [a, b] = at([[-24, r * 1.4], [30, r * 1.6]]); line(g, trim, ...a, ...b, 2); } else { const [a, b] = at([[-20, -6], [22, -6]]); line(g, trim, ...a, ...b, 1); }
  for (const q of [-14, 4]) { const [a, b] = at([[q, -9], [q, 9]]); line(g, D, ...a, ...b, 2); } return c;
}
// The head as in Kvlt, cut off below the chin.
function paintHead(id, loud) { const pic = portrayed(id, { face: loud }); const [c, g] = sheet(40, 34); g.drawImage(pic, pic.width / 2 - 20, 0, 40, id === 'saad' ? 30 : 27, 0, 4, 40, id === 'saad' ? 30 : 27); for (const x of [0, id === 'saad' ? 33 : 31]) g.clearRect(x, 24, id === 'saad' ? 7 : 9, 10); return c; }
const art = {}; const artOf = (id) => (art[id] ||= { axe: paintAxe(id), calm: paintHead(id, false), loud: paintHead(id, true) });

const mix = (a, b, k) => a + (b - a) * k; const out = (k) => 1 - (1 - k) ** 3; const clamp = (k) => Math.max(0, Math.min(1, k)); const PI = Math.PI;
// All poses face right: x is forward, y is up when negative, 0,0 is between the feet. `turn` is where the guitar's body points.
const STAND = { hip: [0, -16], lean: 0.04, head: 0, back: [-7, 0], front: [7, 0], grip: [8, -21], turn: -1.05, hand: [13, -26], roll: 0, playing: 0 };
const pose = (o) => ({ ...STAND, ...o });

function wanted(s, i, me) {
  const p = s.p[i]; const id = s.who[i]; const { t } = me; const fast = Math.abs(p.vx); const f = p.face;
  if (s.phase === 'over' || s.phase === 'point') { if (s.won === i && p.ground) return pose({ hip: [0, -16 - Math.abs(Math.sin(t * 7)) * 3], grip: [6, -42], turn: -1.57 + Math.sin(t * 7) * 0.25, hand: [-9, -44], back: [-8, 0], front: [8, 0], loud: 1 }); }
  if (p.carried) return pose({ hip: [0, -10], roll: (p.x < 480 ? -1 : 1) * f * 1.5, back: [-6 + Math.sin(t * 17) * 4, 2], front: [5 - Math.sin(t * 17) * 4, 0], grip: [-12, -26 + Math.sin(t * 13) * 4], turn: 2.4, hand: [14, -30 + Math.cos(t * 15) * 5], loud: 1 });
  if (p.stun) { const k = me.spin; return pose({ hip: [0, -17], lean: -0.35, roll: p.ground ? -0.25 : k, back: [-10, -6 + Math.sin(t * 22) * 3], front: [11, -9 - Math.sin(t * 22) * 3], grip: [-11, -30], turn: -2.6, hand: [13, -34], head: -0.25, loud: 1 }); }
  if (p.root) return pose({ hip: [Math.sin(t * 40) * 1.5, -13], lean: 0.2, back: [-8, 0], front: [8, 0], grip: [11, -24], turn: -0.5 + Math.sin(t * 24) * 0.4, hand: [-9, -14], loud: 1 });
  if (p.move) {
    const m = MOVES[p.move]; const k = CAST[id].pace * (p.quick ? 0.8 : 1); const w = Math.max(1, Math.round(m.wind * k)); const wind = clamp(p.mt / w); const open = clamp((p.mt - w) / Math.min(m.open, 7)); const rest = clamp((p.mt - w - m.open) / Math.max(1, Math.round(m.rest * k))); const back = rest > 0.45 ? out((rest - 0.45) / 0.55) : 0; const swing = (from, to) => (p.mt <= w ? mix(STAND.turn, from, out(wind)) : mix(mix(from, to, out(open)), STAND.turn, back)); const hit = p.mt > w ? out(open) * (1 - back) : 0; const pull = p.mt <= w ? out(wind) : 0; me.snap = p.mt <= w + 8;
    const legs = p.ground ? { back: [-9 - hit * 5, 0], front: [8 + hit * 8, 0] } : { back: [-9, -3], front: [7, -8] };
    if (p.move === JAB) return pose({ ...legs, hip: [hit * 6 - pull * 2, -15], lean: 0.05 + hit * 0.3 - pull * 0.2, grip: [8 + hit * 9 - pull * 6, -24], turn: swing(-2.5, 0.35), loud: 1, smear: open < 1 });
    if (p.move === JAB2) return pose({ ...legs, hip: [hit * 7, -15], lean: 0.2 + hit * 0.12, grip: [9 + hit * 9, -22 - hit * 5], turn: swing(1.5, -0.9), loud: 1, smear: open < 1 });
    if (p.move === BIG) return pose({ ...legs, hip: [hit * 10 - pull * 5, -15 + pull * 2 + hit * 2], lean: -pull * 0.45 + hit * 0.55, grip: [4 + hit * 15 - pull * 9, -34 + hit * 13], turn: swing(-3.6, 0.75), hand: [0, -34], loud: 1, smear: open < 1 });
    if (p.move === LIFT) return pose({ ...legs, hip: [hit * 4, -11 - hit * 8 + pull * 2], lean: 0.35 * (1 - hit) - hit * 0.25, grip: [9 + hit * 3, -12 - hit * 26], turn: p.mt <= w ? mix(-1, 2.3, out(wind)) : mix(mix(2.3, -1.7, out(open)), STAND.turn, back), loud: 1, smear: open < 1 });
    if (p.move === AIR) return pose({ back: [-10, -8], front: [9, -4 - hit * 7], hip: [0, -17], lean: 0.1 + hit * 0.25, roll: hit * 0.35 * (1 - rest), grip: [6 + hit * 9 - pull * 7, -28 + hit * 5], turn: swing(-2.9, 0.9), loud: 1, smear: open < 1 });
    if (p.move === SMASH) return p.mt <= w ? pose({ hip: [0, -18], lean: -0.3, back: [-8, -11], front: [6, -13], grip: [-2, -44], turn: -2.1, hand: [4, -45], loud: 1 }) : p.ground ? pose({ hip: [2, -9], lean: 0.7, back: [-13, 0], front: [11, 0], grip: [15, -13], turn: 0.5, hand: [10, -16], loud: 1 }) : pose({ hip: [0, -20], lean: 0.35, back: [-7, -20], front: [4, -19], grip: [9, -12], turn: 1.45, hand: [6, -18], loud: 1, smear: true });
    if (p.move === RUSH) return pose({ back: [-17, 0], front: [13, 0], hip: [4 + hit * 3, -11], lean: 0.6, grip: [17 + hit * 5, -19], turn: 0, hand: [11, -21], loud: 1, smear: open < 1 });
    if (p.move === FIRE) { const q = p.mt <= w ? wind : 1 - rest; const high = id === 'sharkas'; return pose({ ...(p.ground ? { back: [-9, 0], front: [9, 0] } : { back: [-8, -5], front: [6, -9] }), lean: p.mt <= w ? -0.2 : 0.22 * q, grip: [-6, -18], turn: -2.5, hand: p.mt <= w ? [-9, high ? -40 : -28] : [mix(12, 20, q), high ? -34 : p.way ? -16 : -27], loud: 1 }); }
  }
  if (p.roll) { const k = 1 - p.roll / 21; return pose({ hip: [0, -11], lean: 1.15, head: 0.5, roll: k < 0.86 ? (k / 0.86) * PI * 2 : 0, back: [-4, -5], front: [6, -7], grip: [4, -12], turn: 2.9, hand: [8, -8], trail: 1, low: 1 }); }
  if (p.low) return pose({ hip: [-4, -8], lean: 0.62 + Math.sin(t * 5) * 0.02, head: -0.42, back: [-11, 0], front: [8, 0], grip: [9, -10 + Math.sin(t * 5) * 0.6], turn: -2.75, hand: [14, -9] });
  if (p.dash) return pose({ hip: [3, -11], lean: 0.95, head: -0.5, back: [-19, -2], front: [-10, -1], grip: [-7, -20], turn: 2.95, hand: [17, -19], loud: 1, trail: 1 });
  if (!p.ground) {
    if (p.hang) { const k = p.hang > 26 ? Math.sin(t * 30) * 0.7 : Math.sin(t * 4) * 0.5; return pose({ hip: [-3, -17 + k * 0.5], lean: -0.1, head: -0.12, back: [8, -2 + k], front: [9, -14 + k], grip: [-9, -21], turn: -3.5, hand: [11, -42 + k] }); }
    if (me.flip > 0) return pose({ hip: [0, -20], lean: 0.35, roll: -(1 - me.flip) * PI * 2 + PI * 2, back: [-3, -10], front: [6, -13], grip: [6, -22], turn: 2.6, hand: [7, -14], trail: 1 });
    const v = clamp((p.vy + 5) / 10); const go = clamp(fast / 3.5) * Math.sign(p.vx * f || 1); return pose({ hip: [0, -18], lean: go * 0.16 + (0.5 - v) * 0.1, back: [mix(-9, -11, v), mix(1, -6, v)], front: [mix(7, 9, v), mix(-10, -2, v)], grip: [mix(3, -8, v), mix(-19, -34, v)], turn: mix(-2.5, -2.05, v), hand: [mix(12, 13, v), mix(-19, -37, v)] });
  }
  if (p.solo && fast < 0.6) return pose({ playing: 1, lean: Math.sin(t * 13) * 0.12, head: Math.sin(t * 13) * 0.35, hip: [0, -15 + Math.abs(Math.sin(t * 13)) * 1.5], back: [-9, 0], front: [9, 0], loud: 1 });
  if (fast > 0.5) { // a run, one step for as far as the feet have to go
    const a = me.way; const turning = p.vx * f < -0.4; const foot = (q) => { const x = Math.cos(q) * 13; return [x, -Math.max(0, Math.sin(q)) * 9]; }; if (turning) return pose({ hip: [-3, -13], lean: -0.35, back: [-12, 0], front: [11, 0], grip: [-4, -22], turn: -2.4, hand: [12, -20] }); const go = clamp(fast / 3); return pose({ hip: [1, -15.5 - Math.abs(Math.sin(a)) * 2.6], lean: 0.12 + go * 0.24, head: -0.1, back: foot(a + PI), front: foot(a), grip: [-3 + Math.sin(a) * 2, -23], turn: -2.75 + Math.sin(a) * 0.12, hand: [8 - Math.cos(a) * 9, -20 - Math.abs(Math.cos(a)) * 5] });
  }
  if (me.idle > 1.6 && s.phase !== 'fight') return pose({ playing: 1, hip: [0, -15.5 + Math.sin(t * 5) * 0.6], head: Math.sin(t * 5) * 0.08 });
  return pose({ hip: [0, -15 + Math.sin(t * 5.5) * 0.9], lean: 0.08, back: [-8, 0], front: [8, 0], grip: [8, -21 + Math.sin(t * 5.5) * 0.9], hand: [12, -26 + Math.sin(t * 5.5) * 0.9] });
}

// The joint between two bones of the same length, bent to one side.
function joint(a, b, bone, side) { const dx = b[0] - a[0]; const dy = b[1] - a[1]; const d = Math.max(0.01, Math.hypot(dx, dy)); const h = Math.sqrt(Math.max(0, bone * bone - (d * d) / 4)); return [(a[0] + b[0]) / 2 + (-dy / d) * h * side, (a[1] + b[1]) / 2 + (dx / d) * h * side]; }

export function createFighters() {
  const bodies = [sheet(SIZE, SIZE), sheet(SIZE, SIZE)]; let [body, g] = bodies[0]; const each = [0, 1].map(() => ({ t: 0, now: null, way: 0, spin: 0, flip: 0, idle: 0, squash: 0, white: 0, ghosts: [], tips: [], snap: false }));
  const NUM = ['lean', 'head', 'turn', 'roll', 'playing']; const VEC = ['hip', 'back', 'front', 'grip', 'hand'];
  function blend(me, to, dt) {
    if (!me.now) { me.now = structuredClone(to); return; } const k = 1 - Math.exp(-dt * (me.snap ? 60 : 24)); const n = me.now;
    for (const q of NUM) { let d = to[q] - n[q]; if (q === 'turn') { while (d > PI * 1.6) d -= PI * 2; while (d < -PI * 1.6) d += PI * 2; } n[q] += d * (q === 'roll' ? 1 : k); } for (const q of VEC) for (const j of [0, 1]) n[q][j] += (to[q][j] - n[q][j]) * k; n.loud = to.loud; n.smear = to.smear; n.trail = to.trail; n.low = to.low;
  }
  // Paints one of them on the sheet, facing right or left.
  function paint(id, n, f, t) {
    const a = artOf(id); const w = WEAR[id]; const shirt = shirtOf(id); const skin = skinOf(id); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, SIZE, SIZE); g.imageSmoothingEnabled = false; const mid = n.low ? 12 : 24; g.translate(MID, BASE - mid); g.rotate(n.roll * f); g.translate(0, mid);
    const X = (p) => [p[0] * f, p[1]]; const hip = n.hip; const up = [Math.sin(n.lean), -Math.cos(n.lean)]; const chest = [hip[0] + up[0] * 13, hip[1] + up[1] * 13]; const neck = [hip[0] + up[0] * 16, hip[1] + up[1] * 16];
    const limb = (from, to, bone, side, c, end, far) => { const m = joint(from, to, bone, side); const [p, q, r] = [from, m, to].map(X); for (const [col, wide] of [[D, 6], [c, 4]]) { rope(g, col, ...p, ...q, wide); rope(g, col, ...q, ...r, wide); rect(g, col, q[0] - wide / 2, q[1] - wide / 2, wide, wide); } if (far) { g.globalAlpha = 0.35; rope(g, D, ...p, ...q, 4); rope(g, D, ...q, ...r, 4); g.globalAlpha = 1; } end(r); };
    const boot = ([x, y]) => { rect(g, D, x - (f > 0 ? 3 : 5), y - 4, 9, 5); rect(g, '#3a3530', x - (f > 0 ? 2 : 4), y - 3, 7, 3); rect(g, w.boots, x - (f > 0 ? 2 : 4), y, 7, 1); }; const fist = ([x, y]) => { rect(g, D, x - 3, y - 3, 6, 6); rect(g, skin, x - 2, y - 2, 4, 4); };
    const shoulder = (d) => [chest[0] + d, chest[1] + 1]; const playing = n.playing > 0.5; const axe = () => { const [x, y] = X(n.grip); g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(f, 1); g.rotate(n.turn); g.drawImage(a.axe, -12, -20); g.restore(); };
    const behind = !playing && Math.abs(((n.turn % (PI * 2)) + PI * 2) % (PI * 2) - PI) < 0.95; // over the shoulder
    limb([hip[0] - 3, hip[1]], n.back, 9, -1, w.legs, boot, true); if (!playing) limb(shoulder(-4), behind ? n.grip : n.hand, 9, 1, shirt, fist, true); if (behind) axe();
    const [bx, by] = X(hip); const [cx, cy] = X(chest); for (const [c, wide, low] of [[D, 9, 2], [shirt, 7, 1]]) quad(g, c, [[cx - wide, cy - 3 - (low - 1)], [cx + wide, cy - 3 - (low - 1)], [bx + wide - 1, by + low + 1], [bx - wide + 1, by + low + 1]]);
    if (w.coat) { line(g, '#6b6f7c', cx, cy - 1, bx, by, 1); for (const d of [-1, 1]) for (let k = 0; k < 3; k += 1) rect(g, '#c9ced8', cx + d * (2 + k * 2) - (d < 0 ? 0 : 0), cy + 2, 1, 4); rect(g, '#8d92a0', bx - 6, by, 13, 2); poly(g, D, [[bx - 9, by + 1], [bx + 9, by + 1], [bx + 10, by + 9], [bx + 2, by + 5], [bx - 2, by + 5], [bx - 10, by + 9]]); poly(g, shirt, [[bx - 8, by + 2], [bx + 8, by + 2], [bx + 8, by + 7], [bx + 2, by + 4], [bx - 2, by + 4], [bx - 8, by + 7]]); } else { rect(g, '#c9ced8', cx - 2, cy - 1, 1, 3); rect(g, '#c9ced8', cx + 1, cy - 1, 1, 3); rect(g, '#fff', cx - 1, cy + 2, 2, 2); rect(g, '#12805a', bx - 6, by, 13, 1); }
    limb([hip[0] + 3, hip[1]], n.front, 9, -1, w.legs, boot, false);
    const [nx, ny] = X(neck); g.save(); g.translate(Math.round(nx + f), Math.round(ny + 1)); g.rotate((n.lean * 0.45 + n.head) * f); g.drawImage(n.loud ? a.loud : a.calm, -20, -32); g.restore();
    if (playing) { // seen from the front, Saad's neck points left and Adam's right
      const d = w.left ? 1 : -1; g.save(); g.translate(Math.round(cx) - d * 15, Math.round(cy) + 1); g.scale(d, 1); g.rotate(0.42); g.drawImage(a.axe, -12, -20); g.restore(); const strum = Math.sin(t * 24) * 3; for (const [from, to] of [[[cx - d * 6, cy], [cx - d * 13, cy + 2]], [[cx + d * 6, cy], [cx + d * 9, cy + 11 + strum]]]) { rope(g, D, ...from, ...to, 6); rope(g, shirt, ...from, ...to, 4); fist(to); }
    } else { if (!behind) axe(); limb(shoulder(4), behind ? n.hand : n.grip, 9, 1, shirt, fist, false); }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  return {
    event(what, i, k) { const me = each[i]; if (!me) return; if (what === 'flip') me.flip = 1; if (what === 'jump' || what === 'throw') { me.squash = -0.28; me.flip = what === 'throw' ? 1 : 0; } if (what === 'land') me.squash = 0.14 + k * 0.09; if (what === 'hurt') { me.white = 0.07; me.squash = 0.2; me.spin = 0; } if (what === 'grab') me.white = 0.05; },
    clear() { for (const me of each) Object.assign(me, { now: null, flip: 0, squash: 0, white: 0, ghosts: [], tips: [] }); },
    // Draws one of them onto the stage. `frozen` is the moment in which a hit lands.
    draw(to, s, i, dt, still) {
      const p = s.p[i]; const id = s.who[i]; const me = each[i]; const live = s.stop ? 0 : dt; me.t += live; me.way += Math.abs(p.vx) * live * 60 * 0.105; me.flip = Math.max(0, me.flip - live * 2.9); me.idle = Math.abs(p.vx) < 0.3 && !p.move ? me.idle + dt : 0; me.squash *= Math.exp(-dt * 13); me.white = Math.max(0, me.white - dt); if (p.stun && !p.ground) me.spin -= live * (4 + Math.min(9, Math.hypot(p.vx, p.vy)) * 0.9) * Math.sign(p.vx * p.face || -1) * -1; me.snap = false;
      blend(me, wanted(s, i, me), live || 0.001); const n = me.now; const f = p.face; if (to.figure) { body = to.figure(i); g = body; } else [body, g] = bodies[i]; paint(id, n, f, me.t); body.print?.(); const x = Math.round(p.x); const y = Math.round(p.y) + (p.carried ? 8 : -5); const sy = 1 - me.squash; const sx = 1 + me.squash * 0.75; const shaking = s.stop && p.stun ? (s.stop % 2 ? 2 : -2) : 0;
      const spot = (dx = 0, dy = 0) => [x + shaking + dx - MID * sx, y + dy - BASE * sy, SIZE * sx, SIZE * sy]; to.imageSmoothingEnabled = false;
      // The way the guitar has gone
      const reach = 46; const tip = [n.grip[0] * f + Math.cos(n.turn) * reach * f, n.grip[1] + Math.sin(n.turn) * reach]; const near = [n.grip[0] * f + Math.cos(n.turn) * 16 * f, n.grip[1] + Math.sin(n.turn) * 16]; if (n.smear) me.tips.push([x + tip[0], y + tip[1], x + near[0], y + near[1]]); else me.tips.shift(); if (me.tips.length > 8) me.tips.shift(); if (n.smear !== me.was) { me.tips.length = 0; me.was = n.smear; }
      if ((n.trail || p.quick || p.solo && id === 'saad') && live && !still && (me.beat = (me.beat || 0) + 1) % 4 === 0) { me.turn = ((me.turn || 0) + 1) % 5; const o = {}; if (to.ghost) { o.c = to.ghost(i * 5 + me.turn); body.print(o.c); } else { o.c = sheet(SIZE, SIZE)[0]; o.c.getContext('2d').drawImage(body, 0, 0); } me.ghosts.push(Object.assign(o, { x, y, left: 0.24 })); } me.ghosts = me.ghosts.filter((o) => { o.left -= dt; to.globalAlpha = Math.max(0, o.left * 1.7); if (o.left > 0) stamp(to, o.c, o.x - MID, o.y - BASE, SIZE, SIZE, TINT[id]); return o.left > 0; }); to.globalAlpha = 1;
      if (me.tips.length > 1) for (let k = 1; k < me.tips.length; k += 1) { const [a, b] = [me.tips[k - 1], me.tips[k]]; to.globalAlpha = (k / me.tips.length) * 0.75; for (const [c, q] of [[TINT[id], 0], ['#ffffff', 0.55]]) quad(to, c, [[a[0], a[1]], [b[0], b[1]], [mix(b[2], b[0], q), mix(b[3], b[1], q)], [mix(a[2], a[0], q), mix(a[3], a[1], q)]]); to.globalAlpha = 1; }
      to.globalAlpha = 0.8; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) stamp(to, body, ...spot(dx, dy), p.heavy ? '#ff4a3a' : TINT[id]); to.globalAlpha = p.safe > 4 && !p.stun && p.safe % 4 < 2 ? 0.55 : 1; to.drawImage(body, ...spot()); to.globalAlpha = 1; if (me.white > 0) { to.globalAlpha = 0.6; stamp(to, body, ...spot(), '#ffffff'); to.globalAlpha = 1; }
    },
  };
}
