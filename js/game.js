// The match: THROW phase (slingshot at the pile) and REBUILD phase
// (attacker restacks the stones while a defender throws the ball at them).
import { $, show, banner } from './ui.js';
import { sfx, play } from './audio.js';
const groundX = (...a) => view3d?.groundX(...a);
import { net, send, connectedIds } from './net.js';
import { STONES, REBUILD_SECONDS, MEMES, stoneWidth, STONE_H, canPick, stepBall, lobVelocity, hitsRect, nextAlive } from './rules.js';

const W = 960, H = 540, GROUND = 470, PILE_X = 520, THROW_X = 110, DEF_X = 870;
const PILE_RECT = { x: PILE_X - 50, y: GROUND - STONES * STONE_H, w: 100, h: STONES * STONE_H };
const STONE_COLORS = ['#8d6e63', '#a1887f', '#795548', '#bcaaa4', '#6d4c41', '#d7ccc8', '#5d4037'];
const img = src => Object.assign(new Image(), { src });
const ART = { field: img('assets/field.webp'), chars: [img('assets/red.webp'), img('assets/blue.webp')] };
const FACES_RIGHT = [true, false]; // red boy faces right, blue girl faces left in the art

let g = null; // the current match

// 3D view loads separately; if it fails (old browser, no WebGL, offline CDN) the 2D view is used.
let view3d = null;
import('./view3d.js').then(m => { view3d = m; }).catch(() => {});
export const use3d = () => !!view3d && localStorage.getItem('sitolia-2d') !== '1';

// ---------- Setup ----------
// mode: 'local' (one laptop), 'host' (runs the game, sends state) or 'guest' (sends inputs, draws state).
// Each team has players (names) and ids (who controls them online; 'local' for one-laptop play).
export function startMatch(teams, target, onEnd, mode = 'local') {
  g = {
    mode, myKeys: {}, lastSync: 0,
    teams: teams.map(t => ({ name: t.name, players: t.players, ids: t.ids, score: 0, turn: 0, defTurn: 0 })),
    target, onEnd, attack: 0, phase: 'aim', thrown: 0,
    ball: null, drag: null, stacked: STONES, loose: [], keys: {},
    runner: null, outs: new Set(), defCooldown: 0, rebuildEnd: 0, caption: '', over: false,
  };
  show('game');
  bindInputs();
  if (mode === 'guest') net.onMsg = fromHost;
  if (mode === 'host') net.onMsg = (m, from) => { if (m.t === 'input') applyInput(m.a, from); };
  if (mode !== 'guest') { newAttack(0, MEMES.start); fx('start'); }
  let last = performance.now();
  const match = g;
  requestAnimationFrame(function loop(now) {
    if (match !== g) return; // a new match started; stop this loop
    if (match.mode !== 'guest') update(Math.min(0.033, (now - last) / 1000), now);
    if (match.mode === 'host' && now - match.lastSync > 40) { match.lastSync = now; send({ t: 'state', s: snapshot() }); }
    last = now;
    draw(now);
    requestAnimationFrame(loop);
  });
}

const attackTeam = () => g.teams[g.attack];
const defendTeam = () => g.teams[1 - g.attack];
const thrower = () => attackTeam().turn % attackTeam().players.length;
const defender = () => defendTeam().defTurn % defendTeam().players.length;

// Who may control a role: the player with that id, or the host standing in for someone who left.
const throwerId = () => attackTeam().ids[thrower()];
const runnerId = () => g.runner && attackTeam().ids[g.runner.who];
const defenderId = () => defendTeam().ids[defender()];
const isMe = id => g.mode === 'local' || id === net.myId || (g.mode === 'host' && id !== 'host' && !connectedIds().includes(id));

// Sound + banner on this screen, and on every guest's screen when hosting.
function fx(sound, text) {
  if (sound) play(sound);
  if (text) { g.caption = text; banner(text); hud(); }
  if (g.mode === 'host') send({ t: 'fx', sound, text });
}
function say(text) { fx(null, text); }

