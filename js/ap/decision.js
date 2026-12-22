// Choosing an action (Report 2 A3, B1; Report 3 #4).
// U(a) = w_ev·EV~(a) + λ·log π_arch(a) + exploit(target) + relationship(target) + learned offsets.
// π_arch is "what a person like me does here" (the human anchor); recreational players lean on it,
// regulars lean on EV. Softmax with mood-adjusted consistency; a sanity floor stops absurd blunders.
// Bet sizes come from each AP's sizing policy by hand class, which is where betting tells come from.
import { perceivedPreflop, preflopPct, isPremium, perceivedEquity, handClass, boardTexture, drawInfo } from './perception.js';
import { evaluate, category, rank } from '../engine/cards.js';
import { HYPOTHESES } from './mind.js';

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const sig = x => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, x))));

function softmaxPick(opts, beta, rng) {
  const m = Math.max(...opts.map(o => o.u));
  const ws = opts.map(o => Math.exp(beta * (o.u - m)));
  const z = ws.reduce((a, b) => a + b, 0);
  const ps = ws.map(w => w / z);
  let r = rng.next(), idx = ps.length - 1;
  for (let i = 0; i < ps.length; i++) { r -= ps[i]; if (r <= 0) { idx = i; break; } }
  const sorted = ps.slice().sort((a, b) => b - a);
  return { idx, ps, difficulty: 1 - (sorted[0] - (sorted[1] ?? 0)) };
}

// ------------------------------------------------------------- reading the hand so far
export function handActions(view) { return view.history.filter(e => e.type === 'action'); }
function lastAggressor(view) {
  for (let i = view.history.length - 1; i >= 0; i--) {
    const e = view.history[i];
    if (e.type === 'action' && e.street === view.street && (e.action === 'bet' || e.action === 'raise')) return e;
  }
  return null;
}
function preflopRaiser(view) {
  let r = null; for (const e of view.history) if (e.type === 'action' && e.street === 'preflop' && e.action === 'raise') r = e.seat;
  return r;
}
/** preflop-percentile floor of the range the AP *believes* each opponent holds */
function rangeFloors(ap, view) {
  const acts = handActions(view), out = {};
  for (const s of view.inHand) {
    if (s === ap.seat) continue;
    const m = ap.model(s); let f = 0;
    const pre = acts.filter(e => e.seat === s && e.street === 'preflop');
    const raises = pre.filter(e => e.action === 'raise').length;
    if (pre.some(e => e.action === 'call' || e.action === 'raise')) f = Math.max(0, 1 - m.get('vpip'));
    if (view.stacks.filter(x => x > 0).length === 2) f *= .6;      // heads-up, everyone is playing far more hands than they did at a full table
    if (raises) { f = Math.max(f, 1 - Math.max(.05, m.get('pfr'))); for (let i = 1; i < raises; i++) f = (1 + f) / 2; }
    for (const e of acts.filter(e => e.seat === s && e.street !== 'preflop')) {
      if (e.action === 'bet' || e.action === 'raise') f += (1 - f) * .2 * (1 - m.get('bluff')) * (e.allin ? 1.3 : 1);
      else if (e.action === 'call') f += (1 - f) * .08;
    }
    out[s] = Math.min(.95, f);
  }
  return out;
}

// ------------------------------------------------------------- main entry
/** 0..1: how sick this player is of folding to the same person (they've given up 2+ hands in a row to them).
 *  Patient players shrug it off; impatient ones start calling and betting back. */
export function fedUp(ap, view, seat) {
  const p = ap.pushed; if (!p || p.by == null || p.by !== seat) return 0;
  const hu = view.stacks.filter(x => x > 0).length === 2;
  return clamp((p.n - (hu ? 1 : 2)) / 4) * clamp(1.25 - ap.char.traits.patience, .15, 1);
}
export function decide(ap, view, rng) {
  ap.traceReasons = [];
  ap._sm = stackMods(ap, view);
  return view.street === 'preflop' ? preflop(ap, view, rng) : postflop(ap, view, rng);
}

