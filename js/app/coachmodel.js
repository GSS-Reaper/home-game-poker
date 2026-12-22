// The coach's memory of how YOU play (research round 5, "Coaching research.md", rules 164–205).
// It never resets with a table or a session. Every hand adds to:
//   - your numbers by spot (hands played, raises, limps, re-raises, c-bets, showdowns...), always with the sample size
//   - every reviewed decision, tagged with a topic (a "leak" family), a verdict, and a rough cost in big blinds
//   - per-topic error rates that weight recent play more, shrunk toward a prior so a few hands can't fool it
//   - how you play right after a big loss and late in long sessions (tilt and fatigue, measured, never guessed)
//   - practice spots built from your own decisions, scheduled with spaced repetition
// It then turns that into: one personal line on a hand review, a focus you choose, practice sets, and the Coach tab.
import { evaluate, category } from '../engine/cards.js';
import { preflopPct, handClass } from '../ap/perception.js';

const V = 1;
const MAX_DECISIONS = 300, MAX_SPOTS = 150, MAX_SESSIONS = 60;
const TOPIC_HALF = 60;                         // a topic's error rate weights its last ~60 chances most
const HAND_HALF = 600;                          // cost per 100 hands weights the last ~600 hands most
const lam = h => Math.pow(2, -1 / h);
const PRIOR_E = .2, PRIOR_W = 6;                // shrink error rates toward "decent" (1 in 5) with 6 chances' weight
export const TILT_PLAN = 'If I lose a big pot, then for the next 3 hands I only play strong hands.';
const BIG_LOSS_BB = 20, TILT_WINDOW = 12, LATE_HAND = 80;
const NEW_PHASE = 300;                          // first 300 reviewed decisions: more encouragement, more direct fixes
const BOXES = [1, 3, 7, 16, 35];                // days between practice reviews (Leitner boxes)
const DAY = 864e5;

// ------------------------------------------------------------------ topics: the leak families the coach can focus on
// opp: does this decision count as a chance to get this right?  err: which mistake kinds count against it
export const TOPICS = {
  strong_pre: { level: 1, title: 'Not raising your best hands', verb: 'played a top hand too softly',
    good: 'You raise your best starting hands', opp: s => s.ctx.pre && s.ctx.p >= .8 && !s.ctx.bbCheck,
    err: k => k === 'fold_strong_pre' || k === 'limp_strong' || k === 'flat_premium',
    plan: 'If I have a big pair, ace-king or ace-queen, then I raise — and re-raise if someone raised first.',
    ask: 'With a hand this good, how do you get more money in while you\'re ahead?' },
  loose_vs_raise: { level: 1, title: 'Calling raises with weak hands', verb: 'called a raise with a hand that usually loses',
    good: 'You let go of weak hands when someone raises', opp: s => s.ctx.pre && s.ctx.facingRaise,
    err: k => k === 'call_loose_pre' || k === 'call_dominated',
    plan: 'If someone has raised and my hand isn\'t a pair, an ace with a card of the same suit, or two big cards, then I fold.',
    ask: 'When this hand hits, how often does the raiser have the same card with a better partner?' },
  loose_open: { level: 1, title: 'Just calling, and loose raises', verb: 'just called or raised with a hand that should fold',
    good: 'You open the pot with the right hands', opp: s => s.ctx.pre && !s.ctx.facingRaise && !s.ctx.bbCheck && s.ctx.p < .8,
    err: k => k === 'limp_weak' || k === 'raise_loose_pre' || k === 'sb_complete' || k === 'limp_ok',
    plan: 'If nobody has raised, then I raise or fold — no just calling — and save weaker raises for the last two seats.',
    ask: 'If this isn\'t worth a raise, what is it worth?' },
  price_calls: { level: 2, title: 'Calling bets at too high a price', verb: 'called a bet that cost too much',
    good: 'You check the price before calling', opp: s => !s.ctx.pre && s.ctx.facing && !s.ctx.river,
    err: k => k === 'call_no_odds',
    plan: 'If I face a bet, then before calling I compare how often I need to win (half the pot → 1 in 4, the whole pot → 1 in 3) with how often I will.',
    ask: 'How often did you need to win here, and how often would you?' },
  river_payoffs: { level: 2, title: 'Paying off river bets', verb: 'paid off a river bet you were usually beaten by',
    good: 'You make good river decisions against bets', opp: s => !s.ctx.pre && s.ctx.facing && s.ctx.river,
    err: k => k === 'call_no_odds',
    plan: 'If someone bets big on the river and I have one pair, then I ask: what worse hand would bet this, and does this player ever bluff?',
    ask: 'Which worse hands would make this bet? Which bluffs?' },
  overfolding: { level: 2, title: 'Folding when the price is right', verb: 'folded when the price was good enough to call',
    good: 'You don\'t fold too easily', opp: s => s.ctx.facing && (!s.ctx.pre || s.ctx.facingRaise),
    err: k => k === 'fold_good_odds' || k === 'tight',
    plan: 'If the bet is small, then I remember how little I need: a third of the pot needs 1 win in 5; half the pot, 1 in 4.',
    ask: 'How small was the bet, and how little did you need to win?' },
  missed_value: { level: 3, title: 'Not betting your good hands', verb: 'checked or just called with a hand that should bet',
    good: 'You bet your good hands', opp: s => !s.ctx.pre && s.ctx.strong,
    err: k => k === 'missed_value' || k === 'check_strong' || k === 'call_strong',
    plan: 'If I\'m probably ahead, then I bet or raise — worse hands will pay me.',
    ask: 'Which worse hands would have paid you if you\'d bet?' },
  bad_bluffs: { level: 4, title: 'Bluffing the wrong players', verb: 'bluffed someone who wasn\'t going to fold',
    good: 'You pick good spots to bluff', opp: s => !s.ctx.pre && !s.ctx.decent && !s.ctx.draw && (!s.ctx.facing || s.did === 'raise'),
    err: k => k === 'bluff_bad',
    plan: 'If I want to bluff, then I check who I\'m up against: one player, who folds a lot. Never into two or more players.',
    ask: 'Does this player fold often enough for a bluff to work?' },
  bet_sizing: { level: 2, title: 'Bet sizes that don\'t fit the job', verb: 'chose a bet size that didn\'t fit what the bet was for',
    good: 'You size your bets well', opp: s => !!s.sizing && !/^All-in/.test(s.sizing.label ?? ''),
    err: () => false,                     // counted separately: a well-chosen bet can still be the wrong size
    plan: 'Before I bet, I ask what the bet is for. With a strong hand: the biggest size a worse hand will still call. Bluffing: the smallest size that tells the story.',
    ask: 'What is this bet for — getting called by worse, or getting a fold — and what size does that job best?' },
  missed_pressure: { level: 3, title: 'Not pushing when the pot is there to take', verb: 'checked or folded in a spot where a bet would usually have won the pot',
    good: 'You take pots when they\'re there for the taking', opp: s => s.push?.call === 'push',
    err: () => false,
    plan: 'If one player checks to me, folds a lot, and I have a story or a draw, then I bet to take it.',
    ask: 'Who here is likely to give up if you bet — and does your bet tell a believable story?' },
  forcing_it: { level: 3, title: 'Forcing the action when it won\'t work', verb: 'pushed in a spot where folds were unlikely',
    good: 'You hold back when pressure won\'t work', opp: s => s.push?.call === 'hold' && s.kind !== 'bluff_bad',
    err: () => false,
    plan: 'If several players are in, or my opponent calls a lot, then I stop trying to make something happen and play my cards.',
    ask: 'Is anyone here actually likely to fold?' },
};
TOPICS.line_logic = { level: 3, title: 'Lines that don\'t add up', verb: 'followed one action with another that didn\'t fit the story',
  good: 'Your actions tell a consistent story', opp: s => s.line != null && s.line.fits != null, err: () => false,
  plan: 'Before each action after the first, I ask: what have I been representing, and does this action continue that story for the hand I actually have?',
  ask: 'What did your earlier actions say about your hand, and does this one fit?' };
TOPICS.adjusting = { level: 3, title: 'Not adjusting to how others play', verb: 'played the same way against a player whose habits called for a different play',
  good: 'You adjust to the players in front of you', opp: s => s.opp != null, err: () => false,
  plan: 'Before I act, I ask who I\'m up against and what they\'ve been doing tonight: stealing, re-raising, betting every flop, or only playing big hands.',
  ask: 'What has this player been doing all night, and what does that make their bet mean?' };
