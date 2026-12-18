// Entry point: team setup screen → match → winner screen.
import { $, show, guide } from './ui.js';
import { MIN_TEAM, MAX_TEAM, validateTeams } from './rules.js';
import { startMatch, padKey, padThrow } from './game.js';
import { sfx, play, toggleMute } from './audio.js';
import { net, hostRoom, joinRoom, send, leave } from './net.js';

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
  const withIds = teams.map(t => ({ ...t, ids: t.players.map(() => 'local') }));
  guide('howto').then(() => startMatch(withIds, +$('target').value, showWinner));
};

function showWinner(team) {
  $('winner-name').textContent = team.name;
  $('winner-players').textContent = team.players.join(' · ');
  $('again').hidden = net.role === 'guest'; // in an online room only the host starts the rematch
  show('winner');
}
$('again').onclick = () => (net.role === 'host' ? startOnline() : $('start').onclick());
$('newteams').onclick = backToSetup;
$('quit').onclick = () => { if (confirm('Quit this match?')) backToSetup(); };

function backToSetup() {
  leave();
  $('lobby').hidden = true;
  $('room-msg').textContent = '';
  show('setup');
  renderSetup();
}

// ---------- Online room ----------
const TEAM_NAMES = ['Red Rockets', 'Blue Blasters'];
let lobby = []; // host only: [{ id, name, team }]
const myName = () => $('myname').value.trim().slice(0, 14) || 'Player';
const roomMsg = t => { $('room-msg').textContent = t; };
net.onError = e => roomMsg('⚠️ ' + (e.type === 'peer-unavailable' ? 'Room not found, check the code.' : e.message));

$('tab-local').onclick = () => setTab(false);
$('tab-online').onclick = () => setTab(true);
function setTab(online) {
  $('online').hidden = !online;
  $('local').hidden = online;
  $('tab-online').classList.toggle('on', online);
  $('tab-local').classList.toggle('on', !online);
}

function renderLobby(players, me) {
  $('lobby').hidden = false;
  [0, 1].forEach(t => {
    $('lobby' + t).replaceChildren(...players.filter(p => p.team === t).map(p => {
      const li = document.createElement('li');
      li.textContent = p.name + (p.id === me ? ' (you)' : '') + (p.id === 'host' ? ' 👑' : ''); // names are user input: textContent only
      return li;
    }));
  });
}

function hostUpdate() {
  send({ t: 'lobby', players: lobby });
  renderLobby(lobby, 'host');
}

$('host').onclick = async () => {
  roomMsg('Creating room…');
  try {
    const code = await hostRoom();
    $('room-code').textContent = code;
    roomMsg('');
    lobby = [{ id: 'host', name: myName(), team: 0 }];
    net.onMsg = (m, from) => {
      const p = lobby.find(x => x.id === from);
      if (m.t === 'hello' && !p) {
        const reds = lobby.filter(x => x.team === 0).length;
        lobby.push({ id: from, name: String(m.name).slice(0, 14) || 'Player', team: reds <= lobby.length - reds ? 0 : 1 });
      }
      if (m.t === 'team' && p && (m.team === 0 || m.team === 1)) p.team = m.team;
      hostUpdate();
    };
    net.onLeave = id => { lobby = lobby.filter(x => x.id !== id); hostUpdate(); };
    $('online-start').hidden = false;
    $('wait-host').hidden = true;
    hostUpdate();
  } catch { /* shown by net.onError */ }
};

$('join').onclick = async () => {
  const code = $('code').value.trim();
  if (code.length !== 4) return roomMsg('Enter the 4-letter code.');
  roomMsg('Joining…');
  try {
    await joinRoom(code);
    roomMsg('');
    $('room-code').textContent = code.toUpperCase();
    $('online-start').hidden = true;
    $('wait-host').hidden = false;
    net.onMsg = m => {
      if (m.t === 'lobby') renderLobby(m.players, net.myId);
      if (m.t === 'start') guide('howto').then(() => startMatch(m.teams, m.target, showWinner, 'guest'));
    };
    net.onLeave = () => { alert('The host left the room.'); backToSetup(); };
    send({ t: 'hello', name: myName() });
  } catch (e) { roomMsg('⚠️ ' + e.message); }
};

document.querySelectorAll('.pickteam').forEach(b => {
  b.onclick = () => {
    const team = +b.dataset.team;
    if (net.role === 'host') { lobby.find(x => x.id === 'host').team = team; hostUpdate(); }
    if (net.role === 'guest') send({ t: 'team', team });
  };
});

$('online-start').onclick = startOnline;
function startOnline() {
  const onlineTeams = [0, 1].map(t => {
    const ps = lobby.filter(p => p.team === t);
    return { name: TEAM_NAMES[t], players: ps.map(p => p.name), ids: ps.map(p => p.id) };
  });
  const err = validateTeams(onlineTeams);
  if (err) return roomMsg(err);
  const target = +$('target').value;
  send({ t: 'start', teams: onlineTeams, target });
  guide('howto').then(() => startMatch(onlineTeams, target, showWinner, 'host'));
}
document.querySelectorAll('[data-guide]').forEach(b => { b.onclick = () => guide(b.dataset.guide, true); });
// On-screen controls: on by default on touch screens; the 🎮 button toggles them anywhere.
$('pad').hidden = !matchMedia('(pointer: coarse)').matches;
$('pad-toggle').onclick = () => { $('pad').hidden = !$('pad').hidden; };
$('pad').querySelectorAll('[data-key]').forEach(b => {
  const k = b.dataset.key;
  b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); padKey(k, true); };
  b.onpointerup = b.onpointercancel = () => padKey(k, false);
});
$('pad-throw').onclick = padThrow;
$('mute').onclick = () => { $('mute').textContent = toggleMute() ? '🔇' : '🔊'; };

renderSetup();
