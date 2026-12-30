// Prices, income, bands, heroes and saves. No page code in here, so the
// numbers can also be run from Node.

export const SAVE_KEY = 'kvlt-following';
export const BACKUP_KEY = 'kvlt-following-backup';
const BIGGEST = 1e300;
const table = (list) => Object.fromEntries(list.map((x) => [x.id, x]));

/* ---------- Crew: bought by the dozen, earns fans every second ---------- */

export const CREW = [
  { id: 'mum', name: 'Your Mum', cost: 15, ups: 0.3, say: 'Streams the demo on *three devices* and *skips the screaming*.' },
  { id: 'tape', name: 'Demo Tape', cost: 110, ups: 1.8, say: 'Recorded in a *forest*. The forest wants *a remix*.' },
  { id: 'list', name: 'Spotify Playlist', cost: 950, ups: 10, say: 'Pays *€0.003* per *soul*.' },
  { id: 'merch', name: 'Merch Table', cost: 8.5e3, ups: 52, say: 'A *T-shirt company* with a *noise problem*.' },
  { id: 'van', name: 'Tour Van', cost: 110e3, ups: 290, say: 'Smells like *2006*. Nobody knows *which part*.' },
  { id: 'qc', name: 'Quad Cortex', cost: 2e6, ups: 1700, say: '*2,000* captures. You use *one*.' },
  { id: 'studio', name: 'Studio', cost: 38e6, ups: 10e3, say: '*Day 11* of the *snare sound*.' },
  { id: 'label', name: 'Record Label', cost: 900e6, ups: 62e3, say: 'Owns your *songs*, your *name* and *the van*.' },
  { id: 'fest', name: 'Festival', cost: 22e9, ups: 400e3, say: '*80,000 people* in a field of *mud*. Happiest day of their lives.' },
  { id: 'tour', name: 'World Tour', cost: 600e9, ups: 2.8e6, say: '“HELLO, *[CITY NAME]*!”' },
  { id: 'choir', name: 'Orchestra', cost: 18e12, ups: 20e6, say: 'Every band gets *one album* of this.' },
  { id: 'volcano', name: 'Volcano Venue', cost: 550e12, ups: 155e6, say: '*Pyro* is included. The *exits* are extra.' },
  { id: 'moon', name: 'Moon Gig', cost: 18e15, ups: 1.3e9, say: 'Sound *can’t travel* here. The *complaints* can.' },
  { id: 'hole', name: 'Black Hole Amp', cost: 700e15, ups: 12e9, say: 'The *heaviest tone* in *physics*.' },
  { id: 'viking', name: 'Valhalla Residency', cost: 28e18, ups: 110e9, say: 'The crowd *dies* every night and is back by *breakfast*.' },
  { id: 'dino', name: 'Time Machine', cost: 1.1e21, ups: 1.05e12, say: 'You headlined the *Jurassic*. The reviews were *roars*.' },
  { id: 'kraken', name: 'The Kraken', cost: 45e21, ups: 10e12, say: '*Eight arms*. The drummer has started *practising*.' },
];
export const MATE = table(CREW);

/* ---------- Bands: the slow climb. Counts every fan ever won, so it never drops. ---------- */

export const BANDS = [
  { id: 'garage', name: 'Your Garage', at: 0, say: 'A *string*, a *bulb* and an *angry neighbour*.' },
  { id: 'immortal', name: 'Immortal', at: 8e3, say: 'It is *winter* now. It will *stay* winter.' },
  { id: 'orphic', name: 'Orphic', at: 300e3, say: 'May the *Lantern* guide you always!' },
  { id: 'a7x', name: 'Avenged Sevenfold', at: 15e6, say: 'So many *bats*. None of them *pay rent*.' },
  { id: 'btbam', name: 'Between the Buried and Me', at: 1e9, say: '*Eleven genres* before the *first chorus*.' },
  { id: 'meshuggah', name: 'Meshuggah', at: 40e9, say: 'Everyone *nods*. No two people *at the same time*.' },
  { id: 'megadeth', name: 'Megadeth', at: 400e9, say: 'Faster. No, *faster*. *Dave* is watching.' },
  { id: 'maiden', name: 'Iron Maiden', at: 6e12, say: 'The band has a *plane*. The *singer* flies it.' },
  { id: 'metallica', name: 'Metallica', at: 150e12, say: 'Everyone’s *first metal shirt*.' },
  { id: 'sabbath', name: 'Black Sabbath', at: 5e15, say: 'This is where *all of it* started. Hats off.' },
  { id: 'gojira', name: 'Gojira', at: 150e15, say: 'The *whales* are here. They know *every word*.' },
  { id: 'opeth', name: 'Opeth', at: 40e18, say: 'Half *growling*, half *candlelight*.' },
  { id: 'devin', name: 'Devin Townsend', at: 4e21, say: 'The *loudest hug* in the world.' },
  { id: 'dream', name: 'Dream Theater', at: 200e21, say: 'Tonight’s *short song* is *24 minutes*.' },
  { id: 'mafium', name: 'mafium', at: 1e30, say: 'Opening act: *Dream Theater*. They started *yesterday*.' },
];
export const BAND = table(BANDS);
// `top` is how many bands have been reached, so nobody falls back when the numbers above are changed
// later. Whoever met a band when the order was another one still has its stage.
export const metBand = (s, i) => i <= rankOf(s) || s.trophies.includes(`band-${BANDS[i].id}`);
export function rankOf(s) {
  let i = s.top;
  while (i + 1 < BANDS.length && s.all >= BANDS[i + 1].at) i += 1;
  return i;
}

// How near the next band is, from 0 to 1. Crowds multiply, so every tenfold
// fills the same amount: a straight count would sit still after a break-up.
// `low` is where the bar starts for somebody who was already here when it took fewer fans.
export function bandProgress(s) {
  const r = rankOf(s); if (!BANDS[r + 1]) return 1;
  const before = s.all - s.run; const need = BANDS[r + 1].at - before; const from = Math.max(Math.min(10, need / 2), Math.min(BANDS[r].at, s.low || Infinity) - before);
  return Math.min(1, Math.max(0, Math.log(Math.max(s.run, from) / from) / Math.log(need / from)));
}

/* ---------- Guitar heroes: hired once, then they solo on demand ---------- */

