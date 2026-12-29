import * as R from './sim.js?v=1';
import { createView } from './view.js?v=1';
import { createDuel } from './duel.js?v=1';
import { connect, newCode, isCode } from './link.js?v=1';
import { portrait } from '../kvlt/draw.js?v=29';
import { WORLDS } from '../kvlt/bands.js?v=29';
import { play, wake, hush, setSound, setTune } from '../kvlt/sound.js?v=29';
import { riffOf } from '../kvlt/riffs.js?v=29';
import { setBeat, groove } from '../kvlt/beat.js?v=29';

const $ = (id) => document.getElementById(id); const root = document.documentElement; const touch = matchMedia('(pointer: coarse)'); const calm = matchMedia('(prefers-reduced-motion: reduce)');
const view = createView($('view'), () => calm.matches); const NAME = { saad: 'Saad', sharkas: 'Adam' }; const other = (who) => (who === 'saad' ? 'sharkas' : 'saad'); const pickOne = (l) => l[Math.floor(Math.random() * l.length)];
const put = (n, words) => { if (n.textContent !== words) n.textContent = words; }; const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private window */ } return null; };

// home: two computers fight in the background · warm: you and a computer, until your friend is here · pair: two people, one keyboard · online
let mode = 'home'; let me = -1; let s = R.create(1); let duel = null; let line = null; let code = ''; let mine = store('stage-dive-who') === 'sharkas' ? 'sharkas' : 'saad'; let minds = [{ r: 5 }, { r: 9 }]; let stuck = 0; let wantsMore = false; let solos = 0;

/* ---------- Buttons ---------- */

