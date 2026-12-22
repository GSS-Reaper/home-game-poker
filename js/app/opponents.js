// "Who you're up against": how the other players' patterns (tonight and in earlier games) should change this decision.
// Each case reads a specific habit (blind stealing, re-raising a lot, betting every flop, tight raisers, frequent
// limpers, maniacs) from the tracker, says what it means for this spot, and weighs whether loosening up (or tightening)
// is the right adjustment — including whether you're already playing too many hands.
// Returns { kind, label, text, rec, fits, who } or null when no player's pattern bears on the decision.

const pct = x => `${Math.round(x * 100)}%`;
const top = p => p >= .5 ? `top ${Math.max(1, Math.round((1 - p) * 100))}%` : `bottom ${Math.max(1, Math.round(p * 100))}%`;
const did = a => ({ fold: 'folded', check: 'checked', call: 'called', bet: 'bet', raise: 'raised' }[a] ?? a);
const ACT = { raise: 're-raise', call: 'call', fold: 'fold', continue: 'continue (call or raise)', check: 'check' };

export function opponentLens(x) {
  const { pre, street, action, p, eq, need, toCall, isSB, isBB, late, opener, openerFirstIn, openerLate, raisedPre, limpers, limperNames,
    villain, villainIsPreRaiser, facingFirstBet, tracker, youVpip, youDealt, decent, draw, headsUp } = x;
  const youLoose = youDealt >= 20 && youVpip > .32, youTight = youDealt >= 20 && youVpip < .16;
  const looseNote = youLoose ? ` You're already playing ${pct(youVpip)} of hands tonight (solid players are around 20–30%), so make this a targeted adjustment against this player in this spot — not a reason to play more hands everywhere.`
    : youTight ? ` You're playing only ${pct(youVpip)} of hands tonight, so you have room to loosen up here without becoming a loose player overall.` : '';
  const P = [];
  let rec = null, label = '', kind = '';

  // ---- 1. a blind-stealer raised first from a late seat and you're in the blinds
  if (pre && raisedPre === 1 && opener && openerFirstIn && openerLate && (isSB || isBB)) {
    const r = tracker.read(opener.name);
    if (r.steal != null && r.steal >= .45 && r.st.stealOpp >= 5) {
      kind = 'steal'; const range = Math.min(.9, r.steal * .95);       // roughly the share of hands he raises from there
      P.push(`${opener.name} has raised ${r.st.steal} of the ${r.st.stealOpp} times it was folded to them in a late seat ${r.span}${r.st.stealVsYou >= 2 ? ` — ${r.st.stealVsYou} of those with you in the blinds` : ''}. That's raising with something like the ${top(1 - range)} of hands, so their raise here says little about their cards.`);
      const valueLine = 1 - range * .35, defendLine = 1 - range * (isBB ? .8 : .55);
      const f3 = r.foldTo3b, calls3 = f3 != null && f3 < .35;
      if (p >= valueLine) { rec = 'raise'; P.push(`Your hand (${top(p)} of starting hands) is well ahead of that many hands. Re-raise: it gets more money in while you're ahead and puts you in charge of the hand.`); }
      else if (p >= defendLine) {
        rec = isBB ? (f3 != null && f3 >= .6 ? 'raise' : 'call') : (f3 != null && f3 >= .55 ? 'raise' : 'fold');
        P.push(isBB ? `Your hand (${top(p)}) is better than much of what they raise with here, and from the big blind you already have money in, so this is a hand to defend rather than give up.` : `Your hand (${top(p)}) is middling against the hands they raise. From the small blind, calling is weak because you'll act first after the flop and the big blind can still raise.`);
        if (f3 != null) P.push(f3 >= .55 ? `They've folded to ${r.st.f3b} of ${r.st.f3bOpp} re-raises ${r.span}, so a re-raise wins the pot outright often — that's the best way to punish the stealing.` : calls3 ? `They rarely fold to re-raises (${r.st.f3bOpp - r.st.f3b} of ${r.st.f3bOpp} times they continued), so re-raise only your better hands and ${isBB ? 'call with hands that play well after the flop' : 'fold the rest'}.` : '');
      } else { rec = 'fold'; P.push(`Even against someone raising this often, your hand (${top(p)}) is too weak to play when you have to act first. Playing more hands here means decent aces, pairs, and cards close in rank and of one suit, not everything.`); }
      const strongShown = r.shownBig.filter(c => c === 'strong' || c === 'nuts').length;
      if (r.shownBig.length >= 2 && strongShown / r.shownBig.length > .6) P.push(`One caution: when we've seen their cards after big bets, they've mostly been strong — they may be raising often but not wildly.`);
      P.push(rec === 'fold' ? `Is loosening up the answer? Against this player, from the blinds, yes — defend more of your decent hands — but not with a hand this weak.${looseNote}` : `Is loosening up the answer? Against this player, from the blinds, yes: folding every time hands them the blinds for free, and they raise so many hands that your decent ones are often ahead.${looseNote}`);
      label = rec === 'fold' ? 'Stealer, but your hand is too weak' : rec === 'raise' ? 'Punish the steal: re-raise' : 'Defend against the steal';
    }
  }
  // ---- 2. a very tight player raised
  if (!kind && pre && raisedPre >= 1 && opener) {
    const r = tracker.read(opener.name);
    if (r.n >= 15 && r.vpip < .18) {
      kind = 'nit_raise';
      P.push(`${opener.name} plays very few hands (${r.st.vpip} of ${r.n} ${r.span}) and raises even fewer (${r.st.pfr}). When a player like that raises, it usually means a strong hand.`);
      rec = p >= .9 ? 'continue' : 'fold';
      P.push(rec === 'fold' ? `Your hand (${top(p)}) is behind most of what they raise with. This is a spot to tighten up, not loosen: let them have it.` : `Your hand (${top(p)}) is strong enough to continue even against a tight raiser, but be ready to slow down after the flop if they keep betting.`);
      label = rec === 'fold' ? 'Tight player raised: tighten up' : 'Tight raiser, but your hand holds up';
    }
  }
  // ---- 3. a frequent re-raiser re-raised your open
  if (!kind && pre && raisedPre >= 2 && villain) {
    const r = tracker.read(villain);
    if (r.threeBet != null && r.threeBet >= .15 && r.st.tbOpp >= 6) {
      kind = 'threebettor';
      P.push(`${villain} re-raises a lot: ${r.st.tb} of ${r.st.tbOpp} times they faced a raise ${r.span} (most players re-raise well under 10%). Their re-raise here doesn't have to mean a huge hand.`);
      rec = p >= .82 ? (p >= .93 ? 'raise' : 'continue') : 'fold';
      P.push(rec === 'fold' ? `Even so, your hand (${top(p)}) is too weak to keep playing a bigger pot${toCall ? '' : ''}. Folding your weakest hands is fine; it's the good hands you can't let them push off.` : `Your hand (${top(p)}) is too good to fold to someone who re-raises this often. ${rec === 'raise' ? 'Re-raise again.' : 'Call, or re-raise with the best of these.'}`);
      label = rec === 'fold' ? 'Frequent re-raiser, but fold this one' : 'Don\'t let a frequent re-raiser push you off';
    }
  }
  // ---- 4. a player who limps a lot: raise to isolate
  if (!kind && pre && raisedPre === 0 && limpers >= 1 && limperNames?.length) {
    const rs = limperNames.map(nm => ({ nm, r: tracker.read(nm) })).filter(o => o.r.limp != null && o.r.limp >= .3);
    if (rs.length) {
      kind = 'limpers';
      P.push(`${rs.map(o => `${o.nm} (${pct(o.r.limp)} of the time)`).join(' and ')} ${rs.length > 1 ? 'just call' : 'just calls'} the big blind a lot, usually with hands that weren't good enough to raise.`);
      const strong = p >= .62 || (p >= .5 && late);
      rec = strong ? 'raise' : isBB ? 'check' : 'fold';
      P.push(strong ? `Raise — bigger than normal, about 1 extra big blind for each player who called — to play against their weak hand${rs.length > 1 ? 's' : ''} as the one in charge, ideally against just one of them. Your hand (${top(p)}) is good enough${p < .62 ? ', and in a late seat you\'ll have position' : ''}.`
        : isBB ? `Your hand (${top(p)}) isn't strong enough to raise them out of the pot, so take the free flop and play carefully.` : `Your hand (${top(p)}) isn't strong enough to raise, and calling along just builds a pot against several players that you'll often lose. Fold.`);
      label = rec === 'raise' ? 'Raise the players who just called' : 'Not a hand to raise them with';
    }
  }
  // ---- 5. facing a flop bet from someone who bets almost every flop after raising
  if (!kind && !pre && street === 'flop' && villainIsPreRaiser && facingFirstBet && headsUp && villain) {
    const r = tracker.read(villain);
    if (r.cbet != null && r.cbet >= .8 && r.st.cbOpp >= 5) {
      kind = 'cbettor';
      P.push(`${villain} bets the flop almost every time they raised before it (${r.st.cb} of ${r.st.cbOpp} ${r.span}). Most flops miss most hands, so many of those bets are made with nothing.`);
      rec = decent || draw || eq >= need ? 'continue' : 'fold';
      P.push(rec === 'continue' ? `So don't give up hands like yours (${decent ? 'a pair or better' : draw ? 'a real draw' : 'enough to beat their weak bets'}): call, or raise to turn the tables. Folding these hands is exactly what their constant betting counts on.` : `Even so, with almost nothing you can let this one go — the adjustment is to keep your pairs and draws, not to call with air.`);
      label = rec === 'continue' ? 'Constant flop-bettor: don\'t give up' : 'Constant flop-bettor, but you have nothing';
    }
  }
  // ---- 6. a maniac raised (raises a huge share of hands, not just from late seats)
  if (!kind && pre && raisedPre >= 1 && opener) {
    const r = tracker.read(opener.name);
    if (r.n >= 12 && r.pfr >= .3) {
      kind = 'maniac';
      P.push(`${opener.name} raises before the flop with ${r.st.pfr} of ${r.n} hands ${r.span} — far more than the 15–20% a solid player does. Their raise means much less than usual.`);
      rec = p >= .8 ? 'raise' : p >= .6 ? 'call' : 'fold';
      P.push(rec === 'fold' ? `Still, your hand (${top(p)}) isn't good enough: against a wild player, loosening up means playing more good-but-not-great hands, not junk. Fold this one and wait.` : rec === 'call' ? `Your hand (${top(p)}) is ahead of many of the hands they raise. Call and let them keep betting into you; don't try to bluff a player who doesn't fold.` : `Your hand (${top(p)}) is well ahead of the hands they raise. Re-raise: they'll often put more in with worse.`);
      label = rec === 'fold' ? 'Wild raiser, but this hand is still a fold' : 'Wild raiser: play more of your good hands';
    }
  }
  if (!kind) return null;
  const actNorm = action === 'bet' ? 'raise' : action;
  const fits = rec === 'check' ? actNorm === 'check' || actNorm === 'raise' : rec === 'continue' ? actNorm === 'call' || actNorm === 'raise' : rec === 'raise' ? actNorm === 'raise' : rec === 'call' ? actNorm === 'call' || actNorm === 'raise' : actNorm === 'fold' || actNorm === 'check';
  const recTxt = rec === 'raise' && raisedPre === 0 ? 'raise' : ACT[rec] ?? rec;
  { // someone who isn't playing like themselves: say so, since the counts above cover every game
    const who = kind === 'threebettor' || kind === 'cbettor' ? villain : opener?.name ?? limperNames?.[0], r = who && tracker.read(who);
    if (r?.shift) P.push(`Tonight ${who} has been much ${r.shift} than usual: ${r.now.vpip} of ${r.now.dealt} hands, against ${pct(r.old.vpip / r.old.dealt)} in earlier games. Give tonight more weight.`);
  }
  P.push(fits ? `You ${did(action)}, which fits.` : `You ${did(action)}; against this player the better choice was to ${recTxt}.`);
  return { kind, label, text: P.filter(Boolean).join('\n\n'), rec, recTxt, fits, who: kind === 'threebettor' || kind === 'cbettor' ? villain : opener?.name ?? limperNames?.[0] };
}

