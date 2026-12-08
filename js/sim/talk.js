// Prints everything said at the table over several nights against a human proxy, per talk level.
// Usage: node talk.js [level] [nights]
import { Table } from '../engine/table.js';
import { RNG, evaluate, category } from '../engine/cards.js';
import { defaultRoster } from '../ap/cast.js';
import { AP } from '../ap/player.js';
import { Director } from '../ap/expression.js';
import { preflopPct } from '../ap/perception.js';
const level = process.argv[2] ?? 'quiet', nights = +(process.argv[3] ?? 3);
class Proxy {   // a loose, stab-happy human
  constructor(rng) { this.name = 'You'; this.rng = rng; }
  decide(v) {
    if (v.street === 'preflop') { const p = preflopPct(v.hole); if (p > .4 || v.toCall === 0) return v.toCall ? { kind: 'call' } : { kind: 'check' }; return { kind: v.toCall <= v.bb ? 'call' : 'fold' }; }
    const cat = category(evaluate([...v.hole, ...v.board]));
    if (v.toCall === 0) return this.rng.next() < .6 ? { kind: 'raise', to: Math.round(v.pot * .7) } : { kind: 'check' };
    return cat >= 1 || this.rng.next() < .2 ? { kind: 'call' } : { kind: 'fold' };
  }
  showVoluntarily(v, reason) { return reason === 'won_uncontested' && this.rng.next() < .3; }
}
const rng = new RNG(5);
const R = defaultRoster(5); const chars = R.filter(c => !['Duke', 'Lena'].includes(c.name)).slice(0, 3);
const all = [...R.filter(c => c.name === 'Duke' || c.name === 'Lena'), ...chars]; console.log('table:', all.map(c => c.name).join(', '));
let saved = null; let lines = 0, hands = 0;
for (let n = 0; n < nights; n++) {
  const d = new Director(level); d.cash = true; d.bb = 20; d.fmt = c => `$${(c / 100).toFixed(2)}`;
  const aps = all.map((c, i) => saved ? AP.from(saved[i], { rng: new RNG(rng.int(1e9)), director: d, humanName: 'You' }) : new AP(c, { rng: new RNG(rng.int(1e9)), director: d, humanName: 'You' }));
  aps.forEach(a => a.startSession(24));
  const t = new Table([new Proxy(rng), ...aps], { rng, startingStack: 2000, sb: 10, bb: 20 });
  t.listeners.push(ev => { if (ev.type === 'hand_start') d.newHand(ev.hand); if ((ev.type === 'chat' || ev.type === 'action') && ev.chat) { lines++; console.log(`  [night ${n + 1} hand ${ev.hand}] ${t.players[ev.seat].name}: ${ev.chat}`); } });
  console.log(`== night ${n + 1}`);
  for (const a of aps) { const g = a.greet(0); if (g) { lines++; console.log(`  [night ${n + 1} greet] ${a.name}: ${g.text}`); } }
  for (let i = 0; i < 70; i++) { for (let s = 0; s < 6; s++) if (t.stacks[s] < 600) t.stacks[s] = 2000; t.playHandSync(); hands++; }
  aps.forEach(a => a.endSession()); saved = aps.map(a => JSON.parse(JSON.stringify(a.toJSON())));
}
console.log(`level ${level}: ${lines} lines in ${hands} hands = ${(lines / hands).toFixed(2)} per hand`);
