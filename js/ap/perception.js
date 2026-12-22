// How an AP *perceives* its hand. Deliberately imperfect (Report 1 A3; Report 2 §1):
// noisy equity with overconfidence below ~70%, multiway under-discount for weaker players,
// occasional board blindness, and a coarse "hand class" amateurs actually reason with.
import { evaluate, category, rank, suit } from '../engine/cards.js';
import { PREFLOP } from './preflop.js';

export function handKey(hole) {
  const [a, b] = hole[0] >> 2 >= hole[1] >> 2 ? hole : [hole[1], hole[0]];
  const ra = a >> 2, rb = b >> 2;
  return ra === rb ? `${ra},${rb},p` : `${ra},${rb},${(a & 3) === (b & 3) ? 's' : 'o'}`;
}
export const preflopPct = hole => PREFLOP[handKey(hole)][1];
export const preflopEq = hole => PREFLOP[handKey(hole)][0];

/** the hands people wait for: a pair of tens or better, or ace-king */
export const isPremium = (hole, pair = 8) => { const a = hole[0] >> 2, b = hole[1] >> 2; return a === b ? a >= pair : a + b === 23; };

/** 0..1 "how good does this feel", with personal biases and skill-scaled noise. */
export function perceivedPreflop(ap, hole, rng) {
  let p = preflopPct(hole);
  const key = handKey(hole), [ra, rb, k] = key.split(',');
  const s = ap.skill, L = ap.char.likes ?? {};
  if (k === 's') p += (.03 + .06 * (1 - s)) * (L.suited ?? 1);          // suited looks prettier
  if (+ra === 12) p += .06 * (1 - s) * (L.ace ?? 1);                     // "any ace"
  if (+ra >= 9 && +rb >= 9) p += .03 * (1 - s) * (L.faces ?? 1);         // two pictures
  if (k === 'p' && +ra <= 5) p += .05 * (1 - s) * (L.smallPairs ?? 1);   // small pairs "could hit a set"
  if (k === 'p' && L.pairs) p += L.pairs * (+ra <= 8 ? 1 : .4);          // set miners: any pair
  if (k === 's' && L.connectors && +ra - +rb <= 2 && +ra - +rb >= 1 && +rb >= 2) p += L.connectors;   // suited cards close together
  if (+ra === 11 && L.kings) p += L.kings;                               // "any king"
  if (ap.char.petHands?.includes(`${ra},${rb}`)) p += .45;               // a pet hand: plays it whatever happens
  p += rng.gauss(0, .05 * (1 - s));
  return Math.max(0, Math.min(1, p));
}

// ------------------------------------------------------------------ board reading
export function drawInfo(hole, board) {
  const cards = [...hole, ...board];
  let flushDraw = false, nutFlushDraw = false;
  for (let s = 0; s < 4; s++) {
    const n = cards.filter(c => (c & 3) === s).length, nh = hole.filter(c => (c & 3) === s).length;
    if (n === 4 && nh >= 1) { flushDraw = true; if (hole.some(c => (c & 3) === s && (c >> 2) === 12)) nutFlushDraw = true; }
  }
  const ranks = new Set(cards.map(c => c >> 2)); if (ranks.has(12)) ranks.add(-1);
  const holeR = new Set(hole.map(c => c >> 2)); if (holeR.has(12)) holeR.add(-1);
  let straight = null;
  for (let lo = -1; lo <= 8; lo++) {
    const win = [lo, lo + 1, lo + 2, lo + 3, lo + 4];
    const have = win.filter(r => ranks.has(r));
    if (have.length === 4 && have.some(r => holeR.has(r))) {
      const miss = win.find(r => !ranks.has(r));
      const kind = (miss === lo || miss === lo + 4) && lo !== -1 && lo + 4 !== 12 ? 'oesd' : 'gutshot';
      if (straight !== 'oesd') straight = kind;
    }
  }
  return { flushDraw, nutFlushDraw, straight };
}

export function boardTexture(board) {
  if (board.length < 3) return { wet: 0, paired: false, flushPossible: false, straightPossible: false, monotone: false };
  const suits = [0, 0, 0, 0]; board.forEach(c => suits[c & 3]++);
  const maxSuit = Math.max(...suits);
  const rs = [...new Set(board.map(c => c >> 2))].sort((a, b) => a - b);
  let conn = 0; for (let i = 1; i < rs.length; i++) if (rs[i] - rs[i - 1] <= 2) conn++;
  const paired = rs.length < board.length;
  let straightPossible = false;
  for (let lo = -1; lo <= 8; lo++) { const n = rs.filter(r => r >= lo && r <= lo + 4).length + (lo === -1 && rs.includes(12) ? 1 : 0); if (n >= 3) straightPossible = true; }
  return { wet: Math.min(1, (maxSuit >= 2 ? .35 : 0) + conn * .2), paired, flushPossible: maxSuit >= 3, straightPossible, monotone: maxSuit >= 3 && board.length === 3 };
}