const KEYS = { ArrowLeft: [1, R.LEFT], ArrowRight: [1, R.RIGHT], ArrowUp: [1, R.JUMP], Enter: [1, R.HIT], KeyA: [0, R.LEFT], KeyD: [0, R.RIGHT], KeyW: [0, R.JUMP], Space: [0, R.HIT] };
const down = new Set(); const fingers = new Map();
const keysOf = (side) => { let b = 0; for (const k of down) if (side < 0 || KEYS[k][0] === side) b |= KEYS[k][1]; return b; };
const own = () => { let b = keysOf(-1); for (const f of fingers.values()) b |= f; return b | (wantsMore ? R.AGAIN : 0); };
addEventListener('keydown', (e) => { if (!KEYS[e.code] || mode === 'home' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('button, a')) return; e.preventDefault(); wake(); down.add(e.code); });
addEventListener('keyup', (e) => { down.delete(e.code); }); addEventListener('blur', () => { down.clear(); fingers.clear(); });
addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) $('sound').click(); });
const light = () => { let b = 0; for (const f of fingers.values()) b |= f; for (const [n, bit] of [[$('walk').children[0], R.LEFT], [$('walk').children[1], R.RIGHT], [$('jump'), R.JUMP], [$('hit'), R.HIT]]) n.classList.toggle('on', !!(b & bit)); };
const touched = (e) => { // a thumb may slide from one button to the next
  const at = document.elementFromPoint(e.clientX, e.clientY)?.closest('#walk, #jump, #hit'); let bit = 0; if (at?.id === 'walk') { const r = at.getBoundingClientRect(); bit = e.clientX < r.left + r.width / 2 ? R.LEFT : R.RIGHT; } else if (at) bit = at.id === 'jump' ? R.JUMP : R.HIT; fingers.set(e.pointerId, bit); light();
};
$('pad').addEventListener('pointerdown', (e) => { e.preventDefault(); wake(); try { e.target.releasePointerCapture(e.pointerId); } catch { /* it had none */ } touched(e); });
addEventListener('pointermove', (e) => { if (fingers.has(e.pointerId)) touched(e); }); for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { if (fingers.delete(e.pointerId)) light(); });
for (const type of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(type, (e) => { if (!e.target.closest?.('output')) e.preventDefault(); }, { passive: false });

/* ---------- Sound ---------- */

let loud = store('stage-dive-mute') !== '1'; const drawSound = () => { setSound(loud ? 0.75 : 0); put($('sound'), loud ? 'Mute' : 'Unmute'); }; drawSound(); setTune(WORLDS.orphic.tune);
$('sound').addEventListener('click', () => { loud = !loud; store('stage-dive-mute', loud ? '0' : '1'); drawSound(); wake(); });
const SONGS = ['mafium', 'maiden', 'megadeth', 'a7x']; let song = 0; let songEnds = 0;
function music() { // one riff after the other, and the end of the world once the stage is gone
  if (s.phase !== 'fight' || mode === 'home') { songEnds = 0; return; } const now = performance.now(); if (now < songEnds) return; const id = R.fallen(s) > 2 ? 'doomsday' : SONGS[Math.floor(song / 2) % SONGS.length]; song += 1; const r = riffOf(id); songEnds = now + r.loop.length * r.sec * 1000; setBeat(WORLDS[id]); play('riff', id);
}
const NOISE = {
  swing: () => play('tap'), tug: () => play('tap'), hurt: (who, k) => { play('drum', k > 4 ? 'crash' : 'snare'); play('chord', Math.min(0.9, k * 0.13)); }, throw: () => play('drum', 'crash'), caught: () => play('poser'),
  solo: (who) => { if (s.who[who] === 'saad') play('solo', 'saad'); else play('drop'); }, grab: () => play('drop'), crack: () => play('drop'), fall: () => play('glass'), point: () => play('gold'), over: () => play('trophy'),
};
const GONE = { saad: ['Saad is outside, tuning', 'Saad left through the crowd', 'Security walked Saad out'], sharkas: ['Adam is outside with the lantern', 'Adam left through the crowd', 'Security walked Adam out'] }; let joke = '';
function happened(what, who, x, y, k) { view.event(what, who, x, y, s, k); if (mode !== 'home') NOISE[what]?.(who, k); if (what === 'point') joke = pickOne(GONE[s.who[1 - who]]); if (what === 'solo' && who === me) solos += 1; }

/* ---------- Words over the fight ---------- */

function words() {
  const [L, Q] = [s.who[0], s.who[1]].map((w) => NAME[w]); let big = ''; let small = ''; const you = me >= 0 ? s.who[me] : null; const win = s.won >= 0 ? NAME[s.who[s.won]] : '';
  if (mode !== 'home') {
    if (s.phase === 'ready') { big = s.wait < 62 ? (s.score[0] + s.score[1] ? 'Next round' : `${L} against ${Q}`) : ''; small = you && !(s.score[0] + s.score[1]) && s.wait < 90 ? `You are ${NAME[you]}. Your fans are ${you === 'saad' ? 'green' : 'orange'}.` : ''; }
    if (s.phase === 'fight' && s.round < 40 && !s.score[0] && !s.score[1]) big = 'Fight'; if (s.phase === 'point') { big = `${win} wins the round`; small = joke; }
    if (s.phase === 'fight' && s.p.some((p, i) => p.carried && (i === me || me < 0))) small = `${touch.matches ? 'Tap' : 'Press'} jump to get free`;
    else if (s.phase === 'fight' && you && s.p[me].charge >= R.FULL && solos < 3) small = touch.matches ? 'Hold Hit for your solo' : 'Hold Space for your solo';
    if (s.phase === 'over') { big = `${win} wins`; small = wantsMore ? 'Waiting for your friend' : mode === 'online' && s.again[1 - me] ? 'Your friend wants to play again' : ''; }
    if (mode === 'online' && stuck > 50) small = 'Waiting for your friend’s device';
  }
  put($('big'), big); put($('small'), small); $('big').style.color = win && (s.phase === 'point' || s.phase === 'over') ? `var(--${s.who[s.won] === 'saad' ? 'saad' : 'adam'})` : '';
  const again = s.phase === 'over' && mode !== 'home' && !wantsMore; if ($('again').hidden === again) $('again').hidden = !again; $('hit').classList.toggle('full', me >= 0 && s.p[me].charge >= R.FULL);
}
$('again').addEventListener('click', () => { wantsMore = true; wake(); $('again').blur(); });

/* ---------- From one screen to the next ---------- */

function show({ home = false, note = null }) {
  $('home').hidden = !home; $('leave').hidden = home; $('pad').hidden = home || !touch.matches || !!note?.middle; $('note').hidden = !note; if (note) { put($('note-title'), note.title); put($('note-text'), note.text || ''); $('address').hidden = !note.address; put($('address'), note.address || ''); $('note-go').hidden = !note.go; put($('note-go'), note.go || ''); $('note-go').onclick = note.act || null; $('note').classList.toggle('middle', !!note.middle); $('note').classList.toggle('line', !!note.line); } fit();
}
function begin(next, who, seat, seed = Math.random() * 2 ** 31) { mode = next; me = seat; duel = null; s = R.create(seed, who); wantsMore = false; stuck = 0; solos = 0; joke = ''; view.clear(); minds = [{ r: 5 + (seed | 0) }, { r: 9 + (seed | 0) }]; }
function home() { line?.close(); line = null; code = ''; if (location.hash) history.replaceState(null, '', location.pathname + location.search); begin('home', ['saad', 'sharkas'], -1); hush(); show({ home: true }); }
$('leave').addEventListener('click', home);
const fill = () => { if (touch.matches && Math.min(screen.width, screen.height) < 500 && !document.fullscreenElement) root.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); }; // on its side the picture is twice as big

