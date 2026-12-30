import * as R from './sim.js?v=8';
import { createView, describeVenue } from './view3d.js?v=19';
import { getPortrait3D, onPortraitsReady } from './fighters3d.js?v=18';
import { createDuel } from './duel.js?v=8';
import { connect, newCode, isCode } from './link.js?v=4';
import { icon } from '../kvlt/draw.js?v=29';
import { WORLDS } from '../kvlt/bands.js?v=29';
import { play, wake, hush, setSound, setTune } from '../kvlt/sound.js?v=29';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const touch = matchMedia('(pointer: coarse)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const view = createView($('view'), $('words'), () => calm.matches, (() => { try { return sessionStorage.getItem('stage-dive-plain') === '1'; } catch { return false; } })());
const ROSTER = ['saad', 'sharkas', 'clem', 'adi'];
const NAME = { saad: 'Saad', sharkas: 'Adam', clem: 'Clem', adi: 'Adi' };
const other = (who) => ROSTER[(ROSTER.indexOf(who) + 1) % ROSTER.length];
const pickOne = (l) => l[Math.floor(Math.random() * l.length)];
const put = (n, words) => { if (n.textContent !== words) n.textContent = words; };
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private window */ } return null; };

// home: two computers fight in the background · warm: you and a computer, until your friend is here · pair: two people, one keyboard · online
let mode = 'home'; let me = -1; let s = R.create(Math.floor(Math.random() * 2 ** 31) || 1, ['clem', 'saad']); let duel = null; let line = null; let code = '';
const savedWho = store('stage-dive-who');
let mine = ROSTER.includes(savedWho) ? savedWho : 'saad';
let rival = other(mine);
let minds = [{ r: 5 }, { r: 9 }]; let stuck = 0; let wantsMore = false; let solos = 0;

/* ---------- Buttons ---------- */

const L = R.LEFT; const Q = R.RIGHT; const J = R.JUMP; const B = R.DOWN; const [X, F, G, Z] = [R.HIT, R.SHOOT, R.DASH, R.SOLO];
const ALONE = { ArrowLeft: L, ArrowRight: Q, ArrowUp: J, ArrowDown: B, KeyA: L, KeyD: Q, KeyW: J, KeyS: B, Space: J, KeyJ: X, KeyK: F, KeyL: G, KeyI: Z, KeyZ: X, KeyX: F, KeyC: G, KeyV: Z, ShiftLeft: G, ShiftRight: G };
const PAIR = [{ KeyA: L, KeyD: Q, KeyW: J, KeyS: B, KeyF: X, KeyG: F, KeyH: G, KeyT: Z }, { ArrowLeft: L, ArrowRight: Q, ArrowUp: J, ArrowDown: B, KeyK: X, KeyL: F, Semicolon: G, KeyO: Z }];
const down = new Set(); const fingers = new Map();
const press = (map) => { let b = 0; for (const k of down) b |= map[k] || 0; return b; };
const own = () => { let b = press(ALONE); for (const f of fingers.values()) b |= f; return b | (wantsMore ? R.AGAIN : 0); };

addEventListener('keydown', (e) => {
  const known = mode === 'pair' ? PAIR[0][e.code] || PAIR[1][e.code] : ALONE[e.code];
  if (!known || mode === 'home' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, output')) return;
  if (e.target.closest?.('button, a') && e.code !== 'Enter' && e.code !== 'Space') e.target.blur?.();
  else if (e.target.closest?.('button, a')) return;
  e.preventDefault(); wake(); down.add(e.code);
});
$('screen').addEventListener('pointerdown', () => { if (document.activeElement?.closest?.('button, a')) document.activeElement.blur(); });
addEventListener('keyup', (e) => { down.delete(e.code); });
addEventListener('blur', () => { down.clear(); fingers.clear(); letGo(); });
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) $('sound').click(); });

