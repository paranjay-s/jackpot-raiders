// Checks the pure game rules. Run: node test.js
import assert from 'node:assert';
import { validateTeams, canPick, stepBall, lobVelocity, aimVelocity, hitsPile, hitsPlayer, nextAlive, clampToField, FIELD } from './js/rules.js';

const team = (name, n) => ({ name, players: Array.from({ length: n }, (_, i) => 'P' + i) });
assert.equal(validateTeams([team('A', 2), team('B', 5)]), '');
assert.match(validateTeams([team('A', 1), team('B', 2)]), /at least 2/);
assert.match(validateTeams([team('A', 6), team('B', 2)]), /at most 5/);
assert.match(validateTeams([{ name: 'A', players: ['x', ' '] }, team('B', 2)]), /at least 2/); // blank names don't count
assert.ok(canPick(3, 3) && !canPick(4, 3));
assert.equal(nextAlive(3, 0, new Set([1])), 2);
assert.equal(nextAlive(2, 0, new Set([0, 1])), null);
assert.ok(hitsPile({ x: 0.2, y: 0.5, z: 0 }, 7) && !hitsPile({ x: 0.2, y: 1.5, z: 0 }, 7) && !hitsPile({ x: 2, y: 0.5, z: 0 }, 7));
assert.ok(hitsPlayer({ x: 1, y: 1, z: 1 }, { x: 1.2, y: 0, z: 1 }) && !hitsPlayer({ x: 1, y: 2.5, z: 1 }, { x: 1, y: 0, z: 1 }));
assert.ok(aimVelocity(0, 0).vx === 0 && aimVelocity(0, 999).vx === aimVelocity(0, 300).vx); // power is capped
const p = { x: 99, z: -99 }; clampToField(p); assert.deepEqual(p, { x: FIELD.x, z: -FIELD.z });

// A lobbed ball should land where we aimed.
const b = { x: 5, y: 1.3, z: -2, ...lobVelocity({ x: 5, y: 1.3, z: -2 }, { x: -1, y: 0, z: 3 }, 0.9) };
for (let t = 0; t < 0.9 - 1e-9; t += 0.001) stepBall(b, 0.001);
assert.ok(Math.abs(b.x + 1) < 0.05 && Math.abs(b.y) < 0.05 && Math.abs(b.z - 3) < 0.05, `landed at ${b.x},${b.y},${b.z}`);

// A strong straight throw from the throw line can reach the pile.
const t = { x: -9, y: 1.2, z: 0, ...aimVelocity(0, 200) };
let hit = false;
for (let k = 0; k < 3000 && t.y > 0; k++) { stepBall(t, 0.001); if (hitsPile(t, 7)) hit = true; }
assert.ok(hit, 'a 200px pull should hit the pile');
console.log('All rule checks passed ✅');
