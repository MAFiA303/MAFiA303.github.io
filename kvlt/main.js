import * as E from './economy.js?v=29';
import { icon, portrait, prowl, rect, line, poly, smooth, heavy, plectrum, TIP } from './draw.js?v=29';
import { NAMES, WORLDS } from './bands.js?v=29';
import { createStage } from './stage.js?v=29';
import { setBeat, groove } from './beat.js?v=29';
import { play, wake, hush, setSound, setTune } from './sound.js?v=29';
import { headline, plain, HIRED, WALKS_ON, OFFERS, YELLS, CLASSICS, idOf } from './words.js?v=29';
import { createKvltTelemetry } from './telemetry.js?v=1';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const btn = (cls, text) => { const b = el('button', cls, text); b.type = 'button'; return b; };
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement; const touch = window.matchMedia('(pointer: coarse)');
let win = fitPage(); // from index.html: the window's real size w and h, and k, how often a phone has shrunk the page
const still = () => calm.matches;
const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const fans = (n) => `${E.short(n)} fan${n === 1 ? '' : 's'}`;
const art = (name) => (name in E.HERO || name in NAMES ? portrait(name) : icon(name));
const nameOf = (id) => E.HERO[id]?.name || NAMES[id]; const solist = (id) => E.HERO[id] || E.GUEST[id];

/* ---------- Saving ---------- */

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* nothing to remove */ } },
};
function load() {
  const text = store.get(E.SAVE_KEY); const good = text && E.parseSave(text);
  if (good) { store.set(E.BACKUP_KEY, text); return good; }
  const spare = store.get(E.BACKUP_KEY);
  return (spare && E.parseSave(spare)) || E.fresh();
}
let s = load();
let paidUntil = Date.now(); // income has been paid up to this moment
let elsewhere = false; // the game is open in another tab
let warned = false;
function save() {
  if (elsewhere) return;
  s.seen = paidUntil;
  if (!store.set(E.SAVE_KEY, JSON.stringify(s)) && !warned) { warned = true; toast('This browser won’t let me save', 'The tour lasts until you close the tab.'); }
}

/* ---------- Numbers in play ---------- */

let boosts = []; // from golden things: { id, ups, click, hold, left, full }
let act = null; // the hero on stage: { id, left, full, ups, click, guest, ... }
let luck = null; // while you are lucky: { x, left, full }
const queue = []; const rest = {}; // heroes waiting to solo; seconds until each is ready
let heat = 0; let sinceTap = 9; let holding = 0; let held = 0; let rates = null; let rank = E.rankOf(s); let venue = E.venueOf(s); let dirty = true;

const change = () => { rates = null; dirty = true; };
// Everything running at this moment. The more at once, the bigger the combo.
const things = () => [...(act ? ['solo'] : []), ...(act && E.atHome(act.id, band()) ? ['home'] : []), ...boosts.map((b) => b.id)];
const frozen = () => boosts.some((b) => b.hold); // no clock runs out during a drum solo
const stopped = () => frozen() || act?.id === 'qais'; // nor while Qais plays, except his own
function now() {
  if (!rates) {
    const b = { ups: act?.ups || 1, click: act?.click || 1, lucky: luck?.x || 1 };
    for (const x of boosts) { b.ups *= x.ups || 1; b.click *= x.click || 1; }
    b.ups *= E.comboOf(things().length); rates = E.income(s, b);
  }
  return rates;
}
const heatX = () => 1 + (now().heatMax - 1) * heat;
// The whole multiplier on a pick: heaviness, solo, golden things, combo and luck.
const total = () => now().pickX * heatX();
const band = () => s.theme || E.BANDS[rank].id;
const telemetry = createKvltTelemetry({
  initialHeroes: E.lineup(s),
  initialTopBand: E.BANDS[rank]?.id || 'garage',
  initialActiveBand: band(),
  initialTours: s.tours,
});
// Whose stage it is, and what it looks like. A guest from Orphic brings the forest along, and all
// five things at once bring the apocalypse, whoever is playing.
const place = () => (act?.guest ? 'orphic' : band()); const look = () => (things().length > 4 ? 'doomsday' : place());
let worn = 'garage'; const skin = () => WORLDS[worn].ui;

/* ---------- Page pieces ---------- */

const box = $('stage'); const guitar = $('guitar');
const show = createStage({ box, canvas: $('show'), fx: $('fx'), still });
const text = new WeakMap();
const put = (node, value) => { if (text.get(node) !== value) { text.set(node, value); node.textContent = value; } };
const flag = (node, name, on) => { if (node.classList.contains(name) !== on) node.classList.toggle(name, on); };
// Big words over the stage. A computer has room for several at once. On a phone they wait for the
// banner to go and take turns right above the soloist's head, where they cover nobody's face. On a computer it returns the
// words, in case they have to make way for better ones.
const big = () => Math.min(44, show.size.W / 11);
const turns = []; let cried = { at: -9e9, on: [] }; let yelled = 0;
function cry(words, { sub, y, dy = 0, size = big(), color = '#fff', life = 2.2, rise = 26 } = {}) {
  const { W, H } = show.size; const line = (what, at, px, tint, up) => show.float(W / 2, at, what, { size: px, color: tint, life, rise: up, room: show.lane && W * 0.72 });
  if (!show.lane) { const at = y || H * 0.42 + dy; const q = [line(words, at, size, color, rise)]; if (sub) q.push(line(sub, at + size * 0.9, size * 0.55, '#fff', rise)); return q; }
  turns.push(() => (sub ? [line(words, show.head - size * 0.62, size, color, 0), line(sub, show.head, size * 0.55, '#fff', 0)] : [line(words, show.head, size, color, 0)])); if (turns.length > 3) turns.shift(); nextCry();
}
function nextCry() {
  const t = performance.now(); if (!turns.length || t - cried.at < 900 || !$('cutin').hidden) return;
  for (const q of cried.on) q.life = Math.min(q.life, 0.1); cried = { at: t, on: turns.shift()() };
}
const shout = (words, sub, life) => cry(words, { sub, life, color: skin().acc });
// Numbers fly next to a soloist, never over the face.
const beside = (x) => { const away = show.aside; return away ? show.size.W / 2 + pickOne([-1, 1]) * (away + rand(0, 70)) : x; };

// The mouse has the colour of the stage. A browser draws it itself, so it never lags behind.
const aims = {};
function aim(tint) {
  if (!aims[tint]) { const [one, two] = [1, 2].map((k) => `url(${plectrum(tint, k)})`); const sharp = `image-set(${one} 1x, ${two} 2x) ${TIP} ${TIP}, auto`; aims[tint] = CSS.supports('cursor', sharp) ? sharp : `${one} ${TIP} ${TIP}, auto`; }
  box.style.cursor = aims[tint];
}
function dress() {
  const id = look(); const w = WORLDS[id]; worn = id;
  root.dataset.band = id;
  for (const [k, v] of Object.entries(w.ui)) root.style.setProperty(`--${k}`, v);
  document.querySelector('meta[name=theme-color]').content = w.ui.bg;
  aim(w.ui.acc); put($('onstage'), w.name || E.BAND[id].name); show.setWorld(id, place()); setBeat(w); setTune(w.tune); change();
}
const redress = () => { if (look() === worn) return; const over = worn === 'doomsday'; dress(); if (over) tell('skull', 'The *apocalypse* is over. Somebody left *a horse* in the *car park*.'); };
// Orphic brings its own drummer; every other stage needs the one from Gear.
const hasDrummer = () => s.gear.includes('drum1') || !!WORLDS[place()].drummer;
function lineUp() {
  const all = E.lineup(s);
  show.setBand({ drummer: s.gear.includes('drum1'), heroes: all, amps: Math.min(5, Math.floor(Object.keys(s.crew).length / 2)), mum: !!s.crew.mum });
  show.setStrings(E.strings(s)); crowdIn(); drawSolos();
}
const crowdIn = () => show.setCrowd(s.run < 1 ? 0 : 2 + 6.2 * Math.log10(s.run + 1), s.crew, Math.min(12, s.rescues));

/* ---------- Picking ---------- */

// One note. Without x and y it lands on the strings by itself.
// On a phone the numbers climb in two columns, up to the soloist's head and no higher. Whoever would
// start on top of another one starts a line below it.
const freeAt = [0, 0]; const climbing = [[], []];
function climb(y, words, look) {
  const t = performance.now(); const side = freeAt[0] <= freeAt[1] ? 0 : 1; if (freeAt[side] > t) return; freeAt[side] = t + look.size * 17;
  const { from, to } = show.lane; const out = show.aside ? 0.12 : 0.26; let at = Math.max(y, show.head + (show.goth ? 34 : 58)); // over the goths' heads, if there are any
  const up = (q) => q.y - q.rise * (1 - q.life / q.full); const others = climbing[side].filter((q) => q.life > 0).sort((a, b) => up(a) - up(b));
  for (const q of others) { const line = (q.size + look.size) / 2; if (Math.abs(at - up(q)) < line) at = up(q) + line; }
  climbing[side] = [...others, show.float(from + (to - from) * (side ? 1 - out : out), at, words, { life: 0.75, rise: 48, even: true, ...look })];
}
function strike({ x, y, auto, quiet, finger, low, worth = 1 } = {}) {
  const r = now(); const squeal = Math.random() < r.crit; const friday = !auto && !quiet && s.luck.includes('friday') && (s.clicks + 1) % 13 === 0;
  const gain = r.click * worth * (auto ? 1 : heatX()) * (squeal ? r.critMult : 1) * (friday ? 13 : 1);
  E.earn(s, gain);
  if (squeal) s.crits += 1;
  if (quiet) return gain;
  if (raid?.fight) raid.hurt(auto ? 0.3 : squeal ? 3 : 1);
  if (auto) {
    if (squeal) { const { W, H } = show.size; const how = { size: 17, color: skin().acc }; if (show.lane) climb(0, `+${E.short(gain)}`, how); else show.float(beside(W / 2 + rand(-90, 90)), H * 0.42 + 40, `+${E.short(gain)}`, how); }
    return gain;
  }
  s.clicks += 1; sinceTap = 0; telemetry.trackPick();
  const before = heat; heat = Math.min(1, heat + 0.07);
  if (heat === 1 && before < 1) { s.fullHeat += 1; checkTrophies(); }
  if (act) play('hand', { id: act.id, loud: act.ups > 1 }); else play('tap', squeal);
  POWERS[act?.id]?.pick?.(act);
  const [px, py] = show.pluck(x, y, heat, squeal && !low, !!luck, finger); const loud = squeal || friday; const tint = luck ? '#7dff6a' : loud || heat > 0.95 ? skin().acc : '#fff';
  const size = (18 + heat * 9) * Math.min(1, 0.45 + show.size.W / 1100);
  if (low) { if (squeal) checkTrophies(); return gain; }
  if (show.lane) climb(py - 20, `${friday ? '13! ' : ''}+${E.short(gain)}`, { size: size * (loud ? 1.15 : 1), color: tint });
  else show.float(beside(px + rand(-58, 58)), (show.goth ? Math.min(py, show.head + 70) : py) - rand(14, 40), `${squeal ? 'SQUEEEAL ' : friday ? '13! ' : ''}+${E.short(gain)}`, loud ? { size: Math.min(32, show.size.W / 18), color: tint, life: 1.6, rise: 100 } : { size, color: tint });
  if (s.clicks === 1) { flag(document.body, 'cold', false); $('hint').hidden = true; }
  if (s.clicks === 1 || squeal) checkTrophies();
  if (Math.random() < 0.012 * (0.4 + heat) && s.run > 200) yell();
  return gain;
}
function yell() { if (show.lane && performance.now() < yelled) return; yelled = performance.now() + 1800; const { W, H } = show.size; show.shout(rand(W * 0.15, W * 0.85), H - 40, WORLDS[place()].cast?.includes('saad') && Math.random() < 0.5 ? pickOne(['ORPHIC!', 'ORPHIC!', 'SLOWER!', 'NICE HAT!']) : pickOne(YELLS)); }

let pointed = false; const spot = (e) => { const r = box.getBoundingClientRect(); return { x: (e.clientX - r.left) / win.k, y: (e.clientY - r.top) / win.k }; };
guitar.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.button !== 2) return; // two fingers on a trackpad count as button 2
  pointed = true; held = 0.0001; wake();
  strike({ ...spot(e), finger: e.pointerType !== 'mouse' });
});
for (const type of ['touchend', 'click']) window.addEventListener(type, wake, { capture: true, passive: true }); // what an iPhone takes for a tap
for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => { wake(); held = 0; setTimeout(() => { pointed = false; }, 60); });
// Crossed fingers: while the mouse rests on whoever solos, or a finger does, the picks come by themselves. Only every
// fourth shows its number and may flash: twenty a second would bury the soloist, and nobody should look at that much flashing.
const EAGER = 20; let resting = null; let owed = 0; let nth = 0; // picks a second; where the pointer is; picks still to come
for (const type of ['pointerenter', 'pointermove']) guitar.addEventListener(type, (e) => { resting = { clientX: e.clientX, clientY: e.clientY, finger: e.pointerType !== 'mouse' }; });
for (const type of ['pointerleave', 'pointercancel']) guitar.addEventListener(type, () => { resting = null; });
function pickForMe(dt) {
  if (!resting || !s.luck.includes('fingers') || document.hidden || $('box').open) return;
  owed += dt * EAGER; while (owed >= 1) { owed -= 1; nth = (nth + 1) % 4; strike({ ...spot(resting), finger: resting.finger, low: nth > 0 }); }
}
// Only screen readers and other tools get here without a pointer or a key.
guitar.addEventListener('click', (e) => { if (!pointed && e.detail === 0) strike(); });
box.addEventListener('contextmenu', (e) => e.preventDefault());
// Fast picking with two fingers must not zoom the page. A trackpad pinch arrives as
// a wheel turn with Ctrl held, and Safari has events of its own for it. The page
// element listens too: Zen and Firefox check there before a double tap zooms (.calm).
for (const on of [window, root]) on.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
for (const type of ['gesturestart', 'gesturechange']) window.addEventListener(type, (e) => e.preventDefault(), { passive: false });

