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
  chaser: { family: 'station', label: 'Draw chaser', blurb: 'Calls any draw at any price, folds a weak pair more easily than a draw. Bets big when the draw hits.',
    over: { looseness: .45, stick: .74, aggression: .17 }, likes: { suited: 2.2, connectors: .09 }, sizing: 'honest_wide',
    traits: { probSensitivity: [.3, .45], volatility: [.35, .7] }, sigs: ['S12', 'S2', 'S4'], voices: ['friendly', 'nervous', 'gruff'],
    bio: ['Every flush draw is a sure thing.', 'Never met a long shot worth folding.', 'Lives for the river card.'] },
  top_pair: { family: 'station', label: 'Top-pair loyalist', blurb: 'Plays any two picture cards; will not fold top pair, whatever the kicker. Gives up draws.',
    over: { looseness: .38, stick: .9 }, likes: { faces: 2.4, ace: 1.6, suited: .8 }, dials: {},
    traits: { probSensitivity: [.8, .95], closure: [.6, .85] }, sigs: ['S15', 'S17', 'S16'], voices: ['gruff', 'oldtimer', 'friendly'],
    bio: ['Top pair is top pair.', 'Kicker? What kicker?', 'Loves two picture cards.'] },
  whale: { family: 'station', label: 'Big-money whale', blurb: 'Plays most hands and doesn\'t care what it costs. Calls huge bets; raises only with monsters.',
    over: { looseness: .54, aggression: .2, stick: .86, foldShift: -.22, skill: [.06, .22] }, dials: { priceBlind: .7 }, sizing: 'big',
    traits: { lossSensitivity: [.05, .35], volatility: [.1, .35] }, sigs: ['S2', 'S15', 'S4'], voices: ['showman', 'friendly', 'cool'], drinker: .75,
    bio: ['Buys in for the most, then does it again.', 'Money doesn\'t seem to matter.', 'Treats the game like a night out.'] },
  stubborn: { family: 'station', label: 'Stubborn caller', blurb: 'Believes nobody. Calls big bets out of principle, especially from anyone who has bluffed.',
    over: { looseness: .36, stick: .92, foldShift: -.24 }, likes: { ace: 1.4 },
    traits: { ego: [.75, .98], credulity: [.35, .42], volatility: [.45, .75], closure: [.65, .9] }, sigs: ['S15', 'S8'], voices: ['gruff', 'cocky', 'oldtimer'],
    bio: ['Doesn\'t believe anybody.', 'Hates being bluffed more than losing.', 'Calls out of principle.'] },

  // ================================================================== weekend warriors
  big_bettor: { family: 'weekend', label: 'Bets big with big hands', blurb: 'Loose and friendly. Small bets are weak; big bets are real.',
    over: {}, sizing: 'honest_wide', tweak: { nuts: .35, strong: .2 }, sigs: ['S4', 'S2', 'S7'], voices: ['gruff', 'friendly', 'warm'], drinker: .7,
    bio: ['Bets big when it\'s good.', 'Never hides a good hand for long.', 'Loves a big pot.'] },
  slowplayer: { family: 'weekend', label: 'Slowplayer', blurb: 'Checks strong hands and waits for you to bet. A sudden raise late in the hand is a monster.',
    over: { aggression: .22 }, dials: { slowplay: .7 }, traits: { expressiveness: [.2, .5] }, sigs: ['S1', 'S8'], voices: ['quiet', 'warm', 'cool'],
    bio: ['Loves to trap.', 'Checks the big ones.', 'Patient when holding a good hand.'] },
  tv_fan: { family: 'weekend', label: 'TV-poker fan', blurb: 'Makes moves seen on TV: fancy bluffs, light re-raises, hero calls. Talks about reads.',
    over: { looseness: .33, aggression: .38, bluff: .26, threeBet: .11, stick: .55 }, dials: { aggPre: .15 }, likes: { connectors: .08 },
    traits: { ego: [.6, .9], credulity: [.35, .5] }, sigs: ['S3', 'S18', 'S10'], voices: ['cocky', 'showman'],
    bio: ['Learned from TV poker.', 'Loves a hero call.', 'Always talking about reads.'] },
  house_money: { family: 'weekend', label: 'House-money player', blurb: 'Careful while losing; once ahead, plays anything with "their money."',
    over: { looseness: .23 }, dials: { whenUp: 'house_money', whenDown: 'shell' }, sigs: ['S2', 'S7', 'S1'], voices: ['warm', 'friendly'],
    bio: ['Careful until ahead, then anything goes.', 'Plays with "the house\'s money."', 'Generous with winnings.'] },
  tourist: { family: 'weekend', label: 'Vacation gambler', blurb: 'In town for fun. Starts loose, gets sloppier as the drinks and hours add up.',
    over: { looseness: .33 }, dials: { arc: 'fades', drinkRate: 1.8 }, traits: { chattiness: [.6, .95] }, sigs: ['S2', 'S7', 'S12'], voices: ['friendly', 'showman'], drinker: .95,
    bio: ['In town for the weekend.', 'One more drink, one more hand.', 'Here to have a story to tell.'] },

  // ================================================================== wild aggressive
  pushback: { family: 'lagfish', label: 'Won\'t be pushed', blurb: 'Re-raises when raised, defends the big blind, takes aggression personally.',
    over: { looseness: .3, threeBet: .14 }, dials: { bbDefend: 2.6 }, traits: { ego: [.8, 1], volatility: [.6, .9] }, sigs: ['S8', 'S10'], voices: ['gruff', 'cocky'],
    bio: ['Will not be pushed around.', 'Re-raises out of principle.', 'Takes every raise personally.'] },
  online_kid: { family: 'lagfish', label: 'Online-trained aggressor', blurb: 'Re-raises light, bets every flop, overbets. Knows the theory, tilts when it fails.',
    over: { looseness: .36, threeBet: .17, cbet: .86, barrel: .6, posAware: .55, skill: [.3, .5], tempo: .2 }, dials: { aggPre: .1 }, tweak: { nuts: .2, air: .15 },
    traits: { volatility: [.55, .85], ego: [.55, .85] }, sigs: ['S10', 'S3', 'S4'], voices: ['cocky', 'nerdy'],
    bio: ['Learned online.', 'Overbets and overthinks.', 'Quotes solver lines.'] },
  raise_quit: { family: 'lagfish', label: 'Raises, then gives up', blurb: 'Raises a lot before the flop, then folds to any resistance if the flop missed.',
    over: { aggression: .42, cbet: .55, barrel: .12, stick: .24, foldShift: .1, bluff: .35, limp: .05 }, dials: { aggPre: .55 }, sigs: ['S11'], voices: ['cocky', 'friendly', 'showman'],
    bio: ['Raises before the flop, gives up after.', 'All pressure, no follow-through.', 'Loves to raise, hates to call.'] },
  barreler: { family: 'lagfish', label: 'Triple-barreler', blurb: 'Keeps betting every street with nothing. Rarely gives up a bluff.',
    over: { cbet: .88, barrel: .82, bluff: .66, stick: .35 }, dials: { riverBluff: 1.35 }, sigs: ['S3', 'S4', 'S18'], voices: ['cocky', 'cool', 'showman'],
    bio: ['Never stops betting.', 'Three streets, three bets.', 'Doesn\'t know the meaning of giving up.'] },
  bully: { family: 'lagfish', label: 'Big-stack bully', blurb: 'With a big stack, raises constantly and leans on short stacks and tight players.',
    over: { posAware: .55 }, dials: { stack: 'bully', steal: .16 }, traits: { ego: [.7, .95] }, sigs: ['S10', 'S6'], voices: ['gruff', 'cocky', 'showman'],
    bio: ['Leans on the short stacks.', 'Loves a big chip lead.', 'Plays the stacks, not the cards.'] },

  // ================================================================== cautious
  nervous: { family: 'weaktight', label: 'Nervous beginner', blurb: 'Plays few hands, folds to pressure, learns quickly from mistakes.',
    over: { skill: [.18, .34], tempo: .75 }, traits: { adaptability: [.7, .92], volatility: [.4, .7] }, sigs: ['S16', 'S6'], voices: ['nervous'],
    bio: ['New-ish to the game.', 'Careful with every chip.', 'Still learning the rules of thumb.'] },
  overthinker: { family: 'weaktight', label: 'Overthinker', blurb: 'Tanks over everything, believes big bets, folds good hands when the river looks scary.',
    over: { looseness: .12, tempo: .88 }, traits: { credulity: [.65, .8], closure: [.6, .85] }, timing: ['tank_then_strong', 'snap_check_weak'], sigs: ['S16', 'S11'], voices: ['nervous', 'nerdy'],
    bio: ['Overthinks every decision.', 'Talks through every possibility.', 'Hates losing a big pot.'] },
  end_it: { family: 'weaktight', label: 'Bets big to end it', blurb: 'With a good hand, bets far too much so nobody can draw out.',
    over: { aggression: .4 }, sizing: 'endit', sigs: ['S6', 'S11'], voices: ['nervous', 'gruff', 'quiet'],
    bio: ['Bets big so nobody calls.', 'Hates being drawn out on.', 'Wants every hand over quickly.'] },
  scared_money: { family: 'weaktight', label: 'Scared money', blurb: 'Playing over budget. Tightens up when losing and hates risking a tournament exit.',
    over: { looseness: .09 }, dials: { whenDown: 'shell', bubble: 1.7, stack: 'clinger' }, traits: { lossSensitivity: [.8, 1] }, sigs: ['S16', 'S6'], voices: ['nervous', 'quiet'],
    bio: ['Playing a little over budget.', 'Every chip matters.', 'Counts the stack after every hand.'] },
  fit_or_fold: { family: 'weaktight', label: 'Fit or fold', blurb: 'Sees cheap flops, then folds unless the flop hits.',
    over: { looseness: .17, limp: .65, foldShift: .22, stick: .15, cbet: .3, bluff: .03 }, sigs: ['S11', 'S17'], voices: ['quiet', 'friendly', 'nervous'],
    bio: ['Sees cheap flops, folds when they miss.', 'Waits for the flop to decide.', 'Never chases.'] },

  // ================================================================== old-school rocks
  coffee: { family: 'omc', label: 'Old Man Coffee', blurb: 'Waits hours for a premium hand. Limp-reraises aces. When this one raises, fold.',
    over: { looseness: .11 }, traits: { patience: [.85, 1], adaptability: [.15, .35] }, sigs: ['S14', 'S20'], voices: ['oldtimer', 'quiet'],
    bio: ['Plays only premiums.', 'Has seen it all.', 'Sits for hours with a coffee.'] },
  hawk: { family: 'omc', label: 'Sharp-eyed rock', blurb: 'Tight, but watches everyone. Remembers bluffs and calls them down.',
    over: { skill: [.45, .62] }, level: 1, traits: { memory: [.8, .95], closure: [.15, .35], patience: [.75, .95] }, sigs: ['S8', 'S20'], voices: ['warm', 'oldtimer', 'cool'],
    bio: ['Notices everything.', 'Remembers every bluff.', 'Quiet, patient, watching.'] },
  set_miner: { family: 'omc', label: 'Set miner', blurb: 'Calls raises with any pair hoping for three of a kind; folds right away when it misses.',
    over: { looseness: .14, stick: .2, foldShift: .12 }, likes: { pairs: .14, smallPairs: 3 }, sizing: 'honest_wide', sigs: ['S8', 'S20'], voices: ['quiet', 'oldtimer', 'cool'],
    bio: ['Calls with any pair, hoping for a set.', 'Waits for three of a kind.', 'Small pairs are gold.'] },
  sticky_rock: { family: 'omc', label: 'Tight, then sticky', blurb: 'Picky about starting hands, then can\'t fold after the flop.',
    over: { looseness: .12, stick: .76, foldShift: -.08, cbet: .55 }, sigs: ['S15', 'S2'], voices: ['oldtimer', 'gruff'],
    bio: ['Picky about hands, stubborn after the flop.', 'Once in, stays in.', 'Never folds a pair.'] },
  old_pro: { family: 'omc', label: 'Old-school pro', blurb: 'Learned in card rooms decades ago: tight, raises big before the flop, bets honestly.',
    over: { skill: [.5, .66], aggression: .52, threeBet: .06, posAware: .5, limp: .2 }, dials: { openSize: 1.2 }, sizing: 'honest_wide', sigs: ['S6', 'S20'], voices: ['oldtimer', 'cool'],
    bio: ['Learned the game in card rooms decades ago.', 'Plays by the old rules.', 'Raises big or folds.'] },

  // ================================================================== casino regulars
  steady: { family: 'grinder', label: 'Steady regular', blurb: 'Solid, position-aware, value-bets thin, bluffs selectively.',
    over: {}, sigs: ['S11', 'S8', 'S6'], voices: ['cool', 'quiet'],
    bio: ['Plays the casino most weeks.', 'Solid and patient.', 'Keeps track of every session.'] },
  nit_reg: { family: 'grinder', label: 'Tight regular', blurb: 'Grinds a tight, careful game. Avoids big pots without a big hand.',
    over: { looseness: .22, threeBet: .05, bluff: .2, foldShift: .08 }, dials: { whenUp: 'protect' }, traits: { lossSensitivity: [.55, .85] }, sigs: ['S11', 'S6'], voices: ['quiet', 'cool'],
    bio: ['Grinds tight and small.', 'Avoids big pots.', 'Books a win and goes home.'] },
  isolator: { family: 'grinder', label: 'Isolator', blurb: 'Raises big over limpers to play heads-up in position. Attacks weak players.',
    over: { posAware: .92 }, dials: { iso: .35, steal: .08, exploit: 1.3 }, sigs: ['S11', 'S8'], voices: ['cool', 'cocky', 'quiet'],
    bio: ['Punishes limpers.', 'Always wants position.', 'Hunts the weakest player.'] },
  autopilot: { family: 'grinder', label: 'Autopilot regular', blurb: 'Same bet size every time, bets every flop, gives up on the turn. Predictable.',
    over: { cbet: .95, barrel: .3, lambda: 2.4 }, dials: { cbetAll: 1 }, sizing: 'one_size', timing: ['even'], traits: { adaptability: [.15, .35] }, sigs: ['S11'], voices: ['quiet', 'cool'],
    bio: ['Same bet size every time.', 'Plays a by-the-book game.', 'Never changes gears.'] },
  tag_fish: { family: 'grinder', label: 'Looks solid, isn\'t', blurb: 'Good starting hands, but can\'t fold a big pair and bluffs into players who never fold.',
    over: { skill: [.4, .56], stick: .5 }, dials: { exploit: .5 }, sigs: ['S10', 'S3', 'S16'], voices: ['cocky', 'cool'],
    bio: ['Looks like a pro.', 'Can\'t let go of a big pair.', 'Reads the books, skips the practice.'] },

  // ================================================================== sharp regulars
  quant: { family: 'thinker', label: 'Numbers player', blurb: 'Counts outs and odds precisely. Check-raises strong hands and good draws.',
    over: {}, traits: { probSensitivity: [.85, .95] }, sigs: ['S8', 'S6'], voices: ['nerdy', 'quiet'],
    bio: ['Counts outs.', 'Thinks in percentages.', 'Does the math on every call.'] },
  ghost: { family: 'thinker', label: 'Unreadable', blurb: 'Gives nothing away: mixes bet sizes, even timing, calm face.',
    over: { tempo: .5 }, sizing: 'reverse', timing: ['even'], traits: { expressiveness: [.1, .3], volatility: [.05, .25] }, sigs: ['S8', 'S6'], voices: ['cool', 'quiet'],
    bio: ['Very hard to read.', 'Gives nothing away.', 'Same face, win or lose.'] },
  adjuster: { family: 'thinker', label: 'Adjuster', blurb: 'Finds each player\'s weakness fast and leans on it hard.',
    over: {}, dials: { exploit: 1.7 }, traits: { adaptability: [.85, 1], memory: [.8, .95] }, sigs: ['S8', 'S11'], voices: ['cool', 'nerdy', 'quiet'],
    bio: ['Adjusts to every table.', 'Finds the weakest player fast.', 'Never plays the same way twice.'] },
  leveler: { family: 'thinker', label: 'Fancy-play specialist', blurb: 'Creative bluffs and light re-raises. Sometimes outthinks the hand.',
    over: { bluff: .5, threeBet: .15 }, level: 2, betaShift: -1.6, sigs: ['S3', 'S8', 'S18'], voices: ['cocky', 'nerdy'],
    bio: ['Thinks three steps ahead, sometimes too many.', 'Loves a creative bluff.', 'Never takes the obvious line.'] },
  floater: { family: 'thinker', label: 'Floater', blurb: 'Calls the flop in position with little, then takes the pot when you check the turn.',
    over: { posAware: .97 }, sigs: ['S19', 'S8'], voices: ['cool', 'quiet'],
    bio: ['Calls the flop, takes it on the turn.', 'Loves position.', 'Waits for one sign of weakness.'] },

  // ================================================================== action players
  lucky: { family: 'gambler', label: 'Lucky-hand gambler', blurb: 'Plays pet hands no matter what. Superstitious, short fuse.',
    over: {}, traits: { superstition: [.75, 1], volatility: [.65, .95] }, sigs: ['S4', 'S12'], voices: ['showman', 'gruff'], drinker: .7,
    bio: ['Believes in lucky hands.', 'Has rituals.', 'Knows when the cards are running.'] },
  big_spender: { family: 'gambler', label: 'Big spender', blurb: 'Buys pots with huge bets. Here to have fun with money.',
    over: { aggression: .52 }, dials: { priceBlind: .6 }, sizing: 'big', traits: { ego: [.7, .95], lossSensitivity: [.1, .4] }, sigs: ['S4', 'S10'], voices: ['showman', 'cocky'], drinker: .75,
    bio: ['Here to buy pots.', 'Money is for spending.', 'Bets like it\'s Monopoly money.'] },
  loss_chaser: { family: 'gambler', label: 'Loss chaser', blurb: 'Fairly normal until losing; then plays anything to get it back.',
    over: { looseness: .3, stick: .6 }, dials: { whenDown: 'chase' }, traits: { lossSensitivity: [.8, 1], volatility: [.6, .9] }, sigs: ['S12', 'S10'], voices: ['gruff', 'nervous', 'showman'],
    bio: ['Fine until stuck, then anything goes.', 'Has to get even.', 'Never leaves a loser.'] },
  jammer: { family: 'gambler', label: 'All-in artist', blurb: 'Moves all-in early and often, especially with a short stack.',
    over: { aggression: .55 }, dials: { stack: 'shover', jam: .5 }, sigs: ['S10', 'S4'], voices: ['showman', 'cocky', 'gruff'],
    bio: ['Loves to move all-in.', 'All or nothing.', 'Short stack, big heart.'] },
  restless: { family: 'gambler', label: 'Restless gambler', blurb: 'Starts reasonable, gets bored, then plays more and more hands as the night goes on.',
    over: { looseness: .34 }, dials: { arc: 'loosens_late', drinkRate: 1.4 }, traits: { patience: [.05, .25] }, sigs: ['S12', 'S4'], voices: ['showman', 'friendly'], drinker: .8,
    bio: ['Gets bored fast.', 'Can\'t sit still for long.', 'Folding is no fun.'] },

  // ================================================================== social players
  chatterbox: { family: 'social', label: 'Chatterbox', blurb: 'Here for the company. Talks through every hand, curious calls, few bluffs.',
    over: {}, traits: { chattiness: [.85, 1] }, sigs: ['S15', 'S7', 'S1'], voices: ['friendly', 'warm'],
    bio: ['Talks through every hand.', 'Here for the company.', 'Knows everyone\'s news.'] },
  soft_player: { family: 'social', label: 'Friendly soft-player', blurb: 'Won\'t bet into people they like; checks it down to be nice.',
    over: { bluff: .07 }, dials: { soft: 2 }, traits: { ego: [.1, .35] }, sigs: ['S7', 'S15'], voices: ['warm', 'friendly'],
    bio: ['Won\'t bet into a friend.', 'Checks it down to be nice.', 'Hates to take anyone\'s money.'] },
  party: { family: 'social', label: 'Party guest', blurb: 'Drinks steadily and loosens up as the night goes on.',
    over: { looseness: .25 }, dials: { arc: 'loosens_late', drinkRate: 2.2 }, traits: { chattiness: [.7, 1] }, sigs: ['S12', 'S1', 'S7'], voices: ['showman', 'friendly'], drinker: 1,
    bio: ['Here for the drinks and the stories.', 'Gets louder every hour.', 'Life of the party.'] },
  host: { family: 'social', label: 'The host', blurb: 'Keeps the game friendly: plays lots of pots, defends the blinds, rarely bluffs.',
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
  connectors:    { hint: .3, note: () => 'Loves two suited cards in a row.', apply: c => { c.likes.connectors = Math.max(c.likes.connectors, .1); } },
  no_small_pairs:{ hint: 0, apply: c => { c.likes.smallPairs = -1; c.likes.pairs = Math.min(c.likes.pairs, 0); } },
  button_thief:  { hint: 0, apply: c => { c.dials.steal += .15; } },
  bb_hero:       { hint: .4, note: () => 'Hates giving up the big blind.', apply: c => { c.dials.bbDefend = Math.max(c.dials.bbDefend, 2.6); } },
  min_raiser:    { hint: 0, apply: c => { c.dials.minRaise = .6; } },
  river_shy:     { hint: 0, apply: c => { c.dials.riverBluff *= .3; } },
  river_bluffer: { hint: 0, apply: c => { c.dials.riverBluff *= 1.8; } },
  check_raiser:  { hint: 0, apply: c => { if (!c.signatures.includes('S8')) c.signatures = [...c.signatures, 'S8']; } },
  slow_starter:  { hint: .4, note: () => 'Takes a while to warm up.', apply: c => { c.dials.arc = 'warms_up'; } },
  night_owl:     { hint: .4, note: () => 'Gets looser as the night goes on.', apply: c => { c.dials.arc = 'loosens_late'; } },
  one_size:      { hint: 0, skillMin: .4, apply: c => { c.sizingStyle = 'one_size'; } },
  overbettor:    { hint: 0, apply: c => { c.sizingTweak = { nuts: .4 }; } },
  limp_lover:    { hint: 0, apply: c => { c.limpBoost = .2; } },
  sore_loser:    { hint: .3, note: () => 'Takes losses hard.', apply: c => { if (c.dials.whenDown !== 'chase') { c.dials.whenDown = 'chase'; c.dials.chaseK = .4; } c.traitBoost = { volatility: .1, lossSensitivity: .1 }; } },
  cool_customer: { hint: 0, apply: c => { c.traitBoost = { volatility: -.2 }; } },
};
