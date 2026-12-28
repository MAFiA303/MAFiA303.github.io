// One riff for every band, written for this game in the manner of that band. None of them is from a record.

// `root` is the lowest string as a MIDI note, `bpm` the speed and `div` how many steps a beat has.
// Each word is one step: how it is played, then how many half steps above the lowest string.
//   x palm on the strings   c open chord   d slow fuzz   e slow fuzz with a sour note in it
//   s lead   h two leads in harmony   w a lead that swoops   o clean   l a wall of open strings   . let it ring
// `start` is only heard on arrival, `loop` goes round while you pick through a solo.
const RIFFS = {
  // Two fingers, one amp, no plan.
  garage: { root: 40, bpm: 112, div: 2, vol: 0.9, loop: 'c0 . c0 c5 . c3 . . c0 . c0 c7 . c5 c3 .' },
  // One string, picked as fast as snow falls.
  immortal: { root: 45, bpm: 178, div: 4, vol: 1.1, loop: `${'c0+s12 '}${'s12 '.repeat(7)}${'s15 '.repeat(8)}${'c-4+s11 '}${'s11 '.repeat(7)}${'s12 '.repeat(8)}${'c-5+s14 '}${'s14 '.repeat(7)}${'s11 '.repeat(8)}` },
  // Slow, low and in no hurry to forgive.
  orphic: { root: 40, bpm: 58, div: 2, vol: 0.95, loop: 'd0 . . d0 d3 . d1 .' },
  // Two guitars in harmony, dressed for a funeral.
  a7x: { scale: [0, 2, 3, 5, 7, 8, 11], root: 38, bpm: 132, div: 4, vol: 0.95, loop: 'c0+h12 h15 h19 h15 h20 h19 h15 h12 c-5+h11 h14 h20 h14 h19 h15 h14 h11 x0 x0 h12 x0 x0 h14 x0 h15 c0+h12 . . . c-5+h11 . . .' },
  // Seven, then seven, then a polka.
  btbam: { root: 37, bpm: 148, div: 4, vol: 0.88, loop: 'x0+o24 o31 o36 o38 o36 o31 o26 x3+o27 o34 o39 o43 o39 o34 o29 x0 . o24+o28+o31 . x7 . o24+o28+o31 . x0 . o26+o29+o31 . x7 . c0 .' },
  // Count it. Go on.
  meshuggah: { root: 30, bpm: 116, div: 4, vol: 1.15, loop: 'x0 x0 . x0 . . x0 x0 . x0 . x0 x0 . x1 . x0 . x0 x0 . . x0 . x0 x0 . x0 . c0 . w29' },
  // Pairs of chords, a half step apart, crawling like a spider.
  megadeth: { root: 40, bpm: 170, div: 4, vol: 0.36, loop: 'x0 x0 c8 c7 x0 x0 c5 c4 x0 x0 c8 c7 x0 c3 c2 . x0 x0 c8 c7 x0 x0 c5 c4 c2 . c3 . c1 . x0 x0' },
  // A gallop underneath and two guitars singing on top.
  maiden: { root: 40, bpm: 156, div: 4, vol: 0.88, loop: 'x0+h19 . x0 x0 x0+h17 . x0 x0 x0+h15 . x0 x0 x0+h17 . x0 x0 x-4+h15 . x-4 x-4 x-4+h14 . x-4 x-4 x-2+h12 . x-2 x-2 x-2+h14 . x-2 x-2' },
  // Someone walks up the stairs in the dark. Then he kicks the door in.
  metallica: { root: 40, bpm: 122, div: 4, vol: 0.76, loud: 1.9, start: 'o0 . o12 . o19 . o13 . o12 . o7 . o13 . o12 .', loop: 'x0 x0 . x0 c1 . c0 . x0 x0 . x0 c7 . c6 . x0 x0 . x0 c1 . c0 . x0 x0 c10 . c8 . c7 .' },
  // Heavy enough to lean on.
  sabbath: { root: 37, bpm: 66, div: 2, vol: 0.92, loop: 'd0 . . d-2 d0 . d6 d5' },
  // Machines, and a whale answering.
  gojira: { root: 38, bpm: 106, div: 4, vol: 1.28, loop: 'x0 . x0 x0 . x0 . x0 x0 . w24 . . . . . x0 . x0 x0 . x0 . x0 x3 . x1 . w22 . . .' },
  // A door the size of a church, a long silence, something crawling. And then candlelight.
  opeth: { root: 38, bpm: 63, div: 4, vol: 0.9, loud: 1.55, start: 'e0 . . . . . e0 . e3 . e2 . e-1 . . . o24 o27 o31 o38 o36 o31 o27 o26', loop: 'e0 . . . . . e0 . e3 . e2 . e-1 . . . e0 . . . . . e6 . e5 . e2 . e1 . . .', quiet: 'o24 o31 o27 o36 o38 o31 o27 o31 o23 o31 o26 o35 o38 o31 o26 o29' },
  // Every string open and everybody invited.
  devin: { root: 36, bpm: 88, div: 2, vol: 1.95, loop: 'l0 . . l0 l5 . . . l-3 . . l-3 l7 . . .' },
  // Practised since breakfast, in an uneven number.
  dream: { root: 35, bpm: 136, div: 4, vol: 1.2, loop: 'x0 x0 s27 x0 x0 s26 x0 x0 s24 x0 s22 s23 . x0 x0 x0 s27 x0 x0 s31 s29 s24 s26 s27 s29 s31 s32 s35 s36 s35 s32 s31 s29 s27 s26 s23' },
  // The octopus has eight arms and knows eight chords.
  mafium: { root: 38, bpm: 138, div: 4, vol: 0.9, loop: 'c0+s24 . s19 s22 s24 . s26 s27 c-4+s24 . s15 s20 s24 . s22 s20 c-2+s22 . s17 s22 s26 . s24 s22 c0+s19 . x0 x0 c1 . c0 .' },
  // The devil’s own interval, at full speed.
  doomsday: { root: 36, bpm: 176, div: 4, vol: 0.45, loop: 'c0 x0 x0 x0 c6 x0 x0 x0 c7 x0 c6 x0 c1 . c0 . c0 x0 x0 x0 c6 x0 x0 x0 c8 x0 c7 x0 c6 . c0 .' },
  // For the guests from Orphic: Clem’s slow climb, and what Bursheh plays under it.
  clem: { root: 52, bpm: 74, div: 4, vol: 1.18, loop: 'o0 o7 o12 o15 o14 o7 o12 o19 o20 o12 o15 o24 o22 o15 o19 o14' },
  bursheh: { root: 40, bpm: 74, div: 4, vol: 1.3, loop: 'b0 . . b0 . b7 . . b3 . b5 . b1 . . . b0 . . b0 . b12 . b10 b8 . b7 . b3 . b1 .' },
};
const parse = (words) => words.trim().split(/\s+/).map((w) => (w === '.' ? [] : w.split('+').map((x) => [x[0], Number(x.slice(1))])));
for (const r of Object.values(RIFFS)) { r.sec = 60 / r.bpm / r.div; for (const k of ['start', 'loop', 'quiet']) if (r[k]) r[k] = parse(r[k]); }