// Each one is worth more than the one before, except Saad: he comes first, and only Petrucci,
// who comes last, beats him. The guests below stand between Saad and Devin.
// `horns` unlocks a hero for good. `fee` is the fans the first upgrade costs.
// {n} in `does` starts at `base` and grows by `step` with every upgrade in `ups`;
// `gain` says the same thing shorter, for the upgrade itself.
export const HEROES = [
  { id: 'saad', name: 'Saad MAFiA', horns: 10, fee: 60e3, power: 'Too fast for doom', does: 'The band plays one note, Saad {n}. ×{n} and climbing', gain: '×{n} and climbing', base: 19, step: 8, last: 16, wait: 180, home: ['garage', 'btbam', 'orphic', 'dream', 'sabbath'], say: 'Orphic’s *lefty*. Fast prog in a *doom band*. The doom is *coping*.',
    ups: ['Click track, ignored', 'Triplets in the quiet bit', 'Time signature with a decimal', 'A second left hand', 'Finishes before the song starts', 'The green half plays in 7/8', 'The doom asks for a break', 'Plays tomorrow’s solo today'] },
  { id: 'sharkas', name: 'Adam', horns: 25, fee: 150e3, power: 'Follow the Lantern', does: 'Every pick wakes the dead. Everything up to ×{n}', gain: 'up to ×{n}', base: 8, step: 3, last: 16, wait: 240, home: ['orphic', 'immortal', 'opeth', 'maiden', 'sabbath'], say: 'Fronts Orphic. The *sharkas hat* has its own *backstage pass*.',
    ups: ['Brighter lantern', 'Taller hat', 'The cats sing backing', 'A hat for the hat', 'Lantern visible from space', 'A growl with its own basement', 'The hat gets a solo', 'The dead buy merch'] },
  { id: 'mikael', name: 'Mikael Åkerfeldt', horns: 60, fee: 1.2e6, power: 'The quiet part', does: '6 seconds of hush, then ×{n}', gain: '×{n}', base: 10, step: 4, last: 18, wait: 260, home: ['immortal', 'devin', 'opeth', 'a7x'], say: 'Tells one *very dry joke*, then growls like *a bear*.',
    ups: ['Quieter quiet part', 'Candle budget', 'Drier joke', 'The bear takes notes', 'The quiet part gets a quiet part', 'Joke so dry it needs watering', 'Two bears', 'The candles growl back'] },
  { id: 'james', name: 'James Hetfield', horns: 120, fee: 450e6, power: 'Downpicks only', does: 'Every pick hits {n}× harder. Hold to machine-gun', gain: '{n}× harder', base: 12, step: 4, last: 15, wait: 190, home: ['garage', 'gojira', 'megadeth', 'a7x', 'metallica'], say: 'He considered an *upstroke* once and felt *unwell*.',
    ups: ['Thicker pick', 'Upstroke detector', 'Wrist of iron', 'Extra YEAH', 'Right arm gets its own van', 'A YEAH for the YEAH', 'Left arm asks for a raise', 'Downpicks go through the floor'] },
  { id: 'devin', name: 'Devin Townsend', horns: 200, fee: 7.5e9, power: 'Wall of sound', does: 'Adds a layer every second, up to ×{n}', gain: '×{n}', base: 16, step: 6, last: 20, wait: 250, home: ['devin', 'meshuggah', 'gojira', 'metallica'], say: 'It’s only *340 guitar tracks* and *one coffee*.',
    ups: ['Second coffee', '400 more guitar tracks', 'Choir of Devins', 'Third coffee', 'The wall gets a balcony', 'Coffee gets its own coffee', 'The wall gets a wall', 'Everyone alive sings along'] },
  { id: 'john', name: 'John Petrucci', horns: 300, fee: 1.2e12, power: 'Inhuman picking', does: 'Everything ×{n}, from the first note to the last', gain: '×{n}', base: 30, step: 10, last: 14, wait: 240, home: ['btbam', 'meshuggah', 'dream', 'megadeth', 'maiden'], say: 'Warm-up: *6 hours*. Beard: *load-bearing*.',
    ups: ['Warm-up: 7 hours', 'Metronome asks him to slow down', 'Beard reaches the fretboard', 'Eighth string, for balance', 'Warm-up: 25 hours', 'Beard learns sweep picking', 'Notes land before the pick does', 'Warm-up: Monday to Friday'] },
];
export const HERO = table(HEROES);
// The rest of Orphic. Nobody can hire them: they come with a golden pick and bring their own
// stage, so they are always at home. Every band you reach makes them stronger.
export const GUESTS = [
  { id: 'clem', name: 'Clem', power: 'One long note', last: 15 },
  { id: 'bursheh', name: 'Bursheh', power: 'Bass and second voice', last: 15 },
  { id: 'qais', name: 'Qais', power: 'The drummer, out front', last: 15 },
];
export const GUEST = table(GUESTS);
export const guestPower = (s) => 18 + 4 * rankOf(s);
// Two guitarists feel at home on every stage. The last band is home to all.
export const atHome = (id, band) => id in GUEST || band === 'mafium' || HERO[id].home.includes(band);
export const lineup = (s) => HEROES.filter((h) => s.heroes.includes(h.id)).map((h) => h.id);

// Horns: points for playing. They come from things that never go down, so only
// what has been spent needs saving.
export const HORNS = { band: 10, ship: 5, gold: 3, trophy: 2, louder: 2, lucky: 6, picks: 100 };
export const hornsWon = (s) => rankOf(s) * HORNS.band + s.rescues * HORNS.ship + s.picks * HORNS.gold + s.trophies.length * HORNS.trophy + s.louder * HORNS.louder + s.lucky * HORNS.lucky + Math.floor(s.clicks / HORNS.picks);
export const horns = (s) => Math.max(0, hornsWon(s) - s.spent);

// Upgrades: each one costs far more than the last, so they keep coming all tour.
export const levelOf = (s, id) => s.levels[id] || 0;
export const powerOf = (s, id) => (id in GUEST ? guestPower(s) : HERO[id].base + HERO[id].step * levelOf(s, id));
export const doesOf = (s, id, more = 0) => HERO[id].does.replaceAll('{n}', powerOf(s, id) + HERO[id].step * more);
export function nextUp(s, id) {
  const n = levelOf(s, id); const h = HERO[id];
  return n < h.ups.length ? { name: h.ups[n], cost: h.fee * 2000 ** n, does: doesOf(s, id, 1), gain: h.gain.replace('{n}', `${powerOf(s, id)} → ${powerOf(s, id) + h.step}`) } : null;
}
export function upgrade(s, id) {
  const u = lineup(s).includes(id) && nextUp(s, id);
  if (!u || !(u.cost <= s.fans)) return false;
  s.fans -= u.cost; s.levels[id] = levelOf(s, id) + 1;
  return true;
}

