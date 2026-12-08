// The Far Table: a secret tournament against creatures from elsewhere, opened by cleaning out a cash game.
// Each alien plays real poker (an ordinary archetype underneath) but looks, talks and acts like nothing at the kitchen table.

export const FAR_TABLE = {
  id: 'far', name: 'The Far Table',
  blurb: 'Nobody remembers the drive here. The chips hum faintly. Five players are already seated, and none of them are from around here.',
};

/** the cast: name, body plan, colour, the archetype that drives their play, and how they talk */
export const ALIENS = [
  { name: 'Zorbl', kind: 'blob', hue: 128, arch: 'station', skill: .45, label: 'Gelatinous absorber',
    blurb: 'A cheerful green jelly with one enormous eye. Absorbs every bet put in front of it. Every single one.' },
  { name: 'Vex-9', kind: 'insect', hue: 190, arch: 'grinder', skill: .82, label: 'Chrome calculator',
    blurb: 'Four eyes, two mandibles, zero wasted motion. Has computed your range before you have.' },
  { name: 'Mother Quill', kind: 'bird', hue: 32, arch: 'omc', skill: .7, label: 'Ancient waiter',
    blurb: 'Older than most stars. Folds for a hundred years, then strikes once.' },
  { name: 'Grumblo', kind: 'rock', hue: 24, arch: 'weaktight', skill: .5, label: 'Nervous boulder',
    blurb: 'A pile of warm stones that grinds audibly when worried. Worried often.' },
  { name: 'Ssiri', kind: 'serpent', hue: 285, arch: 'lagfish', skill: .66, label: 'Hypnotic bluffer',
    blurb: 'Purple scales, spiral eyes, a voice like silk on glass. Bets as if the outcome were already decided.' },
  { name: 'Pip-Pip-Pip', kind: 'trio', hue: 330, arch: 'gambler', skill: .3, label: 'Three of them, one stack',
    blurb: 'Three fuzzy orbs who share one chip stack and never agree. Usually agree to go all-in.' },
  { name: 'The Hum', kind: 'jelly', hue: 220, arch: 'thinker', skill: .78, label: 'Floating chord',
    blurb: 'A drifting bell of light that speaks in tones. Somehow you always understand it.' },
];

