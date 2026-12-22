// Playing styles (v2.30). The nine broad types in cast.js (FAMILIES) are now families; each family has five
// specific styles that differ in HOW they play, not just how much: which hands they like, what they do before vs
// after the flop, how they react to winning and losing, how the night wears on them, how they use a big or short
// stack, and their signature lines. On top of the style, every player gets one or two personal quirks (QUIRKS),
// so two players of the same style still play differently.
//
// A style lists only what differs from its family:
//   over    numbers that replace the family's (looseness, aggression, bluff, stick, foldShift, limp, cbet, barrel,
//           threeBet, posAware, lambda, tempo, raiseGate, skill)
//   dials   new behaviour switches read by perception/decision/affect (see DIAL_DEFAULTS)
//   likes   starting-hand tastes (see LIKE_DEFAULTS)
//   traits  ranges for personal traits [lo, hi] (volatility, patience, ego, chattiness, adaptability, credulity, ...)
//   sigs    pool of signature lines (cast.js SIGNATURES); each player gets 1–2
//   sizing  'honest_wide' | 'one_size' | 'small' | 'big' | 'reverse' (default: by skill)
//   voices, bio, timing, drinker (chance)

export const DIAL_DEFAULTS = {
  aggPre: 0,          // extra aggression before the flop only (raise-happy preflop, passive after = negative postflop)
  steal: 0,           // extra eagerness to raise the blinds from the last seats
  bbDefend: 1,        // how much being in the big blind makes them call a raise (1 = normal "but I was in the blind")
  priceBlind: 0,      // 0..1: ignores how big a preflop raise is
  minRaise: 0,        // chance of a minimum raise when they raise first
  openSize: 0,        // extra big blinds on their first raise
  iso: 0,             // raising over limpers (and bigger) to get heads-up
  stack: 'normal',    // 'bully' (pushes a big stack around) | 'shover' (all-in early when short) | 'clinger' (waits too long when short)
  bubble: 1,          // how much tournament payout pressure scares them
  slowplay: 0,        // 0..1: checks big hands on the flop and turn
  riverBluff: 1,      // multiplier on bluffing the river
  soft: 1,            // soft play against friends (2 = checks it down with anyone they like)
  exploit: 1,         // how hard they lean on reads (a known folder, a known caller)
  arc: 'steady',      // 'warms_up' (tight early) | 'fades' (sloppier as the night goes on) | 'loosens_late'
  whenDown: 'normal', // 'chase' (gets wilder when losing) | 'shell' (gets tighter when losing)
  chaseK: 1,          // how strongly a chaser chases
  whenUp: 'normal',   // 'house_money' (looser when winning) | 'protect' (tighter when winning)
  drinkRate: 1,       // how fast the drinks come (drinkers only)
  jam: 0,             // 0..1: likes moving all-in with good hands instead of raising normally
  cbetAll: 0,         // bets the flop after raising before it with any hand (the autopilot c-bet)
};
export const LIKE_DEFAULTS = { suited: 1, ace: 1, faces: 1, smallPairs: 1, pairs: 0, connectors: 0, kings: 0 };