/* ---------- Combos ---------- */

// Things that can run at once: a solo, its home stage, a breakdown, a circle pit
// and a drum solo. The more of them together, the more everything is worth.
export const COMBO = [1, 1, 2, 5, 15, 50];
export const comboOf = (n) => COMBO[Math.min(n, COMBO.length - 1)];

/* ---------- Luck ---------- */

// A ★ solo and something golden at the same time: you get lucky, once per solo,
// and your picks count double for a while.
export const LUCKY = { sec: 20, most: 13 };
// Lucky things are bought with horns and kept for good.
export const CHARMS = [
  { id: 'sock', name: 'Lucky socks', horns: 60, does: 'Lucky lasts twice as long', say: 'Last washed before the *first demo*.' },
  { id: 'wood', name: 'Knock on wood', horns: 90, does: 'Twice as many golden drumsticks', say: 'With a *drumstick*, in *seven-eight*.' },
  { id: 'cat', name: 'Black cat', horns: 120, does: 'Carries gold to every ★ solo', say: 'Crossed your path, then asked for a *backstage pass*.' },
  { id: 'foot', name: 'Rabbit’s foot pedal', horns: 200, does: 'Lucky again? ×3, ×4, up to ×13', say: 'The *rabbit* would like it *back*.' },
  { id: 'clover', name: 'Four-leaf plectrum', horns: 280, does: 'Picks ×2, lucky or not', say: 'Found in the *sofa* of a tour bus.' },
  { id: 'friday', name: 'Friday the 13th', horns: 313, does: 'Every 13th pick hits ×13', say: 'On this tour *every day* is.' },
  { id: 'dice', name: 'Loaded dice', horns: 400, does: 'Lucky sometimes rolls a 6', say: 'The bassist lost *the van* with these.' },
  { id: 'mirror', name: 'Broken mirror', horns: 500, does: 'Twice as many double picks', say: '*Seven years* of bad luck, sold to *another band*.' },
  { id: 'beast', name: 'Room 666', horns: 666, does: 'Lucky works on the crew too', say: 'Checkout is in about *a thousand years*.' },
  { id: 'fingers', name: 'Crossed fingers', horns: 777, does: 'Point at a soloist: 20 picks a second', say: 'Like that since *the audition*. Now they pick *on their own*.' },
];
export const CHARM = table(CHARMS);
export function getCharm(s, id) {
  const c = CHARM[id]; if (!c || s.luck.includes(id) || c.horns > horns(s)) return false;
  s.spent += c.horns; s.luck.push(id); return true;
}
// Luck strikes: from ×1 to ×2, and with the rabbit's foot one step more each time.
export function luckier(s, x, roll = Math.random()) {
  const six = s.luck.includes('dice') && roll < 1 / 3; if (x < 2) return six ? 6 : 2;
  return s.luck.includes('foot') ? Math.min(LUCKY.most, x + (six ? 6 : 1)) : Math.max(x, six ? 6 : 2);
}
export const luckLasts = (s) => LUCKY.sec * (s.luck.includes('sock') ? 2 : 1);

/* ---------- Venues: where this tour has got to ---------- */

export const VENUES = [
  { n: 0, name: 'the garage' },
  { n: 12, name: 'a birthday party, uninvited' },
  { n: 90, name: 'the back of a kebab shop' },
  { n: 700, name: 'a pub with a sticky floor' },
  { n: 6e3, name: 'a wedding, by mistake' },
  { n: 45e3, name: 'a real venue with a real toilet' },
  { n: 400e3, name: 'a sold-out club' },
  { n: 3e6, name: 'a prison (voluntary)' },
  { n: 25e6, name: 'an arena' },
  { n: 200e6, name: 'the main stage, at noon' },
  { n: 1e9, name: 'the main stage, at midnight' },
  { n: 8.3e9, name: 'every human, at once' },
  { n: 117e9, name: 'every human who ever lived' },
  { n: 3e12, name: 'a forest. Every tree is headbanging' },
  { n: 110e12, name: 'the underworld' },
  { n: 6e15, name: 'the underworld, second night' },
  { n: 400e15, name: 'Valhalla' },
  { n: 90e18, name: 'the inside of the sun' },
  { n: 2e23, name: 'every star in the sky' },
  { n: 5e30, name: 'the end of time' },
  { n: 1e37, name: 'the end of time (encore)' },
];
export const BREAKUP = 25e9; // fans on one tour before the band can split
export function venueOf(s) {
  let i = 0;
  while (i + 1 < VENUES.length && s.run >= VENUES[i + 1].n) i += 1;
  return i;
}

/* ---------- Gear ---------- */

