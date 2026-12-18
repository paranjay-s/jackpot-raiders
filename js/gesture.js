// Optional webcam control: hand position → troop lane. Video never leaves this computer.
import { laneFromHandX } from './rules.js';

const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
let running = false;

export async function startGesture(onLane) {
  const { FilesetResolver, HandLandmarker } = await import(`${CDN}/vision_bundle.mjs`); // loaded only when used
  const files = await FilesetResolver.forVisionTasks(`${CDN}/wasm`);
  const hands = await HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: MODEL }, runningMode: 'VIDEO', numHands: 1,
  });

  const video = document.getElementById('cam');
  const box = document.getElementById('cam-box');
  const dot = document.getElementById('hand-dot');
  const msg = document.getElementById('cam-msg');
  const zones = document.querySelectorAll('.zone-cell');
  video.srcObject = await navigator.mediaDevices.getUserMedia({ video: true });
  await video.play();
  box.hidden = false;
  running = true;

  let last = -1;
  (function loop() {
    if (!running) return;
    if (video.readyState >= 2) {
      const hand = hands.detectForVideo(video, performance.now()).landmarks[0];
      dot.hidden = !hand;
      msg.textContent = hand ? '' : 'Show your palm ✋';
      if (hand) {
        const palm = hand[9]; // point 9 = middle of the palm
        dot.style.left = (1 - palm.x) * 100 + '%'; // preview is mirrored, so flip x
        dot.style.top = palm.y * 100 + '%';
        const l = laneFromHandX(palm.x);
        zones.forEach((z, i) => z.classList.toggle('on', i === l));
        if (l !== last) { last = l; onLane(l); }
      }
    }
    requestAnimationFrame(loop);
  })();
}

export function stopGesture() {
  running = false;
  const video = document.getElementById('cam');
  video.srcObject?.getTracks().forEach(t => t.stop());
  video.srcObject = null;
  document.getElementById('cam-box').hidden = true;
}
