// Online co-op with PeerJS: two browsers connect directly using a 4-letter room code.
// PeerJS's free public server only introduces the two players; game messages go browser-to-browser.
const PREFIX = 'jackpot-raiders-';
let peer = null, conn = null;

export const net = {
  onMsg: null, onClose: null, onError: null,
  send: msg => { if (conn?.open) conn.send(msg); },
};

async function newPeer(id) {
  const { default: Peer } = await import('https://esm.sh/peerjs@1.5.4?bundle'); // loaded only when used
  return new Promise((ok, fail) => {
    const p = new Peer(id);
    p.on('open', () => ok(p));
    p.on('error', e => { fail(e); net.onError?.(e); });
  });
}

function wire(c, onReady) {
  conn = c;
  c.on('open', onReady);
  c.on('data', msg => net.onMsg?.(msg));
  c.on('close', () => { conn = null; net.onClose?.(); });
}

export async function hostRoom(onReady) {
  leave();
  const code = Math.random().toString(36).slice(2, 6).toUpperCase();
  peer = await newPeer(PREFIX + code);
  peer.on('connection', c => (conn ? c.close() : wire(c, onReady))); // room holds 2 players
  return code;
}

export async function joinRoom(code, onReady) {
  leave();
  peer = await newPeer();
  wire(peer.connect(PREFIX + code.trim().toUpperCase(), { reliable: true }), onReady);
}

export function leave() {
  const p = peer;
  conn = peer = null; // clear first so the close event doesn't look like a dropped partner
  net.onClose = null;
  p?.destroy();
}
