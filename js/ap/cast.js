// Who the APs are. Archetypes are calibrated to the research targets
// (Report 1 A1; Report 3 #4/#5). Characters = archetype + personal traits +
// signature lines + sizing/timing habits + voice + portrait spec.
import { RNG } from '../engine/cards.js';
import { STYLES, QUIRKS, DIAL_DEFAULTS, LIKE_DEFAULTS } from './styles.js';
export { STYLES, QUIRKS };

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

// Base tendencies per archetype. looseness is the dial for hands played (measured VPIP lands ~.08 above it: misjudged
// hand strength, small-blind completes and limped pots add hands). Targets: station .50, weekend .38, wild .45,
// cautious .18, rock .14, casino reg .25, sharp .27, action .58, social .34; aggression≈how often bets/raises vs calls.
// skill: 0 = clueless rec … 1 = strong regular. lambda = weight of the "what would a person like me do" anchor.
export const FAMILIES = {
  station:   { label: 'Calling station', blurb: 'Plays lots of hands, hates folding, rarely raises.', looseness: 0.42, aggression: 0.14, bluff: .07, stick: .88, foldShift: -.18, skill: [.12, .30], limp: .75, raiseGate: true, cbet: .35, barrel: .25, threeBet: .02, posAware: .1, lambda: 2.2, tempo: .45 },
  weekend:   { label: 'Weekend warrior', blurb: 'Friendly, plays a lot of hands, bets big with big hands, calls a lot.', looseness: 0.29, aggression: 0.28, bluff: .14, stick: .62, foldShift: -.08, skill: [.25, .42], limp: .55, raiseGate: true, cbet: .55, barrel: .3, threeBet: .03, posAware: .2, lambda: 1.8, tempo: .45 },
  lagfish:   { label: 'Wild aggressive', blurb: 'Raises and bluffs a lot; big late bets are usually real.', looseness: 0.34, aggression: 0.66, bluff: .55, stick: .5, foldShift: .0, skill: [.18, .38], limp: .15, raiseGate: false, cbet: .8, barrel: .55, threeBet: .12, posAware: .25, lambda: 1.6, tempo: .3 },
  weaktight: { label: 'Cautious', blurb: 'Plays few hands, folds to pressure, bets too much to end hands early.', looseness: 0.1, aggression: 0.35, bluff: .06, stick: .22, foldShift: .16, skill: [.25, .4], limp: .35, raiseGate: true, cbet: .6, barrel: .25, threeBet: .02, posAware: .25, lambda: 1.8, tempo: .65 },
  omc:       { label: 'Old-school rock', blurb: 'Waits for big hands. When this one raises, believe it.', looseness: 0.13, aggression: 0.42, bluff: .03, stick: .3, foldShift: .08, skill: [.4, .55], limp: .45, raiseGate: true, cbet: .7, barrel: .35, threeBet: .04, posAware: .3, lambda: 1.6, tempo: .6 },
  grinder:   { label: 'Casino regular', blurb: 'Few weaknesses. Plays more hands when acting last, bets even when only a little ahead, picks bluffs carefully.', looseness: 0.3, aggression: 0.62, bluff: .32, stick: .34, foldShift: .02, skill: [.62, .8], limp: .05, raiseGate: false, cbet: .68, barrel: .45, threeBet: .09, posAware: .85, lambda: .6, tempo: .5 },
  thinker:   { label: 'Sharp regular', blurb: 'Thinks a level deeper, hard to read, adjusts fast.', looseness: 0.26, aggression: 0.62, bluff: .36, stick: .3, foldShift: .04, skill: [.82, .95], limp: .03, raiseGate: false, cbet: .62, barrel: .48, threeBet: .11, posAware: .95, lambda: .3, tempo: .55 },
  gambler:   { label: 'Action player', blurb: 'Here to gamble: plays most hands, loves big pots.', looseness: 0.43, aggression: 0.45, bluff: .35, stick: .75, foldShift: -.12, skill: [.1, .25], limp: .4, raiseGate: false, cbet: .65, barrel: .4, threeBet: .06, posAware: .1, lambda: 1.9, tempo: .3 },
  social:    { label: 'Social player', blurb: 'Here for the company. Chatty, calls out of curiosity, rarely bluffs.', looseness: 0.23, aggression: 0.22, bluff: .1, stick: .68, foldShift: -.1, skill: [.2, .35], limp: .6, raiseGate: true, cbet: .45, barrel: .2, threeBet: .02, posAware: .15, lambda: 2.0, tempo: .5 },
};
// Every arch key a character can carry: the nine families (still used by the Far Table aliens and old saves)
// and the 45 specific styles (styles.js), each merged over its family's numbers.
export const ARCHETYPES = { ...Object.fromEntries(Object.entries(FAMILIES).map(([k, v]) => [k, { ...v, family: k }])) };
for (const [k, st] of Object.entries(STYLES)) ARCHETYPES[k] = { ...FAMILIES[st.family], ...st.over, label: st.label, blurb: st.blurb, family: st.family, style: k };
export const familyOf = arch => ARCHETYPES[arch]?.family ?? arch;
export const stylesOf = fam => Object.keys(STYLES).filter(k => STYLES[k].family === fam);

