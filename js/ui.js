// Small helpers shared by every screen.
import { state, save } from './state.js';
import { GUIDES } from './guides.js';

export const $ = id => document.getElementById(id);
export const wait = ms => new Promise(r => setTimeout(r, ms));

export function show(id) {
  document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; });
}

// Each screen sets its own key handler; it returns true when it used the key.
let keyHandler = null;
export const onKeys = fn => { keyHandler = fn; };
addEventListener('keydown', e => {
  if (!$('guide').hidden) { // while a tutorial is open, Space/Enter closes it
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); $('guide-ok').click(); }
    return;
  }
  if (keyHandler?.(e.key)) e.preventDefault();
});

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
export function floatText(text, el, cls = '') {
  const r = el.getBoundingClientRect();
  const span = document.createElement('span');
  span.className = 'float ' + cls;
  span.textContent = text;
  span.style.left = r.left + r.width / 2 + (Math.random() * 60 - 30) + 'px';
  span.style.top = r.top + 'px';
  document.body.append(span);
  setTimeout(() => span.remove(), 1000);
}

// Big centered announcement: "3", "GO!", "PHASE 2!".
export function banner(text) {
  const div = document.createElement('div');
  div.className = 'banner';
  div.textContent = text;
  document.body.append(div);
  setTimeout(() => div.remove(), 900);
}

// Tutorial card. Shows once per screen (unless force); resolves when closed.
export function guide(key, force = false) {
  if (!force && state.seen[key]) return Promise.resolve();
  state.seen[key] = true;
  save();
  const g = GUIDES[key];
  $('guide-title').textContent = g.title;
  $('guide-body').innerHTML = g.steps.map(s => `<li>${s}</li>`).join(''); // our own static text
  $('guide').hidden = false;
  return new Promise(done => {
    $('guide-ok').onclick = () => { $('guide').hidden = true; done(); };
  });
}
