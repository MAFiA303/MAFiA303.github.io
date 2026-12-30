// What is pressed, on keys and on glass. A weak phone draws, and so looks at its buttons, only some ten times a second, and
// a short tap can begin and end between two looks. So every tap is kept until the game has used it.

export function createButtons(sides) { // sides: the bits for left and right
  const keys = new Set(); const fingers = new Map(); // held right now
  const keyTaps = new Set(); let taps = 0; // pressed since the game last looked, let go or not
  const sum = (codes, map) => { let b = 0; for (const c of codes) b |= map[c] || 0; return b; };
  const both = (held, tapped) => held | (held & sides ? tapped & ~sides : tapped); // the side that is still held wins
  return {
    keyDown(code) { if (!keys.has(code)) keyTaps.add(code); keys.add(code); },
    keyUp(code) { keys.delete(code); },
    tap(id, bits) { fingers.set(id, bits); taps |= bits; }, // a finger comes down on a button
    slide(id, bits) { fingers.set(id, bits); }, // it moves on, or steers: only where it is now counts
    lift: (id) => fingers.delete(id),
    has: (id) => fingers.has(id),
    keys: (map) => both(sum(keys, map), sum(keyTaps, map)),
    get glass() { let b = 0; for (const f of fingers.values()) b |= f; return both(b, taps); },
    looked() { const lit = taps !== 0; keyTaps.clear(); taps = 0; return lit; }, // says whether a tap on the glass was waiting
    clear() { keys.clear(); fingers.clear(); keyTaps.clear(); taps = 0; },
  };
}
