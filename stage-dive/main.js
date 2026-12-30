import * as R from './sim.js?v=15';
import { createView, describeVenue } from './view3d.js?v=31';
import { getPortrait3D, onPortraitsReady } from './fighters3d.js?v=29';
import { createDuel } from './duel.js?v=15';
import { connect, newCode, isCode } from './link.js?v=4';
import { createButtons, createSteps, STEP } from './buttons.js?v=2';
import { icon } from '../kvlt/draw.js?v=29';
import { WORLDS } from '../kvlt/bands.js?v=29';
import { play, wake, hush, setSound, setTune } from '../kvlt/sound.js?v=29';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const touch = matchMedia('(pointer: coarse)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const view = createView($('view'), $('words'), () => calm.matches);
const ROSTER = ['saad', 'sharkas', 'clem', 'adi'];
const NAME = { saad: 'Saad', sharkas: 'Adam', clem: 'Clem', adi: 'Adi', jassmin: 'Jassmin' };
const STUDIO = { saad: '#0d2124', sharkas: '#24160e', clem: '#240c16', adi: '#122038', jassmin: '#2b1110' };
const other = (who) => ROSTER[(ROSTER.indexOf(who) + 1) % ROSTER.length];
const pickOne = (l) => l[Math.floor(Math.random() * l.length)];
const put = (n, words) => { if (n.textContent !== words) n.textContent = words; };
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private window */ } return null; };

// home: two computers fight in the background · warm: you and a computer, until your friend is here · pair: two people, one keyboard · online
let mode = 'home'; let me = -1; let s = R.create(Math.floor(Math.random() * 2 ** 31) || 1, ['clem', 'saad']); let duel = null; let line = null; let code = '';
// Jassmin is a secret until somebody clicks Saad seven times. From then on this browser knows her.
const SECRET = 'jassmin'; const CLICKS = 7; let found = store('stage-dive-jassmin') === '1'; let knocks = 0; let foundAt = -9999;
if (found) { ROSTER.push(SECRET); view.meet(); }
const savedWho = store('stage-dive-who');
let mine = ROSTER.includes(savedWho) ? savedWho : 'saad';
let rival = other(mine);
let minds = [{ r: 5 }, { r: 9 }]; let stuck = 0; let wantsMore = false; let sorry = false; let solos = 0; let rolls = 0; let meals = 0; // how often this player has done it, so that the hints can stop

/* ---------- Buttons ---------- */

const L = R.LEFT; const Q = R.RIGHT; const J = R.JUMP; const B = R.DOWN; const [X, F, G, Z] = [R.HIT, R.SHOOT, R.DASH, R.SOLO];
const ALONE = { ArrowLeft: L, ArrowRight: Q, ArrowUp: J, ArrowDown: B, KeyA: L, KeyD: Q, KeyW: J, KeyS: B, Space: J, KeyJ: X, KeyK: F, KeyL: G, KeyI: Z, KeyZ: X, KeyX: F, KeyC: G, KeyV: Z, ShiftLeft: G, ShiftRight: G };
const PAIR = [{ KeyA: L, KeyD: Q, KeyW: J, KeyS: B, KeyF: X, KeyG: F, KeyH: G, KeyT: Z }, { ArrowLeft: L, ArrowRight: Q, ArrowUp: J, ArrowDown: B, KeyK: X, KeyL: F, Semicolon: G, KeyO: Z }];
const buttons = createButtons((code) => (mode === 'pair' ? PAIR[0][code] | PAIR[1][code] << 16 : ALONE[code])); // the second player's are sixteen places up
const own = () => buttons.bits | (wantsMore ? R.AGAIN : 0);
// When it happened, not when a busy phone got round to telling us. Where a browser counts from somewhere else, now has to do.
const when = (e) => { const now = performance.now(); return e.timeStamp <= now && e.timeStamp > now - 2000 ? e.timeStamp : now; };
const allUp = () => { buttons.clear(); letGo(); light(); };

addEventListener('keydown', (e) => {
  const known = mode === 'pair' ? PAIR[0][e.code] || PAIR[1][e.code] : ALONE[e.code];
  if (!known || mode === 'home' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, output')) return;
  if (e.target.closest?.('button, a') && e.code !== 'Enter' && e.code !== 'Space') e.target.blur?.();
  else if (e.target.closest?.('button, a')) return;
  e.preventDefault(); wake(); buttons.keyDown(e.code, when(e));
});
$('screen').addEventListener('pointerdown', () => { if (document.activeElement?.closest?.('button, a')) document.activeElement.blur(); });
addEventListener('keyup', (e) => { buttons.keyUp(e.code, when(e)); });
addEventListener('blur', allUp);
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) $('sound').click(); });