const PADS = { hit: X, jump: J, shoot: F, dash: G, solo: Z };
let page = fitPage();
// Where a touch or a box is on the page as the player sees it, also when the page lies on its side.
const spot = (x, y) => (page.turned ? [y, innerWidth - x] : [x, y]);
const boxOf = (n) => { const r = n.getBoundingClientRect(); return page.turned ? { left: r.top, top: innerWidth - r.right, right: r.bottom, bottom: innerWidth - r.left, width: r.height, height: r.width } : r; };
const light = () => {
  let b = 0; for (const f of fingers.values()) b |= f;
  for (const id in PADS) $(id).classList.toggle('on', !!(b & PADS[id]));
};
// The round buttons: a thumb takes the nearest one, also when it lands a little beside it.
const touched = (e) => {
  const [x, y] = spot(e.clientX, e.clientY); let best = 1.35; let bit = 0;
  for (const id in PADS) { const r = boxOf($(id)); const far = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2) / (r.width / 2); if (far < best) { best = far; bit = PADS[id]; } }
  fingers.set(e.pointerId, bit); light();
};
// The stick comes to wherever the thumb goes down, and follows a thumb that goes further than its rim.
const REACH = 46; const base = $('stick').querySelector('.base'); const knob = base.firstElementChild; let thumb = null;
const steer = (e) => {
  const [x, y] = spot(e.clientX, e.clientY); const { k } = page;
  if (!thumb) thumb = { id: e.pointerId, x, y };
  let dx = (x - thumb.x) / k; let dy = (y - thumb.y) / k; const far = Math.hypot(dx, dy);
  if (far > REACH) { const over = 1 - REACH / far; thumb.x += dx * over * k; thumb.y += dy * over * k; dx *= 1 - over; dy *= 1 - over; }
  const zone = boxOf($('stick'));
  base.style.left = `${(thumb.x - zone.left) / k}px`; base.style.top = `${(thumb.y - zone.top) / k}px`; knob.style.transform = `translate(${dx}px, ${dy}px)`;
  const side = Math.abs(dx) > Math.max(10, Math.abs(dy) * 0.45) ? (dx < 0 ? L : Q) : 0;
  fingers.set(e.pointerId, side | (dy > Math.max(20, Math.abs(dx) * 0.75) ? B : 0));
  $('stick').classList.add('held');
};
const letGo = () => { thumb = null; $('stick').classList.remove('held'); for (const n of [base, knob]) n.removeAttribute('style'); };
$('pad').addEventListener('pointerdown', (e) => {
  e.preventDefault(); wake(); try { e.target.releasePointerCapture(e.pointerId); } catch { /* none */ }
  if (!e.target.closest('#stick')) touched(e); else if (!thumb) steer(e);
});
addEventListener('pointermove', (e) => { if (thumb?.id === e.pointerId) steer(e); else if (fingers.has(e.pointerId)) touched(e); });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { if (thumb?.id === e.pointerId) letGo(); if (fingers.delete(e.pointerId)) light(); });
for (const type of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(type, (e) => { if (!e.target.closest?.('output')) e.preventDefault(); }, { passive: false });

/* ---------- Sound ---------- */

let loud = store('stage-dive-mute') !== '1';
const drawSound = () => { setSound(loud ? 0.7 : 0); put($('sound'), loud ? 'Mute' : 'Unmute'); };
drawSound();
setTune(WORLDS.orphic.tune);
$('sound').addEventListener('click', () => { loud = !loud; store('stage-dive-mute', loud ? '0' : '1'); drawSound(); wake(); $('sound').blur(); });

const NOISE = {
  swing: (who, k) => { if (k !== R.JAB2) play('tap'); }, shoot: () => play('tap'), tug: () => play('tap'),
  hurt: (who, k) => play(k > 7 ? 'drop' : 'buy'), bat: () => play('tap', true), clash: () => { play('tap', true); play('buy'); },
  throw: () => play('tap', true), caught: () => play('buy'), quake: () => play('drop'), take: () => play('gear'),
  solo: (who) => {
    const id = s.who[who];
    if (id === 'saad') play('solo', 'saad');
    else if (id === 'clem') { play('glass'); play('solo', 'clem'); }
    else play('drop');
  },
  grab: () => play('drop'), crack: () => play('buy'), fall: () => play('drop'), point: () => play('drop'), over: () => play('trophy'), bounce: () => play('tap'),
};
const GONE = {
  saad: [
    'Saad is outside, tuning',
    'Saad finished tomorrow’s solo early',
    'The green half left four bars ago',
    'Saad’s goths carried him to the merch table',
    'Security walked Saad out',
  ],
  sharkas: [
    'Adam is outside with the lantern',
    'First the sharkas left, then Adam',
    'Mum asked if Adam has eaten',
    'The cemetery wants its wristbands back',
    'The cats are singing backing outside',
  ],
  clem: [
    'Clem is still holding that note outside',
    'Every glass in the venue just gave up',
    'Clem went outside to varnish the canvas',
    'The gallery critics carried Clem out',
    'Every dog in town asked for Clem’s setlist',
  ],
  adi: [
    'Adi is outside, still running',
    'Adi said sorry and left',
    'Adi went to get his ball back',
    'Adi is explaining tie-breaks to security',
    'Adi ran home. It is in Canada',
  ],
};
let joke = '';
function happened(what, who, x, y, k) {
  view.event(what, who, x, y, s, k);
  if (mode !== 'home') NOISE[what]?.(who, k);
  if (what === 'point') joke = pickOne(GONE[s.who[1 - who]]);
  if (what === 'solo' && who === me) solos += 1;
}

/* ---------- Words & Hybrid Bottom Battle HUD ---------- */

const CROWD = { saad: 'The goth girls are yours', sharkas: 'Mums, trees, cats and the dead are yours', clem: 'The dark artists & choir are yours', adi: 'The geese and the running club are yours' };
const BOSS_NAME = { saad: 'Skull Octopus', sharkas: 'Megatron of Cats', clem: 'Pain Canvas', adi: 'The Moose' };
const KEYNAMES = {
  warm: [[['WASD', 'move'], ['S', 'duck'], ['J', 'hit'], ['K', 'shoot'], ['L', 'dash'], ['I', 'boss']]],
  pair: [[['WASD', 'move'], ['F', 'hit'], ['G', 'shoot'], ['H', 'dash'], ['T', 'boss']], [['Arrows', 'move'], ['K', 'hit'], ['L', 'shoot'], [';', 'dash'], ['O', 'boss']]],
};

function words() {
  const [A, C] = [s.who[0], s.who[1]].map((w) => NAME[w]);
  let big = ''; let small = '';
  const you = me >= 0 ? s.who[me] : null;
  const win = s.won >= 0 ? NAME[s.who[s.won]] : '';
  const first = !(s.score[0] + s.score[1]);
  if (mode !== 'home') {
    if (s.phase === 'ready') { big = s.wait < 64 ? (first ? `${A} vs ${C}` : 'Next round') : ''; small = first ? `${describeVenue(s.venue)}${you ? ` · You are ${NAME[you]}` : ''}` : describeVenue(s.venue); }
    if (s.phase === 'fight' && s.round < 40) big = 'Fight';
    if (s.phase === 'point') { big = `${win} wins the round`; small = joke; }
    if (s.phase === 'fight' && s.p.some((p, i) => p.carried && (i === me || me < 0))) small = `${touch.matches ? 'Tap' : 'Press'} jump to get free`;
    else if (s.phase === 'fight' && you && s.p[me].charge >= R.FULL && solos < 2 && !s.p[me].solo) small = touch.matches ? `${BOSS_NAME[you]} ready!` : `Press I for ${BOSS_NAME[you]}!`;
    if (s.phase === 'over') { big = `${win} wins`; small = wantsMore ? 'Waiting for your friend' : mode === 'online' && s.again[1 - me] ? 'Your friend wants to play again' : ''; }
    if (mode === 'online' && stuck > 50) small = 'Waiting for your friend’s device';
  }
  put($('big'), big); put($('small'), small);
  $('big').style.color = win && (s.phase === 'point' || s.phase === 'over') ? `var(--${{ sharkas: 'adam' }[s.who[s.won]] || s.who[s.won]})` : '';
  const again = s.phase === 'over' && mode !== 'home' && !wantsMore;
  if ($('again').hidden === again) $('again').hidden = !again;
  const keys = !touch.matches && mode !== 'home' && (mode === 'warm' || first);
  if ($('keys').hidden === keys) { $('keys').hidden = !keys; clearHud(); }
  bars();
}

function paintPortraitInto(canvas, id) {
  const src = getPortrait3D(id);
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  if (src) {
    g.drawImage(src, 0, 0, canvas.width, canvas.height);
  } else {
    g.fillStyle = { saad: '#0d2124', clem: '#240c16', adi: '#122038' }[id] || '#24160e';
    g.fillRect(0, 0, canvas.width, canvas.height);
  }
}

const sides = [0, 1].map((i) => {
  const n = $('hud').children[i];
  const c = n.querySelector('.face');
  return {
    n, c, id: '', lastPct: -1, kickTimer: 0,
    picks: [...n.querySelectorAll('.won i')],
    pct: n.querySelector('.pct'),
    hurt: n.querySelector('.hurt i'),
    solo: n.querySelector('.solo i'),
    row: n.querySelector('.solo'),
    shots: [...n.querySelectorAll('.shots i')],
    got: n.querySelector('.got'),
    had: '',
  };
});

function bars() {
  if ($('hud').hidden === (mode !== 'home')) { $('hud').hidden = mode === 'home'; clearHud(); }
  if (mode === 'home') return;
  sides.forEach((q, i) => {
    const p = s.p[i];
    const id = s.who[i];
    if (q.id !== id) {
      q.id = id;
      paintPortraitInto(q.c, id);
      q.n.dataset.who = id;
      put(q.n.querySelector('.name'), NAME[id]);
    }
    q.picks.forEach((n, k) => n.classList.toggle('on', s.score[i] > k));

    // Live Smash-style knockback % heat counter + hit kick pulse
    const pctVal = Math.round(p.wear);
    if (pctVal !== q.lastPct) {
      if (q.lastPct >= 0 && pctVal > q.lastPct) {
        q.pct.classList.add('kick');
        clearTimeout(q.kickTimer);
        q.kickTimer = setTimeout(() => q.pct.classList.remove('kick'), 120);
      }
      q.lastPct = pctVal;
      put(q.pct, `${pctVal}%`);
      q.pct.dataset.heat = pctVal >= 110 ? '3' : pctVal >= 75 ? '2' : pctVal >= 35 ? '1' : '0';
    }

    for (const [n, v] of [[q.hurt, p.wear / 140], [q.solo, p.solo ? p.solo / R.BOSS[id].time : p.charge / R.FULL]]) {
      const k = Math.round(Math.min(1, v) * 100) / 100;
      if (n.k !== k) { n.k = k; n.style.transform = `scaleX(${k})`; }
    }
    q.row.classList.toggle('full', p.charge >= R.FULL || p.solo > 0);
    q.shots.forEach((n, k) => n.classList.toggle('on', p.ammo > k));

    const has = [['pedal', p.heavy], ['string', p.triple], ['coffee', p.quick]]
      .filter((x) => x[1] > 0 && (x[1] > 90 || x[1] % 20 < 12))
      .map((x) => x[0]).join(' ');
    if (has !== q.had) {
      q.had = has;
      q.got.replaceChildren(...has.split(' ').filter(Boolean).map((k) => {
        const c = document.createElement('canvas'); c.width = 24; c.height = 24;
        if (k === 'coffee') {
          const g = c.getContext('2d');
          g.fillStyle = '#f2ead6'; g.fillRect(5, 8, 12, 13); g.fillRect(17, 11, 3, 6);
          g.fillStyle = '#5a3420'; g.fillRect(6, 9, 10, 3);
        } else c.getContext('2d').drawImage(icon(k), 0, 0, 24, 24);
        return c;
      }));
    }
  });
  if (me >= 0) {
    const full = Math.floor((s.p[me].solo ? s.p[me].solo / R.BOSS[s.who[me]].time : s.p[me].charge / R.FULL) * 50) / 50;
    if ($('solo').k !== full) { $('solo').k = full; $('solo').style.setProperty('--full', full); $('solo').classList.toggle('full', full >= 1); }
  }
  $('pad').classList.toggle('off', s.phase === 'over');
}

$('again').addEventListener('click', () => { wantsMore = true; wake(); $('again').blur(); });

/* ---------- From one screen to the next ---------- */

function show({ home = false, note = null }) {
  $('home').hidden = !home;
  $('leave').hidden = home;
  $('venue').hidden = mode === 'online';
  const away = home || !touch.matches || !!note?.middle; if ($('pad').hidden !== away) { $('pad').hidden = away; clearHud(); }
  $('note').hidden = !note;
  if (note) {
    put($('note-title'), note.title); put($('note-text'), note.text || '');
    $('address').hidden = !note.address; put($('address'), note.address || '');
    $('note-go').hidden = !note.go; put($('note-go'), note.go || '');
    $('note-go').onclick = note.act || null;
    $('note').classList.toggle('middle', !!note.middle);
    $('note').classList.toggle('line', !!note.line);
  }
  $('keys').replaceChildren(...KEYNAMES[mode === 'pair' ? 'pair' : 'warm'].map((list) => {
    const row = document.createElement('span');
    row.append(...list.flatMap(([k, what]) => { const n = document.createElement('kbd'); n.textContent = k; return [n, ` ${what} `]; }));
    return row;
  }));
  $('hud').classList.toggle('off', !!note && touch.matches);
  fit();
}

function begin(next, who, seat, seed = Math.random() * 2 ** 31) {
  mode = next; me = seat; duel = null; s = R.create(seed, who);
  wantsMore = false; stuck = 0; solos = 0; joke = '';
  view.clear();
  minds = [{ r: 5 + (seed | 0) }, { r: 9 + (seed | 0) }];
}

function home() {
  line?.close(); line = null; code = '';
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  begin('home', [mine, rival], -1);
  hush();
  show({ home: true });
}
$('leave').addEventListener('click', home);
$('venue').addEventListener('click', () => {
  if (mode === 'online') return;
  // Advance to a fresh procedural platform architecture (6 archetypes) + biome (5 biomes)!
  const cur = (s.venue >>> 0) || 1;
  const nextArch = (cur + 1) % 6;
  const nextBiome = (Math.floor(cur / 6) + 1) % 5;
  s.venue = ((Math.floor(Math.random() * 50000) * 30) + nextBiome * 6 + nextArch) || 1;
  $('venue').blur();
});

// Phones: the whole screen, on its side, like an app. A browser only allows it while somebody touches the page, so every
// touch asks again until it is so. Not the one that opens the phone's own sharing sheet: a touch pays for one of the two.
const fill = () => {
  if (!touch.matches || document.fullscreenElement) return;
  Promise.resolve(root.requestFullscreen?.({ navigationUI: 'hide' })).then(() => screen.orientation?.lock?.('landscape')).catch(() => { /* an iPhone: the page turns itself */ });
};
addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse' && !e.target.closest?.('a, #note-go')) fill(); });

// Crisp 128x128 real 3D-rendered portraits inside character select cards (live-swapped once GLBs finish loading)
const whoCanvases = [];
for (const b of $('who').children) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  paintPortraitInto(c, b.dataset.who);
  whoCanvases.push([c, b.dataset.who]);
  b.prepend(c);
  b.addEventListener('click', () => {
    mine = b.dataset.who;
    store('stage-dive-who', mine);
    if (rival === mine) rival = other(mine);
    chosen();
  });
}
for (const b of $('vs').querySelectorAll('button')) {
  b.addEventListener('click', () => {
    if (b.dataset.who === mine) return;
    rival = b.dataset.who;
    chosen();
  });
}
onPortraitsReady(() => {
  for (const [c, who] of whoCanvases) paintPortraitInto(c, who);
  for (const q of sides) if (q.id) paintPortraitInto(q.c, q.id);
});
const chosen = () => {
  for (const b of $('who').children) b.setAttribute('aria-pressed', String(b.dataset.who === mine));
  for (const b of $('vs').querySelectorAll('button')) {
    const same = b.dataset.who === mine;
    b.hidden = same;
    b.setAttribute('aria-pressed', String(b.dataset.who === rival));
  }
};
chosen();

