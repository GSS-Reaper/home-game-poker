// How long do 6-player tournaments last, and how do players behave near the money?
import { Table } from '../engine/table.js';
import { RNG } from '../engine/cards.js';
import { defaultRoster } from '../ap/cast.js';
import { AP } from '../ap/player.js';
const BL = [[10, 20], [15, 30], [25, 50], [50, 100], [75, 150], [100, 200], [150, 300], [200, 400], [300, 600], [400, 800], [600, 1200], [1000, 2000], [1500, 3000], [2000, 4000]];
const rng = new RNG(+(process.argv[2] || 1)); const roster = defaultRoster(7);
const lens = [], bustAt = []; let bubbleAllins = 0, bubbleHands = 0, earlyAllins = 0, earlyHands = 0;
for (let t = 0; t < 40; t++) {
  const aps = rng.sample(roster, 6).map(c => new AP(c, { rng: new RNG(rng.int(1e9)) }));
  aps.forEach(a => { a.startSession(); a.tourney = { paid: 2 }; });
  const table = new Table(aps, { rng: new RNG(rng.int(1e9)), stacks: aps.map(() => 1500), sb: 10, bb: 20 });
  let h = 0, allin = false;
  table.listeners.push(ev => { if (ev.type === 'action' && ev.allin) allin = true; });
  while (table.stacks.filter(s => s > 0).length > 1 && h < 400) {
    const lvl = Math.min(BL.length - 1, Math.floor(h / 10)); table.setBlinds(BL[lvl][0], BL[lvl][1], 0);
    const alive = table.stacks.filter(s => s > 0).length; allin = false;
    table.playHandSync(); h++;
    if (alive === 3) { bubbleHands++; if (allin) bubbleAllins++; } else if (alive >= 5) { earlyHands++; if (allin) earlyAllins++; }
    const now = table.stacks.filter(s => s > 0).length; for (let k = now; k < alive; k++) bustAt.push(h);
  }
  lens.push(h);
}
lens.sort((a, b) => a - b);
console.log('tournament length (hands): median', lens[lens.length >> 1], 'min', lens[0], 'max', lens[lens.length - 1]);
console.log('first bust by hand', bustAt.sort((a, b) => a - b)[Math.floor(bustAt.length * .1)], '(10th pct)');
console.log(`all-in hands: early (5-6 left) ${(100 * earlyAllins / earlyHands).toFixed(0)}%, bubble (3 left) ${(100 * bubbleAllins / bubbleHands).toFixed(0)}%`);