const CODE = 'UUDDLRLRba'; let typed = ''; // up, up, down, down, left, right, left, right, B, A
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || $('box').open) return;
  const free = document.activeElement === document.body || document.activeElement === guitar;
  if ((e.key === ' ' && free) || (e.key === 'Enter' && document.activeElement === guitar)) {
    e.preventDefault(); if (!e.repeat) { wake(); held = 0.0001; strike(); } return;
  }
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  typed = (typed + (key.startsWith('arrow') ? e.key[5] : { KeyA: 'a', KeyB: 'b' }[e.code] || key)).slice(-CODE.length); if (typed === CODE) endlessSticks(!endless);
  if (key === 'g') flying[0]?.hit();
  else if (key === 'y' || key === 'n') nag?.answer(key === 'y');
  else if (key === 'm') $('sound').click();
  else if (/^[1-9]$/.test(key)) callSolo(E.lineup(s)[Number(key) - 1]);
  else if (key === 'escape' && !$('menu').hidden) { toggleMenu(false); $('start').focus(); }
});
document.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') held = 0; });
guitar.addEventListener('keyup', (e) => { if (e.key === ' ') e.preventDefault(); });

/* ---------- Toasts and dialogs ---------- */

const waiting = []; let poster = null; // toasts wait for the big poster of a new band
function toast(...what) { waiting.push(what); if (waiting.length > 5) waiting.shift(); nextToast(); }
function nextToast() {
  const shelf = $('toasts');
  if (!waiting.length || poster || shelf.children.length >= (box.clientHeight < 420 ? 1 : 3)) return;
  const [title, words, pic] = waiting.shift(); const t = el('div', 'toast');
  t.append(art(pic || 'horns'), el('b', '', title)); if (words) t.append(el('span', '', plain(words)));
  shelf.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => { t.remove(); nextToast(); }, 250); }, waiting.length ? 2200 : 3400);
}

let asking = Promise.resolve();
// buttons: [[label, value, class]]; the last one is also what Escape means.
function ask({ title, lines, pic, buttons }) {
  const run = () => new Promise((done) => {
    const d = $('box'); d.textContent = ''; const name = el('h2', '', title); name.id = 'box-title';
    const words = el('div'); for (const [i, l] of lines.entries()) words.append(el('p', i === 0 ? 'big' : '', l));
    const say = el('div', 'say'); say.append(art(pic), words); const acts = el('div', 'acts'); let answer = buttons.at(-1)[1];
    const all = buttons.map(([label, value, cls]) => { const b = btn(`btn ${cls || ''}`, label); b.disabled = true; b.addEventListener('click', () => { answer = value; d.close(); }); acts.append(b); return b; });
    d.append(name, say, acts); d.onclose = () => done(answer); d.showModal();
    // A short wait, so someone shredding doesn't answer by accident.
    setTimeout(() => { all.forEach((b) => { b.disabled = false; }); all.at(-1).focus(); }, 550);
  });
  asking = asking.then(run, run);
  return asking;
}

/* ---------- Trophies, venues and bands ---------- */

function checkTrophies() {
  if (s.all < 1) return; // nothing should interrupt the first note
  for (const t of E.TROPHIES) {
    if (s.trophies.includes(t.id) || !t.ok(s)) continue;
    s.trophies.push(t.id); change(); toast(t.name, `${t.how}. Everything +1%`, t.icon || 'cup'); play('trophy');
    if (tab === 'bands') drawBands(); else $('tab-bands').classList.add('new');
  }
}

let raising = 0;
function checkClimb() {
  const v = E.venueOf(s);
  if (v !== venue) { const up = v > venue; venue = v; change(); crowdIn(); if (up && v > 0) { toast(`Now playing: ${E.VENUES[v].name}`, 'Everything +3%', 'tour'); show.effect('pyro', 2); } }
  const r = E.rankOf(s);
  if (r === rank) return;
  const up = r > rank; rank = r; s.top = Math.max(s.top, r); change();
  if (!up) { dress(); return; }
  const b = E.BANDS[r]; s.theme = ''; s.low = 0; dress(); lineUp(); save(); checkTrophies();
  telemetry.trackBandUnlock(b.id);
  play('riff', b.id); show.flash(); show.shake(14); show.effect('pyro', 5);
  // Only the poster wears the band's own lettering, so nothing else changes size.
  const card = el('div', 'poster'); card.style.setProperty('--head', WORLDS[b.id].head); card.style.setProperty('--heavy', WORLDS[b.id].weight || 400); card.append(el('small', '', { orphic: 'The Lantern found you. You are now', mafium: 'Tonight. Everywhere.' }[b.id] || 'You now share a stage with'), el('strong', '', b.name), el('span', '', plain(b.say)));
  const who = el('div', 'joins'); const w = WORLDS[b.id]; for (const id of [...(w.cast || []), w.drummer]) if (id) who.append(portrait(id)); card.append(who, el('span', 'joined', `+${E.HORNS.band} horns`));
  poster?.remove(); poster = card; box.append(card); clearTimeout(raising); $('toasts').replaceChildren(); raising = setTimeout(() => { card.classList.add('out'); setTimeout(() => { card.remove(); if (poster === card) poster = null; nextToast(); }, 400); }, 5200);
}

/* ---------- Solos ---------- */

const OFFER_TIME = 14; // seconds to answer somebody
const DEAD = 40; // how many dead have to wake for the full multiplier
const BANNER = 1.5; // seconds a solo's banner stays up, as in kvlt.css
const MOST = 90; // notes that Saad really strikes in one run
const whole = (n) => n.toLocaleString('en-US');
const minutes = (m) => now().plain * 60 * m + now().plainClick * 12 * m;
const POWERS = {
  // The band hits one slow note; then a run of 5, 7, 9… notes has to fit before the next, longer every time for as
  // long as he plays. The multiplier is the number of notes in the run, and nothing stops it. The run itself counts like
  // one pick, and past MOST notes each one that is really struck stands for several.
  saad: {
    start(a) { a.beat = 0; a.run = 0; a.hits = 0; a.done = 0; a.count = 0; a.before = 0; a.from = s.all; show.goths(2); },
    step(a) {
      show.effect('notes', a.left);
      const beat = Math.floor(a.t / 2) + 1;
      if (beat !== a.beat) { a.beat = beat; a.run = Math.round(3 + (beat * (a.power - 3)) / 8); a.hits = Math.min(a.run, MOST); a.before = a.count; a.done = 0; a.ups = a.run; change(); show.shake(8); show.goths(2 + beat); if (beat % 8 === 0) { show.flash(); show.shake(16); show.effect('pyro', 6); shout('THE DOOM CAN’T COPE', `Everything ×${whole(a.ups)}`); } else cry('DOOOM', { dy: -24, size: Math.min(30, show.size.W / 16), life: 1.9, rise: 30 }); }
      const due = Math.min(a.hits, Math.floor(((a.t % 2) - 0.25) / (1.6 / a.hits)) + 1);
      while (a.done < due) { a.done += 1; a.count = a.before + Math.round((a.run * a.done) / a.hits); strike({ auto: true, worth: heatX() / a.hits }); play('note'); if (a.done === a.hits) { const { W, H } = show.size; const how = { size: 18 + Math.min(a.beat, 15) * 2, color: skin().acc }; if (show.lane) climb(0, `${whole(a.run)}/8!`, how); else show.float(beside(W / 2 + rand(-60, 60)), H * 0.42 + 34, `${whole(a.run)}/8!`, { ...how, life: 1.3, rise: 36 }); } }
    },
    end(a) { shout(`${whole(a.count)} NOTES. THE BAND PLAYED ${a.beat}`, `+${fans(s.all - a.from)}`, 3); },
  },
  // Lights out. Every pick wakes one of the dead, and each slow hit from the band wakes three.
  sharkas: {
    start(a) { a.dead = 0; a.beat = 0; this.wake(a, 0); },
    wake(a, n) { const before = a.dead; a.dead += n; a.ups = 1 + (a.power - 1) * Math.min(1, a.dead / DEAD); show.crowd.raise(a.dead); change(); if (before < DEAD && a.dead >= DEAD) { cry(`ALL AWAKE ×${a.power}`, { color: '#ffce6a', life: 2 }); show.shake(10); } else if (a.dead < DEAD && Math.floor(a.dead / 10) > Math.floor(before / 10)) cry(`${Math.floor(a.dead / 10) * 10} AWAKE`, { size: big() * 0.7, color: '#ffce6a', life: 1.4, rise: 22 }); },
    pick(a) { this.wake(a, 1); },
    step(a) { show.effect('lantern', a.left, { full: a.full, wide: Math.min(1, a.dead / DEAD) }); const beat = Math.floor(a.t / 2.1); if (beat > a.beat) { a.beat = beat; play('doom'); show.shake(7); this.wake(a, 3); } },
    end(a) { show.crowd.raise(0); shout(`${a.dead} WOKEN UP`, 'They want to see the merch', 3); },
  },
  james: { start(a) { a.click = a.power; }, step(a, dt) { if (held) { a.g = (a.g || 0) + dt * 8; while (a.g >= 1) { a.g -= 1; strike(); } } } },
  // He warmed up at home: the whole multiplier from the first note, and twenty notes a second on top.
  john: { start(a) { a.count = 0; a.from = s.all; a.ups = a.power; }, pick(a) { a.g = (a.g || 0) + 2; }, step(a, dt) { show.effect('notes', a.left); a.g = (a.g || 0) + dt * 20; while (a.g >= 1) { a.g -= 1; a.count += 1; strike({ auto: true, worth: 0.4 }); if (a.count % 50 === 0) cry(`${a.count} NOTES`, { size: 20 + Math.min(1, a.t / a.full) * 20, life: 1.2, rise: 60 }); } heat = Math.max(heat, 0.8); }, end(a) { shout(`${a.count} NOTES, 0 MISTAKES`, `+${fans(s.all - a.from)}`, 3); } },
  devin: { step(a) { show.effect('wall', a.left, { full: a.full }); const n = 1 + Math.floor(Math.min(1, a.t / a.full) * (a.power - 0.01)); if (n !== a.ups) { a.ups = n; change(); } } },
  mikael: { start(a) { show.effect('hush', 6); a.ups = 0.5; }, step(a) { if (a.t > 6 && a.ups < 1) { a.ups = a.power; change(); show.flash(); show.shake(16); show.effect('pyro', 6); play('chord'); shout('ROOOAAAR', `Everything ×${a.power}`); } } },
  // The guests. All three build up over the first two thirds of their time.
  // Clem holds one note, and it climbs until the glass gives up.
  clem: {
    start(a) { a.from = s.all; a.said = 0; },
    step(a) {
      show.effect('voice', 1); const k = Math.min(1, a.t / (a.full * 0.66)); const n = Math.max(1, Math.round(a.power * k)); if (n !== a.ups) { a.ups = n; change(); }
      const said = Math.floor(k * 5); if (said === a.said) return; a.said = said;
      if (said < 5) cry(`${'A'.repeat(said * 3)}H`, { size: big() * (0.5 + said * 0.1), life: 1.5, rise: 24 }); else { show.flash(); show.shake(12); show.effect('glass', 1.6); play('glass'); shout('THE GLASS GAVE UP', `Everything ×${a.power}`); }
    },
    end(a) { shout(`ONE NOTE, ${Math.round(a.full)} SECONDS`, `+${fans(s.all - a.from)}`, 3); },
  },
  // Bursheh goes down four floors. At every one, and then again and again at the bottom, the crowd leaves the ground.
  bursheh: {
    start(a) { a.from = s.all; a.low = 0; a.next = 0.2; },
    step(a) {
      if (a.t < a.next) return; a.low += 1; const low = Math.min(4, a.low); a.next += low < 4 ? a.full * 0.23 : 1.6; play('drop'); show.shake(6 + low * 2); show.effect('drop', 0.9); show.crowd.toss(0.2 + low * 0.12);
      if (a.low > 4) return; a.ups = Math.round((a.power * low) / 4); change(); if (low < 4) cry(['LOW', 'LOWER', 'LOWEST'][low - 1], { size: big() * (0.6 + low * 0.12), life: 1.7, rise: 24 }); else { show.flash(); shout('THE BASEMENT', `Everything ×${a.power}`); }
    },
    end(a) { shout('SOMEBODY HEARD THE BASS', `+${fans(s.all - a.from)}`, 3); },
  },
  // Qais takes his time to count in. Meanwhile, and until he is done, every other clock waits for him.
  qais: {
    start(a) { a.from = s.all; a.count = 0; a.in = 0; },
    pick(a) { a.count += 1; },
    step(a) {
      const n = Math.min(4, 1 + Math.floor((a.t - 0.3) / (a.full * 0.18))); if (n <= a.in) return; a.in = n; a.ups = Math.round((a.power * n) / 4); change(); show.shake(4 + n * 2);
      if (n < 4) cry(['ONE', 'TWO', 'THREE'][n - 1], { size: big() * (0.7 + n * 0.1), life: 1.5, rise: 24 }); else { show.flash(); show.effect('pyro', 4); shout('ALL CLOCKS STOP', `Everything ×${a.power}`); }
    },
    end(a) { shout(`${a.count} HITS, 1 STOOL LEFT`, `+${fans(s.all - a.from)}`, 3); },
  },
};

