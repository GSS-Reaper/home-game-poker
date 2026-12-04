import { Table } from '../engine/table.js';
import { RNG } from '../engine/cards.js';
import { defaultRoster } from '../ap/cast.js';
import { AP } from '../ap/player.js';
const rng = new RNG(3); const roster = defaultRoster(3);
const all = roster.map(c => new AP(c, { rng: new RNG(rng.int(1e9)), humanName: 'Nobody' }));
const ai = { preflop: 0, flop: 0, turn: 0, river: 0 }; const aiBy = {}; let hands = 0; const pfRaiseSizes = []; let threeBets = 0, opens = 0;
const seats = rng.sample(all, 6); seats.forEach(a => a.startSession());
const t = new Table(seats, { rng, startingStack: 200, listeners: [ev => {
  if (ev.type === 'hand_start') { hands++; t._r = 0; }
  if (ev.type === 'action' && ev.street === 'preflop' && ev.action === 'raise') { t._r++; if (t._r === 1) { opens++; pfRaiseSizes.push(ev.to / 2); } if (t._r === 2) threeBets++; }
  if (ev.type === 'action' && ev.allin) { ai[ev.street]++; const k = ev.street + ':' + ev.action + (ev.toCallBefore ? ':facing' : ''); aiBy[k] = (aiBy[k] || 0) + 1; }
}] });
for (let i = 0; i < 2000; i++) { for (let s = 0; s < 6; s++) if (t.stacks[s] < 100 || t.stacks[s] > 600) t.stacks[s] = 200; t.playHandSync(); }
console.log('allin actions by street', ai, aiBy);
pfRaiseSizes.sort((a, b) => a - b);
console.log('open size bb: p10', pfRaiseSizes[Math.floor(pfRaiseSizes.length * .1)], 'median', pfRaiseSizes[Math.floor(pfRaiseSizes.length / 2)], 'p90', pfRaiseSizes[Math.floor(pfRaiseSizes.length * .9)]);
console.log('opens per hand', (opens / hands).toFixed(2), '3bets per hand', (threeBets / hands).toFixed(3));
console.log('stacks now', t.stacks);
