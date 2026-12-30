// Keeps two devices in the same fight. Each one plays on at once with a guess about the other's buttons (the
// ones that were down last) and, when the real ones arrive and were different, goes back and plays it again.

import { step, copy, sum } from './sim.js?v=14';

const LATE = 2; // own buttons count two steps later, which hides most of the way there
const AHEAD = 9; // how many steps to play on guesses before waiting
const KEEP = 256;

export function createDuel({ state, me, send, say = () => {} }) {
  let s = state; let t = 0; let have = LATE - 1; let theirs = LATE - 1; let back = -1; let gap = 0; let hold = 0; let theirLead = 0; let off = 0; let told = 0;
  const buttons = [new Uint16Array(KEEP), new Uint16Array(KEEP)]; const guess = new Uint16Array(KEEP); const past = new Array(KEEP); const heard = new Map(); const sums = new Map(); const sent = [];
  const you = 1 - me; const real = (i, at) => buttons[i][at % KEEP];
  // Sounds and sparks of a step are given out once, however often the step is played.
  const tell = (at) => (what, who, x, y, n) => { const key = `${at} ${what} ${who}`; if (heard.has(key) && what !== 'fan') return; heard.set(key, at); say(what, who, x, y, n); };
  function play() {
    past[t % KEEP] = copy(s); const b = [0, 0]; b[me] = real(me, t); b[you] = t <= have ? real(you, t) : real(you, have); guess[t % KEEP] = b[you]; step(s, b, tell(t)); t += 1;
  }
  function correct() { if (back < 0) return; const to = t; s = copy(past[back % KEEP]); t = back; back = -1; while (t < to) play(); }
  function post(extra) {
    const from = theirs + 1; const list = []; for (let at = from; at < t + LATE && list.length < 60; at += 1) list.push(real(me, at));
    send({ t, lead: Math.round(gap * 10) / 10, have, from, list, sums: sent.slice(-2), ...extra });
  }
  return {
    get state() { return s; }, get step() { return t; }, get waiting() { return t - have > AHEAD; }, get off() { return off; }, get behind() { return t - 1 - have; },
    // One sixtieth of a second. Says whether the fight moved on.
    tick(mine) {
      if (t - have > AHEAD) { post(); correct(); return false; }
      if (hold > 0) { hold -= 1; if (hold % 8 === 0) { gap -= 1; theirLead += 1; post(); return false; } } // the one who is ahead slows down a little
      buttons[me][(t + LATE) % KEEP] = mine; correct(); play(); post();
      // Steps that both have for certain are compared once a second.
      const sure = Math.min(t - 1, have); const at = sure - (sure % 60); if (at > 0 && !sums.has(at) && past[at % KEEP]?.t === at) { sums.set(at, sum(past[at % KEEP])); sent.push([at, sums.get(at)]); if (sent.length > 8) sent.shift(); for (const k of sums.keys()) if (k < at - 600) sums.delete(k); }
      if (t % 120 === 0) for (const [k, when] of heard) if (when < t - 60) heard.delete(k);
      return true;
    },
    again: post,
    hear(m) {
      theirs = Math.max(theirs, m.have);
      m.list.forEach((b, i) => { const at = m.from + i; if (at !== have + 1) return; buttons[you][at % KEEP] = b; have = at; if (at < t && guess[at % KEEP] !== b && (back < 0 || at < back)) back = at; });
      const lead = t - m.t; gap += (lead - gap) * 0.08; theirLead = m.lead; const ahead = (gap - theirLead) / 2; if (ahead > 0.8 && hold <= 0) hold = Math.min(40, Math.ceil(ahead) * 8);
      // Should they ever disagree, player 0 is right.
      for (const [at, h] of m.sums || []) if (sums.has(at) && sums.get(at) !== h && t > told) { off += 1; told = t + 30; if (me === 0 && past[at % KEEP]?.t === at) post({ truth: pack(past[at % KEEP]) }); }
      if (m.truth && me === 1 && m.truth.t > t - KEEP + 20 && m.truth.t <= t) { const at = m.truth.t; const right = unpack(m.truth); past[at % KEEP] = right; back = back < 0 ? at : Math.min(back, at); if (back < at) back = at; for (const k of sums.keys()) if (k >= at) sums.delete(k); sent.length = 0; }
    },
    // For tests only.
    break() { s.p[0].x += 3; },
  };
}
const pack = (s) => ({ ...s, fans: [...s.fans] }); const unpack = (s) => ({ ...copy({ ...s, fans: Uint8Array.from(s.fans) }) });