function eff(ap, k) { return clamp(ap.char.base[k] + (ap.offsets[k] || 0) + (ap.affect.mods()[k] || 0) + (ap._sm?.[k] || 0)); }
const dial = (ap, k, dflt) => ap.char.dials?.[k] ?? dflt;
/** stack-driven style (styles.js): a bully with a big stack raises and bluffs more; a clinger with a short stack tightens */
function stackMods(ap, view) {
  const st = dial(ap, 'stack', 'normal'); if (st === 'normal') return null;
  const live = view.stacks.filter(x => x > 0), avg = live.reduce((a, b) => a + b, 0) / Math.max(1, live.length);
  const rel = view.stacks[ap.seat] / Math.max(1, avg), bbs = view.stacks[ap.seat] / view.bb;
  if (st === 'bully' && rel > 1.3) { const k = Math.min(1, (rel - 1.3) / 1); return { looseness: .12 * k, aggression: .15 * k, bluff: .15 * k, steal: .2 * k }; }
  if (st === 'clinger' && bbs < 18) return { looseness: -.06, aggression: -.1 };
  if (st === 'shover' && bbs < 25) return { looseness: .05, aggression: .1 };
  return null;
}
function roundAmt(ap, x, view) {
  const step = ap.char.roundTo === 1 ? 1 : Math.max(1, Math.round(view.bb * ap.char.roundTo / 10));
  return Math.max(1, Math.round(x / step) * step);
}

