// Roulette: a light runs around a circular wheel, you press STOP. Timing is your skill.
import { state, save } from './state.js';
import { $, show, onKeys, renderHud, guide, banner } from './ui.js';
import { PRIZES, SPIN_COST } from './rules.js';

export function startRoulette(next) {
  show('roulette');
  guide('roulette');
  $('cost').textContent = SPIN_COST;
  $('spin-msg').textContent = state.chips < SPIN_COST ? 'Not enough chips to spin — go fight!' : 'Spin to upgrade your army!';
  $('wheel').querySelectorAll('.slot').forEach(s => s.remove());
  // Place each slot around a circle using its angle.
  PRIZES.forEach((p, i) => {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.textContent = p.label;
    slot.style.setProperty('--a', (i * 360 / PRIZES.length) + 'deg');
    $('wheel').append(slot);
  });
  const slots = [...$('wheel').querySelectorAll('.slot')];
  let at = 0, timer = null;

  const refresh = () => {
    $('stop').hidden = !timer;
    $('spin').hidden = !!timer;
    $('spin').disabled = state.chips < SPIN_COST;
  };
  refresh();

  $('spin').onclick = spin;
  $('stop').onclick = stop;
  $('to-boss').onclick = () => { if (timer) stop(); next(); };
  onKeys(k => (k === ' ' && timer ? (stop(), true) : false));

  function spin() {
    if (state.chips < SPIN_COST) return;
    state.chips -= SPIN_COST;
    renderHud();
    $('spin-msg').textContent = 'Press STOP or SPACE!';
    timer = setInterval(() => {
      slots[at].classList.remove('lit', 'win');
      at = (at + 1) % slots.length;
      slots[at].classList.add('lit');
    }, 90);
    refresh();
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    slots[at].classList.add('win');
    const prize = PRIZES[at];
    prize.apply(state);
    save();
    renderHud();
    if (prize.label.includes('JACKPOT')) banner('💎 JACKPOT!');
    $('spin-msg').textContent = prize.label.includes('BUST') ? '💥 BUST! So close… spin again?' : 'You got: ' + prize.label;
    refresh();
  }
}
