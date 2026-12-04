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
    let t = (this.s += 0x6D2B79F5) >>> 0;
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

// straight masks
const STRAIGHTS = [];
for (let hi = 12; hi >= 4; hi--) { let m = 0; for (let r = hi - 4; r <= hi; r++) m |= 1 << r; STRAIGHTS.push([hi, m]); }
STRAIGHTS.push([3, (1 << 12) | 0b1111]);
function straightHigh(mask) { for (const [hi, m] of STRAIGHTS) if ((mask & m) === m) return hi; return -1; }
function score(cat, ks) {
  let v = cat;
  for (let i = 0; i < 5; i++) v = v * 16 + (ks[i] ?? 0);
  return v;
}
const counts = new Int8Array(13);
export function evaluate(cards) {
  counts.fill(0);
  const suitMask = [0, 0, 0, 0], suitCount = [0, 0, 0, 0];
  let mask = 0;
  for (const c of cards) {
    const r = c >> 2, s = c & 3;
    counts[r]++; suitMask[s] |= 1 << r; suitCount[s]++; mask |= 1 << r;
  }
  let flush = -1;
  for (let s = 0; s < 4; s++) if (suitCount[s] >= 5) { flush = s; break; }
  if (flush >= 0) {
    const sh = straightHigh(suitMask[flush]);
    if (sh >= 0) return score(8, [sh]);
  }
  const quads = [], trips = [], pairs = [], singles = [];
  for (let r = 12; r >= 0; r--) {
    const n = counts[r];
    if (n === 4) quads.push(r); else if (n === 3) trips.push(r); else if (n === 2) pairs.push(r); else if (n === 1) singles.push(r);
  }
  if (quads.length) {
    let k = -1; for (let r = 12; r >= 0; r--) if (counts[r] && r !== quads[0]) { k = r; break; }
    return score(7, [quads[0], k]);
  }
  if (trips.length && (trips.length > 1 || pairs.length)) {
    const p = Math.max(trips.length > 1 ? trips[1] : -1, pairs.length ? pairs[0] : -1);
    return score(6, [trips[0], p]);
  }
  if (flush >= 0) {
    const fr = []; for (let r = 12; r >= 0 && fr.length < 5; r--) if (suitMask[flush] & (1 << r)) fr.push(r);
    return score(5, fr);
  }
  const sh = straightHigh(mask);
  if (sh >= 0) return score(4, [sh]);
  if (trips.length) { const rest = [...singles, ...pairs].sort((a, b) => b - a); return score(3, [trips[0], rest[0], rest[1]]); }
  if (pairs.length >= 2) {
    const rest = [...singles, ...pairs.slice(2)].sort((a, b) => b - a);
    return score(2, [pairs[0], pairs[1], rest[0] ?? 0]);
  }
  if (pairs.length) return score(1, [pairs[0], singles[0], singles[1], singles[2]]);
  return score(0, singles);
}
export const category = sc => Math.floor(sc / 1048576); // 16^5
export const handName = cards => CATEGORY[category(evaluate(cards))];
