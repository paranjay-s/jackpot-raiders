// Race: drive your racer against 3 bots on a side-scrolling 3-lane road.
// ↑/↓ (or W/S, or hand up/down) switch lanes. Cones 🚧 slow you down. Coins 🪙 fill nitro.
// SPACE fires nitro when the meter is full. Your finishing place decides your chips.
import { state, save } from './state.js';
import { $, show, onKeys, renderHud, banner, guide, wait } from './ui.js';
import { RACERS, RACE_LENGTH, RACE_PRIZES, placeOf } from './rules.js';
import { sfx } from './audio.js';

const W = 800, H = 340, LANE_Y = [95, 175, 255], PLAYER_X = 170, SCALE = 0.6;
const MAX_SPEED = 330, NITRO_SPEED = 520;
const PLACE = ['1st 🥇', '2nd 🥈', '3rd 🥉', '4th'];
const images = RACERS.map(r => Object.assign(new Image(), { src: r.img }));
let race = null; // current race; replaced each time so an old loop stops

export function setRaceLane(l) {
  if (race?.running) race.me.lane = Math.max(0, Math.min(2, l));
}

export function startRace(next) {
  show('race');
  guide('race');
  $('race-msg').textContent = 'Choose your racer!';
  $('race-next').hidden = true;
  $('pick-row').hidden = false;
  $('pick-row').innerHTML = RACERS.map((r, i) =>
    `<button class="btn pick" data-i="${i}"><img src="${r.img}" alt="">${r.name}</button>`).join('');
  document.querySelectorAll('.pick').forEach(b => { b.onclick = () => begin(+b.dataset.i); });
  onKeys(k => {
    if (!race?.running) return false;
    if (k === 'ArrowUp' || k === 'w') setRaceLane(race.me.lane - 1);
    else if (k === 'ArrowDown' || k === 's') setRaceLane(race.me.lane + 1);
    else if (k === ' ') nitro();
    else return false;
    return true;
  });
  $('nitro').onclick = nitro;
  $('up').onclick = () => setRaceLane(race?.me?.lane - 1);
  $('down').onclick = () => setRaceLane(race?.me?.lane + 1);

  // Cones and coins placed along the road, in random lanes.
  const items = [];
  for (let d = 600; d < RACE_LENGTH - 200; d += 220 + Math.random() * 180) {
    items.push({ d, lane: Math.floor(Math.random() * 3), kind: Math.random() < 0.6 ? '🚧' : '🪙', used: false });
  }
  race = { running: false, items, me: null, bots: [], next };
  draw(race, 0);

  async function begin(i) {
    const r = race;
    $('pick-row').hidden = true;
    r.me = { who: i, lane: 1, y: LANE_Y[1], d: 0, speed: 0, nitro: 0, boostUntil: 0, slowUntil: 0 };
    r.bots = RACERS.map((_, j) => j).filter(j => j !== i)
      .map((who, k) => ({ who, lane: k, y: LANE_Y[k], d: 0, speed: 0, skill: 270 + Math.random() * 30 }));
    $('race-msg').textContent = `You drive ${RACERS[i].name}. Dodge 🚧, grab 🪙!`;
    for (const t of ['3', '2', '1']) { banner(t); sfx.beep(); await wait(650); }
    banner('GO!');
    sfx.go();
    r.running = true;
    let last = performance.now();
    requestAnimationFrame(function loop(now) {
      if (r !== race || !r.running) return;
      update(r, Math.min(0.05, (now - last) / 1000), now);
      last = now;
      draw(r, now);
      requestAnimationFrame(loop);
    });
  }
}

function nitro() {
  const me = race?.me;
  if (!race?.running || me.nitro < 100) return;
  me.nitro = 0;
  me.boostUntil = performance.now() + 2000;
  sfx.nitro();
  banner('🔥 NITRO!');
}