for (const b of $('who').children) { const c = document.createElement('canvas'); c.width = 28; c.height = 28; c.getContext('2d').drawImage(portrait(b.dataset.who), 0, 0); b.prepend(c); b.addEventListener('click', () => { mine = b.dataset.who; store('stage-dive-who', mine); chosen(); }); }
const chosen = () => { for (const b of $('who').children) b.setAttribute('aria-pressed', String(b.dataset.who === mine)); }; chosen();
$('pair').addEventListener('click', () => { wake(); $('pair').blur(); begin('pair', [mine, other(mine)], -1); show({ note: null }); put($('small'), ''); hint = 420; });
let hint = 0;

const address = () => `${location.origin}${location.pathname}${location.search}#${code}`;
async function send() {
  const url = address(); $('note-go').blur(); if (shares()) { try { await navigator.share({ title: 'Stage Dive', text: 'Fight me in Stage Dive', url }); if (mode === 'warm') waitFor('Waiting for your friend'); return; } catch (e) { if (e.name === 'AbortError') return; /* changed their mind */ } }
  try { await navigator.clipboard.writeText(url); if (mode === 'warm') waitFor('Copied. Now send it to your friend'); } catch { $('address').hidden = false; put($('address'), url); getSelection().selectAllChildren($('address')); put($('note-text'), 'Copy the marked link and send it.'); sent = true; }
}
// Once the link is on its way, only a line of this stays, and the computer starts to fight back.
let sent = false; const shares = () => touch.matches && !!navigator.share;
function waitFor(title) { sent = true; show({ note: { title, line: true, go: shares() ? 'Send again' : 'Copy again', act: send } }); }
function invite(title = 'Send this link to your friend') { begin('warm', [mine, other(mine)], 0); sent = false; show({ note: { title, text: 'The fight starts as soon as they open it.', address: shares() ? '' : address(), go: shares() ? 'Send the link' : 'Copy the link', act: send } }); }
function start(seed, who, seat) { begin('online', who, seat, seed); duel = createDuel({ state: s, me: seat, send: (m) => line?.send(m), say: happened }); show({}); }

