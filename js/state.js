// Everything the game remembers between visits, saved in the browser (localStorage).
const KEY = 'jackpot-raiders-save';
const fresh = () => ({
  chips: 100, raid: 1, best: 0, lastDaily: '', seen: {},
  army: { attack: 10, shield: 0, maxHp: 100 },
});

function load() {
  try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; }
  catch { return fresh(); } // corrupted save → start fresh instead of crashing
}

export const state = load();
export function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
export function resetSave() { Object.assign(state, fresh()); save(); }
