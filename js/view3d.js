// The 3D world (Three.js): village ground, trees, houses, animated players, stones, ball, camera.
// It only DRAWS what game.js says; it never changes the game.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { STONES, STONE_H, stoneRadius, PILE, THROW_POS, FIELD } from './rules.js';

const TEAM_COLORS = [0xe53935, 0x1e88e5];
const STONE_COLORS = [0x8d6e63, 0xa1887f, 0x795548, 0xbcaaa4, 0x6d4c41, 0xd7ccc8, 0x5d4037];
let w = null; // the world, built once

export function init(canvas) {
  if (w) return;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf7b267);
  scene.fog = new THREE.Fog(0xf7b267, 18, 45);
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 200);
  const tex = src => { const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const add = (geo, color, x, y, z, shadow = true) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };

  // Light: low evening sun + warm sky
  scene.add(new THREE.HemisphereLight(0xffe0b2, 0x6d4c41, 1.3));
  const sun = new THREE.DirectionalLight(0xffcc80, 2.4);
  sun.position.set(-10, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10 });
  scene.add(sun);

  // Ground: mud field inside grass, chalk lines, pile circle
  const ground = add(new THREE.PlaneGeometry(80, 60), 0x7cb342, 0, 0, 0, false);
  ground.rotation.x = -Math.PI / 2;
  const mud = add(new THREE.PlaneGeometry(FIELD.x * 2 + 3, FIELD.z * 2 + 3), 0xc68a55, 0, 0.005, 0, false);
  mud.rotation.x = -Math.PI / 2;
  const chalk = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const line = (geo, x, z) => { const m = new THREE.Mesh(geo, chalk); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.01, z); scene.add(m); };
  line(new THREE.RingGeometry(0.8, 0.86, 48), PILE.x, PILE.z);
  line(new THREE.PlaneGeometry(0.08, 4), THROW_POS.x + 0.6, THROW_POS.z);

  // Village around the field: houses, neem trees, a little temple, the painted village far away
  const houseColors = [0xff8a65, 0x4fc3f7, 0xfff176, 0xba68c8, 0x81c784, 0xf06292];
  for (let i = 0; i < 9; i++) {
    const x = -16 + i * 4 + Math.random(), z = -11 - Math.random() * 3, h = 2 + Math.random() * 1.5;
    add(new THREE.BoxGeometry(3, h, 2.5), houseColors[i % houseColors.length], x, h / 2, z);
    const roof = add(new THREE.ConeGeometry(2.3, 1.2, 4), 0xa1452f, x, h + 0.6, z);
    roof.rotation.y = Math.PI / 4;
  }
  const tree = (x, z, s = 1) => {
    add(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 2.4 * s, 8), 0x6d4c41, x, 1.2 * s, z);
    add(new THREE.SphereGeometry(1.6 * s, 12, 10), 0x558b2f, x, 3.2 * s, z);
  };
  [[-15.5, -6], [15.5, -7], [-15.5, 5], [15.5, 6], [-4, -10], [6, -10.5], [0, 10], [-8, 10], [9, 10]].forEach(([x, z], i) => tree(x, z, 0.9 + (i % 3) * 0.2));
  add(new THREE.BoxGeometry(2.5, 2.5, 2.5), 0xfff3e0, 16, 1.25, -12);
  add(new THREE.ConeGeometry(1.4, 3.5, 8), 0xff7043, 16, 4.2, -12);
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.MeshBasicMaterial({ map: tex('assets/field.webp'), fog: false }));
  backdrop.position.set(0, 12, -40);
  scene.add(backdrop);

  // Stones: one cylinder per stone, reused every frame
  const stones = Array.from({ length: STONES }, (_, i) => add(new THREE.CylinderGeometry(stoneRadius(i), stoneRadius(i) * 1.06, STONE_H * 0.95, 24), STONE_COLORS[i], 0, 0, 0));
  const ball = add(new THREE.SphereGeometry(0.11, 16, 12), 0xc6ff00, 0, -5, 0);
  const target = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.3, 24), new THREE.MeshBasicMaterial({ color: 0xff1744, transparent: true, opacity: 0.8 }));
  target.rotation.x = -Math.PI / 2;
  scene.add(target);
  const dots = Array.from({ length: 30 }, () => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), chalk); scene.add(d); return d; });

  w = { renderer, scene, camera, stones, ball, target, dots, ground, ray: new THREE.Raycaster(), players: {}, camPos: new THREE.Vector3(-12, 5, 9), camLook: new THREE.Vector3() };
  w.players.attacker = makePlayer();
  w.players.defender = makePlayer();
  w.crowd = [];
  // Number tags 1–7 on the stones, so everyone knows the order (1 = biggest, goes first)
  w.stoneTags = w.stones.map((_, i) => { const t = textSprite(String(i + 1), '#ffeb3b'); t.scale.set(2.4, 0.6, 1); scene.add(t); return t; });

  // Animated robot character (free CC0 model by Quaternius). Until it loads, players are capsules.
  new GLTFLoader().load('assets/models/robot.glb', gltf => {
    w.gltf = gltf;
    [...Object.values(w.players), ...w.crowd].forEach(p => { p.team = -1; }); // rebuild with the model on next frame
  }, undefined, () => {});
}

