// The match logic: THROW phase (slingshot at the pile) and REBUILD phase (the runner walks
// around the 3D ground restacking stones while a defender chases and throws the ball).
// Drawing is in view3d.js. Online: the host runs this logic; guests send inputs and draw the state.
import { $, show, banner } from './ui.js';
import { sfx, play } from './audio.js';
import { net, send, connectedIds } from './net.js';
import * as view from './view3d.js';
import { STONES, REBUILD_SECONDS, MEMES, STONE_H, PILE, THROW_POS, DEF_START, DEF_SPOTS, RUN_SPEED, DEF_SPEED, JUMP_SPEED,
  canPick, stepBall, lobVelocity, aimVelocity, hitsPile, hitsPlayer, flatDist, clampToField, nextAlive } from './rules.js';

let g = null; // the current match

// mode: 'host' (runs the game, sends state) or 'guest' (sends inputs, draws state).
// Each team has players (names) and ids (the peer id of the device that controls each player).
export function startMatch(teams, target, onEnd, mode) {
  g = {
    mode, target, onEnd, myKeys: {}, lastSync: 0,
    teams: teams.map(t => ({ name: t.name, players: t.players, ids: t.ids, score: 0, turn: 0, defTurn: 0 })),
    attack: 0, phase: 'aim', thrown: 0, ball: null, drag: null, charge: null, aimSide: 0, stacked: STONES, loose: [],
    runner: null, def: { ...DEF_START, y: 0 }, runKeys: {}, defKeys: {},
    outs: new Set(), defCooldown: 0, rebuildEnd: 0, caption: '', over: false,
  };
  show('game');
  view.init($('field'));
  bindInputs();
  if (mode === 'guest') net.onMsg = fromHost;
  if (mode === 'host') net.onMsg = (m, from) => { if (m.t === 'input') applyInput(m.a, from); };
  if (mode !== 'guest') { newAttack(0, MEMES.start); fx('start'); }
  hud();
  let last = performance.now();
  const match = g;
  requestAnimationFrame(function loop(now) {
    if (match !== g) return; // a new match started; stop this loop
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (match.mode !== 'guest') update(dt, now);
    if (match.mode === 'host' && now - match.lastSync > 40) { match.lastSync = now; send({ t: 'state', s: snapshot() }); }
    view.render(viewState(now), dt);
    timer(now);
    requestAnimationFrame(loop);
  });
}

const attackTeam = () => g.teams[g.attack];
const defendTeam = () => g.teams[1 - g.attack];
const thrower = () => attackTeam().turn % attackTeam().players.length;
const defender = () => defendTeam().defTurn % defendTeam().players.length;
const throwerId = () => attackTeam().ids[thrower()];
const runnerId = () => g.runner && attackTeam().ids[g.runner.who];
const defenderId = () => defendTeam().ids[defender()];
// I control a role if it's my id, or I'm the host standing in for someone who left, or it's one-laptop play.
const isMe = id => id === net.myId || (g.mode === 'host' && id !== 'host' && !connectedIds().includes(id));

// Sound + banner here, and on every guest's screen when hosting.
function fx(sound, text) {
  if (sound) play(sound);
  if (text) { g.caption = text; banner(text); hud(); }
  if (g.mode === 'host') send({ t: 'fx', sound, text });
}
const say = text => fx(null, text);

function newAttack(team, text) {
  Object.assign(g, { attack: team, thrown: 0, phase: 'aim', stacked: STONES, loose: [], ball: null, runner: null,
    def: { ...DEF_START, y: 0 } });
  say(text);
}

// ---------- Input ----------
// Keys: in one-laptop play the runner uses W A S D (+ Space to jump) and the defender uses the ARROW keys.
// Online, each player uses either set on their own device.
const RUN_KEYS = { w: 'up', s: 'down', a: 'left', d: 'right', ' ': 'jump' };
const DEF_KEYS = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right' };