// Every crew gets new gear at 5, 25, 50, 100, 150, 200 and then every 50 for as long as
// it grows. After the names below come their sequels: II, III, IV…
const MOST_CREW = 5000;
const TIERS = [{ at: 5, price: 9 }, { at: 25, price: 110 }, { at: 50, price: 3500 }, { at: 100, price: 3.5e6 }, { at: 150, price: 4e9 }];
for (let at = 200, price = 5e12; at <= MOST_CREW; at += 50, price *= 900) TIERS.push({ at, price });
const ROMAN = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
const roman = (n) => ROMAN.reduce(([text, left], [v, r]) => [text + r.repeat(Math.floor(left / v)), left % v], ['', n])[0];
const TIER_NAMES = {
  mum: ['Better headphones', 'Tells the neighbours', 'Tells the whole church', 'Mum’s own mosh pit', 'Mum does vocals', 'Mum headlines', 'Mum signs foreheads', 'Mum writes the setlist'],
  tape: ['Second forest', 'Worse microphone', 'Limited to 13 copies', 'Buried in soil for a week', 'So raw it’s just wind', 'Forest wants royalties', 'The forest goes on tour', 'A demo of the demo'],
  list: ['“Metal for Studying”', '“Doom for Dinner”', '“Blast Beats to Sleep To”', 'The algorithm is scared', 'Algorithm wears black', 'First whole euro', '“Riffs for Toddlers”', 'It plays you in its sleep'],
  merch: ['Black shirts', 'Other black shirts', 'Band logo on a bib', 'Logo nobody can read', 'Shirts, now in black', 'Shirts for the shirts', 'Black socks, finally', 'A shirt with a shirt on it'],
  van: ['One working seat belt', 'Mystery mattress', 'A van for the smell', 'Van has a van', 'The van is in the band', 'The van goes solo', 'Third gear', 'Smells like 2007'],
  qc: ['Cloud presets', 'A capture of a capture', 'Quad Quad Cortex', 'Looper on its own loop', 'It has opinions', 'A capture of silence', 'A capture of you', 'Preset 2,001'],
  studio: ['Egg boxes', 'Snare sound found', 'Snare sound lost again', 'Reamp the reamp', '“Fix it in the mix”', 'It was the wrong snare', 'Day 900', 'One more take'],
  label: ['Read the contract', 'Better pen', 'Get the van back', 'Lawyer in corpse paint', 'Buy the label', 'The label sells hoodies', 'The label joins a band', 'Page 215'],
  fest: ['More toilets', 'One clean toilet', 'Mud import', 'Sunday headliner', 'It never ends', 'The mud has fans', 'The mud headlines', 'A tent you can find again'],
  tour: ['Correct city name', 'Tour manager', 'Tour manager’s therapist', 'Both hemispheres', 'All of them. Every city', 'Same city twice, oops', 'A day off. Cancelled', 'Also: Antarctica'],
  choir: ['Tubas', 'Tubas, detuned', 'Conductor headbangs', '40 violins, one riff', 'The triangle solo', 'The cellos start a pit', 'Harp with distortion', 'Sleeveless tuxedos'],
  volcano: ['Lava lights', 'Asbestos trousers', 'Second volcano', 'Support slot for Vesuvius', 'Plate tectonics tour', 'Insurance stops calling', 'Lava, but louder', 'The volcano wants quiet'],
  moon: ['Space leather', 'Zero-g mosh pit', 'Crater reverb', 'Dark side residency', 'Moon falls (encore)', 'The moon wants a cut', 'The echo arrives in May', 'Low tide, high gain'],
  hole: ['Longer cable', 'Event horizon pedal', 'Gravity in drop A', 'No light, only riff', 'Turn it up. It ate 11', 'Drummer arrives early', 'Feedback from the future', 'It ate the encore'],
  viking: ['Helmets without horns', 'Rowing lessons', 'Mead rider', 'Odin on the guest list', 'Two ravens do the lights', 'Ragnarök: the encore', 'The longship gets a bar', 'Thor plays the triangle'],
  dino: ['Fossilised demo tape', 'Longer sleeves for Rex', 'Support act: a meteor', 'Paradox insurance', 'You open for yourself', 'Big Bang soundcheck', 'Retire before birth', 'Caveman drum tech'],
  kraken: ['Eight wristbands', 'Waterproof amps', 'Ink, sleeves included', 'Blast beats, all arms', 'Ships as merch tables', 'Release it again', 'Eight-way mosh pit', 'It asks for a ninth arm'],
};

const BRIEF = { list: 'Playlist', merch: 'Merch', qc: 'Cortex', label: 'Label', volcano: 'Volcano', hole: 'Black Hole', viking: 'Valhalla' }; // so a price and its effect fit on one line

const list = [];
for (const c of CREW) {
  const names = TIER_NAMES[c.id]; const nameAt = (i) => names[i % names.length] + (i < names.length ? '' : ` ${roman(1 + Math.floor(i / names.length))}`);
  TIERS.forEach((t, i) => list.push({
    id: `${c.id}${i + 1}`, icon: c.id, name: nameAt(i), cost: c.cost * t.price,
    does: `${BRIEF[c.id] || c.name} ×2`, crew: c.id, mult: 2, show: (s) => (s.crew[c.id] || 0) >= t.at,
  }));
}
const more = (id, icon, name, cost, does, effect, needs) => list.push({
  id, icon, name, cost, does, ...effect,
  show: (s) => s.run >= cost * 0.5 && (!needs || s.gear.includes(needs)),
});
// Strings. You start with one.
more('str2', 'string', 'Second string', 50, 'Picks ×2', { click: 2, string: 1 });
more('str3', 'string', 'Third string', 450, 'Picks ×2', { click: 2, string: 1 }, 'str2');
more('str4', 'string', 'Fourth string', 4e3, 'Picks +0.5% of income. Now it’s a bass', { share: 0.005, string: 1 }, 'str3');
more('str5', 'string', 'Fifth string', 70e3, 'Picks +0.5% of income', { share: 0.005, string: 1 }, 'str4');
more('str6', 'string', 'Sixth string', 1.4e6, 'Picks +1% of income. A whole guitar', { share: 0.01, string: 1 }, 'str5');
more('str7', 'string', 'Seventh string', 60e6, 'Picks +1% of income', { share: 0.01, string: 1 }, 'str6');
more('str8', 'string', 'Eighth string', 6e9, 'Picks +1% of income', { share: 0.01, string: 1 }, 'str7');
more('str9', 'string', 'Ninth string', 2e12, 'Picks +1% of income. It’s a fence', { share: 0.01, string: 1 }, 'str8');
// Pedals
more('ped1', 'pedal', 'Distortion', 1200, 'Heaviness up to ×3', { heat: 1 });
more('ped2', 'pedal', 'Distortion into distortion', 250e3, 'Heaviness up to ×4', { heat: 1 }, 'ped1');
more('ped3', 'pedal', 'Swedish chainsaw', 200e6, 'Heaviness up to ×5', { heat: 1 }, 'ped2');
more('ped4', 'pedal', 'Everything on, always', 900e9, 'Heaviness up to ×6', { heat: 1 }, 'ped3');
more('squ1', 'squeal', 'Pinch harmonic', 3e3, 'Squeals 6% of the time', { crit: 0.03 });
more('squ2', 'squeal', 'Whammy bar', 700e3, 'Squeals are worth ×25', { critMult: 15 }, 'squ1');
more('squ3', 'squeal', 'Pig on speed dial', 800e6, 'Squeals 10% of the time', { crit: 0.04 }, 'squ2');
// The band and the show
more('drum1', 'drums', 'The Drummer', 280, 'Everything +25%. Only counts in odd numbers', { all: 1.25, drummer: true });
more('drum2', 'drums', 'Double kick', 30e3, 'Everything +20%', { all: 1.2 }, 'drum1');
more('drum3', 'drums', 'Blast beats', 9e6, 'Everything +20%', { all: 1.2 }, 'drum2');
more('drum4', 'drums', 'A gong. Used once', 5e9, 'Everything +25%', { all: 1.25 }, 'drum3');
more('show1', 'umlaut', 'Ümläüts', 2500, 'Everything +15%', { all: 1.15 });
more('show2', 'paint', 'Corpse paint', 90e3, 'Everything +15%', { all: 1.15 });
more('show3', 'smoke', 'Smoke machine', 2e6, 'Everything +20%. Nobody has seen the bassist since', { all: 1.2 });
more('show4', 'fire', 'Pyro permit', 80e6, 'Everything +20%', { all: 1.2 });
more('show5', 'fire', 'Pyro, no permit', 3e9, 'Everything +30%', { all: 1.3 }, 'show4');
more('show6', 'umlaut', 'Unreadable logo', 700e9, 'Everything +25%', { all: 1.25 });
more('show7', 'paint', 'Goat on the guest list', 60e12, 'Everything +25%', { all: 1.25 });
more('show8', 'fire', 'The sun, on a rig', 20e15, 'Everything +50%', { all: 1.5 });
// Visitors
more('pick1', 'pick', 'Magnetic fingers', 15e3, 'Golden picks stay longer', { stay: 1.5 });
more('pick2', 'pick', 'Poser detector', 2e6, 'Marks fake golden picks', { detect: true });
more('plug1', 'ear', 'Earplugs', 150e3, 'Wrong calls cost half', { plugs: true });
more('away1', 'list', 'Loop the album', 300e3, 'Away earnings 50% → 75%', { away: 0.25 });
more('ufo1', 'ufo', 'Tinfoil headstock', 40e6, 'Abductions take fewer picks to win', { foil: true });

