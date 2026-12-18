// Small helpers shared by every screen.
import { GUIDES } from './guides.js';

export const $ = id => document.getElementById(id);

export function show(id) {
  document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; });
}

// Big centered announcement, e.g. "SITOLIAAA!".
export function banner(text, ms = 1400) {
  const div = document.createElement('div');
  div.className = 'banner';
  div.textContent = text;
  div.style.animationDuration = ms + 'ms';
  document.body.append(div);
  setTimeout(() => div.remove(), ms);
}

// Tutorial card. Shows once per key (unless force); resolves when closed.
export function guide(key, force = false) {
  const seenKey = 'sitolia-seen-' + key;
  if (!force && localStorage.getItem(seenKey)) return Promise.resolve();
  localStorage.setItem(seenKey, '1');
  const g = GUIDES[key];
  $('guide-title').textContent = g.title;
  $('guide-body').innerHTML = g.steps.map(s => `<li>${s}</li>`).join(''); // our own static text
  $('guide').hidden = false;
  return new Promise(done => {
    $('guide-ok').onclick = () => { $('guide').hidden = true; done(); };
  });
}
