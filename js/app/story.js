// "How this fits your line": every action after your first one is read in the light of what you did before.
// Your actions tell a story (strong, weak, drawing, giving up). The coach checks whether this action continues a
// sensible story for your actual hand, what it signals to the table, and whether a different follow-up fit better.
// Returns { fits: true|false|null, label, text } or null when there's no earlier action of yours to relate to.

const pctTxt = x => `${Math.round(x * 100)}%`;
const RW = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'];

function describeStep(s) {
  const st = s.street === 'preflop' ? 'before the flop' : `the ${s.street}`;
  const size = s.frac != null && (s.action === 'bet' || (s.action === 'raise' && s.street !== 'preflop')) ? ` (${s.frac >= 1 ? 'the whole pot or more' : s.frac >= .6 ? 'big' : s.frac >= .4 ? 'about half the pot' : 'small'})` : '';
  const verb = { fold: 'folded', check: 'checked', call: s.facing ? 'called' : 'just called', bet: 'bet', raise: s.street === 'preflop' ? (s.reraise ? 're-raised' : 'raised') : (s.checkRaise ? 'check-raised' : 'raised') }[s.action] ?? s.action;
  return `${verb} ${st}${size}`;
}
export function lineText(line) { return line.map(describeStep).join(', then '); }

/** what the newest board card did to the story: completed a flush or straight, an overcard, a pair, or nothing much */
export function scareCard(boardBefore, board) {
  if (board.length <= boardBefore.length || boardBefore.length < 3) return null;
  const c = board.at(-1), r = c >> 2, s = c & 3;
  const suits = boardBefore.filter(x => (x & 3) === s).length;
  if (suits >= 2) return { kind: 'flush', text: `the ${RW[r]} put a third card of one suit on the board, so a flush is now possible` };
  const top = Math.max(...boardBefore.map(x => x >> 2));
  if (r > top && r >= 9) return { kind: 'over', text: `the ${RW[r]} was higher than anything on the board before` };
  const ranks = [...new Set([...boardBefore, c].map(x => x >> 2))].sort((a, b) => a - b);
  for (let lo = 0; lo <= 8; lo++) { const n = ranks.filter(x => x >= lo && x <= lo + 4).length; if (n >= 4 && ranks.includes(r)) return { kind: 'straight', text: `the ${RW[r]} put four cards in a row within reach, so straights are now likely` }; }
  if (boardBefore.some(x => (x >> 2) === r)) return { kind: 'pair', text: `the ${RW[r]} paired the board` };
  return null;
}

