// How hard is the tournament ladder? Put an AP of a given style in seat 0 at level-N tables and record finishes.
// Usage: node js/sim/ladder.js [arch] [level] [tourneys] [seed]
import { Table } from '../engine/table.js';
import { RNG } from '../engine/cards.js';
import { defaultRoster, makeCharacter, pickTable } from '../ap/cast.js';
import { AP } from '../ap/player.js';
import { LADDER, BLIND_LEVELS, HANDS_PER_LEVEL, TOURNEY_CHIPS } from '../app/game.js';
const arch = process.argv[2] || 'grinder', level = +(process.argv[3] || 1), N = +(process.argv[4] || 200), seed = +(process.argv[5] || 1);
const heroSkill = process.env.SKILL ? +process.env.SKILL : null;
const rng = new RNG(seed); const roster = defaultRoster(seed + 5);
const place = [0, 0, 0, 0, 0, 0, 0];
for (let t = 0; t < N; t++) {
  const hero = new AP(makeCharacter({ name: 'Hero', arch, sex: 'm', ...(heroSkill != null ? { skill: heroSkill } : {}) }, seed * 97 + t), { rng: new RNG(rng.int(1e9)), humanName: 'Hero' });
  const opp = pickTable(roster, 5, LADDER[level - 1].skill, rng).map(c => new AP(c, { rng: new RNG(rng.int(1e9)), humanName: 'Hero' }));
  const seats = [hero, ...opp]; seats.forEach(a => { a.startSession(24); a.tourney = { paid: 2 }; });
  const table = new Table(seats, { rng: new RNG(rng.int(1e9)), stacks: seats.map(() => TOURNEY_CHIPS), sb: 10, bb: 20 });
  const order = []; let h = 0;
  while (table.stacks.filter(s => s > 0).length > 1 && h < 500) {
    const lvl = Math.min(BLIND_LEVELS.length - 1, Math.floor(h / HANDS_PER_LEVEL)); table.setBlinds(BLIND_LEVELS[lvl][0], BLIND_LEVELS[lvl][1], 0);
    const start = table.stacks.slice(); table.playHandSync(); h++;
    const busted = []; for (let i = 0; i < 6; i++) if (table.stacks[i] <= 0 && !order.includes(i)) busted.push(i);
    busted.sort((a, b) => start[a] - start[b]); order.push(...busted);
    if (order.includes(0)) break;
  }
  const p = order.includes(0) ? 6 - order.indexOf(0) : 1; place[p]++;
}
console.log(`${arch}${heroSkill != null ? ' skill ' + heroSkill : ''} at level ${level} (table skill ${LADDER[level - 1].skill}), ${N} tournaments: ` + [1, 2, 3, 4, 5, 6].map(p => `${p}: ${(100 * place[p] / N).toFixed(0)}%`).join('  '));
