// Remarks: table talk built from facts, not from a bag of generic lines (talk-system pilot, Dec 2026).
//
// Each pilot character keeps a notebook about you: what happened between you tonight (how often you bet when
// they checked, how often you fold to them, pots won and lost, bluffs you showed) and across nights (the all-time
// ledger, the biggest pot you've played). A rule fires only when its facts are true and specific, the most
// specific matching rule wins (Valve's "dynamic dialogue" approach), and every rule has a cooldown, so a line
// never repeats within a night and signature lines are said once ever. When no rule matches, the character
// says nothing. Silence is the default.
import { evaluate, category, RANKS, rank, suit } from '../engine/cards.js';

export const PILOT = new Set(['Duke', 'Lena']);

const cardTxt = cs => cs.map(c => { const r = RANKS[rank(c)]; return (r === 'T' ? '10' : r) + '♣♦♥♠'[suit(c)]; }).join(' ');
const rankWord = c => ({ A: 'ace', K: 'king', Q: 'queen', J: 'jack', T: 'ten', 9: 'nine', 8: 'eight', 7: 'seven', 6: 'six', 5: 'five', 4: 'four', 3: 'three', 2: 'deuce' })[RANKS[rank(c)]];
const handName = cs => { const [a, b] = cs.map(c => RANKS[rank(c)]); return a === b ? `pocket ${rankWord(cs[0])}s` : cardTxt(cs); };
const ordinalTimes = n => ({ 2: 'twice', 3: 'three times', 4: 'four times', 5: 'five times', 6: 'six times' })[n] ?? `${n} times`;
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const num = n => NUM[n] ?? String(n);
const Cap = s => s[0].toUpperCase() + s.slice(1);

export class Notebook {
  constructor() {
    this.ledger = { nights: 0, net: 0, biggest: null, biggestTold: null };   // all-time vs you: net = real money (cash games only, in cents)
    this.said = {};                                     // rule id -> { night, hand, count }
    this.night = null;
  }
  startNight(nightNo) {
    if (this.night && this.night.hands > 5) this.ledger.nights++;
    this.night = { no: nightNo, hands: 0, stabs: 0, iChecked: 0, foldsToMe: 0, myBets: 0, wonFromYou: 0, lostToYou: 0, netBB: 0,
      yourStreak: 0, lastEvent: null, bluffShown: null, shownHands: [] };
  }
  toJSON() { return { ledger: this.ledger, said: this.said, night: this.night }; }     // tonight too: that's how nights get counted
  load(j) { if (j) { this.ledger = j.ledger ?? this.ledger; this.said = j.said ?? {}; this.night = j.night ?? null; } }

