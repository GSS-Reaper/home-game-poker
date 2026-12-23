// Rabbit hunting: after a hand ends before the river, anyone can pay to see the cards that would have come.
// House rule here (a common home-game custom): it costs one big blind, and that money goes into the NEXT pot.
// The APs do it too, mostly the curious, loose, social types right after folding; the old-school players think
// it's a waste of money and sometimes say so.
import { describeHand, evaluate, category, rank, suit } from '../engine/cards.js';
import { sayNow } from '../ap/talk.js';

// how likely each kind of player is to pay to see it, right after folding a hand they cared about
const CURIOUS = { gambler: .34, social: .3, station: .3, weekend: .22, lagfish: .2, weaktight: .18, omc: .04, grinder: .05, thinker: .03 };
const SCOFFERS = new Set(['omc', 'grinder', 'thinker']);

/** what someone would have ended up with if the hand had played out */
export function rabbitOutcome(hole, boardThen, fullBoard) {
  const fin = describeHand([...hole, ...fullBoard]);
  const boardOnly = category(evaluate(fullBoard));
  const before = boardThen.length >= 3 ? category(evaluate([...hole, ...boardThen])) : 0;
  const kind = fin.cat >= 2 && fin.cat > boardOnly && fin.cat > before ? 'hit' : fin.cat > boardOnly ? 'pair' : 'miss';
  return { kind, text: fin.text, cat: fin.cat };
}

export function rabbitFee(setting, bb) { return setting === 'free' ? 0 : bb; }

/**
 * Does one of the APs ask to see the rabbit? hand = the finished hand record (events, holes), aps by seat.
 * Returns { seat, ap } or null. cooldown = hands since an AP last did it.
 */
export function apWantsRabbit({ hand, aps, stacks, bb, fee, cooldown, rng = Math.random }) {
  if (cooldown < 5) return null;
  const folds = hand.events.filter(e => e.type === 'action' && e.action === 'fold' && e.seat > 0);
  let best = null;
  for (const f of folds) {
    const ap = aps[f.seat - 1]; if (!ap || !ap.char) continue;
    if (stacks[f.seat] < Math.max(fee * 4, bb * 10)) continue;
    const put = hand.events.some(e => e.seat === f.seat && e.type === 'action' && (e.action === 'call' || e.action === 'raise' || e.action === 'bet'));
    if (f.street === 'preflop' && !put) continue;   // nobody pays to see a board for a hand they never played
    let p = (CURIOUS[ap.char.family ?? ap.char.arch] ?? .12) * (f.street === 'preflop' ? .5 : 1.2);
    p *= (1 + .6 * (ap.affect?.tilt ?? 0)) * (.8 + .4 * (ap.traits?.chattiness ?? .5));
    if (fee === 0) p *= 1.5;
    const roll = rng();
    if (roll < Math.min(.6, p) && (!best || roll / p < best.score)) best = { seat: f.seat, ap, score: roll / p, street: f.street };
  }
  return best;
}