export const GEAR = list;
export const ITEM = table(list);
const STAYS = /^(str|ped|squ|drum1)/;
export const strings = (s) => 1 + s.gear.filter((id) => ITEM[id]?.string).length;

/* ---------- Patches on the battle vest ---------- */

export const PATCHES = [
  { id: 'amps', name: 'Amps in the attic', cost: 3, does: 'Start each tour with 10 Mums and 5 Demo Tapes' },
  { id: 'callus', name: 'Calluses', cost: 4, does: 'Picks ×3' },
  { id: 'loop', name: 'All-night radio', cost: 6, does: 'Full away earnings, for up to 24 hours' },
  { id: 'magnet', name: 'Gold rush', cost: 9, does: 'Golden picks come twice as often' },
  { id: 'robot', name: 'Tremolo robot', cost: 14, does: 'Plays 4 notes a second by itself' },
  { id: 'encore', name: 'Encore', cost: 18, does: 'Heroes are ready 40% sooner' },
  { id: 'long', name: 'Extended solo', cost: 24, does: 'Solos and boosts last 50% longer' },
  { id: 'keep', name: 'Storage unit', cost: 30, does: 'Strings, pedals and the drummer survive a break-up' },
  { id: 'friends', name: 'Friends for life', cost: 40, does: 'Hero upgrades survive a break-up' },
  { id: 'bulk', name: 'Roadie discount', cost: 55, does: 'Crew prices climb slower' },
  { id: 'loud', name: 'Louder', cost: 90, does: 'Everything ×2' },
  { id: 'legend', name: 'Thicker thread', cost: 200, does: 'Each metre of thread gives +5% instead of +3%' },
  { id: 'doors', name: 'Doors open early', cost: 350, does: 'Start each tour with 20 of the first 8 crew' },
  { id: 'god', name: 'Older than the riff', cost: 600, does: 'Everything ×5' },
  { id: 'cases', name: 'Flight cases', cost: 1200, does: 'All your gear survives a break-up' },
  { id: 'sing', name: 'Everyone sings along', cost: 5000, does: 'Picks +5% of income' },
  { id: 'floor', name: 'Heavier than the floor', cost: 12000, does: 'Heavy up to ×12' },
  { id: 'skull', name: 'The skull on the back', cost: 30000, does: 'Everything ×6' },
];
export const PATCH = table(PATCHES);
// There is always room for one more layer, and each costs more than the last.
export const layerCost = (s) => 8000 * 2 ** s.layers;
export function sewLayer(s) {
  const cost = layerCost(s); if (cost > s.thread) return false;
  s.thread -= cost; s.layers += 1; return true;
}
// What a break-up would bring right now: thread, how much stronger that makes
// everything, and the patches it would pay for that you can't sew yet.
export function afterBreakUp(s) {
  const gain = threadGain(s.run); const each = s.patches.includes('legend') ? 0.05 : 0.03; let purse = s.thread + gain;
  const pays = PATCHES.filter((p) => !s.patches.includes(p.id)).sort((a, b) => a.cost - b.cost).filter((p) => { if (p.cost > purse) return false; purse -= p.cost; return p.cost > s.thread; });
  return { gain, stronger: (1 + (s.threadEver + gain) * each) / (1 + s.threadEver * each), pays };
}
export const threadGain = (run) => (run < BREAKUP ? 0 : Math.floor(10 * (run / BREAKUP) ** 0.17));

/* ---------- Trophies ---------- */

