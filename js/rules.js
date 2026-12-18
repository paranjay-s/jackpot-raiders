// Pure game rules: no screen, no timers. Easy to test (see test.js) and explain.
export const RACERS = [
  { emoji: '🐢', name: 'Shelly', img: 'assets/turtle.webp' }, { emoji: '🐇', name: 'Hops', img: 'assets/rabbit.webp' },
  { emoji: '🦊', name: 'Rusty', img: 'assets/fox.webp' },     { emoji: '🐷', name: 'Oinky', img: 'assets/pig.webp' },
];
export const BET = 20;
export const SPIN_COST = 30;

// Roulette slots. BUST sits next to JACKPOT on purpose: near-misses make you spin again.
export const PRIZES = [
  { label: '⚔️ +5 ATK',     apply: s => { s.army.attack += 5; } },
  { label: '💥 BUST',       apply: () => {} },
  { label: '🛡️ +3 Shield',  apply: s => { s.army.shield += 3; } },
  { label: '❤️ +25 HP',     apply: s => { s.army.maxHp += 25; } },
  { label: '💥 BUST',       apply: () => {} },
  { label: '🪙 +60',        apply: s => { s.chips += 60; } },
  { label: '💎 JACKPOT +15 ATK', apply: s => { s.army.attack += 15; } },
  { label: '💥 BUST',       apply: () => {} },
];

// Boss reel symbols: 🍒 hits 1 lane, 💎 hits 2 lanes, 7️⃣ hits 1 lane for double damage.
export const REELS = ['🍒', '🍒', '💎', '7️⃣'];

export const payout = (bet, won) => (won ? bet * 4 : 0);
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

// Camera image is not mirrored: hand on the player's right shows up at small x.
export const laneFromHandX = x => Math.min(2, Math.max(0, 2 - Math.floor(x * 3)));