// ------------------------------------------------------------- preflop
function preflop(ap, view, rng) {
  const s = perceivedPreflop(ap, view.hole, rng);
  const pct = preflopPct(view.hole);
  const L = eff(ap, 'looseness'), Agg = clamp(eff(ap, 'aggression') + dial(ap, 'aggPre', 0));
  const bb = view.bb, acts = handActions(view);
  const raises = acts.filter(e => e.action === 'raise');
  const limpers = acts.filter(e => e.action === 'call' && !raises.length);
  const myActs = acts.filter(e => e.seat === ap.seat);
  const pos = view.positionRank; const posAware = ap.char.base.posAware * (1 + (ap.offsets.posAware || 0));
  const sigs = ap.char.signatures;
  const consistency = clamp(ap.char.traits.beta / 8 + ap.affect.mods().consistency * .5, .15, 1.2);
  const T = .025 + .07 * (1.2 - consistency);
  const big = isPremium(view.hole);
  let need = 1 - .9 * L - .16 * posAware * (pos - .5) * 2;
  const reasons = ap.traceReasons;
  // short-handed: everyone opens up (skilled players most); bubble: medium stacks tighten up
  const nLive = view.stacks.filter(x => x > 0).length;
  if (nLive <= 4) need -= (.05 + .12 * ap.skill) * (5 - nLive) / 2;
  // heads-up you post a blind every hand: waiting for good cards just bleeds chips, and everyone feels it sooner or later
  if (nLive === 2) need -= .15 + .06 * ap.skill;
  // down to the last few blinds: something has to give (clingers hang on longer)
  const depth = (view.stacks[ap.seat] + view.myStreetBet) / bb;
  if (depth < 8) need -= .17 * (1 - depth / 9) * (dial(ap, 'stack', 'normal') === 'clinger' ? .5 : 1);
  const bully = raises.length ? raises[raises.length - 1].seat : nLive === 2 ? view.inHand.find(x => x !== ap.seat) : null;
  const fed = fedUp(ap, view, bully);
  if (fed) { need -= .16 * fed; if (fed > .3) reasons.push('tired of folding to them'); }
  const tp = tourneyPressure(ap, view);
  if (tp) { need += .12 * tp; if (tp > .3) reasons.push('scared of busting before the money'); }

  let kind = 'fold', to = 0;
  if (!raises.length) {
    // unopened or limped pot
    const firstIn = !limpers.length;
    if (firstIn && pos >= .6 && view.toCall > 0) {
      // steal spot: position-aware players attack the blinds, more so vs tight blinds (beliefs)
      const blinds = [view.sbSeat, view.bbSeat].filter(x => x !== ap.seat && view.inHand.includes(x));
      const fold = blinds.reduce((p, b) => p * (.5 * ap.model(b).get('foldToSteal') + .5 * (1 - ap.model(b).get('vpip'))), 1);
      const tightBlind = blinds.some(b => ap.model(b).has('tight_player'));
      need -= posAware * (.9 * (fold - .3) + (tightBlind ? .08 : 0));
      const thief = dial(ap, 'steal', 0) + (ap._sm?.steal || 0);
      if (thief) { need -= thief * (pos - .4) * 1.6; if (thief > .1) reasons.push('likes to steal the blinds'); }
      if (posAware > .5 && fold > .35) reasons.push('blinds look easy to steal from');
    }
    const pEnter = sig((s - need) / T);
    const limpPref = clamp(eff(ap, 'limp') - .5 * Math.max(0, s - .85) - (firstIn && pos >= .6 ? .4 * posAware : 0));
    const raiseNeed = need + (1 - need) * (1 - (1 - limpPref) * (.3 + .65 * Agg));
    let pRaise = sig((s - raiseNeed) / T) * clamp(.35 + 1.3 * Agg + (big ? .4 : 0));   // recs mostly limp
    const iso = dial(ap, 'iso', 0);
    if (iso && limpers.length) { pRaise = clamp(pRaise + iso * sig((s - need) / T)); if (pRaise > .5) reasons.push('raising the limpers to get heads-up'); }
    const limpReraise = sigs.includes('S14') && big && pos < .5 && firstIn && rng.next() < .6;
    if (view.toCall === 0) { // big blind option
      kind = rng.next() < pRaise * .7 && !limpReraise ? 'raise' : 'check';
    } else if (limpReraise) { kind = 'call'; reasons.push('limping with a monster to re-raise'); ap.handPlan = 'limp_reraise'; }
    else {
      const x = rng.next();
      kind = x < pEnter * pRaise ? 'raise' : x < pEnter ? 'call' : 'fold';
      if (view.toCall <= view.bb / 2 && kind === 'fold' && s > need - .15) kind = 'call'; // small blind completes
    }
    if (kind === 'raise') {
      const rec = ap.skill < .55;
      let x = rec ? 4 + rng.uniform(0, 1.2) : 2.7 + rng.uniform(0, .7);
      x += limpers.length * (1 + (iso ? .8 : 0)) + dial(ap, 'openSize', 0);
      if (rec && big && ap.char.skill < .45) x += 1.5;                 // size tell: bigger with premiums
      if (rng.next() < dial(ap, 'minRaise', 0) && view.toCall > 0) x = 2 + limpers.length * .5;   // the min-raiser
      to = roundAmt(ap, x * bb, view);
    }
  } else {
    // facing a raise
    const r = raises[raises.length - 1];
    const m = ap.model(r.seat);
    const sizeBB = r.to / bb;
    const nR = raises.length;
    let callNeed = need + .06 + .03 * Math.min(10, sizeBB / 2.5) * (1 - dial(ap, 'priceBlind', 0)) + .07 * (nR - 1);
    if (ap.char.traits.level >= 1 || ap.skill > .4) callNeed += .35 * ((1 - m.get('pfr')) - .88);
    if (m.has('tight_player')) callNeed += .05;
    callNeed -= .045 * (1 - ap.skill) * (limpersBefore(acts, r) > 0 || view.inHand.length > 3 ? 1.4 : 1);   // amateurs love to see flops, more so in family pots
    callNeed -= .45 * (eff(ap, 'stick') - .5) * .3;
    callNeed -= .12 * ap.rel(r.seat).grudge;
    if (view.seat === view.bbSeat) callNeed -= .05 * dial(ap, 'bbDefend', 1);   // "but I was in the big blind!"
    const price = view.toCall / (view.pot + view.toCall);
    const pCall = sig((s - callNeed) / T);
    // re-raise: recreational players only with premiums; regulars a little lighter, sometimes as a bluff
    const threeBetFreq = eff(ap, 'threeBet') * (nR === 1 ? 1 : .35);
    let pRaise = big ? (ap.skill < .4 ? .45 : .7) : 0;
    if (!big && nR === 1 && s > callNeed + .2) pRaise = threeBetFreq * 1.2;
    if (!big && nR === 1 && rng.next() < threeBetFreq * .25 * ap.skill) pRaise = 1;   // light 3-bet
    if (ap.handPlan === 'limp_reraise') pRaise = 1;
    if (fed > .2 && nR === 1 && s > .5 && rng.next() < .35 * fed) pRaise = 1;                 // pushes back
    if (nR >= 2 && pct < .985) pRaise = 0;
    const x = rng.next();
    kind = x < pRaise ? 'raise' : rng.next() < pCall ? 'call' : 'fold';
    if (kind === 'fold' && price < .2 && s > .2) kind = 'call';         // pot odds sanity
    if (kind === 'fold' && view.toCall >= view.stacks[ap.seat] && price < .36 && s > .3 && rng.next() < .8) kind = 'call';   // the last few chips, at a good price: "I'm in"
    if (kind === 'raise') to = roundAmt(ap, r.to * (nR === 1 ? 3 + rng.uniform(0, .6) : 2.3 + rng.uniform(0, .4)), view);
    const jam = dial(ap, 'jam', 0);
    if (jam && (kind === 'raise' || (kind === 'call' && s > .88)) && s > .8 && rng.next() < jam) { kind = 'raise'; to = view.maxTo; reasons.push('loves to move all-in'); }
    // calling off a big chunk of the stack needs conviction (fear of busting, Report 1)
    const stack = view.stacks[ap.seat];
    if ((kind === 'call' || kind === 'raise') && view.toCall > .35 * stack && stack / bb > 15) {
      const commit = s > .9 - .25 * eff(ap, 'stick') - .3 * ap.affect.tilt + .08 * tourneyPressure(ap, view) || price < .25;
      if (!commit) kind = 'fold';
    }
  }
  // short stack: shove or fold rather than limp/raise small
  const stackBB = (view.stacks[ap.seat] + view.myStreetBet) / bb;
  const shoveAt = { shover: 24, clinger: 8 }[dial(ap, 'stack', 'normal')] ?? 14;
  if (kind === 'raise' && (stackBB < shoveAt || to >= .4 * (view.maxTo))) to = view.maxTo;
  if (shoveAt === 24 && stackBB < 24 && kind === 'call' && raises.length && s > .75) { kind = 'raise'; to = view.maxTo; reasons.push('loves to move all-in'); }
  if (kind === 'raise') ap.handState.pfr = true;
  ap.handState.preflopStrength = s;
  return { kind, to, E: s, cls: pct > .9 ? 'strong' : pct > .6 ? 'medium' : 'air', difficulty: Math.abs(s - need) < .05 ? .7 : .3, reasons };
}