function cutin(id, guest) {
  const c = $('cutin'); const h = solist(id); c.textContent = '';
  // The first few times it says what to do.
  const words = el('div'); words.append(el('small', '', s.solos < 5 ? `Tap ${h.name.split(' ')[0]} for more fans!` : guest ? 'Guest star from Orphic' : `Solo${E.atHome(id, band()) ? ` on the home stage${boosts.length ? '' : '. Catch gold!'}` : ''}`), el('strong', '', h.name), el('span', '', h.power));
  c.append(portrait(id), words); c.hidden = true; void c.offsetWidth; c.hidden = false;
  clearTimeout(cutin.timer); cutin.timer = setTimeout(() => { c.hidden = true; }, BANNER * 1000);
}
const offStage = () => { show.setSolo(null); show.goths(0); guitar.setAttribute('aria-label', 'Pick the guitar'); };
const walked = {}; const walkOn = (id) => { const all = WALKS_ON[id]; walked[id] = (walked[id] ?? Math.floor(rand(0, all.length))) + 1; tell(id, all[walked[id] % all.length]); };
function callSolo(id, guest = false) {
  if (!id || (!guest && !E.lineup(s).includes(id)) || raid?.gone === id) return;
  if (!guest && rest[id] > 0) { say(`*${E.HERO[id].name}* is ready in *${Math.ceil(rest[id])} s*.`, id); return; }
  if (act) { const i = queue.findIndex((q) => q.id === id); if (i >= 0) { if (!guest) queue.splice(i, 1); } else if (act.id !== id || guest) queue.push({ id, guest }); drawSolos(); return; }
  if (raid?.victim === id) return;
  const h = solist(id); const r = now(); const full = h.last * r.last;
  act = { id, guest, power: E.powerOf(s, id), t: 0, left: full, full, ups: 1, click: 1 };
  if (!guest) { rest[id] = h.wait * r.wait + full; s.solos += 1; }
  telemetry.trackSolo({ character: id, guest, band: band(), atHome: E.atHome(id, band()) });
  redress(); wake(); cutin(id, guest); play('solo', id); show.setSolo(id); show.shake(6); guitar.setAttribute('aria-label', `Pick along with ${h.name}`); walkOn(id);
  POWERS[id].start?.(act); change(); drawSolos(); if (guest || boosts.length) tryLuck(1.1); drawCombo(); checkTrophies();
}
function stepSolo(dt) {
  for (const id in rest) { rest[id] -= dt; if (rest[id] <= 0) delete rest[id]; }
  if (act) {
    act.t += dt; if (!frozen() || (endless && queue.length)) act.left -= dt; POWERS[act.id].step?.(act, dt); pickForMe(dt);
    if (act.t > 3 && !act.cat && !act.guest && !raid && s.luck.includes('cat') && E.atHome(act.id, band())) { act.cat = true; fly('pick', { cat: true }); }
    if (act.left <= 0) { const a = act; act = null; offStage(); change(); POWERS[a.id].end?.(a); drawSolos(); drawCombo(); save(); }
  }
  if (!act && queue.length && !raid) { const q = queue.shift(); callSolo(q.id, q.guest); }
}

const star = () => { const c = icon('star'); c.classList.add('star'); return c; };
let soloButtons = new Map();
function drawSolos() {
  const all = E.lineup(s); const shelf = $('solos');
  if ([...soloButtons.keys()].join() !== all.join()) {
    shelf.textContent = ''; soloButtons = new Map();
    all.forEach((id, i) => { const h = E.HERO[id]; const b = btn('solo'); b.append(portrait(id), el('i'), el('span'), star()); if (i < 9) b.append(el('kbd', '', String(i + 1))); b.addEventListener('click', () => callSolo(id)); tip(b, () => (rest[id] || act ? `*${h.name}.* ${h.power}: ${E.doesOf(s, id)}.` : ''), id); shelf.append(b); soloButtons.set(id, b); });
  }
  const wait = now().wait;
  for (const [id, b] of soloButtons) {
    const h = E.HERO[id]; const left = rest[id] || 0; const on = act?.id === id && !act.guest; const line2 = queue.some((q) => q.id === id && !q.guest);
    b.children[1].style.transform = `scaleY(${on ? act.left / act.full : left ? Math.min(1, left / (h.wait * wait)) : 0})`;
    put(b.children[2], on ? '' : line2 ? 'Next' : left ? `${Math.ceil(left)}` : ''); flag(b, 'on', on); flag(b, 'ready', !left && !on); flag(b, 'next', line2); flag(b, 'gone', raid?.victim === id || raid?.gone === id); const home = E.atHome(id, band()); flag(b, 'home', home);
    const label = `${h.name}: ${h.power}${on ? ', playing' : left ? `, ready in ${Math.ceil(left / 10) * 10} seconds` : ', ready'}${home ? ', home stage' : ''}`; if (b.getAttribute('aria-label') !== label) b.setAttribute('aria-label', label);
  }
}

/* ---------- Boosts and the combo ---------- */

const BOOSTS = {
  break: { name: 'Breakdown', short: '×12', sec: 12, click: 12 },
  pit: { name: 'Circle pit', short: '×6', sec: 30, ups: 6 },
  drums: { name: 'Drum solo', short: '×3', sec: 12, ups: 3, hold: true },
};
function boost(id, twice = 1) {
  const { sec, click, hold } = BOOSTS[id]; const ups = (BOOSTS[id].ups || 1) * twice; const full = sec * twice * now().last; const same = boosts.find((b) => b.id === id);
  if (same) { same.left = Math.max(same.left, full); same.full = same.left; same.ups = Math.max(same.ups, ups); } else boosts.push({ id, ups, click, hold, left: full, full });
  change(); drawCombo();
}
// A ★ solo and something golden at the same time make you lucky, once per solo.
function tryLuck(later = 0) {
  if (!act || act.lucky || !E.atHome(act.id, band())) return;
  act.lucky = true; const x = E.luckier(s, luck?.x || 1); const full = E.luckLasts(s); luck = { x, left: full, full }; s.lucky += 1; s.luckiest = Math.max(s.luckiest, x); change(); play('lucky', later);
  const { W, H } = show.size; cry(`LUCKY! PICKS ×${x}`, { dy: -big() * 1.3, size: big() * 0.9, color: '#7dff6a', life: 2.8, rise: 20 }); for (let i = 0; i < 4; i += 1) show.burstAt(rand(W * 0.15, W * 0.85), H * rand(0.2, 0.45), 26, true, true);
  drawCombo();
}

// One number for everything that makes a pick worth more, and six lights that always
// sit in the same place: solo, home stage, breakdown, circle pit, drums and luck.
const SLOTS = ['solo', 'home', 'break', 'pit', 'drums', 'lucky'].map((id) => {
  const n = el('span', 'slot'); const pic = icon({ solo: 'horns', home: 'star', break: 'pick', pit: 'pit', drums: 'stick', lucky: 'clover' }[id]); const face = el('canvas'); face.width = 28; face.height = 28; face.hidden = true; const em = el('em', '', BOOSTS[id]?.short || '');
  n.append(pic, face, el('i'), em); $('slots').append(n); return { id, n, pic, face, em };
});
let stacked = 0; let shownFace = null;
// The six lights are small on a phone, where only whole numbers fit. Thousands get a K, or they would not fit anywhere.
const inCell = (x) => (x === 1 ? '' : x === 0.5 ? '×½' : x >= 1000 ? `×${show.lane || x >= 1e4 ? Math.floor(x / 1000) : (Math.floor(x / 100) / 10).toFixed(1)}K` : `×${E.short(show.lane ? Math.round(x) : x)}`);
const times = (x) => `×${x < 10 ? x.toFixed(1) : E.short(x)}`;
const drawTotal = () => { const x = total(); put($('total'), times(x)); flag($('total'), 'big', x >= 50); put($('heavy'), `Heavy ${times(heatX())}`); };
function drawCombo() {
  redress(); const on = things(); const n = on.length; const node = $('combo'); const open = n > 0 || !!luck || sinceTap < 4 || total() > 1.1; if (node.hidden === open) node.hidden = !open;
  if (open) {
    drawTotal(); const lights = !!(s.picks || s.heroes.length); if ($('slots').hidden === lights) $('slots').hidden = !lights;
    put($('stack'), n > 1 ? `Combo ×${E.comboOf(n)}` : ''); flag(node, 'stacked', n > 1);
    const label = `Every pick times ${E.short(total())}. ${[act && `${solist(act.id).name}, solo`, on.includes('home') && 'home stage', ...boosts.map((b) => BOOSTS[b.id].name), luck && `lucky times ${luck.x}`].filter(Boolean).join(', ')}`; if (node.getAttribute('aria-label') !== label) node.setAttribute('aria-label', label);
    for (const { id, n: slot, pic, face, em } of SLOTS) {
      const b = id === 'lucky' ? luck : id === 'solo' || id === 'home' ? act : boosts.find((x) => x.id === id); const lit = id === 'lucky' ? !!luck : on.includes(id);
      flag(slot, 'lit', lit); slot.children[2].style.transform = `scaleY(${lit ? Math.max(0, 1 - b.left / b.full).toFixed(3) : 0})`;
      if (id === 'drums') { put(em, `×${b?.ups || 3}`); flag(slot, 'ice', b?.ups > 3); }
      if (id === 'lucky') { put(em, luck ? `×${luck.x}` : ''); flag(slot, 'near', !luck && on.includes('home') && !act.lucky); }
      if (id === 'solo') { const x = act ? act.ups * act.click : 1; put(em, inCell(x)); pic.hidden = !!act; face.hidden = !act; if (act && shownFace !== act.id) { shownFace = act.id; const g = face.getContext('2d'); g.clearRect(0, 0, 28, 28); g.drawImage(portrait(act.id), 0, 0); } }
    }
  }
  if (n > s.most) { s.most = n; dirty = true; }
  if (n > stacked && n > 2) cheer(n); stacked = n;
}
let cheered = [];
function cheer(n) {
  for (const q of cheered) q.life = 0; cheered = [];
  if (n > 4) { show.flash(); show.effect('riders', 4); cheered = cry('THE FIVE HORSEMEN', { sub: `All five at once: ×${E.comboOf(n)}`, y: show.feet - big() * 0.5, life: 3.4, color: '#ffe14a', rise: 14 }) || []; tell('skull', 'The *five horsemen* are here. The fifth one is *the drummer*, in *the van*.'); play('riff', 'doomsday'); show.shake(20); show.effect('pyro', 6); return; }
  cheered = cry(`COMBO ×${E.comboOf(n)}`, { y: show.feet, size: big() * (0.7 + n * 0.12), color: '#ffd23f', life: 2.6, rise: 18 }) || [];
  play('combo', n); show.shake(n * 3); show.effect('pyro', n); if (n > 3) { const { W, H } = show.size; for (let i = 0; i < n; i += 1) show.burstAt(rand(W * 0.1, W * 0.9), H * rand(0.15, 0.4), 30, true); }
}
function prize(kind) {
  const r = now(); s.picks += 1;
  if (s.picks === 1) { shout('GUEST SOLO'); callSolo(nextGuest(), true); return; }
  if (kind === 'break') { boost('break'); shout('BREAKDOWN', 'Picks ×12. Go go go'); }
  if (kind === 'pit') { boost('pit'); shout('CIRCLE PIT', 'Everything ×6'); }
  if (kind === 'viral') { const n = E.earn(s, (r.plain * 300 + r.plainClick * 40) * E.comboOf(things().length)); shout('VIRAL CLIP', `+${fans(n)}`); }
  tryLuck();
  if (kind === 'guest') callSolo(nextGuest(), true);
}
// Clem, Bursheh and Qais take turns, whoever comes first.
let guestNo = Math.floor(rand(0, 3)); const nextGuest = () => { guestNo += 1; return E.GUESTS[guestNo % E.GUESTS.length].id; };

/* ---------- Golden things that fly past: picks, posers and a drumstick ---------- */

let flying = []; let goldIn = 35; let stickIn = 140; let nagIn = 70; let raidIn = 150; let whaleIn = 12;
const pickInAir = () => flying.some((f) => f.kind !== 'stick' && !f.cat); const often = () => (s.patches.includes('magnet') ? 2 : 1);
const FACES = { break: ['Breakdown', '#ff6a5a'], pit: ['Circle pit', '#7dff6a'], viral: ['Viral clip', '#5ce1ff'], guest: ['Guest solo', '#ff8ae0'], drums: ['Drum solo', '#ffd23f'], diamond: ['Diamond drum solo', '#8fe8ff'], poser: ['Poser', '#fff'] };
const TURN = 1.5; // seconds a pick shows one face
const RARE = 1 / 3; // how many drumsticks are diamond: twice as strong, and it lasts twice as long
// The old code brings diamond drumsticks without end, one after the other, until it is typed again or
// the page is closed. It is not saved. All clocks stand still then, so a solo goes on until the next is called.
let endless = false; const nextStick = () => (endless ? 2 : rand(230, 330) / often() / (s.luck.includes('wood') ? 2 : 1));
function endlessSticks(on) {
  endless = on; stickIn = nextStick(); wake(); play(on ? 'lucky' : 'poser');
  if (!on) { cry('BACK TO WOOD', { color: '#ffd23f' }); tell('stick', 'The *diamonds* are back in the *safe*. The drummer is *counting them*.'); return; }
  cry('DIAMOND DRUMSTICKS', { sub: 'They never run out', color: '#8fe8ff', life: 3 }); tell('diamond', '*Up, up, down, down.* The drummer has opened the *safe*.');
  if (!raid && !flying.some((f) => f.kind === 'stick')) fly('stick');
}

