// The one decision that mattered most in a hand, told the way it looked at the table: what you were facing, what the
// other player could have by then, what had happened earlier tonight, what was at stake, why it was hard, and how
// clear the answer really was. Plain words; the few poker terms left are tappable (glossary.js).
import { holding, oneIn, bbs, cap, list } from './words.js';
import { num } from './night.js';
export { holding };

const ON = { preflop: 'before the flop', flop: 'on the flop', turn: 'on the turn', river: 'on the river' };
const isBad = s => s.verdict === 'ok' || s.verdict === 'leak';
const often = p => { const n = Math.round(p * 10); return n >= 10 ? 'nearly every time' : n <= 0 ? 'almost never' : n === 5 ? 'about half the time' : `about ${n} time${n === 1 ? '' : 's'} in 10`; };
const LOOSE = new Set(['call_loose_pre', 'call_dominated', 'limp_weak', 'raise_loose_pre', 'sb_complete']);
const sizeW = f => f < .3 ? 'a small amount' : f < .45 ? 'about a third of the pot' : f < .6 ? 'about half the pot' : f < .85 ? 'about two-thirds of the pot' : f < 1.2 ? 'about the size of the pot' : 'more than the whole pot';

function score(s) {
  const stake = Math.min(1.5, (s.spot.pot + s.spot.toCall) / s.spot.bb / 25), base = .2 + stake * (s.close ? 1 : .55);
  return s.verdict === 'leak' ? 2.5 + s.cost * .3 + stake : s.verdict === 'ok' ? 1.2 + s.cost * .3 + stake : s.verdict === 'tune' ? .35 + base + s.cost * .2 : base;
}