const PADS = { hit: X, jump: J, shoot: F, dash: G, solo: Z };
let page = fitPage();
// Where a touch or a box is on the page as the player sees it, also when the page lies on its side.
const spot = (x, y) => (page.turned ? [y, innerWidth - x] : [x, y]);
const boxOf = (n) => { const r = n.getBoundingClientRect(); return page.turned ? { left: r.top, top: innerWidth - r.right, right: r.bottom, bottom: innerWidth - r.left, width: r.height, height: r.width } : r; };
let lit = 0;
const light = () => {
  const b = buttons.glass; if (b === lit) return; lit = b;
  for (const id in PADS) $(id).classList.toggle('on', !!(b & PADS[id]));
};
// The round buttons: a thumb takes the nearest one, also when it lands a little beside it.
const touched = (e, how = 'slide') => {
  const [x, y] = spot(e.clientX, e.clientY); let best = 1.35; let bit = 0;
  for (const id in PADS) { const r = boxOf($(id)); const far = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2) / (r.width / 2); if (far < best) { best = far; bit = PADS[id]; } }
  buttons[how](e.pointerId, bit, when(e)); light();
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
  buttons.slide(e.pointerId, side | (dy > Math.max(20, Math.abs(dx) * 0.75) ? B : 0), when(e));
  $('stick').classList.add('held');
};
const letGo = () => { thumb = null; $('stick').classList.remove('held'); for (const n of [base, knob]) n.removeAttribute('style'); };
$('pad').addEventListener('pointerdown', (e) => {
  e.preventDefault(); wake(); try { e.target.releasePointerCapture(e.pointerId); } catch { /* none */ }
  if (!e.target.closest('#stick')) touched(e, 'tap'); else if (!thumb) steer(e);
});
addEventListener('pointermove', (e) => { if (thumb?.id === e.pointerId) steer(e); else if (buttons.has(e.pointerId)) touched(e); });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { if (thumb?.id === e.pointerId) letGo(); if (buttons.lift(e.pointerId, when(e))) light(); });
// Fast clicking with two fingers must not zoom the page: a pinch arrives as a wheel turn with Ctrl held.
for (const on of [window, root]) on.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
for (const type of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(type, (e) => { if (!e.target.closest?.('output')) e.preventDefault(); }, { passive: false });

/* ---------- Sound ---------- */

let loud = store('stage-dive-mute') !== '1';
const drawSound = () => { setSound(loud ? 0.7 : 0); put($('sound'), loud ? 'Mute' : 'Unmute'); };
drawSound();
setTune(WORLDS.orphic.tune);
$('sound').addEventListener('click', () => { loud = !loud; store('stage-dive-mute', loud ? '0' : '1'); drawSound(); wake(); $('sound').blur(); });

const NOISE = {
  frame: () => play('tap'), shatter: () => play('glass'), blast: () => play('drop'), scream: () => play('glass'), stampede: () => play('drop'), splat: () => play('tap'), dye: () => play('buy'), spring: () => play('tap', true), smash: () => play('drop'), block: () => play('tap', true), break: () => play('glass'), ko: () => play('drop'), miss: () => play('tap'), hot: () => play('buy'), sear: () => play('tap'), douse: () => play('tap', true), chili: () => play('tap'), eat: () => play('gear'), paint: () => play('tap', true), pounce: () => play('drop'), claw: () => play('buy'), bleed: () => play('buy'), scratch: () => play('tap'), bruise: () => play('buy'), daze: () => play('glass'),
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
  jassmin: [
    'Jassmin is outside, feeding the cat',
    'Jassmin’s nails were not dry yet',
    'Jassmin went to buy more peppers',
    'The street cat walked Jassmin home',
    'Security asked Jassmin for the same red',
  ],
};
let joke = '';
function happened(what, who, x, y, k) {
  view.event(what, who, x, y, s, k);
  if (mode !== 'home') NOISE[what]?.(who, k);
  if (what === 'point') joke = pickOne(GONE[s.who[1 - who]]);
  if (what === 'solo' && who === me) solos += 1;
  if (what === 'douse' && who === me) rolls += 1;
  if (what === 'eat' && who === me) meals += 1;
}

/* ---------- Words & Hybrid Bottom Battle HUD ---------- */

const CROWD = { saad: 'The goth girls are yours', sharkas: 'Mums, trees, cats and the dead are yours', clem: 'The dark artists & choir are yours', adi: 'The geese and the running club are yours' };
const SPECIAL = { sharkas: 'Cannon', adi: 'Stampede', jassmin: 'Pounce' };
const BOSS_NAME = { saad: 'Skull Octopus', sharkas: 'Megatron of Cats', clem: 'Pain Canvas', adi: 'The Moose', jassmin: 'Street Cat' };
const KEYNAMES = {
  warm: [[['WASD', 'move'], ['S', 'block'], ['S+J', 'slide'], ['J', 'hit'], ['K', 'shoot'], ['L', 'dash'], ['I', 'boss']]],
  pair: [[['WASD', 'move'], ['S', 'block'], ['F', 'hit'], ['G', 'shoot'], ['H', 'dash'], ['T', 'boss']], [['Arrows', 'move'], ['↓', 'block'], ['K', 'hit'], ['L', 'shoot'], [';', 'dash'], ['O', 'boss']]],
};

function fightHint() {
  const who = me < 0 ? [0, 1] : [me];
  const messages = [];
  for (const i of who) {
    const p = s.p[i]; const id = s.who[i];
    const prefix = me < 0 ? `${NAME[id]} · ` : '';
    const [hit, shoot] = touch.matches ? ['Hit', 'Shoot'] : me >= 0 ? ['J', 'K'] : i ? ['K', 'L'] : ['F', 'G'];
    if (p.carried) {
      const keys = touch.matches ? 'Jump or Dash' : me >= 0 ? 'W or L' : i ? '↑ or ;' : 'W or H';
      messages.push(`${prefix}Tap ${keys} ×${R.escapeLeft(p)}`);
    } else if (p.solo && !s.stop) {
      if (id === 'saad' && (!p.cool || p.reel)) messages.push(prefix + (p.reel ? 'Aim the throw' : p.coil ? 'Release to hook' : p.cool ? '' : `Hold ${hit} to hook`));
      const specials = R.loaded(p, id); if (specials) messages.push(`${prefix}${shoot} · ${SPECIAL[id]} ×${specials}`);
      if (id === 'clem' && !p.cast) {
        const frames = s.notes.filter((n) => n.of === i).length;
        messages.push(prefix + (frames === 2 ? `${hit} · Scream` : `${shoot} · Place frame ${frames + 1}/2`));
      }
    } else if (p.hot > 30 && !p.solo && (rolls < 2 || me < 0)) {
      messages.push(`${prefix}Put it out: ${touch.matches ? 'down, then side' : me < 0 && i ? '↓ then ← or →' : 'S then A or D'}`);
    } else if (!p.solo && p.charge >= R.FULL && (solos < 2 || me < 0)) {
      const key = touch.matches ? 'Boss' : me >= 0 ? 'I' : i ? 'O' : 'T';
      messages.push(`${prefix}${key} · ${BOSS_NAME[id]}`);
    } else if (id === SECRET && !p.solo && p.hp <= 70 && p.ammo && !p.fed && (meals < 1 || me < 0)) {
      messages.push(`${prefix}${touch.matches ? 'Stick down + Shoot' : me < 0 && i ? '↓ + L' : `S + ${shoot}`} · Eat a pepper`);
    }
  }
  return messages.filter(Boolean).join('     /     ');
}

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
    if (s.phase === 'fight') small = fightHint();
    if (s.phase === 'over') { big = `${win} wins`; small = wantsMore ? 'Waiting for your friend' : mode === 'online' && s.again[1 - me] ? 'Your friend wants to play again' : ''; }
    if (mode === 'online' && stuck > 50) small = 'Waiting for your friend’s device';
    if (!view.ready(s.who)) small = 'Loading'; if (view.lost(s.who)) big = small = ''; // then a note says so
  }
  put($('big'), big); put($('small'), small);
  $('big').style.color = win && (s.phase === 'point' || s.phase === 'over') ? `var(--${{ sharkas: 'adam' }[s.who[s.won]] || s.who[s.won]})` : '';
  const again = s.phase === 'over' && mode !== 'home' && !wantsMore;
  if ($('again').hidden === again) $('again').hidden = !again;
  const keys = !touch.matches && mode !== 'home' && (mode === 'warm' || mode === 'cpu' || first);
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
    g.fillStyle = STUDIO[id];
    g.fillRect(0, 0, canvas.width, canvas.height);
  }
}