  /** read one finished hand, from this character's point of view (ap.h has the actions) */
  observe(ap, ev) {
    if (!this.night) this.startNight(ap.sessions);
    const N = this.night, h = ap.h, me = ap.seat, you = ap.humanSeat, bb = h.bb || 2;
    N.lastEvent = null;
    if (you < 0 || h.startStacks?.[you] <= 0) return;
    N.hands++;
    // you bet after I checked (same street, nobody bet in between); you folded to my bet
    for (const street of ['flop', 'turn', 'river']) {
      const acts = h.acts.filter(a => a.street === street);
      let myCheck = false;
      for (const a of acts) {
        if (a.seat === me && a.action === 'check') { myCheck = true; N.iChecked++; }
        else if ((a.action === 'bet' || a.action === 'raise') && a.seat !== you) myCheck = false;
        else if (a.seat === you && a.action === 'bet' && myCheck) { N.stabs++; N.stabHand = ap.handNo; myCheck = false; }
      }
      const myBetIdx = acts.findIndex(a => a.seat === me && (a.action === 'bet' || a.action === 'raise'));
      if (myBetIdx >= 0) { N.myBets++; const yourReply = acts.slice(myBetIdx + 1).find(a => a.seat === you); if (yourReply?.action === 'fold') { N.foldsToMe++; N.foldToMeHand = ap.handNo; } }
    }
    // pots between us: both of us put money in after preflop or both reached showdown
    const net = ev.net || {};
    const bothIn = ![me, you].some(s => h.acts.some(a => a.seat === s && a.action === 'fold' && a.street === 'preflop')) &&
      [me, you].every(s => h.acts.some(a => a.seat === s && a.action !== 'fold'));
    const youWon = (net[you] ?? 0) > 0, iWon = (net[me] ?? 0) > 0;
    N.yourStreak = youWon ? N.yourStreak + 1 : 0;
    if (!bothIn) return;
    N.bothHand = ap.handNo;
    const potBB = Object.values(net).filter(x => x > 0).reduce((a, b) => a + b, 0) / bb;
    const amount = Object.values(net).filter(x => x > 0).reduce((a, b) => a + b, 0);
    const myLoss = Math.max(0, -(net[me] ?? 0));
    const cash = !!ap.director?.cash;
    if (youWon && (net[me] ?? 0) < 0) { N.lostToYou++; N.netBB += (net[me] ?? 0) / bb; if (cash) this.ledger.net += net[me]; }
    if (iWon && (net[you] ?? 0) < 0) { N.wonFromYou++; N.netBB += (-(net[you] ?? 0)) / bb; if (cash) this.ledger.net -= net[you]; }
    const yours = h.known[you], mine = ap.hole;
    const board = ev.board || [];
    // you won and showed (or were seen with) nothing: a bluff
    if (youWon && yours && board.length >= 3) {
      const cat = category(evaluate([...yours, ...board])), boardCat = board.length >= 5 ? category(evaluate(board)) : 0;
      if (cat === 0 || (cat === 1 && boardCat === 1)) N.bluffShown = { cards: yours, hand: ev.hand };
    }
    if (potBB >= 25) {
      N.lastEvent = { kind: youWon ? 'lost_big' : iWon ? 'won_big' : 'split', amount, lossAmount: myLoss, potBB, yours, mine, hand: ev.hand };
      if (!this.ledger.biggest || potBB > this.ledger.biggest.potBB) this.ledger.biggest = { potBB, youWon, yours: yours ?? null, mine, night: N.no };
    }
  }
}