export function keyMoment(steps, hand, tracker) {
  const night = tracker.night, C = steps.filter(s => s.spot && !(['fold_pre', 'check_bb'].includes(s.kind) && s.verdict === 'good' && !s.close));
  if (!C.length) return null;
  const st = C.reduce((a, b) => score(b) > score(a) ? b : a), i = steps.indexOf(st), bad = isBad(st);
  const sp = st.spot, bb = sp.bb, pre = st.street === 'preflop', cx = st.ctx, v = sp.villain, solo = sp.against.length === 1 ? sp.against[0] : null, who = v ?? solo;
  const ph = (k, o) => night.phrase(k, o), P = [], put = (k, text) => { if (text) P.push({ k, text }); };
  const small = !bad && !st.close && (sp.pot + sp.toCall) / bb < 7;

  // ---- the situation
  const hold = holding(sp.you, sp.board), costShare = sp.toCall / Math.max(1, sp.stack), allIn = sp.toCall > 0 && sp.toCall >= sp.stack;
  const s1 = [], myPair = !pre && /^a pair/.test(hold);
  if (pre) {
    const top = cx.p != null ? Math.max(1, Math.round((1 - cx.p) * 100)) : null;
    s1.push(`You had ${hold}${top != null ? (top <= 50 ? `, a hand in the best ${top}% of starting hands` : `, which is weaker than about ${100 - Math.round(cx.p * 100)}% of starting hands`) : ''}${/blind/.test(sp.pos) ? `, in the ${sp.pos}` : sp.pos === 'a late seat' ? ', in one of the last seats to act' : ''}.`);
    if (st.raisedPre >= 2) s1.push(`${v ?? 'Someone'} had re-raised, and it cost ${bbs(sp.toCall / bb)} more to stay in.`);
    else if (st.raisedPre === 1) s1.push(`${st.opener ?? v ?? 'Someone'} had raised, and it cost ${bbs(sp.toCall / bb)} to call.`);
    else s1.push(sp.toCall > 0 ? 'Nobody had raised.' : 'Nobody had raised, so you could have checked.');
  } else {
    s1.push(`You had ${hold}.`);
    if (v) {
      const earlier = st.trail.filter(t => t.street !== st.street && t.street !== 'preflop' && (t.action === 'bet' || t.action === 'raise')).map(t => t.street);
      const raisedPre = st.trail.some(t => t.street === 'preflop' && t.action === 'raise'), base = sp.pot - sp.toCall, me = steps.slice(0, i).some(x => x.street === st.street && (x.did === 'bet' || x.did === 'raise'));
      const story = [raisedPre ? 'raised before the flop' : null, ...[...new Set(earlier)].map(x => `bet the ${x}`)].filter(Boolean);
      s1.push(`${v} had ${story.length ? list(story) + ', and now ' : ''}${me ? `raised you ${ON[st.street]}` : `bet ${sizeW(sp.toCall / Math.max(1, base))} ${ON[st.street]}`}.`);
      s1.push(allIn ? `Calling meant everything you had left (${bbs(sp.toCall / bb)}).` : costShare >= .25 ? `Calling ${st.did === 'fold' ? 'would have cost' : 'cost'} ${bbs(sp.toCall / bb)}, ${costShare >= .45 ? `${costShare >= .55 ? 'more than half' : 'about half'} of` : costShare >= .3 ? 'a third or more of' : 'a quarter of'} what you had left.` : `Calling ${st.did === 'fold' ? 'would have cost' : 'cost'} ${bbs(sp.toCall / bb)}.`);
    } else s1.push(`${sp.pos === 'last to act' ? (solo ? `${solo} had checked to you` : 'Everyone had checked to you') : `Nobody had bet${solo ? `, with ${solo} still to act` : `, with ${num(sp.against.length)} players still in`}`} ${ON[st.street]}, and the pot was ${bbs(sp.pot / bb)}.`);
  }
  put('scene', s1.join(' '));

  // ---- what they could have, and how that changed as the hand went on
  if (!pre && who && st.sum && !small) {
    const now = st.sum, T = st.trail.filter(t => t.street !== 'preflop' && t.none != null), first = T[0];
    const beat = now.beat, streets = new Set(T.map(t => t.street)).size;
    const weak = now.none + now.draw;
    let t = '';
    if (v && streets >= 2 && first && Math.abs(first.big - now.big) >= .1) t = `Look at everything ${v} did, not just this bet. On the ${first.street}, after they ${{ check: 'checked', call: 'called' }[first.action] ?? 'bet'}, they'd have two pair or better ${often(first.big)}. By now it's ${often(now.big)}.`;
    else if (v) t = weak >= .3 ? `Played this way, ${v} still has nothing much ${often(weak)}.` : `Played this way, ${v} rarely has nothing${weak >= .05 ? ` (${often(weak)})` : ''}.`;
    else if (st.trail.some(x => x.street !== 'preflop')) t = `From how ${who} had played it, they'd have nothing much ${often(weak)} and two pair or better ${often(now.big)}.`;
    const tie = now.tie ?? 0;
    put('read', `${t} ${beat >= .5 ? `They already have you beaten ${often(beat)}.` : tie >= .25 ? `You'd split the pot ${often(tie)}, and they have you beaten ${often(beat)}.` : `You're ahead ${often(1 - beat - tie)}.`}`.trim());
  }

  // ---- the night so far
  // (two facts about the same player's bluffs say the same thing: keep the stronger one)
  const aboutBluffs = f => f.k === 'samebluff' || f.k.startsWith('big:');
  const facts = small ? [] : night.relevant(st).filter((f, k, a) => !aboutBluffs(f) || a.findIndex(aboutBluffs) === k).slice(0, 2).filter((f, k, a) => k === 0 || f.score >= 6);
  for (const f of facts) { put('night', f.text); night.tell(f.k); }

  // ---- the tournament
  const tour = hand.ctx?.mode === 'tourney', left = sp.stack / bb;
  if (tour) {
    const c = st.pressure, T = [];
    if (c && c.need > st.price + .03) {
      T.push(`${c.alive > 2 ? `${cap(c.alive === 3 ? 'three' : c.alive === 4 ? 'four' : c.alive === 5 ? 'five' : 'six')} players were left and only two get paid, so` : 'In this spot,'} losing these chips hurts you more than winning them helps. That raises the bar: you needed to win ${oneIn(c.need) === oneIn(st.price) ? `about ${Math.round(c.need * 100)}% of the time, not just ${Math.round(st.price * 100)}%` : `${oneIn(c.need)}, not just ${oneIn(st.price)}`}.`);
      if (c.shorter) T.push(`${c.shorter === 1 ? 'Someone' : `${cap(c.shorter === 2 ? 'two' : 'several')} players`} had far fewer chips than you and would probably go out first.`);
    }
    if (st.did === 'fold' && sp.toCall > 0 && left >= 3 && costShare > .3 && !bad) T.push(`Folding kept you at ${bbs(left)}${left >= 10 ? ', enough to wait for a better spot' : ''}.`);
    else if (bad && st.did === 'call' && costShare > .35) T.push(`Folding would have left you ${bbs(left)}${left >= 10 ? ', enough to wait for a better spot' : ''}. ${allIn ? 'Calling risked your whole tournament.' : `Calling and losing left you ${bbs(left - sp.toCall / bb)}.`}`);
    else if (left <= 10 && pre && sp.pos !== 'big blind') T.push(`With only ${bbs(left)} left${hand.ctx.toNext != null && hand.ctx.toNext <= 3 ? ' and the blinds about to go up' : ''}, waiting isn't free: every round of blinds takes a real bite. Hands you'd normally fold become worth raising all-in when nobody has raised yet.`);
    put('tour', T.join(' '));
  }

  // ---- why it was hard, and how clear the answer is
  put('hard', small ? '' : tempt(st, { ph, hold, myPair, who, v, bb, allIn, solo }));
  put('verdict', verdictText(st, { ph, who, v, solo, pre, bb, tour }));

  // ---- where it started, if the trouble began earlier
  const root = steps.slice(0, i).find(s => isBad(s) && s.cost >= .3 && (LOOSE.has(s.kind) || s.kind === 'call_no_odds'));
  if (bad && root) put('root', `The trouble started earlier, ${ON[root.street]}: ${root.title[0].toLowerCase() + root.title.slice(1)}. ${root.street === 'preflop' ? 'Without that, you never face this decision.' : 'That made this decision harder than it had to be.'}`);
  // ---- the bet size, when that was the real problem
  const z = st.sizing;
  if (z?.off && !bad) put('size', sizeText(st, z, bb, who));

  // ---- what would have made a nearly-right decision right
  if (st.verdict === 'tune' && !z?.off && !st.close && st.kind !== 'limp_ok' && (st.push?.fits ?? true)) put('tune', st.tune?.[0] ?? (st.opp && !st.opp.fits ? `${st.opp.text.split('\n\n')[0]} Against that, the better choice was to ${st.opp.recTxt}.` : st.line?.fits === false ? st.line.text.split('\n\n').slice(-1)[0] : ''));
  const label = st.close ? 'Close decision' : st.verdict === 'leak' ? 'Clear mistake' : st.verdict === 'ok' ? 'Mistake' : st.verdict === 'tune' ? 'Nearly right' : 'Right decision';
  return { i, label, tone: st.close ? 'close' : st.verdict, title: titleFor(st, who, pre), paras: P, next: nextTime(st, { who, v, night, pre, tour }), small };
}

