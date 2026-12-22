// Bet sizing review: for every bet or raise you make, was the size right for what the bet was trying to do?
// Returns { off: 'small'|'big'|null, label, text (paragraphs separated by \n\n), intent, frac, lo, hi, cost } or null.
//
// The logic follows standard small-stakes / home-game sizing advice:
//  - value bets: the biggest size worse hands will still call; bigger on boards with draws (charge them), bigger
//    against players who call a lot, smaller against players who fold a lot; on the river, size only for what pays.
//  - thin value / protection: modest; big bets only get called by better hands.
//  - semi-bluffs: big enough that folding is attractive; bluffs: priced by how often they need to work.
//  - preflop opens: about 3 BB + 1 per limper (+1 at a table that calls a lot, +½ from the blinds);
//    re-raises about 3× in position, 4× out of position, + 1× per caller in between.

const pctTxt = x => `${Math.round(x * 100)}%`;
const bbTxt = (v, bb) => `${+(v / bb).toFixed(1)} big blind${+(v / bb).toFixed(1) === 1 ? '' : 's'}`;
const oneIn = p => p <= 0 ? 'almost never' : `about 1 time in ${(1 / p).toFixed(p > .4 ? 1 : 0)}`;
const sizeWord = f => f >= 1.2 ? 'more than the whole pot' : f >= .9 ? 'about the size of the pot' : f >= .6 ? 'a big bet' : f >= .4 ? 'a medium bet' : f >= .25 ? 'a small bet' : 'a tiny bet';
const range = (lo, hi) => `${Math.round(lo * 100)}–${Math.round(hi * 100)}%`;

