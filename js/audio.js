// Sound effects + music made with the Web Audio API: no audio files to download.
let ctx = null, muted = false, musicTimer = null;
const ac = () => (ctx ??= new AudioContext());

// One synth note. slide < 1 makes it drop in pitch (hits), > 1 makes it rise (power-ups).
function tone(freq, ms = 120, type = 'square', vol = 0.12, slide = 1, delay = 0) {
  if (muted) return;
  const a = ac(), t = a.currentTime + delay / 1000, o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, t + ms / 1000);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + ms / 1000);
}
const melody = (notes, ms, type) => notes.forEach((f, i) => tone(f, ms, type, 0.12, 1, i * ms));

export const sfx = {
  click: () => tone(600, 50, 'square', 0.06),
  beep:  () => tone(440, 150),
  go:    () => tone(880, 400, 'square', 0.15),
  hit:   () => tone(180, 150, 'sawtooth', 0.25, 0.4),
  crit:  () => { tone(300, 200, 'sawtooth', 0.25, 0.3); tone(1200, 120, 'square', 0.08); },
  hurt:  () => tone(90, 350, 'square', 0.3, 0.5),
  slam:  () => tone(60, 400, 'sawtooth', 0.35, 0.3),
  coin:  () => melody([988, 1319], 80),
  nitro: () => tone(200, 600, 'sawtooth', 0.15, 4),
  crash: () => tone(150, 300, 'square', 0.25, 0.3),
  flip:  () => tone(1500, 40, 'triangle', 0.1),
  win:   () => melody([523, 659, 784, 1047], 120),
  lose:  () => melody([392, 330, 262, 196], 180, 'triangle'),
};

// Simple looping bass line. Browsers only allow sound after the first click/key.
export function startMusic() {
  if (musicTimer) return;
  const notes = [110, 110, 165, 147, 110, 110, 196, 165];
  let i = 0;
  musicTimer = setInterval(() => tone(notes[i++ % notes.length], 180, 'triangle', 0.05), 220);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