// ------------------------------------------------------------------ rules
// score = how specific the facts are (higher wins). once: 'ever' | 'night' | a number of hands between uses.
// test(f) returns template variables when its facts hold, otherwise nothing.
const RULES = [
  // ---- your bluff got shown down against them
  { id: 'bluff_shown', who: 'Duke', score: 9, once: 'night', test: f => f.N.bluffShown?.hand === f.hand && { cards: cardTxt(f.N.bluffShown.cards) },
    lines: ['{cards}? You bluffed me with {cards}. I respect it. I hate it, but I respect it.', 'With {cards}! Somebody get this person a drink.'] },
  { id: 'bluff_shown', who: 'Lena', score: 9, once: 'night', test: f => f.N.bluffShown?.hand === f.hand && { cards: cardTxt(f.N.bluffShown.cards) },
    lines: ['{cards}?! Okay. Noted. Very noted.', 'You had {cards}. I folded to {cards}. Great.'] },
  // ---- big pot just now
  { id: 'lost_big', who: 'Duke', score: 7, once: 6, test: f => f.E?.kind === 'lost_big' && f.E.lossAmount >= 20 * f.bb && { amt: f.fmt(f.E.lossAmount) },
    lines: ['Fine. Take my {amt}. I\'ll be back for it.', '{amt}. I spend that on valet. Deal the cards.', 'There goes {amt}. You\'re welcome.'] },
  { id: 'won_big', who: 'Duke', score: 7, once: 20, test: f => f.E?.kind === 'won_big' && { amt: f.fmt(f.E.amount), mine: handName(f.E.mine) },
    lines: ['Thank you kindly. Put it on my tab.', '{mine}. Never fold a winner.', 'That\'s what {mine} looks like, friend.'] },
  { id: 'lost_big', who: 'Lena', score: 7, once: 6, test: f => f.E?.kind === 'lost_big' && f.E.lossAmount >= 15 * f.bb && { amt: f.fmt(f.E.lossAmount) },
    lines: ['That was {amt}. That was a lot of my {amt}.', 'Okay. I\'m fine. That\'s fine.'] },
  { id: 'won_big', who: 'Lena', score: 7, once: 20, test: f => f.E?.kind === 'won_big' && { mine: handName(f.E.mine) },
    lines: ['Sorry. I actually had it that time.', 'I had {mine}. I promise I don\'t always.'] },
  // ---- patterns tonight (need enough evidence, said once a night)
  { id: 'stabs', who: 'Duke', score: 6, once: 'night', test: f => f.N.stabHand === f.hand && f.N.stabs >= 3 && f.N.stabs / Math.max(1, f.N.iChecked) > .45 && { n: num(f.N.stabs) },
    lines: ['That\'s {n} times you\'ve bet when I checked. I see you.', 'Every time I check, you bet. That\'s {n} now.'] },
  { id: 'stabs', who: 'Lena', score: 6, once: 'night', test: f => f.N.stabHand === f.hand && f.N.stabs >= 3 && f.N.stabs / Math.max(1, f.N.iChecked) > .45 && { n: num(f.N.stabs) },
    lines: ['You bet every time I check. {n} times now. I\'m keeping track.', 'I checked, you bet. Again. That\'s {n}.'] },
  { id: 'folds_to_me', who: 'Duke', score: 5, once: 'night', test: f => f.N.foldToMeHand === f.hand && f.N.foldsToMe >= 4 && f.N.foldsToMe / Math.max(1, f.N.myBets) > .6 && { n: num(f.N.foldsToMe) },
    lines: ['You\'ve folded to me {n} times tonight. I\'m going to keep betting.', '{N} folds. Keep \'em coming.'] },
  { id: 'folds_to_me', who: 'Lena', score: 5, once: 'night', test: f => f.N.foldToMeHand === f.hand && f.N.foldsToMe >= 3 && f.N.foldsToMe / Math.max(1, f.N.myBets) > .6 && { n: num(f.N.foldsToMe) },
    lines: ['You keep folding to me. That\'s... new. I like it.'] },
  { id: 'your_streak', who: 'Duke', score: 4, once: 'night', test: f => f.N.yourStreak >= 3 && { n: num(f.N.yourStreak) },
    lines: ['{N} pots in a row. Somebody check the deck.', '{N} straight. Save some for the rest of us.'] },
  { id: 'your_streak', who: 'Lena', score: 4, once: 'night', test: f => f.N.yourStreak >= 3 && { n: num(f.N.yourStreak) },
    lines: ['That\'s {n} in a row for you. Is that normal?'] },
  { id: 'night_down', who: 'Duke', score: 3, once: 'night', test: f => f.N.netBB <= -60 && { amt: f.fmt(-f.N.netBB * f.bb) },
    lines: ['You\'re up {amt} on me tonight. That\'s a rounding error. Shuffle up.'] },
  { id: 'night_down', who: 'Lena', score: 3, once: 'night', test: f => f.N.netBB <= -40 && { amt: f.fmt(-f.N.netBB * f.bb) },
    lines: ['I\'m down {amt} to you tonight. I\'m going to need a minute.'] },
  // ---- what they've noticed about you, as a number (only once they've seen enough)
  { id: 'your_vpip', who: 'Lena', score: 4, once: 'ever', test: f => f.N.bothHand === f.hand && f.m && f.m.handsSeen >= 40 && (f.m.get('vpip') > .4 || f.m.get('vpip') < .18) && { pct: Math.round(100 * f.m.get('vpip') / 5) * 5, word: f.m.get('vpip') > .4 ? 'a lot of' : 'hardly any' },
    lines: ['You play {word} hands. Like, {pct}% of them? I\'ve been counting.'] },
];