// Sizing policy by hand class (fraction of pot). Recreational gaps are wide (tells); regs compress.
const SIZING_BASE = { nuts: .85, strong: .7, medium: .4, draw: .45, air: .5 };

// Signature lines (Report 3, S1–S24). Each AP gets 1–2.
export const SIGNATURES = {
  S1: 'limit-style monster (small bets with big hands)',
  S2: 'min-raise with value',
  S3: 'cheap triple-barrel bluff',
  S4: 'river overbet/jam = very strong',
  S6: 'protection bet on wet boards',
  S7: 'small river block bet with medium hands',
  S8: 'check-raise = two pair+',
  S10: 'big c-bet, jams over a raise with an overpair',
  S11: 'one-and-done c-bet',
  S12: 'small freeze donk with medium hands',
  S14: 'limp-reraise with premiums',
  S15: 'check-calls down with any pair',
  S16: 'scared check on scary rivers',
  S17: 'leads out into the raiser when the flop hits',
  S18: 'bets whenever checked to',
  S19: 'calls the flop in position, bets the turn when checked to',
  S20: 'rare raise = the nuts',
};
const ARCH_SIGNATURES = {
  station: ['S15', 'S2', 'S7', 'S16'], weekend: ['S1', 'S2', 'S7', 'S16'], lagfish: ['S3', 'S10', 'S4'],
  weaktight: ['S6', 'S16', 'S11'], omc: ['S14', 'S20', 'S8', 'S2'], grinder: ['S11', 'S8', 'S6'],
  thinker: ['S8', 'S6'], gambler: ['S4', 'S10', 'S12'], social: ['S15', 'S7', 'S12', 'S1'],
};
const TIMING_HABITS = ['snap_check_weak', 'tank_then_strong', 'snap_bet_bluff', 'quick_call_draw', 'even'];

