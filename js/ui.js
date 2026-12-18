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
  if ($('chips').textContent !== String(state.chips)) animate($('chips'), 'pop');
  $('chips').textContent = state.chips;
  $('atk').textContent = state.army.attack;
  $('shield').textContent = state.army.shield;
  $('maxhp').textContent = state.army.maxHp;
  $('raid').textContent = state.raid;
}

// Restart a CSS animation class on an element (e.g. 'hit', 'pop').
export function animate(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth; // forces the browser to notice the class was removed
  el.classList.add(cls);
}

// Floating text like "-20" or "+80🪙" that rises and fades at an element.
export function floatText(text, el) {
  const r = el.getBoundingClientRect();
  const span = document.createElement('span');
  span.className = 'float';
  span.textContent = text;
  span.style.left = r.left + r.width / 2 + (Math.random() * 40 - 20) + 'px';
  span.style.top = r.top + 'px';
  document.body.append(span);
  setTimeout(() => span.remove(), 900);
}