// ---- said when they sit down: the all-time ledger and the biggest pot you've played
const GREETINGS = [
  { id: 'greet_up', who: 'Duke', score: 6, test: f => f.cash && f.L.nights >= 1 && f.L.net >= 15 * f.bbNow && { amt: f.money(f.L.net) },
    lines: ['Look who\'s back. I\'m up {amt} on you, all-time. Not that I count.', 'My favorite customer. {amt} and counting.'] },
  { id: 'greet_down', who: 'Duke', score: 6, test: f => f.cash && f.L.nights >= 1 && f.L.net <= -15 * f.bbNow && { amt: f.money(-f.L.net) },
    lines: ['You\'re into me for {amt}, all-time. Tonight I collect.', 'I owe you {amt} from before. Let\'s fix that.'] },
  { id: 'greet_biggest', who: 'Duke', score: 7, test: f => f.L.biggest && f.L.biggest.night < f.night && f.L.biggest.yours && f.L.biggestTold !== f.L.biggest.potBB + ':' + f.L.biggest.night && { yours: handName(f.L.biggest.yours), won: f.L.biggest.youWon },
    lines: [f => f.won ? 'Still thinking about your {yours} from last time. Still mad.' : 'Remember your {yours}? I do. Fondly.'] },
  { id: 'greet_up', who: 'Lena', score: 6, test: f => f.cash && f.L.nights >= 1 && f.L.net >= 10 * f.bbNow && { amt: f.money(f.L.net) },
    lines: ['I think I\'m up {amt} on you overall. Somehow.'] },
  { id: 'greet_down', who: 'Lena', score: 6, test: f => f.cash && f.L.nights >= 1 && f.L.net <= -10 * f.bbNow && { amt: f.money(-f.L.net) },
    lines: ['You\'ve taken {amt} off me so far. I\'ve been practicing.', 'Hi. You owe me {amt}, emotionally.'] },
  { id: 'greet_biggest', who: 'Lena', score: 7, test: f => f.L.biggest && f.L.biggest.night < f.night && f.L.biggest.yours && f.L.biggestTold !== f.L.biggest.potBB + ':' + f.L.biggest.night && { yours: handName(f.L.biggest.yours), won: f.L.biggest.youWon },
    lines: [f => f.won ? 'I still think about your {yours}. Like, at night.' : 'Last time I beat your {yours}. I told everyone.'] },
];

const fill = (line, vars) => (typeof line === 'function' ? line(vars) : line).replace(/\{(\w+)\}/g, (_, k) => k === 'N' ? Cap(String(vars.n ?? '')) : String(vars[k] ?? ''));

function pick(ap, rules, f, { tag } = {}) {
  const nb = ap.notes, said = nb.said;
  const cands = [];
  for (const r of rules) {
    if (r.who !== ap.name) continue;
    const key = r.id, s = said[key];
    if (s) {
      if (r.once === 'ever') continue;
      if ((r.once === 'night' || tag === 'greet') && s.night === f.night) continue;
      if (typeof r.once === 'number' && s.night === f.night && f.hand - s.hand < r.once) continue;
    }
    if (r.id === 'greet_biggest' && ap.director?._toldBiggest) continue;   // one person brings up the old pot, not everyone
    const vars = r.test(f); if (!vars) continue;
    cands.push({ r, vars });
  }
  if (!cands.length) return null;
  cands.sort((a, b) => b.r.score - a.r.score);
  const { r, vars } = cands[0];
  const prev = said[r.id];
  // rotate variants so a rule never repeats its last wording
  const i = ((prev?.count ?? Math.floor(ap.rng.next() * r.lines.length)) + 1) % r.lines.length;
  said[r.id] = { night: f.night, hand: f.hand, count: i };
  if (r.id === 'greet_biggest' && ap.director) ap.director._toldBiggest = true;
  if (r.id === 'greet_biggest') nb.ledger.biggestTold = nb.ledger.biggest.potBB + ':' + nb.ledger.biggest.night;
  return fill(r.lines[i], { ...vars, ...vars });
}