export const owned = (s) => CREW.reduce((sum, c) => sum + (s.crew[c.id] || 0), 0);
export const TROPHIES = [
  { id: 'c1', name: 'First blood', how: 'Pick the string', ok: (s) => s.clicks >= 1 },
  { id: 'c100', name: 'Warm-up', how: '100 picks', ok: (s) => s.clicks >= 100 },
  { id: 'c1k', name: 'Tendons of steel', how: '1,000 picks', ok: (s) => s.clicks >= 1000 },
  { id: 'c5k', name: 'Tendinitis', how: '5,000 picks', ok: (s) => s.clicks >= 5000 },
  { id: 'c20k', name: 'Petrucci’s cool-down', how: '20,000 picks', ok: (s) => s.clicks >= 20000 },
  { id: 'heat', name: 'It goes to 11', how: 'Reach full heaviness', ok: (s) => s.fullHeat >= 1 },
  { id: 'heat60', name: 'Neck brace', how: 'Stay at 11 for 30 seconds', ok: (s) => s.heatHold >= 30 },
  { id: 'crit', name: 'Squeal', how: 'Land a pinch harmonic', ok: (s) => s.crits >= 1, icon: 'squeal' },
  { id: 'crit100', name: 'Pig farm', how: '100 squeals', ok: (s) => s.crits >= 100, icon: 'squeal' },
  { id: 'str6', name: 'Finally a guitar', how: 'Own six strings', ok: (s) => strings(s) >= 6, icon: 'string' },
  { id: 'str9', name: 'It’s a fence', how: 'Own nine strings', ok: (s) => strings(s) >= 9, icon: 'string' },
  { id: 'drum', name: 'Not a drum machine', how: 'Recruit the drummer', ok: (s) => s.gear.includes('drum1'), icon: 'drums' },
  { id: 'h10', name: 'Entourage', how: '10 crew', ok: (s) => owned(s) >= 10 },
  { id: 'h100', name: 'Catering problem', how: '100 crew', ok: (s) => owned(s) >= 100 },
  { id: 'h300', name: 'Needs a second bus', how: '300 crew', ok: (s) => owned(s) >= 300 },
  { id: 'h700', name: 'Needs a passport office', how: '700 crew', ok: (s) => owned(s) >= 700 },
  { id: 'h2k', name: 'Needs its own country', how: '2,000 crew', ok: (s) => owned(s) >= 2000 },
  ...CREW.map((c, i) => ({
    id: `own-${c.id}`, icon: c.id, how: `50 × ${c.name}`,
    name: ['50 mums, one pit', 'Trve', '15 cents', 'Wardrobe: solved', 'Convoy', 'Preset paralysis', 'Snare day 550', 'Fine print',
      'Mud is a lifestyle', 'What country is this', 'Tuxedo pit', 'Ring of fire', 'One small gig', 'Spaghettified', 'A full longship', 'Extinct, but sold out', '400 arms in the air'][i],
    ok: (s) => (s.crew[c.id] || 0) >= 50,
  })),
  { id: 'hero1', name: 'Phone a friend', how: 'Recruit a guitar hero', ok: (s) => lineup(s).length >= 1, icon: 'horns' },
  { id: 'hero5', name: 'Too many guitarists', how: 'Have 5 heroes', ok: (s) => lineup(s).length >= 5, icon: 'horns' },
  { id: 'up1', name: 'Practised at home', how: 'Upgrade a hero', ok: (s) => HEROES.some((h) => levelOf(s, h.id) >= 1), icon: 'horns' },
  { id: 'upmax', name: 'Nobody can play this', how: 'Upgrade one hero all the way', ok: (s) => HEROES.some((h) => levelOf(s, h.id) >= h.ups.length), icon: 'horns' },
  { id: 'heroall', name: 'Nobody will mix this', how: 'Have every hero', ok: (s) => lineup(s).length >= HEROES.length, icon: 'horns' },
  { id: 'solo10', name: 'Guitar face', how: 'Call 10 solos', ok: (s) => s.solos >= 10, icon: 'horns' },
  { id: 'solo100', name: 'It’s all solos', how: 'Call 100 solos', ok: (s) => s.solos >= 100, icon: 'horns' },
  { id: 'g1', name: 'Front row', how: 'Catch a golden pick', ok: (s) => s.picks >= 1, icon: 'pick' },
  { id: 'g10', name: 'Collector', how: 'Catch 10 golden picks', ok: (s) => s.picks >= 10, icon: 'pick' },
  { id: 'g50', name: 'Security knows you', how: 'Catch 50 golden picks', ok: (s) => s.picks >= 50, icon: 'pick' },
  { id: 'pair', name: 'Both hands full', how: 'Catch both picks of a double', ok: (s) => s.pairs >= 1, icon: 'pick' },
  { id: 'stick', name: 'Free drumstick', how: 'Catch a golden drumstick', ok: (s) => s.sticks >= 1, icon: 'stick' },
  { id: 'most3', name: 'Power trio', how: 'Combo of 3', ok: (s) => s.most >= 3, icon: 'fire' },
  { id: 'most4', name: 'Fire marshal left', how: 'Combo of 4', ok: (s) => s.most >= 4, icon: 'fire' },
  { id: 'most5', name: 'The amps resigned', how: 'Combo of 5', ok: (s) => s.most >= 5, icon: 'fire' },
  { id: 'lucky1', name: 'Beginner’s luck', how: 'Get lucky', ok: (s) => s.lucky >= 1, icon: 'clover' },
  { id: 'lucky7', name: 'The casino has your photo', how: 'Reach lucky ×7', ok: (s) => s.luckiest >= 7, icon: 'clover' },
  { id: 'lucky50', name: 'Suspiciously lucky', how: 'Get lucky 50 times', ok: (s) => s.lucky >= 50, icon: 'clover' },
  { id: 'luckall', name: 'Not superstitious, just careful', how: 'Own every lucky thing', ok: (s) => s.luck.length >= CHARMS.length, icon: 'clover' },
  { id: 'fooled', name: 'Bought it at the mall', how: 'Fall for a poser', ok: (s) => s.fooled >= 1, icon: 'pick' },
  { id: 'r1', name: 'Good call', how: 'Make the right call', ok: (s) => s.louder >= 1, icon: 'ear' },
  { id: 'r25', name: 'Band manager', how: 'Make 25 right calls', ok: (s) => s.louder >= 25, icon: 'ear' },
  { id: 'r100', name: 'Actually read page 214', how: 'Make 100 right calls', ok: (s) => s.louder >= 100, icon: 'ear' },
  { id: 'quiet', name: 'Page 214', how: 'Make the wrong call', ok: (s) => s.quiet >= 1, icon: 'ear' },
  { id: 'ufo1', name: 'Not my guitarist', how: 'Win back an abducted band member', ok: (s) => s.rescues >= 1, icon: 'ufo' },
  { id: 'ufo10', name: 'Intergalactic incident', how: 'Beat the mothership 10 times', ok: (s) => s.rescues >= 10, icon: 'ufo' },
  { id: 'ufo0', name: 'They’ll be back', how: 'Lose someone to the mothership', ok: (s) => s.taken >= 1, icon: 'ufo' },
  ...BANDS.slice(1).map((b, i) => ({
    id: `band-${b.id}`, icon: 'horns', how: { orphic: 'Play the first Orphic show', mafium: 'Headline above Dream Theater' }[b.id] || `Share a stage with ${b.name}`,
    name: { btbam: 'What time signature', orphic: 'First name on the poster', immortal: 'Frostbite', devin: 'Emotional damage', meshuggah: 'Bring a calculator', opeth: 'Autumn, all year', gojira: 'Save the whales',
      dream: 'Bring snacks', megadeth: 'Sweating bullets, politely', a7x: 'Bat country', maiden: 'Boarding pass', sabbath: 'Hats off', metallica: 'The big one', mafium: 'Skull. Octopus.' }[b.id],
    ok: (s) => rankOf(s) > i,
  })),
  { id: 'v2', name: 'Creative differences', how: 'Break up the band', ok: (s) => s.tours >= 2, icon: 'vest' },
  { id: 'v5', name: 'Farewell tour (4th)', how: 'Break up 4 times', ok: (s) => s.tours >= 5, icon: 'vest' },
  { id: 'v10', name: 'It’s a soap opera', how: 'Break up 9 times', ok: (s) => s.tours >= 10, icon: 'vest' },
  { id: 'away', name: 'Slept in the van', how: 'Come back after an hour away', ok: (s) => s.longestAway >= 3600, icon: 'van' },
];