// "where you've been" phrases for each topic, used when a review connects a decision to your overall pattern
const SPOT_WORDS = {
  strong_pre: ['top starting hands', 'played it too softly'], loose_vs_raise: ['times you faced a raise before the flop', 'called with a hand that usually loses'],
  loose_open: ['hands nobody had raised yet', 'just called or raised with a hand that should have been folded'], price_calls: ['bets you faced before the river', 'called when it cost too much'],
  river_payoffs: ['river bets you faced', 'paid off with a hand that was usually beaten'], overfolding: ['bets you faced', 'folded when the price was good enough to call'],
  missed_value: ['strong hands after the flop', 'checked or just called instead of betting'], bad_bluffs: ['bets without a real hand', 'bluffed someone who wasn\'t going to fold'],
  bet_sizing: ['bets and raises', 'picked a size that didn\'t fit the job'], missed_pressure: ['spots where a bet would likely have taken the pot', 'checked or folded instead of betting'],
  forcing_it: ['spots where pushing was unlikely to work', 'pushed anyway'], line_logic: ['follow-up actions', 'chose a follow-up that didn\'t fit your earlier actions'], adjusting: ['spots shaped by an opponent\'s habits', 'didn\'t adjust to them'] };
// does this decision count as a miss for a topic? (sizing and pressure are judged alongside the main verdict)
const sideErr = (t, st) => t === 'bet_sizing' ? (st.sizing?.off ? .5 : /^Slightly/.test(st.sizing?.label ?? '') ? .25 : 0) : t === 'missed_pressure' ? (st.push?.call === 'push' && st.push.youDid === 'passive' ? .5 : 0)
  : t === 'forcing_it' ? (st.push?.call === 'hold' && st.push.youDid === 'aggressive' ? .5 : 0) : t === 'line_logic' ? (st.line?.fits === false ? .5 : 0) : t === 'adjusting' ? (st.opp && !st.opp.fits ? .5 : 0) : null;
const sideCost = (t, st) => t === 'bet_sizing' ? (st.sizing?.cost ?? 0) : (t === 'missed_pressure' || t === 'forcing_it') ? Math.max(0, Math.abs(st.push?.diffBB ?? 0) * .5) : t === 'line_logic' ? (st.line?.fits === false ? .4 * (st.weight ?? 1) : 0) : t === 'adjusting' ? (st.opp && !st.opp.fits ? .5 * (st.weight ?? 1) : 0) : null;
export const topicsOf = st => st.ctx ? Object.keys(TOPICS).filter(t => TOPICS[t].opp(st)) : [];
/** the one topic a mistake belongs to (a river call without odds is "river_payoffs", not "price_calls") */
const SOFT_ERR = new Set(['limp_ok']);           // "good, could be sharper" plays that still count half against a topic
export function errTopicOf(st) { if (!st.ctx || !(st.verdict === 'leak' || st.verdict === 'ok' || SOFT_ERR.has(st.kind))) return null; return topicsOf(st).find(t => TOPICS[t].err(st.kind)) ?? null; }
const weightOf = (v, kind) => v === 'leak' ? 1 : v === 'ok' ? .5 : SOFT_ERR.has(kind) ? .5 : 0;

// ------------------------------------------------------------------ reference bands for a solid home-game player (6-handed)
export const BANDS = {
  vpip: { lo: .20, hi: .30, label: 'Hands you play', min: 30 },
  pfr: { lo: .14, hi: .24, label: 'Hands you raise before the flop', min: 30 },
  limp: { lo: 0, hi: .06, label: 'Just calling the big blind', min: 30, of: 'limpOpp' },
  threebet: { lo: .05, hi: .14, label: 'Re-raising when someone raised', min: 25, of: 'raiseFaced' },
  af: { lo: 1.5, hi: 3.5, label: 'Bets and raises per call after the flop', min: 25, ratio: true },
  cbet: { lo: .45, hi: .75, label: 'Following up a raise with a bet on the flop', min: 12, of: 'cbetOpp' },
  foldToBet: { lo: .35, hi: .55, label: 'Folding when someone bets after the flop', min: 15, of: 'facedBet' },
  wtsd: { lo: .24, hi: .34, label: 'Staying to the end after seeing the flop', min: 20, of: 'sawFlop' },
};

// stat patterns that are leaks in their own right; cost = rough BB/100 per percentage point outside the solid range (est.)
const PATTERNS = [
  { key: 'too_loose', stat: 'vpip', dir: 'high', topics: ['loose_open', 'loose_vs_raise'], title: 'Playing too many hands', cost: 1 },
  { key: 'limping', stat: 'limp', dir: 'high', topics: ['loose_open'], title: 'Just calling instead of raising', cost: .1 },
  { key: 'passive', stat: 'af', dir: 'low', topics: ['missed_value'], title: 'Calling instead of betting', cost: 3 },
  { key: 'sticky', stat: 'foldToBet', dir: 'low', topics: ['price_calls', 'river_payoffs'], title: 'Calling too many bets', cost: .2 },
  { key: 'weak_fold', stat: 'foldToBet', dir: 'high', topics: ['overfolding'], title: 'Folding too often to bets', cost: .2 },
  { key: 'no_reraise', stat: 'threebet', dir: 'low', topics: ['strong_pre'], title: 'Hardly ever re-raising', cost: .15 },
];

function fresh() {
  return { v: V, startedAt: Date.now(), hands: 0, handsD: 0, sessions: 0, reviewed: 0,
    stats: { dealt: 0, vpip: 0, pfr: 0, limp: 0, limpOpp: 0, threebet: 0, raiseFaced: 0, foldToRaise: 0, aggPost: 0, callPost: 0,
      cbet: 0, cbetOpp: 0, facedBet: 0, foldToBet: 0, sawFlop: 0, wtsd: 0, wsd: 0, stab: 0, stabOpp: 0,
      bigBets: 0, bigBetsWeak: 0, postRaises: 0, postRaisesStrong: 0, riverBigCall: 0, riverBigCallWon: 0, netBB: 0,
      pos: { early: { dealt: 0, vpip: 0, pfr: 0 }, late: { dealt: 0, vpip: 0, pfr: 0 }, blinds: { dealt: 0, vpip: 0, pfr: 0 } } },
    topics: {}, kinds: {}, habit: {}, decisions: [], spots: [], sessionsLog: [], focus: null, retired: [],
    tilt: { windows: 0, after: blankBucket(), base: blankBucket() }, late: { early: { n: 0, w: 0 }, late: { n: 0, w: 0 } } };
}
// round 6 additions (kept outside fresh() so older saved models pick them up too)
function upgrade(d) {
  d.prefs ??= { detail: 'full', ask: false, skips: 0 };
  if (!d.prefs.v4) { d.prefs.detail = 'full'; d.prefs.ask = false; d.prefs.v4 = 1; }
  if (!d.prefs.v5) { d.prefs.detail = 'short'; d.prefs.v5 = 1; }   // v2.28: reviews lead with the key decision, the full breakdown opens on tap   // player feedback: no ask-first, explain fully
  d.sizes ??= {};                                                                  // your bet sizes by purpose (value, thin, semi, bluff, preflop)
  d.calib ??= { self: { n: 0, match: 0, over: 0, under: 0 }, sure: { n: 0, right: 0 }, unsure: { n: 0, right: 0 } };   // rule 209
  d.prac ??= [];                                                                  // last 20 practice answers (1 right / 0 wrong), rule 215
  d.disputes ??= 0; d.tiltPlan ??= null; d.relapse ??= {};
  // v2.32: until now the pressure check expected steals to work far too often and never counted your raises, so its record means nothing:
  // start it again, drop the practice spots and the focus that came from it
  if (!d.prefs.v32) {
    d.prefs.v32 = 1; d.topics.missed_pressure = topicRec(); d.pushes = { ...(d.pushes ?? { hold: 0, holdForced: 0 }), push: 0, pushTaken: 0 };
    d.spots = d.spots.filter(x => x.topic !== 'missed_pressure'); if (d.focus?.topic === 'missed_pressure') d.focus = null;
  }
  for (const x of d.spots) x.stab ??= x.box ? BOXES[x.box] : 0;                // Leitner box → memory strength in days
}
function blankBucket() { return { dealt: 0, vpip: 0, acts: 0, aggr: 0, ms: 0, msN: 0, dec: 0, errW: 0 }; }
function topicRec() { return { opp: 0, err: 0, n: 0, nErr: 0, cost: 0, costD: 0, recent: [] }; }

export class YouModel {
  constructor(state) {
    if (!state.coach || state.coach.v !== V) state.coach = fresh();
    this.d = state.coach;
    for (const t of Object.keys(TOPICS)) this.d.topics[t] ??= topicRec();
    upgrade(this.d);
    this.sess = null;
  }
  get phase() { return this.d.reviewed < NEW_PHASE ? 'new' : 'experienced'; }