function facts(ap, hand) {
  const nb = ap.notes;
  const fmt = ap.director?.fmt ?? (c => `${Math.round(c)} chips`);
  const you = ap.humanSeat;
  const money = c => `$${(c / 100).toFixed(c % 100 ? 2 : 0)}`;
  return { N: nb.night, L: nb.ledger, E: nb.night?.lastEvent, hand, night: nb.night?.no ?? ap.sessions, bb: ap.h.bb || 2, fmt, money,
    cash: !!ap.director?.cash, bbNow: ap.director?.bb ?? 2,
    m: you >= 0 ? ap.models[ap.humanName] : null };
}

/** after a hand: a remark only if something specific and true is worth saying (chattier characters say more of them) */
export function afterHandRemark(ap, hand) {
  if (!ap.notes.night) return null;
  const f = facts(ap, hand);
  const p = .55 + .45 * ap.traits.chattiness;
  if (ap.rng.next() > p) return null;
  return pick(ap, RULES, f);
}
export function greetingRemark(ap) {
  if (!ap.notes.night) ap.notes.startNight(ap.sessions);
  return pick(ap, GREETINGS, facts(ap, 0), { tag: 'greet' });
}

// ---- while acting: only when a fact from tonight makes the line true; otherwise they act in silence
// (the betting itself, its size and its timing, still carry the tells)
const ACT_RULES = [
  { id: 'act_stab_call', who: 'Duke', score: 6, once: 'night', test: f => f.stabNow && f.N.stabs >= 2 && (f.kind === 'call' || f.kind === 'raise') && { n: num(f.N.stabs + 1) },
    lines: ['That\'s {n} times. Not this one.', '{N} times you bet into my check. I\'m calling.'] },
  { id: 'act_stab_call', who: 'Lena', score: 6, once: 'night', test: f => f.stabNow && f.N.stabs >= 2 && (f.kind === 'call' || f.kind === 'raise') && { n: num(f.N.stabs + 1) },
    lines: ['Again? ...Call.', 'You always do this. Call.'] },
  { id: 'act_payback', who: 'Duke', score: 5, once: 'night', test: f => f.vsYou && f.kind === 'raise' && (f.cls === 'nuts' || f.cls === 'strong') && f.N.netBB <= -40 && {},
    lines: ['Payback time.', 'Let\'s get some of that back.'] },
  { id: 'act_fold_again', who: 'Lena', score: 4, once: 'night', test: f => f.vsYou && f.kind === 'fold' && f.street !== 'preflop' && f.N.foldsToYou >= 3 && {},
    lines: ['I fold to you too much. I know. Fold.'] },
];
export function actionRemark(ap, d, view) {
  const N = ap.notes.night; if (!N) return null;
  const you = ap.humanSeat, acts = ap.h.acts.filter(a => a.street === view.street);
  const myCheck = acts.findIndex(a => a.seat === ap.seat && a.action === 'check');
  const stabNow = myCheck >= 0 && acts.slice(myCheck + 1).some(a => a.seat === you && a.action === 'bet');
  const vsYou = d.target === you || acts.some(a => a.seat === you && (a.action === 'bet' || a.action === 'raise'));
  N.foldsToYou ??= 0;
  const f = { ...facts(ap, view.hand), stabNow, vsYou, kind: d.kind, cls: d.cls, street: view.street };
  const out = pick(ap, ACT_RULES, f);
  if (d.kind === 'fold' && vsYou && view.street !== 'preflop') N.foldsToYou++;
  return out;
}
