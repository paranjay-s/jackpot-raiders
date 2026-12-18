// Boss fight: 3 lanes. The boss spins its reel, marks the lanes it will hit, then strikes
// when the timer bar empties. Stay out of red lanes; attack from the ⭐ lane for ×2 + combo.
// Co-op: the HOST runs the boss and sends the fight state; the GUEST only sends its moves.
import { state, save } from './state.js';
import { $, show, onKeys, renderHud, animate, floatText, banner, guide } from './ui.js';
import { REELS, bossMaxHp, bossPhase, bossDamage, bossTargets, warnMs, attackDamage,
  raidReward, comboMult, DODGE_BONUS, COOP_HP_MULT } from './rules.js';
import { net } from './net.js';
import { sfx } from './audio.js';

const LANES = ['LEFT', 'MIDDLE', 'RIGHT'];
const ZONE_X = ['12%', '35%', '58%']; // where the fighter stands in each zone
let lane = 1;      // which lane your troops stand in (0, 1, 2)
let fight = null;  // the current fight; replaced on every new fight so old timers stop

export function setLane(n) {
  const l = Math.max(0, Math.min(2, n));
  if (l === lane) return;
  lane = l;
  if (fight?.coop === 'guest') net.send({ t: 'lane', lane });
  if (fight?.coop === 'host') sync(fight);
  draw();
}

// coop: null = solo, 'host' or 'guest'
export function startBoss(next, coop = null) {
  show('boss');
  const max = Math.round(bossMaxHp(state.raid) * (coop ? COOP_HP_MULT : 1));
  const f = fight = { coop, next, hp: max, max, armyHp: state.army.maxHp, armyMax: state.army.maxHp,
    targets: [], weak: 1, symbol: '❔', phase: 1, combo: 0, lastHit: 0, over: false, allyLane: null };

  $('reels').textContent = '❔';
  $('boss').classList.remove('phase2', 'phase3');
  $('boss-img').className = '';
  $('fighter').className = 'fighter';
  $('boss-status').textContent = coop === 'guest' ? 'Waiting for the host…' : 'Get ready…';
  $('boss-msg').textContent = '';
  $('boss-next').hidden = true;
  $('boss-next').onclick = next;
  $('left').onclick = () => setLane(lane - 1);
  $('right').onclick = () => setLane(lane + 1);
  $('attack').onclick = attack;
  $('zones').onclick = e => { const el = e.target.closest('.fzone'); if (el) setLane(+el.dataset.i); };
  onKeys(k => {
    if (k === 'ArrowLeft' || k === 'a') setLane(lane - 1);
    else if (k === 'ArrowRight' || k === 'd') setLane(lane + 1);
    else if (k === ' ') attack();
    else return false;
    return true;
  });

  if (coop) {
    net.onMsg = m => (coop === 'host' ? fromGuest(f, m) : fromHost(f, m));
    net.onClose = () => partnerLeft(f);
  }
  if (coop === 'guest') net.send({ t: 'lane', lane });
  draw();
  guide('boss').then(async () => {
    banner('ROUND 1'); sfx.beep();
    await new Promise(r => setTimeout(r, 900));
    banner('FIGHT!'); sfx.go();
    if (coop !== 'guest') setTimeout(() => bossTurn(f), 900);
  });
}

// ---------- Boss logic (solo + host) ----------
function bossTurn(f) {
  if (f !== fight || f.over) return;
  f.symbol = REELS[Math.floor(Math.random() * REELS.length)];
  f.targets = bossTargets(f.symbol);
  f.weak = Math.floor(Math.random() * 3);
  const warn = warnMs(f.phase);
  telegraph(f, warn);
  sync(f, warn);
  setTimeout(() => strike(f), warn);
}

function strike(f) {
  if (f !== fight || f.over) return;
  const dmg = bossDamage(f.phase, state.army.shield, f.symbol);
  const hits = [lane, f.allyLane].filter(l => l !== null && f.targets.includes(l)).length;
  f.armyHp -= dmg * hits;
  slamFx();
  feedback(f.targets.includes(lane), dmg);
  f.targets = [];
  draw();
  if (f.armyHp <= 0) return end(f, false);
  sync(f);
  setTimeout(() => bossTurn(f), 600);
}

function hitBoss(f, dmg) {
  f.hp -= dmg;
  animate($('boss-img'), 'hit');
  floatText('-' + dmg, $('boss-img'), f.combo > 1 ? 'gold' : '');
  const p = bossPhase(f.hp, f.max);
  if (p > f.phase) { f.phase = p; phaseBanner(p); }
  if (f.hp <= 0) return end(f, true);
  draw();
  sync(f);
}

function attack() {
  const f = fight;
  if (!f || f.over) return;
  const now = performance.now();
  if (now - f.lastHit < 350) return; // cooldown so spamming doesn't win
  f.lastHit = now;
  if (f.coop === 'guest') { // the host does the math for guest attacks
    net.send({ t: 'atk', attack: state.army.attack });
    animate($('fighter'), 'lunge');
    sfx.hit();
    return;
  }
  const weak = lane === f.weak;
  animate($('fighter'), 'lunge');
  (weak ? sfx.crit : sfx.hit)();
  f.combo = weak ? f.combo + 1 : 0;
  if (f.combo === 5 || f.combo === 10) banner(`🔥 COMBO ×${f.combo}!`);
  hitBoss(f, Math.round(attackDamage(state.army.attack, weak) * comboMult(f.combo)));
}