// Hand-authored regulars. More characters are generated procedurally (rotation).
export const AUTHORED = [
  { name: 'Dot', arch: 'hawk', skill: .5, voice: 'warm', bio: 'Retired schoolteacher. Patient, notices everything, hums when she likes her hand.', look: { age: 70, sex: 'f', hair: 'bun', hairColor: '#d8d4cc', skin: 2, glasses: true, shirt: '#7a5c8f' }, traits: { volatility: .2, closure: .3, credulity: .5, chattiness: .45 }, drinker: false, quirks: ['river_shy'] },
  { name: 'Gus', arch: 'pushback', skill: .3, voice: 'gruff', bio: 'Construction foreman. Loud, proud, will not be pushed around.', look: { age: 48, sex: 'm', hair: 'short', hairColor: '#3b2a1e', skin: 1, beard: true, shirt: '#b5523b' }, traits: { volatility: .8, ego: .9, lossSensitivity: .85, chattiness: .75 }, drinker: true, quirks: ['bb_hero', 'sore_loser'] },
  { name: 'Priya', arch: 'quant', skill: .9, voice: 'nerdy', bio: 'Data engineer. Counts every card that could help, thinks a step ahead, gives very little away.', look: { age: 31, sex: 'f', hair: 'long', hairColor: '#1c1412', skin: 4, glasses: true, shirt: '#2f5d7c' }, traits: { volatility: .25, closure: .2, chattiness: .3 }, drinker: false, quirks: ['cool_customer'] },
  { name: 'Marty', arch: 'see_it', skill: .2, voice: 'friendly', bio: 'Retired car salesman. Here for the stories. Calls "just to see."', look: { age: 64, sex: 'm', hair: 'bald', hairColor: '#9a9a9a', skin: 0, shirt: '#3f7a4a' }, traits: { chattiness: .95, volatility: .35, credulity: .45 }, drinker: true, quirks: ['any_king', 'limp_lover'] },
  { name: 'Lena', arch: 'nervous', skill: .3, voice: 'nervous', bio: 'Grad student, third time playing. Careful, nervous, learning fast.', look: { age: 25, sex: 'f', hair: 'bob', hairColor: '#a8642e', skin: 0, shirt: '#e0a03c' }, traits: { volatility: .55, adaptability: .85, closure: .2, chattiness: .45 }, drinker: false, quirks: ['slow_starter'] },
  { name: 'Ray', arch: 'lucky', skill: .2, voice: 'showman', bio: 'Old-school gambler with a lucky hand (7-2!) and a short fuse.', look: { age: 58, sex: 'm', hair: 'slick', hairColor: '#2a2a2a', skin: 2, beard: true, shirt: '#8a1f2b', hat: 'fedora' }, traits: { volatility: .85, ego: .75, lossSensitivity: .9, chattiness: .85, superstition: .9 }, drinker: true, petHands: ['5,0'], quirks: ['sore_loser'] },
  { name: 'Sol', arch: 'steady', skill: .75, voice: 'quiet', bio: 'Quiet regular. Hard to read, slow to get rattled.', look: { age: 42, sex: 'm', hair: 'short', hairColor: '#111', skin: 5, shirt: '#3a3f4a' }, traits: { volatility: .15, chattiness: .12 }, drinker: false, quirks: ['river_bluffer'] },
  { name: 'Tomás', arch: 'online_kid', skill: .38, voice: 'cocky', bio: 'Learned online. Aggressive, bets too much, loses his cool when it doesn\'t work.', look: { age: 27, sex: 'm', hair: 'curly', hairColor: '#1a120c', skin: 3, shirt: '#22323f', hat: 'cap' }, traits: { volatility: .7, ego: .7, chattiness: .6 }, drinker: true, quirks: ['button_thief', 'sore_loser'] },
  { name: 'Bev', arch: 'chatterbox', skill: .25, voice: 'friendly', bio: 'Book-club organizer. Plays for the company, gets restless folding.', look: { age: 55, sex: 'f', hair: 'curly', hairColor: '#c9a15a', skin: 1, glasses: true, shirt: '#c9577a' }, traits: { chattiness: .9, patience: .2 }, drinker: true, quirks: ['night_owl'] },
  { name: 'Hank', arch: 'coffee', skill: .45, voice: 'oldtimer', bio: 'Ex-accountant. Waits for aces. Waits some more.', look: { age: 73, sex: 'm', hair: 'side', hairColor: '#cfcfcf', skin: 1, glasses: true, shirt: '#6b6152', hat: 'flatcap' }, traits: { patience: .95, adaptability: .25, chattiness: .3 }, drinker: false, quirks: ['river_shy'] },
  { name: 'Keisha', arch: 'isolator', skill: .7, voice: 'cool', bio: 'Nurse who plays the casino on her nights off. Disciplined and dry-witted.', look: { age: 36, sex: 'f', hair: 'braids', hairColor: '#120c0a', skin: 5, shirt: '#355e57' }, traits: { volatility: .3, chattiness: .45 }, drinker: false, quirks: ['button_thief'] },
  { name: 'Walt', arch: 'big_bettor', skill: .32, voice: 'gruff', bio: 'Plumber. Loves a big pot and a cold beer. Bets big when he has it.', look: { age: 51, sex: 'm', hair: 'short', hairColor: '#6b4a2f', skin: 1, beard: true, shirt: '#4a6fa5', hat: 'cap' }, traits: { chattiness: .6, volatility: .5 }, drinker: true, quirks: ['overbettor'] },
  { name: 'Mei', arch: 'ghost', skill: .85, voice: 'cool', bio: 'Accountant by day. Quietly takes everyone\'s money, apologizes for it.', look: { age: 39, sex: 'f', hair: 'long', hairColor: '#0e0b0a', skin: 3, shirt: '#5a3d6e' }, traits: { volatility: .2, chattiness: .35 }, drinker: false, quirks: ['cool_customer'] },
  { name: 'Duke', arch: 'big_spender', skill: .15, voice: 'showman', bio: 'Real-estate guy with a gold watch. Here to have fun and throw money around.', look: { age: 60, sex: 'm', hair: 'slick', hairColor: '#e2e2e2', skin: 0, shirt: '#1f1f1f' }, traits: { chattiness: .8, ego: .85, volatility: .6 }, drinker: true, quirks: ['any_king'] },
  { name: 'Rosa', arch: 'house_money', skill: .35, voice: 'warm', bio: 'Restaurant owner. Generous, loves to gamble a little, remembers everything.', look: { age: 47, sex: 'f', hair: 'long', hairColor: '#3a1f14', skin: 2, shirt: '#b8423a' }, traits: { chattiness: .7, memory: .85 }, drinker: true, quirks: ['connectors'] },
  { name: 'Eli', arch: 'overthinker', skill: .35, voice: 'nervous', bio: 'Junior lawyer. Over-thinks every decision, hates losing a big pot.', look: { age: 29, sex: 'm', hair: 'short', hairColor: '#4a3426', skin: 0, glasses: true, shirt: '#5f7d95' }, traits: { lossSensitivity: .8, closure: .7, chattiness: .35 }, drinker: false, quirks: ['river_shy'] },
];

