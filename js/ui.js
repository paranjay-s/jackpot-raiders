// Small helpers shared by every screen.
import { state } from './state.js';

export const $ = id => document.getElementById(id);

export function show(id) {
  document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; });
}

// Each screen sets its own key handler; it returns true when it used the key.
let keyHandler = null;
export const onKeys = fn => { keyHandler = fn; };
addEventListener('keydown', e => { if (keyHandler?.(e.key)) e.preventDefault(); });

export function renderHud() {
  $('chips').textContent = state.chips;
  $('atk').textContent = state.army.attack;
  $('shield').textContent = state.army.shield;
  $('maxhp').textContent = state.army.maxHp;
  $('raid').textContent = state.raid;
}
