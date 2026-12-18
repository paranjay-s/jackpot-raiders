// Checks the pure game rules. Run: node test.js
import assert from 'node:assert';
import { validateTeams, stoneWidth, canPick, stepBall, lobVelocity, hitsRect, nextAlive } from './js/rules.js';

const team = (name, n) => ({ name, players: Array.from({ length: n }, (_, i) => 'P' + i) });
assert.equal(validateTeams([team('A', 2), team('B', 5)]), '');
assert.match(validateTeams([team('A', 1), team('B', 2)]), /at least 2/);
assert.match(validateTeams([team('A', 6), team('B', 2)]), /at most 5/);
assert.match(validateTeams([{ name: 'A', players: ['x', ' '] }, team('B', 2)]), /at least 2/); // blank names don't count
assert.ok(stoneWidth(0) > stoneWidth(6));
assert.ok(canPick(3, 3) && !canPick(4, 3));
assert.ok(hitsRect(5, 5, { x: 0, y: 0, w: 10, h: 10 }) && !hitsRect(20, 5, { x: 0, y: 0, w: 10, h: 10 }));
assert.equal(nextAlive(3, 0, new Set([1])), 2);
assert.equal(nextAlive(2, 0, new Set([0, 1])), null);

// A lobbed ball should land where we aimed.
const b = { x: 800, y: 300, ...lobVelocity(800, 300, 200, 450, 0.8) };
for (let t = 0; t < 0.8 - 1e-9; t += 0.001) stepBall(b, 0.001);
assert.ok(Math.abs(b.x - 200) < 2 && Math.abs(b.y - 450) < 2, `landed at ${b.x},${b.y}`);
console.log('All rule checks passed ✅');