// Whatever flies in second comes from the other side.
const side = () => (flying.length ? -flying[0].dir : pickOne([-1, 1]));
// A pick keeps turning over in the air. The face it shows is the one you catch.
function fly(kind, { dir = side(), duo = null, low = 0, cat = false } = {}) {
  const stick = kind === 'stick'; const rare = stick && (endless || (s.sticks > 0 && Math.random() < RARE)); const fake = kind === 'fake'; const b = btn(`gold ${kind}`); let paw = -1; const pic = icon(rare ? 'diamond' : stick ? 'stick' : 'pick'); const tag = el('b');
  if (fake) { const g = pic.getContext('2d'); rect(g, '#0b0910', 5, 8, 6, 4); rect(g, '#0b0910', 13, 8, 6, 4); rect(g, '#0b0910', 5, 8, 14, 1); rect(g, '#0b0910', 9, 15, 6, 1); }
  b.append(pic, tag); $('visitors').prepend(b);
  const faces = stick ? [rare ? 'diamond' : 'drums'] : fake && now().detect ? ['poser'] : !s.picks ? ['guest'] : ['break', 'viral', 'guest', ...(now().plain > 1 ? ['pit'] : [])].map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); let up = -1;
  const me = {
    kind, dir, cat, x: 0, y: 0, t: 0, life: (cat ? 8 : stick ? 9 : 11) * now().stay,
    move(dt) {
      this.t += dt; const k = still() ? 0.16 : this.t / this.life; const { W, H } = show.size;
      if (cat) { // The black cat takes its time, along the front of the stage.
        const step = still() ? 0 : Math.floor(this.t * 6) % 2; if (step !== paw) { paw = step; prowl(pic.getContext('2d'), step); pic.style.scale = `${dir > 0 ? 1 : -1} 1`; }
        this.x = W / 2 + dir * (W / 2 + 40) * (2 * k - 1); this.y = show.edge; b.style.transform = `translate(${this.x}px, ${this.y}px)`;
      } else {
      // Thrown in from one side, over the band and out the other.
      this.x = W / 2 + dir * (W / 2 + 40) * (2 * k - 1); this.y = H * (0.52 + low) - Math.sin(Math.PI * k) * H * (stick ? 0.27 : 0.22) + (still() ? 0 : Math.sin(this.t * 3) * 8);
      b.style.transform = `translate(${this.x}px, ${this.y}px)`; if (!still()) pic.style.rotate = `${stick ? this.t * 420 * dir : Math.sin(this.t * 3) * 40}deg`;
      }
      const at = Math.floor(this.t / TURN) % faces.length;
      if (at !== up) { up = at; const [name, tint] = FACES[faces[up]]; put(tag, name); b.style.setProperty('--g', tint); b.setAttribute('aria-label', `${rare ? 'Diamond drumstick' : stick ? 'Golden drumstick' : cat ? 'Black cat with a golden pick' : 'Golden pick'}${fake ? ', with sunglasses' : ''}: ${name}`); if (faces.length > 1 && !cat && !still()) pic.animate([{ scale: '1 1' }, { scale: '0.05 1' }, { scale: '1 1' }], 240); }
      if (this.t > this.life) this.gone();
    },
    gone() { if (fake) { const n = E.earn(s, now().plain * 60 + now().plainClick * 10); toast('That was a poser', `Well spotted. +${fans(n)}`, 'pick'); } this.end(); },
    end() { b.remove(); flying = flying.filter((f) => f !== me); if (stick) stickIn = nextStick(); else if (!cat && !pickInAir()) goldIn = (fake ? rand(12, 25) : rand(55, 110)) / often(); },
    hit() {
      const { x, y } = this; const got = faces[up]; this.end();
      if (fake) { s.fooled += 1; const n = Math.floor(s.fans * 0.04); s.fans -= n; play('poser'); shout('POSER', n ? `Left with ${fans(n)} and a hoodie` : 'Named zero songs'); checkTrophies(); save(); return; }
      play('gold'); show.burstAt(x, y, rare ? 90 : 50, true, rare && 'ice');
      if (stick) { s.picks += 1; s.sticks += 1; boost('drums', rare ? 2 : 1); shout(rare ? 'DIAMOND DRUM SOLO' : 'DRUM SOLO', rare ? 'Everything ×6, twice as long' : 'Everything ×3. All clocks stop'); tryLuck(); } else { prize(got); if (duo && (duo.caught += 1) > 1) s.pairs += 1; }
      checkTrophies(); save();
    },
  };
  b.addEventListener('pointerdown', (e) => { if (e.button === 0 && flying.includes(me)) { e.preventDefault(); me.hit(); } });
  b.addEventListener('click', () => { if (flying.includes(me)) me.hit(); });
  flying.push(me); me.move(0);
}
function sendGold(real) {
  const dir = side(); if (!real && s.picks >= 2 && Math.random() < 0.2) { fly('fake', { dir }); return; }
  const duo = s.picks >= 4 && Math.random() < (s.luck.includes('mirror') ? 0.5 : 0.25) ? { caught: 0 } : null; fly('pick', { dir, duo });
  if (duo) { fly('pick', { dir: -dir, duo, low: 0.12 }); cry('DOUBLE PICK', { dy: -big() * 1.3, size: big() * 0.7, color: '#ffd23f', life: 2, rise: 14 }); }
}

/* ---------- People with offers ---------- */

let nag = null; const lately = []; // who came by last
function nextOffer() {
  if (!s.asked.length && s.louder + s.quiet > 20) s.asked = [...CLASSICS]; // somebody who has heard the old ones
  const all = OFFERS.filter((who) => who.icon !== 'ufo' || s.rescues).flatMap((who) => who.asks.map((ask) => ({ who, ask, id: idOf(ask[0]) }))); // aliens only write to bands they have met
  const other = (x) => x.who.name !== lately.at(-1); let left = all.filter((x) => !s.asked.includes(x.id)); if (!left.some(other)) { s.asked = s.asked.slice(-30); left = all.filter((x) => !s.asked.includes(x.id)); }
  const next = pickOne(left.filter((x) => !lately.includes(x.who.name))) || pickOne(left.filter(other)); s.asked.push(next.id); lately.push(next.who.name); if (lately.length > 8) lately.shift(); return next;
}
function sendNag() {
  const { who, ask: [asks, good, ifRight, ifWrong] } = nextOffer();
  const p = el('div', 'nag'); p.setAttribute('role', 'group'); p.setAttribute('aria-label', who.name);
  const name = el('b', '', who.name); const words = el('p', '', asks); words.setAttribute('aria-live', 'polite'); const col = el('div'); col.append(name, words); const top = el('div', 'say'); top.append(art(who.icon), col);
  // Both buttons look alike and swap places, so only the words help.
  const acts = el('div', 'acts'); const yes = btn('btn', who.yes); const no = btn('btn', who.no); acts.append(...(Math.random() < 0.5 ? [yes, no] : [no, yes]));
  const clock = el('div', 'meter'); clock.append(el('i')); p.append(top, acts, clock); $('popups').append(p);
  // To the left or right of the guitar, or on a phone over the shop from the black bar down.
  const left = Math.random() < 0.5; const { style } = p;
  const place = () => {
    const { W, H } = show.size; const bar = edge($('news')); const at = (n) => `${n / win.k}px`;
    if (show.lane) { style.width = `${bar.width / win.k - 8}px`; style.left = `calc(${at(bar.left)} + 4px)`; style.top = at(bar.top); return; }
    style.width = ''; style.left = `${left ? 14 : W - p.offsetWidth - 14}px`; style.top = `${H * 0.2}px`;
  }; place();
  let time = OFFER_TIME; let done = false; const open = performance.now();
  nag = {
    place,
    // No answer costs nothing: they simply leave.
    age(dt) { time -= dt; if (!done) clock.firstChild.style.width = `${Math.max(0, time / OFFER_TIME) * 100}%`; if (time < 0) { p.remove(); nag = null; nagIn = rand(60, 110); } },
    answer(doIt) {
      if (done || performance.now() - open < 400) return; // a click meant for the stage
      done = true; const right = doIt === !!good; const n = E.answer(s, now(), right); change();
      put(name, right ? 'Good call' : 'Bad call'); put(words, right ? ifRight : ifWrong); acts.replaceChildren(el('b', 'sum', `${right ? '+' : '−'}${fans(Math.abs(n))}`)); clock.firstChild.style.width = 0;
      p.classList.add(right ? 'won' : 'lost'); time = 3.6; play(right ? 'gear' : 'poser'); if (right) show.effect('pyro', 1.6); else heat = 0; checkTrophies(); save();
    },
  };
  yes.addEventListener('click', () => nag?.answer(true)); no.addEventListener('click', () => nag?.answer(false));
}

/* ---------- The mothership ---------- */

let raid = null;
function sendRaid() {
  const all = E.lineup(s); const pool = show.cast.filter((id) => id !== act?.id && id !== 'ozzy'); if (hasDrummer()) pool.push('drummer', 'drummer');
  const victim = pickOne(pool) || 'crowd'; const name = victim === 'drummer' ? NAMES[WORLDS[band()].drummer] || 'the drummer' : victim === 'crowd' ? 'your front row' : nameOf(victim);
  const view = { in: 0, out: 0, hurt: 0, pull: 0.5, victim, victimX: show.size.W / 6, lost: false };
  const coffee = all.includes('devin') && victim !== 'devin' && Math.random() < 0.25;
  box.classList.add('raided'); const hud = el('div', 'raid'); const bar = el('div', 'meter'); bar.append(el('i')); const words = el('p'); hud.append(words, bar); box.append(hud); put(words, 'SOMETHING IS ABOVE THE STAGE');
   play('ship'); show.setUfo(view); let t = 0; let over = 0;
  raid = {
    victim, fight: false, gone: null,
    hurt(n) { if (over) return; view.pull -= n * (now().foil ? 0.042 : 0.029); view.hurt = 0.12; if (view.pull <= 0) this.win(); },
    step(dt) {
      t += dt; view.hurt = Math.max(0, view.hurt - dt); view.in = Math.min(1, t / 1.8);
      if (over) { over += dt; view.out = Math.min(1, (over - (this.fightWon ? 0.2 : 0.5)) / 1.4); if (view.out < 0) view.out = 0; if (over > 2.2) this.end(); return; }
      if (t < 1.8) return;
      if (!this.fight) { this.fight = true; if (coffee) { this.win(true); return; } put(words, `They’re taking ${name}. SHRED!`); }
      view.pull += dt * 0.036; bar.firstElementChild.style.width = `${Math.max(0, Math.min(1, view.pull)) * 100}%`; if (view.pull >= 1) this.lose();
    },
    win(peace) {
      over = 0.001; this.fight = false; this.fightWon = true; view.pull = 0; s.rescues += 1; change(); const n = E.earn(s, minutes(peace ? 6 : 4)); this.victim = null;
       play('chord', 0.8); show.flash(); show.shake(18); show.effect('pyro', 3); const { W, H } = show.size; for (let i = 0; i < 5; i += 1) show.burstAt(rand(W * 0.2, W * 0.8), H * rand(0.12, 0.35), 34, true);
      put(words, peace ? 'Devin gave them coffee. They stay.' : 'They dropped them. And stayed for the show.'); bar.remove(); shout(peace ? 'PEACE' : 'SHREDDED', `+${fans(n)}, some of them green`, 3); lineUp(); checkTrophies(); save();
    },
    lose() {
      over = 0.001; this.fight = false; view.lost = true; s.taken += 1; const n = Math.floor(s.fans * 0.03); s.fans -= n; bar.remove();
      put(words, `${name[0].toUpperCase()}${name.slice(1)} got abducted${n ? `, with ${fans(n)}` : ''}`); if (E.HERO[victim]) rest[victim] = Math.max(rest[victim] || 0, 60); this.back = victim; checkTrophies(); save();
    },
    end() { hud.remove(); box.classList.remove('raided'); show.setUfo(null); const { back } = this; raid = null; raidIn = rand(260, 460); if (back) toast(back === 'crowd' ? 'The front row is back' : `${name[0].toUpperCase()}${name.slice(1)} is back`, back === 'drummer' ? 'Now counts in base 13.' : 'Says the acoustics were excellent.', back === 'drummer' || back === 'crowd' ? 'ufo' : back); drawSolos(); },
  };
  drawSolos();
}

/* ---------- Shop ---------- */

// On phones and tablets nothing in the shop has to be scrolled: each page is a board of tiles
// that fills its room, and one line above it says what you touched, else the news.
const boards = () => touch.matches || root.classList.contains('phone');
let room = { w: 0, h: 0 }; let picked = null; const laid = {};

