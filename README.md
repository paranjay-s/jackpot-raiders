# 🪨 Sitolia Showdown

The Indian gully game **Sitolia / Pithu / Lagori** as an online 3D web game. 2 teams of 2–5 players, **each player on their own phone or computer**.

### ▶ Play now: https://jackpot-raiders.vercel.app

![5 devices playing in one room](assets/demo.gif)

*One room, 5 players, recorded at the same time. Top: Chromium desktop (host) · Chromium (the engine Brave and Edge use) · Safari engine (WebKit). Bottom: iPhone 13 (WebKit, landscape) · Android Pixel 7 (Chrome, landscape). [Full video (mp4)](assets/demo.mp4). These were automated browsers on one Mac, not real phones.*

## How to play
1. **One player creates a room.** Open the link, type your name, tap **Create room**. You get a 4-letter code.
2. **Friends join.** They open the same link on their own phone or laptop, type the code, tap **Join**.
3. Everyone picks **Join Red** or **Join Blue** (2–5 per team). The host picks the target score and taps **START MATCH**.
4. On phones, tap **⛶ Full screen** and turn the phone sideways.

**The big yellow box on top of the field always tells YOU what to do right now.**

| Step | Who | What to do |
|---|---|---|
| 🎯 Throw | the attacker whose turn it is | Hold **🎯 THROW** (or Space). The power bar swings; release when it's right. ◀ ▶ aims. Dots show where the ball goes. Knock down the 7 stones. |
| 🧱 Rebuild | the same attacker | Run with the arrows / W A S D (Space jumps). Walk to stone **#1** (biggest), then to the circle; then #2… all 7 within 45 s = **+1 point**. |
| 🛡️ Defend | one defender | Run with the arrows, tap **🎯 THROW** (or click the ground) to hit the runner. Hit = OUT, the next teammate continues. |

Missed all throws, or everyone is out? The sides swap. The first team to reach the target score wins.

**Run it yourself:** `python3 -m http.server` → http://localhost:8000 · **Test the rules:** `node test.js`

## Code map
| File | What it does |
|---|---|
| `js/main.js` | Online room: create / join, pick team, start / rematch, touch buttons, full screen |
| `js/game.js` | The match logic: throw phase, rebuild phase, inputs, online sync |
| `js/view3d.js` | The 3D world (Three.js): village, animated players, stones, camera |
| `js/net.js` | Online rooms (PeerJS): host runs the game, guests send inputs |
| `js/rules.js` | Pure rules + physics (team validation, ball flight, hit tests, turn order) |
| `js/audio.js` | Synth sound effects + voice lines |
| `js/ui.js`, `js/guides.js` | Screen switching, banners, tutorial |

3D: Three.js; robot character = RobotExpressive by Quaternius (CC0). Art, voice lines and sound effects are original, generated with ElevenLabs (images: gpt-image-2.5, voice: eleven_v4, SFX: text-to-sound v3).
