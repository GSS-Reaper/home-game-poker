// How long does a six-player tournament last for each choice of starting chips and blind speed?
// Usage: node js/sim/length.js [tournaments per combination] [part/parts]. Prints the median and the middle 80%, in hands,
// played down to one winner. The app shows these numbers (LENGTHS in game.js): re-run after changing how the players play.
import { Table } from '../engine/table.js';
import { RNG } from '../engine/cards.js';
import { defaultRoster, pickTable } from '../ap/cast.js';
import { AP } from '../ap/player.js';
import { LADDER, BLIND_LEVELS } from '../app/game.js';
const CHIPS = [1000, 1500, 2000, 3000, 4000], EVERY = [6, 8, 10, 15, 20, 0], CAP = 3000;
const N = +(process.argv[2] || 200), [part, parts] = (process.argv[3] || '0/1').split('/').map(Number);
let c = 0;
for (const every of EVERY) for (const chips of CHIPS) {
  if (c++ % parts !== part) continue;
  const rng = new RNG(5), roster = defaultRoster(10), len = [], t0 = Date.now();
  const n = every ? N : Math.ceil(N / 3);
  for (let q = 0; q < n; q++) {
    const aps = pickTable(roster, 6, LADDER[q % 6].skill, rng).map(x => new AP(x, { rng: new RNG(rng.int(1e9)), humanName: 'Nobody' }));
    aps.forEach(a => { a.startSession(24); a.tourney = { paid: 2 }; });
    const t = new Table(aps, { rng: new RNG(rng.int(1e9)), stacks: aps.map(() => chips), sb: 10, bb: 20 });
    let h = 0;
    while (t.stacks.filter(s => s > 0).length > 1 && h < CAP) {
      if (every) t.setBlinds(...BLIND_LEVELS[Math.min(BLIND_LEVELS.length - 1, Math.floor(h / every))], 0);
      t.playHandSync(); h++;
    }
    len.push(h);
  }
  len.sort((a, b) => a - b);
  console.log(`${chips} ${every} median ${len[n >> 1]} (${len[Math.floor(n * .1)]}-${len[Math.floor(n * .9)]}) n=${n} ${Math.round((Date.now() - t0) / 1000)}s`);
}
