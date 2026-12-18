// 3D view (Three.js). It only DRAWS the match: the rules in game.js stay 2D (x along the field,
// y = height), and here every 2D position is placed in a 3D village ground.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { STONES, stoneWidth, STONE_H } from './rules.js';

const S = 1 / 100;            // 100 game pixels = 1 metre
const toX = x => (x - 480) * S; // game x → world x (field centre = 0)
const STONE_COLORS = [0x8d6e63, 0xa1887f, 0x795548, 0xbcaaa4, 0x6d4c41, 0xd7ccc8, 0x5d4037];
let three = null;

function setup(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6a65a);
  scene.fog = new THREE.Fog(0xf6a65a, 12, 30);
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
  const tex = src => { const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.SRGBColorSpace; return t; };

  // Lights: warm evening sun with shadows + soft sky light
  scene.add(new THREE.HemisphereLight(0xffe0b2, 0x5d4037, 1.4));
  const sun = new THREE.DirectionalLight(0xffcc80, 2.2);
  sun.position.set(-6, 8, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 6, bottom: -4 });
  scene.add(sun);

  // Mud ground + the village painting as a backdrop
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: 0xc08050, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(40, 22.5), new THREE.MeshBasicMaterial({ map: tex('assets/field.webp'), fog: false }));
  backdrop.position.set(0, 3.2, -13);
  scene.add(backdrop);
  // Boundary line (chalk) and the pile circle
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.82, 40), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(toX(520), 0.01, 0);
  scene.add(ring);

  // Stones: one cylinder per stone, reused every frame
  const stones = Array.from({ length: STONES }, (_, i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(stoneWidth(i) * S / 2, stoneWidth(i) * S / 2 * 1.05, STONE_H * S * 0.95, 20),
      new THREE.MeshStandardMaterial({ color: STONE_COLORS[i], roughness: 0.9 }));
    m.castShadow = true;
    scene.add(m);
    return m;
  });

  // Characters: flat cut-outs that always turn to face the camera
  const charTex = [tex('assets/red.webp'), tex('assets/blue.webp')];
  const makeChar = () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.35), new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
    m.castShadow = true;
    scene.add(m);
    return m;
  };
  const chars = { attacker: makeChar(), defender: makeChar() };

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xc6ff00 }));
  ball.castShadow = true;
  scene.add(ball);
  const target = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.25, 24), new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.7 }));
  target.rotation.x = -Math.PI / 2;
  scene.add(target);
  const dots = Array.from({ length: 30 }, () => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    scene.add(d);
    return d;
  });
  return { renderer, scene, camera, stones, chars, charTex, ball, target, dots, camX: 0, ground, ray: new THREE.Raycaster() };
}

// Place a character cut-out. lift = jump height in game pixels.
function placeChar(t, mesh, team, x, lift, faceRight, facesRightInArt) {
  mesh.visible = true;
  mesh.material.map = t.charTex[team];
  mesh.material.needsUpdate = true;
  mesh.position.set(toX(x), 0.675 + lift * S, 0);
  mesh.rotation.y = Math.atan2(t.camera.position.x - mesh.position.x, t.camera.position.z) * 0.6; // half-turn towards camera
  mesh.scale.x = faceRight === facesRightInArt ? 1 : -1;
}

// view: what game.js tells us to draw this frame.
export function render3d(canvas, v) {
  three ??= setup(canvas);
  const t = three;
  const { width, height } = canvas.getBoundingClientRect();
  if (t.renderer.domElement.width !== Math.round(width * t.renderer.getPixelRatio())) t.renderer.setSize(width, height, false);

  // Stones: stacked ones on the pile, loose ones where they landed, carried one above the runner
  const ground = y => (v.GROUND - y) * S;
  t.stones.forEach((m, i) => {
    m.material.emissive.setHex(v.glow === i ? 0x996600 : 0x000000);
    if (i < v.stacked) return m.position.set(toX(v.PILE_X), (i + 0.5) * STONE_H * S, 0);
    const s = v.loose.find(o => o.i === i);
    if (s) return m.position.set(toX(s.x), ground(s.y), 0.6 * Math.sin(i * 2.3)); // spread a little in depth
    if (v.carry === i) return m.position.set(toX(v.runner.x), 1.55 + v.runner.y * S, 0);
  });

  t.chars.attacker.visible = !!v.attacker;
  if (v.attacker) placeChar(t, t.chars.attacker, v.attacker.team, v.attacker.x, v.attacker.lift, true, v.attacker.team === 0);
  placeChar(t, t.chars.defender, v.defender.team, v.defender.x, 0, false, v.defender.team === 0);

  t.ball.visible = !!v.ball;
  if (v.ball) t.ball.position.set(toX(v.ball.x), ground(v.ball.y), 0);
  t.target.visible = !!v.ball?.target;
  if (v.ball?.target) t.target.position.set(toX(v.ball.target), 0.02, 0);
  t.dots.forEach((d, k) => { d.visible = !!v.aim[k]; if (v.aim[k]) d.position.set(toX(v.aim[k].x), ground(v.aim[k].y), 0); });

  // Camera: follows the runner during rebuild, otherwise frames the whole field
  const focus = v.runner ? toX(v.runner.x) : 0;
  t.camX += (focus * 0.6 - t.camX) * 0.05;
  t.camera.position.set(t.camX, v.runner ? 2.4 : 3, v.runner ? 6.2 : 8.2);
  t.camera.lookAt(t.camX, 0.7, 0);
  t.renderer.render(t.scene, t.camera);
}

// Screen point → game x on the ground (for the defender's click in 3D).
export function groundX(canvas, clientX, clientY) {
  if (!three) return null;
  const r = canvas.getBoundingClientRect();
  three.ray.setFromCamera(new THREE.Vector2((clientX - r.left) / r.width * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), three.camera);
  const hit = three.ray.intersectObject(three.ground)[0];
  return hit ? hit.point.x / S + 480 : null;
}