$('pair').addEventListener('click', () => { wake(); $('pair').blur(); begin('pair', [mine, rival], -1); show({ note: null }); });

const address = () => `${location.origin}${location.pathname}${location.search}#${code}`;
async function send() {
  const url = address(); $('note-go').blur();
  if (shares()) {
    try { await navigator.share({ title: 'Stage Dive', text: 'Fight me in Stage Dive', url }); if (mode === 'warm') waitFor('Waiting for your friend'); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); if (mode === 'warm') waitFor('Copied. Now send it to your friend'); }
  catch { $('address').hidden = false; put($('address'), url); getSelection().selectAllChildren($('address')); put($('note-text'), 'Copy the marked link and send it.'); sent = true; }
}

let sent = false;
const shares = () => touch.matches && !!navigator.share;
function waitFor(title) { sent = true; show({ note: { title, line: true, go: shares() ? 'Send again' : 'Copy again', act: send } }); }
function invite(title = 'Send this link to your friend') {
  begin('warm', [mine, rival], 0); sent = false;
  show({ note: { title, text: 'The fight starts as soon as they open it.', address: shares() ? '' : address(), go: shares() ? 'Send the link' : 'Copy the link', act: send } });
}
function start(seed, who, seat) { begin('online', who, seat, seed); duel = createDuel({ state: s, me: seat, send: (m) => line?.send(m), say: happened }); show({}); }

