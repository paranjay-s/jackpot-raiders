# SUMMARY: read this first in any new session

## Game
Jackpot Raiders. A raid is Race (bet + timing boost) → Roulette (stop-timing upgrades) → Boss (3 lanes, dodge red, ⭐ = 2× damage, 3 phases). Progress is saved in localStorage. Optional webcam gesture mode (MediaPipe) moves the troops.

## Stack / rules
Plain HTML/CSS/JS ES modules, no build, no framework. Pure math lives in js/rules.js and is tested by test.js. Each screen file exports start<Screen>(next). Keep it simple so it's easy to explain.

## Done ✅
- All screens + flow, save/load, cartoon UI
- Gesture mode (hand x → lane), optional, with an error fallback
- test.js passes (node test.js)

## To do ⏳
- [ ] Play-test in a browser + balance numbers (boss HP, damage)
- [ ] Test gesture mode on the demo laptop / lighting
- [ ] Push to GitHub, deploy to Vercel
- [ ] Online 2-player co-op via PeerJS room code (step 2)
- [ ] Sounds, polish, PPT

## Not doing ❌
Real money · real-time frame-sync multiplayer · base-building map · copied Clash of Clans art

## Failed / known issues
- Headless Chromium full-raid test: passes, 0 console errors (17:10)
- Rules read (official_docs/): deadline 18 Dec 10 PM, public repo + regular commits, live URL, PPT, desktop browser, solo
