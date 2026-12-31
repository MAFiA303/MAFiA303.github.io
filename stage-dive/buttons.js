// What is pressed, on keys and on glass, step by step. A weak phone draws, and so hears of its buttons, only some ten times
// a second, while the fight takes sixty steps. So everything that goes down or up is written down with its time, and every
// step of the fight gets what was true at its own moment: two quick taps stay two taps, and only a hold is a hold.

export const STEP = 1 / 60; const CLOSE = 0.002; const MOST = 2; // of one button no more than this many presses wait, for when a match stood still

export function createButtons(bitsOf = () => 0) { // bitsOf: what a key stands for. A finger brings its bits along.
  const real = new Map(); const seen = new Map(); // held right now, and what of it the step in hand knows: keys by their code, fingers by their number
  const line = []; let turned = 0; // what has happened since, in order, and the buttons that have already changed in this step
  const all = (held) => { let b = 0; for (const v of held.values()) b |= v; return b; };
  function note(id, bits, at, soft) { // bits null: let go. soft: a finger that slides or steers, where only the place it is at now counts
    if (bits === null) real.delete(id); else real.set(id, bits);
    line.push({ id, bits, soft, at: Math.max(at, line.at(-1)?.at ?? 0) });
    const waiting = bits && !soft ? line.filter((e) => e.bits & bits && !e.soft) : []; if (waiting.length <= MOST) return;
    for (const old of waiting) {
      const from = line.indexOf(old);
      const to = line.findIndex((e, n) => n > from && e.id === old.id && e.bits === null);
      if (to < 0) continue;
      // Delete the whole discarded gesture (press, any intermediate slides of this finger, and lift) so nothing stays stuck after a stall!
      for (let k = to; k >= from; k -= 1) if (line[k].id === old.id) line.splice(k, 1);
      return;
    } // the oldest whole tap goes, never one that is still held
  }
  return {
    keyDown(code, at = 0) { if (!real.has(code)) note(code, bitsOf(code), at, false); }, // a key that is held says so again and again
    keyUp(code, at = 0) { if (real.has(code)) note(code, null, at, false); },
    tap(id, bits, at = 0) { note(id, bits, at, false); },
    slide(id, bits, at = 0) { note(id, bits, at, true); },
    lift(id, at = 0) { const was = real.has(id); if (was) note(id, null, at, false); return was; },
    has: (id) => real.has(id),
    // Goes on to this moment. No button changes twice within one step, or the fight would never know: the rest waits for the next one.
    look(at = Infinity) {
      while (line.length && line[0].at <= at) {
        const { id, bits, soft } = line[0]; const old = seen.get(id); const before = all(seen); if (bits === null) seen.delete(id); else seen.set(id, bits); const change = before ^ all(seen);
        if (change & turned) { if (old === undefined) seen.delete(id); else seen.set(id, old); return; }
        if (!soft) turned |= change; line.shift();
      }
    },
    looked() { turned = 0; }, // the fight has taken this step. Online it sometimes has to wait, and then the same buttons count again
    get bits() { return all(seen); },
    get glass() { let b = 0; for (const [id, v] of [...real, ...seen]) if (typeof id === 'number') b |= v; for (const e of line) if (typeof e.id === 'number' && !e.soft) b |= e.bits; return b; }, // what should be lit
    clear() { real.clear(); seen.clear(); line.length = 0; turned = 0; },
  };
}

// Sixty steps for every second, however often the screen draws. take(at): one step, and the moment it stands for. The last
// one in a picture takes everything there is, so that a fast screen answers at once.
export function createSteps() {
  let owed = 0; let give = 0; // The pictures of a screen never come at exactly equal times. Just at the turn of a step that would mean none in one picture and two in the next, over and over,
  return (now, dt, take) => { // so whoever gets close to that point is moved a little away from it. The clock itself is not touched.
    owed = Math.min(owed + dt, STEP * 6); while (owed + give > STEP - 1e-6) { owed -= STEP; take(owed + give > STEP - 1e-6 ? now - owed * 1000 : Infinity); }
    if (owed + give < CLOSE) give = CLOSE; else if (owed + give > STEP - CLOSE) give = -CLOSE;
  };
}