// The black bar: a picture and a line about it, with the words between * * in colour. First comes
// what you just did, then on some pages how you stand, in turns with the headlines.
const INKS = ['#ffd23f', '#ff8ae0', '#5ce1ff', '#7dff6a', '#ff9a4a'];
let paper = ['mum', '']; let said = null; let saidFor = 0; let facts = true; let ink = 0; let shown = '';
const tell = (pic, words) => { said = [pic, words]; saidFor = 6; drawLine(); };
// On a computer there is a line of its own for what the mouse is over.
const say = (words, pic = 'horns') => { if (!boards()) put($('status'), plain(words || '')); else if (words) tell(pic, words); else { saidFor = 0; drawLine(); } };
function drawLine() {
  if (saidFor <= 0) { said = null; choose(null); }
  const [pic, words] = said || (boards() && facts && STANDING[tab]?.()) || paper; if (words === shown) return;
  // A line whose numbers have gone up is still the same line.
  const same = words.replace(/[\d.,]+[A-Z]?[a-z]?/g, '') === shown.replace(/[\d.,]+[A-Z]?[a-z]?/g, ''); shown = words; if (!same) ink += 1;
  const node = $('news'); const line = el('p'); words.split('*').forEach((part, i) => { if (!(i % 2)) { line.append(part); return; } const n = el('b', '', part); n.style.color = INKS[(ink + (i >> 1)) % INKS.length]; line.append(n); });
  node.replaceChildren(art(pic), line); if (!same) { flag(node, 'fresh', false); void node.offsetWidth; flag(node, 'fresh', true); }
  node.style.removeProperty('--joke'); const { height } = getComputedStyle(node); const most = parseFloat(height) - 5; for (let px = parseFloat(getComputedStyle(node).fontSize); px >= 12 && line.offsetHeight > most; px -= 0.5) node.style.setProperty('--joke', `${px}px`);
}
// Everybody you hire has something to say. Buying fast keeps the same joke up, so it can be read.
const heard = {}; let teller = { at: -9e9 };
function joke(id) {
  const t = performance.now(); if (teller.id !== id || t - teller.at > 3000) { heard[id] = (heard[id] ?? (s.crew[id] > 10 ? Math.floor(rand(0, 3)) : -1)) + 1; teller = { id }; } teller.at = t;
  const all = [E.MATE[id].say, ...HIRED[id]]; tell(id, `*${E.MATE[id].name}:* ${all[heard[id] % all.length]}`);
}
const choose = (b) => { if (picked === b) return; picked?.classList.remove('sel'); picked = b; b?.classList.add('sel'); };
// Horns and thread are hard to come by, and a tile has no room to explain: the first tap tells, the second one buys.
const sure = (b, words, pic) => { if (!boards() || picked === b) { choose(null); return true; } say(`${words} *Tap again to get it.*`, pic); choose(b); return false; };
// The fewest columns that get n tiles in, so tiles stay as big and as wordy as they can. No n: as many tiles with a name as fit.
function board(id, n) {
  if (!boards() || !room.h) return { size: 'l', cells: Infinity };
  const key = [n, room.w, room.h].join(); if (laid[id]?.key === key) return laid[id];
  const tall = (rows) => (room.h - 3) / rows - 3; const wide = (cols) => (room.w - 3) / cols - 3; let cols; let rows;
  // A finger needs about 50 by 40, a crew member 62 by 43, or 110 by 37, a long name 43 for its second line. If nothing gives them that, the closest does.
  const least = id === 'crew' ? 62 : 50; const low = (k) => (id === 'crew' ? (wide(k) < 110 ? 43 : 37) : id === 'bands' || wide(k) >= 170 ? 40 : 43);
  if (n) { let best = 0; for (let k = 1; k < 10; k += 1) { const fit = Math.min(1, tall(Math.ceil(n / k)) / low(k), wide(k) / least); if (fit > best + 0.02) { best = fit; cols = k; } } rows = Math.ceil(n / cols); }
  else { rows = Math.max(1, Math.floor((room.h - 3) / 46), tall(3) >= 36 ? 3 : 1); cols = Math.max(1, Math.floor((room.w - 3) / (tall(rows) < 43 ? 170 : 125))); } // a low tile has one line for the name, so it has to be wide
  const w = wide(cols); const page = $(id); const size = w < (id === 'crew' ? 130 : 92) ? 's' : w < (n ? 176 : 250) ? 'm' : 'l'; page.dataset.size = size; flag(page, 'tiny', w < (id === 'crew' ? 60 : 52) || tall(rows) < 33); flag(page, 'low', tall(rows) < 43);
  page.style.setProperty('--cols', cols); page.style.setProperty('--rows', rows); page.style.setProperty('--tall', `${Math.floor(Math.min(60, tall(rows)) * 4) / 4}px`);
  return (laid[id] = { key, size, cells: cols * rows, brief: size === 's' || (size === 'm' && tall(rows) < 43) });
}
// Phones do not have the same fonts, so a name gets the biggest size that fits its tile, and keeps
// it whatever else comes onto the page. The crew stands in neat rows, so all of it shares one.
const fitted = new WeakMap(); const edge = (node) => node.getBoundingClientRect();
const inside = (b, n, px) => n.scrollWidth <= n.clientWidth && n.scrollHeight <= n.clientHeight + px / 2 && edge(n).top >= edge(b).top && [...b.querySelectorAll('.cost, .own')].every((x) => edge(x).bottom <= edge(b).bottom);
function fitNames(id) {
  const page = $(id); const { key, size, cells, brief } = laid[id] || {}; if (!boards() || page.hidden || !key) return;
  const rows = [...page.querySelectorAll('.row:not([hidden], .over)')]; const crew = id === 'crew';
  for (const b of crew ? rows.slice(0, 1) : rows) {
    const n = b.querySelector('.name'); const was = n.textContent; const mark = crew ? key : `${key}|${was}`; const on = crew ? page : n; if (fitted.get(on) === mark) continue; fitted.set(on, mark);
    const names = crew ? E.CREW.slice(0, cells).map((c) => called(c, brief)) : [was];
    for (let px = { s: 14, m: 13.5, l: 16 }[size]; px >= 11; px -= 0.5) {
      on.style.setProperty('--name', `${px}px`);
      if (names.every((name) => { put(n, name); return inside(b, n, px); })) break;
    }
    put(n, was); if (size !== 's' || !crew) continue;
    // Next to the picture of a small tile there has to be room for the longest price, and for thousands of anybody.
    const wide = page.classList.contains('low') || b.clientWidth < 70 ? 20 : b.clientWidth < 76 ? 22 : 26; page.style.setProperty('--art', `${wide}px`);
    for (const [cls, sample, most] of [['cost', '888Qa', 16], ['own', '4888', 20]]) {
      const node = b.querySelector(`.${cls}`); const had = node.textContent; put(node, sample); const text = document.createRange(); text.selectNodeContents(node);
      for (let px = most; px >= 11; px -= 0.5) { page.style.setProperty(`--${cls}`, `${px}px`); if (edge(text).width / win.k <= b.clientWidth - (page.classList.contains('tiny') ? 4 : wide + 9)) break; }
      put(node, had);
    }
  }
}
function row(name, pic) {
  const b = btn('row'); const mid2 = el('span'); const title = el('span', 'name', name); const cost = el('span', 'cost'); const fact = el('span', 'fact'); mid2.append(title, cost, ' ', fact);
  const own = el('span', 'own'); const p = art(pic); p.classList.add('art'); b.append(p, mid2, own); return { b, title, cost, fact, own };
}
const refuse = (b) => { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); };
const afford = (b, price, purse) => { const can = price <= purse; flag(b, 'can', can); if (b.getAttribute('aria-disabled') !== String(!can)) b.setAttribute('aria-disabled', String(!can)); if (!can) b.style.setProperty('--p', Math.min(1, purse / price).toFixed(2)); };
const tip = (b, words, pic) => { for (const type of ['pointerenter', 'focus']) b.addEventListener(type, () => { const line = words(); if (line) say(line, pic); }); };

const known = (c) => !!s.crew[c.id] || s.run >= c.cost * 0.6;
const met = (c) => known(c) || (boards() && s.all >= c.cost * 0.6); // a board keeps everyone's place on the next tour
const crewRows = E.CREW.map((c) => {
  const r = row(c.name, c.id); r.b.hidden = true; const many = () => (s.buy === 'max' ? Math.max(1, E.mostAffordable(s, c.id)) : Number(s.buy));
  // On a board: what the next one costs, unless a tap gets you one anyway.
  tip(r.b, () => { if (!met(c)) return '*Who* could it be?'; if (!boards()) return c.say; const n = many(); const price = E.crewPrice(s, c.id, n); return known(c) && price <= s.fans ? '' : `*${n > 1 ? `${n} × ` : ''}${c.name}* costs *${fans(price)}* and brings *${E.short(now().each[c.id] * n)} per second*`; }, c.id);
  r.b.addEventListener('click', () => {
    if (!known(c)) { refuse(r.b); return; }
    const n = many();
    const first = !s.crew[c.id];
    if (!E.hire(s, c.id, n)) { refuse(r.b); return; }
     play('buy'); joke(c.id); change(); if (first) lineUp(); crowdIn(); show.crowd.arrive(c.id); checkTrophies(); drawShop();
  });
  $('crew-list').append(r.b); return { ...r, c };
});
// A small tile has room for one word and a short price, rounded up so it never promises too much.
const ONE = { mum: 'Mum', tape: 'Demo', list: 'Playlist', merch: 'Merch', van: 'Van', qc: 'Cortex', label: 'Label', tour: 'Tour', volcano: 'Volcano', hole: 'Void', viking: 'Valhalla', dino: 'Jurassic', kraken: 'Kraken' };
const tight = (text) => text.replace(/^(\d{1,2})(\.\d+)(?=\D)/, (all) => { const n = Number(all); return n > 9.9 ? Math.ceil(n) : (Math.ceil(n * 10 - 1e-9) / 10).toFixed(1); });
const called = (c, brief) => (brief && ONE[c.id]) || c.name;
function drawCrew() {
  const r = now(); let secrets = 0; const total = E.owned(s); $('amount').hidden = total < 10;
  // It grows in steps, and one place is kept for the amount.
  const places = Math.min(E.CREW.length, crewRows.filter((x) => met(x.c)).length + 1) + 1; const { size, brief } = board('crew', [3, 6, 9, 12, 15].find((n) => n >= places) || E.CREW.length + 1);
  for (const x of crewRows) {
    const { c } = x; const open = met(c); const seen = open || secrets === 0; if (!open) secrets += 1;
    if (x.b.hidden === seen) x.b.hidden = !seen; if (!seen) continue;
    const n = s.buy === 'max' ? Math.max(1, E.mostAffordable(s, c.id)) : Number(s.buy); const price = E.crewPrice(s, c.id, n); const have = s.crew[c.id];
    flag(x.b, 'locked', !open); put(x.title, !open ? '???' : called(c, brief)); put(x.cost, size === 'l' ? `${E.short(price, true)} ${n > 1 ? `for ${n}` : 'fans'}` : have ? '' : size === 's' ? tight(E.short(price, true)) : E.short(price, true)); put(x.fact, open ? `· +${E.short(r.each[c.id] * n)}/s` : ''); put(x.own, have ? String(have) : '');
    afford(x.b, open ? price : Infinity, s.fans); flag(x.b, 'nudge', c.id === 'mum' && total === 0 && s.tours === 1 && s.fans >= price);
  }
  fitNames('crew');
}
for (const b of $('amount').querySelectorAll('button')) b.addEventListener('click', () => { const next = boards() ? b.nextElementSibling || $('amount').firstElementChild : b; s.buy = next.dataset.buy; drawAmount(); drawCrew(); if (next !== b) next.focus({ preventScroll: true }); });
const drawAmount = () => { for (const b of $('amount').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.buy === s.buy)); };

let gearRows = []; let gearKey = null;
function getGear(a, b) {
  if (!E.buyGear(s, a.id)) { refuse(b); return; }
   play('gear'); say(`*${a.name}.* ${a.does}.`, a.icon); change(); const next = b.nextElementSibling || b.previousElementSibling; const focused = document.activeElement === b;
  if (a.string || a.drummer) lineUp(); if (a.drummer) { toast('The drummer is here', 'He brought his own time signatures.', 'drums'); show.effect('pyro', 2); }
  checkTrophies(); drawShop(); if (focused) (next?.isConnected ? next : $('tab-gear')).focus();
}
function drawGear() {
  const open = E.GEAR.filter((a) => a.show(s) && !s.gear.includes(a.id)).sort((a, b) => a.cost - b.cost); const key = `${open.map((a) => a.id)}|${s.gear.length}|${boards()}`;
  if (key !== gearKey) {
    gearKey = key; const old = new Map(gearRows.map((r) => [r.a.id, r]));
    gearRows = open.map((a) => { if (old.has(a.id)) return old.get(a.id); const r = row(a.name, a.icon); put(r.fact, `· ${a.does}`); r.b.addEventListener('click', () => getGear(a, r.b)); tip(r.b, () => `*${a.name}.* ${a.does}.`, a.icon); return { ...r, a }; });
    // Only touch rows that moved, so focus and half-finished taps survive.
    const shelf = $('gear-list'); for (const r of old.values()) if (!gearRows.includes(r)) r.b.remove();
    gearRows.forEach((r, i) => { if (shelf.children[i] !== r.b) shelf.insertBefore(r.b, shelf.children[i] || null); });
    $('gear-empty').hidden = open.length > 0; const got = $('owned');
    if (got.children.length > s.gear.length) got.textContent = '';
    if (!boards()) for (const id of s.gear.slice(got.children.length)) { const a = E.ITEM[id]; const c = art(a.icon); c.title = `${a.name}: ${a.does}`; got.append(c); }
  }
  let can = 0; for (const r of gearRows) { put(r.cost, `${E.short(r.a.cost, true)}${boards() ? '' : ' fans'}`); afford(r.b, r.a.cost, s.fans); if (r.a.cost <= s.fans) can += 1; }
  if (tab === 'gear') { const { cells } = board('gear'); gearRows.forEach((r, i) => flag(r.b, 'over', i >= cells - 1)); fitNames('gear'); put($('buy-all'), boards() ? 'Buy all' : 'Buy everything I can afford'); }
  $('buy-all').hidden = can < 3; const badge = $('badge-gear'); badge.hidden = can === 0; put(badge, String(can));
}
$('buy-all').addEventListener('click', () => { let n = 0; for (const r of [...gearRows]) if (E.buyGear(s, r.a.id)) n += 1; if (n) { say(`*${n} pieces* of gear. Somebody has to *carry* that.`, 'pedal'); change(); lineUp(); checkTrophies(); drawShop(); } });