export function postflopSizing(x) {
  const { action, amt, to, pot, bb, eq, strong, decent, draws, outs, river, drawy, tex, opps, main, mr, calls, folds, facingTo, allin, foldReq } = x;
  const raise = action === 'raise' && facingTo > 0;
  const intent = strong ? 'value' : decent ? 'thin' : (draws && !river) ? 'semi' : 'bluff';
  const who = main?.name ?? (opps.length === 1 ? opps[0].name : null);
  const callsTxt = calls && mr ? `${who} calls a lot (played ${mr.st.vpip} of ${mr.n} hands tonight), so they'll pay a bigger bet with worse hands` : null;
  const foldsTxt = folds && mr ? `${who} folds to bets ${pctTxt(mr.foldRate)} of the time tonight, so a big bet mostly scares off the hands you beat` : null;
  const paras = [];
  const reasons = [];
  let lo, hi, frac, unit, sizeDesc;

  if (raise) {
    // measured as a multiple of the bet you faced
    frac = to / facingTo; unit = 'x';
    sizeDesc = `You raised to ${bbTxt(to, bb)} over a ${bbTxt(facingTo, bb)} bet — ${frac.toFixed(1)} times their bet.`;
    if (intent === 'value') { lo = river ? 2.2 : 2.5; hi = river ? 3.2 : 3.5; if (calls) { hi += 1; reasons.push(callsTxt); } if (drawy && !river) reasons.push('the board has draws, and a real raise makes them pay the wrong price to chase'); }
    else if (intent === 'thin') { lo = 2.2; hi = 3; reasons.push('a decent hand that raises wants to get called by worse, not to blow everyone out'); }
    else { lo = 2.5; hi = 3.5; reasons.push('a raise that is meant to make them fold has to look like a strong hand; a tiny raise invites a call'); }
  } else {
    frac = amt / Math.max(1, pot); unit = 'pot';
    sizeDesc = `You bet ${bbTxt(amt, bb)} into a ${bbTxt(pot, bb)} pot — about ${pctTxt(frac)} of the pot, ${sizeWord(frac)}.`;
    if (intent === 'value') {
      if (river) { lo = eq >= .85 ? .66 : .5; hi = eq >= .85 ? 1 : .8; reasons.push('on the river there are no more cards to protect against, so the only question is how much a worse hand will pay'); }
      else if (drawy) { lo = .6; hi = .85; reasons.push(`the board has ${tex.flushPossible || tex.wet > .5 ? 'flush and straight' : 'straight'} draws on it, and you want them to pay a real price to chase${frac < .6 ? ` — at ${pctTxt(frac)} of the pot a draw only needs to win ${oneIn(frac / (1 + 2 * frac))} to call, and a flush draw wins about 1 time in 5 on the next card alone, so a bet that small lets them in cheaply` : ''}`); }
      else { lo = .4; hi = .7; reasons.push('the board has few draws, so there\'s less to protect against — you\'re sizing for what one-pair hands will call'); }
      if (calls) { lo += .1; hi = Math.min(1.5, hi + .3); reasons.push(callsTxt); }
      else if (folds && !drawy) { lo = .33; hi = .55; reasons.push(foldsTxt); }
      if (opps.length > 1) { lo += .05; hi += .1; reasons.push(`with ${opps.length} players in, someone is more likely to have something worth calling with`); }
    } else if (intent === 'thin') {
      if (river) { lo = .25; hi = .5; reasons.push('on the river a medium-strength hand is betting only to get called by worse; a big bet gets called by better and folds out worse'); }
      else if (drawy) { lo = .45; hi = .7; reasons.push('your hand is probably ahead but vulnerable, and the board has draws: a solid bet makes them pay, a tiny one lets them in cheaply'); }
      else { lo = .3; hi = .55; reasons.push('your hand is probably ahead but not by much, so a modest bet keeps worse hands calling and keeps the pot a size you\'re comfortable with'); }
      if (calls) { hi += .1; reasons.push(callsTxt); }
    } else if (intent === 'semi') {
      lo = .5; hi = .8;
      reasons.push(`you win two ways: they fold now, or you hit one of your ${outs} cards. The bet has to be big enough that folding looks attractive`);
      if (opps.length > 1) reasons.push(`with ${opps.length} players in, it's much harder to get everyone to fold, so don't overdo it`);
    } else {
      lo = river ? .5 : .33; hi = river ? .85 : .66;
      reasons.push(river ? 'a river bluff has to tell a believable story of a strong hand; a small river bet looks weak and gets looked up' : 'an early bluff doesn\'t need to be big — a half-pot bet tells the same story as one the size of the pot and risks less when they call');
    }
  }
  const fmt = v => unit === 'x' ? `${v.toFixed(1)}×` : pctTxt(v);
  const target = unit === 'x' ? `about ${lo.toFixed(1)}–${hi.toFixed(1)} times their bet (${bbTxt(lo * facingTo, bb)}–${bbTxt(hi * facingTo, bb)})` : `about ${range(lo, hi)} of the pot (${bbTxt(lo * pot, bb)}–${bbTxt(hi * pot, bb)})`;

  paras.push(sizeDesc);
  paras.push({
    value: 'What this bet was for: getting paid. You were likely ahead, so the goal is to get paid by worse hands. The right size is the biggest one that worse hands will still call — too small and you leave money behind; too big and only better hands call.',
    thin: 'What this bet was for: a bit of both: getting paid, and making others pay to catch up. Your hand was probably ahead, but not by much. You want worse hands to call and draws to pay, without building a pot that only better hands will play for.',
    semi: 'What this bet was for: betting a draw. You weren\'t ahead yet, but you had a draw. You win if they fold now, and you can still hit your card if they call — so the bet should be big enough to make folding tempting.',
    bluff: 'What this bet was for: a bluff. It only makes money if they fold.',
  }[intent]);
  if (intent === 'bluff' || intent === 'semi') {
    const need = unit === 'x' ? null : frac / (1 + frac);
    if (need != null) paras.push(`A bet of ${pctTxt(frac)} of the pot needs them to fold ${pctTxt(need)} of the time just to break even.${foldReq != null ? ` ${opps.length > 1 ? 'Everyone folding' : `${who} folding to a bet`} has happened about ${pctTxt(foldReq)} of the time tonight.` : ''} Smaller bets need fewer folds; bigger ones need more.`);
  }
  paras.push(`For this spot, aim for ${target}, because ${reasons.filter(Boolean).join('; and ')}.`);

  // the verdict on the size
  let off = null, label;
  const allinShort = allin && (unit === 'pot' ? frac <= hi * 1.6 : true);
  if (frac < lo * .8 && !allin) off = 'small';      // all-in is all you had: it can't be too small
  else if (frac > hi * 1.3 && !allinShort) off = 'big';
  if (allin && !off) { label = 'All-in'; paras.push(`You were all-in, so the size was set mostly by your stack.`); }
  else if (!off) {
    label = frac < lo ? 'Slightly too small' : frac > hi ? 'Slightly too big' : 'Correct size';
    paras.push(frac < lo ? 'Yours was under that. Small enough not to be a big error, but it leaves money behind every time, and it adds up over many hands.' : frac > hi ? 'Yours was over that. Not a big error, but it risks more than the spot needs.' : 'Your size fit.');
  } else if (off === 'small') {
    label = 'Too small';
    paras.push(intent === 'value' ? `Yours was smaller than that. Worse hands that called ${fmt(frac)} would usually have called ${fmt(lo)} too, so the difference is money you didn't collect${drawy && !river ? ' — and you let the draws in cheaply' : ''}.`
      : intent === 'bluff' || intent === 'semi' ? `Yours was smaller than that. A small bet is cheap to call, so it rarely gets the fold you need — and when it doesn't, you've still put money in with the worst hand.`
      : `Yours was smaller than that. It's not a big mistake, but it gave ${drawy ? 'draws a cheap price and ' : ''}worse hands an easy call for less than they'd have paid.`);
  } else {
    label = 'Too big';
    paras.push(intent === 'value' ? `Yours was bigger than that. When you bet this much, the worse hands you wanted to get paid by mostly fold, and the hands that call are the ones that beat you.`
      : intent === 'thin' ? `Yours was bigger than that. With a medium-strength hand, a big bet turns it into a bluff: worse hands fold and better hands call.`
      : `Yours was bigger than that. A bigger bluff needs more folds to pay off, and it loses more when it gets called. A smaller bet tells the same story for less.`);
  }
  const mid = (lo + hi) / 2;
  const cost = off ? Math.abs(mid - frac) * (unit === 'x' ? facingTo : pot) / bb * .08 : 0;
  return { off, label, text: paras.join('\n\n'), intent, frac, lo, hi, unit, cost: +cost.toFixed(1), reasons: reasons.filter(Boolean), sizeDesc, purpose: paras[1] };
}

