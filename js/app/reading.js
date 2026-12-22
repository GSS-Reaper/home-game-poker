// Reading opponents street by street. For each player still in, the coach keeps a weight on every hand they could hold
// and updates it after everything they do: who raised, who only called, who checked, how big they bet.
// How likely each kind of hand is to bet, check, call or raise comes from js/app/readtable.js, measured by playing the
// regulars against each other (js/sim/readcal.js), then adjusted for how this player has behaved so far.
// It never looks at cards you couldn't see.
import { evaluate, category, rank, suit } from '../engine/cards.js';
import { preflopPct, handClass } from '../ap/perception.js';
import { PRE, POST, AVG } from './readtable.js';

export const CLASSES = ['nuts', 'strong', 'top', 'low', 'draw', 'air'];
const COMBOS = []; for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) COMBOS.push([a, b]);
const PP = Float32Array.from(COMBOS, c => preflopPct(c));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** the coarse hand classes the players think in, with "one pair" split into a good pair and a small one */
export function fineClass(hole, board) {
  const c = handClass(hole, board);
  if (c !== 'medium') return CLASSES.indexOf(c);
  const br = [...new Set(board.map(x => x >> 2))].sort((a, b) => b - a), hr = hole.map(x => x >> 2);
  const pocket = hr[0] === hr[1];
  return hr.includes(br[0]) || (pocket && hr[0] > (br[1] ?? -1)) ? 2 : 3;
}
export const sizeKey = f => f < .45 ? 's' : f < .85 ? 'm' : 'b';
export const preBin = p => Math.min(19, Math.floor(p * 20));

const classCache = new Map();
function classesFor(board) {
  const key = board.join(',');
  let arr = classCache.get(key); if (arr) return arr;
  const on = new Set(board); arr = new Int8Array(COMBOS.length);
  for (let i = 0; i < COMBOS.length; i++) { const c = COMBOS[i]; arr[i] = on.has(c[0]) || on.has(c[1]) ? -1 : fineClass(c, board); }
  classCache.set(key, arr); if (classCache.size > 8) classCache.delete(classCache.keys().next().value);
  return arr;
}

/** how this player differs from the average regular, from the hands you've seen them play (pulled toward average while there are few) */
function lean(read) {
  const st = read?.w, n = st?.dealt ?? 0;
  const v = ((st?.vpip ?? 0) + AVG.vpip * 10) / (n + 10), r = ((st?.pfr ?? 0) + AVG.pfr * 14) / (n + 14);
  const fold = ((st?.foldedToBet ?? 0) + AVG.fold * 8) / ((st?.faced ?? 0) + 8);
  const shown = read?.shownBig ?? [], bl = shown.filter(c => c === 'air' || c === 'draw').length;
  const bluff = (bl + .18 * 4) / (shown.length + 4) / .18;           // 1 = bluffs as often as the average regular
  return { v, r, fold, bluff: clamp(bluff, .4, 3) };
}

