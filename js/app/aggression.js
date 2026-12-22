// "Push or hold back?" — was this a spot to make something happen with a bet or raise, or a spot to stay out of the way?
// Rough expected-value comparison of the aggressive option against the best passive one (check / call / fold), using:
//  - fold equity: how often the bet wins right away (each opponent's fold rate tonight, adjusted for who checked,
//    who has the initiative, scary boards, and the fact that a player who bet is less likely to fold to a raise);
//  - equity when called (a caller's hand is stronger than average, so your chance drops unless you're well ahead);
//  - position (hands out of position realise less of their equity).
// Value hands (well ahead) are left to the value-bet checks; this lens is about pressure.
// Returns { call: 'push'|'hold'|'close', youDid: 'aggressive'|'passive', fits: bool, label, text, diffBB, fe } or null.

const pctTxt = x => `${Math.round(x * 100)}%`;
const oneIn = p => p <= 0 ? 'almost never' : p >= .9 ? 'almost always' : p >= .5 ? 'more often than not' : `about 1 time in ${(1 / p).toFixed(p > .4 ? 1 : 0)}`;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const cap = s => s[0].toUpperCase() + s.slice(1);
const list = xs => xs.length <= 1 ? (xs[0] ?? '') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1);

export function pressureLens(x) {
  const { pre, action, pot, toCall, bb, eq, opps, foldRates, lastToAct, checkedTo, initiative, seenFold, tex, street, outs, behind, late, blind, dealt, p, limpers, raisedPre, allin, names } = x;
  const aggressive = action === 'bet' || action === 'raise';
  const youDid = aggressive ? 'aggressive' : 'passive';
  const pros = [], cons = [];
  let fe, EVagg, EVpass, betDesc, passDesc;

  if (pre) {
    // only "folded to you" spots: the steal
    if (raisedPre > 0 || limpers > 0 || !(late || blind) || action === 'check') return null;
    // how often each one plays back at a raise, by how many hands they play. Measured from the regulars (js/sim/steal.js):
    // even tight players defend a lot, the big blind most of all
    const defend = behind.map(b => clamp((b.isBB ? .33 : .21) + .5 * b.vpip, .2, .9)), hu = !!blind && dealt === 2;
    fe = defend.reduce((a, d) => a * (1 - d), 1);
    const R = 2.5 * bb, P = pot;
    const eqC = clamp(eq * .85, 0, 1);
    EVagg = fe * P + (1 - fe) * (eqC * (P + 2 * R - (blind ? bb : 0)) * (hu ? .92 : .8) - R);
    EVpass = action === 'call' ? Math.max(0, eq * .75 * 2 * bb - toCall) : 0;
    betDesc = 'a raise to about 2.5 big blinds'; passDesc = action === 'fold' ? 'folding' : 'just calling';
    if (behind.length <= 2) pros.push(`only ${behind.length === 1 ? 'one player was' : 'the two blinds were'} left to act`);
    const tight = behind.filter(b => b.vpip < .3), loose = behind.filter(b => b.vpip > .45);
    if (tight.length) pros.push(`${list(tight.map(b => b.name))} ${tight.length > 1 ? 'play' : 'plays'} few hands (${tight.map(b => pctTxt(b.vpip)).join(', ')}), so they fold more than most`);
    if (loose.length) cons.push(`${list(loose.map(b => b.name))} ${loose.length > 1 ? 'play' : 'plays'} lots of hands (${loose.map(b => pctTxt(b.vpip)).join(', ')}) and will often call or raise you back`);
    if (hu) pros.push('with two players left, you\'d act last on every street after the flop');
    else if (late) pros.push('you were in a late seat, so if called you\'d act last after the flop');
    if (blind && !hu) cons.push('from the small blind you\'ll act first after the flop if called');
  } else {
    if (eq >= .62 || allin) return null;          // value territory: the value-bet checks handle it
    const facing = toCall > 0;
    let base = foldRates.reduce((a, f) => a * f, 1);
    if (!facing && checkedTo && opps.length === 1) { pros.push(`${opps[0]} checked to you, which usually means a weak or medium hand`); }
    if (initiative && !facing) { pros.push('you raised before the flop, so a bet tells a believable story of a strong hand'); }
    if (facing) { base *= .85; cons.push(`${opps.length === 1 ? opps[0] : 'someone'} already bet, which shows some interest — players fold much less to a raise after betting themselves`); }
    fe = clamp(base, .02, .88);
    const sf = opps.length === 1 ? seenFold?.[0] : null;
    if (opps.length === 1) { if (sf && (sf.rate >= .5 || sf.rate <= .3)) (sf.rate >= .5 ? pros : cons).push(`${opps[0]} has folded to ${sf.k} of ${sf.n} bets ${sf.span ?? 'tonight'}`); else if (foldRates[0] >= .5 || foldRates[0] <= .3) (foldRates[0] >= .5 ? pros : cons).push(`judging by how ${opps[0]} played the hand, they ${foldRates[0] >= .5 ? 'probably had little' : 'probably had something worth calling with'}`); }
    else cons.push(`there were ${opps.length} players still in — a bet only works if every one of them folds, which is much rarer`);
    if (lastToAct) pros.push('you were last to act, so you\'d see what they did before every decision'); else cons.push('you had to act first, which makes it harder to follow through in later rounds');
    if (outs >= 8 && street !== 'river') pros.push(`you had ${outs} cards to improve, so even when called you can still win`);
    else if (eq < .2) cons.push(`when called, your hand would rarely win (${oneIn(eq)})`);
    const k = lastToAct ? .95 : .8;              // how much of your equity you actually realise
    const eqC = eq * .7;
    if (!facing) {
      const B = .66 * pot;
      EVagg = fe * pot + (1 - fe) * (eqC * (pot + 2 * B) * k - B);
      EVpass = eq * pot * k;
      betDesc = 'a bet of about two-thirds of the pot'; passDesc = 'checking';
    } else {
      const R = 3 * toCall, P = pot + toCall;      // pot including their bet
      EVagg = fe * P + (1 - fe) * (eqC * (P + 2 * R - toCall) * k - R);
      const EVcall = eq * k * (P + toCall) - toCall;
      EVpass = Math.max(0, EVcall);
      betDesc = 'a raise to about three times their bet'; passDesc = EVcall > 0 ? 'calling' : 'folding';
    }
  }
  const diff = (EVagg - EVpass) / bb;
  const thresh = Math.max(.6, .06 * pot / bb);
  const call = diff > thresh ? 'push' : diff < -thresh ? 'hold' : 'close';
  // good hands: not raising them is judged by the starting-hand checks, so only the raise itself counts here
  if (pre && p >= .55 && !(aggressive && call === 'push')) return null;
  // nobody needs to be told off for folding seven-two: a steal with junk is never the lesson
  if (pre && p < .3 && call === 'push' && !aggressive) return null;
  const fits = call === 'close' || (call === 'push') === aggressive;
  const paras = [];
  // only the factors that decided it: the ones on the winning side first, at most two per side
  const P2 = pros.filter(Boolean), C2 = cons.filter(Boolean);
  const why = [];
  const forTxt = P2.length ? `${pre ? 'Everyone folded to you' : 'For a bet'}: ${list(P2.slice(0, 2))}.` : '';
  const agTxt = C2.length ? `Against it: ${list(C2.slice(0, 2))}.` : '';
  if (diff >= 0) { if (forTxt) why.push(forTxt); if (agTxt && C2.length) why.push(agTxt); } else { if (agTxt) why.push(agTxt); if (forTxt) why.push(forTxt); }
  paras.push(why.join(' '));
  const needFold = pre ? null : (toCall > 0 ? null : .66 / 1.66);
  paras.push(`${cap(betDesc)} would win right away ${oneIn(fe)} (${pctTxt(fe)})${needFold && fe > .15 ? `; on its own it needs to work ${pctTxt(needFold)} of the time` : ''}${!pre && outs >= 8 && street !== 'river' && fe > .15 ? ', and you don\'t need that many folds when your draw can still come in' : ''}.`);
  const amt = Math.abs(diff) < 1 ? 'a little' : `roughly ${Math.abs(diff).toFixed(Math.abs(diff) < 3 ? 1 : 0)} big blinds`;
  const did = { fold: 'folded', check: 'checked', call: 'called', bet: 'bet', raise: 'raised' }[action] ?? action;
  let label;
  if (call === 'push') {
    label = aggressive ? 'Correct to push' : 'Should have pushed';
    paras.push(aggressive ? `You ${did}. Correct: by the rough numbers that's worth ${amt} more than ${passDesc}, on average.`
      : `You ${did}. That was a mistake: by the rough numbers, ${betDesc} was worth ${amt} more on average than ${passDesc}. Nobody had shown interest in this pot, and you let it go.`);
  } else if (call === 'hold') {
    label = aggressive ? 'Should have held back' : 'Correct to hold back';
    paras.push(aggressive ? `You ${did}. That was a mistake: it's likely to cost ${amt} on average compared with ${passDesc}. It won't get enough folds, and when it's called you're usually behind. Aggression only works when someone is likely to give up; it doesn't force a result.`
      : `You ${did}. Correct: pushing here would likely cost ${amt} on average — not enough folds, and too often behind when called.`);
  } else {
    label = 'Marginal';
    const better = diff > 0 ? 'pushing' : passDesc;
    paras.push(`It's close by the rough numbers, with ${better} slightly ahead${(diff > 0) === aggressive ? ' — which is what you did' : ` — you chose ${aggressive ? 'to push' : passDesc}, the slightly worse option`}. Against players who fold more, push; against callers, don't.`);
  }
  return { call, youDid, fits, label, text: paras.join('\n\n'), diffBB: +diff.toFixed(1), fe, pros: pros.filter(Boolean), cons: cons.filter(Boolean), betDesc, passDesc };
}