function bindInputs() {
  const cv = $('field');
  cv.onpointerdown = e => {
    if (g.phase === 'aim' && !g.ball && isMe(throwerId())) g.drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    if (g.phase === 'rebuild' && isMe(defenderId())) {
      const p = view.groundPoint(e.clientX, e.clientY);
      if (p) act({ kind: 'def', x: p.x, z: p.z });
    }
  };
  onpointermove = e => { if (g?.drag) { g.drag.dx = e.clientX - g.drag.x; g.drag.dy = e.clientY - g.drag.y; } };
  onpointerup = () => {
    if (!g?.drag) return;
    const { dx, dy } = g.drag;
    g.drag = null;
    if (dy > 25) act({ kind: 'throw', dx, dy }); // a tiny pull is a click, not a throw
  };
  const setKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (!(k in RUN_KEYS || k in DEF_KEYS) || e.target.tagName === 'INPUT') return;
    e.preventDefault();
    if (!e.repeat) padKey(k, down);
  };
  onkeydown = e => g && setKey(e, true);
  onkeyup = e => g && setKey(e, false);
}

// Turn pressed keys into directions, using one key set or both.
function dirs(keys, ...maps) {
  const d = {};
  for (const m of maps) for (const k in m) if (keys[k]) d[m[k]] = true;
  return d;
}

// A player action. Guests send it to the host; the host applies it.
function act(a) {
  if (g.mode === 'guest') send({ t: 'input', a });
  else applyInput(a, net.myId);
}

// Runs on the host. Checks the sender really controls that role (guests can't cheat).
function applyInput(a, from) {
  const ok = id => from === id || (from === 'host' && isMe(id));
  if (a.kind === 'throw' && g.phase === 'aim' && !g.ball && ok(throwerId())) {
    g.ball = { x: THROW_POS.x + 0.4, y: 1.2, z: THROW_POS.z, ...aimVelocity(+a.dx || 0, +a.dy || 0), from: 'attack' };
    view.action('attacker', 'Punch');
    sfx.throw();
  }
  if (a.kind === 'def' && g.phase === 'rebuild' && ok(defenderId())) defenderThrow(+a.x || 0, +a.z || 0);
  if (a.kind === 'keys' && g.phase === 'rebuild') {
    if (ok(runnerId())) g.runKeys = dirs(a.keys, RUN_KEYS, DEF_KEYS);
    if (ok(defenderId())) g.defKeys = dirs(a.keys, DEF_KEYS, RUN_KEYS);
  }
}

function defenderThrow(x, z) {
  const now = performance.now();
  if (g.ball || now < g.defCooldown) return;
  g.defCooldown = now + 1000;
  const from = { x: g.def.x, y: 1.3, z: g.def.z }, to = { x, y: 0, z };
  const t = Math.max(0.5, Math.min(1.1, flatDist(from, to) / 9));
  g.ball = { ...from, ...lobVelocity(from, to, t), from: 'defend', target: { x, z } };
  defendTeam().defTurn++; // the next defender throws next time
  view.action('defender', 'Punch');
  sfx.throw();
  hud();
}

// ---------- Game logic ----------
function update(dt, now) {
  if (g.over) return;
  updateBall(dt);
  for (const s of g.loose) if (!s.resting) { stepBall(s, dt); if (s.y <= 0) { s.y = 0; s.resting = true; } }
  if (g.phase === 'rebuild') { updateRunner(dt, now); move(g.def, g.defKeys, DEF_SPEED, dt); }
}

// Move a player on the ground with up/down/left/right (+ jump for the runner).
function move(p, d, speed, dt) {
  const vx = (d.right ? 1 : 0) - (d.left ? 1 : 0), vz = (d.down ? 1 : 0) - (d.up ? 1 : 0);
  const len = Math.hypot(vx, vz) || 1;
  p.x += vx / len * speed * dt;
  p.z += vz / len * speed * dt;
  clampToField(p);
  if (d.jump && p.y === 0 && p.vy !== undefined) p.vy = JUMP_SPEED;
  if (p.vy !== undefined) { p.vy -= 14 * dt; p.y = Math.max(0, p.y + p.vy * dt); if (p.y === 0) p.vy = 0; }
}

