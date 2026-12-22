// Cards, deck, RNG and a fast 5–7 card evaluator.
// Cards are ints 0..51: rank = c >> 2 (0 = deuce … 12 = ace), suit = c & 3.

export const RANKS = '23456789TJQKA';
export const SUITS = 'cdhs';
export const CATEGORY = ['high card', 'pair', 'two pair', 'three of a kind', 'straight', 'flush',
  'full house', 'four of a kind', 'straight flush'];
export const rank = c => c >> 2;
export const suit = c => c & 3;
export const cardStr = c => RANKS[c >> 2] + SUITS[c & 3];
export const parse = s => s.trim().split(/\s+/).map(t => RANKS.indexOf(t[0].toUpperCase()) * 4 + SUITS.indexOf(t[1].toLowerCase()));

// Small, fast, seedable RNG (mulberry32) so simulations are reproducible.
export class RNG {
  constructor(seed = (Math.random() * 2 ** 32) >>> 0) { this.s = seed >>> 0; }
  next() {
    let t = this.s = (this.s + 0x6D2B79F5) >>> 0;      // stays a 32-bit number, so long sessions keep their randomness
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  random() { return this.next(); }
  int(n) { return Math.floor(this.next() * n); }
  uniform(a, b) { return a + (b - a) * this.next(); }
  gauss(mu = 0, sd = 1) {
    const u = 1 - this.next(), v = this.next();
    return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  pick(arr) { return arr[this.int(arr.length)]; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  sample(arr, k) { const a = arr.slice(); this.shuffle(a); return a.slice(0, k); }
  chance(p) { return this.next() < p; }
}

export class Deck {
  constructor(rng) { this.cards = rng.shuffle([...Array(52).keys()]); this.i = 0; }
  deal(n = 1) { const out = this.cards.slice(this.i, this.i + n); this.i += n; return out; }
}

// Hand scores: category * 16^5 + up to five ranks, best first. Bigger is better; equal means a split.
// (Bit masks, no temporary arrays: this runs millions of times when odds are worked out.)
const STRAIGHT = new Int8Array(8192).fill(-1);      // rank mask -> highest rank of the best straight in it, or -1
for (let m = 0; m < 8192; m++) {
  for (let hi = 12; hi >= 4; hi--) if (((m >> (hi - 4)) & 31) === 31) { STRAIGHT[m] = hi; break; }
  if (STRAIGHT[m] < 0 && (m & 0b1000000001111) === 0b1000000001111) STRAIGHT[m] = 3;     // A-2-3-4-5
}
const top = m => 31 - Math.clz32(m);
/** the k highest ranks in a mask, packed after v */
function pack(v, m, k) { for (let i = 0; i < k; i++) { if (m) { const r = top(m); v = v * 16 + r; m &= ~(1 << r); } else v *= 16; } return v; }
export function evaluate(cards) {
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, m1 = 0, m2 = 0, m3 = 0, m4 = 0;       // ranks per suit; ranks seen 1+, 2+, 3+, 4 times
  for (let i = 0; i < cards.length; i++) {
    const c = cards[i], b = 1 << (c >> 2), s = c & 3;
    if (s === 0) s0 |= b; else if (s === 1) s1 |= b; else if (s === 2) s2 |= b; else s3 |= b;
    m4 |= m3 & b; m3 |= m2 & b; m2 |= m1 & b; m1 |= b;
  }
  const f = five(s0) ? s0 : five(s1) ? s1 : five(s2) ? s2 : five(s3) ? s3 : 0;
  if (f && STRAIGHT[f] >= 0) return (8 * 16 + STRAIGHT[f]) * 65536;
  if (m4) { const q = top(m4); return pack(7 * 16 + q, m1 & ~(1 << q), 1) * 4096; }
  const t = m3 ? top(m3) : -1;
  if (t >= 0) { const p = m2 & ~(1 << t); if (p) return ((6 * 16 + t) * 16 + top(p)) * 4096; }
  if (f) return pack(5, f, 5);
  if (STRAIGHT[m1] >= 0) return (4 * 16 + STRAIGHT[m1]) * 65536;
  if (t >= 0) return pack(3 * 16 + t, m1 & ~(1 << t), 2) * 256;
  if (m2) {
    const p = top(m2), r = m2 & ~(1 << p);
    if (r) { const q = top(r); return pack((2 * 16 + p) * 16 + q, m1 & ~(1 << p) & ~(1 << q), 1) * 256; }
    return pack(16 + p, m1 & ~(1 << p), 3) * 16;
  }
  return pack(0, m1, 5);
}
/** five or more ranks in a suit mask */
function five(m) { m &= m - 1; m &= m - 1; m &= m - 1; m &= m - 1; return m !== 0; }
export const category = sc => Math.floor(sc / 1048576); // 16^5
export const handName = cards => CATEGORY[category(evaluate(cards))];

// ------------------------------------------------------------------ describing hands (for "why did they win?")
const RNAME = ['deuce', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'];
const plural = r => r === 4 ? 'sixes' : RNAME[r] + 's';
/** the best five of 5–7 cards, ordered the way the hand is read (pairs first, then kickers) */
export function bestFive(cards) {
  if (cards.length <= 5) return { five: cards.slice(), score: evaluate(cards) };
  let best = null, bestScore = -1;
  const n = cards.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const five = cards.filter((_, i) => i !== a && i !== b);
    if (n === 6 && b !== n - 1) continue;             // 6 cards: drop one (a), b is a dummy index
    const sc = evaluate(n === 6 ? cards.filter((_, i) => i !== a) : five);
    if (sc > bestScore) { bestScore = sc; best = n === 6 ? cards.filter((_, i) => i !== a) : five; }
  }
  return { five: best, score: bestScore };
}
/** ranks of a five-card hand in reading order: grouped by count (desc), then by rank (desc); wheel straights put the 5 first */
function reading(five) {
  const cnt = {}; for (const c of five) cnt[rank(c)] = (cnt[rank(c)] || 0) + 1;
  let rs = Object.keys(cnt).map(Number).sort((a, b) => cnt[b] - cnt[a] || b - a);
  const cat = category(evaluate(five));
  if ((cat === 4 || cat === 8) && rs.includes(12) && rs.includes(0)) rs = [3, 2, 1, 0, 12];   // A-2-3-4-5
  return { rs, cnt, cat };
}
/** "two pair, kings and eights" */
export function describeHand(cards) {
  const { five, score } = bestFive(cards);
  const { rs, cat } = reading(five);
  const hi = RNAME[rs[0]];
  const text = [
    `${hi} high`, `a pair of ${plural(rs[0])}`, `two pair, ${plural(rs[0])} and ${plural(rs[1])}`, `three ${plural(rs[0])}`,
    rs[0] === 3 && rs[4] === 12 ? 'a straight, ace to five' : `a straight, ${RNAME[rs[4]]} to ${hi}`, `a flush, ${hi} high`,
    `a full house, ${plural(rs[0])} full of ${plural(rs[1])}`, `four ${plural(rs[0])}`,
    rs[0] === 12 ? 'a royal flush' : `a straight flush, ${hi} high`,
  ][cat];
  return { five, score, cat, rs, text };
}
/** why the winner beat the loser: {beats} (a better hand), {kicker, same} (same hand, a kicker decided it) or {split} */
export function whyWon(win, lose) {
  if (win.score === lose.score) return { split: true };
  if (win.cat !== lose.cat) return { beats: true };
  // same kind of hand: find the first rank that differs in reading order
  const made = [1, 1, 2, 1, 5, 5, 2, 1, 5][win.cat];        // how many leading ranks "make" the hand
  const i = win.rs.findIndex((r, k) => r !== lose.rs[k]);
  if (i < made) return { beats: true };
  return { kicker: RNAME[win.rs[i]], same: lose.text };
}