// what they say: grouped by situation; {you} becomes your name, sometimes mangled
const L = {
  Zorbl: {
    greet: ['Blorp! Hello, small dry one.', 'Zorbl is here! Zorbl brought snacks. Zorbl ate the snacks.', 'Again with {you}! Zorbl remembers your shape.'],
    strong: ['Zorbl puts in many chips. Zorbl feels very round today.', 'Big wobble!'], soft: ['A small offering. Plip.', 'Zorbl bets. Zorbl is not sure why.'],
    call: ['Zorbl absorbs this.', 'Gloop. Yes. Calling.', 'Zorbl must see. Zorbl is mostly eye.'], fold: ['Zorbl releases these cards. They were sticky anyway.'],
    win: ['Zorbl grows!', 'Delicious chips.'], lose: ['Zorbl is a little flatter now.', 'Ow. In the jelly.'],
    read: ['Zorbl has watched {you}. Zorbl has many thoughts. Mostly about snacks.'], any: ['Blorp.', 'Is this the game where cards are food? No? Okay.'],
  },
  'Vex-9': {
    greet: ['Greeting protocol: hello.', 'Human {you}. Prior data loaded.', 'Your species folds 61 percent of the time. Proceed.'],
    strong: ['Value extraction in progress.', 'Wager sized to optimum.'], soft: ['Probe.', 'A small test.'],
    call: ['Pot odds sufficient.', 'Calling. Updating your file.'], fold: ['Negative expectation. Discarding.'],
    win: ['As computed.', 'Variance favored the correct line.'], lose: ['Anomaly logged.', 'Statistically irrelevant. Statistically irritating.'],
    read: ['Your raises correlate with strength at 0.87, {you}.', 'Pattern detected. You bluff after losing.'], any: ['Click. Click-click.'],
  },
  'Mother Quill': {
    greet: ['Sit, little one. The cards are older than both of us.', 'Ah. {you}. I recall your feathers. You had none.'],
    strong: ['Now.', 'The wind has turned.'], soft: ['A pebble, tossed.'],
    call: ['I will see it.', 'Patience has a price. I will pay it.'], fold: ['Not this season.'],
    win: ['Everything returns to the nest.', 'Slowly, then all at once.'], lose: ['Even the eldest misjudge the sky.'],
    read: ['You hurry, {you}. The young always hurry.'], any: ['*rustles*', 'I have waited longer than this.'],
  },
  Grumblo: {
    greet: ['*grinding* ...hello.', 'Grumblo is fine. Grumblo is very fine. *crack*'],
    strong: ['Grumblo... bets. Big. Sorry.', '*rumble* This is a good one.'], soft: ['A little bet. A pebble bet.'],
    call: ['*nervous grinding* ...call.', 'Grumblo calls. Grumblo regrets.'], fold: ['Too scary. Grumblo folds.', '*small avalanche* no.'],
    win: ['Grumblo won? Grumblo won!', '*happy rumbling*'], lose: ['*a pebble falls off*', 'Grumblo knew it.'],
    read: ['You are very aggressive, {you}. Grumblo is worried about you. Mostly about Grumblo.'], any: ['*creak*'],
  },
  Ssiri: {
    greet: ['Sssit closer, {you}. Closer.', 'I have been waiting for you. Ssspecifically.'],
    strong: ['Look into the chipsss.', 'You will fold now. You are getting very sleepy.'], soft: ['Jussst a little.', 'Hardly anything at all. Hardly.'],
    call: ['I’ll sssee that.', 'Interesting. Interessssting.'], fold: ['Not worth the venom.'],
    win: ['It was always going to be mine.', 'Ssso predictable.'], lose: ['...noted.', 'You will not do that twice.'],
    read: ['You blink when you are weak, {you}.'], any: ['Hssss.', 'The spiral sees all.'],
  },
  'Pip-Pip-Pip': {
    greet: ['HI! hi. hello!', 'We voted. Two to one. We are happy to be here.'],
    strong: ['ALL OF IT! no, wait. YES ALL OF IT!', 'Pip says raise! Pip says raise! Pip says... fine, raise.'], soft: ['A tiny one! for luck!'],
    call: ['We call! (Pip did not agree.)', 'Call call call!'], fold: ['Pip folded without asking. Typical Pip.'],
    win: ['WE WON! we won. WE WON!', 'Group hug!'], lose: ['This is Pip\'s fault.', 'It was Pip. It is always Pip.'],
    read: ['{you} looks nervous! Pip says so. Pip says Pip says so.'], any: ['*three tiny gasps*', 'pip.'],
  },
  'The Hum': {
    greet: ['♪ a low, welcoming chord ♪', '♪ hmmm ♪ ...{you}. Again.'],
    strong: ['♪ a rising tone ♪', '♪ certain ♪'], soft: ['♪ a single soft note ♪'],
    call: ['♪ curious ♪', '♪ hmm? ♪'], fold: ['♪ a descending sigh ♪'],
    win: ['♪ resolution ♪', '♪ the chord completes ♪'], lose: ['♪ dissonance ♪', '♪ a sour note, quickly hushed ♪'],
    read: ['♪ the same three notes you play when you bluff ♪'], any: ['♪ ... ♪'],
  },
};
// which group of lines fits each moment the game asks for
const GROUP = sit => /^greet/.test(sit) ? 'greet' : sit === 'bet_strong' || sit === 'bet_weak' ? 'strong' : sit === 'bet_bluff_polite' ? 'soft'
  : /^call|rival|callback|friend/.test(sit) ? 'call' : /fold/.test(sit) ? 'fold'
  : /win|show_bluff|needle|seven/.test(sit) ? 'win' : /beat|bluffed|lose|tilt|bust/.test(sit) ? 'lose' : /^adapt/.test(sit) ? 'read' : 'any';
