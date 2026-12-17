// Rabbit hunting: after a hand ends before the river, anyone can pay to see the cards that would have come.
// House rule here (a common home-game custom): it costs one big blind, and that money goes into the NEXT pot.
// The APs do it too, mostly the curious, loose, social types right after folding; the old-school players think
// it's a waste of money and sometimes say so.
import { describeHand, evaluate, category } from '../engine/cards.js';

// how likely each kind of player is to pay to see it, right after folding a hand they cared about
const CURIOUS = { gambler: .34, social: .3, station: .3, weekend: .22, lagfish: .2, weaktight: .18, omc: .04, grinder: .05, thinker: .03 };
const SCOFFERS = new Set(['omc', 'grinder', 'thinker']);

/** what someone would have ended up with if the hand had played out */
export function rabbitOutcome(hole, boardThen, fullBoard) {
  const fin = describeHand([...hole, ...fullBoard]);
  const boardOnly = category(evaluate(fullBoard));
  const before = boardThen.length >= 3 ? category(evaluate([...hole, ...boardThen])) : 0;
  const kind = fin.cat >= 2 && fin.cat > boardOnly && fin.cat > before ? 'hit' : fin.cat > boardOnly ? 'pair' : 'miss';
  return { kind, text: fin.text, cat: fin.cat };
}

export function rabbitFee(setting, bb) { return setting === 'free' ? 0 : bb; }

/**
 * Does one of the APs ask to see the rabbit? hand = the finished hand record (events, holes), aps by seat.
 * Returns { seat, ap } or null. cooldown = hands since an AP last did it.
 */
export function apWantsRabbit({ hand, aps, stacks, bb, fee, cooldown, rng = Math.random }) {
  if (cooldown < 5) return null;
  const folds = hand.events.filter(e => e.type === 'action' && e.action === 'fold' && e.seat > 0);
  let best = null;
  for (const f of folds) {
    const ap = aps[f.seat - 1]; if (!ap || !ap.char) continue;
    if (stacks[f.seat] < Math.max(fee * 4, bb * 10)) continue;
    const put = hand.events.some(e => e.seat === f.seat && e.type === 'action' && (e.action === 'call' || e.action === 'raise' || e.action === 'bet'));
    if (f.street === 'preflop' && !put) continue;   // nobody pays to see a board for a hand they never played
    let p = (CURIOUS[ap.char.arch] ?? .12) * (f.street === 'preflop' ? .5 : 1.2);
    p *= (1 + .6 * (ap.affect?.tilt ?? 0)) * (.8 + .4 * (ap.traits?.chattiness ?? .5));
    if (fee === 0) p *= 1.5;
    const roll = rng();
    if (roll < Math.min(.6, p) && (!best || roll / p < best.score)) best = { seat: f.seat, ap, score: roll / p, street: f.street };
  }
  return best;
}

const LINES = {
  ask: ['Hang on, run it out. I want to see.', 'Rabbit! I need to know.', 'Show me what was coming.', 'Ugh, I have to see it. Rabbit.', 'Deal it out, I\'ll pay.'],
  hit: ['See?! That was MY card.', 'Of course. Would\'ve hit. Of course.', 'Story of my life.', 'I knew it. I KNEW it.', 'Never folding again.', 'That one\'s going to haunt me.'],
  pair: ['Eh. Probably wasn\'t good enough anyway.', 'Hm. Close-ish.', 'Would\'ve made something. Maybe.'],
  miss: ['Nope. Good fold.', 'Okay, I feel better now.', 'Nothing. Worth it to know.', 'Bricks. Good.', 'Ha, wouldn\'t have helped at all.'],
  scoff: ['Paying to see what you didn\'t play for?', 'Rabbit hunting. Costs money, wins nothing.', 'Those cards don\'t count, you know.', 'Every time.'],
  thanks: ['Thanks for the extra in the pot.', 'I\'ll take that rabbit money next hand.', 'Sweetens the next pot. I like it.'],
  alienAsk: ['The unrevealed cards. I must see them.', 'Show the hidden future. I will pay the toll.'],
  alienHit: ['The future was mine. It was MINE.', 'A painful timeline.'],
  alienMiss: ['A barren future. Good.', 'Nothing. The universe is kind.'],
};
export function rabbitLine(kind, ap) {
  const alien = ap?.char?.voice === 'alien';
  const key = alien ? (kind === 'ask' ? 'alienAsk' : kind === 'hit' ? 'alienHit' : kind === 'miss' || kind === 'pair' ? 'alienMiss' : null) : kind;
  const pool = key ? LINES[key] : null; if (!pool) return null;
  const pick = ap?.rng ? ap.rng.pick(pool) : pool[Math.floor(Math.random() * pool.length)];
  return pick;
}

// what someone else says about YOUR rabbit hunt, by how it would have gone for you
const ABOUT_YOU = {
  hit: ['Ooh. That would\'ve hurt.', 'Well, now you know.', 'Good thing those don\'t count.', 'Yikes. Don\'t look at that too long.'],
  pair: ['Eh. Probably not good enough anyway.', 'Coin flip at best.', 'Meh. Hard to say.'],
  miss: ['Nothing there. Good fold.', 'Bricks. Saved yourself some money.', 'See? Nothing.', 'Wouldn\'t have helped.'],
  none: ['Huh. Interesting.', 'There you go.', 'Satisfied?'],
  won: ['Doesn\'t matter now. You got the pot.', 'You won it anyway.', 'There you go.', 'Satisfied?'],   // you didn't fold, so nothing about folding
};

/** someone else at the table comments on a rabbit hunt. With always, somebody always says something
 *  (outcome = what it would have done for the payer: 'hit' | 'pair' | 'miss'). */
export function rabbitBystander(aps, payerSeat, rng = Math.random, { always = false, outcome = null, won = false, fee = 0 } = {}) {
  const pool = aps.map((ap, i) => ({ ap, seat: i + 1 })).filter(x => x.seat !== payerSeat && x.ap?.char && x.ap.char.voice !== 'alien');
  const scoffer = pool.find(x => SCOFFERS.has(x.ap.char.arch));
  if (scoffer && fee > 0 && !won && rng() < .3) return { seat: scoffer.seat, text: rabbitLine('scoff', scoffer.ap) };
  const greedy = pool.find(x => x.ap.char.arch === 'gambler' || x.ap.char.arch === 'lagfish');
  if (greedy && fee > 0 && rng() < .15) return { seat: greedy.seat, text: rabbitLine('thanks', greedy.ap) };
  if (!always || !pool.length) return null;
  // the chattiest person at the table reacts
  const talker = pool.slice().sort((a, b) => (b.ap.traits?.chattiness ?? .5) - (a.ap.traits?.chattiness ?? .5) + (rng() - .5) * .3)[0];
  const lines = payerSeat === 0 ? ABOUT_YOU[won ? 'won' : outcome] ?? ABOUT_YOU.none : ABOUT_YOU.none;
  return { seat: talker.seat, text: lines[Math.floor(rng() * lines.length)] };
}
