// Boss fight: 3 lanes. The boss spins its reel, warns which lanes it will hit,
// then strikes. Keep your troops out of red lanes; attack from the ⭐ lane for double damage.
import { state, save } from './state.js';
import { $, show, onKeys, renderHud, animate, floatText } from './ui.js';
import { REELS, bossMaxHp, bossPhase, bossDamage, bossTargets, warnMs, attackDamage, raidReward } from './rules.js';

let lane = 1;      // which lane your troops stand in (0, 1, 2)
let fight = null;  // the current fight; replaced on every new fight so old timers stop

export function setLane(n) {
  lane = Math.max(0, Math.min(2, n));
  draw();
}

export function startBoss(next) {
  show('boss');
  const max = bossMaxHp(state.raid);
  fight = { hp: max, max, armyHp: state.army.maxHp, targets: [], weak: 1, symbol: '❔', lastHit: 0, over: false };
  $('reels').textContent = '❔';
  $('boss-msg').textContent = 'Dodge the red lanes! Attack from the ⭐ lane for double damage.';
  $('boss-next').hidden = true;
  $('boss-next').onclick = next;
  $('left').onclick = () => setLane(lane - 1);
  $('right').onclick = () => setLane(lane + 1);
  $('attack').onclick = attack;
  onKeys(k => {
    if (k === 'ArrowLeft' || k === 'a') setLane(lane - 1);
    else if (k === 'ArrowRight' || k === 'd') setLane(lane + 1);
    else if (k === ' ') attack();
    else return false;
    return true;
  });
  draw();
  const f = fight;
  setTimeout(() => bossTurn(f), 1000);
}

function bossTurn(f) {
  if (f !== fight || f.over) return;
  f.symbol = REELS[Math.floor(Math.random() * REELS.length)];
  f.targets = bossTargets(f.symbol);
  f.weak = Math.floor(Math.random() * 3);
  $('reels').textContent = f.symbol;
  draw();
  setTimeout(() => strike(f), warnMs(bossPhase(f.hp, f.max)));
}

function strike(f) {
  if (f !== fight || f.over) return;
  if (f.targets.includes(lane)) {
    const dmg = bossDamage(bossPhase(f.hp, f.max), state.army.shield, f.symbol);
    f.armyHp -= dmg;
    animate($('boss'), 'hurt');
    floatText('-' + dmg + '❤️', $('army-hp'));
  }
  f.targets = [];
  draw();
  if (f.armyHp <= 0) return end(false);
  setTimeout(() => bossTurn(f), 500);
}

function attack() {
  const f = fight;
  if (!f || f.over) return;
  const now = performance.now();
  if (now - f.lastHit < 350) return; // cooldown so spamming doesn't win
  f.lastHit = now;
  const dmg = attackDamage(state.army.attack, lane === f.weak);
  f.hp -= dmg;
  animate(document.querySelector('.boss-face'), 'hit');
  floatText((lane === f.weak ? 'CRIT ' : '') + '-' + dmg, $('boss-hp'));
  draw();
  if (f.hp <= 0) end(true);
}

function end(won) {
  fight.over = true;
  if (won) {
    const reward = raidReward(state.raid);
    state.chips += reward;
    state.best = Math.max(state.best, state.raid);
    state.raid += 1;
    $('boss-msg').textContent = `🏆 Boss defeated! +${reward}🪙 — next raid is harder.`;
  } else {
    $('boss-msg').textContent = '💀 Your army fell. Upgrade and try again!';
  }
  save();
  renderHud();
  $('boss-next').hidden = false;
}

function draw() {
  const f = fight;
  if (!f) return;
  $('boss-hp').style.width = Math.max(0, f.hp) / f.max * 100 + '%';
  $('army-hp').style.width = Math.max(0, f.armyHp) / state.army.maxHp * 100 + '%';
  $('phase').textContent = 'Phase ' + bossPhase(f.hp, f.max);
  $('lanes').innerHTML = [0, 1, 2].map(i => `
    <div class="lane ${f.targets.includes(i) ? 'danger' : ''}">
      <div>${f.targets.includes(i) ? '👊⚠️' : ''} ${i === f.weak ? '⭐' : ''}</div>
      <div class="troops">${i === lane ? '🪖🪖🪖' : ''}</div>
    </div>`).join('');
}