/** the patterns at the table worth adjusting to (for the review's table section and the player profiles) */
export function tablePatterns(tracker, present = null) {
  const out = [];
  for (const nm of new Set([...Object.keys(tracker.p), ...(present ?? [])])) {
    if (present && !present.includes(nm)) continue;
    const r = tracker.read(nm); if (r.n < 12) continue;
    if (r.shift) out.push(`${nm} is playing much ${r.shift} than usual tonight: ${r.now.vpip} of ${r.now.dealt} hands, against ${pct(r.old.vpip / r.old.dealt)} in earlier games.`);
    if (r.steal != null && r.steal >= .5 && r.st.stealOpp >= 5) out.push(`${nm} raises ${r.st.steal} of ${r.st.stealOpp} times when it's folded to them in a late seat. From the blinds, re-raise your better hands${r.foldTo3b != null && r.foldTo3b >= .55 ? ' (they fold to re-raises often)' : ''} and defend the big blind more; don't loosen up elsewhere because of it.`);
    else if (r.pfr >= .3) out.push(`${nm} raises before the flop with ${pct(r.pfr)} of hands. Play a few more good hands against them, call them with weaker hands than usual, and don't bluff them.`);
    if (r.vpip < .17) out.push(`${nm} plays only ${pct(r.vpip)} of hands. Respect their raises, and raise when only they're left to fold.`);
    if (r.limp != null && r.limp >= .35) out.push(`${nm} just calls the big blind ${pct(r.limp)} of the time. Raise bigger with good hands to play against them alone.`);
    if (r.cbet != null && r.cbet >= .8) out.push(`${nm} bets almost every flop after raising (${r.st.cb} of ${r.st.cbOpp}). Keep your pairs and draws against those bets.`);
    if (r.st.faced >= 6 && r.foldRate <= .3) out.push(`${nm} rarely folds to bets (${pct(r.foldRate)}). Bet your good hands bigger and don't bluff them.`);
    else if (r.st.faced >= 6 && r.foldRate >= .6) out.push(`${nm} folds to bets ${pct(r.foldRate)} of the time. Bet when they check to you.`);
  }
  return out.slice(0, 4);
}

/** what you've seen of one player, for their profile: { n, facts, advice } */
export function habitsOf(tracker, name) {
  const r = tracker.read(name), st = r.st, facts = [];
  if (r.n < 12) return { n: r.n, facts, advice: [] };
  facts.push(['Plays', `${pct(r.vpip)} of hands${r.vpip > .45 ? ' (a lot)' : r.vpip < .18 ? ' (very few)' : ''}`]);
  facts.push(['Raises before the flop', `${pct(r.pfr)} of hands`]);
  if (st.faced >= 6) facts.push(['Folds to a bet', `${pct(r.foldRate)} of the time`]);
  if (st.sdAfterBig.length >= 2) { const s = st.sdAfterBig.filter(c => c === 'strong' || c === 'nuts').length; facts.push(['Big bets', `strong ${s} of the ${st.sdAfterBig.length} times you saw the cards`]); }
  return { n: r.n, facts, advice: tablePatterns(tracker, [name]) };
}