export class HandReader {
  constructor({ you, names, tracker }) {
    this.you = you; this.names = names; this.tracker = tracker; this.board = []; this.w = {}; this.lead = null; this.raises = 0; this.trail = {};
  }
  weights(seat) {
    if (this.w[seat]) return this.w[seat];
    const w = new Float32Array(COMBOS.length).fill(1), [a, b] = this.you;
    for (let i = 0; i < COMBOS.length; i++) { const c = COMBOS[i]; if (c[0] === a || c[1] === a || c[0] === b || c[1] === b) w[i] = 0; }
    for (const x of this.board) this.drop(w, x);
    return this.w[seat] = w;
  }
  drop(w, card) { for (let i = 0; i < COMBOS.length; i++) if (COMBOS[i][0] === card || COMBOS[i][1] === card) w[i] = 0; }
  onBoard(board) {
    const fresh = board.filter(c => !this.board.includes(c)); this.board = board.slice();
    for (const w of Object.values(this.w)) for (const c of fresh) this.drop(w, c);
  }
  /** one action at the table; call for your own actions too (they set what the others were facing) */
  onAction(e) {
    const pre = e.street === 'preflop';
    if (e.seat !== 0 && e.action !== 'fold') {
      const w = this.weights(e.seat), L = lean(this.tracker.read(this.names[e.seat]));
      if (pre) {
        const tab = PRE[e.toCallBefore > 0 ? 'r' + Math.min(2, this.raises) : 'free'];
        const shift = e.action === 'raise' || e.action === 'bet' ? (L.r - AVG.pfr) * 1.2 : (L.v - AVG.vpip) * .9;
        const k = e.action === 'call' ? 0 : e.action === 'check' ? 1 : 2;
        for (let i = 0; i < w.length; i++) if (w[i]) w[i] *= tab[preBin(clamp(PP[i] + shift, 0, .999))][k] + .004;
      } else {
        const cls = classesFor(this.board), facing = e.toCallBefore > 0;
        const base = Math.max(1, (e.potBefore ?? 1) - (facing ? e.toCallBefore : 0));
        const key = facing ? e.street + '|' + sizeKey(e.toCallBefore / base) : e.street + '|' + (this.lead === e.seat ? 'lead' : 'free');
        const tab = POST[key];
        const k = facing ? (e.action === 'call' ? 1 : 2) : e.action === 'check' ? 0 : { s: 1, m: 2, b: 3 }[sizeKey(e.amount / Math.max(1, e.potBefore))];
        const mult = CLASSES.map((c, ci) => {
          let p = tab[ci][k];
          if (!facing) { if (k > 0 && (c === 'air' || c === 'draw')) p *= L.bluff; }
          else if (k === 1 && ci >= 2) p = clamp(p * (1 - L.fold) / (1 - AVG.fold), 0, .97);
          else if (k === 2 && (c === 'air' || c === 'draw')) p *= L.bluff;
          return p + .003;
        });
        for (let i = 0; i < w.length; i++) if (w[i]) w[i] *= cls[i] < 0 ? 0 : mult[cls[i]];
      }
      (this.trail[e.seat] ??= []).push({ street: e.street, action: e.action, frac: pre ? null : (e.amount ?? 0) / Math.max(1, e.potBefore ?? 1), ...(pre ? {} : this.summary(e.seat)) });
    }
    if (e.action === 'bet' || e.action === 'raise') { this.lead = e.seat; if (pre) this.raises++; }
  }
  /** how often this player would fold to a small / medium / big bet now, given what they could still hold */
  foldChance(seat, size, street) {
    const w = this.weights(seat), cls = classesFor(this.board), tab = POST[`${street}|${size}`], L = lean(this.tracker.read(this.names[seat]));
    let t = 0, f = 0; for (let i = 0; i < w.length; i++) if (w[i] && cls[i] >= 0) { t += w[i]; f += w[i] * tab[cls[i]][0]; }
    if (!t) return AVG.fold;
    const x = f / t * L.fold / AVG.fold;                       // checked against what they really did: high guesses ran too high
    return clamp(x < .25 ? x : .25 + .55 * (x - .25), .02, .9);
  }
  /** your chance of winning if the rest of the board is dealt out, against what these players could hold */
  equity(seats, rng, samples = 700) {
    const cum = seats.map(s => { const w = this.weights(s), c = new Float64Array(w.length); let t = 0; for (let i = 0; i < w.length; i++) { t += w[i]; c[i] = t; } return c; });
    const pick = c => { const x = rng.next() * c[c.length - 1]; let lo = 0, hi = c.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] > x) hi = m; else lo = m + 1; } return COMBOS[lo]; };
    const used = new Uint8Array(52); let win = 0, n = 0;
    for (let s = 0; s < samples; s++) {
      used.fill(0); for (const c of this.you) used[c] = 1; for (const c of this.board) used[c] = 1;
      const hands = []; let bad = false;
      for (const c of cum) { let h = null; for (let t = 0; t < 12; t++) { const x = pick(c); if (!used[x[0]] && !used[x[1]]) { h = x; break; } } if (!h) { bad = true; break; } used[h[0]] = used[h[1]] = 1; hands.push(h); }
      if (bad) continue;
      const b = this.board.slice(); while (b.length < 5) { const c = rng.int(52); if (!used[c]) { used[c] = 1; b.push(c); } }
      const me = evaluate([...this.you, ...b]); let best = -1; for (const h of hands) best = Math.max(best, evaluate([...h, ...b]));
      win += me > best ? 1 : me === best ? .5 : 0; n++;
    }
    return n ? win / n : .5;
  }
  /** what they could have right now: share that beats you, share with two pair or better, share with nothing */
  summary(seat) {
    if (this.board.length < 3) return null;
    const w = this.weights(seat), cls = classesFor(this.board), me = evaluate([...this.you, ...this.board]);
    const boardCat = category(evaluate(this.board));
    let t = 0, beat = 0, tie = 0, big = 0, pair = 0, draw = 0, none = 0;
    for (let i = 0; i < w.length; i++) {
      const x = w[i]; if (!x || cls[i] < 0) continue; t += x;
      const v = evaluate([...COMBOS[i], ...this.board]), cat = category(v);
      if (v > me) beat += x; else if (v === me) tie += x;
      if (cls[i] !== 4 && cat <= boardCat && cat < 4) none += x; else if (cls[i] === 4) draw += x; else if (cat >= 2 && cat > boardCat && cls[i] <= 1) big += x; else pair += x;
    }
    return t ? { beat: beat / t, tie: tie / t, big: big / t, pair: pair / t, draw: draw / t, none: none / t } : null;
  }
}