function updateBall(dt) {
  const b = g.ball;
  if (!b) return;
  stepBall(b, dt);
  if (b.from === 'attack' && g.stacked === STONES && hitsPile(b, STONES)) return pileHit();
  if (b.from === 'defend' && g.runner && hitsPlayer(b, g.runner)) return runnerOut();
  if (b.y < 0 || Math.abs(b.x) > 14 || Math.abs(b.z) > 10) {
    g.ball = null;
    if (b.from === 'attack') miss(); else sfx.bounce();
  }
}

function miss() {
  fx('miss');
  attackTeam().turn++;
  g.thrown++;
  if (g.thrown >= attackTeam().players.length) return newAttack(1 - g.attack, `${MEMES.miss} ${MEMES.switch}`);
  say(MEMES.miss);
}

function pileHit() {
  g.ball = null;
  fx('crash');
  setTimeout(() => fx('hit'), 500);
  // Every stone flies to its own random spot 2–5 m around the pile.
  g.loose = Array.from({ length: STONES }, (_, i) => {
    const a = (i / STONES) * Math.PI * 2 + Math.random() * 0.6, r = 2 + Math.random() * 3;
    const from = { x: PILE.x, y: (i + 0.5) * STONE_H, z: PILE.z };
    return { i, ...from, ...lobVelocity(from, { x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r * 0.8 }, 0.7 + Math.random() * 0.3), resting: false };
  });
  g.stacked = 0;
  g.phase = 'rebuild';
  g.outs = new Set();
  g.runner = { who: thrower(), ...THROW_POS, y: 0, vy: 0, carry: null };
  g.runKeys = {};
  g.defKeys = {};
  attackTeam().turn++;
  g.rebuildEnd = performance.now() + REBUILD_SECONDS * 1000;
  say(MEMES.hit);
}

function updateRunner(dt, now) {
  const r = g.runner;
  move(r, g.runKeys, RUN_SPEED, dt);
  if (r.carry === null) { // pick up the next stone in order when standing on it
    const s = g.loose.find(s => canPick(s.i, g.stacked) && s.resting && flatDist(s, r) < 0.6);
    if (s && r.y < 0.3) { r.carry = s.i; g.loose = g.loose.filter(o => o !== s); sfx.pick(); }
  } else if (flatDist(r, PILE) < 0.8) { // drop it on the pile
    r.carry = null;
    g.stacked++;
    sfx.place();
    if (g.stacked === STONES) return pileDone();
  }
  if (now > g.rebuildEnd) { fx('out'); newAttack(1 - g.attack, `${MEMES.timeup} ${MEMES.switch}`); }
}

function runnerOut() {
  g.ball = null;
  const r = g.runner;
  fx('out');
  if (r.carry !== null) g.loose.push({ i: r.carry, x: r.x, y: 1, z: r.z, vx: 0, vy: 0, vz: 0, resting: false });
  g.outs.add(r.who);
  const next = nextAlive(attackTeam().players.length, r.who, g.outs);
  if (next === null) return newAttack(1 - g.attack, `${MEMES.fail} ${MEMES.switch}`);
  g.runner = { who: next, ...THROW_POS, y: 0, vy: 0, carry: null };
  g.runKeys = {};
  say(`${MEMES.out} ${attackTeam().players[next]}, your turn!`);
}

function pileDone() {
  const t = attackTeam();
  t.score++;
  fx('sitolia');
  setTimeout(() => fx('cheer'), 300);
  if (t.score >= g.target) {
    g.over = true;
    view.action('attacker', 'Dance');
    setTimeout(() => { fx('win'); if (g.mode === 'host') send({ t: 'end', team: g.attack }); g.onEnd(t); }, 1500);
    return say(`${MEMES.win} ${t.name}`);
  }
  newAttack(g.attack, MEMES.sitolia + ' Throw again!');
}

// ---------- Online sync ----------
function snapshot() {
  const { phase, attack, thrown, stacked, loose, ball, runner, def, caption, over } = g;
  return { phase, attack, thrown, stacked, loose, ball, runner, def, caption, over, outs: [...g.outs],
    rebuildLeft: g.rebuildEnd - performance.now(), teams: g.teams.map(({ score, turn, defTurn }) => ({ score, turn, defTurn })) };
}

