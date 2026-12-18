// Pure game rules: no screen, no timers. Easy to test (see test.js) and explain.
export const RACERS = [
  { name: 'Shelly', img: 'assets/turtle.webp' }, { name: 'Hops',  img: 'assets/rabbit.webp' },
  { name: 'Rusty',  img: 'assets/fox.webp' },    { name: 'Oinky', img: 'assets/pig.webp' },
];

// ---------- Race ----------
export const RACE_LENGTH = 6000;           // distance to the finish line
export const RACE_PRIZES = [80, 40, 20, 5]; // chips for 1st, 2nd, 3rd, 4th
export const placeOf = (myDist, botDists) => 1 + botDists.filter(d => d > myDist).length;

// ---------- Card Shark (Higher or Lower) ----------
export const EXTRA_RUN_COST = 30; // first card run each raid is free
// Each correct guess climbs one step. Cash out = you get every step you reached.
export const LADDER = [
  { label: '⚔️ +3 ATK',    apply: s => { s.army.attack += 3; } },
  { label: '🛡️ +3 Shield', apply: s => { s.army.shield += 3; } },
  { label: '❤️ +25 HP',    apply: s => { s.army.maxHp += 25; } },
  { label: '⚔️ +8 ATK',    apply: s => { s.army.attack += 8; } },
  { label: '💎 JACKPOT +15 ATK', apply: s => { s.army.attack += 15; } },
];
// Cards are 1 (A) .. 13 (K). A tie counts as a win.
export const cardWins = (guess, cur, next) => (guess === 'hi' ? next >= cur : next <= cur);
export const hiChance = cur => (14 - cur) / 13;
export const loChance = cur => cur / 13;

// ---------- Boss ----------
// Boss reel symbols: 🍒 hits 1 zone, 💎 hits 2 zones, 7️⃣ hits 1 zone for double damage.
export const REELS = ['🍒', '🍒', '💎', '7️⃣'];
export const bossMaxHp = raid => 250 + raid * 150;
export const bossPhase = (hp, max) => (hp > max * 2 / 3 ? 1 : hp > max / 3 ? 2 : 3);
export const bossDamage = (phase, shield, symbol) => Math.max(5, 10 * phase - shield) * (symbol === '7️⃣' ? 2 : 1);
export const warnMs = phase => 1700 - phase * 300; // boss gets faster each phase
export const attackDamage = (attack, onWeakSpot) => attack * (onWeakSpot ? 2 : 1);
export const raidReward = raid => 50 + raid * 25;
export const DODGE_BONUS = 2;
export const DAILY_BONUS = 50;
export const COOP_HP_MULT = 1.8; // co-op boss is tougher: two armies attack it
// Each weak-spot hit in a row adds +10% damage, up to ×2.
export const comboMult = combo => 1 + Math.min(combo, 10) * 0.1;

export function bossTargets(symbol, rnd = Math.random) {
  const first = Math.floor(rnd() * 3);
  return symbol === '💎' ? [first, (first + 1) % 3] : [first];
}

// ---------- Gesture ----------
// Camera image is not mirrored: hand on the player's right shows up at small x.
export const laneFromHandX = x => Math.min(2, Math.max(0, 2 - Math.floor(x * 3)));
export const laneFromHandY = y => Math.min(2, Math.max(0, Math.floor(y * 3)));