  // ================================================================ sessions
  startSession({ mode, sid }) {
    this.sess = { sid, mode, at: Date.now(), hands: 0, dec: 0, errW: 0, cost: 0, netBB: 0, since: 99, lastLoss: 0, topicCost: {}, focusRight: 0, focusN: 0, best: null };
    this.d.sessions++;
  }
  /** close the session: log it and return what the recap should say */
  endSession() {
    const s = this.sess; if (!s || !s.hands) { this.sess = null; return null; }
    const score = s.dec ? 1 - s.errW / s.dec : null;
    const top = Object.entries(s.topicCost).sort((a, b) => b[1] - a[1])[0];
    const lesson = top && top[1] >= 1 ? { topic: top[0], title: TOPICS[top[0]].title, plan: TOPICS[top[0]].plan, costBB: Math.round(top[1]) } : null;
    const rec = { at: s.at, mode: s.mode, hands: s.hands, dec: s.dec, score: score == null ? null : +score.toFixed(3), cost: +s.cost.toFixed(1), netBB: Math.round(s.netBB),
      focus: this.d.focus ? { topic: this.d.focus.topic, right: s.focusRight, n: s.focusN } : null };
    this.d.sessionsLog.push(rec); if (this.d.sessionsLog.length > MAX_SESSIONS) this.d.sessionsLog.shift();
    this.sess = null;
    const t = this.tilt();
    const tiltOffer = !this.d.tiltPlan && !!t && (t.looser || t.sloppier);
    const plan = this.d.tiltPlan && (s.planK || s.planB) ? { kept: s.planK ?? 0, broke: s.planB ?? 0 } : null;
    return { ...rec, lesson, best: s.best, tiltOffer, plan, focusOffer: lesson && this.d.focus?.topic !== lesson.topic ? lesson.topic : null };
  }

  // ================================================================ every hand
  /**
   * hand: the UI's per-hand record. review: reviewHand() output (or null). ctx: { handNo, think: [ms per your decision] }
   * Adds everything to the model, then writes personal lines onto the review (st.history, review.personal).
   */
  addHand(hand, review, ctx = {}) {
    const d = this.d, s = this.sess;
    const start = hand.events?.find(e => e.type === 'hand_start');
    const bb = start?.bb ?? 20;
    if (!hand.you || !(start?.stacks?.[0] > 0)) return;
    const net = ((hand.end?.[0] ?? 0) - (hand.start?.[0] ?? 0)) / bb;
    d.hands++; d.handsD = d.handsD * lam(HAND_HALF) + 1;
    for (const t of Object.values(d.topics)) t.costD *= lam(HAND_HALF);
    d.stats.netBB += net;
    // where in the tilt window is this hand? (counted from the last hand you lost 20+ big blinds)
    const since = s ? s.since : 99;
    const inWindow = since >= 1 && since <= TILT_WINDOW;
    const bucket = inWindow ? d.tilt.after : d.tilt.base;
    const handNo = ctx.handNo ?? (s ? s.hands + 1 : 1);
    this.tallyStats(hand, start, bucket, ctx.think ?? []);
    // ---- decisions
    const steps = review?.steps ?? [];
    const personal = [];
    let handErr = 0, handCostly = null;
    steps.forEach((st, i) => {
      if (!st.ctx) return;
      const routine = (st.kind === 'fold_pre' || st.kind === 'check_bb') && st.verdict === 'good';
      const w = weightOf(st.verdict, st.kind);
      const errT = errTopicOf(st);
      // habit check before this decision is counted (is this unusual for you?)
      if (st.ctx.pre && !st.ctx.bbCheck) st.unusual = this.habitNote(st);
      // topics this decision was a chance at
      for (const t of topicsOf(st)) {
        const r = d.topics[t], se = sideErr(t, st), e = se ?? (errT === t ? w : 0);
        const c = sideCost(t, st) ?? st.cost;
        (st.missed ??= {})[t] = !!e;
        r.opp = r.opp * lam(TOPIC_HALF) + 1; r.err = r.err * lam(TOPIC_HALF) + e; r.n++;
        if (e) { r.nErr++; r.cost += c; r.costD += c; r.lastErrAt = Date.now(); }
        r.recent.push(e ? 0 : 1); if (r.recent.length > 20) r.recent.shift();
        if (d.focus?.topic === t) { d.focus.hist.push(e ? 0 : 1); if (d.focus.hist.length > 30) d.focus.hist.shift(); if (s) { s.focusN++; if (!e) s.focusRight++; } }
      }
      if (routine) return;
      d.reviewed++;
      if (st.kind) { const k = (d.kinds[st.kind] ??= { n: 0, cost: 0 }); k.n++; k.cost += st.cost || 0; }
      bucket.dec++; bucket.errW += w;
      (handNo >= LATE_HAND ? d.late.late : d.late.early).n++; (handNo >= LATE_HAND ? d.late.late : d.late.early).w += w;
      if (s) { s.dec++; s.errW += w; s.cost += st.cost || 0; if (errT) s.topicCost[errT] = (s.topicCost[errT] ?? 0) + (st.cost || 0);
        if ((st.verdict === 'good' || st.verdict === 'tune') && !st.ctx.bbCheck && st.kind !== 'fold_pre' && st.kind !== 'check' && (!s.best || st.weight > s.best.weight)) s.best = { title: st.title, weight: st.weight, hand: hand.id }; }
      handErr += w;
      if (w && (!handCostly || st.cost > handCostly.cost)) handCostly = st;
      // remember the decision (light record) and, for mistakes and some good plays, a practice spot
      const id = `${hand.id}.${i}.${(Date.now() % 1e7).toString(36)}`;
      st.decId = id;
      d.decisions.push({ id, w, at: Date.now(), hand: hand.id, street: st.street, kind: st.kind, topic: errT, verdict: st.verdict, cost: st.cost, did: st.did, better: st.better, after: inWindow, late: handNo >= LATE_HAND });
      if (d.decisions.length > MAX_DECISIONS) d.decisions.shift();
      const goodContrast = (st.verdict === 'good' || st.verdict === 'tune') && topicsOf(st).length && st.weight > .9 && !['fold_pre', 'check_bb'].includes(st.kind) && Math.random() < .35;
      if (st.spot && ((w && st.better && (st.cost >= .3 || st.verdict === 'leak')) || goodContrast)) this.addSpot(st, hand, net, id);
      if (st.opp) {
        const z = ((d.vsOpp ??= {})[st.opp.kind] ??= { n: 0, fit: 0, fold: 0 });
        z.n++; if (st.opp.fits) z.fit++; if (st.did === 'fold') z.fold++;
      }
      if (st.push && st.push.call !== 'close') {
        const z = (d.pushes ??= { push: 0, pushTaken: 0, hold: 0, holdForced: 0 });
        if (st.push.call === 'push') { z.push++; if (st.push.youDid === 'aggressive') z.pushTaken++; } else { z.hold++; if (st.push.youDid === 'aggressive') z.holdForced++; }
      }
      if (st.sizing) {
        const z = (d.sizes[st.sizing.intent + (st.sizing.unit === 'x' ? '_raise' : '')] ??= { n: 0, avg: 0, small: 0, big: 0, lo: 0, hi: 0, unit: st.sizing.unit });
        const k = Math.min(.15, 1 / (z.n + 1));                       // running average that leans to recent hands once there are enough
        z.n++; z.avg += k * (st.sizing.frac - z.avg); z.lo += k * (st.sizing.lo - z.lo); z.hi += k * (st.sizing.hi - z.hi);
        if (st.sizing.off === 'small') z.small++; if (st.sizing.off === 'big') z.big++;
        if (st.sizing.off && st.spot) this.addSizingSpot(st, hand, net, id);
      }
    });
    // ---- personal lines (only now that this hand is counted)
    this.personalize(review, hand, { net, since, inWindow, handErr, handCostly });
    // ---- session bookkeeping
    if (s) {
      // the if-then plan: in the 3 hands after a big loss, did you stick to strong hands? (rule 219)
      if (d.tiltPlan && since >= 1 && since <= 3) {
        const loose = steps.some(st => st.ctx?.pre && !st.ctx.bbCheck && (st.did === 'call' || st.did === 'raise' || st.did === 'bet') && (st.ctx.p ?? 1) < .7);
        if (loose) s.planBroke = true;
        if (since === 3 || loose) { if (!s.planScored) { s.planScored = true; if (s.planBroke) { d.tiltPlan.broke++; s.planB = (s.planB ?? 0) + 1; } else { d.tiltPlan.kept++; s.planK = (s.planK ?? 0) + 1; } } }
      }
      s.hands++; s.netBB += net;
      if (net <= -BIG_LOSS_BB) { s.since = 0; s.lastLoss = -net; d.tilt.windows++; s.planBroke = false; s.planScored = false; } else s.since++;
    }
    if (d.focus) this.checkFocus();
  }

