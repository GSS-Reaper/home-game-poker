import { Table } from '../engine/table.js';
import { RNG } from '../engine/cards.js';
import { defaultRoster } from '../ap/cast.js';
import { AP } from '../ap/player.js';
const rng = new RNG(4); const all = defaultRoster(4).map(c => new AP(c, { rng: new RNG(rng.int(1e9)) }));
const seats = rng.sample(all, 6); seats.forEach(a => a.startSession());
const by = {}; let n = 0;
seats.forEach(a => { const d0 = a.decide.bind(a); a.decide = v => { const d = d0(v);
  const allin = (d.kind === 'raise' && d.to >= v.maxTo) || (d.kind === 'call' && v.toCall >= v.stacks[v.seat]);
  if (allin && v.street !== 'preflop') { const k = `${d.kind}:${d.cls}`; by[k] = (by[k] || 0) + 1; n++; } return d; }; });
const t = new Table(seats, { rng, startingStack: 200 });
for (let i = 0; i < 3000; i++) { for (let s = 0; s < 6; s++) if (t.stacks[s] < 100 || t.stacks[s] > 600) t.stacks[s] = 200; t.playHandSync(); }
console.log(n, Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / n).toFixed(0)}%`).join(', '));