/* ---------- Income ---------- */

export const priceGrowth = (s) => (s.patches.includes('bulk') ? 1.14 : 1.15);

export function crewPrice(s, id, count = 1) {
  const g = priceGrowth(s);
  return Math.ceil(MATE[id].cost * g ** (s.crew[id] || 0) * ((g ** count - 1) / (g - 1)));
}

export function mostAffordable(s, id) {
  const g = priceGrowth(s);
  const first = MATE[id].cost * g ** (s.crew[id] || 0);
  let n = Math.max(0, Math.floor(Math.log(1 + (s.fans * (g - 1)) / first) / Math.log(g)));
  while (n > 0 && crewPrice(s, id, n) > s.fans) n -= 1;
  return n;
}

// Everything a pick or a second is worth right now. `boost` holds the
// temporary multipliers from solos and golden picks.
export function income(s, { ups: upsX = 1, click: clickX = 1, lucky = 1 } = {}) {
  let all = 1; let click = 1; let share = 0; let heatMax = 2; let crit = 0.03; let critMult = 10;
  let away = 0.5; let stay = 1; let detect = false; let plugs = false; let foil = false; let drummer = false;
  const mult = {};
  for (const id of s.gear) {
    const a = ITEM[id];
    if (!a) continue;
    if (a.crew) mult[a.crew] = (mult[a.crew] || 1) * a.mult;
    if (a.click) click *= a.click;
    if (a.share) share += a.share;
    if (a.heat) heatMax += a.heat;
    if (a.crit) crit += a.crit;
    if (a.critMult) critMult += a.critMult;
    if (a.all) all *= a.all;
    if (a.stay) stay *= a.stay;
    if (a.away) away += a.away;
    detect ||= !!a.detect; plugs ||= !!a.plugs; foil ||= !!a.foil; drummer ||= !!a.drummer;
  }
  const has = (p) => s.patches.includes(p);
  if (has('callus')) click *= 3;
  if (has('loud')) all *= 2;
  if (has('god')) all *= 5;
  if (has('skull')) all *= 6;
  if (has('sing')) share += 0.05;
  if (has('floor')) heatMax *= 2;
  all *= 1.5 ** s.layers;
  if (has('loop')) away = 1;
  all *= 1 + s.threadEver * (has('legend') ? 0.05 : 0.03);
  all *= 1 + s.trophies.length * 0.01;
  all *= 1 + venueOf(s) * 0.03;
  all *= 1 + rankOf(s) * 0.05;
  all *= 1 + lineup(s).length * 0.09;
  all *= 1 + Math.min(100, s.rescues) * 0.02;

  const each = {};
  let ups = 0;
  for (const c of CREW) {
    each[c.id] = c.ups * (mult[c.id] || 1) * all;
    ups += each[c.id] * (s.crew[c.id] || 0);
  }
  const plain = ups; const plainClick = (click * all + plain * share) * (s.luck.includes('clover') ? 2 : 1);
  // What everything running right now multiplies the crew and each pick by.
  const crewX = upsX * (s.luck.includes('beast') ? lucky : 1); const pickX = clickX * upsX * lucky;
  return {
    each, plain, crewX, ups: ups * crewX, plainClick, pickX, click: plainClick * pickX,
    heatMax, crit, critMult, stay, detect, plugs, foil, drummer,
    awayRate: away, awayHours: has('loop') ? 24 : 8, auto: has('robot') ? 4 : 0,
    wait: has('encore') ? 0.6 : 1, last: has('long') ? 1.5 : 1,
  };
}

export function awayEarnings(s, seconds) {
  const rate = income(s);
  return Math.floor(rate.plain * rate.awayRate * Math.min(Math.max(0, seconds), rate.awayHours * 3600));
}

export function earn(s, n) {
  if (!(n > 0)) return 0;
  s.fans = Math.min(BIGGEST, s.fans + n);
  s.run = Math.min(BIGGEST, s.run + n);
  s.all = Math.min(BIGGEST, s.all + n);
  return n;
}

export function hire(s, id, count = 1) {
  const price = crewPrice(s, id, count);
  if (count < 1 || !(price <= s.fans)) return false;
  s.fans -= price;
  s.crew[id] = (s.crew[id] || 0) + count;
  return true;
}

function buy(s, thing, shelf) {
  if (!thing || shelf.includes(thing.id) || !(thing.cost <= s.fans)) return false;
  s.fans -= thing.cost;
  shelf.push(thing.id);
  return true;
}
export const buyGear = (s, id) => buy(s, ITEM[id], s.gear);
export function recruit(s, id) {
  const h = HERO[id];
  if (!h || s.heroes.includes(id) || h.horns > horns(s)) return false;
  s.spent += h.horns; s.heroes.push(id);
  return true;
}

export function sew(s, id) {
  const p = PATCH[id];
  if (!p || s.patches.includes(id) || p.cost > s.thread) return false;
  s.thread -= p.cost;
  s.patches.push(id);
  if (id === 'amps' || id === 'doors') headStart(s, [id]);
  return true;
}

function headStart(s, from) {
  const add = (id, n) => { s.crew[id] = (s.crew[id] || 0) + n; };
  if (from.includes('amps')) { add('mum', 10); add('tape', 5); }
  if (from.includes('doors')) for (const c of CREW.slice(0, 8)) add(c.id, 20);
}