function titleFor(st, who, pre) {
  const a = { fold: 'Folding', call: 'Calling', check: 'Checking', bet: 'Betting', raise: 'Raising' }[st.did], w = who ? (st.did === 'check' ? '' : st.did === 'fold' ? ` to ${who}` : st.did === 'call' ? ` ${who}` : st.did === 'raise' && st.spot.villain ? ` ${who}` : ` into ${who}`) : '';
  return pre ? `${a}${st.did === 'raise' || !st.spot.villain ? '' : w} before the flop` : `${a}${w} on the ${st.street}`;
}

// what pulls a person toward the wrong answer in this kind of spot
function tempt(st, { ph, hold, myPair, who, v, bb, allIn }) {
  const K = st.kind, inB = st.inBefore / bb, cx = st.ctx, n = who ?? 'someone';
  if (K === 'call_no_odds') {
    if (cx.draw) return ph('t_draw', [`It's hard to fold when one card makes your hand. But that card comes less often than it feels like it does, and you pay every time it doesn't.`, `You could see the card you needed, and that makes calling feel reasonable. The question is only whether it comes often enough for this price.`]);
    if (inB >= 12) return ph('t_sunk', [`You already had ${bbs(inB)} in the pot, and folding feels like throwing them away. They weren't yours any more. The only question was whether the next ${bbs(st.spot.toCall / bb)} were worth it.`, `After putting in ${bbs(inB)}, it's natural to want to see it through. But the chips already in the pot cost the same whether you call or fold.`]);
    if (myPair) return ph('t_pair', [`What makes this hard is that ${hold.replace(/ \(.*\)/, '')} looks like something, and folding means you never find out. But it only beats a bluff here.`, `A pair is hard to let go of, especially when you can imagine ${n} betting with nothing. The bet was asking one question: does ${n} do this with a worse hand often enough?`, `Curiosity is expensive in this spot. ${hold[0].toUpperCase() + hold.slice(1).replace(/ \(.*\)/, '')} was good enough to hope with, and not good enough to call with.`]);
    return ph('t_look', [`Calling to "keep them honest" feels fair, but it has to win often enough to pay for itself.`, `You were mostly hoping ${n} was bluffing. Hope needs evidence before it's worth ${bbs(st.spot.toCall / bb)}.`]);
  }
  if (K === 'fold_good_odds') return ph('t_fold', [`A bet like this is uncomfortable because you picture the hand that beats you. Picture the others too: ${n} bets here with plenty of hands that don't.`, `Folding ends the discomfort, and that's why it's tempting. It isn't free, though: the pot was already big compared with what the call cost.`, `It's easy to treat any bet as bad news. This one was cheap for what was in the middle.`]);
  if (K === 'missed_value' || K === 'check_strong') return ph('t_check', [`Checking feels safe, because nobody can raise you and the pot might come your way anyway. What it really does is let worse hands off without paying.`, `With a good hand, the fear is that a bet will chase everyone away. Some will fold, but the ones who call are where the money comes from.`, `It's natural to want a cheap way to the end once you have something good. But a good hand only earns when someone puts chips in against it.`]);
  if (K === 'call_strong') return ph('t_slow', [`Just calling feels clever, as if you're setting a trap. But more cards were coming, and each one gave ${n} a chance to catch up for free.`, `You may have called so you wouldn't scare ${n} off. Someone who has just bet is usually willing to put in more.`]);
  if (K === 'bluff_bad' && (myPair || /^two pair/.test(hold))) return ph('t_bluffp', [`With a hand in the middle like this, it's hard to know whether you're betting because you're ahead or to make them fold. Here it was neither: better hands call and worse ones have already given up.`, `Betting a middling hand feels like finding out where you stand. It's an expensive way to ask, because mostly better hands answer.`]);
  if (K === 'bluff_bad') return ph('t_bluff', [`When checking means losing the pot, betting feels like at least doing something. It only works if they fold.`, `It's tempting to bet because it was the only way you could win. That's true, but "the only way" isn't the same as "a likely way".`]);
  if (K === 'call_loose_pre' || K === 'call_dominated' || K === 'limp_weak') return ph('t_loose', [`A hand like ${hold} looks playable, and seeing the flop feels cheap. The cost comes later, when you half-hit it and can't let go.`, st.spot.toCall <= 3 * bb ? `It's only ${bbs(st.spot.toCall / bb)}, and folding again is dull. But this is where most of the money lost over a night goes, a little at a time.` : `Folding again is dull, and ${hold} has some promise. But ${bbs(st.spot.toCall / bb)} is a lot to pay for a hand that needs help from the flop.`, `You can always imagine the flop that makes ${hold} look great. Most flops don't.`]);
  if (K === 'raise_loose_pre') return ph('t_raise', [`Raising feels strong even when the hand isn't. The trouble is what happens when someone calls.`, `It's fine to want to take charge, but players behind you hadn't acted yet, and any of them could have a real hand.`]);
  if (K === 'limp_strong' && cx.p < .93) return ph('t_mid', [`This hand is good, not great, and just calling feels like a sensible middle choice. It's the weakest of the three: you don't win the pot now, and you let several players in to beat you.`, `Just calling feels cautious. But it gives everyone behind you a cheap look, and your hand is better against one player than four.`]);
  if (K === 'fold_strong_pre' || K === 'limp_strong' || K === 'flat_premium') return ph('t_premium', [`Holding back with a hand this good can feel careful, or sneaky. Mostly it lets weaker hands in cheaply.`, `Hands this good don't come often. When they do, the aim is more chips in while you're ahead.`]);
  if (st.close && st.did === 'fold') return ph('t_closef', [`This is the uncomfortable kind: good enough to want to call, not good enough to be glad about it.`, `There was no comfortable choice here. Either way, you'd have been guessing to some degree.`]);
  if (st.close && st.did === 'call') return ph('t_closec', [`This is the uncomfortable kind: you were probably behind, but the price made it worth thinking about.`, `There was no comfortable choice here. You had to weigh a likely loss against a good price.`]);
  if (st.did === 'fold' && myPair && st.spot.street !== 'preflop') return ph('t_goodfold', [`Letting go of a pair after putting chips in is hard, because you never get to see if you were right.`, `The doubt after a fold like this is normal. You won't always find out, and that's part of it.`]);
  if (allIn && st.did === 'call') return ph('t_allin', [`Calling for all your chips is never comfortable, even when it's right.`, `With everything at stake, it's easy to look for reasons to fold. Here there weren't enough of them.`]);
  return '';
}

