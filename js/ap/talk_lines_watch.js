// What players say about other people's hands, and about how the night is going. Format and rules: see talk.js.
export const WATCHING = `
# saw_you_win
warm: That was nicely done. | Poor {foe}. Good for you, though.
gruff: {Foe}, you walked right into that. | Well, somebody's having a night.
nerdy: {Winning}, and {foe} paid for it. Nicely played. | I'd have lost that to you as well, I think.
friendly: Ooh, {foe}, that had to sting! | Nice hand! Glad I wasn't in it!
nervous: I'm so glad I folded. | {Winning}. Remind me to stay out of your way.
showman: What a clash! Encore! | {Foe} never saw it coming!
quiet: Nice hand. | Big one.
cocky: {Foe}, how do you lose that much there? | You're welcome to keep doing that to {foe}.
oldtimer: That's a proper pot. | {Foe}, you've been taught a lesson.
cool: Well played. | {Foe}, you need a minute?
Dot: Top marks for that one.
Gus: Ha! {Foe}, you want some ice for that?
Walt: {Foe}, looks like you're buying.
Marty: {Foe}, I've seen that look on buyers!
Bev: I was on the edge of my seat for that one!
Lena: I'm taking notes on that one. Actual notes.
Eli: {Foe}, I know a good lawyer. It's not me.
Ray: Now THAT'S poker!
Duke: {Foe}, that's an expensive tuition.
Hank: {Winning}. See, that's worth waiting for.
Keisha: {Foe}, do you need to lie down?
Mei: I'm quietly relieved that wasn't me.

# saw_you_lose
warm: Oh, that's a shame. You'll get it back. | Chin up, dear.
gruff: Ouch. Been there. | {Foe} got you good.
nerdy: {Winning} beats a lot of good hands. Unlucky spot. | I'd probably have lost that too.
friendly: Aww, bad luck! | Want a cookie? I'd want a cookie.
nervous: I felt that from over here. | That could've been me.
showman: Down goes the champ! | {Foe} draws first blood!
quiet: Tough one. | Rough.
cocky: I'd have folded that. Just saying. | {Foe} had you there.
oldtimer: Happens to the best. | Shake it off.
cool: That's a rough one. | Deep breath.
Dot: We learn more from the ones we lose.
Rosa: Come, I'll make you a plate.
Gus: Don't let {foe} push you around.
Walt: That one needs a beer.
Marty: Happens to everybody. Except {foe}, apparently!
Bev: Oh no! And I was rooting for you!
Lena: I lose like that all the time. It gets less bad. I'm told.
Eli: For what it's worth, I'd have argued your side.
Ray: You need a hat. Luck lives in the hat.
Duke: You win some, you write some off.
Hank: You'll want to slow down after one like that.
Keisha: Hydrate. Seriously.
Mei: I'm sorry. That was hard to watch.

# saw_you_lucky
warm: {Foe} had that one. You know that. | The {river}! My goodness.
gruff: {Foe} got robbed. | You've got some nerve, hitting that {river}.
nerdy: {Foe} was ahead until the {river}, for the record. | That's a lucky {river}. Enjoy it.
friendly: Ooh, {foe}, I'm so sorry! | The {river}! You're terrible! I love it!
nervous: The {river}. Poor {foe}. | That would've made me cry.
showman: The {river}! The crowd gasps! | {Foe}, robbed in broad daylight!
quiet: Lucky {river}. | Wow.
cocky: Nice {river}. Must be nice. | You got there. Barely.
oldtimer: That {river} would've killed me. | {Foe}, I've been there.
cool: The {river}. Subtle. | {Foe}'s taking that well.
Gus: If you did that to me I'd be in the parking lot.
Marty: {Foe}, you had the pen in your hand!
Eli: {Foe} has grounds for complaint.
Ray: Can I rub your head for luck?
Keisha: {Foe}, stay with us.
Mei: Oh, {foe}. Sorry. Somebody should say it.

# saw_you_unlucky
warm: Oh, you had that one. That's not fair. | That {river} was just mean.
gruff: You got robbed. | That {river}. Disgusting.
nerdy: You were ahead until the {river}. You did it right. | That's just the deck. You played that fine.
friendly: Nooo, you had it! | The {river}! I'm mad FOR you!
nervous: You had it! That's so unfair! | I'd be crying. Are you crying?
showman: Betrayed by the {river}! | An outrage! I saw the whole thing!
quiet: Unlucky. | You had it.
cocky: That's sick. Genuinely. | {Foe} had no business winning that.
oldtimer: Seen that {river} ruin better players. | You had it won.
cool: That {river} was uncalled for. | Yeah. I'd be mad too.
Dot: You did everything right and the {river} didn't care.
Rosa: That {river}! Sit, eat something.
Gus: If that happened to me, they'd need a new table.
Walt: That {river}'s a crime.
Marty: You had it sold! SOLD!
Bev: That ending was cheap and I won't stand for it!
Eli: I'd appeal that {river}.
Ray: I've seen that {river} before. It's got a grudge.
Duke: Deals fall through at closing. Worst feeling there is.
Keisha: That {river} should be reported.
Mei: You had that. I'm sorry.

# saw_you_caught
warm: {Yours}! Oh, you're wicked. | Oh dear. {Foe} saw right through you.
gruff: {Yours}! Ha! Look at you! | Wrong player to try that on.
nerdy: {Yours}. Interesting. I'm updating a few things. | Good to know you'll do that.
friendly: {Yours}! You rascal! | Ha! Busted!
nervous: You were bluffing?! I'd never have known! | {Yours}? You looked so calm!
showman: Caught in the spotlight! | {Foe} calls the bluff! What theater!
quiet: {Yours}. Noted. | Hm.
cocky: {Yours}? I'd have called that too. | Bold. Bad, but bold.
oldtimer: {Yours}. I'll remember that. | Somebody always looks.
cool: {Yours}. Good to know. | I'm just going to file that away.
Dot: {Yours}. I saw that.
Gus: {Yours}! Try it on me, I dare you!
Priya: {Yours} on that board. I have questions.
Marty: You tried to sell {foe} a lemon!
Bev: {Yours}! I KNEW you were a character!
Eli: {Foe}, excellent cross-examination.
Hank: {Yours}. I'll make a note of it.
Mei: {Yours}. Thank you for the information.

# saw_duel
warm: {Foe} and {other}, play nice. | Oh, {other}. That's a hard one.
gruff: {Foe} got {other} good. | {Other}, you gotta fold that.
nerdy: {Foe} over {other}. I had that the other way around. | That was a big one between {foe} and {other}.
friendly: {Foe}! Leave {other} alone! | Wow, {foe}!
nervous: I'm glad I wasn't between {foe} and {other}. | {Foe} is scary tonight.
showman: {Foe} takes down {other}! What a bout! | Ding ding ding! {Foe}!
quiet: Nice one, {foe}. | Tough, {other}.
cocky: {Other}, that was painful to watch. | {Foe}'s running hot.
oldtimer: {Foe} and {other}. Been at it for years, feels like. | {Other}, let it go.
cool: {Foe}, play nice. | {Other}, you okay?
Dot: {Foe} and {other}, don't make me separate you.
Gus: {Foe} and {other}, take it outside!
Walt: {Other}, want me to get you a beer?
Marty: {Other}, {foe} saw you coming!
Bev: The {foe} and {other} saga continues!
Eli: {Other}, I'd ask for a recess.
Ray: I'd pay to watch {foe} and {other}!
Duke: {Foe} bought {other} out!
Keisha: {Other}, deep breaths.

# saw_bust
warm: Oh, {foe}. Safe home. | We'll miss you, {foe}.
gruff: See you, {foe}. | There goes {foe}.
nerdy: {Foe} is out. | And then there was one fewer.
friendly: Bye, {foe}! Come back soon! | Aw, not {foe}!
nervous: {Foe}'s out? That could've been any of us. | One of us just... gone.
showman: Farewell, {foe}! You were magnificent! | Pour one out for {foe}!
quiet: Night, {foe}. | Good game, {foe}.
cocky: One down. | {Foe}'s out. Who's next?
oldtimer: Good night, {foe}. | {Foe} gave it a go.
cool: Night, {foe}. | Well, that's {foe}.
Dot: {Foe}, you may be excused.
Rosa: {Foe}, take leftovers!
Walt: {Foe}! Leave the beer!
Marty: {Foe}'s off the lot!
Eli: {Foe}, I'll see you out.
Ray: {Foe}! Tell them how I lived!
Duke: {Foe}, call me. We'll do lunch.
Keisha: {Foe}, get some sleep.

# you_seven_deuce
warm: Seven-deuce? You ought to be ashamed. | Fine, here's your little prize.
gruff: Seven-deuce. Unbelievable. | I'm paying you for THAT?
nerdy: Seven-deuce. The worst hand there is, and you made us pay for it. | Fine. The bounty works. I see it.
friendly: Seven-deuce! Ha! Okay, that's good! | You're a menace! Here's your money!
nervous: You had seven-deuce?! The whole time? | I'm paying for that? Okay. House rules.
showman: The hammer falls! Pay the hero! | Seven-deuce! I salute you!
quiet: Seven-deuce. Wow. | Fine.
cocky: Seven-deuce. Okay, respect. | That's MY move.
oldtimer: Seven-deuce. In my day we'd ask you to leave. | Pay up, I guess.
cool: Seven-deuce. Charming. | Take your money.
Ray: That's MY hand! You played MY hand! | Seven-deuce! You're family now!
Eli: The house rules are clear. Regrettably.
Hank: Seven-deuce. I need to sit down.
Dot: Seven-deuce. See me after class.
Marty: You sold us ALL a lemon!
Duke: Seven-deuce. I admire a bold investor.

# you_streak
warm: That's {n} in a row for you! Leave some for the rest of us. | {N} straight. You're glowing.
gruff: {N} in a row. Somebody stop this. | {N}! Enough already!
nerdy: {N} pots in a row. You're well above average. | {N} straight. I'd like to see the deck.
friendly: {N} in a row! Can I sit next to you? | {N}! What did you eat today?
nervous: {N} in a row. Is that normal? | You've won {n} straight. I'm scared to play you.
showman: {N} in a row! We're witnessing history! | {N} straight! Bow down, everyone!
quiet: {N} straight. Nice. | You're running good.
cocky: {N} in a row. It won't last. | {N}? I did that last week.
oldtimer: {N} in a row. Ride it. | {N} straight. The deck'll remember.
cool: {N} in a row. Save some for us. | {N}. I'm going to fold until you calm down.
Dot: {N} in a row. Let someone else have a turn.
Rosa: {N} in a row! What are you feeding those cards?
Gus: {N} straight! I'm shutting that down.
Walt: {N} in a row. Somebody check that deck for leaks.
Marty: {N} in a row! You want a job?
Bev: {N} in a row! This is your chapter!
Eli: {N} in a row. I'd like that investigated.
Ray: {N} in a row! That's MY luck! Give it back!
Duke: {N} straight. I should invest in you.
Hank: {N} in a row. That's two years' worth.
Keisha: {N} in a row. You're running a fever.
Mei: {N} in a row. That's nice. That's fine.

# you_bet_my_checks
warm: You do like to bet when I check. That's {n} times, dear. | I've noticed something. {N} of my checks, {n} of your bets.
gruff: I check, you bet. That's {n}. I see you. | {N} times you've jumped on my check.
nerdy: I've checked to you and you've bet {times}. I keep track. | {N} bets after my checks. You can't always have it.
friendly: I check, you bet! {N} times! Like clockwork! | No free cards with you! That's {n}!
nervous: I checked, you bet. Again. That's {n}. | That's {n} times you've bet when I checked. Is it me?
showman: I check, you pounce! {N} times! | {N} times! Like a cat on a canary!
quiet: {N} times now. | You like to bet when I check.
cocky: {N} times you've bet at my check. I'm setting a trap. | You do love betting when I check. That's {n}. Cute.
oldtimer: I check, you bet. {N} times. I can count. | That's {n}. One of these days I'll be sitting on something.
cool: I check, you bet. {N} times now. Just saying. | {N}. You do know I notice?
Dot: {N} times you've bet when I checked. I keep a gradebook.
Gus: You bet my check AGAIN. {N} times. Keep it up.
Rosa: {N} times you've bet at my check. I remember every one.
Marty: {N} times! You're a pushy one! I like it!
Eli: {N} instances. That's a pattern of conduct.
Ray: {N} times! Next time there's a tiger behind that check!
Hank: {N} times. I'm a patient man.
Mei: {N} times. I'm not bothered. I'm just counting.

# you_quiet
warm: You're being very quiet over there. {N} hands! | Are you all right, dear? You haven't played in {n} hands.
gruff: You gonna play one tonight? That's {n} hands. | {N} folds. You asleep over there?
nerdy: You've sat out {n} hands. When you do play one, I'm leaving. | {N} straight folds. I'll remember that when you raise.
friendly: Hey, come play with us! It's been {n} hands! | {N} hands! Did we do something?
nervous: You've folded {n} in a row. That's more than me! | You're waiting for something. I can tell.
showman: {N} hands! The sleeping giant! | Wake up! The show needs you!
quiet: Slow night? | {N} folds.
cocky: {N} hands. You scared? | You can't win from over there.
oldtimer: {N} folds. Now you're learning. | I like your style tonight.
cool: {N} hands. Getting comfortable? | You still with us?
Dot: {N} hands. I do appreciate a quiet student.
Gus: {N} hands! Pick up a shovel!
Marty: {N} hands! You're just browsing?
Bev: {N} hands! Did you bring a book too?
Hank: {N}. Finally, somebody with sense.
Keisha: {N} hands. Just checking for a pulse.
Duke: {N} hands. You're sitting on capital.

# you_busy
warm: You're in nearly everything tonight! | You do like to play, don't you?
gruff: You play every hand or what? | You're in again. Big surprise.
nerdy: You've played {n} of the last ten. That can't all be good cards. | {N} of the last ten. I'm widening my calls.
friendly: You're in every pot! I love it! | Somebody came to play tonight!
nervous: You play so many hands. How are you not scared? | {N} out of ten! I'd be exhausted.
showman: Never a dull moment with you in the pot! | {N} of the last ten! A true sportsman of the game!
quiet: Busy. | {N} of ten.
cocky: You can't have it every hand. Nobody does. | {N} of the last ten. I see what this is.
oldtimer: You're in a lot of pots. I've seen how that ends. | Slow down. The night's long.
cool: You're keeping busy. | {N} of the last ten. Interesting.
Hank: {N} of ten. That's my whole month.
Marty: Now there's a customer!
Ray: A player after my own heart!
Priya: {N} of the last ten hands. I have that graphed.
Dot: You don't have to answer every question, you know.
Duke: I like a buyer who stays active.

# heads_up_you
warm: Just us two now. May the best hand win. | Well, look at us.
gruff: You and me. Let's go. | Nobody left to hide behind.
nerdy: Just us. Everything changes now. | Heads up. I've been thinking about this part.
friendly: It's just us! Good luck! I mean it! | You and me! How fun is this?
nervous: Just us? Oh no. Oh boy. | I can't believe I'm still here.
showman: And then there were two! | You and me, under the lights!
quiet: Just us. | Good luck.
cocky: You and me. You should be nervous. | Easy part's over. For you.
oldtimer: Two chairs left. | You and me, then. Good.
cool: Just us. Try to keep it interesting. | Well. Here we are.
Dot: The final exam. Pencils ready?
Rosa: Table for two. Let's eat.
Gus: You and me! I've been waiting for this!
Walt: Last two beers in the fridge.
Priya: Just two of us. My favorite kind of problem.
Marty: Down to two bidders!
Bev: The final chapter! I'm so excited!
Lena: I have never made it this far. Please be gentle.
Eli: Closing arguments.
Ray: High noon, friend!
Duke: Only one of us leaves with the deed.
Sol: You and me. Good.
Tomás: Just us. This is my format.
Hank: I've outwaited all of them. Now you.
Keisha: Just us. I've got nowhere to be.
Mei: Just us. Sorry in advance.

# three_left
warm: Three of us left. It's getting cozy. | Only three! I should have worn my good shoes.
gruff: Three left. Two get paid. | One more's gotta go.
nerdy: Three left, two paid. This is the worst seat in the game. | One of us gets nothing. Statistically it feels like me.
friendly: Three left! I'm so nervous! I'm so happy! | One more and somebody's paying for dinner!
nervous: Three left and two get paid. I can't look. | Please don't let me be third.
showman: Three remain! The tension! | One of us is about to be very sad!
quiet: Three left. | One more.
cocky: Three left. You two can fight over second. | This is where I win these.
oldtimer: Three left. Nobody do anything foolish. | Third gets a handshake.
cool: Three left. Nobody wants to be third. | So. Who's going home with nothing?
Eli: Three left, two paid. I can't feel my hands.
Hank: Three left. Now we wait.
Gus: Three left! Somebody's about to get hurt!
Duke: Three bidders, two lots.
Mei: Three left. I'll be very quiet now.

# show_bluff_me
warm: Well! Aren't you something. | I folded for that? Oh, you.
gruff: You had NOTHING? | Nice. Real nice. I'll remember that. | Don't show me that.
nerdy: Okay. That changes how I see a lot of your bets. | Thank you for the data. I hate it.
friendly: Ha! You got me so good! | You rascal! I believed you!
nervous: Nothing? You had NOTHING? | I folded to that. I'm going to think about this all week.
showman: You devil! | That's going in the book!
quiet: Okay. Noted. | Huh.
cocky: Next one, I'm calling. No matter what. | Cool. You get one of those.
oldtimer: You got me. It'll cost you later. | Hm. Bold.
cool: You showed me that on purpose. Noted. | I'd clap, but I'm busy remembering this.
Dot: I'm writing your name on the board.
Rosa: I remember everything. You know that, right?
Gus: You're dead to me. I'm kidding. I'm mostly kidding.
Walt: That's a dirty trick. I respect it.
Priya: One bluff, confirmed. Recalculating everything.
Marty: You sold ME? ME?
Bev: The villain reveals themselves!
Lena: I KNEW it. I knew it and I folded.
Eli: I'd like that admitted as evidence.
Ray: Hustled! In my own hat!
Duke: I've been had. It happens every ten years or so.
Sol: Good one. Once.
Tomás: Okay, that was kind of sick.
Hank: I'll wait for you. I'm good at waiting.
Keisha: I'm going to remember that at a very bad time for you.
Mei: Thank you for showing me. That was a mistake.

# show_bluff_other
warm: Oh, that's naughty. | I'd have believed you too.
gruff: Ha! Try that with me. | Gutsy.
nerdy: Interesting thing to show. | Free information. I'll take it.
friendly: You're terrible! I love it! | Ha! Sneaky!
nervous: You can just DO that? | I'd never have the nerve.
showman: What a performance! | Bravo! Shameless!
quiet: Huh. | Good to know.
cocky: Not bad. I've done better. | Somebody's feeling brave.
oldtimer: Bold. | That'll cost you one day.
cool: Well, now we all know. | That's just mean.
Dot: I saw that.
Marty: Now THAT'S salesmanship!
Bev: Ooh, the plot thickens!
Eli: You've just waived your right to silence.
Ray: A hustler! I knew I liked you!

# show_strong_me
warm: Thank you for showing me. I feel better. | Good. I was right to fold.
gruff: Good fold, then. | See? I knew it.
nerdy: Good. That matches what I thought. | Thanks. That saves me wondering.
friendly: Phew! Good thing I ran! | Thanks for putting me out of my misery!
nervous: Oh good. I made a good fold. I did! | I can sleep tonight. Thank you.
showman: A worthy hand! I bow! | I escaped! Barely!
quiet: Good fold. | Thanks.
cocky: Knew it. | Yeah, I had you on exactly that.
oldtimer: That's what I figured. | See? I can still lay one down.
cool: Good to know I'm not crazy. | Thanks for the closure.
Dot: I got that one right, then.
Eli: Vindicated.
Hank: I fold correctly. It's what I do.

# show_strong_other
warm: Very nice. | You had it all along.
gruff: Yeah, yeah, you had it. | Nobody asked.
nerdy: Showing us the good ones. Noted. | So you did have it.
friendly: Show-off! | Nice hand!
nervous: Oh, that's a good hand. I'm glad I wasn't there. | Wow. Okay.
showman: A little applause for the hand! | We believe you!
quiet: Nice. | Okay.
cocky: Why show that? | Rubbing it in, huh?
oldtimer: Put 'em away, we believe you. | Good hand.
cool: We believe you. | Subtle.

# show_medium
warm: Oh, that's a reasonable hand. | Interesting one to show.
gruff: With that? Really? | Huh. Okay.
nerdy: Curious choice to show. | That's closer than I thought.
friendly: Ooh, so-so! | Thanks for sharing!
nervous: I can't tell if that's good. | Huh.
showman: Neither fish nor fowl! | A modest hand, boldly shown!
quiet: Huh. | Okay.
cocky: You bet with that? | Meh.
oldtimer: I've won with less. | Hm.
cool: Okay. Why? | Interesting choice.

# adapt_bluffs_big
warm: You've fooled me with those big bets before. Not again, dear.
gruff: I'm onto you. Big bet, big bluff.
nerdy: Your big bets have been weak more often than not. Adjusting.
friendly: I've figured out those big bets of yours!
nervous: I think your big bets are bluffs. I think. I'm fairly sure.
showman: I've seen this movie before! The big bet is a big fib!
quiet: Big bets. Not always real.
cocky: Same trick with the big bet. I know that one.
oldtimer: You bet big when you've got little. I've been watching.
cool: I know what those big bets mean now.
any: I know what those big bets mean with you. | I'm not falling for those big bets anymore.

# adapt_always_stabs
warm: I check, and there you are with a bet. Every time.
gruff: I check, you bet. Every time. I'm done with it.
nerdy: You bet almost every time I check. I've counted.
friendly: I check, you bet! Like clockwork!
nervous: You always bet when I check. It's not just me, right?
showman: I check, you strike! I know the choreography now!
cocky: You can't help yourself when I check, can you?
oldtimer: You can't leave a check alone, can you?
cool: You really don't like letting a check go by.
any: You always bet when I check. | Every time I check, you bet. Funny.

# adapt_folds_to_pressure
warm: You do let go when I lean on you a little.
gruff: You fold when you're pushed. Good to know.
nerdy: You fold to bets more than you should. Noted.
friendly: I bet, you fold! We've got a system!
nervous: You fold when I bet. I didn't know I could do that to people.
showman: One good push and down you go!
cocky: You fold too much, you know.
oldtimer: A firm bet and you're gone. I'll remember.
cool: You don't like pressure, do you?
any: You fold a lot when I bet. | Let's see if you fold again next time.

# adapt_calls_everything
warm: No use fibbing to you. You always look.
gruff: Can't bluff you. Fine. I won't.
nerdy: You call almost everything. So I'll only bet the good ones.
friendly: You never fold! I love it!
nervous: You call everything. I'm never bluffing you. Ever.
showman: You've never met a bet you didn't like!
cocky: You call with anything. Thanks for that.
oldtimer: You pay to look every time. That's a habit.
cool: You don't fold. I'll plan around it.
any: You call everything, huh? | No point bluffing you.

# adapt_raise_means_monster
warm: When you raise, I know to tuck my feet in.
gruff: You raise, I'm gone.
nerdy: Your raises are nearly always real. I'll respect them.
friendly: You raised! Everybody run!
nervous: When you raise, I get a little scared. For good reason.
showman: The raise of doom! We know it well!
cocky: You only raise with the goods. Way too easy to read.
oldtimer: You raise, I fold. Simple.
cool: Your raises are honest. Noted.
any: When you raise, you have it. | You only raise with the good ones.

# adapt_tight_player
warm: You wait for the good ones. Very sensible.
gruff: You only play the good ones. I see it.
nerdy: You play very few hands. So I give you credit.
friendly: You're so picky! It's like dinner with my sister!
nervous: You hardly play anything. Now I'm scared when you do.
showman: The hunter waits! We see you waiting!
cocky: You're playing so tight I could set a clock by it.
oldtimer: You wait for a hand. Good. So do I.
cool: You're picky. I noticed.
any: You only play the good ones, huh? | You don't play much. When you do, I listen.

# adapt_big_means_strong
warm: When you bet big, you mean it. I've learned that.
gruff: You bet big, you've got it. Fine.
nerdy: Your big bets have been honest. I'll fold to them.
friendly: Your big bets are always real! You're too honest!
nervous: When you bet big I just close my eyes and fold.
cocky: Big bet means big hand with you. Easy.
oldtimer: You bet big, I believe you.
cool: Your big bets are real. That's useful.
any: When you bet big, you've got it.

# adapt_snap_is_weak
warm: You're quick when you don't like your cards, dear.
gruff: You act fast, you've got nothing. I see it.
nerdy: Your fast decisions are usually your weak ones. Careful.
friendly: You go so fast when you've got nothing!
nervous: You're fast when you're weak. I think I noticed something!
cocky: You snap it off when you're weak. Slow down.
oldtimer: Quick hands, weak cards.
cool: You're quick when you don't like your hand.
any: You're awfully quick when you've got nothing.

# rabbit_hit
warm: Oh, don't look. Oh, you looked. | That would have been lovely.
gruff: Ha! Serves you right for looking. | Ooh. That's gotta burn.
nerdy: You were still right to fold. Probably. | Those cards don't count. Try to remember that.
friendly: Ohhh no! It was right there! | I'm sorry! I'd be sick!
nervous: I could never look. See, this is why. | Oh no. Oh, that's awful.
showman: The one that got away! | A tragedy, right there on the table!
quiet: Ouch. | Unlucky.
cocky: Should've stayed in. | That's why I don't fold.
oldtimer: Never look back. | That's why I don't look.
cool: Well, now you know. | You did ask.
any: Yikes. Don't look at that too long. | Good thing those don't count.

# rabbit_pair
warm: Nothing to lose sleep over. | It's hard to say, isn't it?
gruff: Eh. Wasn't winning. | Forget it.
nerdy: Inconclusive. | That might have been enough. Might not.
friendly: Eh! Could've been worse! | Maybe! Who knows!
nervous: Is that good? I can't tell if that's good. | I'd still worry about it.
showman: A mystery for the ages! | We shall never know!
quiet: Hard to say. | Maybe.
cocky: Doubt it. | Not beating me with that.
oldtimer: Let it lie. | Wouldn't have been worth it.
cool: Meh. | Not exactly life-changing.
any: Probably not good enough anyway. | Coin flip at best.

# rabbit_miss
warm: There, now you can rest easy. | You did the right thing.
gruff: Nothing. Happy now? | See? Nothing.
nerdy: A correct fold, after the fact. | No help at all. Good.
friendly: Phew! Good fold! | Dodged that one!
nervous: Oh good. I was worried for you. | See, folding's nice.
showman: A barren board! You were wise! | Nothing! The fold of a master!
quiet: Good fold. | Nothing.
cocky: Told you. | Yeah, that was never coming.
oldtimer: Good fold. | Folding's never wrong when nothing comes.
cool: Nothing. You can sleep tonight. | Good fold, then.
any: Nothing there. Good fold. | Wouldn't have helped.

# rabbit_won
warm: You won it already, dear. Why worry? | Curiosity, hm?
gruff: You got the pot. What more do you want? | Who cares? You won.
nerdy: Doesn't change anything. You won. | I'd have looked too.
friendly: You won and you STILL want to look? | You already won! Enjoy it!
nervous: I'd rather not know. Even if I'd won. | You won! Don't jinx it!
showman: The victor wants an encore! | Already won, and still curious!
quiet: You won it anyway. | Okay.
cocky: You won. Take the money. | Doesn't matter now.
oldtimer: You've got the pot. Let the cards sleep. | Never look back, even when you win.
cool: You got the pot either way. | Satisfied?
any: Doesn't matter now. You got the pot. | You won it anyway.
`;