$('online').addEventListener('click', () => {
  wake(); $('online').blur(); code = newCode(); invite();
  line = connect({ code, host: true, on: {
    open() { const seed = Math.floor(Math.random() * 2 ** 31); const who = [mine, other(mine)]; start(seed, who, 0); line.send({ go: seed, who }, true); },
    hear(m, sure) { if (!sure) duel?.hear(m); }, gone() { begin('warm', [mine, other(mine)], 0); waitFor('Your friend is gone. The same link still works'); }, stuck() {}, busy() {},
  } });
});
function join() {
  wake(); fill(); const waiting = (text) => show({ note: { title: 'Looking for your friend', text, middle: true } }); waiting('They need to have the game open.');
  if (line) { line.retry(); return; }
  line = connect({ code, host: false, on: {
    open() { waiting('Found them.'); }, hear(m, sure) { if (sure && m.go) start(m.go, m.who, 1); else if (!sure) duel?.hear(m); },
    gone() { begin('home', ['saad', 'sharkas'], -1); hush(); show({ note: { title: 'Your friend is gone', text: '', go: 'Look for them again', act: join, middle: true } }); },
    stuck() { show({ note: { title: 'You cannot reach each other', text: 'Some mobile networks block this. It usually works when one of you is on Wi-Fi.', go: 'Try again', act: join, middle: true } }); },
    busy() { line?.close(); line = null; show({ note: { title: 'Two people are already playing here', text: '', go: 'Start my own', act: home, middle: true } }); },
  } });
}

/* ---------- Time ---------- */

function advance() {
  if (mode === 'home') R.step(s, [R.computer(s, 0, minds[0], 0.7), R.computer(s, 1, minds[1], 0.7)], happened);
  else if (mode === 'warm') { R.step(s, [own(), sent ? R.computer(s, 1, minds[1], 0.4) : 0], happened); if (s.phase === 'ready') wantsMore = false; }
  else if (mode === 'pair') { const more = wantsMore ? R.AGAIN : 0; R.step(s, [keysOf(0) | more, keysOf(1) | more], happened); if (s.phase === 'ready') wantsMore = false; }
  else if (duel) { stuck = duel.tick(own()) ? 0 : stuck + 1; s = duel.state; if (s.phase === 'ready') wantsMore = false; }
}
let before = 0; let owed = 0; const STEP = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(0.1, Math.max(0, (now - before) / 1000)); before = now; if (Math.abs(dt - STEP) < 0.0025) dt = STEP; // a screen's sixtieth is never quite one
  owed = Math.min(owed + dt, STEP * 6); while (owed > STEP - 1e-6) { owed -= STEP; advance(); }
  groove(s.phase === 'fight', (name) => { view.beat(name); if (mode !== 'home' && name !== 'hat') play('drum', name); }); music(); view.draw(s, dt, me); words();
  if (hint > 0 && mode === 'pair') { hint -= dt * 60; put($('small'), `${NAME[s.who[0]]}: A, D, W and Space. ${NAME[s.who[1]]}: arrows and Enter.`); }
}
// A page nobody sees gets no pictures. Its friend is told that it is still there.
setInterval(() => { if (document.hidden && duel) duel.again(); }, 400); document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); down.clear(); fingers.clear(); } });

function fit() {
  const { k, w } = fitPage(); const r = $('room').getBoundingClientRect(); const [rw, rh] = [r.width / k, r.height / k]; const dots = (devicePixelRatio || 1) * k; let z = Math.min(rw / R.W, rh / R.H); if (!touch.matches && z > 1) z = Math.max(1, Math.floor(z * dots * 2) / dots / 2); // half dots at worst, which keeps the pixels even enough
  $('screen').style.width = `${R.W * z}px`; $('screen').style.height = `${R.H * z}px`; view.small = z < 1.3; return w;
}
new ResizeObserver(fit).observe($('room')); for (const on of [window, window.visualViewport]) on?.addEventListener('resize', fit);

if (isCode(location.hash.slice(1))) { code = location.hash.slice(1); show({ note: { title: 'Your friend wants to fight', text: 'Your own fans throw you back up. Theirs carry you out.', go: 'Fight', act: join, middle: true } }); } else show({ home: true });
requestAnimationFrame((now) => { before = now; requestAnimationFrame(frame); });
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.stageDive = { get s() { return s; }, get duel() { return duel; }, get mode() { return mode; }, get link() { return address(); }, R }; // for tests