// ------------------------------------------------------------- postflop
function postflop(ap, view, rng) {
  const floors = rangeFloors(ap, view);
  const opps = view.inHand.filter(s => s !== ap.seat);
  const mood = { tilt: ap.affect.tilt, drunk: ap.affect.drunk };
  const fl = ap.char.traits.level === 0 ? opps.map(() => 0) : opps.map(s => floors[s]);
  const { equity: E0, trueEquity, cls } = perceivedEquity(ap, view, fl, rng, mood);
  let E = E0;
  const reasons = ap.traceReasons;
  const pot = view.pot, toCall = view.toCall, P = pot + toCall;
  const facing = toCall > 0;
  const street = view.street, river = street === 'river';
  const agg = lastAggressor(view);
  const pfr = preflopRaiser(view);
  const iAmPfr = pfr === ap.seat;
  const nOpp = opps.length, multi = nOpp >= 2;
  const tex = boardTexture(view.board);
  const sigs = ap.char.signatures;
  const Agg = eff(ap, 'aggression'), Bl = eff(ap, 'bluff'), St = eff(ap, 'stick');
  const skill = clamp(ap.skill + ap.affect.mods().skill);
  const tilt = ap.affect.tilt;
  const made = category(evaluate([...view.hole, ...view.board]));
  const target = agg && agg.seat !== ap.seat ? agg.seat : opps.length === 1 ? opps[0] : null;
  const tm = target != null ? ap.model(target) : null;
  const rel = target != null ? ap.rel(target) : null;
  const soft = dial(ap, 'soft', 1);
  const friendSoft = rel && rel.friendship > (soft > 1 ? .45 : .7) && !multi;
  const exploitK = dial(ap, 'exploit', 1);

  // ---- reads on the bettor (only for players who think about others)
  let Ecall = E;
  if (facing && agg && agg.seat !== ap.seat) {
    const m = ap.model(agg.seat);
    const ratio = agg.amount / Math.max(1, agg.potBefore);
    if (ap.char.traits.level >= 1) {
      Ecall += .25 * (m.get('bluff') - .2) * Math.min(1, .3 + m.ev('bluff') / 4);
      if (agg.toCallBefore === 0) Ecall += .35 * (m.get('stab') - .45) * Math.min(1, .3 + m.ev('stab') / 6);
      const sr = m.sizeRead(ratio); if (sr) { Ecall -= .2 * sr; reasons.push(sr > 0 ? 'their big bets have been real' : 'their small bets have been weak'); }
      const tr = m.timeRead(agg.think); if (tr) { Ecall -= .1 * tr * skill; }
      for (const h of m.validated()) {
        const ex = HYPOTHESES[h].exploit;
        if (ex.callMore && ratio >= .6) { Ecall += ex.callMore; reasons.push(`thinks you ${HYPOTHESES[h].label}`); }
        if (ex.callStab && agg.toCallBefore === 0) { Ecall += ex.callStab; reasons.push(`thinks you ${HYPOTHESES[h].label}`); }
        if (ex.foldToRaise && agg.action === 'raise') { Ecall -= ex.foldToRaise; reasons.push(`thinks you ${HYPOTHESES[h].label}`); }
        if (ex.foldToBig && ratio >= .8) Ecall -= ex.foldToBig;
        if (ex.callSnap && agg.think < 1) Ecall += ex.callSnap;
        if (ex.respect) Ecall -= ex.respect;
      }
    }
    const g = ap.rel(agg.seat).grudge;
    if (g > .2) { Ecall += .12 * g; reasons.push('has a grudge against you'); }
    Ecall += .06 * ap.rel(agg.seat).rivalry;
    const fed = fedUp(ap, view, agg.seat);
    if (fed) { Ecall += .16 * fed; if (fed > .3) reasons.push('tired of being pushed around'); }
    // population default: big bets and raises are mostly honest (R122); credulous players believe more
    if (ratio >= 1) Ecall -= .06 * ap.char.traits.credulity;
  }
  Ecall = clamp(Ecall);

  // ---- anchor policy π_arch: what a person like this does here
  const pi = {};
  // river fear only when the river card itself completed a flush or straight
  const texTurn = river ? boardTexture(view.board.slice(0, 4)) : null;
  const scaryRiver = river && ((tex.flushPossible && !texTurn.flushPossible) || (tex.straightPossible && !texTurn.straightPossible)) && ['strong', 'medium'].includes(cls);
  if (!facing) {
    let pBet;
    switch (cls) {
      case 'nuts': pBet = .55 + .35 * Agg; if (!river && rng.next() < .25 * (1 - Agg)) pBet *= .5; break;  // some slowplay
      case 'strong': pBet = .4 + .45 * Agg; if (tex.wet > .5 && street === 'turn') pBet += .15; break;    // protection (S6)
      case 'medium': pBet = (iAmPfr && street === 'flop' ? .38 : .16) + .35 * Agg; if (river && !iAmPfr) pBet += sigs.includes('S7') ? .3 : .08; break; // block bet (S7)
      case 'draw': pBet = .08 + .55 * Agg; break;
      default: {
        if (iAmPfr && street === 'flop') pBet = eff(ap, 'cbet') * (multi ? .45 : 1) * (tex.wet > .6 ? .8 : 1);
        else if (iAmPfr && ap.handState.barreled) pBet = eff(ap, 'barrel') * (sigs.includes('S11') ? .3 : 1);
        else pBet = (Bl * (multi ? .25 : .6) + (view.positionRank > .6 && !multi ? .12 : 0)) * (river ? .75 : 1);
        if (sigs.includes('S18') && !multi && !iAmPfr && view.positionRank > .5) pBet = Math.max(pBet, .55);   // stabs when checked to
        if (river) pBet *= dial(ap, 'riverBluff', 1);
      }
    }
    // style lines (styles.js): betting every flop as the raiser, slowplaying, leading into the raiser, finishing a float
    if (dial(ap, 'cbetAll', 0) && iAmPfr && street === 'flop') pBet = Math.max(pBet, eff(ap, 'cbet') * (multi ? .7 : 1));
    const sp = dial(ap, 'slowplay', 0);
    if (sp && !river && (cls === 'nuts' || cls === 'strong') && rng.next() < sp) { pBet *= .2; if (!multi) ap.handPlan = 'check_raise'; reasons.push('slowplaying a big hand'); }
    if (sigs.includes('S17') && !iAmPfr && pfr != null && street === 'flop' && view.positionRank < .5 && (cls === 'strong' || cls === 'medium') && opps.includes(pfr) && view.canAct.includes(pfr)) { pBet = Math.max(pBet, .7); reasons.push('leading out because the flop hit'); }
    if (sigs.includes('S19') && ap.handState.floated && street === 'turn' && !multi && (cls === 'air' || cls === 'draw' || cls === 'medium')) { pBet = Math.max(pBet, .78); reasons.push('taking it away on the turn'); }
    if (scaryRiver) pBet *= sigs.includes('S16') ? .25 : .55;                                     // river fear (S16)
    if (sigs.includes('S8') && (cls === 'strong' || cls === 'nuts') && !multi && rng.next() < .5 && opps.some(s => view.canAct.includes(s))) { pBet *= .3; ap.handPlan = 'check_raise'; }
    // exploit a known folder: bet more when the opponents left have shown they give up
    const folders = opps.filter(o => ap.model(o).has('folds_to_pressure')).length;
    if (folders && folders === opps.length && cls !== 'nuts' && cls !== 'strong') { pBet += .3 * (.4 + skill * .6) * exploitK; reasons.push(opps.length === 1 && opps[0] === ap.humanSeat ? 'thinks you fold too much' : 'thinks they fold too much'); }
    if (friendSoft && (cls === 'air' || cls === 'medium' || (soft > 1 && cls === 'strong'))) pBet *= soft > 1 ? .2 : .4;   // soft play (R140)
    if (!multi) pBet += .3 * fedUp(ap, view, opps[0]);                                              // had enough: takes a stab themselves
    pBet = clamp(pBet + (ap.offsets.betMore || 0), .02, .97);
    pi.check = 1 - pBet; pi.bet = pBet;
  } else {
    const ratio = toCall / Math.max(1, pot - toCall);
    // population fold curve vs size (GTOkiller: ~35/50/58/73% river), shifted by personality (R125)
    const curve = clamp(.3 + .27 * Math.min(1.8, ratio) + (river ? .04 : street === 'flop' ? -.04 : 0) + ap.char.base.foldShift - .25 * (St - .5));
    let pf, pr;
    switch (cls) {
      case 'nuts': pf = 0; pr = .35 + .4 * Agg; break;
      case 'strong': pf = curve * .25; pr = .15 + .35 * Agg; if (ap.char.raiseGate && made < 2) pr *= .2; break;
      case 'medium': pf = curve * (sigs.includes('S15') ? .55 : 1); pr = .03 * Agg; break;
      case 'draw': pf = curve * (.5 + .6 * (ap.char.traits.probSensitivity - .6)); pr = Agg > .55 ? .25 * Agg : .03; break;
      default: pf = clamp(curve * 1.5 + .18, .68, .97); pr = Bl > .4 ? .08 * Bl : .01;
    }
    // the float: call a flop bet in position with little, planning to take the pot on the turn
    if (sigs.includes('S19') && street === 'flop' && !multi && view.positionRank > .5 && (cls === 'air' || cls === 'draw') && ratio <= .8 && rng.next() < .6) {
      pf *= .35; ap.handState.floated = true; reasons.push('floating to take it away later');
    }
    if (ap.handPlan === 'check_raise' && (cls === 'strong' || cls === 'nuts')) pr = .85;
    if (ap.char.raiseGate && made < 2 && cls !== 'nuts') pr *= .2;                               // raise gate (R123)
    pi.fold = clamp(pf, .01, .97); pi.raise = clamp(pr * (1 - pi.fold), .01, .9); pi.call = clamp(1 - pi.fold - pi.raise, .02, 1);
  }

  // ---- rough EV of each option (pot units), with loss aversion and fear of busting
  // loss aversion: experienced players feel it less when deciding (they think in long-run terms)
  const lam = clamp(1 + (ap.char.traits.lossAversion * (1 + ap.affect.mods().lossAversion) - 1) * (1 - .7 * skill), 1, 3.5);
  const stack = view.stacks[ap.seat];
  const bustFear = (stack / view.bb < 15 ? 0 : (.2 + .3 * (1 - Agg)) * (1 - tilt)) + .6 * tourneyPressure(ap, view);
  const opts = [];
  const add = (kind, to, ev, piKey, extra = 0, label = '') => opts.push({ kind, to, ev, pi: Math.max(.01, pi[piKey] ?? .01), extra, label });
  // how much of its equity a hand actually wins if it checks: weak hands get bet off them (skilled players know this)
  const realizeCls = { air: .55, draw: .8, medium: .88, strong: .95, nuts: 1 }[cls] ?? .9;
  const realize = ((view.positionRank > .5 ? .9 : .78) - (multi ? .08 : 0)) * (1 - skill * (1 - realizeCls));
  if (!facing) add('check', 0, E * realize, 'check');
  else {
    const myIn = view.contrib[ap.seat];
    add('fold', 0, -.08 * St * (myIn / Math.max(1, pot)), 'fold');
    let evc = (Ecall * pot - lam * (1 - Ecall) * toCall) / P;
    if (cls === 'draw' && !river) evc += .06 * (1.2 - ap.char.traits.probSensitivity);         // implied-odds feel
    if (toCall >= .4 * stack && stack / view.bb >= 15) evc -= bustFear * (1 - Ecall) * (toCall >= .9 * stack ? 2.6 : 1.6);
    if ((cls === 'medium' || cls === 'draw') && toCall >= .45 * stack && stack / view.bb >= 15) evc -= .22 * (1.1 - St);   // one pair isn't worth my whole stack (usually)
    add('call', 0, evc, 'call');
  }
  // bet / raise candidates
  if (view.maxTo > view.currentBet && opps.some(s => view.canAct.includes(s))) {
    const live = opps.filter(s => view.canAct.includes(s));
    const ftb = live.map(s => ap.model(s).get('foldToBet'));
    let fBase = ftb.reduce((a, b) => a * b, 1) ** (1 / Math.max(1, live.length) ** .25);
    let callLight = live.reduce((a, s) => a + ap.model(s).get('callLight'), 0) / live.length;
    for (const s of live) {
      const m = ap.model(s);
      if (m.has('folds_to_pressure')) { fBase += .14 * exploitK; reasons.push(`thinks ${s === ap.humanSeat ? 'you fold' : 'they fold'} too much`); }
      if (m.has('calls_everything')) { fBase -= .2 * exploitK; callLight += .2 * exploitK; }
    }
    const sizes = betSizes(ap, view, cls, rng, { facing, street, multi, tex, iAmPfr, tilt });
    for (const { to, x, label } of sizes) {
      const addAmt = to - view.myStreetBet, ratio = addAmt / Math.max(1, pot);
      let f = clamp(fBase * Math.min(1.3, Math.pow(Math.max(.1, ratio) / .75, .6)), 0, .92);
      if (ratio > 1) f = 1 - (1 - f) * Math.pow(1 / ratio, .7);
      if (facing) f *= .8;
      let Ec = E * (.62 + .35 * callLight);
      if (cls === 'nuts' || cls === 'strong') Ec = Math.max(Ec, E - .08);
      if (ratio > 1) Ec -= .15 * Math.min(1, (ratio - 1) / 2);
      const oppAdd = to - view.currentBet;
      let ev = (f * pot + (1 - f) * (Ec * (pot + oppAdd) - lam * (1 - Ec) * addAmt)) / P;
      if (to >= view.maxTo * .9) ev -= bustFear * (1 - E) * 2.6;
      if ((cls === 'medium' || cls === 'draw' || cls === 'air') && addAmt >= .45 * stack && stack / view.bb >= 15) ev -= .3 * (1 - .5 * tilt);
      if (ratio > 1.6 && !(sigs.includes('S4') && cls === 'nuts') && label !== 'jam') ev -= .1 * (ratio - 1.6) * (1 - tilt);
      let extra = 0;
      if (friendSoft && E < .5) extra -= .3;
      if (target != null && ap.rel(target).rivalry > .3 && E < .4) extra += .05 * ap.rel(target).rivalry;   // rivalry → risk
      add('raise', to, ev, facing ? 'raise' : 'bet', extra, label);
    }
  }

  // ---- combine: EV weight grows with skill; anchor weight λ shrinks with skill
  // P(a) ∝ π(a)^k · exp(β·wEv·EV(a)): k≈1 means "plays exactly like their type", k→0 means pure EV
  const beta = clamp(ap.char.traits.beta * (1 + ap.affect.mods().consistency), 1.2, 12);
  const wEv = .25 + 1.1 * skill, k = clamp(ap.char.lambda * (1.1 - .6 * skill) * .6, .15, 1.1);
  for (const o of opts) o.u = wEv * o.ev + (k / beta) * Math.log(o.pi) + o.extra / beta * 3;
  // sanity floor: never fold the nuts; don't call off a stack with air unless tilted
  for (const o of opts) {
    if (o.kind === 'fold' && cls === 'nuts') o.u -= 5;
    if (o.kind === 'call' && cls === 'air' && toCall > .5 * stack && tilt < .6 && Ecall < .3) o.u -= 2;
  }
  // the last few chips into a big pot: nobody folds those if they can win at all
  const cheap = toCall / Math.max(1, P);
  if (facing && toCall >= stack && cheap < .15 && Ecall > 1.4 * cheap) for (const o of opts) if (o.kind === 'fold') o.u -= 4;
  const raises = opts.filter(o => o.kind === 'raise');
  const cats = opts.filter(o => o.kind !== 'raise');
  if (raises.length) cats.push({ kind: 'raise', u: Math.max(...raises.map(r => r.u)) });
  const { idx, difficulty } = softmaxPick(cats, beta, rng);
  let choice = cats[idx];
  if (choice.kind === 'raise') { const j = softmaxPick(raises, beta * 1.5, rng).idx; choice = raises[j]; }
  if (choice.kind === 'raise' && street === 'flop' && iAmPfr) ap.handState.barreled = true;
  ap.handState.lastSize = choice.kind === 'raise' ? (choice.to - view.myStreetBet) / Math.max(1, pot) : 0;
  return { kind: choice.kind, to: choice.to || 0, E, Ecall, trueE: trueEquity, cls, difficulty, reasons,
    sizeLabel: choice.label, target };
}