function verdictText(st, { ph, who, v, solo, pre, bb, tour }) {
  const n = who ?? 'them', eq = oneIn(st.eq), need = oneIn(st.need), big = st.pressure && st.need > st.price + .03;
  const cmp = `you needed to win ${need}${big ? '' : ' to break even'}, and ${eq === need ? 'that\'s about how often you\'d win' : `you'd win ${eq}`}`;
  if (st.did === 'call' && st.ctx.facing && !pre && !isBad(st) && st.push && !st.push.fits) return `Verdict: calling was fine, but raising was better. I'd expect ${solo ?? 'everyone'} to fold to a raise ${oneIn(st.push.fe)}, and when they don't, you can still win.`;
  if (st.did === 'fold' || (st.did === 'call' && st.ctx.facing && !['flat_premium', 'limp_strong', 'call_strong'].includes(st.kind))) {
    if (pre && !st.ctx.facingRaise) return st.did === 'fold' && st.push?.call === 'push' ? `Verdict: a raise was a little better. Everyone had folded to you, and I'd expect ${st.push.fe >= .5 ? 'the players left to give up more often than not' : `the players left to give up ${oneIn(st.push.fe)}`}. When they do, you win the blinds without needing a good hand.` : plainWhy(st);
    if (st.kind === 'call_dominated') return `The price was fair, but the trouble with this hand is winning small and losing big. When you pair one of these cards, the raiser often has the same pair with a better second card.`;
    if (st.close) return ph('v_close', [`Verdict: close. By my estimate ${cmp}. That's within the margin of error, so ${st.did === 'fold' ? 'folding' : 'calling'} is defensible.`, `Verdict: too close to call it right or wrong. My estimate is that ${cmp}, and a small change in how you read ${n} flips it.`]);
    const far = Math.abs(st.margin ?? 0) > .18;
    if (st.did === 'call') return isBad(st) ? `Verdict: fold. ${cap(cmp)}. ${far ? 'That isn\'t close.' : 'That\'s a steady loss over time, not a disaster.'}` : `Verdict: calling was right. ${cap(cmp)}.`;
    if (!isBad(st) && (st.margin ?? 0) >= .02) return st.street === 'river' ? `Verdict: folding was fine, though the price was fair. ${cap(cmp)}.`
      : pre ? `Verdict: folding was fine. On price alone you could have called: ${cmp}. But you only win that often if you get to the end, and with this hand you'd often have to give up after the flop.`
      : `Verdict: folding was fine. On price alone you could have called: ${cmp}. But that counts seeing every card for no more money, and ${v ?? 'someone'} would usually bet again before you got there.`;
    return isBad(st) ? `Verdict: call. ${cap(cmp)}. ${far ? 'That isn\'t close.' : 'You don\'t have to be a favorite to call, only to win often enough for the price.'}` : `Verdict: folding was right. ${cap(cmp)}.`;
  }
  if (st.did === 'check' && !isBad(st)) {
    if (st.push && !st.push.fits) return `Verdict: a bet was better. ${cap(solo ?? 'everyone')} would fold to a bet of about two-thirds of the pot ${oneIn(st.push.fe)}, and ${st.eq < .35 ? 'your hand was unlikely to win if you just waited' : 'that\'s worth more than waiting'}.`;
    return `Verdict: checking was right. ${st.eq >= .5 ? `You'd win ${eq}, which is decent but not enough to want a big pot.` : `You'd win only ${eq}, and a bet wouldn't have made ${solo ? solo : 'enough players'} fold often enough.`}`;
  }
  if (st.kind === 'missed_value' || st.kind === 'check_strong') return `Verdict: bet. You'd win ${eq}. About half to two-thirds of the pot gives ${n} a price that worse hands will pay.`;
  if (st.kind === 'call_strong') return `Verdict: raise. You'd win ${eq}, so you want more chips in now, while worse hands still like what they have.`;
  if ((st.did === 'bet' || st.did === 'raise') && !pre) {
    if (st.kind === 'bluff_bad') return `Verdict: ${st.spot.toCall > 0 ? 'fold' : 'check'}. This only made money if ${solo ? solo + ' folded' : 'everyone folded'}, and I'd expect that ${oneIn(st.push?.fe ?? st.foldEst ?? .3)}.`;
    if (st.push && !st.push.fits) return `Verdict: ${st.spot.toCall > 0 ? 'calling or folding' : 'checking'} was a little better. You'd win ${eq} if it went to the end, and I'd expect ${solo ?? 'everyone'} to fold only ${oneIn(st.push.fe)}. The hands that call are mostly the ones that beat you.`;
    if (st.kind === 'bluff_ok') return `Verdict: ${st.verdict === 'tune' ? 'a borderline bluff' : 'a good spot to bluff'}. You'd rarely win by waiting, and ${solo ?? 'they'} should fold ${oneIn(st.push?.fe ?? st.foldEst ?? .3)}.`;
    if (st.kind === 'semibluff') return `Verdict: betting was right. You weren't ahead yet, but you could win two ways: they fold now, or your card comes.`;
    return `Verdict: ${st.did === 'raise' ? 'raising' : 'betting'} was right${st.sizing?.off ? ', but not the amount' : ''}. You'd win ${eq}, and worse hands can call${st.did === 'raise' ? '' : ' you'}.`;
  }
  return plainWhy(st);
}
function plainWhy(st) {
  const K = st.kind, t = { fold_strong_pre: 'Verdict: raise. Nobody had shown any strength, and this hand beats what most people would call with.', limp_strong: 'Verdict: raise. It makes the pot bigger while you\'re ahead and leaves you against fewer players.', flat_premium: 'Verdict: re-raise. You\'re very likely ahead, and the raiser has already shown they want to play.',
    limp_weak: 'Verdict: fold. Just calling the big blind invites a raise you can\'t call, or a pot against several players with a weak hand.', limp_ok: 'Verdict: raise instead of just calling. A raise to about 3 big blinds can win right away, and it leaves fewer players to beat.', sb_complete: 'Verdict: fold. It\'s half price, but you\'ll have to act first for the rest of the hand with cards that rarely connect.',
    raise_pre: st.raisedPre > 0 ? 'Verdict: re-raising was right. It either wins the pot now or builds a bigger one with a strong hand.' : 'Verdict: raising was right. It either wins the blinds now or builds a pot with a good hand.', raise_loose_pre: 'Verdict: fold. A raise here needs everyone to fold, and when someone doesn\'t, you\'re usually behind.', call_pre: 'Verdict: calling was reasonable.' }[K];
  return t ?? `Verdict: ${st.title.toLowerCase()}.`;
}
function sizeText(st, z, bb, who) {
  const f = x => z.unit === 'pot' ? bbs(x * st.spot.pot / bb) : z.unit === 'x' ? `${x.toFixed(1)} times their bet` : bbs(x), small = z.off === 'small';
  const why = z.intent === 'value' ? (small ? 'Worse hands that called this would usually have called more, so that difference is money you didn\'t collect.' : 'At that price the worse hands you want to hear from mostly fold, and the ones that call tend to beat you.')
    : z.intent === 'bluff' || z.intent === 'semi' ? (small ? 'A bet that cheap is easy to call, so it rarely gets the fold you were after.' : 'The same bet for less would have told the same story and risked fewer chips.')
      : z.intent === 'preflop' ? (small ? 'That makes it cheap for everyone to come along, and a good hand does better against one or two players than four.' : 'That mostly chases away the hands you beat.') : (small ? 'It gave worse hands a cheap look at the next card.' : 'With a middling hand, a bet that big only gets called when you\'re beaten.');
  return `The amount was the problem. You ${st.did === 'raise' ? 'raised to' : 'bet'} ${f(z.frac)}; ${f(z.lo)} to ${f(z.hi)} fits this spot. ${why}`.replace(/(\d[\d.]*) big blinds to /, '$1 to ').replace(/([\d.]+) times their bet to /, '$1 to ');
}
function nextTime(st, { who, v, night, pre, tour }) {
  const K = st.kind, n = who ?? 'the player betting', seen = v ? (night.p[v]?.big ?? []).filter(x => x.cls) : [], honest = seen.length >= 2 && seen.every(x => x.cls === 'strong' || x.cls === 'nuts');
  if (!isBad(st) && !st.sizing?.off && (st.verdict !== 'tune' || st.close)) return null;
  const t = { call_no_odds: st.ctx.river ? (honest ? `When ${v} bets big on the river, believe it until you see otherwise.` : `Before calling on the river, name two worse hands ${n} would bet this way. If you can't, fold.`) : st.ctx.draw ? 'When one card makes your hand, call small bets and fold to big ones, unless there\'s a lot more to win if it comes.' : `If you'd be unhappy to see another bet, decide now, while folding is still cheap.`,
    fold_good_odds: 'Compare the call with the pot before you picture their hand. If the bet is half the pot, winning 1 time in 4 is enough.', tight: 'When a raise is small and your hand is decent, stay in.',
    missed_value: 'With a hand this good, pick an amount a worse hand would pay, and bet it.', check_strong: 'With a good hand, bet first. Don\'t count on someone else to do it.', call_strong: 'With a strong hand and cards still to come, raise.',
    bluff_bad: st.spot.against.length > 1 ? 'With several players in, don\'t bet a weak hand hoping they all fold. Someone usually has something.' : `Before betting a weak hand, ask what ${n} could have that would actually fold.`, call_loose_pre: 'When someone raises, fold hands you\'d only play because they might get lucky.', call_dominated: 'Against a raise, fold a high card with a weak one next to it.',
    limp_weak: 'If it isn\'t worth a raise, fold it.', limp_ok: 'If it\'s worth playing, raise it.', limp_strong: 'Raise this every time.', flat_premium: 'Re-raise this every time.', fold_strong_pre: 'Raise this every time nobody has raised yet.', raise_loose_pre: 'Save hands like this for the last two seats.', sb_complete: 'Fold your weakest hands here, even at half price.' }[K];
  if (t) return t;
  if (st.sizing?.off) return st.sizing.off === 'small' ? 'Before you bet, ask what a worse hand would pay, and charge that.' : 'Before you bet big, ask which worse hands would still call.';
  if (st.push && !st.push.fits) return st.push.call === 'push' ? pre ? 'When everyone folds to you in one of the last seats, look at who is left. If they fold a lot, raise.' : st.spot.toCall > 0 ? `When a bet is small and the player behind it looks unsure, think about raising, not just calling.` : `When ${solo1(st) ?? 'one player'} checks and looks weak, bet.` : 'When they aren\'t likely to fold, save the chips.';
  return null;
}
const solo1 = st => st.spot.against.length === 1 ? st.spot.against[0] : null;
