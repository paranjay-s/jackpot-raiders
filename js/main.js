// Entry point: online room (create / join, pick a team) → match → winner screen.
import { $, show, guide } from './ui.js';
import { validateTeams } from './rules.js';
import { startMatch, padKey, padThrow, padThrowRelease } from './game.js';
import { sfx, toggleMute } from './audio.js';
import { net, hostRoom, joinRoom, send, leave } from './net.js';
import './tutorial.js';

const TEAM_NAMES = ['Red Rockets', 'Blue Blasters'];
let lobby = []; // host only: [{ id, name, team }]
const myName = () => $('myname').value.trim().slice(0, 14) || 'Player';
const roomMsg = t => { $('room-msg').textContent = t; };
net.onError = e => roomMsg('⚠️ ' + (e.type === 'peer-unavailable' ? 'Room not found, check the code.' : e.message));
$('myname').value = localStorage.getItem('sitolia-name') || '';
$('myname').onchange = () => localStorage.setItem('sitolia-name', myName());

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
  const teams = [0, 1].map(t => {
    const ps = lobby.filter(p => p.team === t);
    return { name: TEAM_NAMES[t], players: ps.map(p => p.name), ids: ps.map(p => p.id) };
  });
  const err = validateTeams(teams);
  if (err) return roomMsg(err);
  const target = +$('target').value;
  send({ t: 'start', teams, target });
  guide('howto').then(() => startMatch(teams, target, showWinner, 'host'));
}

function showWinner(team) {
  $('winner-name').textContent = team.name;
  $('winner-players').textContent = team.players.join(' · ');
  $('again').hidden = net.role !== 'host'; // only the host starts the rematch
  show('winner');
}
$('again').onclick = startOnline;
$('newteams').onclick = backToSetup;
$('quit').onclick = () => { if (confirm('Leave this match?')) backToSetup(); };

function backToSetup() {
  leave();
  $('lobby').hidden = true;
  roomMsg('');
  show('setup');
}

// ---------- Buttons, sound, touch controls, fullscreen ----------
document.addEventListener('click', e => { if (e.target.closest('button')) sfx.click(); });
document.querySelectorAll('[data-guide]').forEach(b => { b.onclick = () => guide(b.dataset.guide, true); });
$('mute').onclick = () => { $('mute').textContent = toggleMute() ? '🔇' : '🔊'; };

// On-screen controls: on by default on touch screens; the 🎮 button toggles them anywhere.
const touch = matchMedia('(pointer: coarse)').matches;
$('pad').hidden = !touch;
$('pad-toggle').onclick = () => { $('pad').hidden = !$('pad').hidden; };
$('pad').querySelectorAll('[data-key]').forEach(b => {
  const k = b.dataset.key;
  b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); padKey(k, true); };
  b.onpointerup = b.onpointercancel = () => padKey(k, false);
});
// THROW: press and hold to power up, release to throw (as defender: tap to throw at the runner).
$('pad-throw').onpointerdown = e => { e.preventDefault(); $('pad-throw').setPointerCapture(e.pointerId); padThrow(); };
$('pad-throw').onpointerup = $('pad-throw').onpointercancel = padThrowRelease;

// Fullscreen + landscape (Android/desktop). iPhone Safari can't do this for web pages: we show a hint.
$('fullscreen').onclick = async () => {
  const el = document.documentElement;
  try {
    if (document.fullscreenElement) return void document.exitFullscreen();
    await (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    await screen.orientation?.lock?.('landscape').catch(() => {});
  } catch {
    alert('Your browser can’t go full screen here. Turn your phone sideways 📱↔️ for the best view.');
  }
};
$('fullscreen').hidden = !touch && !document.fullscreenEnabled;
