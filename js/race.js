// Race: bet on one racer, 3-2-1-GO, press BOOST when the marker is in the green zone.
import { state, save } from './state.js';
import { $, show, onKeys, renderHud, floatText, banner, guide, wait } from './ui.js';
import { RACERS, BET, payout } from './rules.js';

const PLACES = ['🥇', '🥈', '🥉', '4th'];

export function startRace(next) {
  show('race');
  guide('race');
  $('bet').textContent = BET;
  $('race-msg').textContent = 'Click a racer’s name to place your bet!';
  $('race-next').hidden = true;
  $('boost').disabled = true;
  if (state.chips < BET) { state.chips += 50; $('race-msg').textContent = '🏦 The house lends you 50🪙 — pick a racer!'; renderHud(); }

  const pos = RACERS.map(() => 0); // distance 0..100 for each racer
  let pick = null, running = false, boostUsed = false, marker = 0, dir = 1, leader = -1;

  $('track').innerHTML = RACERS.map((r, i) => `
    <div class="lane-row">
      <button class="btn pick" data-i="${i}"><img src="${r.img}" alt="">${r.name}</button>
      <div class="road"><span class="runner" id="runner${i}"><img src="${r.img}" alt="${r.name}"><i id="rank${i}"></i></span></div>
    </div>`).join('');
  document.querySelectorAll('.pick').forEach(b => { b.onclick = () => begin(+b.dataset.i); });
  $('boost').onclick = boost;
  onKeys(k => (k === ' ' && running ? (boost(), true) : false));

  async function begin(i) {
    if (pick !== null) return;
    pick = i;
    state.chips -= BET;
    renderHud();
    document.querySelectorAll('.pick').forEach(b => { b.disabled = true; });
    document.querySelectorAll('.pick')[i].classList.add('picked');
    $('race-msg').textContent = `You bet on ${RACERS[i].emoji} ${RACERS[i].name}. Get ready…`;
    for (const t of ['3', '2', '1', 'GO!']) { banner(t); await wait(650); }
    $('boost').disabled = false;
    $('track').classList.add('racing');
    running = true;
    requestAnimationFrame(tick);
  }

  function boost() {
    if (boostUsed || !running) return;
    boostUsed = true;
    $('boost').disabled = true;
    const perfect = marker > 40 && marker < 60;
    pos[pick] += perfect ? 12 : 2;
    floatText(perfect ? '⚡ PERFECT!' : '⚡ meh', $('runner' + pick), perfect ? 'gold' : '');
    $('race-msg').textContent = perfect ? '⚡ PERFECT BOOST! Huge speed!' : 'Missed the green… tiny boost';
  }

  function tick() {
    marker += dir * 2.5;
    if (marker >= 100 || marker <= 0) dir = -dir;
    $('marker').style.left = marker + '%';

    pos.forEach((p, i) => {
      const surge = Math.random() < 0.006; // rare burst of speed keeps races exciting
      pos[i] = p + Math.random() * 0.4 + 0.1 + (surge ? 5 : 0);
      if (surge) floatText('💨', $('runner' + i));
    });
    const order = pos.map((p, i) => i).sort((a, b) => pos[b] - pos[a]);
    order.forEach((r, place) => { $('rank' + r).textContent = PLACES[place]; });
    pos.forEach((p, i) => { $('runner' + i).style.left = Math.min(p, 100) * 0.88 + '%'; });

    if (order[0] !== leader) {
      leader = order[0];
      if (!boostUsed || pos[leader] > 15) $('race-msg').textContent = `${RACERS[leader].emoji} ${RACERS[leader].name} takes the lead!`;
    }
    if (pos[leader] < 100) return requestAnimationFrame(tick);

    running = false;
    $('track').classList.remove('racing');
    $('boost').disabled = true;
    const won = payout(BET, leader === pick);
    state.chips += won;
    save();
    renderHud();
    const name = `${RACERS[leader].emoji} ${RACERS[leader].name}`;
    if (won) {
      banner('🏆 YOU WIN!');
      for (let k = 0; k < 8; k++) floatText(['🎉', '🪙', '✨'][k % 3], $('runner' + leader), 'gold');
    }
    $('race-msg').textContent = won ? `🏆 ${name} wins! You get +${won}🪙` : `${name} wins. You lost your 20🪙 bet.`;
    $('race-next').hidden = false;
    $('race-next').onclick = next;
  }
}
