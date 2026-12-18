// Home-screen video tutorial: a pop-up with a real match video and screenshots of each step.
import { $ } from './ui.js';

const STEPS = [
  ['assets/demo.mp4', '🎬 A real match: 5 phones and laptops in one room, playing at the same time.'],
  ['assets/screens/1-home.jpg', '1️⃣ Type your name and tap <b>Create room</b>. Friends type your 4-letter code and tap <b>Join</b>.'],
  ['assets/screens/2-lobby.jpg', '2️⃣ Everyone picks <b>Red</b> or <b>Blue</b> (2–5 per team). The host taps <b>START MATCH</b>.'],
  ['assets/screens/4-throw.jpg', '3️⃣ <b>YOUR THROW!</b> Hold 🎯 THROW (or Space), watch the power bar, release to knock the stones down.'],
  ['assets/screens/5-hit.jpg', '4️⃣ The yellow box always says whose turn it is and what <b>you</b> should do.'],
  ['assets/screens/6-rebuild.jpg', '5️⃣ Runner: stack stones <b>#1 → #7</b> on the circle in 45 s. Defender: tap 🎯 THROW to hit the runner.'],
  ['assets/screens/8-android.jpg', '6️⃣ On phones: tap <b>⛶ Full screen</b>, turn sideways, use the on-screen buttons. Ready? Close this and create a room!'],
];
let i = 0;

function draw() {
  const [src, text] = STEPS[i];
  $('tut-media').innerHTML = src.endsWith('.mp4')
    ? `<video src="${src}" autoplay muted loop playsinline></video>`
    : `<img src="${src}" alt="">`;
  $('tut-text').innerHTML = text; // fixed text from STEPS, not user input
  $('tut-dots').textContent = STEPS.map((_, k) => (k === i ? '●' : '○')).join(' ');
  $('tut-prev').disabled = i === 0;
  $('tut-next').textContent = i === STEPS.length - 1 ? 'Done ✓' : 'Next ▶';
}
const close = () => { $('tut').hidden = true; $('tut-media').innerHTML = ''; };

$('tut-open').onclick = () => { i = 0; draw(); $('tut').hidden = false; };
$('tut-x').onclick = close;
$('tut').onclick = e => { if (e.target === $('tut')) close(); }; // tap outside closes too
$('tut-prev').onclick = () => { i = Math.max(0, i - 1); draw(); };
$('tut-next').onclick = () => (i === STEPS.length - 1 ? close() : (i++, draw()));
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('tut').hidden) close(); });