// The attacking team gets one throw per player.
function newAttack(team, text) {
  g.attack = team;
  g.thrown = 0;
  g.phase = 'aim';
  g.stacked = STONES;
  g.loose = [];
  g.ball = null;
  g.runner = null;
  say(text);
}

// ---------- Input ----------
function bindInputs() {
  const cv = $('field');
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  cv.onpointerdown = e => {
    const p = pos(e);
    if (g.phase === 'aim' && !g.ball && isMe(throwerId())) g.drag = { start: p, now: p };
    if (g.phase === 'rebuild' && isMe(defenderId())) act({ kind: 'def', x: use3d() ? groundX($('field3d'), e.clientX, e.clientY) ?? p.x : p.x });
  };
  cv.onpointermove = e => { if (g.drag) g.drag.now = pos(e); };
  cv.onpointerup = () => {
    if (!g.drag) return;
    const v = aimVelocity(g.drag);
    g.drag = null;
    if (Math.hypot(v.vx, v.vy) >= 150) act({ kind: 'throw', ...v }); // a tiny pull is a click, not a throw
  };
  const setKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (!['arrowleft', 'arrowright', 'arrowup', 'a', 'd', 'w', ' '].includes(k) || g?.myKeys[k] === down) return;
    if (e.target.tagName !== 'INPUT') e.preventDefault();
    g.myKeys[k] = down;
    if (g.phase === 'rebuild' && isMe(runnerId())) act({ kind: 'keys', keys: { ...g.myKeys } });
  };
  onkeydown = e => g && setKey(e, true);
  onkeyup = e => g && setKey(e, false);
}

// A player action. Guests send it to the host; the host (or local play) applies it.
function act(a) {
  if (g.mode === 'guest') send({ t: 'input', a });
  else applyInput(a, net.myId);
}

// Runs on the host / local game. Checks the sender really controls that role (guests can't cheat).
function applyInput(a, from) {
  const ok = id => g.mode === 'local' || from === id || (from === 'host' && isMe(id));
  if (a.kind === 'throw' && g.phase === 'aim' && !g.ball && ok(throwerId())) {
    const v = aimVelocity({ start: { x: 0, y: 0 }, now: { x: -(+a.vx || 0) / 6, y: -(+a.vy || 0) / 6 } }); // re-clamps speed
    g.ball = { x: THROW_X + 30, y: GROUND - 90, ...v, from: 'attack' };
    sfx.throw();
  }
  if (a.kind === 'def' && g.phase === 'rebuild' && ok(defenderId())) defenderThrow(+a.x || 0);
  if (a.kind === 'keys' && g.phase === 'rebuild' && ok(runnerId())) g.keys = { ...a.keys };
}

// ---------- Online sync ----------
function snapshot() {
  const { phase, attack, thrown, stacked, loose, ball, runner, caption, over } = g;
  return { phase, attack, thrown, stacked, loose, ball, runner, caption, over, outs: [...g.outs],
    rebuildLeft: g.rebuildEnd - performance.now(), teams: g.teams.map(({ score, turn, defTurn }) => ({ score, turn, defTurn })) };
}

function fromHost(m) {
  if (m.t === 'state') {
    const { teams, outs, rebuildLeft, ...rest } = m.s;
    Object.assign(g, rest, { outs: new Set(outs), rebuildEnd: performance.now() + rebuildLeft });
    teams.forEach((t, i) => Object.assign(g.teams[i], t));
    if (performance.now() - (g.lastHudAt || 0) > 250) { g.lastHudAt = performance.now(); hud(); }
  }
  if (m.t === 'fx') { if (m.sound) play(m.sound); if (m.text) { g.caption = m.text; banner(m.text); hud(); } }
  if (m.t === 'end') g.onEnd(g.teams[m.team]);
}

