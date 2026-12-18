// Sound: short synth effects (Web Audio API) + recorded voice lines and effects (assets/audio).
let ctx = null, muted = false;
const ac = () => (ctx ??= new AudioContext());

// One synth note. slide < 1 makes it drop in pitch, > 1 makes it rise.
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

export const sfx = {
  click: () => tone(600, 50, 'square', 0.05),
  throw: () => tone(300, 250, 'triangle', 0.15, 2.5),
  pick:  () => tone(700, 80, 'square', 0.08),
  place: () => { tone(500, 90, 'square', 0.1); tone(800, 120, 'square', 0.1, 1, 90); },
  bounce: () => tone(120, 120, 'sine', 0.2, 0.6),
  tick:  () => tone(1000, 40, 'square', 0.05),
};

// Recorded clips (voice lines generated with ElevenLabs, see assets/audio).
const clips = {};
export function play(name, vol = 1) {
  if (muted) return;
  const a = (clips[name] ??= new Audio(`assets/audio/${name}.mp3`));
  a.volume = vol;
  a.currentTime = 0;
  a.play().catch(() => {}); // browsers block audio until the first click; ignore that
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
