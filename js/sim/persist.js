// Memory across sessions: play, save to JSON (as the app does), reload, and check what's remembered.
import { Table } from '../engine/table.js';
import { RNG, evaluate, category } from '../engine/cards.js';
import { defaultRoster } from '../ap/cast.js';
import { AP } from '../ap/player.js';
import { preflopPct } from '../ap/perception.js';
class Bluffer { constructor(rng) { this.name = 'You'; this.rng = rng; }
  decide(v) { if (v.street === 'preflop') return preflopPct(v.hole) > .5 ? { kind: 'call' } : { kind: v.toCall ? 'fold' : 'check' };
    if (v.toCall === 0) return { kind: 'raise', to: Math.round(v.pot) }; return category(evaluate([...v.hole, ...v.board])) >= 1 ? { kind: 'call' } : { kind: 'fold' }; }
  showVoluntarily(v, r) { return r === 'won_uncontested' && this.rng.next() < .5; } }
const rng = new RNG(5); let aps = defaultRoster(5).slice(0, 5).map(c => new AP(c, { rng: new RNG(rng.int(1e9)) }));
for (let session = 1; session <= 3; session++) {
  aps.forEach(a => a.startSession(session === 1 ? 24 : 48));
  const t = new Table([new Bluffer(rng), ...aps], { rng, startingStack: 200 });
  for (let i = 0; i < 120; i++) { for (let s = 0; s < 6; s++) if (t.stacks[s] < 100) t.stacks[s] = 200; t.playHandSync(); }
  aps.forEach(a => a.endSession());
  const saved = aps.map(a => JSON.stringify(a.toJSON()));
  console.log(`session ${session}: saved sizes ${saved.map(x => (x.length / 1024).toFixed(0) + 'KB').join(' ')}`);
  aps = saved.map(j => AP.from(JSON.parse(j), { rng: new RNG(rng.int(1e9)) }));   // app closed and reopened
  aps.forEach(a => a.startSession(48));
  for (const a of aps) {
    const o = a.opinionOf('You'), g = a.greet(0);
    console.log(`  ${a.name.padEnd(6)} read="${o.label}" reads=[${o.reads.join('; ')}] grudge=${o.grudge} games=${a.relations['You']?.sessions} memories=${o.memories.map(m => m.kind).join(',')} greet="${g?.text ?? ''}"`);
  }
  aps.forEach(a => a.endSession = a.endSession);
}
