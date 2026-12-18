// Entry point: wires the screens together.
import { state, resetSave } from './state.js';
import { $, show, onKeys, renderHud } from './ui.js';
import { startRace } from './race.js';
import { startRoulette } from './roulette.js';
import { startBoss, setLane } from './boss.js';
import { startGesture, stopGesture } from './gesture.js';

function showBase() {
  show('base');
  onKeys(null);
  $('best').textContent = state.best;
  renderHud();
}

// One raid = race → roulette → boss → back to base.
$('play').onclick = () => startRace(() => startRoulette(() => startBoss(showBase)));

$('reset').onclick = () => {
  if (confirm('Delete all progress?')) { resetSave(); showBase(); }
};

let gestureOn = false;
$('gesture-btn').onclick = async () => {
  gestureOn = !gestureOn;
  $('gesture-btn').textContent = gestureOn ? '🖐 Gesture Mode: Loading…' : '🖐 Gesture Mode: Off';
  try {
    if (gestureOn) { await startGesture(setLane); $('gesture-btn').textContent = '🖐 Gesture Mode: On'; }
    else stopGesture();
  } catch (e) {
    gestureOn = false;
    stopGesture();
    $('gesture-btn').textContent = '🖐 Gesture Mode: Off';
    alert('Webcam not available: ' + e.message);
  }
};

showBase();
