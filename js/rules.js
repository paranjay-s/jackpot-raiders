// Pure game rules and math: no screen, no timers. Tested in test.js.
export const MIN_TEAM = 2, MAX_TEAM = 5;
export const STONES = 7;
export const REBUILD_SECONDS = 45;
export const GRAVITY = 900; // pixels per second²

// Meme captions (shown on screen; matching voice lines live in assets/audio).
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

// Stone 0 is the biggest (bottom), stone 6 the smallest (top).
export const stoneWidth = i => 100 - i * 11;
export const STONE_H = 15;

// The pile is complete when all stones are stacked. Only the next stone in order can be placed.
export const canPick = (stoneIndex, stacked) => stoneIndex === stacked;

// One physics step for a ball: gravity pulls it down.
export function stepBall(b, dt) {
  b.vy += GRAVITY * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
}

// Velocity to lob a ball from (x0, y0) so it lands at (tx, ty) after t seconds.
export function lobVelocity(x0, y0, tx, ty, t) {
  return { vx: (tx - x0) / t, vy: (ty - y0 - 0.5 * GRAVITY * t * t) / t };
}

// Is point (x, y) inside the rectangle {x, y, w, h} grown by r (the ball radius)?
export const hitsRect = (x, y, rect, r = 0) =>
  x > rect.x - r && x < rect.x + rect.w + r && y > rect.y - r && y < rect.y + rect.h + r;

// Next player index after `i` who is not out (null if everyone is out).
export function nextAlive(count, i, outs) {
  for (let k = 1; k <= count; k++) {
    const j = (i + k) % count;
    if (!outs.has(j)) return j;
  }
  return null;
}