const heroRows = E.HEROES.map((h) => {
  const r = row(h.name, h.id); r.b.classList.add('tall'); const next = () => { const u = E.lineup(s).includes(h.id) && E.nextUp(s, h.id); return `*${h.name}.* ${u ? u.does : E.doesOf(s, h.id)}.`; };
  tip(r.b, () => { if (boards()) return next(); if (!E.lineup(s).includes(h.id)) return h.say; const homes = E.BANDS.filter((b, i) => E.metBand(s, i) && E.atHome(h.id, b.id)); return homes.length ? `At home: ${homes.map((b) => b.name).join(', ')}.` : 'No home stage yet.'; }, h.id);
  r.b.addEventListener('click', () => {
    if (E.lineup(s).includes(h.id)) { if (!boards()) callSolo(h.id); else if (E.nextUp(s, h.id)) improve(r.b); return; }
    if (h.horns <= E.horns(s) && !sure(r.b, next(), h.id)) return;
    if (!E.recruit(s, h.id)) { refuse(r.b); return; }
    telemetry.trackHeroRecruit(h.id, band());
     play('gear'); say(`*${h.name}.* ${h.say}`, h.id); change(); lineUp(); toast(`${h.name} joined for good`, h.say, h.id); show.effect('pyro', 2); checkTrophies(); drawShop(); save();
  });
  const up = row('', h.id); up.b.classList.add('up'); up.b.firstChild.remove(); tip(up.b, () => { const u = E.nextUp(s, h.id); return u ? `*${h.name}.* ${u.does}.` : ''; }, h.id);
  const improve = (b) => {
    const u = E.nextUp(s, h.id); if (!E.upgrade(s, h.id)) { refuse(b); return; }
    telemetry.trackHeroUpgrade(h.id, E.levelOf(s, h.id));
    play('gear'); say(`*${u.name}.* ${u.does}.`, h.id); change(); checkTrophies(); drawShop(); drawSolos(); save(); if (up.b.hidden) r.b.focus();
  };
  up.b.addEventListener('click', () => improve(up.b));
  $('hero-list').append(r.b, up.b); return { ...r, h, up };
});
function drawHeroes() {
  const all = E.lineup(s); const have = E.horns(s); put($('horns'), have.toLocaleString('en-US')); const full = all.length === E.HEROES.length; $('horns').parentNode.hidden = full; $('horns-how').hidden = full;
  const { size } = board('heroes', heroRows.length);
  for (const x of heroRows) {
    const { h } = x; const got = all.includes(h.id);
    if (boards()) { // one tile each: unlock, then upgrade. The solos are in the bar.
      const u = got && E.nextUp(s, h.id); x.up.b.hidden = true; flag(x.b, 'mine', got); flag(x.b, 'done', got && !u); put(x.cost, u ? `${E.short(u.cost, true)}${size === 'l' ? ' fans' : ''}` : got ? h.power : `${h.horns} horns`); put(x.fact, ''); put(x.own, got ? `${E.levelOf(s, h.id)}/${h.ups.length}` : '');
      if (u) afford(x.b, u.cost, s.fans); else if (got) { flag(x.b, 'can', false); x.b.style.setProperty('--p', 0); x.b.setAttribute('aria-disabled', 'true'); } else afford(x.b, h.horns, have); continue;
    }
    drawUpgrade(x, got); flag(x.b, 'done', false);
    const on = act?.id === h.id;
    flag(x.b, 'mine', got); put(x.cost, got ? h.power : `${h.horns} horns`); put(x.fact, E.doesOf(s, h.id));
    put(x.own, !got ? '' : on ? '♪' : queue.some((q) => q.id === h.id && !q.guest) ? 'Next' : rest[h.id] ? `${Math.ceil(rest[h.id])}s` : 'Solo'); if (got) { flag(x.b, 'can', on || !rest[h.id]); x.b.style.setProperty('--p', 0); x.b.setAttribute('aria-disabled', String(!!rest[h.id])); } else afford(x.b, h.horns, have);
  }
  fitNames('heroes');
}
function drawUpgrade({ h, up }, got) {
  const u = got && E.nextUp(s, h.id); up.b.hidden = !u; if (!u) return;
  put(up.title, u.name); put(up.cost, `${E.short(u.cost, true)} fans`); put(up.fact, `· ${u.gain}`); put(up.own, `${E.levelOf(s, h.id)}/${h.ups.length}`); afford(up.b, u.cost, s.fans);
}
/* ---------- Lucky things ---------- */

const charmRows = E.CHARMS.map((c) => {
  const r = row(c.name, c.id); put(r.fact, c.does); const words = () => `*${c.name}.* ${c.does}.`; tip(r.b, () => (boards() ? words() : c.say), c.id);
  r.b.addEventListener('click', () => { if (s.luck.includes(c.id)) return; if (c.horns <= E.horns(s) && !sure(r.b, words(), c.id)) return; if (!E.getCharm(s, c.id)) { refuse(r.b); return; } play('gear'); say(`*${c.name}.* ${c.say}`, c.id); change(); checkTrophies(); drawShop(); save(); });
  $('charm-list').append(r.b); return { ...r, c };
});
// A thing you get once and keep: a price until then, a tick after.
function drawKept(r, got, price, cost, purse) { flag(r.b, 'done', got); put(r.cost, got ? '' : boards() ? price.replace(' ·', '') : price); put(r.own, got ? '✓' : ''); if (got) { flag(r.b, 'can', false); r.b.style.setProperty('--p', 0); } else afford(r.b, cost, purse); }
const BRIEF = { foot: 'Rabbit’s foot', clover: 'Four-leaf pick' }; // where a tile has one line for the name
function drawLuck() {
  const have = E.horns(s); const { brief } = board('luck', charmRows.length); put($('horns2'), have.toLocaleString('en-US')); put($('luck-how'), `Catch gold during a ★ solo and you’re lucky: picks ×2 for ${E.luckLasts(s)} seconds.`);
  for (const r of charmRows) put(r.title, (brief && BRIEF[r.c.id]) || r.c.name); for (const r of charmRows) drawKept(r, s.luck.includes(r.c.id), `${r.c.horns} horns ·`, r.c.horns, have);
  fitNames('luck');
}

/* ---------- What’s new in the shop ---------- */

// Everything you can pay for right now gets a number on its tab, and one message per tour.
let told = null; let hornsSeen = 0;
function news() {
  const won = E.hornsWon(s); if (told && won - hornsSeen > 1) { const { W, H } = show.size; const words = `+${won - hornsSeen} horns`; const how = { size: 20, color: skin().acc, life: 1.8 }; if (show.lane) climb(show.head + 80, words, { ...how, life: 1.1, rise: 70 }); else show.float(beside(W / 2 + rand(-90, 90)), H * 0.42 + big() * 3.6, words, { ...how, rise: 40 }); } hornsSeen = won;
  const all = E.lineup(s); const have = E.horns(s); const ready = { crew: [], heroes: [], luck: [], vest: [] };
  for (const h of E.HEROES) {
    if (!all.includes(h.id)) { if (h.horns <= have) ready.heroes.push({ key: h.id, pic: h.id, title: `You can unlock ${h.name}`, words: `Heroes tab · ${h.horns} horns` }); continue; }
    const u = E.nextUp(s, h.id); if (u && u.cost <= s.fans) ready.heroes.push({ key: `${h.id}${E.levelOf(s, h.id)}`, pic: h.id, title: `Upgrade ready: ${h.name}`, words: `${u.name} · ${E.short(u.cost, true)} fans` });
  }
  if (all.length) for (const c of E.CHARMS) if (!s.luck.includes(c.id) && c.horns <= have) ready.luck.push({ key: `luck-${c.id}`, pic: c.id, title: `You can get ${c.name}`, words: `Luck tab · ${c.horns} horns` });
  for (const p of E.PATCHES) if (!s.patches.includes(p.id) && p.cost <= s.thread) ready.vest.push({ key: `sew-${p.id}`, pic: 'vest', title: `You can sew ${p.name}`, words: `Vest tab · ${p.cost} m` });
  for (const p of E.afterBreakUp(s).pays) ready.vest.push({ key: `vest-${p.id}`, pic: 'vest', title: p.name, words: 'A break-up would pay for this patch' });
  for (const c of E.CREW) if (known(c) && s.all - s.run < c.cost * 0.6 && c.id !== 'mum') ready.crew.push({ key: `crew-${c.id}`, pic: c.id, title: `New in Crew: ${c.name}`, words: c.say });
  for (const id of ['heroes', 'luck', 'vest']) { const b = $(`badge-${id}`); const n = ready[id].length; if (b.hidden === n > 0) b.hidden = !n; put(b, String(n)); }
  const list = Object.values(ready).flat(); if (!told) { told = new Set(list.map((r) => r.key)); return; }
  for (const [id, many] of [['crew', ''], ['heroes', 'things for your heroes'], ['luck', 'lucky things'], ['vest', 'patches within reach']]) {
    const fresh = ready[id].filter((r) => !told.has(r.key)); for (const r of fresh) told.add(r.key); if (tab === id || !fresh.length) continue;
    if (fresh.length > 1 && many) toast(`${fresh.length} ${many}`, `Look in the ${id[0].toUpperCase()}${id.slice(1)} tab`, fresh[0].pic); else for (const r of fresh.slice(-1)) toast(r.title, r.words, r.pic);
  }
}

$('home-lead').prepend(icon('star'));
const bandRows = E.BANDS.map((b, i) => {
  const n = btn('band'); const who = el('i', 'who'); const locals = E.HEROES.filter((h) => E.atHome(h.id, b.id)); who.append(...(locals.length > 2 ? ['horns'] : locals.map((h) => h.id)).map(art)); n.append(el('b', '', b.name), el('span'), who); n.style.setProperty('--c', WORLDS[b.id].ui.acc); n.style.setProperty('--b', WORLDS[b.id].ui.panel); n.style.setProperty('--f', WORLDS[b.id].head); n.style.setProperty('--w', WORLDS[b.id].weight || 400);
  tip(n, () => (!boards() ? '' : !E.metBand(s, i) ? `${i > rank + 1 ? '*Who* could it be? ' : ''}Needs *${E.short(b.at)} fans* ever.` : `${b.say}${locals.length ? ` ★ *${locals.length > 2 ? 'Everyone' : locals.map((h) => h.name).join(', ')}*` : ''}`), locals.length > 2 ? 'horns' : locals[0].id);
  n.addEventListener('click', () => { if (!E.metBand(s, i)) { refuse(n); return; } s.theme = i === rank ? '' : b.id; dress(); telemetry.trackBandSelect(band()); play('riff', b.id); drawSolos(); drawCombo(); drawBands(); save(); }); $('band-list').append(n); return { n, b, i };
});
const trophyTiles = E.TROPHIES.map((t) => { const b = btn(''); b.append(art(t.icon || 'cup')); const words = () => (s.trophies.includes(t.id) ? `*${t.name}:* ${t.how}` : `*Not yet:* ${t.how}`); tip(b, words, t.icon || 'cup'); b.addEventListener('click', () => say(words(), t.icon || 'cup')); $('trophy-list').append(b); return { t, b, words }; });
$('cups').append(icon('cup'), ''); const turnCase = (on) => { flag($('bands'), 'cased', on); $('cups').setAttribute('aria-pressed', String(on)); };
$('cups').addEventListener('click', () => { turnCase($('cups').getAttribute('aria-pressed') !== 'true'); say(); });
function drawBands() {
  board('bands', bandRows.length);
  for (const { n, b, i } of bandRows) { const met = E.metBand(s, i); n.hidden = !boards() && !met && i > rank + 2; flag(n, 'dark', !met); n.lastChild.hidden = !met; n.setAttribute('aria-pressed', String(band() === b.id)); put(n.firstChild, !met && i > rank + 1 ? '???' : b.name); put(n.children[1], met ? plain(b.say) : `${E.short(b.at)} fans ever`);
    // Every band has its own lettering, and a phone may not have the same fonts: the name shrinks until it fits.
    const { style } = n.firstChild; style.fontSize = ''; if (boards() && n.clientHeight) for (let px = 16; px > 8; px -= 0.5) { style.fontSize = `${px}px`; if (n.firstChild.scrollWidth <= n.firstChild.clientWidth && n.firstChild.offsetHeight <= n.clientHeight - 6) break; }
  }
  put($('trophy-lead'), `Trophies: ${s.trophies.length} of ${E.TROPHIES.length} · +1% each`); put($('cups').lastChild, `${s.trophies.length}/${E.TROPHIES.length}`);
  // The case fits as well: as many to a row as makes them biggest.
  if (boards() && room.h) { let best = 0; let across = 16; for (let n = 6; n < 40; n += 1) { const size = Math.min((room.w - 8) / n, (room.h - 5) / Math.ceil(E.TROPHIES.length / n)); if (size > best) { best = size; across = n; } } const { style } = $('trophy-list'); style.setProperty('--cups', across); style.setProperty('--cup', `${Math.floor(((room.h - 5) / Math.ceil(E.TROPHIES.length / across) - 3) * 4) / 4}px`); }
  for (const { t, b, words } of trophyTiles) { flag(b, 'dark', !s.trophies.includes(t.id)); b.setAttribute('aria-label', plain(words())); }
}

