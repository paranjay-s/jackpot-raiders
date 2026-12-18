// Checks the pure game rules. Run: node test.js
import assert from 'node:assert';
import { comboMult, bossPhase, bossDamage, bossTargets, laneFromHandX, laneFromHandY, attackDamage,
  placeOf, cardWins, hiChance, loChance, LADDER } from './js/rules.js';

assert.equal(placeOf(500, [100, 600, 700]), 3);
assert.equal(placeOf(900, [100, 600, 700]), 1);
assert.ok(cardWins('hi', 5, 9) && cardWins('hi', 5, 5) && !cardWins('hi', 5, 2));
assert.ok(cardWins('lo', 5, 2) && !cardWins('lo', 5, 9));
assert.equal(hiChance(1), 1);   // anything is >= an Ace
assert.equal(loChance(13), 1);  // anything is <= a King
assert.deepEqual([bossPhase(100, 100), bossPhase(50, 100), bossPhase(10, 100)], [1, 2, 3]);
assert.equal(bossDamage(1, 100, '🍒'), 5);          // shield can't drop damage below 5
assert.equal(bossDamage(3, 0, '7️⃣'), 60);           // 7️⃣ doubles
assert.deepEqual(bossTargets('💎', () => 0.99), [2, 0]); // 2 zones, wraps around
assert.equal(bossTargets('🍒', () => 0).length, 1);
assert.deepEqual([laneFromHandX(0.1), laneFromHandX(0.5), laneFromHandX(0.9), laneFromHandX(1)], [2, 1, 0, 0]);
assert.deepEqual([laneFromHandY(0), laneFromHandY(0.5), laneFromHandY(1)], [0, 1, 2]);
assert.equal(attackDamage(10, true), 20);
assert.equal(comboMult(0), 1);
assert.equal(comboMult(50), 2); // capped
const s = { chips: 0, army: { attack: 10, shield: 0, maxHp: 100 } };
LADDER.forEach(p => p.apply(s));
assert.equal(s.army.attack, 36);
console.log('All rule checks passed ✅');
