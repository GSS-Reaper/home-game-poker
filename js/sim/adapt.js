// Does the table adapt to a human who over-bluffs with big bets? (and to one who is timid)
import { Table } from '../engine/table.js';
import { RNG, evaluate, category } from '../engine/cards.js';
import { defaultRoster } from '../ap/cast.js';
import { AP } from '../ap/player.js';
import { preflopPct } from '../ap/perception.js';
class Proxy {
  constructor(style, rng) { this.name = 'You'; this.style = style; this.rng = rng; }
  decide(v) {
    const pf = v.street === 'preflop';
    if (pf) { const p = preflopPct(v.hole); if (p > .55 || v.toCall === 0) return v.toCall ? { kind: 'call' } : { kind: 'check' }; return { kind: v.toCall <= v.bb ? 'call' : 'fold' }; }
    const cat = category(evaluate([...v.hole, ...v.board]));
    if (this.style === 'bluffer') {
      if (v.toCall === 0) return { kind: 'raise', to: Math.round(v.pot * (this.rng.next() < .5 ? 1 : .8)) };
      return cat >= 1 ? { kind: 'call' } : { kind: 'fold' };
    }
    // timid: folds to any bet without two pair, never bluffs
    if (v.toCall > 0) return cat >= 2 ? { kind: 'call' } : { kind: 'fold' };
    return cat >= 2 ? { kind: 'raise', to: Math.round(v.pot * .5) } : { kind: 'check' };
  }
  showVoluntarily(v, reason) { return this.style === 'bluffer' && reason === 'won_uncontested' && this.rng.next() < .3; }
}
for (const control of [false, true]) for (const style of ['bluffer', 'timid']) {
  const rng = new RNG(11); const aps = defaultRoster(11).slice(0, 5).map(c => new AP(c, { rng: new RNG(rng.int(1e9)) }));
  const you = new Proxy(style, rng);
  aps.forEach(a => { a.startSession(); if (control) { a.attends = () => false; a.onHandEnd = function (ev) { this.affect.handEnd(0, true); }; } });
  const t = new Table([you, ...aps], { rng, startingStack: 200 });
  const win = [];
  let block = { facing: 0, fold: 0, betsInto: 0, betsWhenYouCheck: 0, youChecked: 0 };
  let youCheckedStreet = null;
  t.listeners.push(ev => {
    if (ev.type === 'board') youCheckedStreet = null;
    if (ev.type !== 'action' || ev.street === 'preflop') return;
    if (ev.seat === 0 && ev.action === 'check') { youCheckedStreet = ev.street; }
    if (ev.seat !== 0 && ev.toCallBefore > 0 && t.history.some(e => e.type === 'action' && e.street === ev.street && e.seat === 0 && (e.action === 'bet' || e.action === 'raise'))) { block.facing++; if (ev.action === 'fold') block.fold++; }
    if (ev.seat !== 0 && youCheckedStreet === ev.street && ev.toCallBefore === 0) { block.youChecked++; if (ev.action === 'bet') block.betsWhenYouCheck++; }
  });
  for (let i = 1; i <= 1200; i++) {
    for (let s = 0; s < 6; s++) if (t.stacks[s] < 100 || t.stacks[s] > 600) t.stacks[s] = 200;
    t.playHandSync();
    if (i % 300 === 0) { win.push(`${i}: fold-to-you ${(100 * block.fold / block.facing).toFixed(0)}% (n=${block.facing}), bet-when-you-check ${(100 * block.betsWhenYouCheck / block.youChecked).toFixed(0)}%`); block = { facing: 0, fold: 0, betsInto: 0, betsWhenYouCheck: 0, youChecked: 0 }; }
  }
  console.log(`== human proxy: ${style}${control ? ' (CONTROL: no learning)' : ''}`); win.forEach(w => console.log('  ' + w));
  if (!control) for (const a of aps) { const o = a.opinionOf('You'); console.log(`  ${a.name.padEnd(7)} ${o.label.padEnd(20)} reads=[${o.reads.join('; ')}] grudge=${o.grudge} feelings=[${o.feelings.join('; ')}]`); }
}