$('online').addEventListener('click', () => {
  wake(); $('online').blur(); code = newCode(); invite();
  line = connect({
    code, host: true,
    on: {
      open() { const seed = Math.floor(Math.random() * 2 ** 31); const who = [mine, rival]; start(seed, who, 0); line.send({ go: seed, who, v: R.VERSION }, true); },
      hear(m, sure) { if (!sure) duel?.hear(m); },
      gone() { begin('warm', [mine, rival], 0); waitFor('Your friend is gone. The same link still works'); },
      stuck() {}, busy() {},
    },
  });
});

function join() {
  wake(); fill();
  const waiting = (text) => show({ note: { title: 'Looking for your friend', text, middle: true } });
  waiting('They need to have the game open.');
  if (line) { line.retry(); return; }
  line = connect({
    code, host: false,
    on: {
      open() { waiting('Found them.'); },
      hear(m, sure) {
        if (sure && m.go && m.v !== R.VERSION) {
          line?.close(); line = null;
          show({ note: { title: 'One of you has an older version', text: 'Both reload the page and send a new link.', go: 'Reload', act: () => location.reload(), middle: true } });
        } else if (sure && m.go) start(m.go, m.who, 1);
        else if (!sure) duel?.hear(m);
      },
      gone() { begin('home', ['saad', 'sharkas'], -1); hush(); show({ note: { title: 'Your friend is gone', text: '', go: 'Look for them again', act: join, middle: true } }); },
      stuck() { show({ note: { title: 'You cannot reach each other', text: 'Some mobile networks block this. It usually works when one of you is on Wi-Fi.', go: 'Try again', act: join, middle: true } }); },
      busy() { line?.close(); line = null; show({ note: { title: 'Two people are already playing here', text: '', go: 'Start my own', act: home, middle: true } }); },
    },
  });
}