// Slingshot: pull back, the ball flies the opposite way. Longer pull = faster.
function aimVelocity(d) {
  let vx = (d.start.x - d.now.x) * 6, vy = (d.start.y - d.now.y) * 6;
  const speed = Math.hypot(vx, vy), max = 1100;
  if (speed > max) { vx *= max / speed; vy *= max / speed; }
  return { vx, vy };
}

function defenderThrow(tx) {
  const now = performance.now();
  if (g.ball || now < g.defCooldown) return;
  g.defCooldown = now + 1100;
  tx = Math.max(40, Math.min(W - 160, tx));
  const x0 = DEF_X - 30, y0 = GROUND - 100;
  g.ball = { x: x0, y: y0, ...lobVelocity(x0, y0, tx, GROUND, 0.85), from: 'defend', target: tx };
  defendTeam().defTurn++; // next defender throws next time
  sfx.throw();
  hud();
}

// ---------- Game logic ----------
function update(dt, now) {
  if (g.over) return;
  updateBall(dt);
  for (const s of g.loose) { // scattered stones fall and slide to a stop
    if (s.resting) continue;
    stepBall(s, dt);
    if (s.y >= GROUND - STONE_H / 2) { s.y = GROUND - STONE_H / 2; s.resting = true; } // landed
  }
  if (g.phase === 'rebuild') updateRunner(dt, now);
}