// The third above a note, in plain minor unless the riff says otherwise.
const third = (n, scale = [0, 2, 3, 5, 7, 8, 10]) => { const i = scale.indexOf(((n % 12) + 12) % 12); return i < 0 ? n + 3 : n + ((scale[(i + 2) % 7] - scale[i] + 12) % 12); };
// m is the note itself, n how far it is above the lowest string, v how loud this riff is.
const HOW = {
  x: (r, m, at, v) => r.chug(m, { at, gain: 0.85 * v }), c: (r, m, at, v) => r.chord(m, { at, gain: 0.36 * v, ring: 1.1 }),
  d: (r, m, at, v) => r.doom(m, { at, gain: 0.46 * v, ring: 2.8, five: true, slide: 1 }), e: (r, m, at, v) => r.doom(m, { at, gain: 0.44 * v, ring: 2.8, sour: true, slide: 1 }),
  s: (r, m, at, v) => r.sing(m, { at, gain: 0.1 * v, ring: 0.7, pan: -0.12 }), h: (r, m, at, v, n, riff) => { r.sing(m, { at, gain: 0.085 * v, ring: 0.8, pan: -0.35 }); r.sing(m - n + third(n, riff.scale), { at, gain: 0.075 * v, ring: 0.8, pan: 0.35 }); },
  w: (r, m, at, v) => r.sing(m, { at, gain: 0.11 * v, ring: 1.6, slide: -9, glide: 0.5 }), o: (r, m, at, v) => r.note(m, { at, gain: 0.36 * v, ring: 2.6, soft: 0.16, pan: ((m % 5) - 2) * 0.12 }),
  l: (r, m, at, v) => [0, 7, 12, 19, 24, 28].forEach((n, i) => r.layer(m + n, { at: at + i * 0.014, gain: 0.2 * v })),
  b: (r, m, at, v) => { r.note(m, { at, gain: 0.5 * v, ring: 1.5, soft: 0.34 }); r.pluck(m + 12, { at, gain: 0.13 * v, ring: 0.8, soft: 0.3 }); },
};
// The picked parts are softer by nature, so they get a little more.
export const step = (r, riff, notes, at) => { for (const [how, n] of notes) HOW[how](r, riff.root + n, at, how === 'o' && riff.loud ? riff.vol * riff.loud : riff.vol, n, riff); };
export const riffOf = (id) => RIFFS[id];
export const RIFF_NAMES = Object.keys(RIFFS);
