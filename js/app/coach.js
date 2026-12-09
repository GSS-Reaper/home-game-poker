// The coach: after a hand, looks at each decision you made and says, in plain words, whether it was a good one and why.
// It only uses what you could have known at the time (your cards, the board, the bets, and how each player has played tonight).
// Odds are worked out by dealing the rest of the hand out many times against the hands each opponent was likely to hold.
import { evaluate, category, rank, suit, RNG, RANKS } from '../engine/cards.js';
import { preflopPct, drawInfo, handClass, boardTexture } from '../ap/perception.js';
import { postflopSizing, preflopSizing } from './sizing.js';
import { pressureLens } from './aggression.js';
import { lineLens, scareCard } from './story.js';
import { opponentLens } from './opponents.js';

const RANK_WORD = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'];
const PLURAL = r => r === 4 ? 'sixes' : RANK_WORD[r] + 's';
const SUIT_SYM = '♣♦♥♠';
const cardTxt = c => (RANKS[rank(c)] === 'T' ? '10' : RANKS[rank(c)]) + SUIT_SYM[suit(c)];
const pct = p => Math.round(p * 100) + '%';
/** "about 1 time in 3" style, for people who don't think in percentages */
function oneIn(p) {
  if (p >= .9) return 'almost every time';
  if (p >= .56) return `about ${Math.round(p * 10)} times in 10`;
  if (p >= .45) return 'about half the time';
  if (p < .04) return 'almost never';
  const n = 1 / p; return `about 1 time in ${n < 4 ? (Math.round(n * 2) / 2).toString().replace('.5', '½') : Math.round(n)}`;
}

// ------------------------------------------------------------------ what everyone has done tonight
export class CoachTracker {
  constructor() { this.p = {}; this.you = { dealt: 0, vpip: 0, pfr: 0, verdicts: {}, reviewed: 0 }; this.reviews = {}; }
  stat(name) { const s = (this.p[name] ??= { dealt: 0, vpip: 0, pfr: 0, bets: 0, bigBets: 0, faced: 0, foldedToBet: 0, sdAfterBig: [], shown: [] }); for (const k of ['stealOpp', 'steal', 'stealVsYou', 'limpOpp', 'limp', 'tbOpp', 'tb', 'f3bOpp', 'f3b', 'cbOpp', 'cb', 'callsPost']) s[k] ??= 0; return s; }
  add(hand) {
    const names = hand.names || {}, ev = hand.events || [];
    const start = ev.find(e => e.type === 'hand_start') ?? hand.events?.[0];
    const dealt = Object.keys(names).map(Number).filter(s => (hand.start?.[s] ?? start?.stacks?.[s] ?? 0) > 0);
    const vp = new Set(), pr = new Set(); const big = new Set();
    let facing = {};
    // ---- preflop patterns: steals from late seats, limps, re-raises, folds to re-raises; flop continuation bets
    {
      const N = Object.keys(names).length, btn = start?.button ?? 0;
      const order = []; for (let k = 1; k <= N; k++) order.push((btn + k) % N);
      const preOrder = order.slice(2).concat(order.slice(0, 2)).filter(s => dealt.includes(s));
      const L = preOrder.length, pi = s => preOrder.indexOf(s);
      const isLate = s => pi(s) >= L - 4 && pi(s) <= L - 2 && L >= 4;
      const youBlind = start?.sbSeat === 0 || start?.bbSeat === 0;
      let raises = 0, limps = 0, opener = null, lastRaiser = null, flopBet = false, seenFlop = false; const acted = new Set();
      for (const e of ev) {
        if (e.type === 'board') { if (e.street === 'flop') seenFlop = true; continue; }
        if (e.type !== 'action' || !e.seat && e.seat !== 0) continue;
        const nm = names[e.seat], me = e.seat === 0, st = me ? null : this.stat(nm);
        if (e.street === 'preflop') {
          const vol = !(e.seat === start?.bbSeat && e.action === 'check');
          if (raises === 0 && limps === 0 && isLate(e.seat) && st) { st.stealOpp++; if (e.action === 'raise' || e.action === 'bet') { st.steal++; if (youBlind) st.stealVsYou++; } }
          if (raises === 0 && vol && st && e.seat !== start?.bbSeat) { st.limpOpp++; if (e.action === 'call') st.limp++; }
          if (raises === 1 && e.seat !== opener && st && !acted.has(e.seat + ':r1')) { acted.add(e.seat + ':r1'); st.tbOpp++; if (e.action === 'raise') st.tb++; }
          if (raises === 2 && e.seat === opener && st && !acted.has(e.seat + ':r2')) { acted.add(e.seat + ':r2'); st.f3bOpp++; if (e.action === 'fold') st.f3b++; }
          if (e.action === 'call' && raises === 0) limps++;
          if (e.action === 'raise' || e.action === 'bet') { raises++; if (raises === 1) opener = e.seat; lastRaiser = e.seat; }
        } else if (e.street === 'flop' && seenFlop) {
          if (e.seat === lastRaiser && !flopBet && st && !acted.has('cb')) { acted.add('cb'); st.cbOpp++; if (e.action === 'bet') st.cb++; }
          if (e.action === 'bet' || e.action === 'raise') flopBet = true;
        }
        if (e.street !== 'preflop' && e.action === 'call' && st) st.callsPost++;
      }
    }
    for (const e of ev) {
      if (e.type === 'board') facing = {};
      if (e.type !== 'action') continue;
      const pre = e.street === 'preflop';
      if (pre && (e.action === 'call' || e.action === 'raise' || e.action === 'bet')) vp.add(e.seat);
      if (pre && (e.action === 'raise' || e.action === 'bet')) pr.add(e.seat);
      if (!pre && (e.action === 'bet' || e.action === 'raise')) { if (e.seat) this.stat(names[e.seat]).bets++; if (e.amount >= .6 * (e.potBefore || 1)) { big.add(e.seat); if (e.seat) this.stat(names[e.seat]).bigBets++; } for (const s of dealt) if (s !== e.seat) facing[s] = true; }
      if (!pre && e.seat && facing[e.seat] && (e.action === 'fold' || e.action === 'call' || e.action === 'raise')) { const st = this.stat(names[e.seat]); st.faced++; if (e.action === 'fold') st.foldedToBet++; facing[e.seat] = false; }
    }
    for (const s of dealt) {
      if (s === 0) { this.you.dealt++; if (vp.has(0)) this.you.vpip++; if (pr.has(0)) this.you.pfr++; continue; }
      const st = this.stat(names[s]); st.dealt++; if (vp.has(s)) st.vpip++; if (pr.has(s)) st.pfr++;
    }
    // what people turned out to have when they bet big (only hands that were actually shown)
    const board = hand.board || [];
    for (const [s, sh] of Object.entries(hand.shown || {})) {
      if (+s === 0 || !sh?.cards || board.length < 3) continue;
      const cls = handClass(sh.cards, board);
      const st = this.stat(names[s]); st.shown.push(cls);
      if (big.has(+s)) st.sdAfterBig.push(cls);
    }
  }
  /** how loose (share of hands played) and how honest their big bets have been, with sensible defaults early on */
  read(name) {
    const st = this.p[name]; const n = st?.dealt ?? 0;
    const vpip = n >= 6 ? st.vpip / n : .35, pfr = n >= 6 ? st.pfr / n : .12;
    const shownBig = st?.sdAfterBig ?? [];
    const bluffs = shownBig.filter(c => c === 'air' || c === 'draw').length;
    const bluffy = shownBig.length >= 2 ? Math.min(.6, (bluffs + .5) / (shownBig.length + 2)) : .25;
    const foldRate = st && st.faced >= 4 ? st.foldedToBet / st.faced : .45;
    const rate = (a, b, min) => st && st[b] >= min ? st[a] / st[b] : null;
    return { n, vpip, pfr, bluffy, foldRate, shownBig, st,
      steal: rate('steal', 'stealOpp', 4), limp: rate('limp', 'limpOpp', 6), threeBet: rate('tb', 'tbOpp', 6), foldTo3b: rate('f3b', 'f3bOpp', 3), cbet: rate('cb', 'cbOpp', 4),
      af: st && st.bets + st.callsPost >= 8 ? st.bets / Math.max(1, st.callsPost) : null };
  }
  describe(name) {
    const r = this.read(name); if (r.n < 6) return null;
    const bits = [`plays ${r.st.vpip} of ${r.n} hands${r.vpip > .45 ? ' (very loose)' : r.vpip < .2 ? ' (very tight)' : ''}`];
    if (r.shownBig.length) { const strong = r.shownBig.filter(c => c === 'strong' || c === 'nuts').length; bits.push(r.shownBig.length === 1 ? `the one time we saw what they had after a big bet, it was ${strong ? 'a strong hand' : 'not much'}` : `showed a strong hand ${strong} of the ${r.shownBig.length} times we saw what they had after a big bet`); }
    if (r.st.faced >= 4) bits.push(r.foldRate > .6 ? 'folds to bets a lot' : r.foldRate < .3 ? 'rarely folds to a bet' : 'folds to bets about half the time');
    return `${name} tonight: ${bits.join('; ')}.`;
  }
}