function fromHost(m) {
  if (m.t === 'state') {
    const { teams, outs, rebuildLeft, ...rest } = m.s;
    const changed = rest.phase !== g.phase || rest.runner?.who !== g.runner?.who || rest.attack !== g.attack;
    Object.assign(g, rest, { outs: new Set(outs), rebuildEnd: performance.now() + rebuildLeft });
    teams.forEach((t, i) => Object.assign(g.teams[i], t));
    if (changed) hud();
  }
  if (m.t === 'fx') { if (m.sound) play(m.sound); if (m.text) { g.caption = m.text; banner(m.text); hud(); } }
  if (m.t === 'end') g.onEnd(g.teams[m.team]);
}

// ---------- What the 3D view needs this frame ----------
function viewState() {
  const at = g.attack, a = attackTeam(), d = defendTeam();
  const runner = g.runner;
  let aim = [];
  const myThrow = g.phase === 'aim' && !g.ball && isMe(throwerId());
  const pull = g.drag || (myThrow && chargeDrag());
  $('power').hidden = !myThrow;
  if (myThrow) $('power-fill').style.width = (g.charge != null ? pull.power * 100 : 0) + '%';
  if (pull) { // dotted path of where the ball would fly if released now
    const p = { x: THROW_POS.x + 0.4, y: 1.2, z: THROW_POS.z, ...aimVelocity(pull.dx, pull.dy) };
    for (let k = 0; k < 30 && p.y > 0; k++) { for (let s = 0; s < 4; s++) stepBall(p, 0.012); aim.push({ x: p.x, y: p.y, z: p.z }); }
  }
  const meRole = g.phase === 'rebuild' ? (isMe(runnerId()) ? 'attacker' : isMe(defenderId()) ? 'defender' : null) : null;
  return {
    phase: g.phase, stacked: g.stacked, loose: g.loose, ball: g.ball, aim, carry: runner?.carry ?? null, glow: g.phase === 'rebuild' ? g.stacked : -1,
    attacker: runner ? { team: at, x: runner.x, y: runner.y, z: runner.z, name: a.players[runner.who] }
      : g.phase === 'aim' ? { team: at, ...THROW_POS, y: 0, name: a.players[thrower()] } : null,
    defender: { team: 1 - at, x: g.def.x, y: 0, z: g.def.z, name: d.players[defender()] },
    crowd: crowd(), follow: meRole,
  };
}

// Everyone not currently playing still stands on the field: attackers wait behind the throw line
// (OUT players sit), defenders spread around the field.
function crowd() {
  const list = [];
  const activeAtt = g.runner ? g.runner.who : g.phase === 'aim' ? thrower() : -1;
  attackTeam().players.forEach((name, j) => {
    if (j === activeAtt) return;
    const out = g.phase === 'rebuild' && g.outs.has(j);
    list.push({ team: g.attack, name: name + (out ? ' ❌' : ''), x: THROW_POS.x - 1.8 - (out ? 1.2 : 0), y: 0, z: -3 + j * 1.5, anim: out ? 'Sitting' : 'Idle' });
  });
  let k = 0;
  defendTeam().players.forEach((name, j) => {
    if (j === defender()) return;
    list.push({ team: 1 - g.attack, name, ...DEF_SPOTS[k++ % DEF_SPOTS.length], y: 0, anim: 'Idle' });
  });
  return list;
}

// ---------- HUD (HTML around the 3D view) ----------
function timer(now) {
  if (Math.floor(now / 500) !== g.lastHud) { g.lastHud = Math.floor(now / 500); hud(); } // guests learn turn changes from state, so refresh text often
  const show = g.phase === 'rebuild' && !g.over;
  $('timer').hidden = !show;
  if (!show) return;
  const left = Math.max(0, (g.rebuildEnd - now) / 1000);
  $('timer-fill').style.width = left / REBUILD_SECONDS * 100 + '%';
  $('timer-fill').classList.toggle('low', left < 10);
  $('timer-text').textContent = `🧱 ${g.stacked}/${STONES} · next: stone #${g.stacked + 1} · ${Math.ceil(left)}s`;
}