function makePlayer() {
  const root = new THREE.Group();
  w.scene.add(root);
  return { root, team: -1, body: null, mixer: null, actions: {}, current: null, label: null, labelText: '', last: new THREE.Vector3() };
}

// (Re)build a player's body in their team colour: the robot model if loaded, else a capsule.
function dress(p, team) {
  if (p.body) p.root.remove(p.body);
  p.team = team;
  p.actions = {};
  p.current = null;
  if (w.gltf) {
    p.body = cloneSkinned(w.gltf.scene);
    p.body.scale.setScalar(0.42);
    p.body.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.material = o.material.clone();
      if (o.material.name === 'Main') o.material.color.setHex(TEAM_COLORS[team]); // the robot's body paint
    });
    p.mixer = new THREE.AnimationMixer(p.body);
    w.gltf.animations.forEach(c => { p.actions[c.name] = p.mixer.clipAction(c); });
  } else {
    p.body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.9, 4, 12), new THREE.MeshStandardMaterial({ color: TEAM_COLORS[team] }));
    p.body.position.y = 0.75;
    p.body.castShadow = true;
    p.mixer = null;
  }
  p.root.add(p.body);
}

function play(p, name, once = false) {
  const a = p.actions[name];
  if (!a || p.current === name) return;
  const prev = p.actions[p.current];
  a.reset();
  a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat);
  a.clampWhenFinished = once;
  a.fadeIn(0.15).play();
  prev?.fadeOut(0.15);
  p.current = name;
  if (once) p.onceUntil = performance.now() + a.getClip().duration * 1000;
}

// One-shot animation (throw, dance) requested by game.js.
export function action(role, name) {
  const p = w?.players[role];
  if (p) play(p, name, true);
}

// A flat text tag that always faces the camera (names, stone numbers).
function textSprite(text, color = '#fff') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.font = 'bold 34px "Baloo 2", sans-serif';
  const tw = Math.max(48, x.measureText(text).width + 24);
  x.fillStyle = '#000b';
  x.beginPath(); x.roundRect(128 - tw / 2, 8, tw, 48, 14); x.fill();
  x.fillStyle = color; x.textAlign = 'center'; x.fillText(text, 128, 44);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(1.6, 0.4, 1);
  return s;
}

// Name tag above a player's head.
function setLabel(p, text) {
  if (p.labelText === text) return;
  p.labelText = text;
  if (p.label) p.root.remove(p.label);
  p.label = textSprite(text);
  p.label.position.y = 2.1;
  p.root.add(p.label);
}

function placePlayer(p, s, dt, faceTo) {
  p.root.visible = !!s;
  if (!s) return;
  if (p.team !== s.team) dress(p, s.team);
  setLabel(p, s.name);
  p.root.position.set(s.x, s.y, s.z);
  const moved = Math.hypot(s.x - p.last.x, s.z - p.last.z);
  if (moved > 0.002) p.root.rotation.y = Math.atan2(s.x - p.last.x, s.z - p.last.z); // face where we walk
  else if (faceTo) p.root.rotation.y = Math.atan2(faceTo.x - s.x, faceTo.z - s.z);
  p.last.set(s.x, s.y, s.z);
  if (!(p.onceUntil > performance.now())) play(p, s.anim || (s.y > 0.05 ? 'Jump' : moved / dt > 0.5 ? 'Running' : 'Idle'));
  p.mixer?.update(dt);
}