export function lineLens(x) {
  const { line, street, action, frac, facing, allin, pushCall, strong, decent, draw, eq, opps, villain, vRead, scare, preRole, multi, checkedThisStreet, river } = x;
  if (!line.length) return null;
  const prev = line.filter(s => s.street !== street);            // earlier streets
  const thisStreet = line.filter(s => s.street === street);       // earlier on this street (check before a check-raise, etc.)
  const was = prev.at(-1);
  const wasAgg = !!was && (was.action === 'bet' || was.action === 'raise');
  const did = { fold: 'folded', check: 'checked', call: 'called', bet: 'bet', raise: 'raised' }[action];
  const so = `Your line so far: you ${lineText(line)}. Now you ${did}${allin ? ' all-in' : action === 'bet' && frac != null ? ` (${frac >= 1 ? 'the whole pot or more' : frac >= .6 ? 'big' : frac >= .4 ? 'about half the pot' : 'small'})` : ''}.`;
  const foldy = vRead && vRead.foldRate >= .5, sticky = vRead && (vRead.foldRate <= .35 || vRead.vpip > .45), bluffy = vRead && vRead.bluffy >= .4;
  const hand = strong ? 'strong' : decent ? 'medium' : draw ? 'draw' : 'air';
  const P = [so];
  const again = street === 'flop' ? 'a follow-up bet' : 'a second bet';
  let fits = null, label = '';

  // ---- before the flop: limp then call a raise / raise then call a re-raise
  if (street === 'preflop') {
    if (was?.action === 'call' && !was.facing && action === 'call' && facing) {
      P.push('Just calling the big blind and then calling a raise tells the table you have a medium hand that wanted a cheap flop. It puts you in a bigger pot, usually acting first, with a hand you didn\'t think was worth a raise to begin with.');
      fits = decent || eq >= .45; label = fits ? 'A weak line' : 'A line that costs chips';
      P.push(fits ? 'With this hand and this price the call itself is defensible, but the line is weak: raising or folding first avoids the spot entirely.' : 'Next time, decide before the first action: raise or fold. Calling twice is how good hands get pushed around and weak hands get trapped.');
    } else if (thisStreet.length && action === 'raise' && thisStreet.at(-1).action === 'call' && !thisStreet.at(-1).facing) {
      P.push('Just calling and then re-raising is one of the strongest signals you can give before the flop. Most players only do it with aces or kings.');
      fits = eq >= .6; label = fits ? 'Strong line, strong hand' : 'A big story without the hand';
      P.push(fits ? 'With your hand, telling that story is fine — just know it gets respect, so you may win less.' : 'Your hand doesn\'t match that story, and good players will notice when it\'s shown down.');
    } else return null;
    return { fits, label, text: P.join('\n\n'), lineSoFar: lineText(line), signal: P[1] ?? '' };
  }

  // ---- after the flop

  if (!facing && (action === 'check' || action === 'bet')) {
    const leading = wasAgg || (street === 'flop' && preRole === 'raiser');
    if (leading && action === 'check') {
      P.push(`What a check here signals: you've slowed down. After ${street === 'flop' ? 'raising before the flop' : 'betting last time'}, a check says "I don't love my hand any more", and many players will bet into you to take the pot.`);
      if (hand === 'strong') { fits = !!bluffy; label = fits ? 'A trap against an aggressive player' : 'Gave up the lead with a strong hand';
        P.push(fits ? `With a strong hand that can work as a trap: ${villain} bluffs often enough that they may bet for you.` : `With a strong hand, the natural follow-up is to keep betting: the story you've been telling ("I'm strong") is true, and worse hands that called before often call again. Checking gives a free card and makes you rely on them betting.`); }
      else if (hand === 'medium') { fits = true; label = 'Correct slow-down';
        P.push(`With a medium hand, that's often right: it keeps the pot small, lets weaker hands catch up a little or bluff, and avoids getting raised off your hand. ${river ? 'On the river it also lets you compare hands cheaply.' : 'You can still call a reasonable bet.'}`); }
      else if (hand === 'draw') { fits = !(scare && foldy && !multi); label = fits ? 'Taking a free card' : 'Gave up a story that worked';
        P.push(fits ? `With a draw, checking takes a free card. Defensible, but ${again} would have kept your story going and added a way to win (them folding).` : `With a draw, this was a good card to keep betting: ${scare.text}, which fits the strong hand your earlier bet suggested, and ${villain} folds to bets ${pctTxt(vRead.foldRate)} of the time. ${again[0].toUpperCase() + again.slice(1)} wins the pot often, and your draw can still come in when they call.`); }
      else { const barrel = scare && foldy && !multi; fits = !barrel; label = barrel ? 'Gave up when the story still worked' : 'Giving up';
        P.push(barrel ? `With nothing, this is a spot where ${again} tells a consistent story: ${scare.text}, and that card fits the strong hand you've been representing. ${villain} folds to bets ${pctTxt(vRead.foldRate)} of the time. Checking now announces you were bluffing and gives up the pot.` : `With nothing, giving up is correct here: ${multi ? `several players are still in, so ${again} rarely gets everyone to fold` : sticky ? `${villain} calls a lot, so ${again} usually just costs more` : `the card didn't change much, so ${again} tells no new story`}. Just be aware a check-then-fold line is easy for observant players to read.`); }
    } else if (leading && action === 'bet') {
      const prevFrac = wasAgg ? was.frac : null;
      const shrink = !allin && was?.street !== 'preflop' && prevFrac != null && frac != null && frac < prevFrac * .5 && prevFrac >= .5;
      P.push(`What betting again signals: you're continuing the story of a strong hand. Each additional bet makes that story more believable — and more expensive if it isn't true.`);
      if (hand === 'strong' || hand === 'medium') { fits = hand === 'strong' || !river || !shrink; label = hand === 'strong' ? 'Consistent: strong story, strong hand' : 'Consistent, with a medium hand';
        P.push(hand === 'strong' ? 'That matches your hand. Keep it coming: worse hands that called before are likely to call again.' : `With a medium hand, a second ${river ? 'or third ' : ''}bet works when worse hands will still call — against ${sticky ? `${villain}, who calls a lot, it does` : 'tighter players, they often won\'t, and you get called only by better'}.`); }
      else { const credible = pushCall ? pushCall !== 'hold' : (!!scare || foldy) && !multi; fits = credible; label = fits ? 'A believable second bet' : 'A story that won\'t be believed';
        P.push(fits ? `With ${hand === 'draw' ? 'a draw' : 'nothing'}, ${again} works when the story holds up${scare ? ` — and ${scare.text}, which fits what you've been representing` : ''}${foldy ? `, against a player who folds ${pctTxt(vRead.foldRate)} of the time` : ''}.` : `With ${hand === 'draw' ? 'a draw' : 'nothing'}, ${again} needs a reason to be believed: a scary card or an opponent who folds. ${multi ? 'Several players are still in, so it rarely works.' : sticky ? `${villain} calls a lot, so the story won't land.` : 'Here neither was true.'}`); }
      if (shrink) P.push(`Watch the size, too: shrinking from a big bet to a small one often reads as "I want to see the end cheaply" — a weak signal that invites a raise.`);
    } else if (!leading && action === 'bet') {
      P.push(street === 'flop' && preRole === 'caller' ? 'You called before the flop and now bet first. Since the raiser usually bets, leading out sends a clear message: the flop hit you.'
        : `You hadn't been betting, and now you bet. That changes the story: it says the ${street} improved your hand${checkedThisStreet ? ', or that their check showed weakness' : ''}.`);
      if (hand === 'strong' || hand === 'medium') { fits = true; label = 'A believable change of story'; P.push('With your hand, that story is true, so it builds the pot correctly.'); }
      else { fits = pushCall ? pushCall !== 'hold' : !!scare || (foldy && !multi); label = fits ? 'A well-timed change of story' : 'A story that doesn\'t add up';
        P.push(fits ? `Without much of a hand, it works because ${scare ? scare.text + ' — a card that could plausibly have helped you' : (vRead && villain ? `${villain} folds often (${pctTxt(vRead.foldRate)})` : 'nobody had shown strength, so a bet was likely to take the pot')}.` : 'Without a hand, and with nothing on the board that changed the picture, it\'s a story that\'s easy to call.'); }
    } else return null;
  } else if (facing) {
    if (thisStreet.some(s => s.action === 'check') && action === 'raise') {
      P.push('Checking and then raising is one of the strongest signals in poker: you invited a bet and then raised it. Most players fold everything but strong hands and good draws.');
      fits = hand === 'strong' || hand === 'draw' || (foldy && !multi); label = fits ? 'Strong signal, fits the hand' : 'A strong signal without a hand to back it';
      P.push(fits ? (hand === 'strong' ? 'You had the hand for it.' : hand === 'draw' ? 'With a draw it works two ways: many folds, and cards that can save you when they call.' : `As a bluff it can work against ${villain}, who folds a lot.`) : 'Without a strong hand or a draw, this tends to get called by exactly the hands that beat you.');
    } else if (wasAgg && action === 'fold') {
      P.push(`You bet ${was.street === street ? 'earlier in this round' : `the ${was.street}`} and now folded to their bet. Betting and then folding isn't wrong — their bet is new information — but it does mean the chips you bet earlier bought you nothing.`);
      fits = hand === 'air' || eq < .2; label = fits ? 'Bet, then folded' : 'Bet-then-fold with a hand that could continue';
      P.push(fits ? 'With little to show for it, letting go is right.' : 'With a real hand, you had already invested; check the price before letting it go.');
    } else if (wasAgg && action === 'call') {
      P.push(`After betting yourself, calling their bet tells the table "I still like my hand, but not enough to raise". That's a medium-strength signal.`);
      fits = hand !== 'strong' || river; label = fits ? 'Consistent' : 'Calling where your line called for a raise';
      P.push(fits ? 'That fits your hand.' : 'With a strong hand, raising continues your story and gets more in while you\'re ahead.');
    } else return null;
  } else return null;
  return { fits, label, text: P.join('\n\n'), lineSoFar: lineText(line), signal: P[1] ?? '' };
}