const TINTS = ['#c2202f', '#3f5f8f', '#ffb02a', '#2f9a5a', '#7a3fd0', '#e8e4da', '#ff549c', '#1fb5a8', '#d9632a', '#8a8f9a', '#f2d024', '#5ce1ff', '#b98cff'];
const PICS = { amps: 'mum', callus: 'horns', loop: 'list', magnet: 'pick', robot: 'qc', encore: 'fire', long: 'string', keep: 'pedal', friends: 'cup', bulk: 'van', loud: 'ear', legend: 'vest', doors: 'beast', god: 'hole', cases: 'parcel', sing: 'mic', floor: 'volcano', skull: 'skull', layer: 'vest' };
function patchRow(id, name, i) {
  const r = row(name, 'vest'); const c = r.b.firstChild; c.width = 24; const g = c.getContext('2d'); rect(g, '#0b0910', 1, 3, 22, 18); rect(g, TINTS[i % TINTS.length], 2, 4, 20, 16); for (let x = 3; x < 21; x += 3) { rect(g, '#fff8', x, 5, 2, 1); rect(g, '#fff8', x, 18, 2, 1); } g.drawImage(icon(PICS[id]), 5, 5, 14, 14); return r;
}
const metres = (n) => `${n < 1e7 ? n.toLocaleString('en-US') : E.short(n)} m`; const thread = (n) => `${metres(n)} of thread`;
const patchRows = E.PATCHES.map((p, i) => {
  const r = patchRow(p.id, p.name, i); put(r.fact, p.does); const words = () => (boards() ? `*${p.name}.* ${p.does}.` : p.does); tip(r.b, words, 'vest');
  r.b.addEventListener('click', () => { if (s.patches.includes(p.id)) return; if (p.cost <= s.thread && !sure(r.b, words(), 'vest')) return; if (!E.sew(s, p.id)) { refuse(r.b); return; } play('gear'); change(); lineUp(); drawShop(); save(); });
  return { ...r, p };
});
// The one that never runs out.
const layerRow = patchRow('layer', 'Another layer', 5); put(layerRow.fact, 'Everything ×1.5, every time'); tip(layerRow.b, () => (boards() ? '*Another layer.* Everything ×1.5, every time.' : 'Sewn over all the others. There is always room for one more.'), 'vest');
layerRow.b.addEventListener('click', () => { if (E.layerCost(s) <= s.thread && !sure(layerRow.b, '*Another layer.* Everything ×1.5, every time.', 'vest')) return; if (!E.sewLayer(s)) { refuse(layerRow.b); return; } play('gear'); change(); drawShop(); save(); });
// What you still need comes first. Only sorted when the tab opens, so no row jumps under your finger.
const sortVest = () => { const has = (r) => s.patches.includes(r.p.id); const by = (a, b) => a.p.cost - b.p.cost; $('patch-list').replaceChildren(...[...patchRows.filter((r) => !has(r)).sort(by), layerRow, ...patchRows.filter(has).sort(by)].map((r) => r.b)); };
function drawVest() {
  const { gain, stronger, pays } = E.afterBreakUp(s); const each = s.patches.includes('legend') ? 5 : 3; const next = E.PATCHES.filter((p) => !s.patches.includes(p.id) && p.cost > s.thread).sort((a, b) => a.cost - b.cost)[0];
  put($('split-lead'), gain ? `Break up now and you get ${thread(gain)}. Everything ${stronger < 1.1 ? `+${Math.max(1, Math.floor((stronger - 1) * 100))}%` : `×${E.short(stronger)}`} for good.` : 'A break-up needs a bigger audience.');
  put($('split-next'), !gain ? `${E.short(s.run)} of ${fans(E.BREAKUP)} this tour` : pays.length ? `It pays for ${pays.slice(0, 2).map((p) => `“${p.name}”`).join(pays.length > 2 ? ', ' : ' and ')}${pays.length > 2 ? ` and ${pays.length - 2} more` : ''}.` : next ? `Next patch: “${next.name}”, ${metres(next.cost)}.` : `Next layer: ${metres(E.layerCost(s))}.`);
  $('split').setAttribute('aria-disabled', String(!gain)); $('thread-lead').hidden = !s.threadEver; const more = s.threadEver * each; put($('thread-lead'), `${thread(s.thread)} to sew with · everything ${more < 900 ? `+${E.short(more)}%` : `×${E.short(1 + more / 100)}`}`);
  for (const r of patchRows) drawKept(r, s.patches.includes(r.p.id), `${metres(r.p.cost)} ·`, r.p.cost, s.thread);
  layerRow.b.hidden = s.patches.length < 12 && !s.layers; put(layerRow.cost, `${metres(E.layerCost(s))}${boards() ? '' : ' ·'}`); put(layerRow.own, s.layers ? String(s.layers) : ''); afford(layerRow.b, E.layerCost(s), s.thread);
  const { cells } = board('vest'); let place = 1; for (const b of $('patch-list').children) if (!b.hidden) { flag(b, 'over', place >= cells); place += 1; } fitNames('vest');
}
// What the line says on a page while there is nothing else to say.
const STANDING = {
  heroes: () => ['horns', E.lineup(s).length === E.HEROES.length ? 'Combo: 2 things at once *×2*, 3 *×5*, 4 *×15*, 5 *×50*' : `You have *${E.horns(s).toLocaleString('en-US')} horns*. More from bands, gold, luck, trophies and aliens.`],
  luck: () => ['clover', `You have *${E.horns(s).toLocaleString('en-US')} horns*. Gold during a *★ solo* makes picks *×2* for ${E.luckLasts(s)} seconds.`],
  bands: () => ($('cups').getAttribute('aria-pressed') === 'true' ? ['cup', 'Every *trophy* makes everything *1%* stronger.'] : ['star', 'On this stage a *★ solo* counts *twice* in a combo.']),
  vest: () => { const { gain, stronger } = E.afterBreakUp(s); return ['vest', gain ? `Break up for *${metres(gain)} of thread* and everything *${stronger < 1.1 ? `+${Math.max(1, Math.floor((stronger - 1) * 100))}%` : `×${E.short(stronger)}`}*. You have ${metres(s.thread)}.` : `A break-up takes *${fans(E.BREAKUP)}*, you have ${E.short(s.run)}. Thread: ${metres(s.thread)}.`]; },
};

const TABS = ['crew', 'gear', 'heroes', 'luck', 'bands', 'vest']; let tab = 'crew';
function openTab(id) {
  tab = id;
  for (const t of TABS) { const b = $(`tab-${t}`); const on = t === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) b.classList.remove('new'); $(t).hidden = !on; }
  document.querySelector('.pages').scrollTop = 0; saidFor = 0; facts = true; newsIn = 9; $('cups').hidden = id !== 'bands'; turnCase(false); if (id === 'bands') drawBands(); if (id === 'vest') sortVest(); drawShop();
}
for (const t of TABS) {
  $(`tab-${t}`).addEventListener('click', () => openTab(t));
  $(`tab-${t}`).addEventListener('keydown', (e) => { const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!step) return; const open = TABS.filter((x) => !$(`tab-${x}`).hidden); const to = open[(open.indexOf(t) + step + open.length) % open.length]; openTab(to); $(`tab-${to}`).focus(); });
}
function drawShop() {
  const shop = $('shop'); flag(shop, 'board', boards()); const ready = s.run >= 8 || s.tours > 1 || root.classList.contains('upright'); if (shop.hidden === ready) shop.hidden = !ready; if (!ready) return;
  const vest = s.run >= E.BREAKUP * 0.05 || s.tours > 1; if ($('tab-vest').hidden === vest) $('tab-vest').hidden = !vest; const lucky = s.heroes.length > 0; if ($('tab-luck').hidden === lucky) $('tab-luck').hidden = !lucky;
  if (tab === 'crew') drawCrew(); if (tab === 'heroes') drawHeroes(); if (tab === 'luck') drawLuck(); if (tab === 'vest') drawVest(); drawGear(); news(); drawLine();
}

/* ---------- Menu, starting over ---------- */

// Browsers only fill the screen after a tap, so a phone does it with the first one: at touchend,
// because two fingers tapping fast make no click. Whoever leaves through the menu stays out.
// Computers have a key for it, an iPhone cannot do it at all.
const full = $('full'); let tries = document.fullscreenEnabled && touch.matches ? 3 : 0; full.hidden = !tries;
const onPhone = () => Math.min(window.screen.width, window.screen.height, win.w) < 500;
const fill = () => root.requestFullscreen({ navigationUI: 'hide' });
document.addEventListener('fullscreenchange', () => put(full, document.fullscreenElement ? 'Leave full screen' : 'Full screen'));
window.addEventListener('touchend', (e) => { if (!tries || s.framed || document.fullscreenElement || !onPhone() || full.contains(e.target)) return; tries -= 1; fill().then(() => { tries = 0; }, () => {}); });
full.addEventListener('click', () => {
  toggleMenu(false); tries = 0; const leave = !!document.fullscreenElement; if (onPhone()) { s.framed = leave; save(); }
  (leave ? document.exitFullscreen() : fill()).catch(() => {});
});
const mute = $('sound'); const volume = $('volume');
function drawSound() { setSound(s.sound ? s.volume : 0); put(mute, s.sound ? 'Mute' : 'Unmute'); flag(mute, 'on', !s.sound); volume.value = s.sound ? s.volume * 100 : 0; }
mute.addEventListener('click', () => { s.sound = !s.sound; wake(); drawSound(); if (s.sound) play('gear'); tell('ear', s.sound ? '*Sound on.* The neighbour is packing.' : '*Muted.* The neighbour sent flowers.'); save(); });
volume.addEventListener('input', () => { wake(); setSound(volume.value / 100); });
volume.addEventListener('change', () => { const v = volume.value / 100; s.sound = v > 0; if (v) s.volume = v; drawSound(); play('gear'); save(); });
function toggleMenu(open = $('menu').hidden) { $('menu').hidden = !open; $('start').setAttribute('aria-expanded', String(open)); }
$('start').addEventListener('click', () => toggleMenu());
document.addEventListener('pointerdown', (e) => { if (!$('menu').hidden && !e.target.closest('#menu, #start')) toggleMenu(false); });
$('reset').addEventListener('click', async () => {
  toggleMenu(false);
  const yes = await ask({ title: 'Start over', lines: ['Delete everything?', 'Fans, bands, heroes, vest. Back to one string.'], pic: 'string', buttons: [['Delete everything', true], ['Keep playing', false, 'hot']] });
  if (!yes) return;
  const { sound, volume: loud, framed } = s; store.del(E.SAVE_KEY); store.del(E.BACKUP_KEY); s = E.fresh(); Object.assign(s, { sound, volume: loud, framed }); endless = false; begin();
});

let splitting = false;
$('split').addEventListener('click', async () => {
  const gain = E.threadGain(s.run); if (!gain) { refuse($('split')); return; }
  const yes = await ask({ title: 'Creative differences', lines: ['Break up the band?', `You get ${thread(gain)} to sew patches with.`, 'Fans, crew and gear go. Bands, trophies and patches stay.'], pic: 'vest', buttons: [['Break up', true, 'hot'], ['Not yet', false]] });
  if (!yes || splitting) return;
  splitting = true; play('split'); shout('IT’S OVER', 'He said the riff was “fine”', 2.4); show.shake(20); show.effect('pyro', 2.4); document.body.classList.add('split');
  await new Promise((done) => { setTimeout(done, still() ? 600 : 2100); });
  document.body.classList.remove('split'); const got = E.breakUp(s); telemetry.trackBreakUp(s.tours); begin(); openTab('vest'); toast('Reunion tour!', `${thread(got)}. Sew something.`, 'vest'); checkTrophies(); save(); splitting = false;
});

/* ---------- Time ---------- */