/** Candidate sizes from the AP's own sizing policy (the betting tell) + a couple of alternatives. */
function betSizes(ap, view, cls, rng, c) {
  const pot = view.pot, P = pot + view.toCall, sigs = ap.char.signatures;
  let x = (ap.char.sizing[cls] ?? .5) * (c.multi ? .82 : 1), label = 'policy';   // smaller bets into several players
  if (ap.char.reverser && rng.next() < .5) { const swap = { nuts: 'air', air: 'nuts', strong: 'medium', medium: 'strong' }; x = ap.char.sizing[swap[cls]] ?? x; label = 'reversed'; }
  if (!c.facing) {
    if (sigs.includes('S1') && (cls === 'nuts' || cls === 'strong') && view.street !== 'river') { x = .22 + rng.uniform(0, .08); label = 'S1'; }
    if (sigs.includes('S4') && cls === 'nuts' && view.street === 'river') { x = 1.3 + rng.uniform(0, .7); label = 'S4'; }
    if (sigs.includes('S7') && cls === 'medium' && view.street === 'river') { x = .25 + rng.uniform(0, .08); label = 'S7'; }
    if (sigs.includes('S3') && cls === 'air' && view.positionRank > .5) { x = .4 + rng.uniform(0, .2); label = 'S3'; }
    if (sigs.includes('S10') && cls === 'strong' && view.street === 'flop' && c.iAmPfr) { x = 1 + rng.uniform(0, .35); label = 'S10'; }
    if (sigs.includes('S12') && (cls === 'medium' || cls === 'draw') && !c.iAmPfr && view.street === 'flop') { x = .3 + rng.uniform(0, .15); label = 'S12'; }
    if (sigs.includes('S6') && cls === 'strong' && c.tex.wet > .5) { x = Math.max(x, .7 + rng.uniform(0, .2)); label = 'S6'; }
  }
  const oneSize = ap.char.sizingStyle === 'one_size';
  if (rng.next() < (oneSize ? .03 : .08)) { x = rng.uniform(.3, 1); label = 'off-pattern'; }   // 5–10% off-pattern (R129)
  x *= 1 + .5 * c.tilt;                                                                          // tilt breaks conventions (R132)
  if (ap.char.skill < .3 && rng.next() < .1) x = rng.pick([.1, 2.2, 2.8]);                       // beginner min-bets / wild overbets (R131)
  const toFor = f => Math.round(view.currentBet + f * (P + (view.currentBet ? view.currentBet - view.myStreetBet : 0)));
  const step = ap.char.roundTo === 1 ? 1 : Math.max(1, Math.round(view.bb * ap.char.roundTo / 10));
  const fix = to => Math.min(view.maxTo, Math.max(view.minRaiseTo, Math.round(to / step) * step));
  const out = [];
  if (c.facing) {
    const minR = view.minRaiseTo;
    if (sigs.includes('S2') && (cls === 'nuts' || cls === 'strong')) out.push({ to: fix(minR), x: 0, label: 'S2' });
    out.push({ to: fix(view.currentBet * (2.5 + rng.uniform(0, 1)) + (pot - view.currentBet) * .3), x: 1, label });
  } else {
    out.push({ to: fix(toFor(x)), x, label });
    if (oneSize && label !== 'off-pattern') return out.filter(o => o.to > view.currentBet);
    // the alternative size keeps the player's honesty: amateurs only go BIGGER with good hands and go smaller with
    // weak ones (otherwise bluffs drift to the bigger, more fold-inducing size and "big bet = strong" stops being true)
    const amateur = ap.char.skill < .55 && label !== 'reversed' && rng.next() < .7;   // not always: tells stay 55–80% reliable
    const alt = amateur ? ((cls === 'nuts' || cls === 'strong') ? Math.min(1.3, x + .25) : Math.max(.25, x * .65)) : (x > .55 ? .4 : .75);
    out.push({ to: fix(toFor(alt)), x: alt, label: 'alt' });
  }
  const allinRatio = (view.maxTo - view.myStreetBet) / Math.max(1, pot);
  const jammer = (ap.char.dials?.jam ?? 0) > 0 && (cls === 'nuts' || cls === 'strong' || (cls === 'draw' && rng.next() < .5));
  if (allinRatio <= 1.2 || c.tilt > .6 || (sigs.includes('S4') && cls === 'nuts' && allinRatio <= 6) || (jammer && allinRatio <= 5)) out.push({ to: view.maxTo, x: allinRatio, label: jammer ? 'jam' : 'all-in' });
  const seen = new Set();
  return out.filter(o => o.to > view.currentBet && !seen.has(o.to) && seen.add(o.to));
}

/** 0..1: how much tournament payouts should scare this player off busting right now (bubble = one spot from the money).
 *  Big stacks feel it less (they bully instead); the shortest stack can't afford to wait. */
export function tourneyPressure(ap, view) {
  const T = ap.tourney; if (!T) return 0;
  const alive = view.stacks.filter(x => x > 0).length;
  const away = alive - T.paid;
  if (away <= 0 || away > 2) return 0;
  const me = view.stacks[ap.seat], avg = view.stacks.reduce((a, b) => a + b, 0) / alive;
  const rel = me / avg;
  if (rel < .45) return 0;                    // desperate: must gamble
  const base = away === 1 ? 1 : .45;
  return Math.min(1, base * clamp(1.3 - .45 * rel, .2, 1) * (.6 + .4 * ap.char.traits.lossSensitivity) * (ap.char.dials?.bubble ?? 1));
}

function limpersBefore(acts, raise) { let n = 0; for (const a of acts) { if (a === raise) break; if (a.action === 'call') n++; } return n; }