// ------------------------------------------------------------------ odds
function sampleFor(deck, rd, rng, board, aggressive, cache) {
  const floor = Math.max(0, 1 - rd.range);
  for (let t = 0; t < 30; t++) {
    const i = rng.int(deck.length); let j = rng.int(deck.length - 1); if (j >= i) j++;
    const h = [deck[i], deck[j]];
    if (preflopPct(h) < floor && rng.next() > .06) continue;
    if (aggressive && board.length >= 3) {
      const key = h[0] * 52 + h[1]; let cls = cache.get(key); if (cls === undefined) { cls = handClass(h, board); cache.set(key, cls); }
      if ((cls === 'air') && rng.next() > rd.bluffy) continue;       // a bet usually means something
    }
    return h;
  }
  const i = rng.int(deck.length); let j = rng.int(deck.length - 1); if (j >= i) j++; return [deck[i], deck[j]];
}
function equity(hole, board, opps, rng, samples = 500) {
  const known = new Set([...hole, ...board]);
  const deck0 = []; for (let c = 0; c < 52; c++) if (!known.has(c)) deck0.push(c);
  let w = 0; const cache = new Map();
  for (let s = 0; s < samples; s++) {
    const d = deck0.slice(); const hands = [];
    for (const o of opps) { const h = sampleFor(d, o, rng, board, o.aggressive, cache); d.splice(d.indexOf(h[0]), 1); d.splice(d.indexOf(h[1]), 1); hands.push(h); }
    const b = board.slice(); while (b.length < 5) { const k = rng.int(d.length); b.push(d[k]); d.splice(k, 1); }
    const me = evaluate([...hole, ...b]); let best = -1; for (const h of hands) best = Math.max(best, evaluate([...h, ...b]));
    w += me > best ? 1 : me === best ? .5 : 0;
  }
  return w / samples;
}
/** cards that would turn your hand into something strong on the next card */
function outs(hole, board) {
  if (board.length < 3 || board.length > 4) return null;
  const now = handClass(hole, board); if (now === 'strong' || now === 'nuts') return null;
  const known = new Set([...hole, ...board]); let n = 0;
  for (let c = 0; c < 52; c++) if (!known.has(c)) { const cl = handClass(hole, [...board, c]); if (cl === 'strong' || cl === 'nuts') n++; }
  return n;
}
function handWords(hole, board) {
  if (board.length < 3) {
    const [a, b] = hole.map(rank).sort((x, y) => y - x), suited = suit(hole[0]) === suit(hole[1]);
    if (a === b) return `a pair of ${PLURAL(a)}`;
    return `${RANK_WORD[a]}-${RANK_WORD[b]}${suited ? ' suited' : ''}`;
  }
  const cls = handClass(hole, board), cat = category(evaluate([...hole, ...board]));
  const names = ['nothing yet', 'a pair', 'two pair', 'three of a kind', 'a straight', 'a flush', 'a full house', 'four of a kind', 'a straight flush'];
  const d = drawInfo(hole, board);
  let s = names[cat];
  // the board's own hand, which everyone shares
  if (cat >= 2 && category(evaluate(board)) === cat) return `${names[cat]}, but it's all on the board, so everyone has it (your cards only count as kickers)`;
  if (cat === 1) { const br = Math.max(...board.map(rank)); const hr = hole.map(rank); if (hr[0] === hr[1] && hr[0] > br) s = `an overpair (${PLURAL(hr[0])})`; else if (hr.includes(br)) s = 'top pair'; else if (hr.some(r => board.some(c => rank(c) === r))) s = 'a middle or low pair'; else s = 'a pair on the board (not yours)'; }
  if (cat === 0 && board.length < 5) { if (d.flushDraw) s = 'a flush draw'; else if (d.straight === 'oesd') s = 'an open-ended straight draw'; else if (d.straight === 'gutshot') s = 'a gutshot straight draw'; }
  else if (board.length < 5 && cat <= 1 && (d.flushDraw || d.straight === 'oesd')) s += ` plus a ${d.flushDraw ? 'flush' : 'straight'} draw`;
  return s + (cls === 'nuts' ? ' (a monster)' : '');
}

// ------------------------------------------------------------------ the review
/**
 * hand: { id, events, names, you: [c,c], board, shown, start }
 * returns { steps: [{street, verb, verdict:'good'|'ok'|'leak', title, why, read, math, weight, kind}], summary }
 */