// Draw one frame. v comes from game.js viewState().
export function render(v, dt) {
  const { renderer, camera } = w;
  const r = renderer.domElement.getBoundingClientRect();
  if (renderer.domElement.width !== Math.round(r.width * renderer.getPixelRatio())) {
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
  }

  // Stones: stacked on the pile, lying where they landed, or carried above the runner's head
  w.stones.forEach((m, i) => {
    m.material.emissive.setHex(v.glow === i ? 0xaa7700 : 0x000000);
    m.visible = true;
    if (i < v.stacked) return m.position.set(PILE.x, (i + 0.5) * STONE_H, PILE.z);
    const s = v.loose.find(o => o.i === i);
    if (s) return m.position.set(s.x, s.y + STONE_H / 2, s.z);
    if (v.carry === i && v.attacker) return m.position.set(v.attacker.x, v.attacker.y + 1.75, v.attacker.z);
    m.visible = false;
  });

  w.stoneTags.forEach((t, i) => {
    const m = w.stones[i];
    t.visible = m.visible && i >= v.stacked;
    t.position.set(m.position.x, m.position.y + 0.45, m.position.z);
    t.material.opacity = v.glow === i ? 1 : 0.55;
  });

  placePlayer(w.players.attacker, v.attacker, dt, PILE);
  // Waiting / out players (a pool of robots, reused)
  v.crowd.forEach((s, k) => { w.crowd[k] ??= makePlayer(); placePlayer(w.crowd[k], s, dt, PILE); });
  w.crowd.slice(v.crowd.length).forEach(p => { p.root.visible = false; });
  placePlayer(w.players.defender, v.defender, dt, v.attacker || PILE);

  w.ball.visible = !!v.ball;
  if (v.ball) w.ball.position.set(v.ball.x, v.ball.y, v.ball.z);
  w.target.visible = !!v.ball?.target;
  if (v.ball?.target) w.target.position.set(v.ball.target.x, 0.02, v.ball.target.z);
  w.dots.forEach((d, k) => { d.visible = !!v.aim[k]; if (v.aim[k]) d.position.set(v.aim[k].x, v.aim[k].y, v.aim[k].z); });

  // Camera: behind the thrower while aiming; during the rebuild, a chase camera on "my" player
  // (online) or framing both runner and defender (one laptop).
  let pos, look;
  if (v.phase === 'aim') {
    pos = new THREE.Vector3(THROW_POS.x - 3.5, 3.4, THROW_POS.z + 2.6); // over the thrower's shoulder
    look = new THREE.Vector3(PILE.x - 1.5, 0.6, PILE.z);
  } else {
    const me = v.follow && v[v.follow];
    const a = v.attacker || PILE, d = v.defender;
    const c = me ? { x: me.x, z: me.z } : { x: (a.x + d.x) / 2, z: (a.z + d.z) / 2 };
    const spread = me ? 0 : Math.hypot(a.x - d.x, a.z - d.z);
    pos = new THREE.Vector3(c.x, 7 + spread * 0.4, c.z + 9 + spread * 0.5);
    look = new THREE.Vector3(c.x, 0.5, c.z);
  }
  w.camPos.lerp(pos, Math.min(1, dt * 4));
  w.camLook.lerp(look, Math.min(1, dt * 4));
  camera.position.copy(w.camPos);
  camera.lookAt(w.camLook);
  renderer.render(w.scene, camera);
}

// Screen point → spot on the ground (for the defender's throw).
export function groundPoint(clientX, clientY) {
  const r = w.renderer.domElement.getBoundingClientRect();
  w.ray.setFromCamera(new THREE.Vector2((clientX - r.left) / r.width * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), w.camera);
  const hit = w.ray.intersectObject(w.ground)[0];
  return hit ? { x: hit.point.x, z: hit.point.z } : null;
}
