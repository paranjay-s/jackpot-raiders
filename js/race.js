// Race: bet on one racer, press BOOST when the marker is in the green zone.
import { state, save } from './state.js';
import { $, show, onKeys, renderHud, floatText } from './ui.js';
import { RACERS, BET, payout } from './rules.js';

export function startRace(next) {
  show('race');
  $('bet').textContent = BET;
  $('race-msg').textContent = '';
  $('race-next').hidden = true;
  $('boost').disabled = true;
  if (state.chips < BET) { state.chips += 50; $('race-msg').textContent = 'The house lends you 50🪙'; renderHud(); }

  const pos = RACERS.map(() => 0); // distance 0..100 for each racer
  let pick = null, running = false, boostUsed = false, marker = 0, dir = 1;

  $('track').innerHTML = RACERS.map((r, i) => `
    <div class="lane-row">
      <button class="btn pick" data-i="${i}">${r.name}</button>
      <div class="road"><span class="runner" id="runner${i}">${r.emoji}</span></div>
    </div>`).join('');
  document.querySelectorAll('.pick').forEach(b => { b.onclick = () => begin(+b.dataset.i); });
  $('boost').onclick = boost;
  onKeys(k => (k === ' ' && running ? (boost(), true) : false));

  function begin(i) {
    if (pick !== null) return;
    pick = i;
    state.chips -= BET;
    renderHud();
    document.querySelectorAll('.pick').forEach(b => { b.disabled = true; });
    document.querySelectorAll('.pick')[i].classList.add('picked');
    $('boost').disabled = false;
    running = true;
    $('track').classList.add('racing');
    requestAnimationFrame(tick);
  }

  function boost() {
    if (boostUsed || !running) return;
    boostUsed = true;
    $('boost').disabled = true;
    const perfect = marker > 40 && marker < 60;
    pos[pick] += perfect ? 12 : 2;
    floatText(perfect ? '⚡⚡⚡' : '⚡', $('runner' + pick));
    $('race-msg').textContent = perfect ? '⚡ PERFECT BOOST!' : 'Missed the green… small boost';
  }

  function tick() {
    marker += dir * 2.5;
    if (marker >= 100 || marker <= 0) dir = -dir;
    $('marker').style.left = marker + '%';

    pos.forEach((p, i) => { pos[i] = p + Math.random() * 0.4 + 0.1; });
    pos.forEach((p, i) => { $('runner' + i).style.left = Math.min(p, 100) * 0.9 + '%'; });

    const leader = pos.indexOf(Math.max(...pos));
    if (pos[leader] < 100) return requestAnimationFrame(tick);

    running = false;
    $('track').classList.remove('racing');
    $('boost').disabled = true;
    const won = payout(BET, leader === pick);
    if (won) floatText(`+${won}🪙`, $('runner' + leader));
    state.chips += won;
    save();
    renderHud();
    const name = RACERS[leader].name;
    $('race-msg').textContent = won ? `🏆 ${name} wins! +${won}🪙` : `${name} wins. You lost your bet.`;
    $('race-next').hidden = false;
    $('race-next').onclick = next;
  }
}
