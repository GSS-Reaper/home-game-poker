// More lines, merged into the bank so the table doesn't repeat itself (Poker Night lesson: repetition kills it).
export const MORE = {
  small_talk: {
    any: ['Whose deal is it? Oh, right.', 'Anyone want anything from the kitchen?', 'I swear the cards were better last week.', 'How long have we been playing?', 'Remind me to leave by midnight.', 'Is that a new shirt?'],
    friendly: ['My wife thinks I\'m at bowling.', 'Who brought the good chips? The salsa kind.', 'Best part of my week, honestly.'],
    warm: ['How\'s everyone\'s family?', 'Somebody remind me to send that recipe.'],
    gruff: ['Less talking, more dealing.', 'My knees say rain tomorrow.'],
    nerdy: ['Did you know a royal flush is about one in 650,000?', 'I\'m tracking my sessions in a spreadsheet now.'],
    showman: ['I once played with a guy who ate his cards. Long story.', 'Tonight feels like a big night.'],
    nervous: ['Am I holding these right?', 'Sorry, is it my turn? No? Okay.'],
    cocky: ['I\'ve been on a heater all month.', 'Somebody\'s gotta win, might as well be me.'],
    oldtimer: ['We used to play for matchsticks.', 'Patience. That\'s the whole game.'],
    cool: ['Long shift. This helps.', 'Quiet table tonight.'],
    quiet: ['Mm.', 'Good game so far.'],
  },
  win_needle: {
    any: ['I\'ll take that.', 'Come to me, chips.', 'Nice of you all.', 'Nice of you.'],
    friendly: ['Somebody pinch me!', 'I\'m buying the pizza next time.'],
    gruff: ['About time something went right.'],
    cocky: ['Like taking candy.', 'Read you like a book.'],
    warm: ['Well, isn\'t that nice.', 'Thank you, dear.'],
    cool: ['Thanks.', 'Appreciated.'],
    oldtimer: ['Slow and steady.'],
  },
  fold_grumble: {
    any: ['Nope.', 'Not with this.', 'You can have it.', 'I\'m out.'],
    gruff: ['Cards hate me tonight.', 'Same junk, different hand.'],
    nervous: ['I think that\'s smart? Fold.'],
    warm: ['You go ahead, dear.'],
    cocky: ['I\'ll get you next hand.'],
  },
  call_curious: {
    any: ['Let\'s see what you\'ve got.', 'I\'ll come along.', 'Sure, why not.'],
    friendly: ['I\'m too curious to fold.'],
    warm: ['I\'ll keep you company.'],
    cocky: ['You don\'t have it.'],
    nerdy: ['Price is right. Call.'],
  },
  bet_strong: {
    any: ['Let\'s build a pot.', 'I like this one.'],
    gruff: ['Pay me.'],
    showman: ['The show must go on!'],
    friendly: ['This one\'s fun.'],
  },
  lose_excuse: {
    any: ['Couldn\'t get away from it.', 'Next time.', 'Should\'ve known.'],
    gruff: ['Figures.'],
    friendly: ['Ah well, good hand!'],
    cocky: ['You got lucky there.'],
    warm: ['Well played, dear.'],
  },
  bad_beat: {
    any: ['Are you kidding me?', 'One card. One card!'],
    gruff: ['I need a minute.'],
    friendly: ['Well, at least it was pretty.'],
    oldtimer: ['That\'s why they call it gambling.'],
  },
  greet_return: {
    any: ['Hey, you made it.', 'Good, you\'re here.'],
    warm: ['Sit down, I saved you a seat.'],
    friendly: ['The gang\'s back together!'],
    cool: ['Evening. Good to see you.'],
    nervous: ['Oh good, a familiar face.'],
  },
  greet_new: {
    any: ['Pull up a chair.', 'We\'re pretty friendly. Mostly.'],
    friendly: ['Welcome! Want a soda?'],
    cool: ['Hi. Good luck.'],
  },
  nice_hand: { any: ['Well played.', 'Good call.', 'Nicely done.'] },
  bored: { any: ['Fold, fold, fold. Story of my night.', 'I forgot what a good hand looks like.'] },
};
export function mergeInto(bank) {
  for (const [sit, byVoice] of Object.entries(MORE)) {
    bank[sit] ??= {};
    for (const [v, lines] of Object.entries(byVoice)) bank[sit][v] = [...(bank[sit][v] || []), ...lines.filter(l => !(bank[sit][v] || []).includes(l))];
  }
}
