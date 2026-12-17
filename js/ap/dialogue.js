// Greetings and things said while acting (comments after a hand are in talk.js). Pre-written dialogue bank (Report 3 #3: LLM as build-time writer, rule-matched at runtime).
// Keyed by situation → voice → lines; "any" is the fallback. Most-specific match wins.
// {you} = the human player. Lines are ≤12 words.

export const BANK = {
  greet_new: {
    any: ['Hi there. New face!', 'Welcome. Grab a seat.', 'Fresh blood. Good luck.'],
    warm: ['Welcome, dear. Don\'t let us scare you.', 'Oh good, a new player. Sit, sit.'],
    gruff: ['Hope you brought a lot of chips.'],
    showman: ['A new challenger approaches!', 'Ladies and gents, fresh competition!'],
    nervous: ['Oh hi. I\'m new-ish too.', 'Hello! Please go easy on me.'],
    cocky: ['Welcome. Try to keep up.', 'Nice. Another stack to collect.'],
    oldtimer: ['Pull up a chair.', 'Sit down. Cards don\'t deal themselves.'],
    quiet: ['Hey.', 'Evening.'],
  },
  greet_return: {
    any: ['Look who\'s back.', 'Hey, good to see you again.', 'Back for more, huh?'],
    warm: ['There you are! I was hoping you\'d come.', 'Welcome back, dear. Missed you.'],
    gruff: ['You again. Good. I want my chips back.', 'Back already? Sit down.'],
    nerdy: ['Ah. My notes on you are ready.', 'Welcome back. I\'ve been thinking about our last game.'],
    showman: ['The legend returns!', 'Ah, my favorite opponent is back!'],
    cocky: ['Back for another lesson?', 'Couldn\'t stay away, huh?'],
    friendly: ['Hey! There\'s my buddy.', 'Alright, the gang\'s all here!'],
    oldtimer: ['Back again. Good.', 'Figured you\'d be back.'],
  },
  bet_strong: { // goading / strength talk while betting — mostly honest for amateurs
    any: ['I think you should call.', 'Your move.', 'Let\'s make it interesting.'],
    gruff: ['Go ahead, call. I dare you.', 'You\'re not calling this.'],
    showman: ['Feeling lucky?', 'Come on, give me some action!'],
    cocky: ['You know you want to call.', 'Easy decision for you.'],
    friendly: ['Hope you\'ve got something!', 'Sorry in advance!'],
    warm: ['I\'m afraid I like my hand, dear.'],
    nervous: ['I, um, think I\'m good here.'],
  },
  bet_weak: { // misdirection: "I'm on a draw" — actually strong (Elwood)
    any: ['I\'m probably on a draw here.', 'Just a little bet.', 'I don\'t even know why I\'m betting.'],
    friendly: ['I\'ve got nothing, honest!', 'Probably a mistake, but here.'],
    showman: ['Pure bluff. Would I lie to you?'],
    gruff: ['Whatever. Just a bet.'],
  },
  bet_bluff_polite: { // bluffers stay neutral and polite
    any: ['Nice hand so far.', 'Good luck.', 'Bet.'],
    warm: ['Your turn, dear.'],
    nervous: ['Okay. Bet.'],
  },
  call_curious: {
    any: ['I gotta see it.', 'Call. Keep you honest.', 'Fine, I\'m curious.'],
    friendly: ['Ah heck, I\'m in.', 'Can\'t fold now, I\'m having too much fun.'],
    showman: ['I\'ll pay to see that!'],
    gruff: ['I don\'t believe you. Call.'],
    oldtimer: ['Call.', 'I\'ll look.'],
    nervous: ['Um… call? I think.'],
  },
  call_grudge: {
    any: ['Not this time.', 'I\'m calling you on it.', 'You\'ve done this before.'],
    gruff: ['Not again, pal. Call.', 'I\'m not buying it this time.'],
    warm: ['I think I\'ll keep you honest, dear.'],
    cocky: ['You\'ve been doing that all night. Call.'],
    showman: ['Fool me twice? Call!'],
    nervous: ['I think you\'re bluffing again… call.'],
    nerdy: ['Your bluff frequency says call.'],
    friendly: ['Gotta keep you honest, buddy.'],
  },
  fold_grumble: {
    any: ['Fold.', 'Take it.', 'Too rich for me.', 'Not this time.'],
    gruff: ['Unbelievable cards tonight.', 'Garbage. Fold.'],
    showman: ['I\'ll get you next time!'],
    nervous: ['I\'m scared. Fold.'],
    friendly: ['You win this one!'],
  },
  // ---------------- callbacks and visible adaptation (R159): an AP says what it learned
  callback_bluff: { // memory hook: you bluffed them before
    any: ['Last time you bluffed me off a big pot.', 'I still remember that bluff.'],
    gruff: ['I haven\'t forgotten that bluff.'],
    warm: ['I remember what you did last time.'],
  },
  callback_beat: {
    any: ['You still owe me for that river.', 'I remember that river card.'],
    gruff: ['I still dream about that river.'],
  },
  rival_jab: {
    any: ['You and me again.', 'Here we go again, you and me.'],
    cocky: ['My favorite opponent.'],
    gruff: ['You again. Let\'s go.'],
    showman: ['The rivalry continues!'],
  },
  friend_soft: {
    any: ['I don\'t bluff my buddies.', 'Check it down, friend.'],
    friendly: ['Let\'s check it down, buddy.'],
    warm: ['Let\'s just see a showdown, dear.'],
  },
};