/* ---------- Time ---------- */

function advance() {
  if (mode === 'home') R.step(s, [R.computer(s, 0, minds[0], 0.7), R.computer(s, 1, minds[1], 0.7)], happened);
  else if (mode === 'warm') { R.step(s, [own(), sent ? R.computer(s, 1, minds[1], 0.45) : 0], happened); if (s.phase === 'ready') wantsMore = false; }
  else if (mode === 'pair') { const more = wantsMore ? R.AGAIN : 0; R.step(s, [press(PAIR[0]) | more, press(PAIR[1]) | more], happened); if (s.phase === 'ready') wantsMore = false; }
  else if (duel) { stuck = duel.tick(own()) ? 0 : stuck + 1; s = duel.state; if (s.phase === 'ready') wantsMore = false; }
}

let before = 0; let owed = 0; const STEP = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  const took = (now - before) / 1000;
  let dt = Math.min(0.1, Math.max(0, took));
  before = now;
  if (view.keepUp(took) && mode === 'home') {
    try { sessionStorage.setItem('stage-dive-plain', '1'); location.reload(); } catch { /* stay */ }
  }
  if (Math.abs(dt - STEP) < 0.0025) dt = STEP;
  owed = Math.min(owed + dt, STEP * 6);
  while (owed > STEP - 1e-6) { owed -= STEP; advance(); }
  view.draw(s, dt, me);
  words();
}

