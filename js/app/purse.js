// Your money while you're at a table: what you have in all, what this game could change, and what the next
// tournament level takes. Only reads the game, never changes it.
import { LADDER, BACKER } from './game.js';

/** what's left of `won` after Sal's half (nothing if you don't owe him) */
const keep = (game, won) => won > 0 ? won - Math.min(game.backer.owed, Math.round(won * BACKER.share)) : won;

/** the levels ahead of you if you had `bank`: [{ level, buyIn, need, short, unlock, ticket, ready }], the nearest first */
export function levelsAhead(game, bank, unlocked = game.s.ladder.unlocked) {
  const row = n => { const L = LADDER[n - 1]; if (!L) return null;
    const need = game.needFor(L.buyIn), ticket = game.hasTicket(n), unlock = n > unlocked ? n - 1 : 0, short = ticket ? 0 : Math.max(0, need - bank);
    return { level: n, buyIn: L.buyIn, need, short, ticket, unlock, ready: !unlock && !short }; };
  const here = row(unlocked), next = row(unlocked + 1);
  return here.ready ? [next ?? here] : [here, next].filter(Boolean);
}
/** the highest level you could enter with `bank` (0 = none) */
export function bestLevel(game, bank, unlocked = game.s.ladder.unlocked, free = 0) {
  for (let n = unlocked; n > 0; n--) if (n === free || game.hasTicket(n) || bank >= game.needFor(LADDER[n - 1].buyIn)) return n;
  return 0;
}
/** chips: your stack as shown on the table right now (mid-hand, what's in the pot isn't yours until you win it) */
export function purse(game, sit, chips) {
  const bank = game.bankroll, owed = game.backer.owed, base = { mode: sit.mode, bank, owed };
  if (sit.mode === 'cash') {
    const net = chips - sit.buyIns, total = bank + sit.buyIns + keep(game, net);
    return { ...base, chips, net, total, salCut: Math.max(0, net - keep(game, net)), levels: levelsAhead(game, total) };
  }
  const L = sit.level, un = game.s.ladder.unlocked, now = bestLevel(game, bank);
  const ends = L.prizes.map((prize, i) => {
    const total = bank + keep(game, prize), unlocked = !L.far && L.level === un ? Math.min(LADDER.length, un + 1) : un;
    const free = !L.far && i === 0 && game.s.ladder.streak?.level === L.level && L.level < LADDER.length ? L.level + 1 : 0;      // a second win in a row
    const best = bestLevel(game, total, unlocked, free), ahead = best < LADDER.length ? levelsAhead(game, total, unlocked).find(x => x.level > best) : null;
    return { place: i + 1, prize, total, free, opens: best > now ? best : 0, best, ahead };
  });
  return { ...base, chips, paid: sit.paid, total: bank, ends, levels: levelsAhead(game, bank) };
}
