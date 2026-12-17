// Greetings, small talk (Normal and Chatty only), and things said while acting. Format and rules: see talk.js.
export const OTHER = `
# greet_up
warm: Hello again! I believe I'm {amt} ahead of you, all told. Coffee?
gruff: I'm up {amt} on you. Just so you know.
nerdy: For the record, I'm up {amt} on you overall. Small sample.
friendly: Hey! I'm up {amt} on you! Let's keep it that way!
nervous: Hi. I think I'm up {amt} on you. Please don't take it back.
showman: My favorite investor! {Amt} and counting!
quiet: Up {amt} on you. Hi.
cocky: {Amt} up on you all-time. Ready to make it more?
oldtimer: You're into me for {amt}. I keep books.
cool: Evening. I'm {amt} up on you. Not that I checked.
Dot: You owe me {amt} in spirit. Sit up straight.
Rosa: I'm up {amt} on you! Dinner was nice. Thank you for paying.
Marty: My best customer! {Amt} and never a complaint!
Eli: I'm up {amt} on you. I'd like to quit while I'm ahead. I won't.
Mei: Hello. I'm {amt} ahead. Sorry.
Hank: {Amt} in my favor, as of last time.

# greet_down
warm: There you are. You've had {amt} off me, you know.
gruff: You've got {amt} of mine. I want it back.
nerdy: I'm down {amt} to you overall. I've been reviewing.
friendly: You! You've got {amt} of my money! Get in here!
nervous: Hi. I'm down {amt} to you. I've been practicing.
showman: The villain returns, {amt} richer at my expense!
quiet: Down {amt} to you. Hi.
cocky: You're up {amt} on me. Enjoy your last day of that.
oldtimer: You're {amt} to the good against me. Let's see about that.
cool: You're up {amt} on me. I did check.
Dot: You've got {amt} of my pocket money. I haven't forgotten.
Gus: {Amt}. That's what you owe me. Sit down.
Tomás: Down {amt} to you. Basically a loan.
Bev: You've got {amt} of my snack budget!
Eli: You're up {amt} on me. I've prepared a counterclaim.
Hank: {Amt} in your favor. I have it written down.
Mei: You have {amt} of mine. It's fine. I'm patient.

# small_talk
warm: Is anyone hungry? There's plenty. | Such a nice group tonight. | Somebody remind me to send that recipe. | Is it me, or is it warm in here?
gruff: Long day. | My knees say rain tomorrow. | Who's got the thermostat set to "attic"? | Less talking, more dealing.
nerdy: There are 1,326 possible starting hands. I've liked about nine. | A royal flush is about one in 650,000. | I started tracking my sleep. It's worse than my poker. | Every shuffle is probably a first in history. I love that.
friendly: Who brought the good chips? The salsa kind. | Best part of my week, honestly. | Anybody see a good movie lately? | I told everyone at work I was coming here.
nervous: Sorry, is it my turn? No? Okay. | Am I holding these right? | Is it hot in here or is it me? | Remind me how long a tournament takes?
showman: Tonight feels like a big night! | I once played someone who ate their cards. Long story. | You should have seen me in my prime! | If these walls could talk, they'd ask for a loan.
quiet: Quiet night. | Good game so far. | Mm. | Nice chips.
cocky: Somebody's got to win. Might as well be me. | I watched a video on this exact spot. | I slept four hours and I'm still the best one here. | You all play a lot slower than online.
oldtimer: We used to play for matchsticks. | Cards were thicker when I was young. | Patience. That's the whole game. | I've owned this coat longer than some of you have been alive.
cool: Long shift. This helps. | I like it when nobody's talking. Carry on. | Whose idea was decaf? | I have to be up at six. I won't be.
Dot: I had a student who counted cards. In the third grade. | I still grade things in my head. All of you are passing. Mostly. | Who can tell me what today's lesson was? | I've been humming all evening. Did you notice when?
Rosa: Come by the restaurant. I'll feed you something proper. | My kitchen's quieter than this, and it's on fire half the time. | I changed the menu this week. Everyone complained. Everyone ate. | You can tell everything about a person by how they tip.
Gus: Concrete came late again. Whole day shot. | Guy on my crew put a window in upside down today. | I been up since four-thirty. | My truck's worth more than this table. Barely.
Walt: You would not believe what I pulled out of a drain today. | Nobody flush anything but paper. That's free advice. | This beer's earning its keep. | Three calls today. All of them "a small leak." None of them were.
Priya: I wrote a little program for this. It says I should go home. | My pipeline broke at five today. Nobody noticed but me. | I have a spreadsheet for groceries. I'm not ashamed. | I don't trust any number that ends in a zero.
Marty: I once sold a convertible in a snowstorm. | My wife thinks I'm at bowling. | Fella traded in a car with a goat in it. True story. | The trick to selling is you let them talk.
Bev: We're reading a murder mystery. I think it's the sister. | Book club's down to four. One of them only comes for the wine. | I cried at a commercial today. A tire commercial. | If anyone wants a book, I have about nine hundred.
Lena: I have a chapter due. I'm choosing to be here. | My advisor thinks I'm at the library. | I made flash cards for poker. Is that weird? | I've had more coffee than food today.
Eli: I billed eleven hours today and remember two of them. | Somebody replied-all today. I'm still recovering. | I read the house rules twice. They're quite good. | My suit's in the car. I don't want to talk about it.
Ray: I had a horse once. Well, a piece of a horse. | This hat's been to Reno eleven times. It's up four. | My lucky number's seven. And two. | I never bet what I can't borrow.
Duke: I closed on a duplex today. Lovely bones. Awful plumbing. | This watch doesn't even tell good time. It tells a story. | I bought a boat. I don't like water. | Never fall in love with a building.
Sol: Long drive here. | I like this chair. | It's nice out. | Good coffee.
Tomás: Online I'd have played forty hands by now. | I have this on three screens at home. | Somebody called me a fish last night. I screenshotted it. | My chair at home has lights in it.
Hank: I had a ham sandwich. It was fine. | I did taxes for forty years. This is more relaxing. | Haven't changed my lucky pencil since 1988. | I'm usually asleep by now.
Keisha: Full moon this week. You don't want to know. | Somebody at work asked me to look at a rash. At the vending machine. | I've been on my feet for twelve hours. This chair is everything. | Wash your hands, people.
Mei: It's nearly the end of the quarter. I'm hiding here. | I balanced a budget today. It didn't want to be balanced. | I brought oranges. Please take one. | I don't gamble. I just do this.
`;
// Said while betting, calling or folding. Bets: confident talk mostly goes with strong hands, polite small talk
// with weak ones ("bet_bluff_polite"), so keep each kind in its own style: it's one of the game's tells.
export const ACTING = `
# greet_new
any: Good to meet you. | Plenty of room. Sit anywhere that's empty.
warm: Oh, a new face! Are you hungry? | Come in, come in. We don't bite.
gruff: New face. Let's see what you got. | You know how to play, right?
nerdy: New player. I know nothing about you yet. Fun. | Hi. I'll need about a hundred hands to work you out.
friendly: Hi! I'm so glad you came! | New friend! Sit, sit!
nervous: Hi. I'm still learning too. | Oh good, I'm not the newest anymore.
showman: Fresh talent! Welcome to the show! | A stranger rides into town!
quiet: Hi. | Welcome.
cocky: New here? This'll be fun. For me. | Welcome. Don't take it personally.
oldtimer: Evening. Pull up a chair. | New, huh? Watch your chips.
cool: Hey. Good luck tonight. | Hi. Don't believe anything they tell you about me.

# greet_return
any: You came back. Good. | There's your chair.
warm: I was hoping it was you. | Back again! I've got a plate with your name on it.
gruff: You again. Good. | Sit. I've got plans for you.
nerdy: Welcome back. I've been going over our hands. | Hello again. I have new theories.
friendly: You made it! | Yes! I was hoping you'd be here!
nervous: Oh good, somebody I know. | Hi! I've been practicing.
showman: Look who's returned for the sequel! | The table's complete!
quiet: Good to see you. | Hey.
cocky: Back already? Brave. | Round two. Well, whatever round this is.
oldtimer: Back again. Good. | Thought you might turn up.
cool: Hey, you. | Look what the cat dragged in.

# bet_strong
any: I like my chances. | Let's put some money in there. | This one's worth something.
warm: I do like this hand, dear. | I think I'd better bet.
gruff: This is gonna cost you. | I've got it. Find out. | Put your money where your mouth is.
nerdy: I'm happy with this price. | I'd call this a value bet.
friendly: Ooh, I like this one! | I've got something! I've really got something!
nervous: I think I'm supposed to bet this one. | I have a good feeling. That's new.
showman: Step right up! | Big hand, big bet! | The stakes are rising!
quiet: I like it. | Bet.
cocky: Pay to see it. | I'd fold if I were you. Please don't. | Come on, look me up.
oldtimer: I've been waiting for this one. | That's a real bet.
cool: I'm comfortable here. | I'd think about this one.

# bet_weak
any: Just trying to keep it interesting. | This is probably silly.
friendly: I don't know what I'm doing!
showman: A little something for the pot. Nothing serious.
gruff: Eh. Little bet.
cocky: I'm just messing around here.
warm: Just a small one, to keep us awake.
cool: I've got nothing better to do.
oldtimer: Just seeing who's awake.

# bet_bluff_polite
any: Good luck, all. | There we go. | That's my bet.
warm: There you are. Take your time.
nervous: That's... yes. That's my bet. | Um. This much.
friendly: Your turn! | Good luck!
gruff: Bet. | Your turn.
quiet: Bet.
cool: Over to you. | Take your time.
nerdy: That should do it. | Over to you.
showman: The floor is yours.
cocky: Over to you. | Whenever you're ready.
oldtimer: Up to you. | There.

# call_curious
any: I want to see. | All right, show me. | I'm not folding that.
warm: Oh, go on. I'll look. | I'd never forgive myself if I didn't look.
gruff: I'm looking. | Show me.
nerdy: The price is fair. I'll call. | I need to know. For my notes.
friendly: I can't help it! Call! | I'm nosy! Call!
nervous: I'll call. I think I'll call. I'm calling. | I can't believe I'm doing this.
showman: Let the cards decide! | My curiosity has a price, and you've met it!
quiet: Call. | I'll look.
cocky: I'm not buying it. | Nope. Call.
oldtimer: I'll pay to see it. | Let's have a look.
cool: Sure. Show me. | I'm curious.

# call_grudge
any: I remember last time. | Not twice.
warm: You've had your fun with me. I'll look this time.
gruff: I owe you one. Call. | You're not doing that to me twice.
nervous: You got me before. I'm calling this time.
friendly: Oh no you don't! Call!
showman: I've been waiting for this! Call!
cocky: I know what you're about. Call.
oldtimer: I've got a long memory. Call.
cool: We've been here before. Call.
nerdy: You've got a history. Call.
quiet: Not again. Call.

# fold_grumble
any: That's enough for me. | I'll sit this one out.
warm: I'll leave you to it.
gruff: I'm not paying that. | Take it.
nerdy: Wrong price. Fold.
friendly: Okay, okay, I'm out!
nervous: I don't like this. Fold.
showman: I shall live to fight another day!
quiet: Out. | Fold.
cocky: Boring. Fold.
oldtimer: Not worth it.
cool: Pass. | Not for me.

# rival_jab
any: Of course it's you. | Us two again.
warm: You and I do keep meeting like this.
gruff: You. It's always you.
nerdy: Statistically, it was going to be you.
friendly: Us again! I love this!
nervous: It's you again. It's always you.
cocky: Us again. You know how this goes.
oldtimer: You and me. Like old times.
cool: We have to stop meeting like this.
showman: My old adversary!
`;