  /** your numbers by spot, straight from the hand's events */
  tallyStats(hand, start, bucket, think) {
    const S = this.d.stats, ev = hand.events || [];
    const seats = Object.keys(hand.names || {}).length || 6, button = start.button ?? 0;
    const order = []; for (let k = 1; k <= seats; k++) { const x = (button + k) % seats; if ((start.stacks?.[x] ?? 1) > 0) order.push(x); }     // only seats with someone in them
    const n = order.length;
    const grp = 0 === start.sbSeat || 0 === start.bbSeat ? 'blinds' : (0 === button || order.indexOf(0) === n - 2) ? 'late' : 'early';
    S.dealt++; S.pos[grp].dealt++; bucket.dealt++;
    let raisedPre = 0, vp = false, pr = false, lastRaiserPre = null, board = [], street = 'preflop', betOnStreet = false, checkedBefore = false, firstFlopAct = true, thinkIx = 0;
    let foldedAt = null;
    for (const e of ev) {
      if (e.type === 'board') { board = e.board?.slice() ?? board; street = e.street; betOnStreet = false; checkedBefore = false; continue; }
      if (e.type !== 'action') continue;
      const pre = e.street === 'preflop';
      if (e.seat !== 0) {
        if (pre && (e.action === 'raise' || e.action === 'bet')) { raisedPre++; lastRaiserPre = e.seat; }
        if (!pre && (e.action === 'bet' || e.action === 'raise')) betOnStreet = true;
        if (!pre && e.action === 'check') checkedBefore = true;
        continue;
      }
      const ms = think[thinkIx++]; if (ms > 0 && ms < 120000) { bucket.ms += ms; bucket.msN++; }
      const facingBet = (e.toCallBefore ?? 0) > 0;
      bucket.acts++; if (e.action === 'bet' || e.action === 'raise') bucket.aggr++;
      if (pre) {
        const isBB = 0 === start.bbSeat;
        if (raisedPre === 0 && !isBB) { S.limpOpp++; if (e.action === 'call') S.limp++; }
        if (raisedPre > 0) { S.raiseFaced++; if (e.action === 'raise') S.threebet++; if (e.action === 'fold') S.foldToRaise++; }
        if (e.action === 'call' || e.action === 'raise' || e.action === 'bet') vp = true;
        if (e.action === 'raise' || e.action === 'bet') { pr = true; raisedPre++; lastRaiserPre = 0; }
        if (e.action === 'fold') foldedAt = 'preflop';
        continue;
      }
        if (e.action === 'bet' || e.action === 'raise') S.aggPost++;
      if (e.action === 'call') S.callPost++;
      if (street === 'flop' && firstFlopAct && lastRaiserPre === 0 && !facingBet) { S.cbetOpp++; if (e.action === 'bet') S.cbet++; }
      if (street === 'flop') firstFlopAct = false;
      if (facingBet) { S.facedBet++; if (e.action === 'fold') S.foldToBet++; }
      else if (checkedBefore) { S.stabOpp++; if (e.action === 'bet') S.stab++; }
      if (hand.you && board.length >= 3) {
        const cls = handClass(hand.you, board);
        if (e.action === 'bet' && e.amount >= .6 * (e.potBefore || 1)) { S.bigBets++; if (cls === 'air' || cls === 'draw' || cls === 'weak') S.bigBetsWeak++; }
        if (e.action === 'raise') { S.postRaises++; if (cls === 'strong' || cls === 'nuts') S.postRaisesStrong++; }
      }
      if (street === 'river' && e.action === 'call' && facingBet && (e.toCallBefore ?? 0) >= .6 * Math.max(1, (e.potBefore ?? 0) - e.toCallBefore)) {
        S.riverBigCall++; if (hand.wins?.some(w => w.seat === 0)) S.riverBigCallWon++;
      }
      if (e.action === 'fold') foldedAt = street;
    }
    if (vp) { S.vpip++; S.pos[grp].vpip++; bucket.vpip++; }
    if (pr) { S.pfr++; S.pos[grp].pfr++; }
    // saw the flop = still in when the flop came
    const flopSeen = (hand.board?.length ?? 0) >= 3 && foldedAt !== 'preflop' && (vp || 0 === start.bbSeat);
    if (flopSeen) { S.sawFlop++; const sd = foldedAt == null && Object.keys(hand.shown || {}).length >= 2; if (sd) { S.wtsd++; if (hand.wins?.some(w => w.seat === 0)) S.wsd++; } }
  }

  /** "Not your usual play": how you normally act with hands this strong in this situation */
  habitNote(st) {
    const p = st.ctx.p ?? .5, b = p < .4 ? 0 : p < .6 ? 1 : p < .75 ? 2 : p < .88 ? 3 : 4;
    const key = (st.ctx.facingRaise ? 'r' : 'u') + b;
    const h = (this.d.habit[key] ??= { fold: 0, call: 0, raise: 0 });
    const act = st.did === 'bet' ? 'raise' : st.did === 'check' ? null : st.did;
    let note = null;
    const tot = h.fold + h.call + h.raise;
    if (act && tot >= 10) {
      const share = h[act] / tot, [topAct, topN] = Object.entries(h).sort((a, c) => c[1] - a[1])[0];
      if (share <= .2 && topN / tot >= .6 && topAct !== act) {
        const words = { fold: 'fold', call: 'just call', raise: 'raise' };
        note = `Not your usual play: with hands like this ${st.ctx.facingRaise ? 'after someone raises' : 'when nobody has raised'}, you ${words[topAct]} ${topN} times out of ${tot}.`;
      }
    }
    if (act) h[act]++;
    return note;
  }