const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); // player names are user input

function hud() {
  g.teams.forEach((t, i) => {
    $(`name${i}`).textContent = t.name;
    $(`score${i}`).textContent = t.score;
    $(`role${i}`).textContent = i === g.attack ? '🎯 ATTACK' : '🛡️ DEFEND';
    $(`roster${i}`).innerHTML = t.players.map((p, j) => {
      const active = g.phase === 'aim' ? i === g.attack && j === thrower()
        : i === g.attack ? g.runner?.who === j : j === defender();
      const out = i === g.attack && g.phase === 'rebuild' && g.outs.has(j);
      return `<li class="${active ? 'active' : ''} ${out ? 'out' : ''}">${esc(p)}${out ? ' ❌' : ''}</li>`;
    }).join('');
  });
  const you = id => (id === net.myId ? ' <span class="you">YOU!</span>' : '');
  const a = attackTeam().players;
  $('turn').innerHTML = g.phase === 'aim'
    ? `🎯 <b>${esc(a[thrower()])}</b>${you(throwerId())}: hold 🎯 THROW (or Space), release to throw · ◀ ▶ aim`
    : `🧱 <b>${esc(a[g.runner.who])}</b>${you(runnerId())}: arrows / WASD to run, Space jump, stack biggest first! &nbsp;
       🔵 <b>${esc(defendTeam().players[defender()])}</b>${you(defenderId())}: arrows to move, 🎯 THROW (or click the ground) to hit the runner!`;
  $('caption').textContent = g.caption;
  // Big prompt over the field: tells THIS device exactly what to do right now.
  const r = g.runner;
  $('prompt').textContent = g.phase === 'aim'
    ? (isMe(throwerId()) ? '🎯 YOUR THROW! Hold THROW (or Space) — release when the power bar is right · ◀ ▶ to aim'
      : `⏳ Waiting for ${a[thrower()]} to throw…`)
    : g.phase === 'rebuild' && r
      ? (isMe(runnerId()) ? `🏃 RUN! Pick stone #${g.stacked + 1} and stack it on the circle`
        : isMe(defenderId()) ? '🛡️ DEFEND! Move close, tap 🎯 THROW to hit the runner'
        : `👀 ${a[r.who]} is rebuilding…`)
      : '';
  $('prompt').hidden = !$('prompt').textContent;
}

// ---------- On-screen controls (phones, or the 🎮 button on desktop) ----------
// Direction buttons act like the W A S D keys. The 🎯 button throws at the runner if you're the defender.
export function padKey(key, down) {
  if (!g) return;
  if (g.phase === 'aim' && isMe(throwerId())) { // aiming: left/right turn the throw, Space = THROW button
    if (key === ' ') return down ? padThrow() : padThrowRelease();
    const side = { a: -1, arrowleft: -1, d: 1, arrowright: 1 }[key];
    if (side && down) g.aimSide = Math.max(-1, Math.min(1, g.aimSide + side * 0.25));
  }
  if (g.myKeys[key] === down) return;
  g.myKeys[key] = down;
  if (g.phase === 'rebuild') act({ kind: 'keys', keys: { ...g.myKeys } });
}
// Hold to charge: power swings 0 → 1 → 0 so timing the release is the skill.
function chargeDrag() {
  const t = g.charge == null ? 0.5 : ((performance.now() - g.charge) / 900) % 2;
  const power = t < 1 ? t : 2 - t;
  return { dx: -g.aimSide * 133, dy: 60 + power * 240, power }; // same units as a mouse drag
}
export function padThrowRelease() {
  if (g?.charge == null) return;
  const { dx, dy } = chargeDrag();
  g.charge = null;
  if (g.phase === 'aim' && !g.ball) act({ kind: 'throw', dx, dy });
}
export function padThrow() {
  if (g?.phase === 'aim' && !g.ball && isMe(throwerId())) g.charge = performance.now();
  if (g?.phase === 'rebuild' && g.runner && isMe(defenderId())) act({ kind: 'def', x: g.runner.x, z: g.runner.z });
}

export const matchState = () => g; // read-only peek, used by the browser test