function end(f, won) {
  f.over = true;
  f.won = won;
  sync(f);
  if (won) {
    const reward = raidReward(state.raid);
    state.chips += reward;
    state.best = Math.max(state.best, state.raid);
    state.raid += 1;
    banner(f.armyHp >= f.armyMax ? 'FLAWLESS VICTORY' : 'K.O.!');
    sfx.win();
    $('boss-img').classList.add('dead');
    $('boss-msg').textContent = `Boss defeated! +${reward}🪙 — the next raid is harder and pays more.`;
  } else {
    banner('💀 YOU LOSE');
    sfx.lose();
    $('fighter').classList.add('dead');
    $('boss-msg').textContent = 'Your army fell. Upgrade on the roulette and try again!';
  }
  $('boss-status').textContent = '';
  $('strike-fill').style.transition = 'none';
  $('strike-fill').style.width = '0';
  $('boss-img').classList.remove('windup');
  save();
  renderHud();
  draw();
  $('boss-next').hidden = false;
}

// ---------- Co-op messages ----------
function sync(f, warn = 0) {
  if (f.coop !== 'host') return;
  const { hp, max, armyHp, armyMax, targets, weak, symbol, phase, over, won } = f;
  net.send({ t: 'state', hp, max, armyHp, armyMax, targets, weak, symbol, phase, over, won, warn, lane });
}

function fromGuest(f, m) {
  if (f !== fight || f.over) return;
  if (m.t === 'lane') { f.allyLane = m.lane; draw(); sync(f); }
  if (m.t === 'atk') hitBoss(f, attackDamage(m.attack, f.allyLane === f.weak));
}

function fromHost(f, m) {
  if (f !== fight || f.over || m.t !== 'state') return;
  if (f.targets.length && !m.targets.length) slamFx();
  if (f.targets.length && !m.targets.length) feedback(f.targets.includes(lane), f.armyHp - m.armyHp);
  if (m.phase > f.phase) phaseBanner(m.phase);
  Object.assign(f, { hp: m.hp, max: m.max, armyHp: m.armyHp, armyMax: m.armyMax, targets: m.targets,
    weak: m.weak, symbol: m.symbol, phase: m.phase, allyLane: m.lane });
  if (m.warn) telegraph(f, m.warn);
  draw();
  if (m.over) end(f, m.won);
}

function partnerLeft(f) {
  if (f !== fight || f.over) return;
  f.allyLane = null;
  $('boss-msg').textContent = '⚠️ Your partner disconnected.';
  if (f.coop === 'guest') { f.over = true; $('boss-next').hidden = false; }
  draw();
}

// ---------- Visuals ----------
function telegraph(f, warn) {
  $('reels').textContent = f.symbol;
  animate($('reels'), 'pop');
  $('boss-img').classList.add('windup');
  sfx.flip();
  const what = f.symbol === '7️⃣' ? ' (DOUBLE damage!)' : '';
  $('boss-status').textContent = `Boss aims at ${f.targets.map(i => LANES[i]).join(' + ')}${what} — MOVE!`;
  const fill = $('strike-fill');
  fill.style.transition = 'none';
  fill.style.width = '100%';
  void fill.offsetWidth;
  fill.style.transition = `width ${warn}ms linear`;
  fill.style.width = '0';
  draw();
}

function slamFx() {
  $('boss-img').classList.remove('windup');
  animate($('boss-img'), 'slam');
  animate($('arena'), 'quake');
  sfx.slam();
}

function feedback(wasHit, dmg) {
  if (wasHit) {
    animate($('fighter'), 'ouch');
    sfx.hurt();
    floatText(`-${dmg}❤️`, $('army-hp'), 'red');
    if (fight.combo > 1) floatText('combo lost', $('army-hp'));
    fight.combo = 0;
  } else {
    state.chips += DODGE_BONUS;
    sfx.coin();
    renderHud();
    floatText(`DODGED! +${DODGE_BONUS}🪙`, $('fighter'), 'gold');
  }
}

function phaseBanner(p) {
  banner(`ROUND ${p}! Boss is faster`);
  sfx.beep();
  $('boss').classList.add('phase' + p);
}

function draw() {
  const f = fight;
  if (!f) return;
  const hp = Math.max(0, Math.ceil(f.hp)), army = Math.max(0, f.armyHp);
  $('boss-hp').style.width = hp / f.max * 100 + '%';
  $('boss-hp-text').textContent = `${hp} / ${f.max}`;
  $('army-hp').style.width = army / f.armyMax * 100 + '%';
  $('army-hp-text').textContent = `${army} / ${f.armyMax}`;
  $('phase').textContent = `ROUND ${f.phase}`;
  $('combo').textContent = f.combo > 1 ? `🔥 ${f.combo} HIT COMBO (+${Math.round((comboMult(f.combo) - 1) * 100)}%)` : '';
  // Fighters stand on one of 3 floor zones; CSS moves them smoothly.
  $('fighter').style.left = ZONE_X[lane];
  $('ally').hidden = f.allyLane === null;
  if (f.allyLane !== null) $('ally').style.left = ZONE_X[f.allyLane];
  $('zones').innerHTML = [0, 1, 2].map(i => `
    <div class="fzone ${f.targets.includes(i) ? 'danger' : ''} ${i === f.weak ? 'weak' : ''}" data-i="${i}">
      ${f.targets.includes(i) ? '<b class="tag red">💥 INCOMING</b>' : ''}
      ${i === f.weak ? '<b class="tag gold">⭐ WEAK SPOT ×2</b>' : ''}
      <span class="zone-name">${LANES[i]}</span>
    </div>`).join('');
}
