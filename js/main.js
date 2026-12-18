// Entry point: wires the screens together.
import { state, save, resetSave } from './state.js';
import { $, show, onKeys, renderHud, banner, guide } from './ui.js';
import { DAILY_BONUS } from './rules.js';
import { startRace } from './race.js';
import { startRoulette } from './roulette.js';
import { startBoss, setLane } from './boss.js';
import { startGesture, stopGesture } from './gesture.js';
import { net, hostRoom, joinRoom, leave } from './net.js';

function showBase() {
  leave(); // close any co-op connection
  show('base');
  onKeys(null);
  $('best').textContent = state.best;
  renderHud();
  const today = new Date().toDateString();
  if (state.lastDaily !== today) { // daily bonus brings players back
    state.lastDaily = today;
    state.chips += DAILY_BONUS;
    save();
    renderHud();
    setTimeout(() => banner(`🎁 Daily bonus +${DAILY_BONUS}🪙`), 400);
  }
  guide('base');
}

// One raid = race → roulette → boss → back to base.
$('play').onclick = () => startRace(() => startRoulette(() => startBoss(showBase)));

$('reset').onclick = () => {
  if (confirm('Delete all progress?')) { resetSave(); showBase(); }
};

// ❓ buttons re-open the tutorial for their screen.
document.querySelectorAll('[data-guide]').forEach(b => { b.onclick = () => guide(b.dataset.guide, true); });

// ---------- Gesture mode ----------
let gestureOn = false;
$('gesture-btn').onclick = async () => {
  gestureOn = !gestureOn;
  $('gesture-btn').textContent = gestureOn ? '🖐 Gesture Mode: Loading…' : '🖐 Gesture Mode: Off';
  try {
    if (gestureOn) {
      await guide('gesture', true);
      await startGesture(setLane);
      $('gesture-btn').textContent = '🖐 Gesture Mode: On';
    } else stopGesture();
  } catch (e) {
    gestureOn = false;
    stopGesture();
    $('gesture-btn').textContent = '🖐 Gesture Mode: Off';
    alert('Webcam not available: ' + e.message);
  }
};

// ---------- Online co-op ----------
const coopMsg = t => { $('coop-msg').textContent = t; };
net.onError = e => coopMsg('⚠️ Connection problem: ' + (e.type === 'peer-unavailable' ? 'room not found, check the code' : e.message));

$('coop-btn').onclick = () => { show('coop'); onKeys(null); coopMsg(''); guide('coop'); };
$('coop-back').onclick = showBase;
$('host').onclick = async () => {
  coopMsg('Creating room…');
  try {
    const code = await hostRoom(() => startBoss(showBase, 'host'));
    coopMsg(`Room code: ${code} — send it to your friend. Waiting for them to join…`);
  } catch { /* shown by net.onError */ }
};
$('join').onclick = async () => {
  const code = $('code').value.trim();
  if (code.length !== 4) return coopMsg('Enter the 4-letter code.');
  coopMsg('Joining…');
  try { await joinRoom(code, () => startBoss(showBase, 'guest')); } catch { /* shown by net.onError */ }
};

showBase();