export function alienLines(name, sit) { const l = L[name]; if (!l) return []; const g = GROUP(sit); return l[g]?.length ? l[g] : []; }

// ------------------------------------------------------------------ portraits (drawn, no artwork needed)
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
function eye(x, y, r, h, pupil = .45) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffbe9"/><circle cx="${x}" cy="${y}" r="${r * .62}" fill="${hsl(h, 80, 40)}"/><circle cx="${x + r * .1}" cy="${y + r * .05}" r="${r * pupil * .62}" fill="#05050a"/><circle cx="${x - r * .25}" cy="${y - r * .3}" r="${r * .18}" fill="#fff"/>`;
}
const BODIES = {
  blob: h => `<path d="M18 96 C12 70 22 38 50 34 C78 38 88 70 82 96Z" fill="${hsl(h, 60, 45, .9)}"/><path d="M30 60 C36 48 44 44 50 44" stroke="${hsl(h, 70, 75, .6)}" stroke-width="4" fill="none" stroke-linecap="round"/>${eye(50, 62, 15, 190, .5)}<path d="M40 84 Q50 90 60 84" stroke="${hsl(h, 60, 22)}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="28" cy="80" r="3" fill="${hsl(h, 70, 70, .5)}"/><circle cx="70" cy="50" r="2.5" fill="${hsl(h, 70, 70, .5)}"/>`,
  insect: h => `<path d="M20 100 L30 74 L70 74 L80 100Z" fill="${hsl(h, 15, 35)}"/><ellipse cx="50" cy="52" rx="24" ry="28" fill="${hsl(h, 18, 62)}"/><ellipse cx="50" cy="48" rx="20" ry="22" fill="${hsl(h, 20, 72)}" opacity=".5"/><path d="M40 26 L30 8 M60 26 L70 8" stroke="${hsl(h, 15, 50)}" stroke-width="2.5"/><circle cx="30" cy="8" r="3" fill="${hsl(h, 80, 60)}"/><circle cx="70" cy="8" r="3" fill="${hsl(h, 80, 60)}"/>
    ${[[39, 44], [61, 44], [42, 56], [58, 56]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${i < 2 ? 7 : 5}" ry="${i < 2 ? 5 : 3.5}" fill="${hsl(h, 90, 50)}"/><ellipse cx="${x - 1.5}" cy="${y - 1.5}" rx="1.6" ry="1.1" fill="#fff"/>`).join('')}<path d="M44 70 L40 80 M56 70 L60 80" stroke="${hsl(h, 15, 30)}" stroke-width="3" stroke-linecap="round"/>`,
  bird: h => `<path d="M24 100 C26 76 36 66 50 66 C64 66 74 76 76 100Z" fill="${hsl(h, 35, 30)}"/>${[...Array(7)].map((_, i) => `<path d="M50 30 Q${32 + i * 6} 6 ${28 + i * 7} ${12 + Math.abs(3 - i) * 4}" stroke="${hsl(h + i * 6, 70, 55)}" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}<ellipse cx="50" cy="48" rx="19" ry="22" fill="${hsl(h, 30, 55)}"/>${eye(42, 44, 5.5, 45)}${eye(58, 44, 5.5, 45)}<path d="M44 54 L50 74 L56 54Z" fill="${hsl(40, 80, 55)}"/><path d="M36 34 Q50 28 64 34" stroke="${hsl(h, 25, 35)}" stroke-width="2" fill="none"/>`,
  rock: h => `<path d="M14 100 L20 66 L36 50 L60 46 L80 60 L88 100Z" fill="${hsl(h, 12, 38)}"/><path d="M26 58 L34 40 L52 30 L70 36 L76 54 L62 62 L40 64Z" fill="${hsl(h, 14, 48)}"/><path d="M36 42 L44 50 M64 40 L58 50 M30 80 L46 74 L52 86 M66 72 L76 84" stroke="${hsl(h, 10, 26)}" stroke-width="2" fill="none"/>${eye(44, 47, 4, 30, .6)}${eye(60, 46, 4, 30, .6)}<path d="M44 57 Q52 54 60 57" stroke="${hsl(h, 10, 22)}" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="82" cy="40" r="4" fill="${hsl(h, 12, 44)}"/>`,
  serpent: h => `<path d="M36 100 C30 86 40 74 50 70 C62 66 70 80 64 100Z" fill="${hsl(h, 45, 30)}"/><path d="M30 46 C30 24 70 24 70 46 C70 62 58 70 50 70 C42 70 30 62 30 46Z" fill="${hsl(h, 50, 42)}"/>${[...Array(6)].map((_, i) => `<path d="M${36 + (i % 3) * 10} ${30 + Math.floor(i / 3) * 8} q4 3 8 0" stroke="${hsl(h, 50, 58)}" stroke-width="1.5" fill="none"/>`).join('')}
    ${[40, 60].map(x => `<circle cx="${x}" cy="48" r="7" fill="${hsl(55, 90, 60)}"/><path d="M${x} 48 m0 -5 a5 5 0 1 1 -4 3 a3 3 0 1 1 3 -1" stroke="#1a0b24" stroke-width="1.4" fill="none"/>`).join('')}<path d="M50 62 L50 70 L46 76 M50 70 L54 76" stroke="${hsl(350, 80, 55)}" stroke-width="1.6" fill="none"/>`,
  trio: h => [[30, 62, 15], [70, 62, 15], [50, 40, 14]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r + 2}" fill="${hsl(h + i * 40, 70, 60, .35)}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${hsl(h + i * 40, 65, 58)}"/>${eye(x - 4, y - 2, 3.4, 200, .55)}${eye(x + 4, y - 2, 3.4, 200, .55)}<path d="M${x - 4} ${y + 6} Q${x} ${y + 9} ${x + 4} ${y + 6}" stroke="#40122a" stroke-width="1.6" fill="none" stroke-linecap="round"/>`).join('') + '<path d="M50 96 L30 78 M50 96 L70 78 M50 96 L50 55" stroke="#ffffff22" stroke-width="1"/>',
  jelly: h => `${[...Array(7)].map((_, i) => `<path d="M${30 + i * 6.5} 60 q${i % 2 ? 5 : -5} 14 0 ${22 + (i % 3) * 6}" stroke="${hsl(h + i * 8, 90, 70, .7)}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`).join('')}<path d="M22 60 C22 28 78 28 78 60 C70 56 60 64 50 60 C40 64 30 56 22 60Z" fill="${hsl(h, 80, 62, .75)}"/><path d="M30 46 C34 36 44 32 52 32" stroke="#ffffff99" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="50" cy="48" r="5" fill="#fff" opacity=".9"/><circle cx="50" cy="48" r="10" fill="#fff" opacity=".18"/>`,
};
export function alienPortrait(look, size = 60) {
  const h = look.hue ?? 180, body = (BODIES[look.alien] ?? BODIES.blob)(h);
  const id = 'sp' + Math.round(h);
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><defs><radialGradient id="${id}" cx="50%" cy="35%" r="80%"><stop offset="0" stop-color="#1d1638"/><stop offset="1" stop-color="#05040c"/></radialGradient></defs>
    <rect width="100" height="100" fill="url(#${id})"/><circle cx="14" cy="18" r=".9" fill="#fff"/><circle cx="84" cy="12" r="1.1" fill="#cfe"/><circle cx="90" cy="70" r=".8" fill="#fff"/><circle cx="8" cy="64" r=".7" fill="#fdf"/>${body}</svg>`;
}
