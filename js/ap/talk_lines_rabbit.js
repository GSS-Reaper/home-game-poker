// Everything said around a rabbit hunt (paying to see the cards that would have come). Format: see talk.js.
// The facts and tags come from rabbitFacts() in js/app/rabbit.js, and use only what everyone at the table can see:
//   {card} / {acard} the last card turned over ("queen" / "a queen")   {who} the player who paid   {foe} who won the pot
//   {fee} what it cost   {n} / {times} how often this player has done it tonight
//   one two five: how many cards were turned over   ace high low: the last card   paired suited: what the cards did to the board
//   paid free   toyou tofoe: who won the pot   again: not their first tonight   hitsagain missagain pairagain: same result as an earlier one tonight ({same}: how often)
//   ohit opair omiss (someone else's hunt, after they've reacted)
// Rules: true whenever the tags are true; never name the cards anyone held; no he/she; under about 78 characters.
export const RABBIT = `
# rab_ask
warm: Would you mind, dear? I'd like to see the rest. | Humor me. What was coming? | I won't sleep unless I look. | <paid> Go on, turn them over. I'll pay my way. | <again> Me again. I'm sorry. I have to look. | <one> Just the one card. Let me see it.
gruff: Flip it. I wanna see. | Hold on. Show me the rest. | Don't you put those cards away. | <paid> Yeah, yeah, I'll pay. Turn it over. | <again> Again. Yeah. Don't start. | <one> One more card. Let's have it.
nerdy: For science: what was next? | I'd like to see the rest of the data. | Could you turn it over? I want to check something. | I know it doesn't matter. Show me anyway. | <again> I need a bigger sample. Again, please. | <five> All five, please. I'm curious.
friendly: Ooh, wait wait wait! What was coming? | Don't shuffle yet! I've gotta see! | Okay, I can't help it. Rabbit! | <paid> Who else wants to know? Just me? I'm paying! | <again> I know, I know, I did this already! One more! | <two> Both cards! Come on, let's see 'em!
nervous: <paid> Can I look? Is that allowed? I'll pay. | I'm going to regret this. Show me. | I need to know if I messed up. | Sorry, could we see what was next? | <again> Sorry. Again. I can't leave it alone. | <one> Just one card. How bad can it be?
showman: Dealer! Reveal the future! | Ladies and gentlemen, what might have been! | The show isn't over! Turn it! | <paid> Curtain up! I paid for a seat! | <again> An encore! Show me another! | <five> All five! Give the people what they want!
quiet: Can I see it? | Turn it over, please. | What was next? | I'd like to look. | <again> Again, please. | <one> The last one. Show me.
cocky: Flip it. I already know what it is. | Run it. I want proof. | Let's see what I walked away from. | Show it. I bet I'm right. | <again> Again. I'm building a case. | <one> One card. Watch this.
oldtimer: I don't usually do this. Turn it over. | Against my better judgment, show me. | Oh, go on. Let's have a look. | My father would've had words. Show me. | <again> Again, in one night. I'm getting soft. Turn it. | <one> One card. Let's see it, then.
cool: Fine. I'm curious. | Turn it over. I'll live with it. | Might as well know. | Go ahead and ruin my evening. | <again> Yes, again. Don't make it a thing. | <one> One card left. Let's see it.
any: Hang on, I want to see. | Show me what was coming. | Wait, don't put them away yet. | Let's see how that would've ended. | Rabbit. I have to know. | <paid> Here's {fee}. Show me. | <paid> {Fee} to find out? Done. | <free> It's free, so why not? Show me.
Marty: Hold it! A man's gotta see what he passed up. | Let me look under the hood.
Bev: I always read the last page first. Show me! | I can't skip an ending!
Ray: My hat's telling me to look. | I got a feeling about that next one. Flip it.
Duke: <paid> Put it on my tab. Let's see 'em! | <paid> I'll buy a look at that!
Rosa: Let me taste what I sent back. | One little look. Then I'll behave.
Walt: Gotta see what's in the pipe. | Open it up. Let's see what's in there.
Gus: Tear it open. Let's see. | Show me what I walked off of.
Lena: Is it bad that I need to see? Show me. | My professor would call this follow-up research.
Eli: I'd like that entered into the record. Turn it over. | I'm requesting disclosure.
Tomás: Run it. Need to see it. | Come on, show the card.
alien: The unrevealed cards. I must see them. | <paid> Show the hidden future. I will pay the toll. | Open the box. Is the cat alive? | One timeline closed. I wish to look inside. | Peel back the moment. Let me see. | <again> Another future, please. The last one was tasty.
Zorbl: Zorbl wants to see! Zorbl wants to see! | Feed Zorbl the next card!
Vex-9: Requesting the unused cards. For completeness. | Display the remainder.
Mother Quill: <paid> I have waited nine ages. I can pay to wait less. | Turn it, small ones. I am old.
Grumblo: Is it bad? Do not tell Grumblo. Tell Grumblo. | Grumblo must know. Grumblo will rumble.
Ssiri: Ssshow me what ssslipped away. | Unveil it. Ssslowly.
Pip-Pip-Pip: Look! No, don't! Look! | Two of us vote yes!
The Hum: (a rising, curious note) | (a chord with a question in it)

# rab_hit
warm: Oh, for heaven's sake. There it is. | Well, that stings a little. | Oh, that would have been so nice. | I had one foot out the door, too. | I should've had more faith. | Look at that. It was on its way to me the whole time. | <one> {Acard}. Of course. It was waiting for me. | <toyou> You're lucky I'm so polite, folding like that. | <tofoe> You owe me a thank-you, {foe}. | <again hitsagain> That's {same} tonight I've left too early.
gruff: Are you kidding me? | Son of a gun. | I threw that away. I THREW that AWAY. | That's it. I'm done folding. | Don't anybody talk to me. | Perfect. Just perfect. | <one> The {card}. The stinking {card}. | <toyou> You have no idea how lucky you just got. | <tofoe> Hey {foe}. You're welcome. | <again hitsagain> AGAIN? That's {same} I've tossed it!
nerdy: Statistically I was right. Emotionally, no. | The fold was fine. The fold was fine. | That's the unlikely one. That's the one that came. | Well, that's an outlier I'll be thinking about. | I'd make the same fold again. Bitterly. | I regret collecting this data. | <one> Only so many cards help, and there's one of them. | <two> Two cards to come and that's what they do. | <again hitsagain> Regret, {same} now. Small sample, large pain.
friendly: NO! No no no no! | Oh come ON! That was mine! | I can't believe I let that go! | Aaah! I was so close! | Okay, who's going to hug me? | Ha! Oh, that's awful! That's so awful! | <one> The {card}! Where were you two minutes ago?! | <toyou> You got away with one there! You really did! | <tofoe> {Foe}, you have no idea! You have NO idea! | <again hitsagain> Again! It did it to me AGAIN!
nervous: I knew I'd regret looking. | Oh no. Oh no, that's what I needed. | I should've stayed. Should I have stayed? | I feel a bit sick. | I had a feeling and I ignored it. | This is why I can't sleep. | <one> {Acard}. I was thinking it. I was literally thinking it. | <toyou> Please don't tell me what you had. I can't take it. | <tofoe> Don't tell me what you had, {foe}. Please. | <again hitsagain> That's {same} now. I fold and then it comes.
showman: Oh, the cruelty! The drama! | There it was! My standing ovation! | Somebody play a sad violin! | I left before the best part! | What a finish that would have been! | I've been robbed! By me! | <one> The {card}! My leading star, late to the stage! | <toyou> You've dodged a legend, my friend! | <tofoe> Take a bow, {foe}. You survived me! | <again hitsagain> {Same} in one night! They'll write songs about this!
quiet: Ah. | That was the one. | Hm. That hurts. | Should've stayed. | Well. There it is. | I see. | <one> The {card}. Right. | <toyou> You were close to trouble. | <tofoe> Close one, {foe}. | <again hitsagain> That's {same}.
cocky: Called it. I CALLED it. | I read it right and folded anyway. Unreal. | See? My instincts are perfect. My patience isn't. | Whatever. I'd have crushed it. | I'm too good at folding, that's my problem. | That's the last time I play it safe. | <one> {Acard}! What did I say? | <toyou> You just got the break of the night. You know that? | <tofoe> {Foe}, you got saved. Be honest. | <again hitsagain> {Same} now. I should just stop folding.
oldtimer: And that's why I never look. | Forty years, and it still smarts. | Serves me right for peeking. | I've folded better. I've folded worse, too. | The cards have a mean streak. | Put it away. I've seen enough. | <one> The {card}. Late, as usual. | <toyou> You'll never know how close that was. | <tofoe> Count your blessings, {foe}. | <again hitsagain> {Same} tonight I've looked and been sorry.
cool: Great. Glad I asked. | <paid> Paid to feel bad. Smart. | Cool. Love that for me. | I'll be thinking about that in the car. | That's annoying. | Noted. Moving on. Not really. | <one> {Acard}. Wonderful. | <toyou> You're welcome, by the way. | <tofoe> {Foe}, you're welcome. | <again hitsagain> {Same} tonight. I'm starting to take it personally.
any: Of course it comes AFTER I fold. | That one's going to bother me. | I had it. I had it and I let it go. | Two more minutes of courage, that's all I needed. | Remind me never to look again. | It was right there on top. | <one> The {card}! Really? | <two> One of those was mine. Unbelievable. | <five> I should've at least seen the flop. | <paid> I paid {fee} for that feeling. | <paid> Worst {fee} I ever spent. | <toyou> You must be living right. | <tofoe> {Foe} has no idea how close that was.
Marty: The one that drove off the lot! | I let a beauty go for nothing!
Bev: What a terrible ending! I want a different book! | I knew the ending and I still put it down!
Ray: My hat KNEW. | Luck shows up late, like always.
Duke: That's a yacht payment I just folded! | Ha! I walked out on a winner! Story of my marriages!
Rosa: I sent back the best dish on the menu! | Ay, I took it off the stove too soon.
Walt: Quit digging one foot short of the pipe. | That's what I get for shutting the valve early.
Gus: Walked off the job an hour before payday. | I oughta pour concrete on that one.
Lena: I'm writing this down under "ouch." | So the lesson is... actually I don't know the lesson.
Eli: I settled. I should have gone to trial. | I'd like to appeal my own decision.
Hank: I'll enter that under losses. | That doesn't go in the book. It goes in the drawer.
Dot: I'd mark that one "left early." | I told my students never to give up. Look at me.
Priya: I had the right cards counted. Annoying. | That was one of my outs. I folded one of my outs.
Tomás: Rigged. I'm kidding. Mostly. | Clip that. No, don't clip that.
Keisha: That's going in my chart. | My blood pressure did not need that.
Mei: Oh. That would have been expensive for someone. | I'm sorry. For me, this time.
Sol: Mm. Mine. | That one was for me.
alien: The future was mine. It was MINE. | A painful timeline. | In the next universe over, I am very happy. | I left the moment before it bloomed. | Your cards have a cruel sense of time. | <hitsagain> {Same} the future has mocked me.
Zorbl: Zorbl spat out the good one! | Zorbl's eye is leaking. Is normal. Is NOT normal.
Vex-9: Error. Regret detected. Purging regret. Purge failed. | The improbable branch. Naturally.
Mother Quill: A thousand years of patience, and I left a moment early. | Even old birds drop the fish.
Grumblo: Grumblo KNEW. Grumblo cracked too soon. | A small avalanche. Inside.
Ssiri: It ssslid right through my coils. | Sssuch a waste.
Pip-Pip-Pip: I TOLD you! You did not! I DID! | One of us is crying. Guess which.
The Hum: (a long, falling note) | (a chord that never resolves)

# rab_pair
warm: Oh, well. That's something, I suppose. | Hm. I don't know if that's enough, do you? | I'll choose to think I was right. | It's not nothing. It's not much. | I'll never know, will I? | <toyou> I doubt it would've troubled you. | <pairagain> Still curious. Still not sure.
gruff: Eh. Maybe. Probably not. | Not enough to cry over. | That don't tell me anything. | Ugh. A maybe. I hate a maybe. | I'd have lost more money with that, I bet. | <paid> I paid for a shrug. | <pairagain> Another maybe. Swell.
nerdy: Inconclusive. | That narrows it down to "who knows." | Some of the time that's good. Some of the time. | Interesting, but not useful. | I'd call that a rounding error. | <paid> I paid {fee} for "it depends." | <pairagain> Still no clear trend.
friendly: Ooh! Is that good? That's kinda good! | Eh, I'm not mad about it! | That could've gone either way! | Well, that didn't clear anything up! | I'd have been in there sweating! | <toyou> I still think you had me! | <tofoe> I still think you had me, {foe}!
nervous: So was I right? I can't tell. | That's worse. Now I'll wonder. | I'd have been so scared with that. | I think it's fine. Is it fine? | Oh dear. That's not a clear answer. | <paid> I paid {fee} and I'm more confused. | <pairagain> I keep looking and I keep not knowing.
showman: A cliffhanger! | Neither triumph nor tragedy! How dull! | To be continued, friends! | The critics are divided! | I demand a better ending! | <paid> {Fee} for that? I want my ticket refunded! | <pairagain> Another mystery! The plot thickens!
quiet: Hm. Unclear. | Might've been close. | Not sure. | Could be. | Doesn't say much. | <toyou> I think you had it. | <tofoe> I think you had it, {foe}.
cocky: I'd have made it work. | That's enough if you know what you're doing. | Would've bet it like I had more. | Eh. I'd have found a way. | Somebody would've folded to me. | <toyou> You might've had that one. Might've. | <pairagain> Fine. Still not worried.
oldtimer: Neither here nor there. | I've gone broke with better than that. | That's the kind that costs you money. | Middling. I don't pay for middling. | Leave it be. | <paid> There's {fee} I won't get back. | <pairagain> I look, and it tells me nothing. Typical.
cool: Useful. Thanks for nothing, cards. | That's a solid "eh." | I can live with that. | Not worth the suspense. | Okay. Didn't need to know that. | <paid> {Fee} well wasted. | <pairagain> Consistently unhelpful.
any: Eh. I'm not sure that was good enough. | Huh. Would've been a tough spot. | I'd have been guessing the rest of the way. | That would've been just enough to get me in trouble. | Not great. Not terrible. | I still don't know if I was right. | <one> {Acard}. Doesn't settle much. | <two> Two cards and no answer. | <paired> The board pairs up. That muddies things. | <paid> I paid for that?
Marty: Runs, but I wouldn't take it on the highway. | Needs work. I've sold worse.
Bev: Three stars. Wouldn't reread. | An okay ending. Not a great one.
Ray: My hat's got no comment. | Luck's sitting on the fence.
Duke: Chump change either way! | <paid> Not the finish I paid for!
Rosa: Needs salt. | Edible. That's all I'll say.
Walt: A drip. Not a flood. | Could be a leak, could be nothing.
Gus: Half-built. Figures. | Wouldn't hold any weight.
Lena: I'd give that a B minus. | So... still not sure. Great.
Eli: I could argue it both ways. I will, later, in bed. | Reasonable people could disagree.
alien: The future shrugs. | A gray timeline. Neither feast nor famine. | Your cards speak, but they mumble. | Uncertain. How very human.
Zorbl: Zorbl is medium. | A small snack. Not a meal.
Vex-9: Result: meh. That is a technical term.
Mother Quill: Neither worm nor feather.
Grumblo: Grumblo does not know how to feel. So, worried.
Ssiri: Lukewarm. How disssappointing.
Pip-Pip-Pip: Good! Bad! Good-bad!
The Hum: (a flat, undecided tone)

# rab_miss
warm: Oh good. I can stop fretting. | There now. I feel better. | Nothing for me. That's all right. | I'm glad I looked. | Sometimes you do get it right. | Well, I'd have been sorry I stayed. | <toyou> It's all yours, fair and square. | <again missagain> Wrong again, and glad of it!
gruff: Junk. Good. | See? I know when to quit. | Garbage. Beautiful. | Nothing there. Deal. | Ha. Dodged that. | Wouldn't have touched me. | <one> {Acard}. Who cares. Good. | <tofoe> Take it, {foe}. I had nothing coming. | <again missagain> Nothing again. I'm getting good at this.
nerdy: Fold confirmed. | No improvement. That's reassuring. | That's what usually happens. Usually. | Good. The math gets to be right today. | A clean negative result. | Hypothesis rejected. Happily. | <two> Two cards, zero help. As expected. | <again missagain> Consistent results. I love that.
friendly: Yes! Good fold! Go me! | Ha! Nothing! I'm a genius! | Phew! Okay! I can relax! | I got one right! Somebody write it down! | Whew, that would've been an ugly finish! | Best nothing I ever saw! | <toyou> You can have that one! | <tofoe> All yours, {foe}! | <again missagain> That's {same} I got it right! I'm on fire!
nervous: Oh, thank goodness. | Okay. Okay, good. I was right. | I can breathe now. | That's a relief. That's such a relief. | I actually did the right thing? | Good. Now I can stop thinking about it. Almost. | <one> {Acard}. Good. That's nothing to me. | <again missagain> Right {same}? That doesn't sound like me.
showman: Nothing! And the crowd breathes again! | A flop of an ending! I was right to leave! | I exit at the perfect moment, as always! | Ha! Saved by my own brilliance! | No fireworks! Good! | The great escape! | <tofoe> Enjoy the spotlight, {foe}! I had nothing coming! | <again missagain> Another perfect exit! I should teach a class!
quiet: Good. | No help. Fine. | Okay. Fold was right. | That settles it. | Nothing missed. | Good to know. | <one> The {card}. No use to me. | <again missagain> Right again.
cocky: Knew it. Never in doubt. | That's what a good fold looks like. | Told you. World-class fold. | I see the future. It's a gift. | Easy fold. Just checking my work. | Too good. | <toyou> Lucky for you I'm this disciplined. No, wait. | <again missagain> Right again. Is anyone keeping track?
oldtimer: Good. The old nose still works. | Nothing. I could've told you that. | Folding never cost a man his house. | As I thought. | There's the reward for patience. Nothing. | I'll sleep fine. | <paid> {Fee} for peace of mind. I've paid more. | <again missagain> Right {same}. I should stop looking while I'm ahead.
cool: Good. Moving on. | Nothing. Exactly how I like it. | See, that's a nice quiet ending. | Great. No regrets. Rare. | Okay, I'm smart again. | That's the boring answer I wanted. | <paid> {Fee} to feel smart. Fair. | <again missagain> Still nothing. Still smug.
any: Nothing for me there. Good. | Glad I got out. | Okay, I can let that go. | Would've been throwing money away. | Worth it just to stop wondering. | Not even close. Good. | No regrets, then. | <one> {Acard}. That does nothing for me. | <two> Neither one helps. Good. | <five> Five cards and not one of them for me. | <paid> Best {fee} I've spent tonight. | <toyou> Yeah, take it. I had nothing coming. | <low> The {card}. Wow. Thrilling. | <ace> An ace, and it still doesn't help me.
Marty: Lemon! Glad I didn't sign! | Nothing under the hood!
Bev: Glad I skipped that chapter! | And they all folded happily ever after!
Ray: Hat was wrong. Don't tell the hat. | Even my luck said get out.
Duke: Nothing! I just saved myself a fortune! | <paid> First good business decision I've made all week!
Rosa: Good. I'd have sent that back anyway. | Nothing in the pot for me. Fine.
Walt: Dry as a bone. Good. | Shut it off just in time.
Gus: Good thing I didn't build on that. | Empty lot. Knew it.
Lena: I folded correctly! On purpose! | That one's going in the "good decisions" column. It's a short column.
Eli: I rest my case. | The verdict is in, and I'm not guilty.
Hank: That balances. | I'll log that as money saved.
Dot: Full marks for me. | Gold star. I still have a drawer of them.
Priya: Good. The model holds. | That's the result I'd have bet on.
Tomás: Ez fold. | Textbook. Moving on.
Keisha: Healthy choice. | No treatment needed.
alien: A barren future. Good. | Nothing. The universe is kind. | I have escaped a dull destiny. | That timeline may be discarded. | The void was correct. | <missagain> Again, nothing. I grow wise.
Zorbl: Not tasty. Zorbl is wise. | Zorbl left empty bowl. Good.
Vex-9: Fold verified. Satisfaction: 4%. | As calculated.
Mother Quill: Nothing in that nest. | I have outlived worse.
Grumblo: Safe. Grumblo is safe. Grumblo is pebbles of joy. | No danger? Grumblo will check again.
Ssiri: Nothing worth ssstriking for. | I sssensed as much.
Pip-Pip-Pip: We were right! All three! First time! | Nothing! Hooray! Nothing!
The Hum: (a warm, settled chord) | (something like a sigh)

# rab_saw
warm: <ohit> Oh, {who}. I'm sorry, dear. | <ohit> Don't torture yourself, {who}. | <omiss> See, {who}? You were right all along. | <omiss> Doesn't that feel better? | <opair> You'll drive yourself batty, {who}.
gruff: <ohit> Shoulda stayed in, {who}. | <ohit> Ha! That's gotta sting. | <omiss> Congratulations. You folded nothing. | <omiss> Great. Can we play now? | <opair> Well, that cleared up nothing.
nerdy: <ohit> The fold can still be right, {who}. It just hurts. | <ohit> One result proves nothing. Doesn't help, I know. | <omiss> Good fold. Also a good outcome. Those are different. | <opair> I'd need to run the numbers on that one.
friendly: <ohit> Oh nooo, {who}! | <ohit> I can't even look at you, {who}! That's brutal! | <omiss> Nice fold, {who}! | <omiss> Look at you, {who}! Nailed it! | <opair> Now you'll NEVER know, {who}!
nervous: <ohit> I'd be up all night, {who}. | <ohit> See, that's why I'm scared to look. | <omiss> I'm relieved and it wasn't even my hand. | <opair> That would drive me crazy.
showman: <ohit> A moment of silence for {who}! | <ohit> Oh, {who}! What a tragedy! What theater! | <omiss> {Who} escapes! | <omiss> A round of applause for the fold! | <opair> The jury's still out on {who}!
quiet: <ohit> Rough. | <ohit> Sorry, {who}. | <omiss> Nice fold. | <omiss> Good one, {who}. | <opair> Tough to say.
cocky: <ohit> I wouldn't have folded that. | <ohit> That's what folding gets you, {who}. | <omiss> Even I would've folded that. | <omiss> One right. Don't get used to it, {who}. | <opair> I'd have won with it. Just saying.
oldtimer: <ohit> Never look, {who}. I keep telling people. | <ohit> That one will follow you home. | <omiss> There. Now leave the deck alone. | <omiss> Sensible fold, {who}. | <opair paid> You learned nothing and it cost you {fee}.
cool: <ohit> Ouch, {who}. | <ohit> You had to look, didn't you? | <omiss> Happy now, {who}? | <omiss> Closure. How nice. | <opair> Glad we stopped for that.
any: <ohit> Oof. Sorry, {who}. | <ohit> Better not to know, {who}. | <omiss> You can relax now, {who}. | <again> {Who} really can't leave that deck alone. | <again> That's {times} tonight, {who}. | <hitsagain> The deck does not like you tonight, {who}.
alien: <ohit> Your suffering is very bright, {who}. | <omiss> {Who} has fled a dull fate. | <opair> The cards gave {who} a riddle.

# rab_scoff
warm: I never could see the point of looking, dear. | What's done is done, I always say.
gruff: You're paying to feel bad. You know that? | Play the hand or don't. | Money for nothing.
nerdy: You know that has no effect on the next hand, right? | The expected value of that was exactly minus {fee}. | It's a donation with extra steps.
friendly: You just paid for a card trick! | Ha! That's money out the window!
nervous: I couldn't. I just couldn't. | Isn't it better not to know?
showman: Paying for a show that's already closed! | A ticket to yesterday!
quiet: Expensive habit. | Not for me.
cocky: I don't need to look. I already know. | You want to see cards? Don't fold.
oldtimer: In my day the deck went back in the box. | A folded hand is finished business. | Curiosity's a leak. | I wouldn't pay a nickel for that.
cool: Your money. | Sure. Why not pay twice? | People have stranger hobbies.
any: Paying to see what you folded? Bold. | Those cards don't count, you know. | Costs money, wins nothing. | {Fee}, just to know? | <again> Again? That adds up. | <again> That's {times} now. It's getting expensive.
Hank: That's a line item I'd cut. | I'd like to see you explain that on a tax form.
Priya: That's {fee} for zero information. | Technically that's entertainment spending.
Mei: Thank you. For the next pot, I mean. | Little costs add up. Ask me how I know.
Dot: Curiosity's a fine thing. In a library. | I'd have kept that {fee}.
Keisha: I've seen people pay more to feel worse. | That's not good for you, you know.

# rab_thanks
warm: How kind. A little something for the next pot.
gruff: Good. More for me. | Leave it right there. I'll be by for it.
nerdy: The next pot just got slightly more interesting.
friendly: Ooh, free money in the middle! | Keep 'em coming! I love a bigger pot!
nervous: Does that go in the next pot? Oh, good.
showman: The prize grows! | A generous donation to the arts!
quiet: Nice. Bigger pot.
cocky: Appreciate you funding my next win. | That's mine in about one minute.
oldtimer: I'll not argue with a sweeter pot.
cool: Dead money. My favorite kind. | Very generous.
any: Thanks for the extra in the pot. | {Fee} more to play for. I like it. | Sweetens the next one. | Somebody's going to enjoy that {fee}. | <again> Keep looking. The pots keep growing.
Duke: Now we're talking! Fatten it up! | That's how you build a pot!
Ray: Free money's the luckiest kind. | I can smell that {fee} from here.

# rabbit_hit
warm: Oh, don't look. Oh, you looked. | That would have been lovely. | Never mind, dear. There'll be another. | I'd have done the same thing. | Don't let it follow you into the next hand. | You couldn't have known. | <one> The {card}. Oh, what a shame. | <hitsagain> Again? Oh, you poor thing.
gruff: Ha! Serves you right for looking. | Ooh. That's gotta burn. | You quit too early. | Welcome to my life. | That'll teach you. Not sure what, but it'll teach you. | Walk it off. | <one> The {card}! Ha! | <hitsagain> {Same}! You oughta quit folding.
nerdy: You were still right to fold. Probably. | Those cards don't count. Try to remember that. | It feels like a mistake. That doesn't make it one. | Judge the fold, not the cards. | Our brains are terrible at this. Let it go. | Someone, somewhere, never looked and feels fine. | <hitsagain> {Same} tonight still doesn't mean anything. Honestly.
friendly: Ohhh no! It was right there! | I'm sorry! I'd be sick! | Aw, man! I felt that one! | You had it! You HAD it! | That's just mean! | Somebody get this player a drink! | <one> The {card}! Oh, that's brutal! | <hitsagain> Not again! Stop looking!
nervous: I could never look. See, this is why. | Oh no. Oh, that's awful. | I'm upset and it's not even my hand. | Are you okay? I wouldn't be okay. | I'd be thinking about that for a week. | Let's never talk about it again. | <hitsagain> {Same} now. I'd stop looking. I'd really stop.
showman: The one that got away! | A tragedy, right there on the table! | Oh, what might have been! | Heartbreak in the final act! | You left at intermission and missed the finale! | Shakespeare would've cut that. Too cruel! | <hitsagain> Tragedy strikes {same}!
quiet: Ouch. | Unlucky. | That's a hard one to see. | It happens. | Sorry. | Next hand. | <hitsagain> Again. Rough night for it.
cocky: Should've stayed in. | That's why I don't fold. | I'd have stayed. | You had it and you blinked. | Got to trust yourself. I always trust myself. | Bet you wish you hadn't looked. | <hitsagain> You keep folding the good ones.
oldtimer: Never look back. | That's why I don't look. | That deck will break your heart if you let it. | I've got a hundred stories like that one. | The next hand doesn't care. | A good fold can still look foolish. | <hitsagain> Burned {same}. Leave the deck be.
cool: Well, now you know. | You did ask. | <paid> And you paid {fee} for that. | That's a long drive home. | Try not to think about it. You will. | Yeah. That's why I don't. | <hitsagain> You could just stop checking.
any: Yikes. Don't look at that too long. | Good thing those don't count. | That's a rough one to find out about. | Forget you ever saw it. | I'd want that hand back too. | Could've gone very differently. | <one> Of all the cards. The {card}. | <two> Those two would've done it nicely. | <five> And you didn't even see a flop. | <paid> {Fee} to get your heart broken. | <hitsagain> The deck's really teasing you tonight.
Marty: Drove right past your exit, friend!
Bev: Oh, that's the saddest chapter yet!
Rosa: Eat something. You'll feel better.
Gus: Knocked off five minutes early. Happens to my whole crew.
Eli: You have grounds for appeal, I think.
Walt: Had your hand right on the valve, too.
Dot: Chin up. We'll call it a learning experience.
Hank: I'd leave that one off the books.
Ray: Lady Luck was in the parking lot.
Keisha: I've seen worse. Not tonight, but I've seen worse.
alien: Your face has changed shape. Is this grief? | In another universe you are unbearable about this. | The future waved at you as it left. | You have abandoned a good destiny. | We felt that from orbit.
Zorbl: Poor small dry one! Zorbl will hug. Hold still.
Vex-9: Regret in seat zero. Recording.
Grumblo: Grumblo is sad FOR you. Heavy sad.
Pip-Pip-Pip: Ooooh! Ouch! Ha! ...Sorry.
The Hum: (a soft, sorry note)

# rabbit_pair
warm: Nothing to lose sleep over. | It's hard to say, isn't it? | I'd call it even with the universe. | You'd only have worried. | You can stop wondering now. Well, almost. | That's a "maybe," and a maybe is fine.
gruff: Eh. Wasn't winning. | Forget it. | Big deal. | That'd just cost you more. | You didn't miss much. | A whole lot of maybe.
nerdy: Inconclusive. | That might have been enough. Might not. | That tells us almost nothing. | Depends entirely on what you were up against. | File that under "ambiguous." | I wouldn't draw any conclusions.
friendly: Eh! Could've been worse! | Maybe! Who knows! | Ooh, that's a tough one! | I'd have been sweating with that! | Not bad! Not good! But not bad! | You'd have had a decision, that's for sure!
nervous: Is that good? I can't tell if that's good. | I'd still worry about it. | I'd hate to have to bet with that. | That's the kind that keeps me up. | I think you're fine. I think. | Oh, I don't like not knowing.
showman: A mystery for the ages! | We shall never know! | Will they, won't they? They didn't! | An ending nobody asked for! | The audience leaves confused! | Neither hero nor fool!
quiet: Hard to say. | Maybe. | Not much there. | Could've been close. | Unclear. | Not worth worrying about.
cocky: Doubt it. | Not beating me with that. | I'd have made you fold it. | That's not a hand, that's a hope. | You'd have paid somebody off with that. | I'd have known what to do with it.
oldtimer: Let it lie. | Wouldn't have been worth it. | That's the sort of hand that empties a wallet. | I've regretted staying with better. | Don't go chasing maybes. | Leave it in the deck.
cool: Meh. | Not exactly life-changing. | Riveting. | So, no answer. | You'll be fine. | I've seen more exciting ceilings.
any: Probably not good enough anyway. | Who's to say? | That wouldn't have been any fun to play. | Not much of an answer, is it? | I wouldn't lose sleep over it. | That would've been a guess either way. | <paired> The board pairs. That helps everybody a little. | <suited> All that {suit} would've made me nervous. | <paid> {Fee} for a maybe. | <again> You're a curious one tonight.
Marty: It'd start, but I wouldn't trust it!
Bev: Hm! An ambiguous ending. Very literary!
Rosa: So-so. Like soup from a can.
Eli: Arguable. Very arguable.
Walt: Slow drip. Leave it.
Gus: Wouldn't build on it.
Dot: I'd have to give that partial credit.
alien: The future is lukewarm. | Your cards have given a lawyer's answer. | An unremarkable branch. Prune it. | Neither joy nor ruin. How do you stand it?
Zorbl: Is it food? Is it not food? Zorbl cannot tell.
Mother Quill: A maybe is an egg. Leave it be.
Ssiri: Hmm. Not worth the ssstrike.
The Hum: (a tone that goes nowhere)

# rabbit_miss
warm: There, now you can rest easy. | You did the right thing. | Trust yourself more, dear. | Good instincts. | Nothing to be sorry about. | Isn't it nice to be right? | <missagain> Right again. You see?
gruff: Nothing. Happy now? | See? Nothing. | You got out clean. | Good. Quit second-guessing. | Smart fold. Don't let it go to your head. | Wasn't your card. Move on. | <missagain> Nothing again. Stop checking your homework.
nerdy: A correct fold, after the fact. | No help at all. Good. | The likely thing happened. How refreshing. | Good result. The fold was fine either way. | That's one mystery solved. | Data collected. No action needed. | <missagain> Right {same} tonight. I'd keep folding those.
friendly: Phew! Good fold! | Dodged that one! | Look at you! Nice fold! | You can breathe now! | Nothing there! You're golden! | Smart cookie! | <missagain> Another good fold! You're on a roll!
nervous: Oh good. I was worried for you. | See, folding's nice. | That's a relief, isn't it? | I wish my folds looked that good. | Okay, good. Nobody has to be sad. | I'd have been so happy to see that. | <missagain> Right again. How do you do that?
showman: A barren board! You were wise! | Nothing! The fold of a master! | You left the theater just in time! | No regrets! A happy ending! | And our hero escapes unharmed! | Wisdom, on display! | <missagain> Another flawless exit!
quiet: Good fold. | Nothing. | You were right. | Clean. | No harm done. | That's that. | <missagain> Right again.
cocky: Told you. | Yeah, that was never coming. | Fine, that was a decent fold. | I'd have folded faster. | Okay, you got one right. | See? Not everything's a mistake. | <missagain> Okay, that's a couple of good folds. I'm watching.
oldtimer: Good fold. | Folding's never wrong when nothing comes. | You've got some patience after all. | That's how you keep your chips. | Quiet hands keep you in the game. | A fold saved is a dollar earned. | <missagain> You're learning. Now stop peeking.
cool: Nothing. You can sleep tonight. | Good fold, then. | Look at that. Discipline. | You're off the hook. | See, that's peace of mind. | No drama. Lovely. | <missagain> Still right. Still checking.
any: Nothing there. Good fold. | Wouldn't have helped. | You got out at the right time. | Nothing to regret there. | You didn't miss a thing. | That one's easy to live with. | <one> The {card}. No use to you. | <two> Neither one. Good fold. | <five> Five cards and nothing. Good call getting out. | <paid> {Fee} to find out you were right. Not bad. | <missagain> You keep folding the right ones.
Marty: Didn't buy the lemon! Good for you!
Bev: A happy ending! I love those!
Rosa: Good nose. Never eat what smells wrong.
Gus: Good thing you walked off that job.
Eli: Case dismissed.
Walt: Shut it off before it flooded. Good.
Dot: Excellent work. I'd put that on the fridge.
Hank: Money saved. Same as money earned.
Ray: Your luck's in the folding tonight.
Priya: That's a good fold with receipts.
alien: You have fled a boring fate. Well fled. | The future had nothing for you. Congratulations? | Your caution pleases the void. | A dead timeline. You were wise to leave it.
Zorbl: Nothing! Good! Zorbl wiggles for you!
Vex-9: Decision quality: adequate.
Mother Quill: The young one learns to sit still.
Grumblo: Safe! You are safe! Grumblo unclenches.
The Hum: (a pleased little hum)

# rabbit_won
warm: You won it already, dear. Why worry? | Curiosity, hm? | You can't lose it now, you know. | Enjoy it! It's yours! | You're as bad as I am. | It's nice to look when it can't hurt you.
gruff: You got the pot. What more do you want? | Who cares? You won. | Take the money and quit poking at it. | You're looking for trouble. | Won it and still not satisfied. | Stack your chips.
nerdy: Doesn't change anything. You won. | I'd have looked too. | Checking your work? I respect that. | Winner's curiosity. It's a real thing. I think. | You ended it early. That was the point. | The pot has no memory. Neither should you.
friendly: You won and you STILL want to look? | You already won! Enjoy it! | Ha! You're so nosy! I love it! | I'd have looked too, honestly! | Greedy! You want the pot AND the ending! | You can't un-win it! Look all you like!
nervous: I'd rather not know. Even if I'd won. | You won! Don't jinx it! | Why would you look? You were safe! | What if it was bad? Then you'd know! | I'd have grabbed the chips and hidden. | I got nervous just watching you do that.
showman: The victor wants an encore! | Already won, and still curious! | The winner demands a bonus scene! | A victory lap, card by card! | You've got the trophy! Why read the reviews? | Roll the deleted scenes!
quiet: You won it anyway. | Okay. | It's yours either way. | Just curious? | Fair enough. | Pot's still yours.
cocky: You won. Take the money. | Doesn't matter now. | Want to see how it would've ended? Smart. | I'd have looked too. To enjoy it. | Winning wasn't enough, huh? | You'd be sweating if we'd played it out.
oldtimer: You've got the pot. Let the cards sleep. | Never look back, even when you win. | A won pot's a won pot. | I'd have been halfway to the bank. | Don't go looking a gift horse in the mouth. | Count your chips, not your what-ifs.
cool: You got the pot either way. | Satisfied? | Must be nice, looking for fun. | You won. Relax. | Curious and rich. Good combination. | All that, and you'd already won.
any: Doesn't matter now. You got the pot. | That pot's yours regardless. | You'd already won. Just being nosy? | You get to look without it hurting. Lucky. | They can't take it back now. | No sweat when the pot's already yours. | <paid> You won, and you're giving {fee} back? Generous. | <paid> {Fee} back into the next pot. Very sporting. | <again> You do like to look, don't you?
Marty: You've already got the keys! Quit kicking the tires!
Bev: You finished the book and read the notes too!
Duke: You won, so spend it! I like your style!
Rosa: You've had dinner. Now you want to see the kitchen?
Eli: You won the case. Don't reopen it.
Gus: Job's done. You got paid. Go home.
Hank: Closed account. Leave it closed.
Dot: Finished early and still checking your work. Good student.
alien: You have the prize and still you peer into the dark. | Victory is not enough for your species, I see. | You already ate. Why sniff the kitchen? | The future is closed to winners. Yet you knock.
Zorbl: You won the snack AND want to see the menu?
Vex-9: Query is redundant. You won.
Ssiri: Greedy eyesss. I approve.
The Hum: (an amused trill)
`;
