// Connects two devices to each other. A public meeting point (the free one of PeerJS) passes on two short
// messages so they can find each other; after that everything goes directly from one to the other. It only passes
// on messages in the form its own client sends them, and hangs up on any other: see `letter`.

const local = ['localhost', '127.0.0.1'].includes(location.hostname); const asked = local && new URLSearchParams(location.search).get('meet');
const MEET = asked || 'wss://0.peerjs.com/peerjs'; const ICE = asked ? [] : [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'; // none that look alike
const random = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => LETTERS[x % LETTERS.length]).join('');
// The same fields as PeerJS 1.5.4 and no others: an answer with more than these is refused (code 1008).
const letter = (type, sdp, connectionId) => ({ sdp: { type, sdp }, type: 'data', connectionId, ...(type === 'offer' && { label: connectionId, reliable: false, serialization: 'binary' }) });
export const newCode = () => random(7); export const isCode = (c) => new RegExp(`^[${LETTERS}]{7}$`).test(c);

// on: { open(), hear(message, sure), gone(voluntary), stuck(), slow(), busy() }
export function connect({ code, host, on }) {
  const id = host ? `stagedive3-${code}` : `stagedive3-${code}-${random(8)}`; const there = `stagedive3-${code}`; const token = random(12);
  let ws = null; let pc = null; let fast = null; let sure = null; let guest = ''; let mine = null; let over = false; let live = false; let beat = 0; let again = 0; let ask = 0; let patience = 0;
  const tell = (type, dst, payload) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ type, dst, payload })); };
  function meet() {
    if (over || (live && !host) || (ws && ws.readyState < 2)) return; const mineWs = new WebSocket(`${MEET}?key=peerjs&id=${id}&token=${token}&version=1.5.4`); ws = mineWs;
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.type === 'OPEN') { if (!host) offer(); } else if (m.type === 'OFFER' && host) answer(m.src, m.payload); else if (m.type === 'ANSWER' && !host && m.src === there) accept(m.payload); };
    ws.onclose = () => { if (ws === mineWs) { ws = null; clearTimeout(again); again = setTimeout(meet, 1200); } }; ws.onerror = () => {};
    clearInterval(beat); beat = setInterval(() => { if (ws?.readyState === 1) ws.send('{"type":"HEARTBEAT"}'); }, 5000);
  }
  function peer() {
    pc?.close(); const now = new RTCPeerConnection({ iceServers: ICE }); pc = now; mine = null; let ready = 0; const up = () => { ready += 1; if (ready < 2 || pc !== now || over) return; live = true; clearInterval(ask); clearTimeout(patience); if (!host) { clearInterval(beat); const w = ws; ws = null; w?.close(); } on.open(); };
    fast = pc.createDataChannel('fast', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }); sure = pc.createDataChannel('sure', { negotiated: true, id: 2 });
    for (const c of [fast, sure]) { c.onopen = up; c.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (pc !== now) return; if (m.bye) lost(now, m.bye === 2); else on.hear(m, c === sure); }; c.onclose = () => lost(now, false); }
    let doubt = 0; now.onconnectionstatechange = () => { clearTimeout(doubt); if (now.connectionState === 'failed') lost(now, false); if (now.connectionState === 'disconnected') doubt = setTimeout(() => lost(now, false), 7000); }; return now;
  }
  function lost(which, voluntary = false) { if (over || which !== pc) return; const was = live; live = false; guest = ''; mine = null; pc = null; which.close(); if (was) on.gone(voluntary); else if (!host) on.stuck(); if (host) meet(); }
  // One message each way: wait until this device knows how it can be reached, but not for ever.
  const settled = (c) => new Promise((ok) => { if (c.iceGatheringState === 'complete') { ok(); return; } const t = setTimeout(ok, 2000); c.addEventListener('icecandidate', (e) => { if (/ typ srflx /.test(e.candidate?.candidate || '')) setTimeout(ok, 200); }); c.addEventListener('icegatheringstatechange', () => { if (c.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
  async function offer() {
    if (mine || live || over) { if (mine) tell('OFFER', there, mine); return; } const c = peer(); await c.setLocalDescription(await c.createOffer()); await settled(c); if (pc !== c || over) return; mine = letter('offer', c.localDescription.sdp, `dc_${random(10)}`); tell('OFFER', there, mine);
    // The friend may still be in the chat where they sent the link from, and their page asleep. So keep asking for as long as it takes, and only say after a while that nobody has answered yet.
    clearInterval(ask); ask = setInterval(() => { if (!live && mine) { if (c.signalingState === 'have-local-offer') tell('OFFER', there, mine); } }, 2500);
    clearTimeout(patience); patience = setTimeout(() => { if (!live && pc === c) on.slow?.(); }, 15000);
  }
  async function answer(from, p) {
    const sdp = p?.sdp?.sdp; const no = p?.connectionId; if (over || typeof sdp !== 'string' || typeof from !== 'string') return; if (live || (guest && guest !== `${from} ${no}` && pc?.connectionState === 'connecting')) { if (!guest.startsWith(from)) tell('ANSWER', from, letter('answer', sdp, 'busy')); return; }
    if (guest === `${from} ${no}`) { if (mine) tell('ANSWER', from, mine); return; } guest = `${from} ${no}`;
    try { const c = peer(); await c.setRemoteDescription({ type: 'offer', sdp }); await c.setLocalDescription(await c.createAnswer()); await settled(c); if (pc !== c || over) return; mine = letter('answer', c.localDescription.sdp, no); tell('ANSWER', from, mine); } catch { guest = ''; mine = null; }
  }
  async function accept(p) { if (p?.connectionId === 'busy') { on.busy(); return; } if (!pc || !mine || p?.connectionId !== mine.connectionId || pc.signalingState !== 'have-local-offer') return; try { await pc.setRemoteDescription({ type: 'answer', sdp: p.sdp.sdp }); } catch { return; } const c = pc; clearTimeout(patience); patience = setTimeout(() => { if (!live && pc === c) lost(c, false); }, 15000); }
  const awake = () => { if (!document.hidden) meet(); }; document.addEventListener('visibilitychange', awake); meet();
  return {
    get live() { return live; },
    send(m, certain) { const c = certain ? sure : fast; if (live && c?.readyState === 'open' && (certain || c.bufferedAmount < 20000)) c.send(JSON.stringify(m)); },
    async rtt() {
      if (!live || !pc?.getStats) return null;
      try {
        const report = await pc.getStats();
        for (const st of report.values()) {
          if (st.type === 'candidate-pair' && (st.nominated || st.state === 'succeeded') && typeof st.currentRoundTripTime === 'number') {
            return Math.round(st.currentRoundTripTime * 1000);
          }
        }
      } catch { /* ignore */ }
      return null;
    },
    retry() { if (!over && !live) { pc?.close(); pc = null; mine = null; if (ws?.readyState === 1) offer(); else meet(); } },
    bye(voluntary = false) { if (live && sure?.readyState === 'open') sure.send(voluntary ? '{"bye":2}' : '{"bye":1}'); },
    close(voluntary = true) { this.bye(voluntary); over = true; live = false; for (const x of [beat, ask]) clearInterval(x); for (const x of [again, patience]) clearTimeout(x); document.removeEventListener('visibilitychange', awake); const w = ws; ws = null; w?.close(); const c = pc; setTimeout(() => c?.close(), 150); },
  };
}
