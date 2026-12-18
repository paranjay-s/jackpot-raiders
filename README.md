# 🪨 Sitolia Showdown

![5 devices playing in one room](assets/demo.gif)

**The Indian gully game Sitolia (Pithu / Lagori / Seven Stones), online in 3D.** 2 teams of 2–5 players, each on their own phone or computer. No install, no sign-up: one link, one room code.

| ▶ **Play now** | 🎞️ **Pitch deck** | 🎬 **Demo video** |
|---|---|---|
| **https://jackpot-raiders.vercel.app** | [Interactive deck](https://claude.ai/artifact/RXuc84UqoSADnhnfusEijG) · [same deck on Vercel](https://jackpot-raiders.vercel.app/deck/) | [▶ Watch: 5 devices, one room](https://jackpot-raiders.vercel.app/assets/demo.mp4) |

*Built solo by **Paranjay Sharma** for **BUILD YOUR SAGA** (AWS Student Builder Group, IIPS DAVV), Dec 2026.*

*One room, 5 players, recorded at the same time. Top: Chromium desktop (host) · Chromium (Brave/Edge engine) · Safari engine (WebKit). Bottom: iPhone 13 · Android Pixel 7, both sideways. Automated browsers on one Mac, not real phones.*

## Screenshots

| Home: create or join | Lobby: pick a team | Your throw: hold, watch the power bar |
|---|---|---|
| ![home](assets/screens/1-home.jpg) | ![lobby](assets/screens/2-lobby.jpg) | ![throw](assets/screens/4-throw.jpg) |
| **Others see whose turn it is** | **Rebuild while a defender attacks** | **Phones: touch buttons, full screen** |
| ![waiting](assets/screens/5-hit.jpg) | ![rebuild](assets/screens/6-rebuild.jpg) | ![phone](assets/screens/8-android.jpg) |

## How to play
1. **One player creates a room.** Open https://jackpot-raiders.vercel.app, type your name, tap **Create room**. You get a 4-letter code.
2. **Friends join.** They open the same link on their own phone or laptop, type the code, tap **Join**.
3. Everyone picks **Join Red** or **Join Blue** (2–5 per team). The host picks the target score (3/5/7) and taps **START MATCH**.
4. On phones, tap **⛶ Full screen** and turn the phone sideways.

**The yellow box on top of the field always tells YOU what to do right now.**

| Step | Who | What to do |
|---|---|---|
| 🎯 Throw | the attacker whose turn it is | Hold **🎯 THROW** (or Space). The power bar swings; release when it's right. ◀ ▶ aims. Dots show the path. Knock down the 7 stones. |
| 🧱 Rebuild | the same attacker | Run with arrows / W A S D (Space jumps). Walk to stone **#1** (biggest), then to the circle; then #2… all 7 within 45 s = **+1 point**. |
| 🛡️ Defend | one defender | Run with the arrows, tap **🎯 THROW** (or click the ground) to hit the runner. Hit = OUT, the next teammate continues. |

Missed all throws, everyone out, or time up? Sides swap. First team to the target score wins.

## How it was made
- **No game server.** Vercel only serves static files. The host's browser runs the rules and physics and sends the game state ~25×/s to the others over **WebRTC** (PeerJS). Guests send only their button presses; the host checks each comes from the player who owns that role.
- **3D** with Three.js: a village scene, animated robot players (Quaternius, CC0), numbered stones, a camera that follows you.
- **Plain JavaScript modules, no build step**: ~1,270 lines, small enough to read in one sitting. Rules are pure functions with 14 automated checks (`node test.js`).
- **Art, Hindi voice lines and sound effects** generated with ElevenLabs; extra sound effects synthesised live with Web Audio.
- **Tested** by driving 5 browsers at once with Playwright (Chromium, WebKit/Safari, iPhone 13 and Pixel 7 emulation) in one room; that run is the video above.
- Built with an AI coding assistant (Claude Code), one feature and one commit at a time.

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