  // ================================================================ personal lines on a hand review
  personalize(review, hand, { net, since, inWindow, handErr, handCostly }) {
    if (!review?.steps?.length) return;
    const d = this.d;
    const lines = [];
    const notable = review.steps.filter(st => st.ctx && !((st.kind === 'fold_pre' || st.kind === 'check_bb') && st.verdict === 'good'))
      .sort((a, b) => (weightOf(b.verdict, b.kind) * 2 + b.weight) - (weightOf(a.verdict, a.kind) * 2 + a.weight)).slice(0, 2);
    for (const st of notable) {
      const errT = errTopicOf(st);
      let line = null;
      if (errT) {
        const r = d.topics[errT], rec = r.recent.slice(-10), miss = rec.filter(x => !x).length;
        const milestone = r.nErr === 3 || r.nErr === 5 || r.nErr % 10 === 0;
        const retired = d.retired.find(x => x.topic === errT);
        const relapsing = retired && !d.relapse[errT] && rec.length >= 6 && miss >= 3 && r.lastErrAt > retired.at;
        if (relapsing) { d.relapse[errT] = Date.now(); line = `You fixed this one before (“${TOPICS[errT].title.toLowerCase()}”), and it's creeping back: ${miss} of your last ${rec.length} chances went wrong. Worth making it your focus again.`; }
        else if (d.focus?.topic === errT) line = `This is your focus: “${TOPICS[errT].plan}”${rec.length >= 4 ? ` (${rec.length - miss} of your last ${rec.length} right)` : ''}`;
        else if (errT === 'river_payoffs' && d.stats.riverBigCall >= 4 && milestone) line = `Your calls of big river bets so far: you won ${d.stats.riverBigCallWon} of ${d.stats.riverBigCall}. A bet the size of the pot needs you to win about 1 in 3.`;
        else if (milestone) {
          const top = !d.focus && this.topLeaks(3).some(l => l.topic === errT);
          line = `Pattern: you've ${TOPICS[errT].verb} ${r.nErr} times now${r.cost >= 5 ? `, about ${Math.round(r.cost)} big blinds in all (rough)` : ''}.${top ? ' It\'s one of your costliest habits; the Coach tab can make it your focus.' : ''}`;
        } else if (this.phase === 'experienced' && (hand.id ?? 0) % 3 === 0) line = `Next time, ask: ${TOPICS[errT].ask}`;
      } else if (st.verdict === 'good' || st.verdict === 'tune') {
        const t = topicsOf(st).find(x => d.focus?.topic === x) ?? topicsOf(st).find(x => d.topics[x].nErr >= 3);
        if (t && d.focus?.topic === t) { const h = d.focus.hist.slice(-8), r = h.filter(x => x).length; if (h.length >= 3) line = `Focus: ${r} of your last ${h.length} right in this kind of spot.`; }
        else if (t && (hand.id ?? 0) % 2 === 0) line = `This kind of spot has cost you ${d.topics[t].nErr} times. Correct this time; one hand doesn't change the record.`;
      }
      if (!line && st.unusual) line = st.unusual;
      if (line) st.history = line;
    }
    // tilt: a mistake right after a big loss
    const tl = inWindow && handErr > 0 && this.sess && !this.sess.tiltSaid ? this.tilt() : null;
    if (tl && (tl.looser || tl.sloppier)) {
      const t = tl; this.sess.tiltSaid = true;
      lines.push(`This came ${since} hand${since === 1 ? '' : 's'} after you lost ${Math.round(this.sess?.lastLoss ?? BIG_LOSS_BB)} big blinds.${t?.looser ? ` After big losses you play ${pct(t.afterVpip)} of hands, against ${pct(t.baseVpip)} normally.` : ''}`);
    }
    // resulting: when the result and the decisions disagree
    if (net <= -10 && handErr === 0 && review.steps.some(st => st.ctx && !st.ctx.bbCheck && st.kind !== 'fold_pre')) lines.push(`You lost ${Math.round(-net)} big blinds, but the decisions were correct. That was bad luck; judge the decisions, not the result.`);
    else if (net >= 10 && handCostly && handCostly.cost >= 1 && handCostly.verdict === 'leak') lines.push(`You won this pot, but “${handCostly.title.toLowerCase()}” loses over time. It worked this time; don't let the win teach you the wrong lesson.`);
    // every decision worth talking about gets connected to your overall play
    for (const st of review.steps) if (st.ctx && !((st.kind === 'fold_pre' || st.kind === 'check_bb') && st.verdict === 'good')) st.pattern = this.patternFor(st);
    // what's worth showing for each decision, so the same explanation isn't repeated hand after hand
    const seen = (this.d.seen ??= {});
    const fresh = (key, n = 3) => { seen[key] = (seen[key] ?? 0) + 1; return seen[key] <= n; };
    for (const st of review.steps) {
      const wrong = st.verdict === 'ok' || st.verdict === 'leak' || st.verdict === 'tune';
      st.show = {
        idea: !!st.idea && (wrong ? fresh('idea-wrong:' + st.kind, 6) : fresh('idea:' + st.kind, 2)),
        push: !!st.push && (!st.push.fits || st.push.call === 'push' || fresh('push:' + st.push.label, 2)),
        sizePurpose: !!st.sizing && (st.sizing.off ? fresh('sizep-off:' + st.sizing.intent, 4) : fresh('sizep:' + st.sizing.intent, 2)),
        line: !!st.line && (st.line.fits === false || fresh('line:' + st.line.label, 2)),
        opp: !!st.opp && (!st.opp.fits || fresh('opp:' + st.opp.kind + ':' + st.opp.who, 3)),
        pattern: !!st.pattern && (!!Object.values(st.missed ?? {}).some(Boolean) || /poor|fits a pattern|isn't typical|Overall:|running/.test(st.pattern) || fresh('pat:' + st.kind, 1)),
      };
    }
    const fit = this.handPatterns(review);
    if (fit) lines.unshift(fit);
    review.personal = lines;
    review.phase = this.phase;
  }

  /** how this decision fits the way you've been playing: the topic where your record says the most, in plain words */
  patternFor(st) {
    const d = this.d, ts = topicsOf(st).filter(t => d.topics[t].recent.length >= 6);
    if (!ts.length) return this.statNote(st);
    const missedHere = t => !!st.missed?.[t];
    // the topic this decision missed on first; otherwise the one with the worst recent record
    const rate = t => { const r = d.topics[t].recent; return r.filter(x => !x).length / r.length; };
    const t = ts.find(missedHere) ?? ts.sort((a, b) => rate(b) - rate(a))[0];
    const r = d.topics[t], rec = r.recent, miss = rec.filter(x => !x).length, n = rec.length;
    const half = Math.floor(n / 2), early = rec.slice(0, half).filter(x => !x).length / Math.max(1, half), late = rec.slice(half).filter(x => !x).length / Math.max(1, n - half);
    const trend = n >= 10 ? (late > early + .15 ? ' — and more often lately' : late < early - .15 ? ', though less often than before' : '') : '';
    const lk = this.leaks(), rank = lk.findIndex(l => l.topic === t);
    const costTxt = rank >= 0 && rank < 3 ? ` It's ${['your costliest', 'your second-costliest', 'your third-costliest'][rank]} money-loser right now (about ${Math.round(lk[rank].per100)} big blinds per 100 hands, rough).` : '';
    const [noun, missV] = SPOT_WORDS[t] ?? ['spots like this', 'got it wrong'];
    let out;
    if (missedHere(t)) {
      out = miss >= 3 && miss / n >= .2
        ? `This fits a pattern: of your last ${n} ${noun}, you ${missV} in ${miss}${trend}.${costTxt}`
        : `This isn't typical for you: you got it right in ${n - miss} of your last ${n} ${noun}.`;
    } else if (miss / n >= .25) out = `Correct this time, but your record here is poor: of your last ${n} ${noun}, you ${missV} in ${miss}${trend}. One correct decision doesn't fix that.`;
    else out = `Your record here: ${n - miss} of your last ${n} ${noun} correct.`;
    const extra = this.statNote(st);
    return extra ? `${out} ${extra}` : out;
  }
  /** a sentence from your long-run numbers that bears on this kind of decision, when they're off the solid range */
  statNote(st) {
    const N = Object.fromEntries(this.numbers().map(x => [x.key, x])), c = st.ctx;
    const pick = c.pre ? (c.facingRaise ? ['threebet'] : ['vpip', 'limp']) : c.facing ? ['foldToBet', 'wtsd'] : ['af', 'cbet'];
    for (const k of pick) {
      const x = N[k]; if (!x || x.judge === 'early' || x.judge === 'ok') continue;
      const v = x.ratio ? x.value.toFixed(1) : pct(x.value), band = x.ratio ? `${x.lo}–${x.hi}` : `${pct(x.lo)}–${pct(x.hi)}`;
      return `Overall: ${x.label.toLowerCase()} — yours is ${v}, ${x.judge === 'high' ? 'above' : 'below'} the ${band} that solid players run at (${x.n} ${x.ratio ? 'actions' : 'chances'}).`;
    }
    if (st.sizing) {
      const z = this.d.sizes?.[st.sizing.intent + (st.sizing.unit === 'x' ? '_raise' : '')];
      if (z && z.n >= 6 && (z.avg < z.lo * .85 || z.avg > z.hi * 1.25)) return `Your ${{ value: 'bets with strong hands', thin: 'bets with medium hands', semi: 'bets with draws', bluff: 'bluffs', preflop: 'raises' }[st.sizing.intent] ?? 'bets'} have been running ${z.avg < z.lo ? 'small' : 'big'} in general (${z.unit === 'pot' ? pct(z.avg) + ' of the pot' : z.unit === 'x' ? z.avg.toFixed(1) + '×' : z.avg.toFixed(1) + ' big blinds'} on average over ${z.n}).`;
    }
    return null;
  }
  /** one line at the top of a review: the habits this hand touched that are showing up in your play */
  handPatterns(review) {
    const hits = new Map();
    for (const st of review.steps) for (const [t, m] of Object.entries(st.missed ?? {})) if (m) hits.set(t, (hits.get(t) ?? 0) + 1);
    const lk = this.leaks().slice(0, 4).filter(l => hits.has(l.topic));
    if (!lk.length) return null;
    return `This hand shows ${lk.length === 1 ? 'one of the habits' : 'habits'} that keep${lk.length === 1 ? 's' : ''} coming up in your game: ${lk.map(l => `“${l.title.toLowerCase()}”`).join(' and ')}.`;
  }

  // ================================================================ practice spots (your own decisions, spaced repetition)
  addSpot(st, hand, net, id) {
    const answer = st.verdict === 'leak' || st.verdict === 'ok' ? norm(st.better) : norm(st.did);
    if (!answer || !st.spot.opts.map(norm).includes(answer)) return;
    const shown = Object.entries(hand.shown || {}).filter(([s, x]) => +s !== 0 && x.cards).map(([s, x]) => ({ name: hand.names?.[s], cards: x.cards }));
    this.d.spots.push({ id, at: Date.now(), topic: errTopicOf(st) ?? topicsOf(st)[0] ?? null, kind: st.kind, verdict: st.verdict, title: st.title,
      why: st.why, tip: st.tune?.[0] ?? null, did: st.did, answer, spot: st.spot, netBB: Math.round(net), shown,
      box: 0, stab: 0, due: Date.now() + (st.verdict === 'leak' || st.verdict === 'ok' ? 3600e3 : DAY), seen: 0, right: 0 });
    // over the cap: drop the oldest spots you've already mastered, then the oldest of all
    while (this.d.spots.length > MAX_SPOTS) {
      const i = this.d.spots.findIndex(x => x.stab >= 16); this.d.spots.splice(i >= 0 ? i : 0, 1);
    }
  }
  /** a practice spot that asks "how much?" (three concrete sizes, one of them right) */
  addSizingSpot(st, hand, net, id) {
    const z = st.sizing, m = (z.lo + z.hi) / 2, sp = st.spot, bb = sp.bb;
    const minV = z.unit === 'pot' ? .2 : 2;
    const variants = [[z.lo * .4, z.lo * .7, m], [z.lo * .6, m, z.hi * 1.5], [m, z.hi * 1.45, z.hi * 2]];
    let vals = variants[Math.floor(Math.random() * 3)];
    if (vals[0] < minV || vals[1] - vals[0] < minV * .3) vals = variants[2];
    const lab = v => z.unit === 'pot' ? `${Math.round(v * 100)}% of the pot (${+(v * sp.pot / bb).toFixed(1)} big blinds)` : z.unit === 'x' ? `${v.toFixed(1)}× their bet` : `${v.toFixed(1)} big blinds`;
    const ids = ['size_a', 'size_b', 'size_c'];
    const sizeOpts = Object.fromEntries(ids.map((k, i) => [k, lab(vals[i])]));
    const answer = ids[vals.indexOf(m)];
    const shown = Object.entries(hand.shown || {}).filter(([s, x]) => +s !== 0 && x.cards).map(([s, x]) => ({ name: hand.names?.[s], cards: x.cards }));
    const intentQ = { value: 'You\'re betting a strong hand.', thin: 'You\'re betting a decent hand.', semi: 'You\'re betting with a draw.', bluff: 'You\'re bluffing.', preflop: 'You\'re raising.' }[z.intent] ?? '';
    this.d.spots.push({ id: id + 's', at: Date.now(), topic: 'bet_sizing', kind: 'sizing', verdict: 'ok', title: `you ${st.did === 'raise' && z.unit !== 'pot' ? 'raised to' : 'bet'} ${lab(z.frac)} — ${z.label.toLowerCase()}`,
      why: z.text.split('\n\n').slice(1).join(' '), tip: null, did: st.did, answer, spot: { ...sp, opts: ids, sizeOpts, sizeQ: intentQ }, netBB: Math.round(net), shown,
      box: 0, stab: 0, due: Date.now() + 3600e3, seen: 0, right: 0 });
  }
  dueSpots(now = Date.now()) { return this.d.spots.filter(x => x.due <= now); }
  /** spots you could practise right now: due ones, plus new mistakes you haven't seen yet */
  readySpots(now = Date.now()) { return this.d.spots.filter(x => x.due <= now || !x.seen); }
  /** a short set: due spots first (focus topic favoured), interleaved so no topic comes 3 times in a row.
   *  Difficulty follows your recent practice (challenge point, rule 215): mostly right → no easy filler, weakest spots first;
   *  struggling → more spots you already know. Some spots bring their "twin" (same kind of spot, opposite answer) right after (rule 216). */
  practiceSet(n = 6, topic = null, now = Date.now()) {
    const acc = this.d.prac.length >= 8 ? avg(this.d.prac) : null;
    const hard = acc != null && acc > .85, easy = acc != null && acc < .6;
    const ok = x => !topic || x.topic === topic;
    let pool = this.d.spots.filter(x => x.due <= now && ok(x));
    if (pool.length < n) pool = pool.concat(this.d.spots.filter(x => x.due > now && !x.seen && ok(x)).sort((a, b) => b.at - a.at));
    if (topic && pool.length < n) pool = pool.concat(this.d.spots.filter(x => ok(x) && x.due > now && x.seen).sort((a, b) => a.due - b.due));
    pool.sort((a, b) => (b.topic === this.d.focus?.topic) - (a.topic === this.d.focus?.topic) || (hard ? (a.stab - b.stab) : 0) || a.due - b.due);
    const picked = [], per = {};
    for (const x of pool) { if (picked.length >= n) break; if (picked.includes(x)) continue; if (!topic && (per[x.topic] ?? 0) >= Math.ceil(n / 2)) continue; per[x.topic] = (per[x.topic] ?? 0) + 1; picked.push(x); }
    // keep it winnable (the 85% rule): about 1 in 4 already-known spots, more if you're struggling, none if you're cruising
    const fillers = hard ? 0 : easy ? 2 : picked.length >= 3 ? 1 : 0;
    for (let k = 0; k < fillers; k++) {
      const extra = this.d.spots.filter(x => x.stab >= 3 && !picked.includes(x) && ok(x));
      if (extra.length) picked.splice(Math.floor(picked.length / 2) + k, 0, extra[Math.floor(Math.random() * extra.length)]);
    }
    // interleave: avoid three of a kind in a row
    for (let i = 2; i < picked.length; i++) if (picked[i].topic === picked[i - 1].topic && picked[i].topic === picked[i - 2].topic) {
      const j = picked.findIndex((x, k) => k > i && x.topic !== picked[i].topic); if (j > 0) [picked[i], picked[j]] = [picked[j], picked[i]];
    }
    let out = picked.slice(0, n);
    // contrasting pairs: up to two spots get their twin placed right after them
    let pairs = 0;
    for (let i = 0; i < out.length && pairs < 2; i++) {
      const x = out[i]; if (x.twinOf) continue;
      const tw = this.twinFor(x, out); if (!tw) continue;
      out.splice(i + 1, 0, { ...tw, twinOf: x.id }); pairs++; i++;
    }
    return out.slice(0, n + pairs);
  }
  /** a spot like this one (same topic and street, both facing a bet or both not) where the right answer was different */
  twinFor(x, not = []) {
    const facing = s => (s.spot.toCall ?? 0) > 0;
    if (x.topic === 'bet_sizing') return null;
    const C = this.d.spots.filter(y => y.id !== x.id && y.topic !== 'bet_sizing' && !not.some(z => z.id === y.id) && y.topic === x.topic && y.answer !== x.answer
      && y.spot.street === x.spot.street && facing(y) === facing(x));
    return C.sort((a, b) => b.at - a.at)[0] ?? null;
  }
  /** grade a practice answer; sure = how confident you said you were (true / false / null if not asked).
   *  Memory strength in days (rule 214): sure + right ×2.5, unsure + right ×1.6, wrong → a fifth (back tomorrow at the latest). */
  grade(spotId, choice, sure = null, now = Date.now()) {
    const x = this.d.spots.find(s => s.id === spotId); if (!x) return null;
    const right = norm(choice) === x.answer;
    x.seen++; if (right) x.right++;
    const s0 = x.stab || 0;
    x.stab = right ? Math.min(120, s0 ? s0 * (sure === false ? 1.6 : 2.5) : (sure === false ? 1 : 3)) : Math.min(1, s0 * .2);
    x.box = x.stab >= 16 ? 3 : x.stab >= 7 ? 2 : x.stab >= 3 ? 1 : 0;
    x.due = now + Math.max(right ? 1 : .25, x.stab) * DAY;
    const surprise = !right && sure === true;                    // hypercorrection: a confident miss is the one worth remembering (rule 208)
    if (surprise) { x.surprise = (x.surprise ?? 0) + 1; x.due = now + .5 * DAY; }
    this.d.prac.push(right ? 1 : 0); if (this.d.prac.length > 20) this.d.prac.shift();
    if (sure != null) { const c = sure ? this.d.calib.sure : this.d.calib.unsure; c.n++; if (right) c.right++; }
    return { right, answer: x.answer, spot: x, surprise };
  }

  // ================================================================ you vs the coach (rules 206–213)
  /** your own rating of a hand before seeing the review: 'well' | 'mostly' | 'badly'. Returns how it compares. */
  selfRate(review, rating) {
    const real = (review?.steps ?? []).filter(st => st.ctx && !((st.kind === 'fold_pre' || st.kind === 'check_bb') && st.verdict === 'good'));
    if (!real.length) return null;
    const worst = real.some(st => st.verdict === 'leak') ? 'badly' : real.some(st => st.verdict === 'ok') ? 'mostly' : 'well';
    const rank = { well: 2, mostly: 1, badly: 0 };
    const c = this.d.calib.self; c.n++;
    const diff = rank[rating] - rank[worst];
    if (diff === 0) c.match++; else if (diff > 0) c.over++; else c.under++;
    this.d.prefs.skips = 0;
    // a hand you thought went well but had a costly mistake: bring that spot back sooner (hypercorrection)
    if (rating === 'well' && worst === 'badly') for (const st of real) if (st.verdict === 'leak' && st.decId) { const sp = this.d.spots.find(x => x.id === st.decId); if (sp) { sp.due = Math.min(sp.due, Date.now() + 3600e3); sp.surprise = (sp.surprise ?? 0) + 1; } }
    return { rating, actual: worst, match: diff === 0, over: diff > 0, under: diff < 0 };
  }
  skipRate() { this.d.prefs.skips = (this.d.prefs.skips ?? 0) + 1; if (this.d.prefs.skips >= 5) this.d.prefs.ask = false; }
  /** should a hand review ask for your rating first? */
  wantsRating(review) {
    if (!this.d.prefs.ask) return false;
    return (review?.steps ?? []).some(st => st.ctx && !st.ctx.bbCheck && st.kind !== 'fold_pre');
  }
  /** "I disagree": the decision stops counting against you and its practice spot goes (Dietvorst et al. 2018: a little control restores trust) */
  dispute(decId) {
    const rec = this.d.decisions.find(x => x.id === decId); if (!rec || rec.disputed) return false;
    rec.disputed = true; this.d.disputes++;
    const w = rec.w ?? weightOf(rec.verdict, rec.kind);
    if (rec.topic && w) {
      const r = this.d.topics[rec.topic];
      r.err = Math.max(0, r.err - w); r.nErr = Math.max(0, r.nErr - 1); r.cost = Math.max(0, r.cost - (rec.cost || 0)); r.costD = Math.max(0, r.costD - (rec.cost || 0));
      const k = r.recent.lastIndexOf(0); if (k >= 0) r.recent[k] = 1;
    }
    this.d.spots = this.d.spots.filter(x => x.id !== decId && x.id !== decId + 's');
    return true;
  }
  /** how well your own sense of your play matches the coach, and how often "sure" means right */
  calibration() {
    const c = this.d.calib, out = {};
    if (c.self.n >= 8) out.self = { n: c.self.n, match: c.self.match / c.self.n, over: c.self.over / c.self.n, under: c.self.under / c.self.n };
    if (c.sure.n >= 6) out.sure = { n: c.sure.n, right: c.sure.right / c.sure.n };
    if (c.unsure.n >= 4) out.unsure = { n: c.unsure.n, right: c.unsure.right / c.unsure.n };
    return Object.keys(out).length ? out : null;
  }
  /** bandwidth feedback (rule 210): should this step be tucked into "smaller notes"? */
  isSmall(st) {
    const mode = this.d.prefs.detail === 'short' ? 'short' : 'full';
    if (mode === 'full' || !st.ctx) return false;
    if (topicsOf(st).includes(this.d.focus?.topic)) return false;
    if (st.verdict === 'tune') return true;
    if (st.verdict === 'ok' && (st.cost ?? 0) < .5) return true;
    if (st.verdict === 'good' && !st.history) return mode === 'short';
    return false;
  }
  /** the if-then plan for big losses (rule 219) */
  setTiltPlan(on) { this.d.tiltPlan = on ? { at: Date.now(), plan: TILT_PLAN, kept: 0, broke: 0 } : null; }
  /** call after addHand: was that hand a big loss? (the table shows your plan) */
  justLostBig() { return !!(this.sess && this.sess.since === 0); }

  // ================================================================ focus
  focusCandidates() { return this.topLeaks(3); }
  setFocus(topic) {
    const r = this.d.topics[topic];
    this.d.focus = { topic, since: Date.now(), startErr: this.shrunk(topic), hist: [], plan: TOPICS[topic].plan };
  }
  clearFocus() { this.d.focus = null; }
  /** when the focus is fixed: ≥12 chances since choosing it and ≤ 1 in 5 wrong */
  checkFocus() {
    const f = this.d.focus; if (!f || f.done) return;
    const h = f.hist.slice(-12);
    if (h.length >= 12 && h.filter(x => !x).length <= 2) { f.done = Date.now(); }
  }
  retireFocus() {
    const f = this.d.focus; if (!f) return;
    this.d.retired.push({ topic: f.topic, at: Date.now(), since: f.since });
    if (this.d.retired.length > 30) this.d.retired.shift();
    this.d.focus = null;
  }

  // ================================================================ reading the model
  shrunk(t) { const r = this.d.topics[t]; return (r.err + PRIOR_W * PRIOR_E) / (r.opp + PRIOR_W); }
  /** pattern leaks from your numbers (a pile of individually "fine" decisions can still be a leak) */
  patterns() {
    const nums = Object.fromEntries(this.numbers().map(x => [x.key, x]));
    const out = [];
    for (const P of PATTERNS) {
      const x = nums[P.stat]; if (!x || x.judge !== P.dir) continue;
      const dev = P.dir === 'high' ? x.shr - x.hi : x.lo - x.shr;
      const per100 = dev * P.cost * (x.ratio ? 1 : 100);
      const topic = P.topics.slice().sort((a, b) => this.d.topics[b].cost - this.d.topics[a].cost)[0];
      out.push({ key: P.key, topic, title: P.title, per100: +per100.toFixed(1), conf: Math.min(1, x.n / (2 * BANDS[P.stat].min)),
        line: `${x.label}: ${x.ratio ? x.value.toFixed(1) : pct(x.value)} over ${x.n} ${x.ratio ? 'actions' : 'chances'} (solid players: ${x.ratio ? x.lo + '–' + x.hi : pct(x.lo) + '–' + pct(x.hi)})` });
    }
    return out;
  }
  /** leaks worth working on, most costly first: decision mistakes and stat patterns, merged by topic;
   *  frequency × cost × confidence, with the curriculum order (pre-flop first) breaking near-ties */
  leaks() {
    const by = {};
    for (const [t, T] of Object.entries(TOPICS)) {
      const r = this.d.topics[t];
      if (r.n < 6 || r.nErr < 3) continue;
      const e = this.shrunk(t);
      const per100 = r.costD / Math.max(1, this.d.handsD) * 100;
      if (!(e >= .2 || (e >= .1 && per100 >= 6) || (per100 >= 15 && r.nErr >= 8))) continue;
      const conf = Math.min(1, r.n / 15);
      const recent = r.recent.slice(-8), older = r.recent.slice(0, -8);
      const trend = recent.length >= 5 && older.length >= 5 ? (avg(recent) - avg(older)) : 0;   // positive = getting better
      by[t] = { topic: t, title: T.title, plan: T.plan, level: T.level, err: e, n: r.n, nErr: r.nErr, cost: Math.round(r.cost), per100: +per100.toFixed(1),
        score: (per100 + .3) * conf * (1 + .2 * (4 - T.level)), trend, evidence: [`${r.nErr} of ${r.n} chances went wrong${r.cost >= 2 ? ` — about ${Math.round(r.cost)} big blinds in all (rough)` : ''}`] };
    }
    for (const P of this.patterns()) {
      const T = TOPICS[P.topic], sc = P.per100 * P.conf * (1 + .2 * (4 - T.level));
      const L = by[P.topic] ??= { topic: P.topic, title: P.title, plan: T.plan, level: T.level, err: this.shrunk(P.topic), n: this.d.topics[P.topic].n, nErr: this.d.topics[P.topic].nErr, cost: Math.round(this.d.topics[P.topic].cost), per100: 0, score: 0, trend: 0, evidence: [] };
      if (sc > L.score) L.title = P.title;
      L.score += sc; L.per100 = +(L.per100 + P.per100).toFixed(1); L.evidence.unshift(P.line); L.pattern = P.key;
    }
    for (const L of Object.values(by)) if (this.d.retired.some(x => x.topic === L.topic)) L.back = true;
    return Object.values(by).sort((a, b) => b.score - a.score);
  }
  /** the few leaks worth showing (others are noise next to them) */
  topLeaks(k = 4) { const L = this.leaks(); return L.filter(x => x.score >= .2 * (L[0]?.score ?? 0)).slice(0, k); }
  strengths() {
    const out = [], flagged = new Set(this.patterns().flatMap(p => PATTERNS.find(x => x.key === p.key).topics));
    const nums = Object.fromEntries(this.numbers().map(x => [x.key, x]));
    if (nums.foldToBet?.judge === 'low') flagged.add('overfolding');      // "doesn't fold too easily" isn't praise for someone who calls everything
    if (nums.foldToBet?.judge === 'high') { flagged.add('price_calls'); flagged.add('river_payoffs'); }
    for (const [t, T] of Object.entries(TOPICS)) {
      const r = this.d.topics[t];
      if (r.n < 8 || flagged.has(t)) continue;
      const e = this.shrunk(t);
      if (e > .15) continue;
      const right = r.recent.filter(x => x).length;
      out.push({ topic: t, text: T.good, right, of: r.recent.length, err: e });
    }
    return out.sort((a, b) => a.err - b.err).slice(0, 3);
  }
  /** your numbers against a solid player's range, with plain verdicts (only with enough of a sample) */
  numbers() {
    const S = this.d.stats, out = [];
    const rate = (num, den) => den ? num / den : null;
    const vals = { vpip: [S.vpip, S.dealt], pfr: [S.pfr, S.dealt], limp: [S.limp, S.limpOpp], threebet: [S.threebet, S.raiseFaced],
      af: [S.aggPost, S.callPost], cbet: [S.cbet, S.cbetOpp], foldToBet: [S.foldToBet, S.facedBet], wtsd: [S.wtsd, S.sawFlop] };
    for (const [k, B] of Object.entries(BANDS)) {
      const [num, den] = vals[k];
      const n = k === 'af' ? num + den : den;
      if (!n) continue;
      const v = B.ratio ? (den ? num / den : num) : rate(num, den);
      // shrink toward the middle of the solid range before judging
      const mid = (B.lo + B.hi) / 2;
      const shr = B.ratio ? v : (num + 8 * mid) / (den + 8);
      const enough = n >= B.min;
      const judge = !enough ? 'early' : shr < B.lo ? 'low' : shr > B.hi ? 'high' : 'ok';
      out.push({ key: k, label: B.label, value: v, shr, n, lo: B.lo, hi: B.hi, judge, ratio: !!B.ratio });
    }
    return out;
  }
  style() {
    const S = this.d.stats; if (S.dealt < 40) return null;
    const v = S.vpip / S.dealt, ratio = S.vpip ? S.pfr / S.vpip : 0, af = S.callPost ? S.aggPost / S.callPost : S.aggPost;
    const loose = v > .32, tight = v < .18, passive = ratio < .5 || af < 1.2;
    const name = (loose ? 'Loose' : tight ? 'Tight' : 'Medium') + (passive ? ' and passive' : ' and aggressive');
    const gloss = loose && passive ? 'You play lots of hands and mostly call. The fix is fewer hands, played more aggressively.'
      : loose ? 'You play lots of hands and push hard. That works against timid players but costs you against people who call.'
      : tight && passive ? 'You wait for good hands, then play them cautiously. You can win more by betting the good ones harder and raising more often when few players are left.'
      : tight ? 'You play few hands and play them hard — a solid base. Raise a little more often from the last two seats.'
      : passive ? 'You play a sensible number of hands but call more than you bet. Betting your good hands is the next step.'
      : 'A balanced style: a sensible number of hands, played with aggression.';
    return { name, gloss, vpip: v, pfr: S.pfr / S.dealt, hands: S.dealt };
  }
  /** after big losses vs normally (Smith, Levere & Kurtzman 2009): looser? more aggressive? faster? more mistakes? */
  tilt() {
    const T = this.d.tilt; if (T.windows < 3 || T.after.dealt < 20) return null;
    const a = T.after, b = T.base;
    const afterVpip = a.vpip / a.dealt, baseVpip = b.dealt ? b.vpip / b.dealt : afterVpip;
    const afterAgg = a.acts ? a.aggr / a.acts : 0, baseAgg = b.acts ? b.aggr / b.acts : 0;
    const afterMs = a.msN ? a.ms / a.msN : null, baseMs = b.msN ? b.ms / b.msN : null;
    const afterErr = a.dec ? a.errW / a.dec : null, baseErr = b.dec ? b.errW / b.dec : null;
    return { windows: T.windows, afterVpip, baseVpip, afterAgg, baseAgg, afterMs, baseMs, afterErr, baseErr,
      looser: afterVpip - baseVpip >= .08, faster: afterMs && baseMs && afterMs < .75 * baseMs, sloppier: afterErr != null && baseErr != null && a.dec >= 10 && afterErr - baseErr >= .08 };
  }
  lateSession() {
    const L = this.d.late; if (L.late.n < 15 || L.early.n < 30) return null;
    const a = L.late.w / L.late.n, b = L.early.w / L.early.n;
    return { late: a, early: b, worse: a - b >= .08, n: L.late.n };
  }
  /** what the regulars have figured out about you, checked against your real numbers */
  tableReads(aps, humanName) {
    const S = this.d.stats, byRead = {};
    for (const ap of aps) {
      let o; try { o = ap.opinionOf(humanName); } catch { continue; }
      if (!o || !o.hands || o.hands < 15) continue;
      const keys = new Set(ap.models?.[humanName]?.validated?.() ?? []);
      for (const k of keys) (byRead[k] ??= []).push(ap.name);
    }
    const checks = {
      tight_player: () => S.dealt >= 30 ? (S.vpip / S.dealt < .22 ? 'true' : S.vpip / S.dealt < .3 ? 'partly' : 'false') : null,
      calls_everything: () => S.facedBet >= 15 ? (S.foldToBet / S.facedBet < .36 ? 'true' : S.foldToBet / S.facedBet < .45 ? 'partly' : 'false') : null,
      folds_to_pressure: () => S.facedBet >= 15 ? (S.foldToBet / S.facedBet > .55 ? 'true' : S.foldToBet / S.facedBet > .45 ? 'partly' : 'false') : null,
      always_stabs: () => S.stabOpp >= 12 ? (S.stab / S.stabOpp > .55 ? 'true' : S.stab / S.stabOpp > .4 ? 'partly' : 'false') : null,
      bluffs_big: () => S.bigBets >= 8 ? (S.bigBetsWeak / S.bigBets > .35 ? 'true' : S.bigBetsWeak / S.bigBets > .2 ? 'partly' : 'false') : null,
      big_means_strong: () => S.bigBets >= 8 ? (S.bigBetsWeak / S.bigBets < .15 ? 'true' : S.bigBetsWeak / S.bigBets < .25 ? 'partly' : 'false') : null,
      raise_means_monster: () => S.postRaises >= 6 ? (S.postRaisesStrong / S.postRaises > .85 ? 'true' : S.postRaisesStrong / S.postRaises > .7 ? 'partly' : 'false') : null,
    };
    const facts = {
      tight_player: () => `you've played ${pct(S.vpip / S.dealt)} of hands`,
      calls_everything: () => `you've folded to ${pct(S.foldToBet / S.facedBet)} of bets after the flop`,
      folds_to_pressure: () => `you've folded to ${pct(S.foldToBet / S.facedBet)} of bets after the flop`,
      always_stabs: () => `you've bet ${pct(S.stab / S.stabOpp)} of the times it was checked to you`,
      bluffs_big: () => `${S.bigBetsWeak} of your ${S.bigBets} big bets were made with a weak hand or a draw`,
      big_means_strong: () => `${S.bigBets - S.bigBetsWeak} of your ${S.bigBets} big bets were made with a real hand`,
      raise_means_monster: () => `${S.postRaisesStrong} of your ${S.postRaises} raises after the flop were with a strong hand`,
    };
    const advice = {
      tight_player: 'They\'ll fold more when you raise, so you can raise a little more often from the last seats.',
      calls_everything: 'Expect them to bluff you less and call you more: bet your good hands bigger and cut back on bluffs.',
      folds_to_pressure: 'They\'ll try to push you off hands. Against them, call with slightly weaker hands than usual.',
      always_stabs: 'They\'ll start checking to you and then raising. Check some weak hands too instead of betting every time.',
      bluffs_big: 'They\'ll call your big bets more often, so make them with real hands for a while.',
      big_means_strong: 'They fold to your big bets. That\'s a chance: a well-chosen big bluff will work against them.',
      raise_means_monster: 'They fold to your raises. A raise as a bluff now and then will work.',
    };
    return Object.entries(byRead).map(([k, who]) => {
      const v = checks[k]?.() ?? null;
      return { read: k, who, verdict: v, fact: v ? facts[k]() : null, advice: advice[k] ?? null };
    }).sort((a, b) => b.who.length - a.who.length);
  }
  recentSessions(n = 8) { return this.d.sessionsLog.slice(-n).reverse(); }
}

const norm = a => a === 'bet' ? 'raise' : a;
const avg = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const pct = x => Math.round(100 * x) + '%';
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
export { norm as normAction };
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