export function reviewHand(hand, tracker) {
  const rng = new RNG(((hand.id ?? 1) * 2654435761) >>> 0);
  const names = hand.names || {}, ev = hand.events || [], you = hand.you;
  if (!you) return null;
  const start = ev.find(e => e.type === 'hand_start');
  const bb = start?.bb ?? 20, button = start?.button ?? 0;
  const n = Object.keys(names).length;
  const dealt = Object.keys(names).map(Number).filter(s => (start?.stacks?.[s] ?? 0) > 0);
  const folded = new Set(); let board = []; let street = 'preflop';
  const aggressors = new Set(), callersPre = new Set(); let raisedPre = 0; let streetAgg = null; let lastRaiseTo = 0; let youRaisedPre = false; let youBetStreet = {}; const seenRead = new Set(); let facingTo = 0; let checkedSt = new Set(); const myLine = []; let boardBefore = [];
  const steps = [];
  // seats in the order they act after the flop (left of the button first)
  const order = []; for (let k = 1; k <= n; k++) order.push((button + k) % n);
  const ix = s => order.indexOf(s);
  const preOrderD = order.slice(2).concat(order.slice(0, 2)).filter(s => dealt.includes(s));
  const lateSeat = s => { const i = preOrderD.indexOf(s), L = preOrderD.length; return L >= 4 && i >= L - 4 && i <= L - 2; };
  let opener = null, openerFirstIn = false, openerLate = false, preRaiser = null, streetBets = 0;
  for (const e of ev) {
    if (e.type === 'board') { boardBefore = board.slice(); board = e.board?.slice() ?? board; street = e.street; streetAgg = null; facingTo = 0; checkedSt = new Set(); streetBets = 0; continue; }
    if (e.type !== 'action') continue;
    if (e.seat !== 0) {
      if (e.action === 'fold') folded.add(e.seat);
      if (e.action === 'check') checkedSt.add(e.seat);
      if (e.action === 'bet' || e.action === 'raise') { aggressors.add(e.seat); streetAgg = e.seat; facingTo = e.to ?? facingTo; streetBets++; if (e.street === 'preflop') { if (raisedPre === 0) { opener = e.seat; openerFirstIn = callersPre.size === 0; openerLate = lateSeat(e.seat); } raisedPre++; lastRaiseTo = e.to; preRaiser = e.seat; } }
      if (e.action === 'call' && e.street === 'preflop') callersPre.add(e.seat);
      continue;
    }
    // ---- one of your decisions
    const toCall = e.toCallBefore ?? 0, pot = e.potBefore ?? 0;
    const live = dealt.filter(s => s !== 0 && !folded.has(s));
    // before the flop, what matters is who has put money in (raisers, then callers); everyone else will mostly fold
    const pre = e.street === 'preflop';
    let against = live;
    if (pre) { const agg = live.filter(s => aggressors.has(s)); const callers = live.filter(s => callersPre.has(s)); against = agg.length ? agg : callers.length ? callers.slice(0, 2) : live.slice(0, 1); }
    const opps = against.map(s => { const r = tracker.read(names[s]);
      const stealRange = pre && s === opener && raisedPre === 1 && openerFirstIn && openerLate && r.steal != null ? r.steal * .95 : 0;
      return { seat: s, name: names[s], range: pre ? (aggressors.has(s) ? Math.max(.08, r.pfr * 1.2, stealRange) : callersPre.has(s) ? Math.max(.2, r.vpip) : 1) : (aggressors.has(s) ? Math.max(.12, r.pfr * 1.4) : Math.max(.2, r.vpip)), bluffy: r.bluffy, aggressive: !pre && streetAgg === s }; });
    if (!opps.length) continue;
    const eq = equity(you, board, opps, rng);
    const need = toCall > 0 ? toCall / (pot + toCall) : 0;
    const potBB = (pot + toCall) / bb;
    const weight = Math.min(3, .6 + potBB / 15);
    const words = handWords(you, board);
    const lastToAct = e.street !== 'preflop' && live.every(s => ix(s) < ix(0));
    const action = e.action, amt = e.amount ?? 0, to = e.to ?? 0;
    const villain = streetAgg != null && streetAgg !== 0 ? names[streetAgg] : null;
    const read = villain ? tracker.describe(villain) : null;
    const st = { street: e.street, verb: verbFor(e, bb), weight, read, eq, need, kind: '' };
    const mathBase = `${toCall ? `Pot ${fmtBB(pot, bb)}, costs ${fmtBB(toCall, bb)} to call, so you needed to win ${pct(need)} of the time. ` : ''}Your estimated chance to win against the hands ${opps.length > 1 ? 'they' : opps[0].name} probably had: ${pct(eq)}.`;
    st.math = mathBase;
    const o = outs(you, board);
    const outsTxt = o ? ` ${o} card${o === 1 ? '' : 's'} would make it a strong hand next card (${oneIn(o / (52 - 2 - board.length))}).` : '';

    if (e.street === 'preflop') {
      const p = preflopPct(you); const late = ix(0) >= n - 3; const opened = raisedPre > 0;
      const [hi, lo] = you.map(rank).sort((a, b) => b - a), pairOrSuited = hi === lo || suit(you[0]) === suit(you[1]) || hi - lo === 1;
      const isSB = 0 === start?.sbSeat, isBB = 0 === start?.bbSeat;
      const topShare = Math.max(1, Math.round((1 - p) * 100));
      const strengthTxt = p >= .5 ? `${words} is in the top ${topShare}% of starting hands` : `${words} is weaker than about ${Math.round(p < .5 ? (1 - p) * 100 : 0)}% of starting hands`;
      if (action === 'fold') {
        if (!opened && p >= .85) Object.assign(st, { verdict: 'leak', kind: 'fold_strong_pre', title: 'Folded a strong starting hand', why: `${cap(strengthTxt)}. Nobody had raised, so this was a hand to raise with, not fold.` });
        else if (opened && eq >= need + .08 && p >= .7) Object.assign(st, { verdict: 'ok', kind: 'tight', title: 'Folded a hand that should continue', why: `${cap(strengthTxt)}. Against ${villain ?? 'the raise'} you'd win ${oneIn(eq)}, and you only needed ${oneIn(need)} to call. Folding here gives up a profitable spot; this hand is a call.` });
        else Object.assign(st, { verdict: 'good', kind: 'fold_pre', title: 'Correct fold', why: `${cap(strengthTxt)}${opened ? ', and someone had already raised' : ''}. Weak hands lose money over time, and folding them is most of good poker.` });
      } else if (action === 'check') {
        Object.assign(st, { verdict: 'good', kind: 'check_bb', title: 'Free look from the big blind', why: `Nobody raised, so you got to see the flop for free with ${words}.` });
      } else if (action === 'call') {
        if (opened && p >= .93 && to < (start?.stacks?.[0] ?? 1e9)) Object.assign(st, { verdict: 'ok', kind: 'flat_premium', title: 'Just called a raise with a premium hand', why: `${cap(strengthTxt)}. Re-raising builds the pot while you're very likely ahead, and gives weaker hands a chance to pay you now.` });
        else if (!opened && toCall <= bb && p >= .8) Object.assign(st, { verdict: 'ok', kind: 'limp_strong', title: 'Just called with a strong hand', why: `${cap(strengthTxt)}. Raising here builds a bigger pot while you're ahead and thins out the field, so you play against fewer hands.` });
        else if (opened && eq < need - .05) Object.assign(st, { verdict: weight > 1.2 ? 'leak' : 'ok', kind: 'call_loose_pre', title: 'Called a raise with a weak hand', why: `${cap(strengthTxt)}. Against the kind of hands that raise, you'd win ${oneIn(eq)}, but the price needed ${oneIn(need)}. Hands like this usually cost you chips after the flop.` });
        else if (opened && !pairOrSuited && p < .6) Object.assign(st, { verdict: 'ok', kind: 'call_dominated', title: 'Called a raise with a hand that\'s often outkicked', why: `${cap(strengthTxt)}. The price looked fine, but when you hit, a raiser often holds the same card with a better partner (say, ${RANK_WORD[hi]}-king or ${RANK_WORD[hi]}-jack against your ${RANK_WORD[hi]}-${RANK_WORD[lo]}). Then a "good" flop costs you chips.` });
        else if (!opened && !isSB && !isBB && p < .55) Object.assign(st, { verdict: 'ok', kind: 'limp_weak', title: 'Limped with a so-so hand', why: `${cap(strengthTxt)}. Just calling the big blind invites someone to raise behind you, and then you either fold what you put in or play a weak hand in a bigger pot. With a hand like this, raise or fold.` });
        else if (!opened && !isSB && !isBB && p < .8) Object.assign(st, { verdict: 'tune', kind: 'limp_ok', title: 'Limped in', why: `${cap(strengthTxt)}, good enough to play.`, tune0: `Raising to about 3 BB instead of just calling takes control: you can win the blinds right away, and you'll face fewer players after the flop.` });
        else if (isSB && !opened && p < .3) Object.assign(st, { verdict: 'ok', kind: 'sb_complete', title: 'Completed the small blind with a weak hand', why: `${cap(strengthTxt)}. Half a blind more feels cheap, but you'll act first after the flop with a hand that rarely hits well.` });
        else Object.assign(st, { verdict: 'good', kind: 'call_pre', title: 'Acceptable call', why: `${cap(strengthTxt)}${opened ? `, and the price was fair: you needed to win ${oneIn(need)} and you'd win ${oneIn(eq)}` : ''}.` });
      } else {
        if (p >= .55 || (late && p >= .4) || (action === 'raise' && to >= (start?.stacks?.[0] ?? 1e9) && p >= .7)) Object.assign(st, { verdict: 'good', kind: 'raise_pre', title: 'Correct raise', why: `${cap(strengthTxt)}${late ? ' and you were in a late seat, which helps' : ''}. Raising with good hands wins the blinds now or builds a pot you're likely to win.` });
        else Object.assign(st, { verdict: weight > 1.5 ? 'leak' : 'ok', kind: 'raise_loose_pre', title: 'A loose raise', why: `${cap(strengthTxt)}${late ? '' : ', from an early seat with players still to act behind you'}. This works only if they fold a lot; when they call, you're usually behind.` });
      }
    } else {
      const fair = 1 / (opps.length + 1);                    // your share if everyone were equal
      const strong = eq >= Math.max(.62, fair + .15), decent = eq >= fair + .03;
      const drawOuts = o ?? 0;
      const multi = opps.length > 1 ? ` against ${opps.length} players` : '';
      if (action === 'fold') {
        if (eq >= need + .1 && toCall > 0) Object.assign(st, { verdict: weight > 1 ? 'leak' : 'ok', kind: 'fold_good_odds', title: 'Folded when the price was right', why: `With ${words}, you'd win ${oneIn(eq)}${multi}, and you only needed to win ${oneIn(need)} to make the call pay.${outsTxt}` });
        else Object.assign(st, { verdict: 'good', kind: 'fold_post', title: 'Correct fold', why: `With ${words}, you'd win ${eq < .04 ? '' : 'only '}${oneIn(eq)}, and you needed ${oneIn(need)} to call. Letting this one go saves chips.${outsTxt}` });
      } else if (action === 'call') {
        if (eq < need - .08) Object.assign(st, { verdict: weight > .9 ? 'leak' : 'ok', kind: 'call_no_odds', title: 'Called without the odds', why: `With ${words}, you'd win ${oneIn(eq)}${multi}, but the bet needed you to win ${oneIn(need)}. Calls like this lose money over time, even when they sometimes work.${outsTxt}` });
        else if (strong && lastToAct === false && e.street !== 'river') Object.assign(st, { verdict: 'ok', kind: 'call_strong', title: 'Just called with a strong hand', why: `You'd win ${oneIn(eq)} with ${words}. A raise here charges their weaker hands and draws more.` });
        else Object.assign(st, { verdict: 'good', kind: 'call_post', title: 'Correct call', why: `With ${words}, you'd win ${oneIn(eq)}, and you only needed ${oneIn(need)}.${outsTxt}` });
      } else if (action === 'check') {
        if (strong && eq >= .7 && (lastToAct || e.street === 'river')) Object.assign(st, { verdict: weight > 1 ? 'leak' : 'ok', kind: 'missed_value', title: 'Checked a strong hand', why: `With ${words}, you'd win ${oneIn(eq)}. Betting gets paid by worse hands; checking gave them a free card${e.street === 'river' ? ' (here: a free showdown)' : ''}.` });
        else if (strong && !lastToAct) Object.assign(st, { verdict: 'ok', kind: 'check_strong', title: 'Checked a good hand', why: `With ${words} (you'd win ${oneIn(eq)}), leading with a bet is usually better than hoping someone else bets.` });
        else if (decent) Object.assign(st, { verdict: 'good', kind: 'check', title: 'Correct check', why: `With ${words}, you'd win ${oneIn(eq)}${multi}: probably ahead, but not by much. Checking keeps the pot a size you're comfortable with.${outsTxt}` });
        else Object.assign(st, { verdict: 'good', kind: 'check', title: 'Correct check', why: `With ${words}, you'd win ${oneIn(eq)}${multi}. Checking keeps the pot small when you're not sure you're ahead.${outsTxt}` });
      } else {
        const size = amt / Math.max(1, pot), sizeTxt = size >= 1.2 ? 'an overbet' : size >= .6 ? 'a big bet' : size >= .35 ? 'a medium bet' : 'a small bet';
        const fr = opps.reduce((a, x) => a * tracker.read(x.name).foldRate, 1);
        if (strong) Object.assign(st, { verdict: 'good', kind: 'value_bet', title: 'Correct to bet for value', why: `You'd win ${oneIn(eq)} with ${words}, so betting makes worse hands pay. ${size < .35 && eq > .8 ? 'You could even bet bigger.' : ''}` });
        else if (decent) Object.assign(st, { verdict: 'good', kind: 'bet_ok', title: 'Acceptable bet', why: `With ${words} you'd win ${oneIn(eq)}. ${sizeTxt[0].toUpperCase() + sizeTxt.slice(1)} with a decent hand protects it from draws and can get called by worse.` });
        else if (drawOuts >= 8 && e.street !== 'river') Object.assign(st, { verdict: 'good', kind: 'semibluff', title: 'Correct semi-bluff', why: `You weren't ahead yet (${oneIn(eq)} to win), but with ${words} you had ${drawOuts} cards to improve. Betting can win the pot now, and you can still hit if they call.` });
        else if (fr >= .5 && opps.length === 1) Object.assign(st, { verdict: 'good', kind: 'bluff_ok', title: 'Correct spot to bluff', why: `You were behind (${oneIn(eq)} to win), but ${opps[0].name} has folded to bets ${pct(fr)} of the time tonight, so pressure can work.` });
        else Object.assign(st, { verdict: weight > 1 ? 'leak' : 'ok', kind: 'bluff_bad', title: opps.length > 1 ? 'Bluffed into several players' : 'A bluff against someone who calls', why: `With ${words} you'd win ${eq < .04 ? '' : 'only '}${oneIn(eq)}. ${opps.length > 1 ? 'Bluffs rarely get several players to fold at once.' : `${opps[0].name} doesn't fold much (${pct(fr)} of the time tonight), so bluffing them usually costs chips.`}` });
      }
    }
    if (!st.verdict) continue;
    // ---- beyond right/wrong: how the same decision could have earned more (or risked less)
    const tune = [];
    const main = opps.find(x => x.seat === streetAgg) ?? (opps.length === 1 ? opps[0] : null);
    const mr = main ? tracker.read(main.name) : null;
    const calls = mr && mr.n >= 6 && (mr.foldRate < .35 || mr.vpip > .45), folds = mr && mr.st?.faced >= 4 && mr.foldRate > .55;
    const tex = boardTexture(board);
    const drawy = tex.flushPossible || tex.straightPossible || tex.wet > .5;
    if (pre) {
      const p = preflopPct(you);
      if (action === 'raise' || action === 'bet') {
        const limpers = [...callersPre].filter(s => !aggressors.has(s)).length;
        const live2 = dealt.filter(s => s !== 0 && !folded.has(s));
        const loose = live2.length && live2.reduce((a, s) => a + tracker.read(names[s]).vpip, 0) / live2.length > .42;
        st.sizing = preflopSizing({ to, bb, raisedPre, lastRaiseTo, limpers, coldCallers: raisedPre === 1 ? [...callersPre].filter(s => !aggressors.has(s)).length : 0,
          blind: start?.sbSeat === 0 || start?.bbSeat === 0, loose, allin: !!e.allin, stack: start?.stacks?.[0], p });
        youRaisedPre = true;
      }
      if (action === 'call' && raisedPre > 0 && p >= .93 && st.kind !== 'flat_premium') tune.push(`With a hand this strong, re-raising builds the pot while you're likely ahead${calls ? `, and ${main.name} doesn't fold much` : ''}.`);
      if (action === 'call' && raisedPre > 0 && p < .8 && ix(0) < n - 2) tune.push(`You'll act first on every later street in this spot, which makes medium hands harder to play. Hands like this do better from the last seats.`);
    } else {
      if (action === 'bet' || action === 'raise') {
        const fair = 1 / (opps.length + 1);
        st.sizing = postflopSizing({ action, amt, to, pot, bb, eq, strong: eq >= Math.max(.62, fair + .15), decent: eq >= fair + .03, draws: (o ?? 0) >= 8, outs: o ?? 0,
          river: e.street === 'river', drawy, tex, opps, main, mr, calls, folds, facingTo: action === 'raise' ? facingTo : 0, allin: !!e.allin,
          foldReq: opps.reduce((a, x) => a * tracker.read(x.name).foldRate, 1) });
      }
      if (action === 'call' && eq >= .85 && e.street === 'river') tune.push(`Your hand was strong enough to raise. On the river, a raise here usually gets paid by a worse hand that's already invested.`);
      if (action === 'call' && (o ?? 0) >= 8 && e.street !== 'river' && folds) tune.push(`${main.name} folds to bets ${pct(mr.foldRate)} of the time tonight, so raising with your draw (a semi-bluff) could win the pot right now, with your ${o} outs as a backup.`);
      if (action === 'call' && (o ?? 0) >= 4 && e.street !== 'river' && need > 0 && eq < need + .04 && eq >= need - .08) tune.push(`This was close. Calls like this pay off when you'll win more later if you hit, so they work best against players who pay off big hands.`);
      if (action === 'check' && lastToAct && e.street === 'river' && eq >= .5 && eq < .7 && calls) tune.push(`Thin value: ${main.name} calls with worse hands a lot. A small bet (about a third of the pot) would probably get paid.`);
      if (action === 'check' && lastToAct && e.street !== 'river' && eq < .5 && folds && opps.length === 1) tune.push(`${main.name} folds to bets ${pct(mr.foldRate)} of the time tonight. A small bet here could have taken the pot.`);
      if (action === 'check' && e.street === 'flop' && youRaisedPre && opps.length === 1 && eq >= .35 && eq < .7) tune.push(`You raised before the flop, so a follow-up bet now is believable and often wins the pot straight away.`);
      if (action === 'fold' && st.verdict === 'good' && need > 0 && eq >= need - .05) tune.push(`This was close to a call: you needed ${oneIn(need)} and had ${oneIn(eq)}. Folding is defensible, but don't fold any tighter than this.`);
      if (action === 'fold' && mr && mr.shownBig.length >= 2 && mr.bluffy >= .4) tune.push(`Keep in mind ${main.name} has shown bluffs after big bets tonight, so against them a call is closer than the raw odds suggest.`);
    }
    // ---- push or hold back? (fold equity: when a bet makes something happen, and when it doesn't)
    {
      const prevSt = { turn: 'flop', river: 'turn' }[e.street];
      const preOrder = order.slice(2).concat(order.slice(0, 2));
      const behind = pre ? live.filter(s => preOrder.indexOf(s) > preOrder.indexOf(0)).map(s => ({ name: names[s], vpip: tracker.read(names[s]).vpip })) : [];
      st.push = pressureLens({ pre, action, pot, toCall, bb, eq, opps: opps.map(x => x.name), foldRates: opps.map(x => tracker.read(x.name).foldRate),
        lastToAct, checkedTo: !pre && toCall === 0 && opps.some(x => checkedSt.has(x.seat)), initiative: !pre && ((e.street === 'flop' && youRaisedPre) || (prevSt && youBetStreet[prevSt])),
        tex, street: e.street, outs: o ?? 0, behind, late: pre && ix(0) >= n - 3 && start?.sbSeat !== 0 && start?.bbSeat !== 0, blind: start?.sbSeat === 0,
        p: pre ? preflopPct(you) : null, limpers: [...callersPre].filter(s => !aggressors.has(s)).length, raisedPre, allin: !!e.allin });
      const P = st.push;
      if (P && (st.kind === 'bluff_ok' || st.kind === 'bluff_bad')) {
        const multiN = opps.length;
        if (P.call === 'push') Object.assign(st, { kind: 'bluff_ok', verdict: 'good', title: 'Correct spot to bluff' });
        else if (P.call === 'hold') Object.assign(st, { kind: 'bluff_bad', verdict: weight > 1 ? 'leak' : 'ok', title: multiN > 1 ? 'Bluffed into several players' : 'A bluff that was unlikely to work' });
        else Object.assign(st, { kind: 'bluff_ok', verdict: 'tune', title: 'A marginal bluff' });
        st.why = `With ${words} you were behind (you'd win ${oneIn(eq)} if called), so this bet needed folds to make money.`;
      }
      if (P && !P.fits) {
        if (P.call === 'push' && P.youDid === 'passive') st.title = { fold: 'Folded a pot you could have taken', check: 'Checked when a bet would likely win it', call: 'Called when a raise would likely win it' }[action] ?? st.title;
        else if (P.call === 'hold' && P.youDid === 'aggressive' && st.kind !== 'bluff_bad') st.title = `${st.title} — but pushing here rarely works`;
        if (st.verdict === 'good') st.verdict = 'tune';
      }
    }
    // ---- who you're up against: the other players' patterns tonight
    {
      const fair = 1 / (opps.length + 1);
      st.opp = opponentLens({ pre, street: e.street, action, p: pre ? preflopPct(you) : null, eq, need, toCall, isSB: start?.sbSeat === 0, isBB: start?.bbSeat === 0,
        late: ix(0) >= n - 3, opener: opener != null ? { seat: opener, name: names[opener] } : null, openerFirstIn, openerLate, raisedPre,
        limpers: [...callersPre].filter(s => !aggressors.has(s)).length, limperNames: [...callersPre].filter(s => !aggressors.has(s) && !folded.has(s)).map(s => names[s]),
        villain, villainIsPreRaiser: streetAgg != null && streetAgg === preRaiser, facingFirstBet: toCall > 0 && streetBets === 1, tracker,
        youVpip: tracker.you.dealt ? tracker.you.vpip / tracker.you.dealt : 0, youDealt: tracker.you.dealt,
        decent: !pre && eq >= fair + .03, draw: (o ?? 0) >= 8 && e.street !== 'river', headsUp: opps.length === 1 });
      if (st.opp && !st.opp.fits && st.verdict === 'good') { st.verdict = 'tune'; st.title = `${st.title} — but against ${st.opp.who}, ${st.opp.recTxt}`; }
    }
    // ---- how this action follows from your earlier ones (the story your line tells)
    {
      const fair = 1 / (opps.length + 1), vName = villain ?? (opps.length === 1 ? opps[0].name : null);
      st.line = lineLens({ line: myLine, street: e.street, action, frac: pot ? amt / Math.max(1, pot) : null, facing: pre ? raisedPre > 0 : toCall > 0,
        strong: !pre && eq >= Math.max(.62, fair + .15), decent: pre ? eq >= .5 : eq >= fair + .03, draw: (o ?? 0) >= 8 && e.street !== 'river', eq,
        opps: opps.map(x => x.name), villain: vName, vRead: vName ? tracker.read(vName) : null, scare: pre ? null : scareCard(boardBefore, board),
        preRole: myLine.some(x => x.street === 'preflop' && x.action === 'raise') ? 'raiser' : myLine.some(x => x.street === 'preflop' && x.action === 'call') ? 'caller' : null,
        multi: opps.length > 1, checkedThisStreet: opps.some(x => checkedSt.has(x.seat)), river: e.street === 'river', allin: !!e.allin, pushCall: st.push?.call ?? null });
      if (st.line && st.line.fits === false && st.verdict === 'good') st.verdict = 'tune';
      myLine.push({ street: e.street, action, frac: pot ? amt / Math.max(1, pot) : null, facing: pre ? raisedPre > 0 : toCall > 0,
        reraise: pre && raisedPre > 0 && action === 'raise', checkRaise: action === 'raise' && myLine.some(x => x.street === e.street && x.action === 'check') });
    }
    // say what you were actually facing, so each note is about this hand, not poker in general
    if (!pre && toCall > 0 && villain) {
      const r = toCall / Math.max(1, pot - toCall), sw = r < .4 ? 'small' : r < .6 ? 'about half the pot' : r < .85 ? 'about two-thirds of the pot' : r < 1.2 ? 'about the size of the pot' : 'more than the pot';
      const texW = board.length >= 3 ? (tex.paired ? ' on a paired board' : drawy ? ' on a board full of draws' : ' on a dry board') : '';
      const raisedYou = youBetStreet[e.street];
      const bigBet = r >= .6;
      const honesty = mr && mr.shownBig.length >= 2 && bigBet ? (() => { const sr = mr.shownBig.filter(c => c === 'strong' || c === 'nuts').length / mr.shownBig.length; return sr <= .34 ? ` Worth knowing: ${villain}'s big bets tonight have mostly turned out to be bluffs.` : sr >= .8 ? ` Worth knowing: every big bet we've seen ${villain} show down tonight was a real hand.` : ''; })() : '';
      st.why = `${villain} ${raisedYou ? 'raised you' : 'bet ' + sw}${texW}${aggressors.has(streetAgg) && raisedPre && e.street === 'flop' ? ' after raising before the flop' : ''}. ` + st.why + honesty;
    }
    if (action === 'bet' || action === 'raise') youBetStreet[e.street] = true;
    // the read on a player only needs saying once per hand
    if (st.read) { if (seenRead.has(villain)) st.read = null; else seenRead.add(villain); }
    if (st.tune0) { tune.unshift(st.tune0); delete st.tune0; }
    st.tune = tune;
    if (st.sizing?.off && (st.verdict === 'good' || st.verdict === 'tune')) st.title = `Right to ${action === 'raise' ? 'raise' : 'bet'}, wrong size (${st.sizing.off === 'small' ? 'too small' : 'too big'})`;
    if ((tune.length || st.sizing?.off || /^Slightly/.test(st.sizing?.label ?? '')) && st.verdict === 'good') st.verdict = 'tune';
    st.idea = IDEAS[st.kind] ?? null;
    // ---- what the coach's memory of you needs: which skill this was, what would have been better, roughly what it cost
    {
      const p = pre ? preflopPct(you) : null;
      const facing = toCall > 0 && !(pre && toCall <= 0);
      const facingRaise = pre && raisedPre > 0;
      const bbCheck = pre && action === 'check';
      const fr = opps.reduce((a, x) => a * tracker.read(x.name).foldRate, 1);
      const fair = 1 / (opps.length + 1);
      const strongHand = !pre && eq >= Math.max(.62, fair + .15), decentHand = !pre && eq >= fair + .03;
      st.ctx = { pre, facing, facingRaise, bbCheck, p, strong: strongHand, decent: decentHand, draw: (o ?? 0) >= 8 && e.street !== 'river', river: e.street === 'river', bigBet: toCall > 0 && toCall / Math.max(1, pot - toCall) >= .6, onePair: !pre && category(evaluate([...you, ...board])) === 1, multi: opps.length > 1, lastToAct };
      st.did = action; st.better = st.kind === 'bluff_bad' && toCall > 0 ? 'fold' : BETTER[st.kind] ?? null;
      st.cost = st.verdict === 'leak' || st.verdict === 'ok' ? +costFor(st.kind, { eq, need, pot, toCall, bb, amt, to, fr, p }).toFixed(1) : 0;
      // a replayable snapshot of the moment (for practice spots built from your own hands)
      const posTxt = pre ? (start?.sbSeat === 0 ? 'small blind' : start?.bbSeat === 0 ? 'big blind' : ix(0) >= n - 3 ? 'a late seat' : 'an early seat') : (lastToAct ? 'last to act' : 'first or middle to act');
      st.spot = { street: e.street, you: you.slice(), board: board.slice(), pot, toCall, bb, villain, against: opps.map(x => x.name), pos: posTxt,
        opts: toCall > 0 ? ['fold', 'call', 'raise'] : ['check', pre ? 'raise' : 'bet'], read: villain ? tracker.describe(villain) : null };
    }
    steps.push(st);
  }
  return { steps, summary: summarize(steps, hand) };
}
const cap = s => s[0].toUpperCase() + s.slice(1);
const fmtBB = (v, bb) => `${+(v / bb).toFixed(1)} big blinds`;
function verbFor(e, bb) {
  const a = e.action, x = +(e.amount / bb).toFixed(1), t = +(e.to / bb).toFixed(1);
  const st = e.street[0].toUpperCase() + e.street.slice(1);
  return `${st}: you ${a === 'fold' ? 'folded' : a === 'check' ? 'checked' : a === 'call' ? `called ${x} BB` : a === 'bet' ? `bet ${x} BB` : `raised to ${t} BB`}${e.allin ? ' (all-in)' : ''}`;
}
// the principle behind each kind of decision, explained (shown under the hand-specific note)
const IDEAS = {
  fold_strong_pre: 'The best starting hands make most of a winning player\'s profit. Folding one when nobody has shown strength gives up a spot where you\'re a big favourite — those spots are rare, so each one matters.',
  tight: 'Folding is never a disaster, but every time the price is right and you fold, you give up a small edge. Small edges, taken over and over, are what winning looks like.',
  call_pre: 'Calling before the flop is fine when the hand plays well after it: pairs that can make three of a kind, suited and connected cards that can make flushes and straights. The weaker the hand, the more it needs a good price and position.',
  flat_premium: 'With the very best hands, the money you make comes from getting more chips in before the flop, while weaker hands still want to play. Just calling lets the raiser see a cheap flop that might beat you.',
  limp_strong: 'Strong hands win more in bigger pots against fewer players. Just calling keeps the pot small and lets several weaker hands in cheaply, any of which might outdraw you.',
  call_loose_pre: 'The hands that raise are stronger than average, so the hands that call them need to be stronger too. Weak hands against a raise usually make second-best hands — the most expensive kind.',
  call_dominated: 'Hands like king-seven are dangerous against a raise because when you pair your king, the raiser often has a king with a better second card. You win small pots and lose big ones.',
  limp_weak: 'Just calling the big blind ("limping") with a weak hand is the most common leak in home games: you invite raises you can\'t call, and when you do see a flop you\'re playing a weak hand against several others.',
  limp_ok: 'Raising instead of limping gives you two ways to win: everyone folds right away, or you play a pot with the initiative — you were the one who showed strength, so a bet after the flop is believable.',
  sb_complete: 'The small blind is the worst seat at the table after the flop, because you act first every time. Weak hands lose more there than anywhere else.',
  raise_pre: 'Raising good hands is the backbone of winning poker: it builds pots when you\'re ahead and wins small pots uncontested.',
  raise_loose_pre: 'From early seats, more players still to act means more chances someone behind you has a real hand. Your raising hands should get stronger the earlier you are.',
  fold_good_odds: 'Every call is a price question: how much it costs compared with how much is in the pot. When the pot offers more than enough, folding throws away money even if you lose this particular time.',
  fold_post: 'Good folds don\'t feel like winning, but they\'re where much of the profit comes from: every bet you don\'t pay off with a losing hand is money kept.',
  call_no_odds: 'A call has to win often enough to pay for itself. If the bet is half the pot, you need to win 1 time in 4; pot-sized needs 1 in 3. Calling for less than that loses money over time, even though it sometimes wins.',
  call_strong: 'When you\'re well ahead with cards still to come, raising does two things: it makes weaker hands pay more, and it charges draws the wrong price to chase.',
  call_post: 'A call is justified only by the price: how often you need to win against how often you will. Here that comparison favoured calling.',
  missed_value: 'Strong hands make money only when someone pays them off. A check with the best hand lets worse hands off the hook (and, before the river, gives draws a free chance to beat you).',
  check_strong: 'Waiting for someone else to bet works only against aggressive players. Against most home-game players, the one who bets first gets paid.',
  check: 'Checking medium hands is a skill: it keeps the pot small when you might be behind, and lets weaker hands catch up a little or bluff into you.',
  value_bet: 'Value betting is betting because you\'re ahead and want worse hands to call. It\'s the single biggest source of profit in home games, where players call too much.',
  bet_ok: 'A bet with a decent hand does double duty: worse hands may call, and draws have to pay to chase. The catch is sizing — keep it modest so that only better hands are happy to play a big pot.',
  semibluff: 'A semi-bluff wins two ways: they fold now, or you hit your draw later. That\'s why betting a draw is often better than checking it.',
  bluff_ok: 'Good bluffs are aimed at a single player who folds often, in a spot where your bet tells a believable story.',
  bluff_bad: 'Bluffs only work against people who fold. In home games most players call too much, so the profitable adjustment is to bluff less and bet your good hands more.',
};

const TIPS = {
  fold_strong_pre: 'Raise your best starting hands every time nobody has raised yet.',
  flat_premium: 'With aces, kings, queens or ace-king, re-raise when someone raises in front of you.',
  call_loose_pre: 'Against a raise, play fewer hands: keep the ones that are clearly strong or that can make big hands cheaply (small pairs, suited aces).',
  limp_strong: 'With a strong starting hand, raise instead of just calling.',
  raise_loose_pre: 'Save raises from early seats for better hands; loosen up only when you\'re one of the last to act.',
  fold_good_odds: 'Before folding to a bet, compare "how often do I need to win?" with "how often will I win?". Small bets need very little.',
  call_no_odds: 'Before calling, ask how often you\'d need to win. A bet of half the pot needs you to win 1 time in 4; a pot-sized bet needs 1 in 3.',
  missed_value: 'When you\'re very likely ahead, bet. Worse hands will often pay you.',
  bluff_bad: 'Bluff the players who fold, not the ones who call. Tonight\'s stats tell you who is who.',
  call_strong: 'With a strong hand early in the hand, raising makes draws and weaker hands pay more.',
  call_dominated: 'Against a raise, fold hands like king-seven or queen-five; they lose the most when they "hit".',
  limp_weak: 'If a hand isn\'t worth a raise, it\'s usually worth a fold (from the big blind, a free look is fine).',
  sb_complete: 'From the small blind, fold your weakest hands instead of completing; you\'ll be first to act all hand.',
  check_strong: 'With a good hand, bet first instead of waiting for someone else to.',
};
/** for each kind of mistake, the action that would have been better */
export const BETTER = {
  fold_strong_pre: 'raise', limp_strong: 'raise', flat_premium: 'raise', limp_weak: 'fold', limp_ok: 'raise', raise_loose_pre: 'fold',
  call_loose_pre: 'fold', call_dominated: 'fold', sb_complete: 'fold', tight: 'call',
  fold_good_odds: 'call', call_no_odds: 'fold', call_strong: 'raise', missed_value: 'bet', check_strong: 'bet', bluff_bad: 'check',
};
/** a rough number of big blinds a mistake gives up on average (labelled "rough" wherever it's shown) */
function costFor(kind, { eq, need, pot, toCall, bb, amt, to, fr, p }) {
  const B = x => Math.max(0, x / bb);
  switch (kind) {
    case 'call_no_odds': return B((pot + toCall) * Math.max(0, need - eq));
    case 'fold_good_odds': return .7 * B((pot + toCall) * Math.max(0, eq - need));
    case 'tight': return .4 * B((pot + toCall) * Math.max(0, eq - need));
    case 'call_loose_pre': return 1.3 * B((pot + toCall) * Math.max(0, need - eq)) + .3;
    case 'call_dominated': return .15 * B(toCall) + .3;
    case 'fold_strong_pre': return 1.5;
    case 'limp_strong': return 1;
    case 'flat_premium': return 1 + .1 * B(toCall);
    case 'limp_weak': return .5;
    case 'limp_ok': return .2;
    case 'raise_loose_pre': return .25 * B(to);
    case 'sb_complete': return .4;
    case 'missed_value': return .25 * B(pot) * eq;
    case 'check_strong': return .15 * B(pot);
    case 'call_strong': return .2 * B(pot + toCall);
    case 'bluff_bad': return Math.max(.2, B((1 - fr) * amt * (1 - eq) - fr * pot));
    default: return 0;
  }
}
const ROUTINE = new Set(['fold_pre', 'check_bb']);
export const isRoutine = st => ROUTINE.has(st.kind) && st.verdict === 'good' && !st.tune?.length;
function summarize(steps, hand) {
  if (!steps.length) return { line: 'You didn\'t have a decision to make this hand.' };
  if (steps.every(isRoutine)) return { grade: 'A routine hand', line: steps.map(s => s.why).join(' ') };
  const leaks = steps.filter(s => s.verdict === 'leak').sort((a, b) => b.weight - a.weight);
  const oks = steps.filter(s => s.verdict === 'ok').sort((a, b) => b.weight - a.weight);
  const goods = steps.filter(s => s.verdict === 'good').sort((a, b) => b.weight - a.weight);
  const worst = leaks[0] ?? oks[0];
  const best = goods.find(s => !['fold_pre', 'check_bb', 'check'].includes(s.kind)) ?? null;
  const tunes = steps.filter(s => s.verdict === 'tune').sort((a, b) => b.weight - a.weight);
  const grade = leaks.length ? (leaks.length > 1 ? 'Costly mistakes' : 'A costly mistake') : oks.length ? (oks.length > 1 ? 'Mistakes' : 'A mistake') : tunes.length ? 'Right idea, imprecise execution' : 'No mistakes';
  const tip = worst ? TIPS[worst.kind] ?? null : tunes[0]?.tune?.[0] ?? null;
  const bestAny = best ?? tunes.find(s => !ROUTINE.has(s.kind)) ?? null;
  return { grade, best: bestAny && bestAny !== worst && !leaks.length ? bestAny.title : null, leak: worst?.title ?? null, tip: worst ? tip : null };
}

/** patterns across the night, once there's enough to go on */
export function sessionPatterns(tracker) {
  const y = tracker.you, out = [];
  if (y.dealt >= 15) {
    const v = y.vpip / y.dealt;
    if (v > .4) out.push(`You've played ${y.vpip} of ${y.dealt} hands (${pct(v)}). Solid players play about 20 to 30%; the hands you're adding are the ones that lose.`);
    else if (v < .14) out.push(`You've played only ${y.vpip} of ${y.dealt} hands (${pct(v)}). That's very tight: you can open up a little from the last seats before the button.`);
    else out.push(`You've played ${y.vpip} of ${y.dealt} hands (${pct(v)}), within the normal range.`);
  }
  const c = y.verdicts;
  const named = { call_no_odds: 'called without the odds', missed_value: 'checked a strong hand you could have bet', call_loose_pre: 'called a raise with a weak starting hand', bluff_bad: 'bluffed someone who doesn\'t fold', fold_good_odds: 'folded when the price was right', limp_weak: 'limped with a so-so hand', call_dominated: 'called a raise with an easily outkicked hand' };
  const top = Object.entries(c).filter(([k, v]) => named[k] && v >= 2).sort((a, b) => b[1] - a[1]).slice(0, 2);
  for (const [k, v] of top) out.push(`You've ${named[k]} ${v} times tonight.`);
  return out;
}
export function tallyReview(tracker, review) {
  if (!review) return;
  tracker.you.reviewed++;
  for (const s of review.steps) if (s.verdict !== 'good') tracker.you.verdicts[s.kind] = (tracker.you.verdicts[s.kind] ?? 0) + 1;
}
/** what the others turned out to have (only hands that were shown), so you can check the coach's read */
export function describeShown(hand) {
  const board = hand.board || [], out = [];
  for (const [seat, sh] of Object.entries(hand.shown || {})) {
    if (+seat === 0 || !sh?.cards) continue;
    out.push(`${hand.names?.[seat] ?? 'Someone'} showed ${sh.cards.map(cardTxt).join(' ')}${board.length >= 3 ? ` (${handWords(sh.cards, board).replace(/ \(a monster\)$/, '')})` : ''}`);
  }
  return out.length ? `How it turned out: ${out.join('; ')}.` : '';
}
export { cardTxt };
