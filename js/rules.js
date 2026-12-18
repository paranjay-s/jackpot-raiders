// Pure game rules and 3D math (metres, y = up): no screen, no timers. Tested in test.js.
export const MIN_TEAM = 2, MAX_TEAM = 5;
export const STONES = 7;
export const REBUILD_SECONDS = 45;
export const GRAVITY = 9.8;
export const STONE_H = 0.15;
export const stoneRadius = i => 0.45 - i * 0.05;   // stone 0 = biggest (bottom)
export const PILE = { x: 0, z: 0 };
export const THROW_POS = { x: -9, z: 0 };          // attackers throw from here
export const DEF_START = { x: 6, z: -2 };
export const FIELD = { x: 12, z: 7 };              // players stay inside ±x, ±z (room for 5 vs 5)
// Where waiting defenders stand around the field.
export const DEF_SPOTS = [{ x: 4, z: -5.5 }, { x: 9, z: -4.5 }, { x: 4, z: 5.5 }, { x: 9, z: 4.5 }, { x: 11, z: 0 }];
export const RUN_SPEED = 4.5, DEF_SPEED = 3.6, JUMP_SPEED = 5;

export const MEMES = {
  start: 'Chalo bhai, khel shuru! 🏏',
  hit: 'Sitolia toot gaya! Grout bhar denge! 🧱',
  miss: 'Moye moye… nishana chook gaya 😢',
  out: 'OUT! Bahut hard 💀',
  sitolia: 'SITOLIAAA! +1 point 🎉',
  fail: 'All out! Nihilist penguin mode 🐧',
  timeup: 'Time up! Jaldi karo next time ⏰',
  switch: 'Side change! 🔄',
  win: '6… 7! Jeet gaye! 🏆',
};

// Returns an error message, or '' if both teams are valid.
export function validateTeams(teams) {
  for (const t of teams) {
    const names = t.players.map(p => p.trim()).filter(Boolean);
    if (!t.name.trim()) return 'Every team needs a name.';
    if (names.length < MIN_TEAM) return `${t.name} needs at least ${MIN_TEAM} players.`;
    if (names.length > MAX_TEAM) return `${t.name} can have at most ${MAX_TEAM} players.`;
  }
  return '';
}

// Only the next stone in order (biggest first) can be picked up.
export const canPick = (stoneIndex, stacked) => stoneIndex === stacked;

// One physics step: gravity pulls the ball down.
export function stepBall(b, dt) {
  b.vy -= GRAVITY * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
}

// Velocity to lob a ball from `a` so it reaches `b` after t seconds.
export const lobVelocity = (a, b, t) => ({
  vx: (b.x - a.x) / t, vz: (b.z - a.z) / t, vy: (b.y - a.y + 0.5 * GRAVITY * t * t) / t,
});

// Slingshot: drag on screen (pixels). Pull DOWN = power forward (+x), sideways = aim left/right.
export function aimVelocity(dx, dy) {
  const pull = Math.max(0, Math.min(300, dy));
  return { vx: pull * 0.06, vy: pull * 0.016, vz: Math.max(-4, Math.min(4, -dx * 0.03)) };
}

export const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const hitsPile = (b, stacked) => flatDist(b, PILE) < stoneRadius(0) + 0.1 && b.y < stacked * STONE_H + 0.1;
export const hitsPlayer = (b, p) => flatDist(b, p) < 0.45 && b.y > p.y - 0.1 && b.y < p.y + 1.7;
export const clampToField = p => {
  p.x = Math.max(-FIELD.x, Math.min(FIELD.x, p.x));
  p.z = Math.max(-FIELD.z, Math.min(FIELD.z, p.z));
};

// Next player index after `i` who is not out (null if everyone is out).
export function nextAlive(count, i, outs) {
  for (let k = 1; k <= count; k++) {
    const j = (i + k) % count;
    if (!outs.has(j)) return j;
  }
  return null;
}