export const STYLES = {
  // ================================================================== calling stations
  see_it: { family: 'station', label: 'Just-to-see caller', blurb: 'Calls to see what you had. Rarely raises; a raise is a big hand.',
    over: {}, likes: { suited: 1.4, ace: 1.6 }, traits: { chattiness: [.55, .95], volatility: [.15, .45], credulity: [.4, .55] },
    sigs: ['S15', 'S2', 'S7'], voices: ['friendly', 'warm'], drinker: .6,
    bio: ['Calls "just to see."', 'Will pay to see your cards, every time.', 'Curiosity costs money; doesn\'t mind.'] },
  chaser: { family: 'station', label: 'Draw chaser', blurb: 'Pays any price to see if a straight or flush will come, and bets big when it does. Gives up a weak pair more easily.',
    over: { looseness: .45, stick: .74, aggression: .17 }, likes: { suited: 2.2, connectors: .09 }, sizing: 'honest_wide',
    traits: { probSensitivity: [.3, .45], volatility: [.35, .7] }, sigs: ['S12', 'S2', 'S4'], voices: ['friendly', 'nervous', 'gruff'],
    bio: ['Always sure the flush is coming.', 'Never met a long shot worth folding.', 'Lives for the last card.'] },
  top_pair: { family: 'station', label: 'Top-pair loyalist', blurb: 'Plays any two picture cards. Won\'t fold after pairing the highest card on the table, even when the other card is weak. Doesn\'t chase straights or flushes.',
    over: { looseness: .38, stick: .9 }, likes: { faces: 2.4, ace: 1.6, suited: .8 }, dials: {},
    traits: { probSensitivity: [.8, .95], closure: [.6, .85] }, sigs: ['S15', 'S17', 'S16'], voices: ['gruff', 'oldtimer', 'friendly'],
    bio: ['Never folds a high pair.', 'A pair of kings is always good enough.', 'Loves two picture cards.'] },
  whale: { family: 'station', label: 'Big-money whale', blurb: 'Plays most hands and doesn\'t care what it costs. Calls huge bets; raises only with a very strong hand.',
    over: { looseness: .54, aggression: .2, stick: .86, foldShift: -.22, skill: [.06, .22] }, dials: { priceBlind: .7 }, sizing: 'big',
    traits: { lossSensitivity: [.05, .35], volatility: [.1, .35] }, sigs: ['S2', 'S15', 'S4'], voices: ['showman', 'friendly', 'cool'], drinker: .75,
    bio: ['Buys as many chips as allowed, then buys more.', 'Money doesn\'t seem to matter.', 'Treats the game like a night out.'] },
  stubborn: { family: 'station', label: 'Stubborn caller', blurb: 'Believes nobody. Calls big bets out of principle, especially from anyone who has bluffed.',
    over: { looseness: .36, stick: .92, foldShift: -.24 }, likes: { ace: 1.4 },
    traits: { ego: [.75, .98], credulity: [.35, .42], volatility: [.45, .75], closure: [.65, .9] }, sigs: ['S15', 'S8'], voices: ['gruff', 'cocky', 'oldtimer'],
    bio: ['Doesn\'t believe anybody.', 'Hates being bluffed more than losing.', 'Calls out of principle.'] },

  // ================================================================== weekend warriors
  big_bettor: { family: 'weekend', label: 'Bets big with big hands', blurb: 'Friendly, and plays a lot of hands. Small bets mean a weak hand; big bets mean a strong one.',
    over: {}, sizing: 'honest_wide', tweak: { nuts: .35, strong: .2 }, sigs: ['S4', 'S2', 'S7'], voices: ['gruff', 'friendly', 'warm'], drinker: .7,
    bio: ['Bets big when it\'s good.', 'Never hides a good hand for long.', 'Loves a big pot.'] },
  slowplayer: { family: 'weekend', label: 'Slowplayer', blurb: 'Keeps quiet with a strong hand and waits for you to bet. A sudden raise late in the hand means a very strong one.',
    over: { aggression: .22 }, dials: { slowplay: .7 }, traits: { expressiveness: [.2, .5] }, sigs: ['S1', 'S8'], voices: ['quiet', 'warm', 'cool'],
    bio: ['Loves to set a trap.', 'Goes quiet with a great hand.', 'Patient when holding a good hand.'] },
  tv_fan: { family: 'weekend', label: 'TV-poker fan', blurb: 'Copies moves seen on TV: fancy bluffs, re-raising with weak hands, calling big bets on a hunch. Loves to say what you must be holding.',
    over: { looseness: .33, aggression: .38, bluff: .26, threeBet: .11, stick: .55 }, dials: { aggPre: .15 }, likes: { connectors: .08 },
    traits: { ego: [.6, .9], credulity: [.35, .5] }, sigs: ['S3', 'S18', 'S10'], voices: ['cocky', 'showman'],
    bio: ['Learned from TV poker.', 'Calls big bets on a hunch.', 'Always guessing your cards out loud.'] },
  house_money: { family: 'weekend', label: 'House-money player', blurb: 'Careful while losing. Once ahead, plays almost anything, because it feels like someone else\'s money.',
    over: { looseness: .23 }, dials: { whenUp: 'house_money', whenDown: 'shell' }, sigs: ['S2', 'S7', 'S1'], voices: ['warm', 'friendly'],
    bio: ['Careful until ahead, then anything goes.', 'Plays with "the house\'s money."', 'Generous with winnings.'] },
  tourist: { family: 'weekend', label: 'Vacation gambler', blurb: 'In town for fun. Plays a lot of hands, and gets sloppier as the drinks and hours add up.',
    over: { looseness: .33 }, dials: { arc: 'fades', drinkRate: 1.8 }, traits: { chattiness: [.6, .95] }, sigs: ['S2', 'S7', 'S12'], voices: ['friendly', 'showman'], drinker: .95,
    bio: ['In town for the weekend.', 'One more drink, one more hand.', 'Here to have a story to tell.'] },

  // ================================================================== wild aggressive
  pushback: { family: 'lagfish', label: 'Won\'t be pushed', blurb: 'Raise, and you\'ll often get raised right back. Hates giving up the big blind and takes every raise personally.',
    over: { looseness: .3, threeBet: .14 }, dials: { bbDefend: 2.6 }, traits: { ego: [.8, 1], volatility: [.6, .9] }, sigs: ['S8', 'S10'], voices: ['gruff', 'cocky'],
    bio: ['Will not be pushed around.', 'Re-raises out of principle.', 'Takes every raise personally.'] },
  online_kid: { family: 'lagfish', label: 'Online-trained aggressor', blurb: 'Re-raises with weak hands, bets after nearly every flop, and makes oversized bets. Knows the theory, and gets rattled when it fails.',
    over: { looseness: .36, threeBet: .17, cbet: .86, barrel: .6, posAware: .55, skill: [.3, .5], tempo: .2 }, dials: { aggPre: .1 }, tweak: { nuts: .2, air: .15 },
    traits: { volatility: [.55, .85], ego: [.55, .85] }, sigs: ['S10', 'S3', 'S4'], voices: ['cocky', 'nerdy'],
    bio: ['Learned online.', 'Bets too much and thinks too much.', 'Quotes poker software.'] },
  raise_quit: { family: 'lagfish', label: 'Raises, then gives up', blurb: 'Raises a lot before the flop, then folds to any resistance if the flop didn\'t help.',
    over: { aggression: .42, cbet: .55, barrel: .12, stick: .24, foldShift: .1, bluff: .35, limp: .05 }, dials: { aggPre: .55 }, sigs: ['S11'], voices: ['cocky', 'friendly', 'showman'],
    bio: ['Raises before the flop, gives up after.', 'All pressure, no follow-through.', 'Loves to raise, hates to call.'] },
  barreler: { family: 'lagfish', label: 'Triple-barreler', blurb: 'Keeps betting, round after round, with nothing. Rarely gives up on a bluff.',
    over: { cbet: .88, barrel: .82, bluff: .66, stick: .35 }, dials: { riverBluff: 1.35 }, sigs: ['S3', 'S4', 'S18'], voices: ['cocky', 'cool', 'showman'],
    bio: ['Never stops betting.', 'Bets, bets again, then bets once more.', 'Doesn\'t know the meaning of giving up.'] },
  bully: { family: 'lagfish', label: 'Big-stack bully', blurb: 'With a lot of chips, raises constantly and picks on careful players and anyone running low.',
    over: { posAware: .55 }, dials: { stack: 'bully', steal: .16 }, traits: { ego: [.7, .95] }, sigs: ['S10', 'S6'], voices: ['gruff', 'cocky', 'showman'],
    bio: ['Picks on whoever is low on chips.', 'Loves a big chip lead.', 'Watches the chip counts, not the cards.'] },

  // ================================================================== cautious
  nervous: { family: 'weaktight', label: 'Nervous beginner', blurb: 'Plays few hands, folds to pressure, learns quickly from mistakes.',
    over: { skill: [.18, .34], tempo: .75 }, traits: { adaptability: [.7, .92], volatility: [.4, .7] }, sigs: ['S16', 'S6'], voices: ['nervous'],
    bio: ['New-ish to the game.', 'Careful with every chip.', 'Still learning the rules of thumb.'] },
  overthinker: { family: 'weaktight', label: 'Overthinker', blurb: 'Takes forever to decide, believes big bets, and folds good hands when the last card looks scary.',
    over: { looseness: .12, tempo: .88 }, traits: { credulity: [.65, .8], closure: [.6, .85] }, timing: ['tank_then_strong', 'snap_check_weak'], sigs: ['S16', 'S11'], voices: ['nervous', 'nerdy'],
    bio: ['Overthinks every decision.', 'Talks through every possibility.', 'Hates losing a big pot.'] },
  end_it: { family: 'weaktight', label: 'Bets big to end it', blurb: 'With a good hand, bets far too much so nobody stays in long enough to get lucky.',
    over: { aggression: .4 }, sizing: 'endit', sigs: ['S6', 'S11'], voices: ['nervous', 'gruff', 'quiet'],
    bio: ['Bets big so nobody calls.', 'Hates losing to a lucky last card.', 'Wants every hand over quickly.'] },
  scared_money: { family: 'weaktight', label: 'Scared money', blurb: 'Playing over budget. Gets even more careful when losing, and hates the risk of being knocked out of a tournament.',
    over: { looseness: .09 }, dials: { whenDown: 'shell', bubble: 1.7, stack: 'clinger' }, traits: { lossSensitivity: [.8, 1] }, sigs: ['S16', 'S6'], voices: ['nervous', 'quiet'],
    bio: ['Playing a little over budget.', 'Every chip matters.', 'Counts the stack after every hand.'] },
  fit_or_fold: { family: 'weaktight', label: 'Fit or fold', blurb: 'Pays a little to see the flop, then folds unless it helps.',
    over: { looseness: .17, limp: .65, foldShift: .22, stick: .15, cbet: .3, bluff: .03 }, sigs: ['S11', 'S17'], voices: ['quiet', 'friendly', 'nervous'],
    bio: ['Pays a little to see the flop, folds if it doesn\'t help.', 'Waits for the flop to decide.', 'Never hangs on hoping to get lucky.'] },

  // ================================================================== old-school rocks
  coffee: { family: 'omc', label: 'Old Man Coffee', blurb: 'Waits hours for a great hand. May just call with aces at first, then re-raise when someone raises. When this one raises, fold.',
    over: { looseness: .11 }, traits: { patience: [.85, 1], adaptability: [.15, .35] }, sigs: ['S14', 'S20'], voices: ['oldtimer', 'quiet'],
    bio: ['Plays only the very best hands.', 'Has seen it all.', 'Sits for hours with a coffee.'] },
  hawk: { family: 'omc', label: 'Sharp-eyed rock', blurb: 'Plays few hands but watches everyone. Remembers who bluffs, and calls them on it.',
    over: { skill: [.45, .62] }, level: 1, traits: { memory: [.8, .95], closure: [.15, .35], patience: [.75, .95] }, sigs: ['S8', 'S20'], voices: ['warm', 'oldtimer', 'cool'],
    bio: ['Notices everything.', 'Remembers every bluff.', 'Quiet, patient, watching.'] },
  set_miner: { family: 'omc', label: 'Set miner', blurb: 'Calls raises with any pair, hoping for three of a kind. Folds right away when it doesn\'t come.',
    over: { looseness: .14, stick: .2, foldShift: .12 }, likes: { pairs: .14, smallPairs: 3 }, sizing: 'honest_wide', sigs: ['S8', 'S20'], voices: ['quiet', 'oldtimer', 'cool'],
    bio: ['Calls with any pair, hoping for a third.', 'Waits for three of a kind.', 'Small pairs are gold.'] },
  sticky_rock: { family: 'omc', label: 'Tight, then sticky', blurb: 'Picky about starting hands, then can\'t fold after the flop.',
    over: { looseness: .12, stick: .76, foldShift: -.08, cbet: .55 }, sigs: ['S15', 'S2'], voices: ['oldtimer', 'gruff'],
    bio: ['Picky about hands, stubborn after the flop.', 'Once in, stays in.', 'Never folds a pair.'] },
  old_pro: { family: 'omc', label: 'Old-school pro', blurb: 'Learned in card rooms decades ago. Plays few hands, raises big before the flop, and rarely bluffs.',
    over: { skill: [.5, .66], aggression: .52, threeBet: .06, posAware: .5, limp: .2 }, dials: { openSize: 1.2 }, sizing: 'honest_wide', sigs: ['S6', 'S20'], voices: ['oldtimer', 'cool'],
    bio: ['Learned the game in card rooms decades ago.', 'Plays by the old rules.', 'Raises big or folds.'] },

  // ================================================================== casino regulars
  steady: { family: 'grinder', label: 'Steady regular', blurb: 'Few weaknesses. Plays more hands when acting last, bets even when only a little ahead, and picks bluffs carefully.',
    over: {}, sigs: ['S11', 'S8', 'S6'], voices: ['cool', 'quiet'],
    bio: ['Plays the casino most weeks.', 'Solid and patient.', 'Keeps track of every session.'] },
  nit_reg: { family: 'grinder', label: 'Tight regular', blurb: 'Plays few hands and takes few risks. Avoids big pots without a big hand.',
    over: { looseness: .22, threeBet: .05, bluff: .2, foldShift: .08 }, dials: { whenUp: 'protect' }, traits: { lossSensitivity: [.55, .85] }, sigs: ['S11', 'S6'], voices: ['quiet', 'cool'],
    bio: ['Plays it safe, night after night.', 'Avoids big pots.', 'Happy to go home a little ahead.'] },
  isolator: { family: 'grinder', label: 'Isolator', blurb: 'When others just call, raises big to get one of them alone. Likes to act last, and goes after weak players.',
    over: { posAware: .92 }, dials: { iso: .35, steal: .08, exploit: 1.3 }, sigs: ['S11', 'S8'], voices: ['cool', 'cocky', 'quiet'],
    bio: ['Punishes anyone who just calls.', 'Always wants to act last.', 'Hunts the weakest player.'] },
  autopilot: { family: 'grinder', label: 'Autopilot regular', blurb: 'Bets the same size every time. Raises, bets the flop no matter what, then usually gives up. Predictable.',
    over: { cbet: .95, barrel: .3, lambda: 2.4 }, dials: { cbetAll: 1 }, sizing: 'one_size', timing: ['even'], traits: { adaptability: [.15, .35] }, sigs: ['S11'], voices: ['quiet', 'cool'],
    bio: ['Same bet size every time.', 'Plays a by-the-book game.', 'Never changes gears.'] },
  tag_fish: { family: 'grinder', label: 'Looks solid, isn\'t', blurb: 'Picks good starting hands, but can\'t fold a big pair and tries to bluff people who never fold.',
    over: { skill: [.4, .56], stick: .5 }, dials: { exploit: .5 }, sigs: ['S10', 'S3', 'S16'], voices: ['cocky', 'cool'],
    bio: ['Looks like a pro.', 'Can\'t let go of a big pair.', 'Reads the books, skips the practice.'] },

  // ================================================================== sharp regulars
  quant: { family: 'thinker', label: 'Numbers player', blurb: 'Works out the exact odds. With a strong hand, or a good chance at one, likes to check and then raise when you bet.',
    over: {}, traits: { probSensitivity: [.85, .95] }, sigs: ['S8', 'S6'], voices: ['nerdy', 'quiet'],
    bio: ['Counts every card that could help.', 'Thinks in percentages.', 'Does the math on every call.'] },
  ghost: { family: 'thinker', label: 'Unreadable', blurb: 'Gives nothing away: mixes bet sizes, even timing, calm face.',
    over: { tempo: .5 }, sizing: 'reverse', timing: ['even'], traits: { expressiveness: [.1, .3], volatility: [.05, .25] }, sigs: ['S8', 'S6'], voices: ['cool', 'quiet'],
    bio: ['Very hard to read.', 'Gives nothing away.', 'Same face, win or lose.'] },
  adjuster: { family: 'thinker', label: 'Adjuster', blurb: 'Finds each player\'s weakness fast and leans on it hard.',
    over: {}, dials: { exploit: 1.7 }, traits: { adaptability: [.85, 1], memory: [.8, .95] }, sigs: ['S8', 'S11'], voices: ['cool', 'nerdy', 'quiet'],
    bio: ['Adjusts to every table.', 'Finds the weakest player fast.', 'Never plays the same way twice.'] },
  leveler: { family: 'thinker', label: 'Fancy-play specialist', blurb: 'Creative bluffs, and re-raises with weak hands. Sometimes too clever for the situation.',
    over: { bluff: .5, threeBet: .15 }, level: 2, betaShift: -1.6, sigs: ['S3', 'S8', 'S18'], voices: ['cocky', 'nerdy'],
    bio: ['Thinks three steps ahead, sometimes too many.', 'Loves a creative bluff.', 'Never does the obvious thing.'] },
  floater: { family: 'thinker', label: 'Floater', blurb: 'Calls your bet on the flop with a weak hand. If you don\'t bet again on the next card, bets to take the pot.',
    over: { posAware: .97 }, sigs: ['S19', 'S8'], voices: ['cool', 'quiet'],
    bio: ['Calls first, then bets when you stop.', 'Loves to act last.', 'Waits for one sign of weakness.'] },

  // ================================================================== action players
  lucky: { family: 'gambler', label: 'Lucky-hand gambler', blurb: 'Plays pet hands no matter what. Superstitious, short fuse.',
    over: {}, traits: { superstition: [.75, 1], volatility: [.65, .95] }, sigs: ['S4', 'S12'], voices: ['showman', 'gruff'], drinker: .7,
    bio: ['Believes in lucky hands.', 'Has rituals.', 'Knows when the cards are running.'] },
  big_spender: { family: 'gambler', label: 'Big spender', blurb: 'Makes huge bets to push everyone out. Here to have fun with money.',
    over: { aggression: .52 }, dials: { priceBlind: .6 }, sizing: 'big', traits: { ego: [.7, .95], lossSensitivity: [.1, .4] }, sigs: ['S4', 'S10'], voices: ['showman', 'cocky'], drinker: .75,
    bio: ['Here to throw money around.', 'Money is for spending.', 'Bets like it\'s Monopoly money.'] },
  loss_chaser: { family: 'gambler', label: 'Loss chaser', blurb: 'Fairly normal until losing; then plays anything to get it back.',
    over: { looseness: .3, stick: .6 }, dials: { whenDown: 'chase' }, traits: { lossSensitivity: [.8, 1], volatility: [.6, .9] }, sigs: ['S12', 'S10'], voices: ['gruff', 'nervous', 'showman'],
    bio: ['Fine until losing, then anything goes.', 'Has to get even.', 'Never goes home behind.'] },
  jammer: { family: 'gambler', label: 'All-in artist', blurb: 'Goes all-in early and often, especially when low on chips.',
    over: { aggression: .55 }, dials: { stack: 'shover', jam: .5 }, sigs: ['S10', 'S4'], voices: ['showman', 'cocky', 'gruff'],
    bio: ['Loves to go all-in.', 'All or nothing.', 'Few chips, big heart.'] },
  restless: { family: 'gambler', label: 'Restless gambler', blurb: 'Starts reasonable, gets bored, then plays more and more hands as the night goes on.',
    over: { looseness: .34 }, dials: { arc: 'loosens_late', drinkRate: 1.4 }, traits: { patience: [.05, .25] }, sigs: ['S12', 'S4'], voices: ['showman', 'friendly'], drinker: .8,
    bio: ['Gets bored fast.', 'Can\'t sit still for long.', 'Folding is no fun.'] },

  // ================================================================== social players
  chatterbox: { family: 'social', label: 'Chatterbox', blurb: 'Here for the company. Talks through every hand, calls out of curiosity, rarely bluffs.',
    over: {}, traits: { chattiness: [.85, 1] }, sigs: ['S15', 'S7', 'S1'], voices: ['friendly', 'warm'],
    bio: ['Talks through every hand.', 'Here for the company.', 'Knows everyone\'s news.'] },
  soft_player: { family: 'social', label: 'Friendly soft-player', blurb: 'Goes easy on friends. One-on-one with someone they like, rarely bets, even with a good hand.',
    over: { bluff: .07 }, dials: { soft: 2 }, traits: { ego: [.1, .35] }, sigs: ['S7', 'S15'], voices: ['warm', 'friendly'],
    bio: ['Goes easy on friends.', 'Would rather be nice than win the pot.', 'Hates to take anyone\'s money.'] },
  party: { family: 'social', label: 'Party guest', blurb: 'Drinks steadily and loosens up as the night goes on.',
    over: { looseness: .25 }, dials: { arc: 'loosens_late', drinkRate: 2.2 }, traits: { chattiness: [.7, 1] }, sigs: ['S12', 'S1', 'S7'], voices: ['showman', 'friendly'], drinker: 1,
    bio: ['Here for the drinks and the stories.', 'Gets louder every hour.', 'Life of the party.'] },
  host: { family: 'social', label: 'The host', blurb: 'Keeps the game friendly: plays lots of hands, hates giving up the big blind, rarely bluffs.',
    over: { looseness: .28, stick: .72 }, dials: { bbDefend: 3 }, traits: { chattiness: [.65, .9], ego: [.2, .45] }, sigs: ['S15', 'S7'], voices: ['warm', 'friendly'],
    bio: ['Hosts the game, keeps it friendly.', 'Calls to keep everyone happy.', 'Always brings snacks.'] },
  hunch: { family: 'social', label: 'Hunch player', blurb: 'Plays on gut feelings about people. Inconsistent, sometimes brilliant.',
    over: { bluff: .16 }, betaShift: -1.4, traits: { superstition: [.5, .85], probSensitivity: [.35, .5], credulity: [.4, .75] }, sigs: ['S12', 'S7'], voices: ['warm', 'nervous', 'showman'],
    bio: ['Plays on hunches.', 'Has a feeling about this one.', 'Trusts the gut over the math.'] },
};