function update(r, dt, now) {
  const me = r.me;
  const target = now < me.boostUntil ? NITRO_SPEED : now < me.slowUntil ? 120 : MAX_SPEED;
  me.speed += (target - me.speed) * Math.min(1, dt * 2); // smooth speed up / slow down
  me.d += me.speed * dt;
  me.y += (LANE_Y[me.lane] - me.y) * Math.min(1, dt * 12); // smooth lane change

  for (const b of r.bots) {
    b.speed += (b.skill + Math.sin(now / 700 + b.who) * 40 - b.speed) * dt * 2;
    b.d += b.speed * dt;
    if (Math.random() < dt * 0.4) b.lane = Math.floor(Math.random() * 3); // bots weave around
    b.y += (LANE_Y[b.lane] - b.y) * Math.min(1, dt * 6);
  }

  for (const it of r.items) {
    if (it.used || it.lane !== me.lane || Math.abs(it.d - me.d) > 35) continue;
    it.used = true;
    if (it.kind === '🚧' && now > me.boostUntil) { me.slowUntil = now + 900; sfx.crash(); $('race-msg').textContent = '💥 Hit a cone!'; }
    if (it.kind === '🪙') { me.nitro = Math.min(100, me.nitro + 34); sfx.coin(); if (me.nitro >= 100) $('race-msg').textContent = '🔥 Nitro ready — press SPACE!'; }
  }

  if (me.d >= RACE_LENGTH) finish(r);
}

function finish(r) {
  r.running = false;
  const place = placeOf(r.me.d, r.bots.map(b => b.d));
  const prize = RACE_PRIZES[place - 1];
  state.chips += prize;
  save();
  renderHud();
  if (place === 1) { banner('🏆 1st PLACE!'); sfx.win(); } else { banner(`${PLACE[place - 1]}`); sfx.lose(); }
  $('race-msg').textContent = `You finished ${PLACE[place - 1]} → +${prize}🪙`;
  $('race-next').hidden = false;
  $('race-next').onclick = r.next;
}

// ---------- Drawing (canvas) ----------
function draw(r, now) {
  const c = $('road').getContext('2d');
  const camD = r.me ? r.me.d : 0;
  const sx = d => PLAYER_X + (d - camD) * SCALE; // world distance → screen x

  c.fillStyle = '#3e8e41'; c.fillRect(0, 0, W, H);                   // grass
  c.fillStyle = '#555'; c.fillRect(0, 55, W, 240);                    // road
  c.fillStyle = '#fff'; c.fillRect(0, 55, W, 4); c.fillRect(0, 291, W, 4);
  c.fillStyle = '#fff8';                                               // moving lane dashes
  for (let x = -((camD * SCALE) % 60); x < W; x += 60) { c.fillRect(x, 133, 30, 3); c.fillRect(x, 213, 30, 3); }
  const fx = sx(RACE_LENGTH);                                          // checkered finish line
  for (let y = 55; y < 295; y += 12) for (let k = 0; k < 2; k++) {
    c.fillStyle = (y / 12 + k) % 2 < 1 ? '#000' : '#fff'; c.fillRect(fx + k * 12, y, 12, 12);
  }

  c.font = '30px serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const it of r.items) if (!it.used) c.fillText(it.kind, sx(it.d), LANE_Y[it.lane]);

  const racers = r.me ? [...r.bots, r.me] : [];
  for (const p of racers) {
    const x = sx(p.d), boosting = p === r.me && now < p.boostUntil;
    if (boosting) { c.fillStyle = '#ff9800aa'; c.fillRect(x - 70, p.y - 6, 40, 12); }
    c.drawImage(images[p.who], x - 40, p.y - 40 + Math.sin(now / 60 + p.who) * 3, 80, 72);
    if (p === r.me) { c.fillStyle = '#ffd84a'; c.font = '14px "Lilita One"'; c.fillText('▼ YOU', x, p.y - 46); c.font = '30px serif'; }
  }

  if (!r.me) return;
  // HUD: place, nitro meter, progress
  const place = placeOf(r.me.d, r.bots.map(b => b.d));
  c.fillStyle = '#000a'; c.fillRect(0, 0, W, 48);
  c.fillStyle = '#fff'; c.font = '22px "Lilita One"'; c.textAlign = 'left';
  c.fillText(`POS ${place}/4`, 14, 25);
  c.fillText(`${Math.round(r.me.speed / 3)} km/h`, 140, 25);
  c.fillText('NITRO', 290, 25);
  c.fillStyle = '#333'; c.fillRect(370, 14, 150, 20);
  c.fillStyle = r.me.nitro >= 100 ? '#ff9800' : '#ffd84a'; c.fillRect(370, 14, 1.5 * r.me.nitro, 20);
  c.fillStyle = '#333'; c.fillRect(550, 20, 230, 8);
  c.fillStyle = '#7CFC00'; c.fillRect(550, 20, 230 * Math.min(1, r.me.d / RACE_LENGTH), 8);
  c.fillStyle = '#fff'; c.font = '13px "Lilita One"'; c.fillText('🏁', 768, 24);
}