// Creative differences: keep bands reached, heroes, trophies, thread and patches.
export function breakUp(s) {
  const gain = threadGain(s.run);
  if (gain < 1) return 0;
  s.thread += gain;
  s.threadEver += gain;
  s.tours += 1;
  s.fans = 0;
  s.run = 0;
  s.crew = {};
  if (!s.patches.includes('cases')) s.gear = s.patches.includes('keep') ? s.gear.filter((a) => STAYS.test(a)) : [];
  if (!s.patches.includes('friends')) s.levels = {};
  headStart(s, s.patches);
  return gain;
}

/* ---------- Offers: people who want an answer ---------- */

// The right call earns a minute of fans. The wrong one costs a minute and a half,
// so guessing loses, but never more than half of what you hold.
// `louder` counts right calls and `quiet` wrong ones.
export function answer(s, r, right) {
  const stake = r.plain * 60 + r.plainClick * 30;
  if (right) { s.louder += 1; return earn(s, stake); }
  const lost = Math.min(stake * (r.plugs ? 0.75 : 1.5), s.fans / 2); s.quiet += 1; s.fans -= lost;
  return -lost;
}

/* ---------- Saves ---------- */

const EXACT = ['fans', 'run', 'all', 'heatHold', 'low'];
const COUNTERS = [...EXACT, 'clicks', 'crits', 'fullHeat', 'picks', 'fooled', 'louder', 'quiet', 'rescues', 'taken', 'solos', 'sticks', 'pairs', 'most', 'lucky', 'luckiest', 'layers', 'thread', 'threadEver', 'spent', 'longestAway', 'seen', 'top'];

export function fresh() {
  const s = { v: 1, tours: 1, theme: '', sound: true, volume: 1, framed: false, buy: '1', crew: {}, gear: [], heroes: [], levels: {}, trophies: [], patches: [], luck: [], asked: [] };
  for (const k of COUNTERS) s[k] = 0;
  return s;
}

const num = (x, whole) => {
  if (typeof x !== 'number' || !Number.isFinite(x) || x < 0) return 0;
  return Math.min(BIGGEST, whole ? Math.floor(x) : x);
};
const known = (arr, from) => (Array.isArray(arr) ? [...new Set(arr)].filter((id) => typeof id === 'string' && Object.hasOwn(from, id)) : []);
const TROPHY = table(TROPHIES);

// Turn whatever was in storage into a playable state, or null if it is junk.
export function parseSave(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return null; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.v !== 1) return null;
  const s = fresh();
  for (const k of COUNTERS) s[k] = num(raw[k], !EXACT.includes(k));
  s.run = Math.max(s.run, s.fans);
  s.all = Math.max(s.all, s.run);
  s.threadEver = Math.max(s.threadEver, s.thread);
  s.tours = Math.max(1, num(raw.tours, true));
  s.sound = raw.sound !== false;
  s.volume = raw.volume > 0 && raw.volume <= 1 ? raw.volume : 1;
  s.framed = raw.framed === true; // plays without full screen, on purpose
  s.theme = typeof raw.theme === 'string' && Object.hasOwn(BAND, raw.theme) ? raw.theme : '';
  s.buy = ['1', '10', 'max'].includes(raw.buy) ? raw.buy : '1';
  if (raw.crew && typeof raw.crew === 'object') {
    for (const c of CREW) { const n = Math.min(MOST_CREW, num(raw.crew[c.id], true)); if (n) s.crew[c.id] = n; }
  }
  s.gear = known(raw.gear, ITEM);
  s.heroes = known(raw.heroes, HERO);
  if (raw.levels && typeof raw.levels === 'object') for (const h of HEROES) { const n = Math.min(h.ups.length, num(raw.levels[h.id], true)); if (n) s.levels[h.id] = n; }
  s.trophies = known(raw.trophies, TROPHY);
  s.top = Math.min(BANDS.length - 1, raw.top === undefined ? s.trophies.filter((t) => t.startsWith('band-')).length : s.top); // older saves only have the trophies
  s.patches = known(raw.patches, PATCH);
  s.luck = known(raw.luck, CHARM);
  s.spent = Math.min(s.spent, [...s.heroes.map((id) => HERO[id]), ...s.luck.map((id) => CHARM[id])].reduce((sum, x) => sum + x.horns, 0)); // prices have changed: nobody pays more than today's
  s.layers = Math.min(500, s.layers);
  if (Array.isArray(raw.asked)) s.asked = [...new Set(raw.asked)].filter((x) => typeof x === 'string' && /^[a-z0-9]{1,8}$/.test(x)).slice(0, 500);
  if (!s.low && s.all < BANDS[rankOf(s)].at) s.low = s.all / 2;
  return s;
}

/* ---------- Numbers people can read ---------- */

const WORDS = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion',
  'octillion', 'nonillion', 'decillion', 'undecillion', 'duodecillion', 'tredecillion', 'quattuordecillion', 'quindecillion',
  'sexdecillion', 'septendecillion', 'octodecillion', 'novemdecillion', 'vigintillion'];
const SHORT = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'Non', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg'];

// "1,234" · "1.234 million" → { digits, word }
export function longNumber(n) {
  if (!(n >= 1e6)) return { digits: Math.floor(n || 0).toLocaleString('en-US'), word: '' };
  let step = Math.floor(Math.log10(n) / 3 + 1e-9);
  let lead = Number((n / 1000 ** step).toFixed(3));
  if (lead >= 1000) { lead /= 1000; step += 1; }
  if (step >= WORDS.length) return { digits: n.toExponential(2).replace('e+', 'e'), word: '' };
  return { digits: lead.toFixed(3), word: WORDS[step] };
}

// "8.4" · "1,234" · "56.7K" · "1.23M". Rounds down, or up for prices, so
// nothing ever looks affordable when it isn't.
export function short(n, up) {
  if (!(n > 0)) return '0';
  const cut = (x) => (up ? Math.ceil(x - 1e-6) : Math.floor(x + 1e-6));
  if (n < 10) return String(cut(n * 10) / 10);
  if (n < 10e3) return cut(n).toLocaleString('en-US');
  const step = Math.floor(Math.log10(n) / 3 + 1e-9);
  if (step >= SHORT.length) return n.toExponential(2).replace('e+', 'e');
  const v = n / 1000 ** step;
  const d = v >= 100 ? 0 : v >= 10 ? 1 : 2;
  return `${(cut(v * 10 ** d) / 10 ** d).toFixed(d)}${SHORT[step]}`;
}
