// Rules check: thousands of hands of random (often silly) play, with every payout compared to a separate calculation.
// Usage: node js/sim/fuzz.js [hands] [seed]      prints problems found; exits 1 if there are any.
import { Table } from '../engine/table.js';
import { RNG, evaluate } from '../engine/cards.js';
const HANDS = +(process.argv[2] || 60000), seed = +(process.argv[3] || 1), rng = new RNG(seed), bad = {};
const problem = (k, x) => { (bad[k] ??= { n: 0, eg: x }).n++; };
class Rand {
  constructor(name) { this.name = name; }
  decide(v) {
    const x = rng.next();
    if (v.toCall === 0) return x < .55 ? { kind: 'check' } : { kind: 'raise', to: this.size(v) };
    return x < .3 ? { kind: 'fold' } : x < .72 ? { kind: 'call' } : { kind: 'raise', to: this.size(v) };
  }
  size(v) { const x = rng.next(); return x < .02 ? NaN : x < .04 ? -5 : x < .06 ? 1e9 : x < .25 ? v.maxTo : x < .5 ? v.minRaiseTo : v.minRaiseTo + rng.next() * v.pot; }
  showVoluntarily() { return rng.next() < .3; }
}
/** what each seat should get back, one layer of chips at a time */
function expected(contrib, alive, val, dead) {
  const out = contrib.map(() => 0); let prev = 0, extra = dead;
  for (const lvl of [...new Set(contrib.filter(x => x > 0))].sort((a, b) => a - b)) {
    let pot = 0; for (const c of contrib) pot += Math.max(0, Math.min(c, lvl) - prev);
    prev = lvl;
    let can = alive.filter(s => contrib[s] >= lvl); if (!can.length) can = alive;
    const lone = contrib.filter(c => c >= lvl).length === 1;
    if (!lone) { pot += extra; extra = 0; }
    const top = Math.max(...can.map(s => val[s])), w = can.filter(s => val[s] === top);
    for (const s of w) out[s] += pot / w.length;
  }
  if (extra) { const top = Math.max(...alive.map(s => val[s])), w = alive.filter(s => val[s] === top); out[w[0]] += extra; }
  return out;
}
let hands = 0;
while (hands < HANDS) {
  const n = 2 + rng.int(5), bb = [2, 20, 50, 100][rng.int(4)], sb = bb / 2;
  const t = new Table(Array.from({ length: n }, (_, i) => new Rand('P' + i)), { rng: new RNG(rng.int(2 ** 31)), sb, bb, stacks: Array.from({ length: n }, () => 1 + rng.int(bb * [2, 10, 60][rng.int(3)])), sevenDeuce: { on: rng.chance(.3), bbs: 3 } });
  let H = null; t.listeners.push(e => H.push(e));
  for (let k = 0; k < 40 && t.stacks.filter(x => x > 0).length > 1; k++) {
    if (rng.chance(.1)) { const s = rng.int(n); if (t.stacks[s] > bb) t.payRabbit(s, bb); }
    H = []; const start = t.stacks.slice(), dead = t.dead, total = start.reduce((a, b) => a + b, 0) + dead;
    try { t.playHandSync(); } catch (e) { problem('crash: ' + e.message, e.stack); break; }
    hands++;
    if (t.stacks.some(x => !Number.isInteger(x) || x < 0)) { problem('a stack that is not a whole number', JSON.stringify([start, t.stacks])); break; }
    if (t.stacks.reduce((a, b) => a + b, 0) + t.dead !== total) problem('chips appeared or vanished', JSON.stringify([start, t.stacks]));
    // payouts
    const alive = t.inHand(), bonus = t.stacks.map(() => 0); for (const e of H) if (e.type === 'bonus') { bonus[e.seat] += e.amount; for (const [s, a] of Object.entries(e.from)) bonus[s] -= a; }
    if (alive.length > 1) {
      const val = {}; for (const s of alive) val[s] = evaluate([...t.hole[s], ...t.board]);
      const exp = expected(t.contrib, alive, val, dead);
      for (let s = 0; s < n; s++) if (Math.abs(start[s] - t.contrib[s] + exp[s] + bonus[s] - t.stacks[s]) > 2) problem('wrong payout', JSON.stringify({ start, contrib: t.contrib, exp, got: t.stacks }));
    }
    // the betting itself
    const put = Array(n).fill(0), acted = {}; let cur = 0, full = bb, st = 'preflop'; const allin = new Set(), fold = new Set();
    for (const e of H) {
      if (e.type === 'board') { put.fill(0); cur = 0; full = bb; st = e.street; for (const k in acted) delete acted[k]; }
      if (e.type === 'blind') { put[e.seat] = e.to; cur = Math.max(cur, e.to); if (!e.stack) allin.add(e.seat); }
      if (e.type !== 'action') continue;
      const s = e.seat, active = [...Array(n).keys()].filter(x => start[x] > 0 && !fold.has(x) && !allin.has(x) && x !== s);
      const price = st === 'preflop' && active.length ? Math.max(cur, bb) : cur;      // you owe the full big blind even if the player posting it was short
      if (e.action === 'call' && !e.allin && e.to !== price) problem('called for the wrong amount', JSON.stringify({ to: e.to, price, bb }));
      if (e.action === 'check' && put[s] < price && !allin.has(s)) problem('checked while owing chips', JSON.stringify({ put: put[s], price }));
      if (e.action === 'raise' || e.action === 'bet') {
        const by = e.to - price;
        if (by < full && !e.allin) problem('raise below the minimum', JSON.stringify({ by, full }));
        if (acted[s] != null && price - acted[s] < full) problem('re-raised after a short all-in (not allowed)', JSON.stringify({ st, price, actedAt: acted[s], full }));
        if (by >= full) full = by; cur = Math.max(price, e.to);
      }
      put[s] = e.to; if (e.action === 'call') cur = Math.max(cur, e.to); acted[s] = Math.max(cur, price); if (e.action === 'fold') fold.add(s); if (e.allin) allin.add(s);
    }
  }
}
console.log(`${hands} hands checked.`, Object.keys(bad).length ? '' : 'No problems.');
for (const [k, v] of Object.entries(bad)) console.log(`  ${k}: ${v.n}×   e.g. ${String(v.eg).slice(0, 260)}`);
if (Object.keys(bad).length) process.exit(1);