// Personal quirks: one for everyone, a second for about half. Some are hinted in the bio, most are left
// for you to discover at the table. `apply` edits the character's dials/likes/signatures/sizing.
export const PET_HANDS = [
  ['9,2', 'jack-four'], ['10,5', 'queen-seven'], ['7,3', 'nine-five'], ['11,1', 'king-three'], ['8,0', 'ten-two'],
  ['6,4', 'eight-six'], ['9,7', 'jack-nine'], ['12,3', 'ace-five'], ['10,1', 'queen-three'], ['5,1', 'seven-three'],
];
export const QUIRKS = {
  pet_hand:      { hint: .7, note: p => `Swears by ${p}.`, apply: (c, rng) => { const [k, nm] = rng.pick(PET_HANDS); c.petHands = [...(c.petHands || []), k]; return nm; } },
  any_king:      { hint: .3, note: () => 'Plays any king.', apply: c => { c.likes.kings = .09; } },
  connectors:    { hint: .3, note: () => 'Loves two cards in a row of the same suit.', apply: c => { c.likes.connectors = Math.max(c.likes.connectors, .1); } },
  no_small_pairs:{ hint: 0, apply: c => { c.likes.smallPairs = -1; c.likes.pairs = Math.min(c.likes.pairs, 0); } },
  button_thief:  { hint: 0, apply: c => { c.dials.steal += .15; } },
  bb_hero:       { hint: .4, note: () => 'Hates giving up the big blind.', apply: c => { c.dials.bbDefend = Math.max(c.dials.bbDefend, 2.6); } },
  min_raiser:    { hint: 0, apply: c => { c.dials.minRaise = .6; } },
  river_shy:     { hint: 0, apply: c => { c.dials.riverBluff *= .3; } },
  river_bluffer: { hint: 0, apply: c => { c.dials.riverBluff *= 1.8; } },
  check_raiser:  { hint: 0, apply: c => { if (!c.signatures.includes('S8')) c.signatures = [...c.signatures, 'S8']; } },
  slow_starter:  { hint: .4, note: () => 'Takes a while to warm up.', apply: c => { c.dials.arc = 'warms_up'; } },
  night_owl:     { hint: .4, note: () => 'Plays more hands as the night goes on.', apply: c => { c.dials.arc = 'loosens_late'; } },
  one_size:      { hint: 0, skillMin: .4, apply: c => { c.sizingStyle = 'one_size'; } },
  overbettor:    { hint: 0, apply: c => { c.sizingTweak = { nuts: .4 }; } },
  limp_lover:    { hint: 0, apply: c => { c.limpBoost = .2; } },
  sore_loser:    { hint: .3, note: () => 'Takes losses hard.', apply: c => { if (c.dials.whenDown !== 'chase') { c.dials.whenDown = 'chase'; c.dials.chaseK = .4; } c.traitBoost = { volatility: .1, lossSensitivity: .1 }; } },
  cool_customer: { hint: 0, apply: c => { c.traitBoost = { volatility: -.2 }; } },
};

