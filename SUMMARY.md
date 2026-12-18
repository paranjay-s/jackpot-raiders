# SUMMARY: read this first in any new session

## Game
Jackpot Raiders. A raid is Race (bet + timing boost) → Roulette (stop-timing upgrades) → Boss (3 lanes, dodge red, ⭐ = 2× damage, 3 phases). Progress is saved in localStorage. Optional webcam gesture mode (MediaPipe) moves the troops.

## Stack / rules
Plain HTML/CSS/JS ES modules, no build, no framework. Pure math lives in js/rules.js and is tested by test.js. Each screen file exports start<Screen>(next). Keep it simple so it's easy to explain.

## Deadline: 18 Dec 10:00 PM IST. Live: https://jackpot-raiders.vercel.app · Repo: github.com/paranjay-s/jackpot-raiders (push = auto deploy)

## Done ✅
- v2 (17:45): tutorials (js/guides.js, ❓ buttons), 3D race w/ countdown/ranks/surges, circular roulette, clear boss UI (INCOMING/WEAK SPOT tags, strike timer, YOU/ALLY, click lanes, phases, combo, dodge chips), daily bonus, gesture zones+hand dot, online co-op (js/net.js, PeerJS; host runs boss, guest sends moves)
- v3: original AI art in assets/ (ElevenLabs gpt-image-2.5, white bg removed with PIL): boss, soldier, 4 racers, arena bg. Picks: boss2 soldier1 turtle2 rabbit1 fox3 pig2 arena1
- v4: race = canvas driving vs 3 bots (js/race.js; cones/coins/nitro, prize by place); roulette replaced by Card Shark higher/lower (js/cards.js); fighting-game-style side-view boss arena; Web Audio sfx+music (js/audio.js) + mute; gesture: hand x→boss zone, hand y→race lane
- Headless test: solo raid + 2-browser co-op both pass, 0 errors
- All screens + flow, save/load, cartoon UI
- Gesture mode (hand x → lane), optional, with an error fallback
- test.js passes (node test.js)

## To do ⏳
- [ ] Play-test in a browser + balance numbers (boss HP, damage)
- [ ] Test gesture mode on the demo laptop / lighting
- [ ] Real Safari + real webcam + co-op across two devices/networks
- [ ] Sounds, polish, PPT

## Not doing ❌
C#/Unity rewrite (no time, can't explain) · Three.js · Real money · real-time frame-sync multiplayer · base-building map · copied Clash of Clans art

## Failed / known issues
- Headless Chromium full-raid test: passes, 0 console errors (17:10)
- Rules read (official_docs/): deadline 18 Dec 10 PM, public repo + regular commits, live URL, PPT, desktop browser, solo