// Name pools for procedurally generated newcomers (rotation).
// Newcomers are fixed people (so a name always comes with the same face and portrait art).
export const EXTRAS = [
  { name: 'Ana', look: { age: 34, sex: 'f', hair: 'long', hairColor: '#2a1a12', skin: 2, shirt: '#3d6b8c' }, desc: 'warm smile, dark wavy hair, denim jacket' },
  { name: 'June', look: { age: 62, sex: 'f', hair: 'bob', hairColor: '#e6e2da', skin: 0, glasses: true, shirt: '#6f8f6a' }, desc: 'silver bob, reading glasses on a chain, cardigan' },
  { name: 'Nadia', look: { age: 41, sex: 'f', hair: 'long', hairColor: '#120c0a', skin: 3, shirt: '#2a2a2a' }, desc: 'sharp features, black blazer, gold hoop earrings' },
  { name: 'Grace', look: { age: 29, sex: 'f', hair: 'curly', hairColor: '#1a100a', skin: 4, shirt: '#c97b3a' }, desc: 'natural curls, mustard sweater, playful expression' },
  { name: 'Tess', look: { age: 50, sex: 'f', hair: 'bob', hairColor: '#b83a1e', skin: 0, shirt: '#2f4f4f' }, desc: 'red hair, freckles, flannel shirt' },
  { name: 'Ivy', look: { age: 23, sex: 'f', hair: 'bun', hairColor: '#5a3a22', skin: 1, shirt: '#7a8fa8' }, desc: 'messy bun, hoodie, earbuds around her neck' },
  { name: 'Fran', look: { age: 68, sex: 'f', hair: 'curly', hairColor: '#d9d2c8', skin: 1, glasses: true, shirt: '#8a3d5c' }, desc: 'permed white hair, big glasses, floral blouse' },
  { name: 'Dee', look: { age: 45, sex: 'f', hair: 'braids', hairColor: '#0e0a08', skin: 5, shirt: '#b8a04a' }, desc: 'long braids, confident, gold necklace' },
  { name: 'Frank', look: { age: 57, sex: 'm', hair: 'short', hairColor: '#7a7470', skin: 1, shirt: '#5a4a3a' }, desc: 'gray crew cut, heavy brow, work jacket' },
  { name: 'Omar', look: { age: 38, sex: 'm', hair: 'short', hairColor: '#120c0a', skin: 3, beard: true, shirt: '#2d4a3a' }, desc: 'trimmed black beard, olive henley' },
  { name: 'Nate', look: { age: 26, sex: 'm', hair: 'side', hairColor: '#c9a25a', skin: 0, shirt: '#3a5f8f', hat: 'cap' }, desc: 'blond, backwards cap, college sweatshirt' },
  { name: 'Vic', look: { age: 52, sex: 'm', hair: 'slick', hairColor: '#1a1a1a', skin: 1, shirt: '#3a1f2b' }, desc: 'slicked-back hair, pinky ring, open-collar shirt' },
  { name: 'Arjun', look: { age: 33, sex: 'm', hair: 'short', hairColor: '#0e0a08', skin: 4, glasses: true, shirt: '#4a4f5a' }, desc: 'neat hair, wire glasses, quarter-zip pullover' },
  { name: 'Theo', look: { age: 44, sex: 'm', hair: 'curly', hairColor: '#3a2618', skin: 2, shirt: '#8a5a3a' }, desc: 'curly brown hair, easy grin, corduroy jacket' },
  { name: 'Kofi', look: { age: 61, sex: 'm', hair: 'buzz', hairColor: '#cfcfcf', skin: 5, beard: true, shirt: '#2a3f5a' }, desc: 'gray stubble beard, calm eyes, navy sweater' },
  { name: 'Carla', look: { age: 44, sex: 'f', hair: 'long', hairColor: '#1a100a', skin: 2, shirt: '#8a3a1e' }, desc: 'long dark hair, patterned silk blouse, knowing smile' },
  { name: 'Maya', look: { age: 36, sex: 'f', hair: 'long', hairColor: '#2a1a12', skin: 2, shirt: '#3d6b8c' }, desc: 'long wavy dark hair, denim jacket, hoop earrings' },
  { name: 'Lucy', look: { age: 42, sex: 'f', hair: 'long', hairColor: '#3a2214', skin: 1, shirt: '#3d5a8c' }, desc: 'big warm smile, wavy brown hair, denim jacket' },
  { name: 'Sal', look: { age: 70, sex: 'm', hair: 'bald', hairColor: '#bdbdbd', skin: 1, shirt: '#7a2a2a', hat: 'fedora' }, desc: 'old-timer, fedora, cigar in pocket, maroon vest' },
];
const NEW_NAMES = { f: EXTRAS.filter(e => e.look.sex === 'f').map(e => e.name), m: EXTRAS.filter(e => e.look.sex === 'm').map(e => e.name) };
// once everyone above is taken (a long career), strangers with these names turn up, with drawn faces
const SPARE = { f: ['Iris', 'Joan', 'Noor', 'Paula', 'Renee', 'Wanda', 'Yuki', 'Zora', 'Greta', 'Lila'], m: ['Abe', 'Cal', 'Dom', 'Felix', 'Hugo', 'Ike', 'Jonas', 'Leo', 'Moe', 'Reggie'] };
const VOICES = ['warm', 'gruff', 'nerdy', 'friendly', 'nervous', 'showman', 'quiet', 'cocky', 'oldtimer', 'cool'];
const BIO_BITS = {
  station: ['Loves to see a flop.', 'Will call "just to keep you honest."', 'Has never met a pair worth folding.'],
  weekend: ['Weekend player, big swings.', 'Bets big when it\'s good.', 'Plays for the stories.'],
  lagfish: ['Raises first, asks later.', 'Loves pressure.', 'Learned from TV poker.'],
  weaktight: ['Careful with every chip.', 'Folds to pressure.', 'New-ish to the game.'],
  omc: ['Plays only the very best hands.', 'Has seen it all.', 'A raise means a very strong hand.'],
  grinder: ['Plays the casino most weeks.', 'Solid and patient.', 'Keeps track of every session.'],
  thinker: ['Thinks a level deeper.', 'Studies the game.', 'Very hard to read.'],
  gambler: ['Here to gamble.', 'Loves big pots.', 'Money is for spending.'],
  social: ['Here for the company.', 'Talks through every hand.', 'Calls out of curiosity.'],
};
const JOBS = ['Teacher', 'Mechanic', 'Chef', 'Dentist', 'Barber', 'Electrician', 'Pharmacist', 'Realtor', 'Firefighter', 'Librarian', 'Software tester', 'Bartender', 'Retired cop', 'Florist', 'Truck driver', 'Architect', 'Nurse', 'Musician'];