const sides = [0, 1].map((i) => {
  const n = $('hud').children[i];
  const c = n.querySelector('.face');
  return {
    n, c, id: '', lastHp: -1, kickTimer: 0,
    picks: [...n.querySelectorAll('.won i')],
    hp: n.querySelector('.pct'),
    hpBar: n.querySelector('.hurt i'),
    solo: n.querySelector('.solo i'),
    row: n.querySelector('.solo'),
    shots: [...n.querySelectorAll('.shots i')],
    got: n.querySelector('.got'),
    had: '',
    statusEl: n.querySelector('.status'),
    hadStatus: '',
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

    // Hybrid 100 HP readout + draining health bar (lower HP also launches farther!)
    const hpVal = Math.max(0, Math.round(p.hp));
    if (hpVal !== q.lastHp) {
      if (q.lastHp >= 0 && hpVal < q.lastHp) {
        q.hp.classList.add('kick');
        clearTimeout(q.kickTimer);
        q.kickTimer = setTimeout(() => q.hp.classList.remove('kick'), 120);
      }
      q.lastHp = hpVal;
      put(q.hp, `${hpVal}`);
      q.hp.dataset.heat = hpVal <= 25 ? '3' : hpVal <= 50 ? '2' : hpVal <= 75 ? '1' : '0';
      q.hpBar.parentElement.dataset.heat = q.hp.dataset.heat;
    }

    for (const [n, v] of [[q.hpBar, p.hp / R.MAX_HP], [q.solo, p.solo ? p.solo / R.BOSS[id].time : p.charge / R.FULL]]) {
      const k = Math.round(Math.max(0, Math.min(1, v)) * 100) / 100;
      if (n.k !== k) { n.k = k; n.style.transform = `scaleX(${k})`; }
    }
    q.row.classList.toggle('full', p.charge >= R.FULL || p.solo > 0);
    const shots = R.loaded(p, id) || (p.solo && id === 'clem' ? s.notes.filter((n) => n.of === i).length : p.ammo);
    q.shots.forEach((n, k) => n.classList.toggle('on', shots > k));

    // Active status debuff badges (Sticky, Bleed, Bruised, Ink-Miss Daze, Guard Break)
    const tags = [];
    if (p.sticky > 0) tags.push(['sticky', 'SLOW']);
    if (p.bleed > 0) tags.push(['bleed', 'BLEED']);
    if (p.bruise > 0) tags.push(['bruise', 'BRUISED']);
    if (p.daze > 0) tags.push(['daze', `MISS ×${p.daze}`]);
    if (p.hot > 0) tags.push(['hot', 'BURN']);
    if (p.guardBreak > 0) tags.push(['broken', 'BROKEN']);
    const statusKey = tags.map((x) => x.join(':')).join('|');
    if (q.statusEl && statusKey !== q.hadStatus) {
      q.hadStatus = statusKey;
      q.statusEl.replaceChildren(...tags.map(([cls, txt]) => {
        const b = document.createElement('b');
        b.className = cls;
        b.textContent = txt;
        return b;
      }));
    }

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
  $('charge').disabled = mode !== 'cpu' || !['ready', 'fight'].includes(s.phase) || !!s.p[0].solo || s.p[0].charge >= R.FULL;
  $('pad').classList.toggle('rescue', me >= 0 && !!s.p[me].carried);
  $('pad').classList.toggle('off', s.phase === 'over');
}

$('again').addEventListener('click', () => { wantsMore = true; wake(); $('again').blur(); });

/* ---------- From one screen to the next ---------- */

function show({ home = false, note = null }) {
  $('home').hidden = !home;
  $('leave').hidden = home;
  $('charge').hidden = mode !== 'cpu';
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
  allUp();
  mode = next; me = seat; duel = null; s = R.create(seed, who);
  wantsMore = false; stuck = 0; solos = 0; joke = ''; sorry = false;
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
  if (b.dataset.who === 'saad') b.addEventListener('pointerdown', () => knock(c)); // counts every tap, also one with two fingers, which is no click
  b.addEventListener('click', (e) => {
    if (b.dataset.who === 'saad' && !e.detail) knock(c); // a key or a screen reader
    if (b.dataset.who === 'saad' && performance.now() - foundAt < 1200) return; // still clicking away: she stays chosen
    mine = b.dataset.who;
    store('stage-dive-who', mine);
    if (rival === mine) rival = other(mine);
    chosen();
  });
}
// Loading her can hold the page up for a moment, and taps wait in line behind it. Saad listens again a little after she is here.
function settle(latest) { if (getPortrait3D(SECRET) || performance.now() > latest) requestAnimationFrame(() => { foundAt = performance.now(); }); else setTimeout(settle, 80, latest); }
// The seventh knock opens the door. The last few before it make him shake, so that it feels like something is coming.
function knock(face) {
  if (found) return; knocks += 1; const near = knocks - (CLICKS - 4);
  if (near === 0) { wake(); view.meet(); } // she and the fanfare get ready behind the door, so that nothing stutters when it opens
  if (knocks < CLICKS) { if (near > 0 && !calm.matches) face.animate([0, -1, 1, -1, 0].map((k) => ({ transform: `translateX(${k * near}px) rotate(${k * near * 1.5}deg)` })), 220); return; }
  found = true; foundAt = Infinity; settle(performance.now() + 5000); store('stage-dive-jassmin', '1'); ROSTER.push(SECRET);
  mine = SECRET; rival = 'saad'; store('stage-dive-who', mine);
  put($('home').querySelector('p'), 'You found Jassmin.'); $('who').classList.add('found');
  wake(); play('trophy'); chosen();
  setTimeout(() => { if (mode === 'home') begin('home', [mine, rival], -1); }, 900); // first her card, then she takes the stage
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
  for (const b of $('who').children) { b.hidden = b.dataset.who === SECRET && !found; b.setAttribute('aria-pressed', String(b.dataset.who === mine)); }
  for (const b of $('vs').querySelectorAll('button')) {
    const same = b.dataset.who === mine;
    b.hidden = same || (b.dataset.who === SECRET && !found);
    b.setAttribute('aria-pressed', String(b.dataset.who === rival));
  }
};
chosen();

$('cpu').addEventListener('click', () => { wake(); $('cpu').blur(); begin('cpu', [mine, rival], 0); show({}); });
$('charge').addEventListener('click', () => { if (mode === 'cpu' && !s.p[0].solo) s.p[0].charge = R.FULL; $('charge').blur(); });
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

// One sixtieth of a second. Says whether the fight used the buttons: online it sometimes has to wait for the friend.
function advance() {
  if (!view.ready(s.who)) return true; // nobody fights before both figures are on stage: on a slow line they come some seconds after the page. What is pressed meanwhile is dropped
  if (mode === 'home') R.step(s, [R.computer(s, 0, minds[0], 0.7), R.computer(s, 1, minds[1], 0.7)], happened);
  else if (mode === 'cpu') { R.step(s, [own(), R.computer(s, 1, minds[1], 0.58)], happened); if (s.phase === 'ready') wantsMore = false; }
  else if (mode === 'warm') { R.step(s, [own(), sent ? R.computer(s, 1, minds[1], 0.45) : 0], happened); if (s.phase === 'ready') wantsMore = false; }
  else if (mode === 'pair') { const more = wantsMore ? R.AGAIN : 0; R.step(s, [buttons.bits & 0xffff | more, buttons.bits >> 16 | more], happened); if (s.phase === 'ready') wantsMore = false; }
  else if (duel) { const moved = duel.tick(own()); stuck = moved ? 0 : stuck + 1; s = duel.state; if (s.phase === 'ready') wantsMore = false; return moved; }
  return true;
}

let lastLobby = 0; let before = 0; const steps = createSteps();
function frame(now) {
  requestAnimationFrame(frame);
  if (mode === 'home') {
    if (now - lastLobby < 1000 / 30 - 0.6) return;
    lastLobby = now;
  }
  const took = (now - before) / 1000;
  let dt = Math.min(0.1, Math.max(0, took));
  before = now;
  if (mode !== 'home') view.keepUp(took);
  if (Math.abs(dt - STEP) < 0.0025) dt = STEP;
  steps(now, dt, (at) => { buttons.look(at); if (advance()) buttons.looked(); });
  light();
  view.draw(s, dt, me);
  words();
  if (mode !== 'home' && !sorry && view.lost(s.who)) { sorry = true; show({ note: { title: 'A fighter did not load', text: 'This happens when the connection is weak.', go: 'Reload', act: () => location.reload(), middle: true } }); }
}

setInterval(() => { if (document.hidden && duel) duel.again(); }, 400);
addEventListener('pagehide', () => line?.bye());
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); allUp(); } });

// The score boxes lie over the lower edge of the picture. The camera keeps the fighters above them.
function clearHud() {
  const hud = $('hud'); const shown = !hud.hidden && !hud.classList.contains('off');
  const room = boxOf($('room')); const above = [document.querySelector('header'), $('keys')].filter((n) => n.getClientRects().length).map((n) => boxOf(n).bottom - room.top);
  // On a phone the round buttons lie over the right side: nobody should have to fight behind them.
  const round = [...document.querySelectorAll('#pad button')].filter((n) => n.getClientRects().length).map((n) => room.right - boxOf(n).left);
  view.keepClear(shown ? room.bottom - boxOf(hud).top : 0, Math.max(0, ...above), Math.max(0, ...round), touch.matches && !$('pad').hidden);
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
