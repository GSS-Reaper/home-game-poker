// What has to be true before a line can be said. Most lines fit any hand; the ones here claim something
// ("nice of you all", "seven high", "rebuy time"), so they're held back unless the hand bears them out.
// A missing fact counts as false: when in doubt, the line isn't said.
import { rank, RANKS, evaluate, category } from '../engine/cards.js';

const group = f => f.payers >= 3, one = f => f.payers === 1, table = f => f.dealt >= 3;
export const LINE_NEEDS = {
  // who was in the hand
  'Nice of you all.': group, 'Thank you, everyone.': group, 'Nice of you.': one, 'Thank you, dear.': one,
  'Pure bluff, folks. Pure bluff.': f => f.opps >= 2,
  'Seven-deuce! Pay up, everybody!': table, 'THE HAMMER! Everybody pays!': table,
  'Anybody watch the game last night?': table, 'Is anyone hungry? I brought cookies.': table, 'Such a nice group tonight.': table,
  'How\'s everyone\'s family?': table, 'Anyone want anything from the kitchen?': table, 'Ladies and gentlemen, I am BORED.': table,
  // how it was won or lost
  'You\'d have called if I bet less.': f => f.betWon,
  'Read you like a book.': f => f.calledWon, 'Called it.': f => f.calledWon,
  'The math held up.': f => f.showdown, 'Good cards still win.': f => f.showdown && f.made >= 2,
  'You got lucky there.': f => f.badBeat, 'Correct call, unlucky result.': f => f.badBeat,
  'But I was in the big blind!': f => f.bigBlind,
  'Seven high, by the way.': f => f.made === 0 && f.high === '7',
  // only a cash game has rebuys
  'Rebuy time.': f => f.cash, 'Gimme another stack.': f => f.cash,
  // answers to a hand you showed
  'Oh, come on. I folded a pair to that.': f => f.made === 1,
  'Huh. I had you beat, probably.': f => f.hadYouBeat,
};
export const lineFits = (line, facts) => !LINE_NEEDS[line] || !!LINE_NEEDS[line](facts ?? {});

/** the facts of the hand that just ended, from one player's side */
export function handFacts(ap, ev) {
  const h = ap.h, me = ap.seat, board = ev.board || [], hole = ap.hole || [];
  const chips = a => a.seat !== me && (a.action === 'call' || a.action === 'bet' || a.action === 'raise');
  const bets = a => a.action === 'bet' || a.action === 'raise';
  // who paid in this pot: chips put in from the flop on (before it, if the hand ended there). Someone who called
  // before the flop and then let it go isn't who "you all" would mean.
  const acts = h.acts.filter(a => board.length < 3 || a.street !== 'preflop');
  const others = Object.keys(ap.seatNames).map(Number).filter(s => s !== me && (h.startStacks?.[s] ?? 0) > 0);
  const won = (ev.net?.[me] ?? 0) > 0, left = others.filter(s => !h.folded.has(s));
  const showdown = !h.folded.has(me) && left.length > 0, last = h.acts.filter(bets).pop();
  const value = cs => (board.length >= 3 && cs?.length === 2 ? evaluate([...cs, ...board]) : null), mine = value(hole);
  const yours = value(h.known[ap.humanSeat]);
  return {
    dealt: others.length + 1, payers: new Set(acts.filter(chips).map(a => a.seat)).size, showdown,
    betWon: won && !showdown && last?.seat === me,
    calledWon: won && showdown && last != null && last.seat !== me && h.myActs.some(a => a.kind === 'call' && a.street !== 'preflop'),
    badBeat: ap.pending.some(([s]) => s === 'bad_beat'), bigBlind: h.bbSeat === me, cash: !!ap.director?.cash,
    made: mine != null ? category(mine) : hole.length === 2 && rank(hole[0]) === rank(hole[1]) ? 1 : hole.length === 2 ? 0 : null,
    high: hole.length === 2 ? RANKS[Math.max(...[...hole, ...board].map(rank))] : null,
    hadYouBeat: mine != null && yours != null && mine > yours,
  };
}
