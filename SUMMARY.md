# SUMMARY: read this first in any new session

## Deadline 18 Dec 10:00 PM IST · Live: https://jackpot-raiders.vercel.app · Repo: github.com/paranjay-s/jackpot-raiders (push = auto deploy)
Rules: official_docs/ (solo, public repo + regular commits, live URL, PPT, desktop browser, original, bug-free).

## Game (pivoted at 18:00 from "Jackpot Raiders" to Sitolia Showdown)
Online-only multiplayer Sitolia/Pithu: 2 teams × 2–5 players, each on their own device (PeerJS room code). Throw (hold THROW, power bar) → pile breaks → rebuild while a defender throws the ball. Hit = out, next teammate. Rebuilt = +1 point. All miss / all out / 45 s time-up = side change. First to 3/5/7 wins. Same-device mode removed on 18 Dec.

## Done ✅
- Setup, match, winner screens; tutorial; Hindi meme voice lines (start/hit/miss/out/sitolia/win) + crash/cheer SFX + synth sfx; mute
- Memes from Google India 2026 list: "Grout bhar denge", "6 7", Nihilist penguin, plus Moye moye / Bahut hard
- node test.js passes; headless Chromium: full hit → out → rebuild → +1 point, 0 errors

- Online rooms (js/net.js PeerJS star; host runs sim + sends state 25 Hz, guests send inputs; host validates sender owns the role; host substitutes for disconnected players). 4-browser test passed: lobby, teams, throw, guest defender OUT, sync

- FULL 3D (19:45): rules in metres (x,z ground, y up); free movement on the field (runner WASD+Space, defender arrows; online either); throw = drag down/sideways; defender clicks ground (raycast). view3d.js: Three.js via importmap CDN, village of boxes/trees, shadows, CC0 RobotExpressive.glb (Quaternius) animated + team-tinted, name tags, chase camera. Local + 4-player online tests pass.
- NOT using code from other Lagori games: rules forbid reuse of pre-built projects

- 19:50: all players shown (waiting attackers behind throw line, OUT ones sit, defenders at DEF_SPOTS); numbered stones + 'next: stone #N'; field 24×14 m for 5v5; on-screen D-pad/Jump/Throw (auto on touch, 🎮 toggle on desktop); mobile responsive CSS. Desktop 5v5 + iPhone-13 emulation tests pass.

## To do ⏳
- [ ] Human playtest in Safari (balance: throw power ×6, defender lob 0.85 s, cooldown 1.1 s, rebuild 45 s)
- (old) 3D view (js/view3d.js, Three.js CDN, lazy): renders the same 2D game state in 3D (stones = cylinders, chars = cut-outs, shadows, follow camera); defender click raycast to ground; 2D/3D toggle; auto-fallback to 2D if 3D fails
- [ ] PPT (must be ready tonight)

## Not doing ❌
C#/Unity · Three.js · deleting git history (rules need it)
