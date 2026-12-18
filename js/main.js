// Entry point: team setup screen → match → winner screen.
import { $, show, guide } from './ui.js';
import { MIN_TEAM, MAX_TEAM, validateTeams } from './rules.js';
import { startMatch } from './game.js';
import { sfx, play, toggleMute } from './audio.js';

const SAVE = 'sitolia-teams';
const DEFAULT = [
  { name: 'Red Rockets', players: ['Aarav', 'Diya'] },
  { name: 'Blue Blasters', players: ['Kabir', 'Isha'] },
];
let teams = JSON.parse(localStorage.getItem(SAVE) || 'null') || DEFAULT;

// Draw the two team cards with one input per player.
function renderSetup() {
  teams.forEach((t, i) => {
    $(`tname${i}`).value = t.name;
    $(`players${i}`).innerHTML = t.players.map((p, j) => `
      <div class="prow"><input data-t="${i}" data-p="${j}" maxlength="14" placeholder="Player ${j + 1}">
      <button class="x" data-t="${i}" data-p="${j}" ${t.players.length <= MIN_TEAM ? 'disabled' : ''} title="Remove">✕</button></div>`).join('');
    $(`players${i}`).querySelectorAll('input').forEach(inp => { inp.value = t.players[+inp.dataset.p]; });
    $(`add${i}`).disabled = t.players.length >= MAX_TEAM;
    $(`count${i}`).textContent = `${t.players.length}/${MAX_TEAM}`;
  });
}

document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.p !== undefined) teams[+el.dataset.t].players[+el.dataset.p] = el.value;
  if (el.id === 'tname0' || el.id === 'tname1') teams[+el.id.slice(-1)].name = el.value;
});
document.addEventListener('click', e => {
  if (e.target.closest('button')) sfx.click();
  const x = e.target.closest('.x');
  if (x) { teams[+x.dataset.t].players.splice(+x.dataset.p, 1); renderSetup(); }
});
[0, 1].forEach(i => {
  $(`add${i}`).onclick = () => { teams[i].players.push(''); renderSetup(); $(`players${i}`).querySelector('.prow:last-child input').focus(); };
});

$('start').onclick = () => {
  const err = validateTeams(teams);
  $('setup-msg').textContent = err;
  if (err) return;
  teams = teams.map(t => ({ name: t.name.trim(), players: t.players.map(p => p.trim()).filter(Boolean) }));
  localStorage.setItem(SAVE, JSON.stringify(teams));
  guide('howto').then(() => startMatch(teams, +$('target').value, showWinner));
};

function showWinner(team) {
  $('winner-name').textContent = team.name;
  $('winner-players').textContent = team.players.join(' · ');
  show('winner');
}
$('again').onclick = () => startMatch(teams, +$('target').value, showWinner);
$('newteams').onclick = () => { show('setup'); renderSetup(); };
$('quit').onclick = () => { if (confirm('Quit this match?')) { show('setup'); renderSetup(); } };
document.querySelectorAll('[data-guide]').forEach(b => { b.onclick = () => guide(b.dataset.guide, true); });
$('mute').onclick = () => { $('mute').textContent = toggleMute() ? '🔇' : '🔊'; };

renderSetup();
