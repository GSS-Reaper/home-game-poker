// More lines, merged into the bank so the table doesn't repeat itself (Poker Night lesson: repetition kills it).
export const MORE = {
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
};
export function mergeInto(bank) {
  for (const [sit, byVoice] of Object.entries(MORE)) {
    bank[sit] ??= {};
    for (const [v, lines] of Object.entries(byVoice)) bank[sit][v] = [...(bank[sit][v] || []), ...lines.filter(l => !(bank[sit][v] || []).includes(l))];
  }
}