function updateBall(dt) {
  const b = g.ball;
  if (!b) return;
  stepBall(b, dt);
  if (b.from === 'attack' && g.stacked === STONES && hitsRect(b.x, b.y, PILE_RECT, 10)) return pileHit();
  if (b.from === 'defend' && g.runner && hitsRect(b.x, b.y, runnerRect(), 10)) return runnerOut();
  if (b.y > GROUND || b.x > W + 40 || b.x < -40) {
    g.ball = null;
    if (b.from === 'attack') miss();
    else sfx.bounce();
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
  // Every stone flies to its own random spot on the field (shuffled slots, so they don't overlap).
  const slots = [230, 300, 370, 640, 710, 780, 430].sort(() => Math.random() - 0.5);
  g.loose = Array.from({ length: STONES }, (_, i) => {
    const y = GROUND - (i + 0.5) * STONE_H;
    return { i, x: PILE_X, y, ...lobVelocity(PILE_X, y, slots[i], GROUND - STONE_H / 2, 0.7 + Math.random() * 0.3), resting: false };
  });
  g.stacked = 0;
  g.phase = 'rebuild';
  g.outs = new Set();
  g.runner = { who: thrower(), x: THROW_X, y: 0, vy: 0, carry: null };
  g.keys = {};
  attackTeam().turn++;
  g.rebuildEnd = performance.now() + REBUILD_SECONDS * 1000;
  say(MEMES.hit);
}

function runnerRect() {
  const r = g.runner;
  return { x: r.x - 22, y: GROUND - r.y - 95, w: 44, h: 95 };
}

function updateRunner(dt, now) {
  const r = g.runner, k = g.keys;
  const dir = (k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0);
  r.x = Math.max(30, Math.min(W - 140, r.x + dir * 280 * dt));
  if ((k.arrowup || k.w || k[' ']) && r.y === 0) r.vy = 560; // jump
  r.vy -= 1500 * dt;
  r.y = Math.max(0, r.y + r.vy * dt);
  if (r.y === 0) r.vy = 0;

  if (!r.carry) { // pick up the next stone in order when touching it
    const s = g.loose.find(s => canPick(s.i, g.stacked) && s.resting && Math.abs(s.x - r.x) < 35);
    if (s && r.y < 30) { r.carry = s; g.loose = g.loose.filter(o => o !== s); sfx.pick(); }
  } else if (Math.abs(r.x - PILE_X) < 40) { // drop it on the pile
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
  if (r.carry) { g.loose.push({ ...r.carry, x: r.x, y: GROUND - 60, vx: 0, vy: 0, resting: false }); }
  g.outs.add(r.who);
  const next = nextAlive(attackTeam().players.length, r.who, g.outs);
  if (next === null) return newAttack(1 - g.attack, `${MEMES.fail} ${MEMES.switch}`);
  g.runner = { who: next, x: THROW_X, y: 0, vy: 0, carry: null };
  g.keys = {};
  say(`${MEMES.out} ${attackTeam().players[next]}, your turn!`);
}

function pileDone() {
  const t = attackTeam();
  t.score++;
  fx('sitolia');
  setTimeout(() => fx('cheer'), 300);
  if (t.score >= g.target) {
    g.over = true;
    hud();
    setTimeout(() => { fx('win'); if (g.mode === 'host') send({ t: 'end', team: g.attack }); g.onEnd(t); }, 1200);
    return say(`${MEMES.win} ${t.name}`);
  }
  newAttack(g.attack, MEMES.sitolia + ' Throw again!');
}

// ---------- HUD (HTML around the canvas) ----------
function hud() {
  g.teams.forEach((t, i) => {
    $(`name${i}`).textContent = t.name;
    $(`score${i}`).textContent = t.score;
    $(`role${i}`).textContent = i === g.attack ? '🎯 ATTACK' : '🛡️ DEFEND';
    $(`roster${i}`).innerHTML = t.players.map((p, j) => {
      const active = g.phase === 'aim' ? i === g.attack && j === thrower()
        : i === g.attack ? g.runner?.who === j : j === defender();
      const out = i === g.attack && g.phase === 'rebuild' && g.outs.has(j);
      return `<li class="${active ? 'active' : ''} ${out ? 'out' : ''}">${escapeHtml(p)}${out ? ' ❌' : ''}</li>`;
    }).join('');
  });
  const a = attackTeam().players;
  const you = id => (g.mode !== 'local' && id === net.myId ? ' <span class="you">YOU!</span>' : '');
  $('turn').innerHTML = g.phase === 'aim'
    ? `🎯 <b>${escapeHtml(a[thrower()])}</b>${you(throwerId())} (${escapeHtml(attackTeam().name)}): drag back & release to throw at the Sitolia!`
    : `🧱 <b>${escapeHtml(a[g.runner.who])}</b>${you(runnerId())}: ← → move, ↑ jump, stack biggest first! &nbsp; 🔵 <b>${escapeHtml(defendTeam().players[defender()])}</b>${you(defenderId())}: CLICK to throw at them!`;
  $('caption').textContent = g.caption;
}

const escapeHtml = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); // player names are user input

// ---------- Drawing (canvas) ----------
function drawStone(c, i, x, y, glow) {
  const w = stoneWidth(i);
  c.fillStyle = STONE_COLORS[i];
  if (glow) { c.shadowColor = '#ffeb3b'; c.shadowBlur = 20; }
  c.beginPath();
  c.roundRect(x - w / 2, y - STONE_H / 2, w, STONE_H - 1, 6);
  c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = '#0005';
  c.stroke();
}

function drawChar(c, team, x, lift, faceRight, label) {
  const im = ART.chars[team], h = 135, w = 110, y = GROUND - h - lift;
  c.save();
  if (faceRight !== FACES_RIGHT[team]) { c.translate(x, 0); c.scale(-1, 1); c.translate(-x, 0); }
  c.drawImage(im, x - w / 2, y, w, h);
  c.restore();
  c.fillStyle = '#000a';
  c.font = '15px "Baloo 2", sans-serif';
  const tw = c.measureText(label).width + 12;
  c.fillRect(x - tw / 2, y - 22, tw, 20);
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.fillText(label, x, y - 7);
}

// Dotted aim path: where the ball would fly if released now.
function aimPath() {
  if (!g.drag) return [];
  const p = { x: THROW_X + 30, y: GROUND - 90, ...aimVelocity(g.drag) }, pts = [];
  for (let k = 0; k < 30; k++) { for (let s = 0; s < 4; s++) stepBall(p, 0.012); pts.push({ x: p.x, y: p.y }); }
  return pts;
}

function draw(now) {
  const c = $('field').getContext('2d');
  $('field3d').hidden = !use3d();
  if (use3d()) {
    const at = g.attack;
    view3d.render3d($('field3d'), {
      GROUND, PILE_X, stacked: g.stacked, loose: g.loose, ball: g.ball, aim: aimPath(),
      glow: g.phase === 'rebuild' ? g.stacked : -1, carry: g.runner?.carry?.i, runner: g.runner,
      attacker: g.runner ? { team: at, x: g.runner.x, lift: g.runner.y } : g.phase === 'aim' ? { team: at, x: THROW_X, lift: 0 } : null,
      defender: { team: 1 - at, x: DEF_X },
    });
    c.clearRect(0, 0, W, H); // the 2D canvas stays on top for input + the timer
    drawTimer(c, now);
    return;
  }
  c.drawImage(ART.field, 0, 0, W, H);

  // Pile
  for (let i = 0; i < g.stacked; i++) drawStone(c, i, PILE_X, GROUND - (i + 0.5) * STONE_H, false);
  if (g.phase === 'rebuild') { c.strokeStyle = '#ffeb3b'; c.setLineDash([6, 6]); c.strokeRect(PILE_X - 55, GROUND - STONES * STONE_H - 5, 110, STONES * STONE_H + 5); c.setLineDash([]); }
  for (const s of g.loose) drawStone(c, s.i, s.x, s.y, g.phase === 'rebuild' && s.i === g.stacked);

  // Players
  const at = g.attack, a = attackTeam(), d = defendTeam();
  if (g.phase === 'aim') drawChar(c, at, THROW_X, 0, true, a.players[thrower()]);
  if (g.runner) {
    drawChar(c, at, g.runner.x, g.runner.y, true, a.players[g.runner.who]);
    if (g.runner.carry) drawStone(c, g.runner.carry.i, g.runner.x, GROUND - g.runner.y - 120, true);
  }
  drawChar(c, 1 - at, DEF_X, 0, false, d.players[defender()]);

  // Aim preview: dotted path of where the ball would go
  c.fillStyle = '#fff';
  aimPath().forEach((p, k) => { c.beginPath(); c.arc(p.x, p.y, 4 - k * 0.1, 0, 7); c.fill(); });
  // Ball (+ landing shadow for defender throws)
  if (g.ball) {
    if (g.ball.target) { c.fillStyle = '#f008'; c.beginPath(); c.ellipse(g.ball.target, GROUND, 22, 6, 0, 0, 7); c.fill(); }
    c.fillStyle = '#c6ff00'; c.strokeStyle = '#333';
    c.beginPath(); c.arc(g.ball.x, g.ball.y, 10, 0, 7); c.fill(); c.stroke();
  }
  drawTimer(c, now);
}

function drawTimer(c, now) {
  if (g.phase === 'rebuild' && !g.over) {
    const left = Math.max(0, (g.rebuildEnd - now) / 1000);
    c.fillStyle = '#000a'; c.fillRect(W / 2 - 160, 12, 320, 26);
    c.fillStyle = left < 10 ? '#f44336' : '#ffeb3b'; c.fillRect(W / 2 - 157, 15, 314 * left / REBUILD_SECONDS, 20);
    c.fillStyle = '#000'; c.font = '16px "Baloo 2", sans-serif'; c.textAlign = 'center';
    c.fillText(`🧱 Rebuild: ${g.stacked}/${STONES} stones · ${Math.ceil(left)}s`, W / 2, 31);
  }
  if (g.phase === 'rebuild' && Math.floor(now / 500) !== g.lastHud) { g.lastHud = Math.floor(now / 500); hud(); }
}

export const matchState = () => g; // read-only peek, used by the browser test
