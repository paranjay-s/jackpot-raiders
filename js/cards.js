// Card Shark (Higher or Lower): guess if the next card is higher or lower than yours.
// Every right guess climbs the prize ladder. CASH OUT to keep the prizes — one wrong guess loses them all.
// The odds are shown, so it's a real decision: risk it or bank it?
import { state, save } from './state.js';
import { $, show, onKeys, renderHud, banner, guide, animate } from './ui.js';
import { LADDER, EXTRA_RUN_COST, cardWins, hiChance, loChance } from './rules.js';
import { sfx } from './audio.js';

const NAMES = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['♠', '♥', '♦', '♣'];
const draw = () => ({ rank: 1 + Math.floor(Math.random() * 13), suit: SUITS[Math.floor(Math.random() * 4)] });

export function startCards(next) {
  show('cards');
  guide('cards');
  let card = null, streak = 0, playing = false, freeRun = true;

  $('cards-next').onclick = () => { if (playing) cashOut(); next(); };
  $('hi').onclick = () => guess('hi');
  $('lo').onclick = () => guess('lo');
  $('cash').onclick = cashOut;
  $('deal').onclick = deal;
  onKeys(k => {
    if (k === 'ArrowUp') guess('hi');
    else if (k === 'ArrowDown') guess('lo');
    else if (k === 'Enter') (playing ? cashOut() : deal());
    else return false;
    return true;
  });
  refresh('Deal a card to start. First run is FREE!');

  function deal() {
    if (playing) return;
    if (!freeRun) {
      if (state.chips < EXTRA_RUN_COST) return refresh('Not enough chips for another run — go fight!');
      state.chips -= EXTRA_RUN_COST;
      renderHud();
    }
    freeRun = false;
    playing = true;
    streak = 0;
    card = draw();
    showCard($('card-now'), card);
    $('card-next').className = 'pcard back';
    $('card-next').textContent = '?';
    sfx.flip();
    refresh('Will the next card be HIGHER or LOWER?');
  }

  function guess(g) {
    if (!playing) return;
    const nxt = draw();
    showCard($('card-next'), nxt);
    sfx.flip();
    if (cardWins(g, card.rank, nxt.rank)) {
      streak += 1;
      sfx.coin();
      if (streak === LADDER.length) { banner('💎 JACKPOT!'); return cashOut(); }
      card = nxt;
      setTimeout(() => { if (playing) { showCard($('card-now'), card); $('card-next').className = 'pcard back'; $('card-next').textContent = '?'; refresh('✅ Correct! Keep going or CASH OUT?'); } }, 700);
      refresh('✅ Correct!');
    } else {
      playing = false;
      streak = 0;
      sfx.lose();
      animate($('cards'), 'hurt');
      refresh('❌ Wrong! You lost this run’s prizes.');
    }
  }

  function cashOut() {
    if (!playing) return;
    playing = false;
    LADDER.slice(0, streak).forEach(p => p.apply(state));
    save();
    renderHud();
    if (streak) { sfx.win(); banner(`💰 +${streak} prize${streak > 1 ? 's' : ''}!`); }
    refresh(streak ? `Banked: ${LADDER.slice(0, streak).map(p => p.label).join(', ')}` : 'Nothing to bank.');
    streak = 0;
  }

  function refresh(msg) {
    $('cards-msg').textContent = msg;
    $('ladder').innerHTML = LADDER.map((p, i) =>
      `<li class="${i < streak ? 'got' : ''} ${i === streak && playing ? 'nextp' : ''}">${i + 1}. ${p.label}</li>`).reverse().join('');
    $('hi').disabled = $('lo').disabled = $('cash').disabled = !playing;
    $('deal').hidden = playing;
    $('deal').textContent = freeRun ? '🃏 Deal (FREE)' : `🃏 New run (${EXTRA_RUN_COST}🪙)`;
    $('hi').textContent = `▲ Higher ${playing ? Math.round(hiChance(card.rank) * 100) + '%' : ''}`;
    $('lo').textContent = `▼ Lower ${playing ? Math.round(loChance(card.rank) * 100) + '%' : ''}`;
  }
}

function showCard(el, c) {
  el.className = 'pcard flip' + (c.suit === '♥' || c.suit === '♦' ? ' redsuit' : '');
  el.innerHTML = `<b>${NAMES[c.rank]}</b><span>${c.suit}</span>`;
}