// v2.35.1: descriptions say things in plain words. Newcomers keep the bio they were created with in the save, so old
// lines are swapped for the new ones when a player is loaded (game.js apFromRecord).
// RULE (player's choice, 2026-12-22): the short titles (label) may use poker slang ("Set miner", "Floater"). Blurbs and
// bios may not (bet into, check it down, limp, kicker, position, tight/loose, barrel...): they explain the title in plain words.
// Words in glossary.js (flop, big blind, bluff, starting hands, all-in...) are fine: they can be tapped on the profile.
const REWORDED = [
  ['Every flush draw is a sure thing.', 'Always sure the flush is coming.'],
  ['Lives for the river card.', 'Lives for the last card.'],
  ['Top pair is top pair.', 'Never folds a high pair.'],
  ['Kicker? What kicker?', 'A pair of kings is always good enough.'],
  ['Buys in for the most, then does it again.', 'Buys as many chips as allowed, then buys more.'],
  ['Loves to trap.', 'Loves to set a trap.'],
  ['Checks the big ones.', 'Goes quiet with a great hand.'],
  ['Loves a hero call.', 'Calls big bets on a hunch.'],
  ['Always talking about reads.', 'Always guessing your cards out loud.'],
  ['Overbets and overthinks.', 'Bets too much and thinks too much.'],
  ['Quotes solver lines.', 'Quotes poker software.'],
  ['Three streets, three bets.', 'Bets, bets again, then bets once more.'],
  ['Leans on the short stacks.', 'Picks on whoever is low on chips.'],
  ['Plays the stacks, not the cards.', 'Watches the chip counts, not the cards.'],
  ['Hates being drawn out on.', 'Hates losing to a lucky last card.'],
  ['Sees cheap flops, folds when they miss.', 'Pays a little to see the flop, folds if it doesn\'t help.'],
  ['Never chases.', 'Never hangs on hoping to get lucky.'],
  ['Plays only premiums.', 'Plays only the very best hands.'],
  ['Calls with any pair, hoping for a set.', 'Calls with any pair, hoping for a third.'],
  ['Grinds tight and small.', 'Plays it safe, night after night.'],
  ['Books a win and goes home.', 'Happy to go home a little ahead.'],
  ['Punishes limpers.', 'Punishes anyone who just calls.'],
  ['Always wants position.', 'Always wants to act last.'],
  ['Counts outs.', 'Counts every card that could help.'],
  ['Never takes the obvious line.', 'Never does the obvious thing.'],
  ['Calls the flop, takes it on the turn.', 'Calls first, then bets when you stop.'],
  ['Loves position.', 'Loves to act last.'],
  ['Here to buy pots.', 'Here to throw money around.'],
  ['Fine until stuck, then anything goes.', 'Fine until losing, then anything goes.'],
  ['Never leaves a loser.', 'Never goes home behind.'],
  ['Loves to move all-in.', 'Loves to go all-in.'],
  ['Short stack, big heart.', 'Few chips, big heart.'],
  ['Won\'t bet into a friend.', 'Goes easy on friends.'],
  ['Checks it down to be nice.', 'Would rather be nice than win the pot.'],
  ['Loves two suited cards in a row.', 'Loves two cards in a row of the same suit.'],
  ['Gets looser as the night goes on.', 'Plays more hands as the night goes on.'],
];
export const plainBio = bio => REWORDED.reduce((t, [a, b]) => t.replace(a, b), bio ?? '');