// ------------------------------------------------------------------ what people say about it (lines: talk_lines_rabbit.js)
const RANK = ['deuce', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'];
const SUIT = ['clubs', 'diamonds', 'hearts', 'spades'];
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const times = n => (n === 1 ? 'once' : n === 2 ? 'twice' : `${NUM[n] ?? n} times`);
const famOf = ap => ap.char.family ?? ap.char.arch, isAlien = ap => ap?.char?.voice === 'alien';

/** the outcome as people would talk about it: two pair only because the board paired isn't a card you'd kick yourself over */
export function talkKind(hole, boardThen, fullBoard) {
  const o = rabbitOutcome(hole, boardThen, fullBoard);
  return o.kind === 'hit' && o.cat === 2 && category(evaluate(fullBoard)) >= 1 ? 'pair' : o.kind;
}

/** Note a hunt in the night's tallies (kept with the table's, so they survive closing the app) and return the facts a
 *  comment may use: only what everyone can see. payer/winner are names; winnerIsYou: the human took the pot. */
export function rabbitFacts({ table, payer, kind = null, board, cards, fee = 0, fmt = String, winner = null, winnerIsYou = false }) {
  const all = (table.rabbits ??= {}), t = (all[payer] ??= { n: 0, hit: 0, pair: 0, miss: 0 });
  t.n++; if (kind) t[kind]++;
  const last = cards[cards.length - 1], r = rank(last), full = [...board, ...cards];
  const flush = [0, 1, 2, 3].find(s => full.filter(c => suit(c) === s).length >= 3 && cards.some(c => suit(c) === s));
  return {
    vars: { card: RANK[r], acard: `${r === 12 || r === 6 ? 'an' : 'a'} ${RANK[r]}`, who: payer, foe: winner && !winnerIsYou ? winner : null, suit: flush != null ? SUIT[flush] : null,
      fee: fee > 0 ? fmt(fee) : null, n: NUM[t.n] ?? String(t.n), times: times(t.n), same: kind ? times(t[kind]) : null },
    tags: { one: cards.length === 1, two: cards.length === 2, five: cards.length === 5, ace: r === 12, low: r <= 4,
      paired: full.filter(c => rank(c) === r).length >= 2, suited: flush != null, paid: fee > 0, free: !(fee > 0),
      toyou: !!winnerIsYou, tofoe: !!winner && !winnerIsYou, again: t.n >= 2, hitsagain: kind === 'hit' && t.hit >= 2, missagain: kind === 'miss' && t.miss >= 2, pairagain: kind === 'pair' && t.pair >= 2,
      ohit: kind === 'hit', opair: kind === 'pair', omiss: kind === 'miss' },
  };
}
const speak = (ap, id, f, must = true) => sayNow(ap, id, f?.vars ?? {}, f?.tags ?? {}, { must, own: isAlien(ap) });

/** the player who pays: asking for it (before any card is out, so only what's known then) */
export function rabbitAsk(ap, { table, cards, fee = 0, fmt = String }) {
  const n = table?.rabbits?.[ap.name]?.n ?? 0;
  return speak(ap, 'rab_ask', { vars: { fee: fee > 0 ? fmt(fee) : null }, tags: { one: cards.length === 1, two: cards.length === 2, five: cards.length === 5, paid: fee > 0, free: !(fee > 0), again: n >= 1 } });
}
/** ...and reacting to what came */
export const rabbitReact = (ap, kind, facts) => speak(ap, `rab_${kind}`, facts);

let lastBy = null;      // who commented on the last hunt: let someone else have a turn
/** someone else at the table comments. payerSeat 0 = your hunt: somebody always speaks. Otherwise they may let it go. */
export function rabbitBystander(aps, payerSeat, facts, { kind = null, won = false, stacks = null, rng = Math.random } = {}) {
  const pool = aps.map((ap, i) => ({ ap, seat: i + 1 })).filter(x => x.seat !== payerSeat && (!stacks || stacks[x.seat] > 0) && x.ap?.char);
  if (!pool.length) return null;
  // chattier people more often, but not the same person every time
  const choose = list => {
    const w = list.map(x => (.15 + (x.ap.traits?.chattiness ?? .5)) * (x.ap.name === lastBy && list.length > 1 ? .2 : 1));
    let r = rng() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) if ((r -= w[i]) <= 0) return list[i];
    return list[list.length - 1];
  };
  const say = (x, id, must) => { const text = speak(x.ap, id, facts, must); if (text) lastBy = x.ap.name; return text ? { seat: x.seat, text } : null; };
  const paid = !!facts.tags.paid, human = pool.filter(x => !isAlien(x.ap));
  const scoffers = human.filter(x => SCOFFERS.has(famOf(x.ap))), greedy = human.filter(x => ['gambler', 'lagfish'].includes(famOf(x.ap)));
  if (scoffers.length && paid && !won && rng() < .25) { const s = say(choose(scoffers), 'rab_scoff', false); if (s) return s; }
  if (greedy.length && paid && rng() < .12) { const s = say(choose(greedy), 'rab_thanks', false); if (s) return s; }
  if (payerSeat === 0) return say(choose(pool), won ? 'rabbit_won' : `rabbit_${kind ?? 'pair'}`, true);
  return kind ? say(choose(pool), 'rab_saw', false) : null;
}
