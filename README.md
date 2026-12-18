# 🪨 Sitolia Showdown

The Indian gully game **Sitolia / Pithu / Lagori** as a web game. 2 teams of 2–5 players share one laptop.

- **Throw:** the attacker drags back and releases (slingshot) to knock down the pile of 7 stones.
- **Rebuild:** the attacker runs around the 3D field (W A S D, Space to jump) and restacks the stones, biggest first, within 45 s…
- **Defend:** …while a defender clicks on the field to throw the ball at them. Hit = out, next teammate continues.
- Rebuilt = +1 point. First to the target score wins. Meme commentary in Hindi 🔊.

**Play locally:** `python3 -m http.server` → http://localhost:8000 · **Test rules:** `node test.js`

## Code map
| File | What it does |
|---|---|
| `js/main.js` | Team setup screen (2–5 players each), start / rematch |
| `js/game.js` | The match logic: throw phase, rebuild phase, inputs, online sync |
| `js/view3d.js` | The 3D world (Three.js): village, animated players, stones, camera |
| `js/net.js` | Online rooms (PeerJS): host runs the game, guests send inputs |
| `js/rules.js` | Pure rules + physics (team validation, ball flight, hit tests, turn order) |
| `js/audio.js` | Synth sound effects + voice lines |
| `js/ui.js`, `js/guides.js` | Screen switching, banners, tutorial |

3D: Three.js; robot character = RobotExpressive by Quaternius (CC0). Art, voice lines and sound effects are original, generated with ElevenLabs (images: gpt-image-2.5, voice: eleven_v4, SFX: text-to-sound v3).
