// Tutorial text for each screen. Shown once automatically, then via the ❓ buttons.
export const GUIDES = {
  base: { title: '🎰 Welcome to Jackpot Raiders!', steps: [
    'A raid has 3 stages: 🏁 Race → 🃏 Card Shark → 👹 Boss.',
    '🏁 Race 3 bots. Better place = more chips.',
    '🃏 Play Higher or Lower to win army upgrades (attack, shield, health).',
    '👹 Fight the Casino Boss: dodge its attacks and hit its weak spot.',
    'Beat the boss → next raid is harder but pays more. Progress is saved.',
    '🎁 Come back every day for a free chip bonus. 🌐 Play co-op online with a friend!',
  ] },
  race: { title: '🏁 The Race', steps: [
    'Pick your racer. You race against the other 3 (bots).',
    'Switch lanes with ↑ ↓ (or W / S, the ▲ ▼ buttons, or your hand up/down in Gesture Mode).',
    'Dodge 🚧 cones — they slow you down. Grab 🪙 coins — 3 coins fill your NITRO meter.',
    'When NITRO is full, press SPACE for a 2-second speed burst (you smash through cones too!).',
    'Prize by place: 1st 80🪙 · 2nd 40🪙 · 3rd 20🪙 · 4th 5🪙.',
  ] },
  cards: { title: '🃏 Card Shark — Higher or Lower', steps: [
    'Deal a card (first run each raid is FREE, then 30🪙).',
    'Guess if the NEXT card is HIGHER (↑) or LOWER (↓). A tie counts as a win. The buttons show your odds!',
    'Each right guess climbs the prize ladder (⚔️ attack, 🛡️ shield, ❤️ health…).',
    'CASH OUT (Enter) to keep everything you reached. One wrong guess = you lose this run’s prizes.',
    'Reach step 5 for the 💎 JACKPOT. Risk it or bank it?',
  ] },
  boss: { title: '👹 Boss Fight — how it works', steps: [
    'You are SIR CLANK (left). The JACKPOT GOLEM is on the right. The floor has 3 zones: LEFT, MIDDLE, RIGHT.',
    'The boss spins its reel: 🍒 smashes 1 zone, 💎 smashes 2 zones, 7️⃣ smashes 1 zone for DOUBLE damage.',
    'Zones marked 💥 INCOMING get smashed when the yellow timer bar runs out. MOVE out! (← → keys, A/D, click a zone, or your hand left/right in Gesture Mode)',
    'Every dodge gives +2🪙.',
    'Press SPACE / Attack to strike. From the ⭐ WEAK SPOT zone you deal ×2 damage and build a 🔥 COMBO.',
    'Round 2 and 3 start at 2/3 and 1/3 boss health — the boss gets faster.',
  ] },
  gesture: { title: '🖐 Gesture Mode', steps: [
    'Allow the camera. Nothing is uploaded — it runs only on your computer.',
    'Sit about an arm’s length away, in good light, and raise one open palm ✋.',
    'The yellow dot in the camera box (bottom-right) is your hand.',
    'BOSS FIGHT: move your hand LEFT / MIDDLE / RIGHT — your fighter follows. The lit zone is your spot.',
    'RACE: move your hand UP / MIDDLE / DOWN to switch lanes.',
    'Keep using SPACE to attack or fire nitro.',
  ] },
  coop: { title: '🌐 Online Co-op', steps: [
    'Player 1 clicks “Host a room” and sends the 4-letter code to a friend.',
    'Player 2 types the code and clicks Join — on any device, anywhere.',
    'You fight a stronger boss together. Each player moves their own troops (YOU and ALLY).',
    'You share one army health bar, so dodge together!',
  ] },
};
