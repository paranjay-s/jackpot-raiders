// Checks the pure game rules. Run: node test.js
import assert from 'node:assert';
import { comboMult, payout, bossPhase, bossDamage, bossTargets, laneFromHandX, attackDamage, PRIZES } from './js/rules.js';

assert.equal(payout(20, true), 80);
assert.equal(payout(20, false), 0);
assert.deepEqual([bossPhase(100, 100), bossPhase(50, 100), bossPhase(10, 100)], [1, 2, 3]);
assert.equal(bossDamage(1, 100, '🍒'), 5);          // shield can't drop damage below 5
assert.equal(bossDamage(3, 0, '7️⃣'), 60);           // 7️⃣ doubles
assert.deepEqual(bossTargets('💎', () => 0.99), [2, 0]); // 2 lanes, wraps around
assert.equal(bossTargets('🍒', () => 0).length, 1);
assert.deepEqual([laneFromHandX(0.1), laneFromHandX(0.5), laneFromHandX(0.9), laneFromHandX(1)], [2, 1, 0, 0]);
assert.equal(attackDamage(10, true), 20);
const s = { chips: 0, army: { attack: 10, shield: 0, maxHp: 100 } };
PRIZES.forEach(p => p.apply(s));
assert.equal(s.army.attack, 30);
assert.equal(comboMult(0), 1);
assert.equal(comboMult(50), 2); // capped
console.log('All rule checks passed ✅');