export function preflopSizing(x) {
  const { to, bb, raisedPre, lastRaiseTo, limpers, coldCallers, blind, loose, allin, stack, p } = x;
  const xbb = to / bb, paras = [], reasons = [];
  let lo, hi, frac, unit, desc, what;
  if (raisedPre === 0) {
    unit = 'bb'; frac = xbb;
    const base = 3 + limpers + (loose ? 1 : 0) + (blind ? .5 : 0);
    lo = base - .5; hi = base + 1;
    desc = `You raised to ${xbb.toFixed(1)} big blinds.`;
    what = 'An opening raise does two jobs: it can win the blinds straight away, and when it gets called it builds a pot with you holding the better hand against fewer players.';
    reasons.push('a standard opening raise is about 3 big blinds');
    if (limpers) reasons.push(`each player who already just called (${limpers} here) adds 1 more, because they've already shown they'll put money in and a small raise gives them a cheap call`);
    if (loose) reasons.push('this table calls a lot, so a slightly bigger raise still gets called by worse hands while thinning the field');
    if (blind) reasons.push('from the blinds you\'ll be first to act after the flop, so a bit more now makes it costlier for others to come along and act after you every time');
  } else {
    unit = 'x'; frac = to / Math.max(1, lastRaiseTo);
    desc = `You re-raised to ${xbb.toFixed(1)} big blinds over a raise to ${(lastRaiseTo / bb).toFixed(1)} — ${frac.toFixed(1)} times their raise.`;
    if (raisedPre === 1) {
      const t = (blind ? 3.8 : 3) + coldCallers;
      lo = t - .4; hi = t + .8;
      what = 'A re-raise either takes the pot right now or builds a bigger one while you probably hold the better hand.';
      reasons.push(blind ? 'from the blinds, a re-raise should be about 4 times their raise, because you\'ll act first all hand and want to end it sooner or play a bigger pot with the better hand' : 'when you act last, a re-raise of about 3 times their raise is standard');
      if (coldCallers) reasons.push(`${coldCallers} other player${coldCallers > 1 ? 's' : ''} already called the raise, so you add about 1× each to keep it from being a cheap pot for everyone`);
    } else {
      lo = 2.1; hi = 2.7;
      what = 'A raise on top of a re-raise usually means a very strong hand.';
      reasons.push('at this point the pot is already big, so about 2.2–2.5 times their re-raise is enough (or all-in when stacks are short)');
    }
  }
  if (allin) {
    const deep = stack != null && stack / bb > 40;
    paras.push(desc, what);
    if (deep && p < .93) { paras.push(`You moved all-in with a deep stack (${Math.round(stack / bb)} big blinds). With anything short of aces or kings, that risks your whole stack to win a small pot: the hands that call usually beat you, and the hands you beat fold. A normal-sized raise keeps you in the hand for much less.`); return { off: 'big', label: 'Too big', text: paras.join('\n\n'), intent: 'preflop', frac, lo, hi, unit, cost: 2 }; }
    paras.push(deep ? 'All-in with a deep stack is the wrong size even with a top hand: a normal raise gets more from worse hands, which fold to an all-in.' : 'You were short enough that all-in is the natural size.');
    return { off: null, label: 'All-in', text: paras.join('\n\n'), intent: 'preflop', frac, lo, hi, unit, cost: 0 };
  }
  const fmt = v => unit === 'x' ? `${v.toFixed(1)}×` : `${v.toFixed(1)} big blinds`;
  paras.push(desc, what, `Here, aim for about ${fmt(lo)}–${fmt(hi)}${unit === 'x' ? ` (${(lo * lastRaiseTo / bb).toFixed(1)}–${(hi * lastRaiseTo / bb).toFixed(1)} big blinds)` : ''}: ${reasons.join('; ')}.`);
  let off = null, label;
  if (frac < lo * .85) off = 'small'; else if (frac > hi * 1.35) off = 'big';
  if (!off) { label = frac < lo ? 'Slightly too small' : frac > hi ? 'Slightly too big' : 'Correct size'; paras.push(frac < lo ? 'Yours was under that: a small error, but an error.' : frac > hi ? 'Yours was over that: a small error, but an error.' : 'Your size fit.'); }
  else if (off === 'small') { label = 'Too small'; paras.push(`Yours was smaller than that. A small ${raisedPre ? 're-raise' : 'raise'} gives everyone a good price to call, so you end up playing your good hand against more players and worse odds — and you get less money in while you're ahead.`); }
  else { label = 'Too big'; paras.push(`Yours was bigger than that. An oversized ${raisedPre ? 're-raise' : 'raise'} mostly folds out the hands you beat and gets called by the ones that beat you, and it costs more the times you have to give up.`); }
  const cost = off ? Math.abs((lo + hi) / 2 - frac) * (unit === 'x' ? lastRaiseTo / bb : 1) * .25 : 0;
  return { off, label, text: paras.join('\n\n'), intent: 'preflop', frac, lo, hi, unit, cost: +cost.toFixed(1), reasons, sizeDesc: desc, purpose: what };
}
