// Online rooms with PeerJS. The HOST's browser runs the game; every GUEST connects
// straight to the host with a 4-letter code. PeerJS's free server only introduces them.
const PREFIX = 'sitolia-showdown-';
const MAX_GUESTS = 9; // 2 teams × 5 players = 10 people including the host
let peer = null;
const conns = new Map(); // host: guestId → connection · guest: 'host' → connection

export const net = { role: null, myId: 'local', onMsg: null, onLeave: null, onError: null };
export const connectedIds = () => [...conns.keys()];

async function newPeer(id) {
  const { default: Peer } = await import('https://esm.sh/peerjs@1.5.4?bundle'); // loaded only when used
  return new Promise((ok, fail) => {
    const p = new Peer(id);
    p.on('open', () => ok(p));
    p.on('error', e => { fail(e); net.onError?.(e); });
  });
}

function wire(c, id) {
  c.on('data', msg => net.onMsg?.(msg, id));
  c.on('close', () => { conns.delete(id); net.onLeave?.(id); });
}

export async function hostRoom() {
  leave();
  const code = Math.random().toString(36).slice(2, 6).toUpperCase();
  peer = await newPeer(PREFIX + code);
  net.role = 'host';
  net.myId = 'host';
  peer.on('connection', c => {
    if (conns.size >= MAX_GUESTS) return c.close(); // room full
    c.on('open', () => { conns.set(c.peer, c); wire(c, c.peer); });
  });
  return code;
}

export async function joinRoom(code) {
  leave();
  peer = await newPeer();
  net.role = 'guest';
  net.myId = peer.id;
  const c = peer.connect(PREFIX + code.trim().toUpperCase(), { reliable: true });
  await new Promise((ok, fail) => { c.on('open', ok); setTimeout(() => fail(new Error('Room not found')), 10000); });
  conns.set('host', c);
  wire(c, 'host');
}

// Guest: sends to the host. Host: sends to everyone (or one guest if `to` is given).
export function send(msg, to) {
  if (to) conns.get(to)?.send(msg);
  else conns.forEach(c => c.open && c.send(msg));
}

export function leave() {
  const p = peer;
  peer = null;
  conns.clear();
  net.role = null;
  net.myId = 'local';
  p?.destroy();
}
