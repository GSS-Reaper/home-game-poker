import { Table } from '../engine/table.js';
import { RNG } from '../engine/cards.js';
import { defaultRoster } from '../ap/cast.js';
import { AP } from '../ap/player.js';
const rng = new RNG(4); const all = defaultRoster(4).map(c => new AP(c, { rng: new RNG(rng.int(1e9)) }));
const seats = rng.sample(all, 6); seats.forEach(a => a.startSession());
const st = {}; let cur;
const byCls = {};
seats.forEach(a => { const d0 = a.decide.bind(a); a.decide = v => { const d = d0(v); if (v.street !== 'preflop') { const k = `${v.street}:${v.toCall ? 'facing' : 'open'}:${d.cls}`; (byCls[k] ??= {})[d.kind] = (byCls[k][d.kind] || 0) + 1; } return d; }; });
const t = new Table(seats, { rng, startingStack: 200, listeners: [ev => {
  if (ev.type === 'hand_start') cur = {};
  if (ev.type === 'action' && ev.street !== 'preflop') { const k = ev.street; (st[k] ??= { streets: new Set(), bet: new Set() }); st[k].streets.add(ev.hand); if (ev.action === 'bet') st[k].bet.add(ev.hand); }
}] });
for (let i = 0; i < 3000; i++) { for (let s = 0; s < 6; s++) if (t.stacks[s] < 100 || t.stacks[s] > 600) t.stacks[s] = 200; t.playHandSync(); }
for (const [k, v] of Object.entries(st)) console.log(k, 'streets with a bet', (100 * v.bet.size / v.streets.size).toFixed(0) + '%');
for (const k of Object.keys(byCls).sort()) { const o = byCls[k], n = Object.values(o).reduce((a, b) => a + b, 0); console.log(k.padEnd(24), n, Object.entries(o).map(([a, b]) => `${a} ${(100 * b / n).toFixed(0)}%`).join(' ')); }
