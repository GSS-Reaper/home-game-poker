// What players say after losing or letting a hand go. Format and rules: see talk.js.
export const LOSSES = `
# folded_to_you
warm: All yours, dear. | You seem very sure of yourself. | I'll let you have that one. | <river> I wanted to see it. I did. | You'd tell me if you were fibbing, wouldn't you? | I'll be good and wait.
gruff: Fine. Take it. | You better have had it. | Next time I'm looking. | <river> Hate folding there. Hate it. | Yeah, yeah. Yours. | Don't get used to it.
nerdy: I can't justify that call. Yet. | I'm about sixty-forty that you had it. | <river> Folding the {street} like that costs me if you're bluffing. | I'll need more evidence. | That's a close one. I'll think about it later. | Good sizing.
friendly: You win this one! | I'm too chicken! | Oh, I wanted to call so bad. | <river> I'm going to lie awake over that {street}. | Was I good? Don't tell me. Tell me! | Okay, okay, I'm out.
nervous: I think that was right. Was that right? | I'm folding and I already regret it. | <river> I got all the way there and lost my nerve. | Please say you had it. | Too rich for me.
showman: I yield the stage! | You live to tell the tale! | Ohh, you're good. Or you're lying. Or both! | <river> Curses! Right at the end! | Another time, another river! | The great ones know when to bow.
quiet: Yours. | Okay. | Can't call. | Maybe later. | <river> Hm. The {street}. | Go ahead.
cocky: I'll let you have one. | You got me off it. This time. | I'm just setting you up for later. | <river> You're lucky I'm feeling polite. | If you had nothing, respect. | Yeah, nah.
oldtimer: No hand's worth that. | I'll wait for a better one. | Your pot. | <river> I've paid off enough {street} bets in my life. | I've folded better than that. | Plenty of cards left in the deck.
cool: I'll believe you. For now. | Yours. | Not worth it. | <river> I almost called. You'll never know how close. | Filed away. | I can wait.
Dot: I'd like to see your homework on that one. | I'm watching you over these glasses.
Rosa: I'll remember this one. I remember everything. | You bet like someone who hasn't seen the bill yet.
Gus: I fold once. ONCE. | You're pushing it.
Walt: Not paying that invoice. | I know an overcharge when I see one.
Priya: Something about that bet bothers me. I'll work out what. | Storing that one.
Marty: I don't fold often. Feel special. | Walked away from the table. First rule of buying.
Bev: I hate not knowing the ending! | Ugh, spoilers, please.
Lena: I had something, too. Not enough something. | I'm getting better at folding. Is that good?
Eli: I'm advised not to continue. By me. | I'll reserve my rights.
Ray: The hat said fold. I don't argue with the hat. | You're lucky I've got reservations at eight.
Duke: Too much for that lot. | I know when a price is inflated.
Sol: Believe you. | Good bet.
Tomás: I had you beat and I folded. Probably. | Fine, print it.
Hank: I can wait. I'm very good at it. | That wasn't the one I'm waiting for.
Keisha: I'm picking my battles. | Not the hill I'm dying on.
Mei: That's fine. I'll get it back. Sorry, did I say that out loud? | You have it. Or you don't. Yours either way.

# folded_to_you_n
warm: That's {n} I've given you, dear. I do notice. | {N} times now. You're either lucky or naughty.
gruff: That's {n}. I'm done folding to you. | {N} times. Keep it up and see what happens.
nerdy: That's the {nth} time. You can't have it every time. I checked the math. | {N} folds to you. My next one will be a call.
friendly: {N} times! You're a bully and I love it. | That's {n}! I need to grow a spine!
nervous: That's {n} times I've folded to you. You're in my head. | {N}. I keep telling myself you have it.
showman: {N} times I've bent the knee! No more! | That's {n}! The worm will turn!
quiet: {N} now. Noticed. | That's {n}.
cocky: {N}. Enjoy it. The next one's getting called. | That's {n} you've stolen. I'm keeping a list.
oldtimer: {N} times. Nobody's that lucky. | That's the {nth}. I've got a long memory.
cool: {N}. I'm starting to wonder about you. | That's {n}. You know I'm counting, right?
Dot: That's {n}. I'm moving your desk to the front.
Rosa: {N} times. I'm starting a tab for you.
Gus: {N} TIMES. Try me again. Go on.
Walt: That's {n}. Somebody's getting a wrench next time.
Priya: {N} folds. Your bluffing rate can't be zero.
Marty: {N} times! I never fold! What are you doing to me?
Bev: {N} times and I still don't know how any of them end!
Lena: {N} times. I fold to you too much. I know.
Eli: That's {n}. I'm building a file on you.
Ray: {N}! The hat and I are having words!
Duke: {N} times. I'm raising my offer next time.
Sol: {N}. Hm.
Tomás: {N} folds. You're due to get snapped off.
Hank: {N}. Even I have a limit.
Keisha: {N}. My patience is a finite resource.
Mei: {N}. That's all right. I'm only writing it down.

# folded_to_foe
warm: You have it, {foe}. | {Foe}, I'll take your word for it.
gruff: Take it, {foe}. | {Foe} always has it. Always.
nerdy: {Foe} doesn't bet that without a hand. Usually. | I'll give {foe} credit there.
friendly: Okay, {foe}, you win! | {Foe}, you scare me!
nervous: {Foe} looked so calm. I folded. | I'm not messing with {foe}.
showman: I salute you, {foe}! | {Foe}, we'll meet again!
quiet: Yours, {foe}. | Okay, {foe}.
cocky: {Foe}, I'm letting you off easy. | I'll get {foe} later.
oldtimer: Go on, {foe}. | {Foe}, I believe you.
cool: Fine, {foe}. | {Foe} can have it.
Dot: {Foe}, I hope that was honest work.
Gus: One of these days, {foe}.
Marty: {Foe}, you'd have made a good salesman.
Bev: {Foe}, you'll tell me later, right?
Eli: I'll concede to {foe}.
Ray: {Foe}! You snake! I mean that fondly!
Duke: {Foe}, you drive a hard bargain.
Hank: {Foe}'s patient. I respect that.
Tomás: {Foe}, that better be good.
Keisha: Not tonight, {foe}.

# lost_to_you
warm: Oh, well done. You had me. | That's lovely. I had to look. | {Winning}! Good for you. | <called> I should have trusted you. | I thought I was ahead, I really did. | Very nicely played, dear.
gruff: {Winning}. Figures. | Yeah, okay. Good hand. | <called> Knew it. KNEW it. Called anyway. | Had to see it. | Fine. Yours.
nerdy: {Winning}. I was behind the whole way, wasn't I? | Okay, I was wrong about that one. | <called> I had to call that. I'd call it again. | That's a hand I should've folded. | Well played. Annoyingly. | My read was off. Updating.
friendly: {Winning}! Nice hand! | Ah, you got me! | <called> Worth every penny to see it! | I had a feeling. I ignored it. | Good one! Ouch! | I'll get you back, you'll see!
nervous: I knew it. Why do I do that? | <called> I told myself not to call. Out loud, almost. | {Winning}. Of course. | That's okay. That's fine. I'm fine. | Was that really bad? Be honest. | I thought I finally had one.
showman: {Winning}! A cruel twist! | You got me, right in the wallet! | <called> I paid to see it, and what a show! | Ohh, you wound me! | Well struck! | I'll dine out on that one. Cheaply.
quiet: Good hand. | Yep. | <called> Had to look. | Nice. | {Winning}. Okay. | You had it.
cocky: {Winning}? Sure. Why not. | You got there. Congrats. | <called> I'm never folding that. Never. | That's a cooler if I say it is. | Enjoy it while it lasts. | Nine times out of ten that's mine.
oldtimer: Good hand. | {Winning} will do it. | <called> I paid to see worse. | Had to look. | That's how you learn. Again. | You played that right.
cool: {Winning}. Fair enough. | Nice hand. | <called> I was curious. Now I'm not. | That's annoying. Well done. | You earned that one. | I'd do it again. Probably.
Dot: You've been studying. | I'm giving you full credit for that.
Rosa: {Winning}. My compliments to the chef. | You cleaned your plate on that one.
Gus: You got lucky I was soft there. | Don't look so happy about it.
Walt: Well, that's my weekend. | You found the leak in my game.
Priya: I had you on something worse. Interesting. | That's going in the spreadsheet under "ouch."
Marty: I just wanted to see! I saw. | Sold! To the one with {winning}!
Bev: I did NOT see that ending coming. | I had to turn the page!
Lena: That's tuition, I guess. | I was so sure. I was SO sure.
Eli: I object. On what grounds? Sadness. | I'd like to strike that call from the record.
Ray: The cards owe me an apology! | You wait. You just wait.
Duke: Cost of doing business. | Put that on my bill.
Sol: Well played. | Next hand.
Tomás: I'm not even mad. I'm a little mad. | You're not supposed to have that there.
Hank: I had a bad feeling, and I paid to confirm it. | Back to waiting.
Keisha: That'll leave a mark. | Note to self: believe you.
Mei: Nicely done. I'm sorry for me, this time. | Good hand. I won't forget it.

# lost_to_you_big
warm: {Lost}. Oh my. Well, it's only money. | That was a big one. Enjoy it, dear. | I may need a cookie after that.
gruff: {Lost}. On THAT. | That's the truck payment. | I need a minute.
nerdy: {Lost} in one hand. That'll show up on the graph. | I'd like to review that hand. Alone. | That swing hurts more than the math says it should.
friendly: Ouch! {Lost}! I'm okay! I'm okay. | You took a big bite! Good for you! | I'm going to need a hug or a sandwich.
nervous: {Lost}. That was {lost}. | I think I'm going to be sick. | Why did I put that much in? Why?
showman: {Lost}! Straight through the heart! | They'll write ballads about that one! | Somebody catch me, I'm swooning!
quiet: That hurt. | {Lost}. Okay. | Ouch.
cocky: {Lost}. Whatever. I'll have it back in ten minutes. | You won't get me like that again. | Sick. Just sick.
oldtimer: {Lost}. I've lost more. Not recently. | That's an old-fashioned beating. | Well, that one's going to ache when it rains.
cool: {Lost}. Excuse me while I stare at the wall. | That was expensive. | Okay. That one got my attention.
Dot: {Lost}. I'd like a hall pass, please.
Rosa: {Lost}. That's a whole case of good wine.
Gus: {Lost}! Deal. Just deal.
Walt: {Lost}. Well, I'm eating at home this week.
Priya: {Lost}. I need to look at the numbers before I have feelings.
Marty: {Lost}! I haven't taken a hit like that since the '08 recall!
Bev: {Lost}! I'm telling the whole book club you did this!
Lena: {Lost}. That was a textbook. Maybe two.
Eli: {Lost}. I'm going to think about that until spring.
Ray: {Lost}! RIGHT in the fedora!
Duke: {Lost}. I spend that on valet. Deal.
Sol: {Lost}. That's poker.
Tomás: {Lost}. I'm so done. I'm not done. Deal.
Hank: {Lost}. I'll be amending the budget.
Keisha: {Lost}. I'd prescribe myself a drink.
Mei: {Lost}. That's all right. I have a spreadsheet for this.

# you_got_lucky
warm: The {river}! Oh, that's not very nice. | You were behind, dear. You know that, don't you? | I had that one. I really did.
gruff: The {river}. Are you KIDDING me? | You were dead! DEAD! | Unreal. Every time.
nerdy: You needed help on the {river} and you got it. | I was ahead until the last card. For the record. | Good money in, bad card out. That's all I can do.
friendly: The {river}! You lucky duck! | Nooo! I had it! | Well, that's poker! I hate it! I love it!
nervous: I was winning? I was winning and I lost? | The {river}. I did everything right and the {river} came. | That's not fair. Is that fair?
showman: The {river}! Betrayed! | Robbed! In front of witnesses! | The gods are laughing, and I can hear them!
quiet: The {river}. | Ouch. | Had you.
cocky: You hit the {river}. Amazing. Congrats. | You played it like garbage and got there. | I was miles ahead.
oldtimer: The {river}. I've seen that card before. It never likes me. | Had you. Until I didn't. | Been happening since 1971.
cool: The {river}. Of course it was. | You know you were losing, right? | I'm choosing to laugh.
Dot: The {river}. Some people get all the extra credit.
Rosa: The {river}! Not under my roof!
Gus: The {river}! I want to see the inside of that deck!
Walt: The {river}. One card from a good night.
Priya: The {river} was a small part of the deck. A very small part.
Marty: The {river}! I had the papers signed!
Bev: The {river}! Who WRITES this stuff?
Lena: The {river}. I had it. I finally had it.
Eli: The {river}. I demand a recount.
Ray: The {river}! I've been MUGGED!
Duke: The {river}. I've had deals fall through, but that was theft.
Sol: The {river}. Sure.
Tomás: The {river}. I can't beat luck. Nobody can.
Hank: Waited that long for a hand, and then the {river}.
Keisha: The {river}. Time of death, just now.
Mei: The {river}. No, it's fine. It's fine.

# you_caught_me
warm: Oh, you caught me. I'm blushing. | I was fibbing. You have sharp eyes.
gruff: Yeah, I had nothing. So what? | You looked me up. Good for you.
nerdy: Good call. I thought that story was believable. | You were right. I had nothing.
friendly: Caught! Red-handed! | Ha! I thought I was so sneaky!
nervous: I tried to bluff. Never again. | You could tell? How could you tell?
showman: Unmasked! In front of everyone! | You saw behind the curtain!
quiet: Caught me. | Good call.
cocky: How do you call that? Seriously? | You can't fold, can you? | Fine. Good call. Once.
oldtimer: You got me. Had to try. | Can't win them all with nothing.
cool: Busted. Good call. | Worth a shot.
Dot: Hoist by my own petard. Look it up.
Gus: You weren't supposed to call that!
Walt: Tried to pass off old pipe as new. My mistake.
Marty: You kicked the tires. Nobody kicks the tires!
Bev: You read ahead, didn't you?
Lena: My bluff! You called my beautiful bluff!
Eli: I'd like to withdraw that bet.
Ray: A bluff's just a dream with money in it!
Duke: You did your due diligence. Good for you.
Tomás: That was a good bluff. You're a bad folder.
Hank: That's what I get for having an imagination.
Keisha: My poker face needs more coffee.
Mei: Oh. You saw that. Sorry for trying.

# you_beat_me_n
warm: That's {n} you've won off me. Have mercy. | {Times} tonight, dear. I'm running out of compliments.
gruff: {N} times you've beat me. I'm keeping score. | That's {n}. I don't like it.
nerdy: {N} showdowns, all yours. That should correct itself. | You've beaten me {times}. I'd like a larger sample.
friendly: {N} times! Leave some for me! | That's {n}! Pick on somebody else!
nervous: You've beaten me {times}. I flinch when you call now. | That's {n}. I think I should change seats.
showman: {N} times! You're my nemesis! | That's {n}! History will judge you!
quiet: {N} now. | You've got my number.
cocky: {N}. It's a heater. It ends. | That's {n}. I'm due. You know I'm due.
oldtimer: {N} times. Some nights somebody just has your number. | That's {n}. I'll outlast it.
cool: {N} times. I'm beginning to take it personally. | That's {n}. I should stop calling you.
Rosa: {N} times! You eat here for free now?
Gus: {N}! I'm gonna get you if it takes all night!
Walt: {N} times. You're costing me more than my ex.
Bev: {N} times! You're the villain now. Sorry.
Eli: {N} losses to you. I'm considering an injunction.
Ray: {N}! We settle this at dawn!
Duke: {N} times. I ought to buy you out.
Hank: {N}. It's becoming a line item.
Mei: {N}. I'm remembering each one.

# lost_to_foe
warm: Well played, {foe}. | {Foe}, you had me fooled.
gruff: Good hand, {foe}. Don't gloat. | {Foe}, of all people.
nerdy: {Foe} had it. My mistake. | {Winning}. I see. Well done, {foe}.
friendly: {Foe}! Nice one! | You got me, {foe}!
nervous: {Foe} had it. Of course {foe} had it. | Nice hand, {foe}. I should've known.
showman: {Foe}! You dog! | Bravo, {foe}! Boo, me!
quiet: Nice, {foe}. | Good hand.
cocky: {Foe}, I'll get that back. | {Foe} got lucky. Write it down.
oldtimer: Good hand, {foe}. | {Foe}, that's how it's done.
cool: Nice hand, {foe}. | {Foe}. Really?
Dot: {Foe}, excellent work.
Rosa: {Foe}, you owe me a coffee.
Gus: {Foe}! I'll remember that!
Walt: {Foe}, beer's on you now.
Marty: {Foe}, you closed me!
Bev: {Foe}, I thought we were friends!
Lena: {Foe} scares me a little.
Eli: {Foe}, I'll see you in appeals.
Ray: {Foe}, the hat will remember this!
Duke: {Foe}, I let you have that one at cost.
Tomás: {Foe}? Seriously?
Hank: {Foe}, well done. I'll go back to waiting.
Keisha: {Foe}, I respect it. Barely.
Mei: Nicely done, {foe}. I'll wait.

# lost_to_foe_big
warm: {Foe}, that's a big bite you took. | Goodness, {foe}. Leave me my shoes.
gruff: {Foe}! That was {lost}! | I'm getting that back, {foe}.
nerdy: {Lost} to {foe}. I'll need to think about that. | One hand with {foe}, and there goes my evening.
friendly: {Foe}! You animal! Nice hand! | {Lost}! {Foe}, I hope you're happy!
nervous: {Lost}. {Foe}, can I have some of that back? | I feel cold. Is it cold?
showman: {Foe}! You've ruined me! Magnificently! | {Lost}! {Foe}, have you no heart?
quiet: Ouch, {foe}. | Big one.
cocky: {Foe} just woke me up. | {Lost}. {Foe}, don't go anywhere.
oldtimer: {Foe}, that's going to leave a limp. | {Lost}. I felt that in my knees.
cool: {Lost}. {Foe}, we'll talk later. | Well, {foe}. That happened.
Gus: {Foe}, you better sit there till I win it back!
Walt: {Lost}! {Foe}, you're doing my dishes!
Marty: {Foe}, that was my commission!
Eli: {Foe}, I may need to bill more hours.
Ray: {Foe}! Not the rent money! I'm kidding! Mostly!
Duke: {Foe}, I've tipped more than that. Once.
Keisha: {Foe}, that's a bad night in one hand.

# foe_got_lucky
warm: {Foe}, that {river} was very rude. | I had it, {foe}. I had it.
gruff: The {river}! {Foe}, you were DONE! | {Foe}, you gotta be kidding me.
nerdy: {Foe} needed the {river}. Got the {river}. Great. | I was ahead of {foe} until the last card.
friendly: {Foe}! The {river}! You thief! | Aw, {foe}, I was so close!
nervous: I was beating {foe}. I was. You all saw. | The {river}. Why the {river}?
showman: {Foe}, that {river} was highway robbery! | The {river}! I demand an inquiry!
quiet: The {river}. | Lucky, {foe}.
cocky: {Foe} hit the {river}. Incredible skill. | {Foe} was drawing to a miracle.
oldtimer: {Foe}, you lucky so-and-so. | The {river}. That card's followed me for forty years.
cool: The {river}. Sure, {foe}. | {Foe}, buy a lottery ticket.
Dot: {Foe}, luck is not a strategy.
Rosa: {Foe}! That {river} should be ashamed!
Gus: {Foe}! The {river}! I'll flip this table! I won't. But I could.
Walt: {Foe}, that {river} owes me a beer.
Priya: {Foe} gets there a small fraction of the time. This was that fraction.
Marty: {Foe}, I had the keys in my hand!
Bev: {Foe}! That's cheating! It's not, but still!
Eli: {Foe}, that {river} was prejudicial.
Ray: {Foe} sold their soul for that {river}!
Duke: {Foe}, I'll buy the next {river} myself.
Hank: {Foe}. The {river}. All that waiting.
Mei: It's all right, {foe}. The {river} isn't your fault.

# cooler
warm: I had {mine}! What more can a person do? | {Mine}, and it still wasn't enough.
gruff: {Mine}! And I LOSE! | What am I supposed to do with {mine}? Fold?
nerdy: {Mine} loses there about as often as it rains indoors. | I'm never getting away from {mine}. Nobody is.
friendly: {Mine}! I had {mine}! Can you believe it? | Best hand all night and it costs me!
nervous: I had {mine}. I thought that was good. Isn't that good? | {Mine} lost. What even beats me? Oh. That.
showman: {Mine}! Slain in my prime! | I bring {mine} to the party and get thrown out!
quiet: Had {mine}. | Nothing to do there.
cocky: {Mine}. Anybody loses that. Anybody. | That's just a setup. I played it perfect.
oldtimer: {Mine}. Second best is the most expensive hand there is. | Had {mine} once and won. Nice memory.
cool: {Mine}. Cool. Cool, cool. | I'd lose that one every time.
Dot: {Mine}, and still a B-plus.
Walt: {Mine}! And it sprung a leak!
Marty: {Mine}! Top of the line! And still no sale!
Bev: {Mine}! I was already planning my speech!
Lena: {Mine}! My best hand ever, and I LOST with it!
Eli: {Mine}. An airtight case, dismissed.
Ray: {Mine}! The hat is in mourning!
Duke: {Mine}. Prime property, underwater.
Hank: {Mine}. I'll be ninety before I see that again.
Keisha: {Mine}. There's no treatment for that.
Mei: I had {mine}. It's fine. I'm fine.

# aces_cracked
warm: My poor aces. | They looked so nice, too.
gruff: ACES. I had ACES. | Never play aces. Never again.
nerdy: Aces lose sometimes. Knowing that doesn't help. | That's the price of getting aces.
friendly: My aces! My babies! | I was so happy for about a minute!
nervous: I had aces. Aces! What do people even want from me? | I knew they'd break. I KNEW it.
showman: Aces! Cut down in their youth! | A moment of silence for my aces.
quiet: Aces. | Figures.
cocky: Aces cracked. I mean, of course. | Aces. I can't even be mad at my play.
oldtimer: Aces win small or lose big. Old saying. Still true. | There go the bullets.
cool: Aces. Lovely. | I liked them better before the flop.
Dot: Two A's and I still failed.
Eli: Aces. I'd like that in writing. I had aces.
Hank: I waited for those. I WAITED for those. | That's it. I'm going to start playing kings.
Walt: Aces! Busted like a cheap faucet!
Priya: Aces, cracked. I'd like to unsubscribe.
Duke: Aces. Even the best building can burn.
Ray: My ACES! Hat off. Moment of silence. Hat on.
Tomás: Aces cracked. This table, man.
Mei: Those were my aces. It's all right. It's not.

# bust_cash
warm: Well, that's my limit. Lovely evening, everyone. | I know when it's bedtime. Goodnight, all.
gruff: I'm out. Don't say a word. | That's it. I'm going home.
nerdy: That's my stop-loss. Goodnight. | I'm done. I'll be reviewing this one.
friendly: That's all my money! Best night ever! | Okay, I'm cleaned out! See you next time!
nervous: That's everything I brought. I should go. | I'm out. That's... yeah. I'm out.
showman: I came, I saw, I went broke! | Exit, stage left!
quiet: That's me. Night. | Done. Good game.
cocky: I'll be back. With more. | Enjoy my money. It's a loan.
oldtimer: That's it for me. Goodnight. | Broke before bedtime. Like old times.
cool: That's me. Goodnight. | I'm out. Nobody text me.
Dot: School's out. Goodnight, everyone.
Rosa: Kitchen's closed. Goodnight!
Gus: I got work in the morning anyway.
Walt: That's the beer money gone. Night.
Marty: Lot's closed, folks!
Bev: The end! Goodnight, all!
Lena: I'm going home to eat noodles.
Eli: I'm going home to review my choices.
Ray: The hat and I need some air!
Duke: I'll have my driver bring more. I don't have a driver.
Hank: Account closed. Goodnight.
Keisha: Off shift. Night, everyone.
Mei: That's my budget. Goodnight. Good game.

# bust_tourney
warm: That's me out. Good luck, everyone. | Well, I enjoyed every minute.
gruff: I'm out. Good game. | That's it. Somebody beat {foe} for me.
nerdy: Out. I'll be thinking about that last one. | That's me done. Good luck, all.
friendly: I'm out! I'm going to watch, though! | There goes my tournament! That was fun!
nervous: I'm out. I was doing so well. Was I? | Oh. That's it? That's it.
showman: The curtain falls! | Remember me as I was: ahead!
quiet: Good game. | That's me.
cocky: Unlucky. Run it again tomorrow. | I was the best one here. Ask anyone.
oldtimer: That's that. Good luck. | Out again. See you all next time.
cool: And that's my night. Good luck. | Well, I'm free. Have fun.
Dot: I'm dismissed. Best of luck to you all.
Rosa: Eat something, all of you. I'm out.
Gus: Good game. I'm going to go hit something.
Walt: I'm out. Fridge still got beer?
Marty: Out of the running! What a ride!
Bev: Written out before the finale!
Lena: I lasted longer than I thought I would.
Eli: I'm out. I'd like to thank nobody.
Ray: Every legend has to fall!
Duke: Well, I've had worse investments.
Hank: Out. All that patience.
Keisha: That's it for me. Play nice.
Mei: I'm out. Good game. I'll go do some math.

# lose_streak
warm: That's {n} in a row I've lost. I must have upset somebody. | {N} I've fought for and lost. Never mind.
gruff: {N} in a row. {N}! | I can't win a hand to save my life.
nerdy: That's {n} straight losses. It happens. I keep telling myself that. | {N} in a row. The math says it'll turn. The math isn't here.
friendly: {N} in a row! I'm a charity! | I've lost {n} straight! Somebody hold my hand!
nervous: {N} in a row. I think the cards know me. | That's {n} I've lost. Should I stop?
showman: {N} in a row! I'm cursed! CURSED! | {N} straight! Is there a doctor in the house?
quiet: {N} straight. | Rough patch.
cocky: {N} in a row. This isn't real. | I'm running so bad. {N} straight.
oldtimer: {N} in a row. I've had longer. | Cold deck. It'll warm up.
cool: {N} in a row. I'm almost impressed. | That's {n}. I'd like a different deck.
Dot: {N} in a row. I'm going to keep myself after class.
Gus: {N} straight! I oughta burn these cards!
Walt: {N} in a row. Everything I touch leaks.
Marty: {N} in a row! Worst month since the recall!
Eli: {N} in a row. I'm not superstitious, but I'm starting.
Ray: {N} in a row! I need a new hat!
Duke: {N} straight. I'd fire me.
Hank: {N}. This is why I fold.
Keisha: {N} in a row. That's a condition.

# short
warm: I'm getting a little thin over here. | Well, I haven't got much left to be careful with.
gruff: Not much left. Don't count me out. | Down to crumbs. Come and get 'em.
nerdy: I've got about one good hand left in me. | My options just got very simple.
friendly: Look at my little stack! Look at it! | I'm down to my last few friends here.
nervous: That's all I've got left. Oh boy. | My stack looks so small. Is it small?
showman: A pauper! But a proud one! | They say it's darkest before the dawn!
quiet: Getting short. | Not much left.
cocky: This is where I'm dangerous. | Short stack, big heart. Watch.
oldtimer: I've been shorter. | Enough for one more stand.
cool: Well, that simplifies things. | I'm one hand from an early night.
Gus: One swing left. I'm gonna swing.
Walt: Running on fumes.
Marty: Everything must go!
Lena: I can count my whole stack by looking at it.
Eli: I should be conserving resources. What resources?
Ray: Down to the felt! That's where I do my best work!
Duke: I appear to be temporarily illiquid.
Hank: I'd better find those aces soon.
Keisha: Critical, but stable.

# steaming
warm: I'm not cross. I'm a little cross. | Let me just take a breath.
gruff: Deal. Just deal. | I'm done being patient. | Nobody talk to me.
nerdy: I'm aware I'm annoyed. That's the first step. | I should take a break. I won't.
friendly: I'm smiling, but it's costing me. | Okay. Okay! New hand, new me.
nervous: I hate this game. I love this game. | I can feel my ears getting hot.
showman: The deck is against me! I've seen the proof! | I will have my revenge on this deck!
quiet: Deal. | Hm.
cocky: This table is a joke. | I'm going to play every hand now. Watch me.
oldtimer: Cards have no manners tonight. | I'd kick the dog if I had a dog. And if I'd kick one.
cool: I'm fine. That's my fine voice. | I'm going to need a minute and a snack.
Gus: Somebody else sit in this chair. It's cursed.
Ray: RIGGED! I love you all, but RIGGED!
Tomás: Actual clown show.
Walt: I'm about to fix this deck with a hammer.
Eli: I'm calm. This is calm.

# card_dead
warm: I've folded {n} in a row. I'm being so good. | {N} hands without playing one. I could've knitted a sock.
gruff: {N} hands. {N} hands of junk. | Garbage after garbage after garbage.
nerdy: {N} folds in a row. Unusual, not impossible. | {N} hands without one worth playing. I'm learning a lot by watching.
friendly: {N} in a row I've folded! I'm just here for the snacks! | Somebody deal me a friend!
nervous: I've folded {n} straight. Am I playing too few? | {N} hands. I keep getting bad cards, then worse cards.
showman: {N} hands! I am WASTING AWAY! | Ladies and gentlemen, I am BORED.
quiet: {N} folds. | Nothing yet.
cocky: {N} hands of trash. You're all safe. For now. | I'm going to play the next one no matter what.
oldtimer: {N} folds. That's a good start. | Waiting's the whole game.
cool: {N} in a row. I may as well be a houseplant. | {N} folds. I've mentally redecorated this room.
Dot: {N} folds. I've graded worse, but not by much.
Rosa: {N} hands! I've had faster service at the bank!
Gus: {N} straight folds. I'm growing moss over here.
Walt: {N} folds. At least the beer's cold.
Marty: {N} hands! I haven't sat still this long since my wedding!
Bev: {N} folds! I'm two chapters ahead now.
Lena: {N} folds. At least I can't lose that way.
Eli: {N} folds. I've billed for less.
Ray: {N} hands! The hat is asleep!
Duke: {N} folds. I've had shorter mortgages.
Hank: {N}. I'm just getting comfortable.
Keisha: {N} folds. Slow night in the ward.
Mei: {N} folds. I don't mind. I'm watching.
`;
