// What players say after winning. Format and rules: see talk.js. Every line must be true whenever its event is.
export const WINS = `
# you_folded
warm: I'd have shown you, if you'd stayed. | Very sensible of you. | Thank you, that's kind. | You looked like you wanted to call. | <river> All that way, and then you let it go. | Don't fret over it. It's done.
gruff: Smart. | That's what I thought. | Good. Next. | <river> Came all that way to fold, huh? | Didn't want to see it? Fine. | Took you long enough.
nerdy: You needed the right price, and I didn't give it to you. | Folding there is fine. Probably. | I'd love to know what you folded. For research. | <river> The {street} is the expensive place to change your mind. | Noted: fold on the {street}. | I was curious which way you'd go.
friendly: Aw, I wanted company! | You sure? Last chance. Kidding, it's mine. | No hard feelings! | I'll never tell you what I had. Okay, maybe later. | <river> So close! You almost saw it. | You're too smart for me.
nervous: Oh thank goodness. | You folded? Okay. Okay, good. | I was not breathing. | Please don't ask what I had. | <river> That was the longest {street} of my life. | I thought for sure you'd call.
showman: And the crowd goes quiet! | You blinked! | The best seat in the house, and you left early. | Ahh, you'll always wonder. | <river> One act too soon, my friend. | A wise exit.
quiet: Thanks. | Okay. | Good fold. | Maybe. | Mm. | Next one.
cocky: Yeah, I wouldn't call that either. | You were thinking about it. I saw. | Pressure. Works every time. | <river> Couldn't pull the trigger, huh? | That's the fold I wanted. | You'll be thinking about that one later.
oldtimer: Folding's free. | Live to play the next one. | I've made that fold a thousand times. | <river> Costs nothing to quit on the {street}. Well, almost nothing. | No shame in it. | Good. I'm too old for long pots.
cool: Probably right. | You'll never know. | That's one way out. | <river> Right at the end, too. | I'd have done the same. Maybe. | Easy enough.
Dot: I taught school for thirty years. I know when someone's about to give up. | Full marks for knowing when to stop. | You raised your hand, then put it down again.
Rosa: In my restaurant you'd have to finish that. | You left food on the plate. | I'd have fed you either way.
Gus: On my site, you quit that early, you're sweeping floors. | You don't push me, I push you.
Walt: One less pipe to fix. | Good. I had a beer waiting.
Priya: My estimate was you'd fold. I'd put it at sixty percent. | I have a column for that.
Marty: I had a customer like you. Walked right off the lot. | You were this close to driving it home.
Bev: We'll discuss what you had at book club. | I hate when the last chapter's missing.
Lena: I bet and you folded. That's how it's supposed to go, right? | I had a whole speech ready if you called.
Eli: No further questions. | I'll take that as a settlement. | I had three arguments ready and didn't need one.
Ray: You could hear the cards sweating! | I tipped my hat and you ran.
Duke: Everybody's got a price. I found yours. | That's how you buy property.
Sol: Fair. | Understood.
Tomás: One more bet and they always fold.
Hank: The books balance either way. | I'd have folded sooner.
Keisha: Vitals steady. You folded at the right time. | I've seen worse decisions at 4 a.m.
Mei: Sorry. I'll take these. | Sorry. It was a fair price, I thought.

# you_folded_n
warm: That's {n} now, dear. I'm starting to feel guilty. | You've let me have {n} tonight. | I promise I do have a hand sometimes.
gruff: That's {n} times you've folded to me. | {N}. Keep going. | You gonna call one of these, or what?
nerdy: That's fold number {n} against me. It's a pattern now. | You've folded to me {times}. I should bet more.
friendly: That's {n} you've let me have! | {N} times! I should buy you a drink. | At this point I'm just taking them.
nervous: You keep folding to me. {N} times. Is it my face? | That's {n}. I'm not sure what I'm doing right.
showman: {N} times you've walked out on me tonight! | That's {n}! Somebody stop me! | The {nth} fold is the sweetest.
quiet: {N} now. | That's {n}. | Again.
cocky: {N} for {n}. You're going to have to stand up to me sometime. | That's the {nth} one. I'm not even trying. | I could do this blind.
oldtimer: {N} times. I'd start calling, myself. | That's the {nth} one you've given me.
cool: {N}. I'm keeping them coming. | You know you've folded to me {times}? | The {nth} one. Interesting habit.
Dot: {N} times. I'd send a note home.
Rosa: {N} plates sent back. Should I be insulted?
Gus: {N} times! I'm not that scary. | That's {n}. I'm building a house out of these.
Walt: That's {n}. This is better than overtime.
Priya: {N} data points. That's a trend line.
Marty: {N} times! I never had it this easy on the lot.
Bev: That's {n}! We need to work on your confidence.
Lena: You've folded to me {times}. I've never scared anyone before.
Eli: That's {n}. At some point you have to object.
Ray: {N}! I'm going to frame the {nth}!
Duke: That's {n} you've sold me, cheap.
Tomás: {N} folds. I'm living in your head.
Hank: {N} entries in that column now.
Keisha: {N} times. Should I be worried about you?
Mei: That's {n}. Now I do feel a little bad.

# beat_you
warm: I'm sorry, dear. Nice hand, though. | Oh, I do like it when it works out. | You made me nervous for a minute there. | <called> You were right to wonder. | <checked> We were both being careful, weren't we? | That one was close in my head.
gruff: Read 'em. | Told you. | <called> You paid to see it. There it is. | That's mine. | {Mine}. Good enough. | <checked> Shoulda bet it.
nerdy: {Mine}. That was about what I expected. | <called> Good price, wrong time. | <checked> I think I left some money out there. | I had you on something close. | The math was on my side, barely.
friendly: Ooh, sorry! Good hand! | {Mine}! Would you look at that! | <called> You had to see it. I respect that! | <checked> We could've just high-fived instead. | That was fun. For me.
nervous: Wait, I win? I win! | I really wasn't sure. | <called> When you called I thought I was dead. | <checked> I should've bet, shouldn't I? | {Mine}. Is that enough? It is!
showman: {Mine}! Feast your eyes! | <called> You paid for the ticket. Enjoy the show! | Read it and weep. Gently. | <checked> All that silence, and then this! | A pleasure doing business with you.
quiet: {Mine}. | Got there. | <called> Good call. Wrong hand. | Thanks. | Close.
cocky: {Mine}. Obviously. | <called> Thanks for paying me off. | I knew I had you. | <checked> You could've bluffed me off that. You didn't. | Was there ever any doubt?
oldtimer: {Mine}. That'll do. | <called> Curiosity costs money. | Still works. | <checked> Quiet pots are my favorite. | Cards don't care how old you are.
cool: {Mine}. Sorry. | <called> I'd have called too. | That one held. | <checked> Neither of us liked that board. | Not the prettiest, but mine.
Dot: {Mine}. Show your work next time. | Let's call that a teachable moment. | I was humming. You should've heard it.
Rosa: {Mine}. Served hot. | Somebody has to pay the kitchen. | I'll remember this one fondly.
Gus: Solid as concrete. | <called> You wanna look under my truck too? | That's how you build a hand.
Walt: {Mine}. Tight as a drum. | First one's on you, then. | That's a leak you got there.
Priya: {Mine} versus what you had. I like my side of that. | I'll log that as correct.
Marty: {Mine}, low mileage, one owner. | I only called to see. Turned out nice!
Bev: And that's the end of that story! | I do love a happy ending. Mine, anyway.
Lena: {Mine}. My professor would be so proud. Of the wrong thing. | I checked my cards four times. They were still good.
Eli: {Mine}. I rest my case. | The evidence was on my side. | I nearly talked myself out of that.
Ray: {Mine}, baby! The hat brought it home! | Lady Luck owed me that one.
Duke: {Mine}. Location, location, location. | I'll have that one gift-wrapped.
Sol: {Mine}. Okay. | It held.
Tomás: {Mine}. Standard. | Clip that.
Hank: {Mine}. Entered in the ledger. | Worth the wait.
Keisha: {Mine}. You'll feel better in the morning. | That might sting a little.
Mei: Sorry. {Mine}. | Sorry about that. Really. | I do feel bad. A little.

# beat_you_big
warm: Oh my, that was a lot. Are you all right? | That was a big one. I'm a little shaky. | I didn't mean to take quite so much.
gruff: {Amt}. That's a day's pay. | Now THAT'S a pot. | That one's gonna hurt tomorrow.
nerdy: {Amt} on one hand. My whole graph just moved. | One hand can move everything. | One hand, {amt}. Variance is something.
friendly: {Amt}! I'm buying snacks for everyone! | Sorry, sorry, that was a big one! | Wow. My heart. Give me a second.
nervous: {Amt}? That's... that's mine? | My hands are shaking. Look at them. | I think I need to sit down. I am sitting down.
showman: {Amt}! They'll be singing about that one! | THAT is why I get out of bed! | Somebody get a photographer!
quiet: Big one. | {Amt}. Wow. | Phew.
cocky: {Amt}. Thanks for the donation. | That's how you play a big one. | You felt that, right?
oldtimer: {Amt}. Haven't dragged one like that in a while. | That's a pot you remember. | Two of those a year and I'm happy.
cool: {Amt}. I'll try not to look pleased. | That was a lot of chips for one hand. | Well. That changes things.
Dot: {Amt}. I could buy a lot of chalk with that.
Rosa: {Amt}. That's a busy Saturday in my kitchen.
Gus: {Amt}! Pour the concrete!
Walt: {Amt}. That's two water heaters.
Priya: {Amt}. I'd like to leave now, statistically speaking.
Marty: {Amt}! I used to get less for a sedan!
Bev: {Amt}! Wait till I tell the book club!
Lena: {Amt}. That's groceries. That's a lot of groceries.
Eli: {Amt}. I'd have settled for half. | I was already drafting my apology to myself.
Ray: {Amt}! I can smell the ocean from here!
Duke: {Amt}. The watch says it's time to celebrate.
Sol: {Amt}. Good hand for me.
Tomás: {Amt}. Somebody put that on a highlight reel.
Hank: {Amt}. I may have to update the spreadsheet in ink.
Keisha: {Amt}. That's a double shift.
Mei: I'm so sorry. {Amt}. Wow.

# caught_you
warm: {Yours}? Oh, you rascal. | I had a feeling about that one. | You told that story very nicely. I just didn't believe it.
gruff: {Yours}! I knew it! | Don't try that with me. | You bet like you were nervous.
nerdy: {Yours}. The story didn't add up. | Your bets didn't match a real hand. | Bluff detected. I'm a little proud of that.
friendly: {Yours}! Ha! You almost had me! | Ooh, caught you with your hand in the cookie jar! | That was brave. I like it.
nervous: You were bluffing? I was RIGHT? | {Yours}. Oh wow. I almost folded. | I've never caught anyone before.
showman: {Yours}! The mask comes off! | I saw right through you! | Nice performance. Two stars.
quiet: Thought so. | {Yours}. Hm. | Didn't buy it.
cocky: {Yours}? You can't run that on me. | Never in doubt. I snapped that in my head. | Pick a better spot next time.
oldtimer: {Yours}. I've seen that movie. | I was bluffing like that before you were born. | Something smelled off.
cool: {Yours}. Bold. | Nice try. Really. | I didn't quite believe you.
Dot: I can always tell who didn't do the homework.
Rosa: I know when someone's lying about the fish.
Gus: You tried to push ME? With {yours}?
Walt: I can hear a leak through a wall. I heard that one.
Priya: {Yours}. Your sizing gave it away, I think.
Marty: Friend, I sold used cars. You can't kid a kidder.
Bev: An unreliable narrator! My favorite kind.
Lena: I called with my heart going a hundred miles an hour. | {Yours}! I get to keep this feeling forever.
Eli: Objection sustained. | The witness was not credible.
Ray: You can't hustle an old hustler!
Duke: I've heard better pitches. Not many, but a few.
Sol: Wasn't sure. Glad I looked.
Tomás: {Yours}. I invented that bluff.
Hank: The numbers didn't reconcile.
Keisha: I ask people how much they drink for a living. I know a fib.
Mei: Sorry. It just didn't quite add up.

# lucky_vs_you
warm: Oh, I'm sorry. That {river} was a gift. | You had me beat. I know it. | I don't deserve that one, dear.
gruff: I'll take it. Don't care how. | Yeah, yeah. I got lucky. | That {river}! Come on!
nerdy: I was behind until the {river}. I'm aware. | You played it fine. The deck didn't cooperate. | That comes in less often than I'd like to admit.
friendly: Oh no, I got so lucky! I'm sorry! | The {river}! I can't believe it! | You should be mad at me. I'd be mad at me.
nervous: I'm so sorry. I didn't even know I needed that. | The {river} saved me. I feel terrible. Sort of. | Is it bad manners to be happy right now?
showman: THE {river}! I never lost faith! | From the jaws of defeat! | Ohhh, the river loves me!
quiet: Lucky. | Sorry. The {river}. | You had it.
cocky: Skill. All skill. Okay, the {river} helped. | I had a feeling about that {river}. | Sometimes you run good.
oldtimer: I owed the devil one for that {river}. | You had me. That's poker. | Better lucky than good.
cool: You were ahead. Sorry about the {river}. | That was not deserved. | Yeah. That's a rough one for you.
Dot: The {river} was extra credit. I didn't earn it.
Rosa: A {river} from heaven. I'll light a candle.
Gus: One nail left and it was the right one.
Walt: The {river}! I was one turn from flooding the basement.
Priya: I needed help and got it. Your play was better.
Marty: Sold it at closing time! The {river}!
Bev: What a twist ending! I'm sorry!
Lena: I was losing? The whole time? Oh no.
Eli: Reversed on appeal. I'm as surprised as you are.
Ray: The {river}! Did you hear me whistle for it?
Duke: The {river}. Money finds money, my friend.
Sol: You were ahead. Sorry.
Tomás: The {river}, yep. Run good, play good.
Hank: A clerical error in my favor.
Keisha: That was flatlining until the {river}.
Mei: Oh, sorry. Truly. You had that won.

# close_vs_you
warm: My, that was close. | We were nearly twins there. | Just by a whisker.
gruff: By a hair. Still counts. | Close don't pay.
nerdy: We basically had the same hand. Mine was slightly more so. | That was a margin of one card.
friendly: Ooh, so close! | We should've split it and gone for tacos.
nervous: That was so close I feel sick. | I thought we'd tied!
showman: By a nose! | A photo finish!
quiet: Close one. | Just barely.
cocky: Small edges, baby. | Close only counts in horseshoes.
oldtimer: An inch is a mile in this game. | Won by a whisker. I'll take whiskers.
cool: Barely. | That could've gone either way.
Dot: We both passed. I just had better penmanship.
Walt: Quarter-inch clearance. That'll do.
Priya: Same kind of hand, better details.
Marty: Same car, mine had the leather seats!
Eli: It came down to a technicality. I love technicalities.
Ray: Two horses, one nose!
Hank: Off by a rounding error.
Keisha: That was within the margin of error.
Mei: Sorry. That was nearly yours.

# beat_you_n
warm: That's {n} off you tonight. I'm almost embarrassed. | Goodness, {times} now. Let me get you a coffee.
gruff: That's {n}. You sure you wanna keep doing this? | {N} times tonight. Just sayin'.
nerdy: I've beaten you at showdown {times} tonight. Small sample, but I like it. | {N} showdowns my way. It'll even out. Eventually.
friendly: That's {n}! I swear I'm not picking on you! | {N} times! You must be sick of me.
nervous: I've beaten you {times}. I keep waiting for it to stop. | That's {n}. Please don't be mad.
showman: {N}! I've got your number tonight! | The {nth} verse, same as the first!
quiet: {N} tonight. | Still running good.
cocky: {N} and counting. | That's the {nth}. You might want to pick on someone else.
oldtimer: {N} times tonight. Some nights go that way. | That's the {nth}. I'd steer around me.
cool: {N} tonight. It's not personal. | That's {n} of those. I'm a little surprised too.
Rosa: {N} times! Next dinner is on me.
Gus: {N}! You keep walking into the same beam!
Bev: {N} times! You're my favorite customer.
Eli: {N} rulings in a row in my favor. I'm suspicious.
Ray: {N}! Want to borrow the hat?
Duke: That's {n}. I should put you on payroll.
Keisha: {N} times. You're going to need a chart.
Mei: That's {n}. Sorry, sorry, sorry.

# busted_you
warm: Oh, I hate that it was me. | It was lovely playing with you, dear.
gruff: Tough one. You played it. | Shake my hand. Good fight.
nerdy: Good game. It doesn't always go to the right person. | One hand decided it. Cruel format.
friendly: Aw, no! Who am I going to talk to now? | Good game! I mean it.
nervous: I knocked you out? I'm so sorry. | Oh no. Are you okay?
showman: A worthy opponent falls! | Take a bow. You earned it.
quiet: Good game. | Sorry. Well played.
cocky: Had to happen eventually. | Good run. Come back for more.
oldtimer: Happens to all of us. | You'll get your turn.
cool: Good game. Seriously. | That's a hard way to go.
Dot: Class dismissed. You did well.
Gus: You went down swinging. I respect that.
Eli: I'm sorry. Truly. I'd appeal if I were you.
Ray: It's a cruel game and I love it!
Duke: My door's always open. Bring your wallet.
Mei: Sorry. I really am.

# foe_folded
warm: Thank you, {foe}. | {Foe}, you're being too polite.
gruff: Yeah, get out of there, {foe}. | Smart, {foe}.
nerdy: {Foe} needed a better price. | I thought {foe} might let that go.
friendly: {Foe}! Come on, play with me! | Thanks, {foe}!
nervous: {Foe} folded? Good. Good. | Thank you, {foe}. I was sweating.
showman: {Foe} heads for the exit! | Too hot for you, {foe}?
quiet: Thanks, {foe}. | Okay.
cocky: {Foe} wants no part of me. | Knew you'd fold, {foe}.
oldtimer: Good lay-down, {foe}. | {Foe} knows when to quit.
cool: Probably right, {foe}. | Next time, {foe}.
Dot: Good judgment, {foe}.
Rosa: {Foe}, you didn't even taste it!
Gus: Not today, {foe}.
Marty: {Foe} walked off the lot!
Bev: {Foe}, I was hoping you'd stay for the ending.
Eli: {Foe} declines to proceed.
Ray: Fold and live, {foe}!
Duke: Pleasure, {foe}.
Tomás: {Foe}, that's a fold every time.
Hank: Wise, {foe}.
Keisha: {Foe}, good call. Good fold, I mean.
Mei: Sorry, {foe}.

# beat_foe
warm: Sorry, {foe}. You played that nicely. | {Foe}, that was sporting of you.
gruff: {Mine}, {foe}. Pay up. | Not this time, {foe}.
nerdy: {Mine} gets there. Good hand, {foe}. | {Foe}, I think we both played that fine.
friendly: Sorry, {foe}! Still friends? | {Mine}! Good one, {foe}!
nervous: I beat {foe}? Really? | {Mine}. Sorry, {foe}. Not that sorry.
showman: {Mine}! Tell your friends, {foe}! | {Foe}, you've been a wonderful audience!
quiet: {Mine}. | Good hand, {foe}.
cocky: {Foe}, you can't beat me with that. | {Mine}. Too easy, {foe}.
oldtimer: {Mine}, {foe}. Old-fashioned, but it works. | Been a while since I got you, {foe}.
cool: {Mine}. Nothing personal, {foe}. | Close enough, {foe}.
Dot: {Foe}, see me after class.
Rosa: {Foe}, your bill.
Gus: {Foe}! That's how it's done!
Walt: {Mine}. You're buying, {foe}.
Priya: {Foe} was a step behind there.
Marty: {Foe}, I'd have sold you that hand for less!
Bev: {Foe}, we'll laugh about this later.
Lena: Sorry, {foe}. I can't believe that worked.
Eli: {Foe}, I believe that's judgment for me.
Ray: {Foe}! The hat wins again!
Duke: {Foe}, put it on my tab. Wait, it's yours.
Sol: Thanks, {foe}.
Tomás: {Foe}, I had you the whole way.
Hank: {Foe} owes the estate.
Keisha: {Foe}, walk it off.
Mei: Sorry, {foe}. It's just chips.

# beat_foe_big
warm: {Foe}, that was a big one. I'm sorry. | Oh, {foe}. Let me get you something to drink.
gruff: {Amt}, {foe}! Stack it up! | Big one. Sorry, {foe}. Not really.
nerdy: {Amt}. {Foe} and I won't forget that hand. | That pot swings the whole table.
friendly: {Foe}! {Amt}! I feel awful! I feel great! | Hug it out, {foe}?
nervous: {Amt}? {Foe}, are you mad at me? | That was way bigger than I meant it to be.
showman: {Amt}! {Foe}, you gave the people a show! | Drinks are on {foe}!
quiet: Big pot. | Sorry, {foe}.
cocky: {Amt} from {foe}. I'll take it. | {Foe}, that's the cost of playing with me.
oldtimer: {Amt}. {Foe}, that's an expensive lesson. | Seen men leave town over less.
cool: {Amt}. Hang in there, {foe}. | That one had some weight to it.
Gus: {Foe}, I just took your truck!
Walt: {Amt}, {foe}! That's the boat payment!
Marty: {Foe}, that's a down payment!
Bev: {Foe}, I'm bringing you banana bread.
Eli: {Foe}, I suggest we settle out of court next time.
Ray: {Amt}! {Foe}, I'll send a postcard!
Duke: {Foe}, I've lost more than that in a couch.
Tomás: {Amt}. {Foe} just funded my week.
Keisha: {Foe}, breathe.
Mei: Sorry, {foe}. That was a lot.

# lucky_vs_foe
warm: {Foe}, I'm so sorry. That {river}! | I stole that from {foe}, fair and square.
gruff: The {river}! Ha! Tough luck, {foe}. | Sorry, {foe}. Not giving it back.
nerdy: {Foe} was ahead until the {river}. Just so we all know. | That was the good kind of variance. For me.
friendly: {Foe}! I got so lucky! | Don't look at me like that, {foe}!
nervous: {Foe}, I didn't mean to! | The {river}. Oh, {foe}, I'm sorry.
showman: The {river}! {Foe}, did you SEE that? | Snatched from {foe} at the buzzer!
quiet: Lucky one. | Sorry, {foe}.
cocky: {Foe} was ahead? Not where it counts. | The {river}. Never in doubt.
oldtimer: {Foe}, you had me dead. | The {river}. I've been on the other end of that.
cool: {Foe} deserved that one. | Sorry, {foe}. That {river} was cruel.
Dot: {Foe}, life isn't fair. Neither was that {river}.
Walt: {Foe}! The pipe held!
Marty: {Foe}, the {river} was not in the brochure!
Eli: {Foe} had the better case. I had the {river}.
Ray: {Foe}, I told that {river} to come and it CAME!
Duke: {Foe}, I'd apologize, but the watch won't let me.
Keisha: {Foe}, that was malpractice. By the deck.
Mei: Oh no. {Foe}, sorry. Really.

# busted_foe
warm: {Foe}, it won't be the same without you. | Oh, {foe}. Take some food home.
gruff: So long, {foe}. | Good fight, {foe}.
nerdy: That's {foe} out. Well played up to there. | {Foe}, that was close to a coin flip in my head.
friendly: {Foe}! Come back soon! | Aw, {foe}, stay and watch?
nervous: I knocked {foe} out. I feel like a monster. | Sorry, {foe}. I didn't want it to be me.
showman: {Foe} leaves the stage! Give them a hand! | Farewell, {foe}!
quiet: Good game, {foe}. | Take care, {foe}.
cocky: Bye, {foe}. | {Foe}, you lasted longer than I thought.
oldtimer: Safe home, {foe}. | {Foe}, you'll get them next time.
cool: Good game, {foe}. | That's {foe}. Drive safe.
Dot: {Foe}, you're excused.
Rosa: {Foe}, take a plate with you.
Gus: Clock out, {foe}.
Marty: {Foe}, I'll give you a ride if you need one.
Eli: {Foe}, it's been an honor. No hard feelings?
Ray: {Foe}! Leave your chips, take your pride!
Duke: {Foe}, lovely doing business.
Hank: {Foe}'s account is closed.

# monster
warm: {Mine}! I was trying so hard not to smile. | I've never been so happy to see a card.
gruff: {Mine}. Beat that. | {Mine}! Built like a brick house.
nerdy: {Mine}. That's rare enough to write down. | You don't see {mine} every night. I checked.
friendly: {Mine}! Look! Look at it! | Can I keep the cards? As a souvenir?
nervous: {Mine}. I counted three times. | I was shaking because it was GOOD for once.
showman: {Mine}! Frame it! Hang it in the Louvre! | {Mine}! They'll want my autograph!
quiet: {Mine}. Nice. | Good one.
cocky: {Mine}. You're welcome for the view. | {Mine}. Just normal stuff.
oldtimer: {Mine}. Been a long time, old friend. | {Mine}. I remember the last one I had. Barely.
cool: {Mine}. So that happened. | {Mine}. I did try to look bored.
Dot: {Mine}. Gold star for me.
Rosa: {Mine}! The whole menu!
Gus: {Mine}! Permit approved!
Walt: {Mine}. Beer tastes better already.
Priya: {Mine}. I've been waiting to say that out loud.
Marty: {Mine}, fully loaded!
Bev: {Mine}! Best chapter yet!
Lena: {Mine}! I've only read about those!
Eli: {Mine}. I'd like that entered into the record.
Ray: {Mine}! I felt it in the hat!
Duke: {Mine}. Penthouse view.
Tomás: {Mine}. Screenshot that.
Hank: {Mine}. I'd nearly given up.
Keisha: {Mine}. My pulse is up and it's never up.
Mei: {Mine}. Sorry. There was nothing anyone could do.

# won_cheap
warm: {Mine}! Can you believe that was enough? | Well, I never. {Mine}.
gruff: {Mine}. And it's GOOD. | That's embarrassing for everybody.
nerdy: {Mine} wins. Nobody had anything. Fascinating. | {Mine}, and it held. Nobody tell my spreadsheet.
friendly: {Mine}! Ha! We all had nothing! | I won with THAT?
nervous: {Mine} wins? That's allowed? | I was about to apologize for my hand.
showman: {Mine}! The smallest gun in the West! | I stole that with a water pistol!
quiet: {Mine}. Huh. | That's enough?
cocky: {Mine}. I don't need cards. | Won with nothing. Story of my life.
oldtimer: {Mine}. Won a car with less once. | Ugly, but the chips are pretty.
cool: {Mine}. Let's never speak of it. | {Mine}. Wow, okay.
Dot: {Mine}. Grading on a curve, apparently.
Gus: {Mine}! What were YOU all holding?
Walt: {Mine}. Held together with tape.
Marty: {Mine}, as is, no warranty!
Bev: {Mine}! The plot was thin, but it worked.
Eli: {Mine}. A weak case, narrowly upheld.
Ray: {Mine}! Courage over cards!
Keisha: {Mine}. Minimal intervention required.
Mei: {Mine}. I'm a little embarrassed.

# aces_held
warm: They finally behaved themselves. | My two favorite gentlemen.
gruff: Aces. And they held. About time. | Don't bet into that.
nerdy: Aces, about once every 221 hands. I'd like more. | They held. They're supposed to, but still.
friendly: Pocket aces! I could kiss them! | They held! They held!
nervous: I had aces and I was still scared. | I didn't breathe once that whole hand.
showman: The two most beautiful cards in the world! | Bullets! Both barrels!
quiet: Aces held. | Finally.
cocky: Aces. Just how I ordered them. | Yeah, I had those.
oldtimer: Aces. Worth the wait. | That's the pair I've been saying prayers for.
cool: Aces held up. Imagine that. | I tried not to look at them too much.
Dot: Two perfect scores, side by side.
Eli: I have never been so afraid of two good cards.
Hank: That's them. That's what I wait for. | Aces. Now I can go home happy. I won't, though.
Walt: Aces, and nobody broke 'em!
Priya: Aces held. The universe is briefly working as documented.
Duke: Aces. The waterfront property.
Mei: Sorry. I had the aces.

# crowd
warm: Thank you, everyone. That was generous. | All of you! You shouldn't have.
gruff: Everybody in, and it's mine. | {N} of you paid for that. Thanks.
nerdy: {N} people paid into that one. Lovely. | Multi-way pot. Nice return on that.
friendly: Nice of you all! | Everybody chipped in! | It's like a group present!
nervous: All of you were in? I didn't even notice. | That's everybody's chips. Oh wow.
showman: A full house, and they all paid admission! | Thank you, thank you, you've all been wonderful!
quiet: Lots of chips. | Thanks, all.
cocky: {N} of you, and nobody could stop me. | Form a line, everybody.
oldtimer: Now that's a pot. Everyone had a hand in it. | Takes a village.
cool: Thanks, everyone. | That was a crowded one.
Dot: Excellent participation, class.
Rosa: Table for {n}, and everybody left a tip!
Bev: I love it when everyone joins in!
Marty: Volume sales! That's where the money is!
Eli: A class action, and I'm the only winner.
Ray: The whole room bet against me! The whole ROOM!
Duke: I do enjoy other people's investments.
Mei: Sorry, everybody.

# drought
warm: Oh! I'd almost forgotten what that feels like. | {N} hands since my last one. I counted.
gruff: FINALLY. | {N} hands. {N} hands I waited for that.
nerdy: First pot in {n} hands. The graph thanks you. | That ends a run of {n} hands with nothing.
friendly: I'm alive! I won one! | {N} hands! I was about to start knitting.
nervous: I won! I thought I'd forgotten how. | I'd given up on winning one.
showman: The drought is OVER! | {N} hands in the desert, and look! Water!
quiet: Finally. | Been a while.
cocky: I was just letting you all warm up. | Back. Did you miss me?
oldtimer: Patience. {N} hands of it. | Told you. You wait long enough...
cool: There it is. Only took {n} hands. | I do still play, it turns out.
Dot: Good things come to those who sit quietly.
Gus: {N} hands of garbage, then that. Deal me another one.
Walt: Pipes are finally clear.
Marty: First sale in {n} hands! Ring the bell!
Bev: {N} hands! I nearly finished my book.
Eli: {N} hands of reading. Finally something to file.
Ray: {N} hands! I was about to fire the hat!
Duke: {N} hands without a pot. I nearly checked my email.
Hank: {N} hands. That's nothing. That's a warm-up.
Keisha: {N} hands. I've had shorter shifts.

# my_streak
warm: {N} in a row! I don't know what's come over me. | Somebody stop me, please. Not really.
gruff: {N} straight. Who's next? | {N} in a row. I'm rolling.
nerdy: {N} in a row. That's mostly luck, but I won't argue. | {N} straight. I'd expect this to stop. Please don't.
friendly: {N} in a row! Somebody touch my sleeve! | I'm on fire! {N}!
nervous: {N} in a row? Something bad is coming. | I've won {n} straight. I'm scared to move.
showman: {N} in a row! Call the fire department! | {N} straight! I'm unstoppable!
quiet: {N} straight. | Good run.
cocky: {N} in a row. It's getting boring. | {N} straight. Anybody want a lesson?
oldtimer: {N} in a row. Don't change your chair. | Ride it while it lasts. That's {n}.
cool: {N} in a row. I should buy a ticket. | {N}. I'm not going to say anything about it.
Dot: {N} in a row. Somebody's getting the honor roll.
Rosa: {N} in a row! The kitchen is hot!
Gus: {N}! Don't stand in front of this truck!
Walt: {N} in a row. Nobody touch the thermostat.
Marty: {N} in a row! I'm salesman of the month!
Bev: {N} in a row! I can't put it down!
Lena: {N} in a row. I think I broke something.
Eli: {N} in a row. I keep waiting for the catch.
Ray: {N} in a ROW! Nobody touch the hat!
Duke: {N} straight. I should run for office.
Tomás: {N} straight. I'm built different.
Hank: {N} in a row. That's a year's worth for me.
Keisha: {N} in a row. Somebody check my temperature.
Mei: {N} in a row. I'm sorry. I'll stop soon.

# comeback
warm: I'm not finished yet, it seems. | Well! I thought that was goodnight for me.
gruff: Not dead yet. | You'll have to do better than that.
nerdy: Back from the edge. That was nearly it. | That hand was the difference between playing and watching.
friendly: I live! | I was already putting my coat on!
nervous: I really thought I was done. | Oh. Oh, I'm still here.
showman: Rumors of my demise! | Back from the dead, ladies and gents!
quiet: Still here. | Close call.
cocky: You should've finished me when you could. | Give me a chip and a chair.
oldtimer: Chip and a chair. That's all you need. | I've come back from worse.
cool: Not yet, apparently. | Okay. I can work with that.
Dot: A late assignment, but I turned it in.
Gus: You left one wall standing. Big mistake.
Walt: Patched it. She'll hold.
Marty: Never count out the closer!
Eli: Stay of execution granted.
Ray: Nine lives, baby! That's one!
Duke: They said the same about me in '08.
Hank: Solvent again.
Keisha: We have a pulse.

# showed_you_bluff
warm: I couldn't resist. I had nothing, dear. | Forgive me. I just had to show somebody.
gruff: Air. Pure air. | Nothing. You folded to nothing.
nerdy: {Mine}. I wanted you to have the data. | For the record, that was a bluff.
friendly: Ha! I had nothing! I'm so sorry! | I can't keep a secret. {Mine}!
nervous: I bluffed! I actually did it! | I have to show you or I'll burst.
showman: Behold! Nothing! | {Mine}! You folded to THIS!
quiet: Nothing. | Bluff.
cocky: {Mine}. Sleep well. | Look at it. Look what you folded to.
oldtimer: Every now and then. | {Mine}. Keeps you guessing.
cool: {Mine}. Thought you should know. | I had nothing. Just being honest. Finally.
Dot: You should always check the teacher's work.
Gus: You blinked! I had squat!
Priya: {Mine}. Adjust accordingly.
Marty: No engine in it! You bought the paint job!
Bev: Plot twist!
Lena: I had nothing. I've never felt so powerful.
Eli: In the interest of full disclosure.
Ray: Nothing up my sleeve! Nothing in my hand, either!
Duke: I sold you a swamp, my friend.
Tomás: {Mine}. Put some respect on it.
Mei: Sorry. That was a bluff. I felt bad.

# showed_bluff
warm: {Foe}, I'm sorry. I had nothing at all. | I do apologize, {foe}.
gruff: Nothing, {foe}! | Look at that, {foe}. Garbage.
nerdy: {Mine}. {Foe}, that one's on the house. | A bluff, {foe}. They do happen.
friendly: {Foe}! I had nothing! | Don't hate me, {foe}!
nervous: {Foe}, I bluffed you. I'm sorry. I'm not sorry. | I had nothing, {foe}! My hands are sweating!
showman: {Foe}! You've been had! | {Mine}, {foe}! Ha-HA!
quiet: Bluff, {foe}. | Nothing.
cocky: {Foe}, look what you folded to. | {Mine}. Gotcha, {foe}.
oldtimer: Got you, {foe}. | One for the old days, {foe}.
cool: {Mine}. Sorry, {foe}. | {Foe}, you were probably good there.
Marty: {Foe}, I sold you an empty box!
Ray: {Foe}! The oldest trick in the book!
Duke: {Foe}, never buy without an inspection.
Eli: {Foe}, I withdraw my statement.

# my_seven_deuce
warm: Seven-deuce! Isn't that naughty of me? | I believe you all owe me a little something.
gruff: Seven-deuce. Pay up. | The worst hand there is, and it's mine.
nerdy: Seven-deuce. The bounty makes it correct. Nearly. | Worst starting hand in poker. Pay me.
friendly: Seven-deuce, baby! Pay up! | I did it! I did the seven-deuce!
nervous: Wait, does that count? It counts! | I won with seven-deuce. I'm a criminal.
showman: THE HAMMER! | Seven-deuce! Bow your heads and open your wallets!
quiet: Seven-deuce. | Bounty, please.
cocky: Seven-deuce. I can win with anything. | Yeah, that's a seven and a two. Pay me.
oldtimer: Seven-deuce. Don't tell my mother. | Worst hand in the deck. Still paid.
cool: Seven-deuce. I know. I know. | Bounty time. Sorry.
Dot: Seven-deuce. I'd never let my students do that.
Rosa: Seven-deuce! The chef's special!
Walt: Seven-deuce! Round's on you lot!
Marty: I sold you all a seven-deuce!
Bev: Seven-deuce! Scandalous!
Lena: I played seven-deuce on purpose. Who am I?
Eli: Seven-deuce. I believe the house rules are quite clear.
Ray: SEVEN-DEUCE! My lucky hand! I TOLD you! | My baby! My beautiful seven-deuce!
Duke: Seven-deuce. I collect distressed assets.
Tomás: Seven-deuce for the bounty. Too clean.
Hank: Seven-deuce. I'd like it known I'm ashamed.
Keisha: Seven-deuce. Please remit payment.

# split_you
warm: Oh, we'll share. How nice. | Half for you, half for me.
gruff: Split. All that for nothing. | Great. We're even. Wonderful.
nerdy: Identical hands. All that work for nothing. | A tie. Statistically annoying.
friendly: We're twins! | Split it! Everybody wins! Sort of.
nervous: A tie? I'll take a tie. | Oh good. Nobody has to feel bad.
showman: A draw! The duel continues! | Great minds, same cards!
quiet: Split. | Even.
cocky: You got lucky I couldn't lose you. | Half? I wanted all of it.
oldtimer: Kissing your sister, we used to call that. | Split it and deal.
cool: Split. Sure. | Same hand. Cute.
Dot: You two-timed my test. Same answers.
Rosa: We'll split the check.
Marty: Let's call it a trade-in!
Eli: A hung jury.
Ray: Two gunslingers, no winner!
Hank: It nets to zero.
Mei: Oh good. Nobody has to be sorry.

# split_foe
warm: {Foe} and I will share. | Fair's fair, {foe}.
gruff: Split with {foe}. Figures. | All that for half.
nerdy: Same hand as {foe}. Moving on. | {Foe} and I just traded chips for no reason.
friendly: Halvsies, {foe}! | {Foe}, we match!
nervous: A tie with {foe}. I can live with that. | Phew. Split.
showman: {Foe}, we share the spotlight! | A tie! Boo!
quiet: Split. | Even, {foe}.
cocky: {Foe} got away with one. | I'll get the other half later, {foe}.
oldtimer: Split it, {foe}. | No harm done, {foe}.
cool: Split with {foe}. Thrilling. | Half is half.
Eli: {Foe}, a fair settlement.
Duke: {Foe}, call it a joint venture.
`;
