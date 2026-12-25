// Keeps time for the drummer on stage. He is only seen, not heard.
const LETTERS = { k: 'kick', s: 'snare', h: 'hat', c: 'crash' };
let world = { bpm: 112, beat: 'k.h.s.h.' }; let next = 0; let step = 0;

export const setBeat = (w) => { world = w; step = 0; };

// A drum solo is made of these, in any order, each with room to breathe.
const FILLS = ['k.sskss.k.s.kk..', 'ssskssskssskk.c.', 'k.k.sshhsshhk.c.', 'hhsshhsskks.k...', 'k..s..k.sskkc...', 'kskshshskk..k.c.'];
let fill = FILLS[0];
// Called every frame; says which drum the drummer hits now.
export function groove(playing, onHit, solo) {
  const now = performance.now() / 1000;
  if (!playing) { next = 0; return; }
  if (!next || next < now - 0.3) { next = now; step = 0; }
  while (next <= now) {
    if (solo && step % 16 === 0) fill = FILLS[Math.floor(Math.random() * FILLS.length)];
    const name = LETTERS[solo ? fill[step % 16] : world.beat[step % world.beat.length]];
    if (name) onHit(name);
    step += 1; next += solo ? 0.095 : 60 / world.bpm / (world.slow ? 2 : 4);
  }
}