const stretch = (sec) => { const h = Math.floor(sec / 3600); const m = Math.floor((sec % 3600) / 60); return h >= 48 ? `${Math.floor(h / 24)} days` : [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(' '); };
function welcomeBack(gap) {
  const n = E.awayEarnings(s, gap); s.longestAway = Math.max(s.longestAway, Math.floor(gap)); if (n < 1) return;
  E.earn(s, n); change(); const limit = now().awayHours;
  ask({ title: 'While you slept in the van', lines: [`+${fans(n)}`, `The crew kept going for ${stretch(Math.min(gap, limit * 3600))}.${gap > limit * 3600 ? ' Then they fell asleep too.' : ''}`], pic: 'van', buttons: [['Good crew', 0, 'hot']] }).then(checkTrophies);
}
let robot = 0;
function live(dt) {
  const r = now(); E.earn(s, r.ups * dt);
  if (r.auto) { robot += dt * r.auto; if (document.hidden) { E.earn(s, Math.floor(robot) * r.click); robot %= 1; } while (robot >= 1) { robot -= 1; strike({ auto: true }); } }
  sinceTap += dt; if (held) held += dt;
  if (sinceTap > 0.12) heat = Math.max(0, heat - dt * (sinceTap > 0.7 ? 0.24 : 0.09));
  if (heat > 0.9) { holding += dt; if (holding > s.heatHold) s.heatHold = holding; } else holding = 0;
  if (boosts.length) { const n = boosts.length; const hold = stopped(); for (const b of boosts) if (!hold || b.hold) b.left -= dt; boosts = boosts.filter((b) => b.left > 0); if (boosts.length !== n) { change(); drawCombo(); } }
  if (luck && !stopped() && (luck.left -= dt) <= 0) { luck = null; change(); drawCombo(); }
}
// Pay for the time since the last call, however long that was.
function catchUp() {
  const t = Date.now(); let gap = (t - paidUntil) / 1000; paidUntil = t;
  if (!(gap > 0) || elsewhere) return 0;
  if (gap > 120) { boosts = []; luck = null; show.crowd.raise(0); if (act) { act = null; offStage(); } queue.length = 0; for (const id in rest) rest[id] -= gap; change(); drawCombo(); welcomeBack(gap); return 0; }
  const dt = gap; while (gap > 0) { const k = Math.min(0.5, gap); live(k); stepSolo(k); gap -= 0.5; } return dt;
}
let slow = 0; let newsIn = 6; let saveIn = 15; let titleIn = 0;
function tick() {
  const dt = catchUp(); checkClimb(); slow += dt; saveIn -= dt; titleIn -= dt;
  if (saveIn < 0) { saveIn = 15; save(); }
  if (titleIn < 0) { titleIn = 1; document.title = s.run >= 1 ? `${fans(s.fans)} — Kvlt Following` : 'Kvlt Following — mafium'; }
  return dt;
}

let shownHeat = -1; let prev = 0; let shownSize = 0;
const unitOf = (word) => (!word ? (s.fans >= 1 && s.fans < 2 ? 'fan' : 'fans') : show.lane && word.length > 11 ? word : `${word} fans`);
// Every digit gets the same room, so the number never wobbles while it counts.
function drawDigits(text) {
  const box = $('digits'); if (box.children.length !== text.length) box.replaceChildren(...[...text].map(() => el('i')));
  [...text].forEach((c, i) => { const n = box.children[i]; if (n.textContent !== c) { n.textContent = c; flag(n, 'dot', c < '0'); } });
}
// On a phone the band's name and the number share a line. Names get the room that the longest number
// leaves, and one size at which all of them fit, so nothing moves from band to band or as you grow.
function fitTitle() {
  const name = $('onstage'); const { style } = name; style.width = ''; style.removeProperty('--title'); if (!show.lane) return;
  const had = name.textContent; const count = $('digits').parentNode; let most = 0; drawDigits('888.888');
  for (let i = 0; i < 22; i += 1) { put($('unit'), unitOf(E.longNumber(10 ** (i * 3 + 1)).word)); most = Math.max(most, count.offsetWidth); }
  const { width } = getComputedStyle(name.parentNode); style.width = `${parseFloat(width) - 16 - most - 10}px`; // its padding and the gap
  for (let px = 19; px >= 12; px -= 0.5) { style.setProperty('--title', `${px}px`); if ([...E.BANDS, WORLDS.doomsday].every((b) => { put(name, b.name); return name.scrollWidth <= name.clientWidth && name.offsetHeight <= 31; })) break; }
  put(name, had);
}
// Sixty pictures a second are plenty, also on screens that could do 120. While nobody has touched
// anything for a while and nothing is going on, half of that will do and saves a lot of battery.
const least = () => (sinceTap > 30 && !act && !raid && !nag && !flying.length && !boosts.length && !poster ? 30 : 9.5);
function frame(t) {
  requestAnimationFrame(frame); if (elsewhere || t - prev < least()) return;
  const dt = Math.min(0.1, Math.max(0, (t - prev) / 1000)); prev = t; tick();
  const { digits, word } = E.longNumber(s.fans); drawDigits(digits); put($('unit'), unitOf(word));
  if (digits.length !== shownSize) { shownSize = digits.length; $('digits').style.setProperty('--n', Math.max(5, shownSize)); }
  for (const f of [...flying]) f.move(dt); if (nag) nag.age(dt); nextCry();
  const calmNow = !splitting && !$('box').open;
  if (raid && calmNow) raid.step(dt);
  if (calmNow) {
    // On Gojira's stage a whale swims over now and then and drops a few fans.
    if (look() === 'gojira' && !raid && (whaleIn -= dt) < 0) { whaleIn = rand(60, 90); show.effect('whale', 11); const n = E.earn(s, now().plain * 10); if (n) setTimeout(() => { const { W, H } = show.size; show.float(W * 0.5, H * 0.4, `+${E.short(n)}`, { size: 24, color: WORLDS.gojira.ui.acc, life: 1.8, rise: -50 }); show.burstAt(W * 0.5, H * 0.38, 20, true); }, 5500); }
    if (!pickInAir() && !raid && s.run >= 60 && (goldIn -= dt) < 0) sendGold();
    // The drumstick likes company: it waits a little for something to be running.
    if (!raid && (endless || (hasDrummer() && s.picks >= 2)) && !flying.some((f) => f.kind === 'stick') && (stickIn -= dt) < 0 && (things().length || stickIn < -30 || (endless && sinceTap < 30))) fly('stick');
    if (!nag && !raid && s.run >= 2000 && (nagIn -= dt) < 0) sendNag();
    if (!raid && !act?.guest && !flying.some((f) => !endless || f.kind !== 'stick') && !nag && !poster && s.run >= 20e3 && sinceTap < 20 && (raidIn -= dt) < 0) sendRaid();
  }
  const drummer = hasDrummer() && raid?.victim !== 'drummer';
  const drumming = drummer && stopped(); groove(drummer && (heat > 0.22 || !!act || drumming), (name) => { show.beat(name); if (drumming) play('drum', name); if (act?.id === 'qais') act.count += 1; }, drumming);
  const h = Math.round(heat * 110) / 10; if (h !== shownHeat) { shownHeat = h; const d = $('dial'); d.firstElementChild.style.rotate = `${-135 + heat * 270}deg`; put($('dial-x'), heat > 0.12 ? `×${heatX().toFixed(1)}` : ''); flag(d, 'eleven', h >= 11); }
  if (!$('combo').hidden) drawTotal();
  const on = things(); show.frame(dt, { heat, boost: on.length > 0, combo: on.length, pit: on.includes('pit'), wild: (on.includes('break') ? 1 : 0) + Math.max(0, on.length - 2) * 0.6 });
  if (slow > 0.2) {
    newsIn -= slow; saidFor -= slow; slow = 0; const r = now(); put($('rate'), r.ups > 0 ? `${E.short(r.ups)} per second` : ''); put($('venue'), r.ups > 0 ? (r.crewX > 1 ? `×${E.short(r.crewX)} now` : E.VENUES[venue].name) : ''); drawShop(); drawSolos(); drawCombo(); crowdIn();
    const nextBand = E.BANDS[rank + 1]; $('next').hidden = !nextBand || s.run < 8;
    if (nextBand) { put($('next-name'), nextBand.name); const k = E.bandProgress(s); $('next-bar').firstElementChild.style.width = `${(k * 100).toFixed(1)}%`; $('next-bar').setAttribute('aria-valuenow', Math.round(k * 100)); }
    if (dirty) { dirty = false; checkTrophies(); } if (newsIn < 0) { newsIn = rand(8, 12); facts = !facts; paper = headline(s, look()); drawLine(); }
  }
}
// Screen readers get the count now and then, not sixty times a second.
setInterval(() => { put($('spoken'), fans(s.fans)); if (s.heatHold >= 30 || s.crits >= 100) checkTrophies(); }, 5000);
// Browsers stop drawing tabs nobody can see; keep the crew paid anyway.
setInterval(() => { if (!elsewhere && performance.now() - prev > 900) tick(); }, 1000);
const catchUpQuietly = () => { if (Date.now() - paidUntil < 120e3) catchUp(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); catchUpQuietly(); save(); });
window.addEventListener('pagehide', () => { catchUpQuietly(); save(); });
// Two open tabs would overwrite each other, so the older one steps aside.
window.addEventListener('storage', (e) => {
  if (e.key !== E.SAVE_KEY || !e.newValue || elsewhere) return;
  elsewhere = true; ask({ title: 'Double booked', lines: ['The band is playing in another tab.'], pic: 'tour', buttons: [['Play here', 0, 'hot']] }).then(() => { elsewhere = false; s = load(); start(); });
});

/* ---------- The logo. It is meant to be unreadable. ---------- */

function drawLogo() {
  const c = $('logo'); const W = 320; const H = 120; c.width = W; c.height = H; const g = c.getContext('2d'); const ink = '#f2efe6';
  const root = (x, y, len, a, d) => { const x2 = x + Math.cos(a) * len; const y2 = y + Math.sin(a) * len; line(g, ink, x, y, x2, y2, d < 1 ? 2 : 1); line(g, ink, W - x, y, W - x2, y2, d < 1 ? 2 : 1); if (d < 4) for (const k of [-1, 1]) if (Math.random() > 0.18) root(x2, y2, len * rand(0.45, 0.8), a + k * rand(0.2, 0.75), d + 1); };
  const thick = heavy(g); g.fillStyle = ink; g.textAlign = 'center'; g.font = `${thick} 44px ${WORLDS.garage.head}`; g.fillText('KVLT', W / 2, 62); g.font = `${thick} 22px ${WORLDS.garage.head}`; g.fillText('FOLLOWING', W / 2, 84);
  for (let i = 0; i < 9; i += 1) { root(W / 2 - 6 - i * 7, 32, rand(6, 15), -Math.PI / 2 - i * 0.12, 0); root(W / 2 - 4 - i * 8, 82, rand(6, 13), Math.PI / 2 + i * 0.13, 0); }
  for (let i = 0; i < 5; i += 1) root(W / 2 - 44, 40 + i * 9, rand(14, 30), Math.PI + rand(-0.3, 0.3), 0);
  poly(g, ink, smooth([[W / 2 - 3, 84], [W / 2 + 3, 84], [W / 2 + 1, 112], [W / 2 - 1, 112]], 3));
}

/* ---------- Start ---------- */

function begin() {
  told = null; boosts = []; luck = null; act = null; queue.length = 0; for (const id in rest) delete rest[id]; heat = 0; holding = 0; goldIn = 35; stickIn = endless ? 2 : 140; nagIn = 70; raidIn = 150; gearKey = null; raid = null; flying = []; nag = null; stacked = 0; turns.length = 0;
  box.classList.remove('raided'); $('visitors').replaceChildren(); $('popups').replaceChildren(); $('owned').replaceChildren(); poster?.remove(); poster = null; clearTimeout(raising); document.querySelectorAll('.raid').forEach((n) => n.remove()); show.clear();
  rank = s.top; venue = E.venueOf(s); change(); dress(); lineUp(); // bands reached while nobody was here are still to be celebrated
  telemetry.syncState({ heroes: E.lineup(s), top: E.BANDS[rank]?.id || 'garage', active: band(), tourCount: s.tours });
  drawCombo(); drawAmount(); drawSound(); say();
  const cold = s.all < 1; flag(document.body, 'cold', cold); $('hint').hidden = !cold; if (cold) drawLogo(); paper = headline(s, band()); saidFor = 0; if (tab !== 'crew') openTab('crew'); else drawShop();
}
function start() {
  const away = s.seen ? (Date.now() - s.seen) / 1000 : 0; paidUntil = Date.now(); begin();
  if (away > 60) welcomeBack(away); else if (away > 0) E.earn(s, now().plain * away);
  checkClimb(); save();
}
const css = (name) => parseFloat(getComputedStyle(box).getPropertyValue(name)) || 0;
const fit = () => { show.resize(css('--sky')); lineUp(); const b = show.guitarBox; const at = show.tapBox; const { W, H } = show.size; const pad = Math.min(48, W * 0.06);
  // One box for the guitar and for whoever takes its place, so the target never moves.
  const left = Math.max(0, at.x - pad); const top = Math.max(H * 0.42, at.y - pad / 2); Object.assign(guitar.style, { left: `${left}px`, top: `${top}px`, width: `${Math.min(W, at.x + at.w + pad) - left}px`, height: `${Math.min(H, at.y + at.h + pad) - top}px` });
  box.style.setProperty('--mid', `${b.y + b.h / 2}px`);
  const edge = css('--edge'); const c = Math.max(95, Math.min(b.y + b.h / 2 - 46, H - 138)); show.lane = edge ? { from: edge, to: W - 56, top: c, bottom: c + 94 } : null;
  fitTitle(); nag?.place(); };
// A phone can fold, turn or leave full screen, and a "desktop site" may settle a moment after the page has its size.
const measure = () => { win = fitPage(); fit(); drawShop(); };
new ResizeObserver(fit).observe(box); for (const on of [window, window.visualViewport]) on?.addEventListener('resize', measure);
new ResizeObserver(([e]) => { room = { w: e.contentRect.width, h: e.contentRect.height }; if (tab === 'bands') drawBands(); drawShop(); }).observe(document.querySelector('.pages'));
show.resize(); start(); fit();
requestAnimationFrame((t) => { prev = t; requestAnimationFrame(frame); });
