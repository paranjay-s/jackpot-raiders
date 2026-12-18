// Roulette: the light runs around the slots, you press STOP. Timing is your skill.
import { state, save } from './state.js';
import { $, show, onKeys, renderHud } from './ui.js';
import { PRIZES, SPIN_COST } from './rules.js';

export function startRoulette(next) {
  show('roulette');
  $('cost').textContent = SPIN_COST;
  $('spin-msg').textContent = '';
  $('wheel').innerHTML = PRIZES.map(p => `<div class="slot">${p.label}</div>`).join('');
  const slots = [...$('wheel').children];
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
    PRIZES[at].apply(state);
    save();
    renderHud();
    $('spin-msg').textContent = 'You got: ' + PRIZES[at].label;
    refresh();
  }
}