setInterval(() => { if (document.hidden && duel) duel.again(); }, 400);
addEventListener('pagehide', () => line?.bye());
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); down.clear(); fingers.clear(); letGo(); } });

// The score boxes lie over the lower edge of the picture. The camera keeps the fighters above them.
function clearHud() {
  const hud = $('hud'); const shown = !hud.hidden && !hud.classList.contains('off');
  const room = boxOf($('room')); const above = [document.querySelector('header'), $('keys')].filter((n) => n.getClientRects().length).map((n) => boxOf(n).bottom - room.top);
  // On a phone the round buttons lie over the right side: nobody should have to fight behind them.
  const round = [...document.querySelectorAll('#pad button')].filter((n) => n.getClientRects().length).map((n) => room.right - boxOf(n).left);
  view.keepClear(shown ? room.bottom - boxOf(hud).top : 0, Math.max(0, ...above), Math.max(0, ...round));
}
function fit() {
  page = fitPage();
  const r = boxOf($('room'));
  view.size(r.width, r.height, Math.min(2, devicePixelRatio || 1));
  clearHud();
}
new ResizeObserver(fit).observe($('room'));
for (const on of [window, window.visualViewport]) on?.addEventListener('resize', fit);

if (isCode(location.hash.slice(1))) {
  code = location.hash.slice(1);
  show({ note: { title: 'Your friend wants to fight', text: 'Your own fans throw you back up. Theirs carry you out.', go: 'Fight', act: join, middle: true } });
} else show({ home: true });

requestAnimationFrame((now) => { before = now; requestAnimationFrame(frame); });
if (['localhost', '127.0.0.1'].includes(location.hostname)) {
  window.stageDive = { get s() { return s; }, get duel() { return duel; }, get mode() { return mode; }, get link() { return address(); }, view, R };
}