/** Coarse hand class used by amateurs (and by the sizing policy): nuts / strong / medium / draw / air. */
export function handClass(hole, board, equity) {
  const sc = evaluate([...hole, ...board]); const cat = category(sc);
  const boardCat = board.length >= 3 ? category(evaluate(board)) : 0;
  const br = board.map(c => c >> 2).sort((a, b) => b - a);
  const hr = hole.map(c => c >> 2).sort((a, b) => b - a);
  const tex = boardTexture(board);
  const usesHole = cat > boardCat || (cat === boardCat && cat <= 1 && hr[0] > (br[0] ?? -1));
  let cls = 'air';
  if (cat >= 4 && usesHole) cls = (cat >= 6 || (cat === 5 && !tex.paired) || (cat === 4 && !tex.flushPossible && !tex.paired)) ? 'nuts' : 'strong';
  else if (cat === 3 && usesHole) cls = tex.flushPossible || tex.straightPossible ? 'strong' : 'nuts';
  else if (cat === 2 && usesHole) {
    const both = hr.filter(r => br.includes(r)).length + (hr[0] === hr[1] ? 1 : 0);
    cls = both >= 2 ? 'strong' : 'medium';
  } else if (cat === 1 && usesHole) {
    if (hr[0] === hr[1] && hr[0] > br[0]) cls = 'strong';                     // overpair
    else if (hr.includes(br[0])) { const k = hr[0] === br[0] ? hr[1] : hr[0]; cls = k >= 9 || hr[0] === hr[1] ? 'strong' : 'medium'; }
    else cls = 'medium';
  }
  if (board.length < 5 && (cls === 'air' || cls === 'medium')) {
    const d = drawInfo(hole, board);
    if (d.flushDraw || d.straight === 'oesd' || (d.straight && cls === 'medium')) cls = cls === 'medium' ? 'medium' : 'draw';
    if (cls === 'air' && d.straight === 'gutshot' && hr[0] >= 10) cls = 'draw';
  }
  // equity sanity: a "strong" hand that's actually crushed on this board drops a class for skilled readers
  if (equity !== undefined && equity < .35 && (cls === 'strong' || cls === 'nuts')) cls = 'medium';
  return cls;
}

// ------------------------------------------------------------------ equity
function sampleHand(deck, floor, rng, fuzz = .07) {
  let h;
  for (let t = 0; t < 25; t++) {
    const i = rng.int(deck.length); let j = rng.int(deck.length - 1); if (j >= i) j++;
    h = [deck[i], deck[j]];
    if (floor <= 0 || preflopPct(h) >= floor || rng.next() < fuzz) return h;
  }
  return h;
}

/** Monte Carlo equity vs opponents whose ranges have a preflop-percentile floor. */
export function mcEquity(hole, board, floors, samples, rng) {
  const known = new Set([...hole, ...board]);
  const deck = []; for (let c = 0; c < 52; c++) if (!known.has(c)) deck.push(c);
  const need = 5 - board.length; let w = 0;
  const b = new Array(5), mine = new Array(7), opp = new Array(7);
  for (let s = 0; s < samples; s++) {
    const d = deck.slice(); const opps = [];
    for (const f of floors) { const h = sampleHand(d, f, rng); d.splice(d.indexOf(h[0]), 1); d.splice(d.indexOf(h[1]), 1); opps.push(h); }
    for (let i = 0; i < board.length; i++) b[i] = board[i];
    for (let i = 0; i < need; i++) { const k = rng.int(d.length); b[board.length + i] = d[k]; d[k] = d[d.length - 1]; d.pop(); }
    mine[0] = hole[0]; mine[1] = hole[1]; for (let i = 0; i < 5; i++) mine[i + 2] = b[i];
    const me = evaluate(mine); let best = -1;
    for (const o of opps) { opp[0] = o[0]; opp[1] = o[1]; for (let i = 0; i < 5; i++) opp[i + 2] = b[i]; const v = evaluate(opp); if (v > best) best = v; }
    w += me > best ? 1 : me === best ? .5 : 0;
  }
  return w / samples;
}

/**
 * The AP's estimate of its winning chances. Skill sets sample count (real imprecision), weaker players
 * compute heads-up equity and under-discount for extra opponents (perceived ≈ HU^(n^0.6)), and are
 * overconfident below ~0.7 (Liley & Rakow). Low attention sometimes ignores a scary board.
 */
export function perceivedEquity(ap, view, floors, rng, mood = {}) {
  const s = Math.max(0, ap.skill - .25 * (mood.tilt || 0) - .15 * (mood.drunk || 0));
  const samples = Math.round(20 + 140 * s * s);
  const nOpp = floors.length;
  let eq;
  if (s < .5 && nOpp > 1) {
    const hu = mcEquity(view.hole, view.board, [Math.max(...floors)], samples, rng);
    eq = Math.pow(hu, Math.pow(nOpp, .6));
  } else eq = mcEquity(view.hole, view.board, floors, samples, rng);
  const trueish = eq;
  if (eq < .7) eq += (.05 + .1 * (1 - s)) * (.7 - eq) * (1 - s);     // overconfidence zone
  eq += rng.gauss(0, .1 * (1 - s));                                      // perception noise
  // board blindness: occasionally evaluate own hand ignoring board danger
  const cls = handClass(view.hole, view.board, trueish);
  if (rng.next() < .08 * (1 - s) * (1 + (mood.drunk || 0))) {
    const naive = { nuts: .95, strong: .8, medium: .55, draw: .4, air: .15 }[handClass(view.hole, view.board)];
    eq = Math.max(eq, naive);
  }
  return { equity: Math.max(0, Math.min(1, eq)), trueEquity: trueish, cls };
}