function hashStr(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

/** Build a full character from a seed spec. spec.arch may be a style (styles.js) or a family. */
export function makeCharacter(spec, seed) {
  const rng = new RNG(seed ?? hashStr(spec.name));
  const A = ARCHETYPES[spec.arch];
  const ST = STYLES[spec.arch] ?? {};
  const fam = A.family;
  const skill = clamp(spec.skill ?? rng.uniform(...A.skill));
  const R = (k, lo, hi) => ST.traits?.[k] ? rng.uniform(...ST.traits[k]) : rng.uniform(lo, hi);
  const t = Object.assign({
    volatility: clamp(R('volatility', .2, .8) - (ST.traits?.volatility ? 0 : .35 * (skill - .5))),
    lossSensitivity: clamp(R('lossSensitivity', .2, 1.0) - (ST.traits?.lossSensitivity ? 0 : .2 * (skill - .5))),
    ego: R('ego', .2, .8), patience: R('patience', .3, .8),
    adaptability: clamp(R('adaptability', .3, .7) + (ST.traits?.adaptability ? 0 : .2 * (skill - .5))),
    memory: clamp(R('memory', .4, .8) + (ST.traits?.memory ? 0 : .15 * (skill - .5))),
    closure: R('closure', .15, .8),                      // need for closure: sticky first impressions
    credulity: ST.traits?.credulity ? R('credulity') : clamp(rng.gauss(.56, .08), .35, .8),      // prior that a bet is honest (Bond & DePaulo)
    chattiness: R('chattiness', .25, .8),
    selfServing: R('selfServing', .2, .8),
    superstition: ST.traits?.superstition ? R('superstition') : rng.uniform(0, .5) * (1 - skill),
    expressiveness: R('expressiveness', .3, .8),
  }, spec.traits || {});
  // learning-rate asymmetry: about half the cast are "optimistic" learners (Lefebvre et al.)
  const optimistic = rng.chance(.5);
  t.alphaPos = rng.uniform(.3, .7);
  t.alphaNeg = optimistic ? t.alphaPos * rng.uniform(.15, .4) : t.alphaPos * rng.uniform(.65, .9);
  t.lossAversion = clamp(Math.exp(rng.gauss(Math.log(1.5), .25)), 1.0, 3.0);
  t.probSensitivity = ST.traits?.probSensitivity ? R('probSensitivity') : rng.uniform(.6, .9);
  t.beta = Math.max(1.5, 2.5 + 6 * skill + rng.uniform(-.8, .8) + (ST.betaShift ?? 0));     // choice consistency (inverse temperature)
  t.level = skill > .8 ? 2 : skill > .5 ? (rng.chance(.6) ? 2 : 1) : skill > .25 ? (rng.chance(.3) ? 1 : 0) + (rng.chance(.4) ? 1 : 0) : (rng.chance(.25) ? 1 : 0);
  t.level = Math.min(2, Math.max(t.level, ST.level ?? 0));
  t.hypCapacity = Math.max(1, Math.round(1 + 4 * skill + rng.uniform(-.6, .6)));

  // tendencies with individual noise
  const jit = (x, s = .06) => clamp(x + rng.gauss(0, s));
  const base = {
    looseness: jit(A.looseness), aggression: jit(A.aggression), bluff: jit(A.bluff), stick: jit(A.stick),
    foldShift: A.foldShift + rng.gauss(0, .04), limp: jit(A.limp, .08), cbet: jit(A.cbet), barrel: jit(A.barrel),
    threeBet: clamp(A.threeBet * rng.uniform(.6, 1.5), 0, .3), posAware: clamp(A.posAware + rng.gauss(0, .1)),
  };
  // style dials and hand tastes (with a little personal noise on the numeric ones)
  const dials = { ...DIAL_DEFAULTS, ...(ST.dials || {}) };
  for (const k of ['aggPre', 'steal', 'iso', 'priceBlind', 'slowplay']) if (dials[k]) dials[k] = Math.max(0, dials[k] * rng.uniform(.75, 1.25));
  const likes = { ...LIKE_DEFAULTS, ...(ST.likes || {}) };
  const sigPool = ST.sigs ?? ARCH_SIGNATURES[fam];
  const c = { dials, likes, petHands: spec.petHands ? [...spec.petHands] : [], signatures: spec.signatures ?? rng.sample(sigPool, rng.chance(.5) ? 2 : 1),
    sizingStyle: ST.sizing ?? (fam === 'weaktight' ? 'endit_mild' : 'auto'), quirks: [], notes: [] };
  // personal quirks: one for everyone, a second for about half (aliens and explicit specs can opt out)
  if (spec.quirks !== false) {
    const pool = Object.keys(QUIRKS).filter(q => !(QUIRKS[q].skillMin > skill) && !(q === 'pet_hand' && c.petHands.length));
    const n = spec.quirks ? 0 : rng.chance(.5) ? 2 : 1;
    const picks = spec.quirks ? spec.quirks : rng.sample(pool, n);
    for (const q of picks) {
      const Q = QUIRKS[q]; if (!Q) continue;
      const v = Q.apply(c, rng);
      c.quirks.push(q);
      if (Q.note && rng.next() < Q.hint) c.notes.push(Q.note(v));
    }
  }
  if (c.traitBoost) for (const [k, v] of Object.entries(c.traitBoost)) if (!(spec.traits && k in spec.traits)) t[k] = clamp(t[k] + v);
  if (c.limpBoost) base.limp = clamp(base.limp + c.limpBoost);
  t.decay = clamp(.6 - .2 * t.memory, .4, .6);

  // sizing policy: recs wide gaps (honest), regs compressed; styles override
  const ss = c.sizingStyle;
  const gap = ss === 'honest_wide' ? 1.3 : skill > .75 ? .25 : skill > .5 ? .6 : 1.0;
  const sizing = {};
  for (const [k, v] of Object.entries(SIZING_BASE)) sizing[k] = clamp(.6 + (v - .6) * gap + rng.gauss(0, .05), .25, 1.3);
  if (ss === 'endit_mild') { sizing.strong = clamp(sizing.strong + .25, .3, 1.3); sizing.nuts = clamp(sizing.nuts + .2, .3, 1.4); }
  if (ss === 'endit') { sizing.strong = clamp(sizing.strong + .45, .3, 1.5); sizing.nuts = clamp(sizing.nuts + .4, .3, 1.6); sizing.medium = clamp(sizing.medium + .1, .25, 1); }
  if (ss === 'one_size') { const one = rng.uniform(.5, .7); for (const k in sizing) sizing[k] = clamp(one + rng.gauss(0, .015), .25, 1.3); }
  if (ss === 'small') for (const k in sizing) sizing[k] = clamp(sizing[k] * .65, .22, 1);
  if (ss === 'big') { for (const k in sizing) sizing[k] = clamp(sizing[k] + .22, .3, 1.5); sizing.nuts = clamp(sizing.nuts + .15, .3, 1.7); }
  for (const tw of [ST.tweak, c.sizingTweak]) if (tw) for (const [k, v] of Object.entries(tw)) sizing[k] = clamp(sizing[k] + v, .25, 1.8);
  const reverser = ss === 'reverse' || (ss === 'auto' && fam === 'thinker' && rng.chance(.5));
  const timingHabit = spec.timingHabit ?? (ST.timing ? rng.pick(ST.timing) : skill > .75 ? 'even' : rng.pick(TIMING_HABITS.slice(0, 4)));
  const voice = spec.voice ?? (ST.voices ? rng.pick(ST.voices) : rng.pick(VOICES));
  let bio = spec.bio;
  if (!bio) {
    const lines = ST.bio ?? BIO_BITS[fam];
    bio = `${rng.pick(JOBS)}. ${rng.pick(lines)}${c.notes.length ? ' ' + c.notes[0] : ''}`;
  }
  return {
    name: spec.name, arch: spec.arch, family: fam, archLabel: A.label, archBlurb: A.blurb, skill, voice, bio,
    look: Object.assign(randomLook(rng, spec.look?.sex), spec.look || {}),
    traits: t, base, sizing, reverser, signatures: c.signatures, timingHabit,
    dials: c.dials, likes: c.likes, petHands: c.petHands, sizingStyle: ss, quirks: c.quirks,
    lambda: A.lambda * (0.8 + 0.4 * rng.next()), raiseGate: A.raiseGate,
    tempo: clamp(A.tempo + rng.gauss(0, .12)),
    roundTo: rng.pick([1, 5, 5, 10, 25]),                  // bet-amount precision quirk (R134)
    drinker: spec.drinker ?? rng.chance(ST.drinker ?? .5),
    trajectory: rng.pick(['flat', 'flat', 'flat', 'flat', 'dip_rise', 'dip_rise', 'steady', 'steady', 'steady', 'grinder']),
    seed: seed ?? hashStr(spec.name), styleV: 2,
  };
}

function randomLook(rng, sex) {
  sex = sex ?? (rng.chance(.5) ? 'f' : 'm');
  const hairs = sex === 'f' ? ['long', 'bob', 'curly', 'bun', 'braids', 'short'] : ['short', 'bald', 'curly', 'slick', 'side', 'buzz'];
  const age = Math.round(rng.uniform(23, 74));
  const hc = age > 62 ? rng.pick(['#d8d4cc', '#bdbdbd', '#e8e6e1']) : rng.pick(['#1c1412', '#3b2a1e', '#6b4a2f', '#a8642e', '#c9a15a', '#111', '#4a3426']);
  return { sex, age, hair: rng.pick(hairs), hairColor: hc, skin: rng.int(6), glasses: rng.chance(.3), beard: sex === 'm' && rng.chance(.35),
    shirt: rng.pick(['#2f5d7c', '#7a5c8f', '#b5523b', '#3f7a4a', '#c9577a', '#355e57', '#6b6152', '#4a6fa5', '#8a1f2b', '#22323f', '#e0a03c']),
    hat: rng.chance(.12) ? rng.pick(['cap', 'fedora', 'flatcap', 'beanie']) : null };
}

/** The standing roster: authored regulars + a few generated newcomers. */
export function defaultRoster(seed = 7) {
  const rng = new RNG(seed);
  const roster = AUTHORED.map((s, i) => makeCharacter(s, hashStr(s.name) ^ seed));
  const used = new Set(roster.map(c => c.name)), taken = new Set(roster.map(c => c.arch));
  for (let i = 0; i < 8; i++) roster.push(newcomer(rng, used, null, null, taken));
  return roster;
}

// how often each family turns up among newcomers (home games: more social and weekend players)
const FAMILY_MIX = ['station', 'weekend', 'weekend', 'lagfish', 'weaktight', 'omc', 'grinder', 'gambler', 'social', 'social', 'thinker'];

/** a style for a newcomer: `arch` may name a style or a family; prefers styles nobody in `taken` has yet */
export function pickStyle(rng, arch = null, taken = new Set()) {
  if (arch && STYLES[arch]) return arch;
  const fam = arch && FAMILIES[arch] ? arch : rng.pick(FAMILY_MIX);
  const opts = stylesOf(fam), fresh = opts.filter(k => !taken.has(k));
  return rng.pick(fresh.length ? fresh : opts);
}

/** people who could still turn up: a face and name nobody has yet */
export const facesLeft = used => EXTRAS.some(e => !used.has(e.name));
export function newcomer(rng, used = new Set(), arch = null, skill = null, taken = new Set()) {
  const free = EXTRAS.filter(e => !used.has(e.name));
  const ex = free.length ? rng.pick(free) : null;
  const sex = ex ? ex.look.sex : rng.chance(.5) ? 'f' : 'm';
  let name = ex?.name;
  if (!name) name = rng.shuffle(SPARE[sex].slice()).find(x => !used.has(x));
  if (!name) { let i = 2; const base = rng.pick(NEW_NAMES[sex]); name = base; while (used.has(name)) name = `${base} ${i++}`; }
  used.add(name);
  arch = pickStyle(rng, arch, taken); taken.add(arch);
  return makeCharacter({ name, arch, skill: skill ?? undefined, look: ex ? { ...ex.look } : { sex } }, rng.int(2 ** 31));
}

/**
 * Give a saved player (pre-v2.30, one of the nine broad types) a specific style, keeping who they are:
 * name, face, skill, voice and seed stay; everything they've learned and remember lives outside `char` and is untouched.
 */
export function upgradeChar(old, taken = new Set()) {
  if (old.styleV >= 2 || old.alien) return old;
  const au = AUTHORED.find(a => a.name === old.name);
  const rng = new RNG((old.seed ?? hashStr(old.name)) ^ 0x5eed);
  const spec = au ? { ...au } : { name: old.name, arch: pickStyle(rng, old.arch, taken), look: old.look };
  spec.skill = old.skill; spec.voice = old.voice; spec.look = old.look;
  if (au) spec.bio = au.bio;
  const c = makeCharacter(spec, old.seed ?? hashStr(old.name));
  taken.add(c.arch);
  c.drinker = old.drinker ?? c.drinker;
  return c;
}

/**
 * Pick a table of `n` characters whose average skill ≈ target (0 = home amateurs, 1 = casino regulars),
 * while individual skills still vary. Prefers regulars who haven't played recently (rotation).
 */
export function pickTable(roster, n, targetSkill, rng, opts = {}) {
  const pool = roster.filter(c => !opts.exclude?.includes(c.name));
  let best = null, bestErr = 1e9;
  for (let tries = 0; tries < 400; tries++) {
    const pick = rng.sample(pool, n);
    const avg = pick.reduce((a, c) => a + c.skill, 0) / n;
    const spread = Math.max(...pick.map(c => c.skill)) - Math.min(...pick.map(c => c.skill));
    const recency = pick.reduce((a, c) => a + (opts.lastSeen?.[c.name] ?? 0), 0) * .02;
    const err = Math.abs(avg - targetSkill) + (spread < .15 ? .1 : 0) + recency;
    if (err < bestErr) { bestErr = err; best = pick; }
  }
  return best;
}
