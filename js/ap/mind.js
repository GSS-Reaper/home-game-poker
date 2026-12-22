// Theory of mind: what an AP believes about each opponent (Report 2 §3, B2).
// Population prior → per-opponent tendencies (Beta beliefs) → named hypotheses
// ("bets every time I check", "big bet = strong") scored by prediction accuracy.
// Human distortions: closure (sticky first impressions), negativity weighting,
// confirmation bias, credulity, forgetting, limited hypothesis capacity.

export const POP_PRIOR = {
  vpip: .38, pfr: .1, aggr: .3, foldToBet: .42, foldToBig: .6, bluff: .2, callLight: .4,
  stab: .4, cbet: .55, foldToSteal: .5, limp: .3,
};

export const HYPOTHESES = {
  bluffs_big:          { label: 'bluffs with big bets', exploit: { callMore: .14 } },
  always_stabs:        { label: 'bets every time it\'s checked to them', exploit: { callStab: .12, checkRaise: .05 } },
  folds_to_pressure:   { label: 'folds when you bet', exploit: { bluffMore: .14 } },
  calls_everything:    { label: 'calls everything', exploit: { bluffLess: .2, valueThin: .08 } },
  raise_means_monster: { label: 'only raises with a very strong hand', exploit: { foldToRaise: .15 } },
  big_means_strong:    { label: 'big bets mean a big hand', exploit: { foldToBig: .1 } },
  snap_is_weak:        { label: 'acts fast when weak', exploit: { callSnap: .1 } },
  tight_player:        { label: 'only plays the best hands', exploit: { stealMore: .12, respect: .08 } },
};

// reads that can't both be true of the same person: a player holds one or the other, never both at once
export const CONFLICTS = [
  ['folds_to_pressure', 'calls_everything'], ['bluffs_big', 'big_means_strong'], ['bluffs_big', 'raise_means_monster'],
];
const conflictsWith = k => CONFLICTS.filter(p => p.includes(k)).map(p => p[0] === k ? p[1] : p[0]);

const r3 = x => Math.round(x * 1000) / 1000;
class Belief {
  constructor(prior, n0) { this.prior = prior; this.n0 = n0; this.a = prior * n0; this.b = (1 - prior) * n0; this.n = 0; }
  get mean() { return this.a / (this.a + this.b); }
  get evidence() { return Math.max(0, this.a + this.b - this.n0); }
  update(x, w) { this.a += w * x; this.b += w * (1 - x); this.n++; }
  decay(r) { this.a = this.a * (1 - r) + this.prior * this.n0 * r; this.b = this.b * (1 - r) + (1 - this.prior) * this.n0 * r; }
  toJSON() { return [r3(this.prior), r3(this.n0), r3(this.a), r3(this.b), this.n]; }     // three decimals is plenty, and halves the save
  static from(j) { const x = new Belief(j[0], j[1]); x.a = j[2]; x.b = j[3]; x.n = j[4]; return x; }
}

export class OpponentModel {
  constructor(ap, who) {
    this.who = who;
    const n0 = 3 + 14 * ap.skill;                               // recs jumpy (2–5), regs steady (10–30)
    this.b = {};
    for (const [k, v] of Object.entries(POP_PRIOR)) this.b[k] = new Belief(v, n0);
    // credulity: prior that bets are honest (Bond & DePaulo truth bias)
    this.b.bluff = new Belief(Math.max(.05, .2 + (.56 - ap.traits.credulity) * .8), n0);
    this.hyp = {};                                              // key -> {s, n, validated, announced}
    this.sizeReads = [];                                        // [{ratio, strong}] from showdowns
    this.timeReads = { snap: [0, 0], tank: [0, 0] };            // [strong, weak] counts
    this.handsSeen = 0;
  }
  get(k) { return this.b[k].mean; }
  ev(k) { return this.b[k].evidence; }

  update(ap, k, x, w = 1, opts = {}) {
    const bel = this.b[k]; if (!bel) return;
    const c = ap.traits.closure, n = bel.n;
    // closure: big early updates, then reluctance to revise (Dolinski; Kruglanski)
    w *= (1 + 1.5 * c * Math.exp(-n / 6)) * (1 - .5 * c * (1 - Math.exp(-n / 6)));
    // negativity bias: deceptive/aggressive evidence weighs 2–3×
    if (opts.negative) w *= 2.2;
    // confirmation bias once a lean exists
    const lean = bel.mean - bel.prior;
    if (Math.abs(lean) > .08) w *= (x - bel.mean) * lean > 0 ? 1.3 : .75;
    bel.update(x, w);
  }

  /** score a named hypothesis on a testable observation */
  test(ap, key, hit) {
    const h = this.hyp[key] ??= { s: .5, n: 0, validated: false, announced: false };
    h.s += .3 * ((hit ? 1 : 0) - h.s); h.n++;
    // high-closure players accept a read early (0.6) and drop it reluctantly; open-minded ones need more (0.85)
    const thr = .85 - .25 * ap.traits.closure;
    if (!h.validated && h.n >= 3 && h.s >= thr) {
      // a new read that contradicts one already held: the stronger of the two wins
      const rivals = conflictsWith(key).filter(k => this.hyp[k]?.validated);
      if (rivals.some(k => this.hyp[k].s >= h.s)) return;
      for (const k of rivals) this.hyp[k].validated = false;
      const active = Object.values(this.hyp).filter(x => x.validated).length;
      if (active < ap.traits.hypCapacity) h.validated = true;
      else {
        // replace the weakest validated hypothesis if this one is stronger
        const [wk, wv] = Object.entries(this.hyp).filter(([, x]) => x.validated).sort((a, b) => a[1].s - b[1].s)[0];
        if (wv.s < h.s) { wv.validated = false; h.validated = true; }
      }
    } else if (h.validated && h.s < thr - .2 - .2 * ap.traits.closure) h.validated = false;
  }
  validated() {
    // (older saves may still hold both sides of a contradiction: keep the stronger one)
    const v = Object.entries(this.hyp).filter(([, h]) => h.validated).map(([k]) => k);
    return v.filter(k => !conflictsWith(k).some(o => v.includes(o) && this.hyp[o].s > this.hyp[k].s));
  }
  has(k) { return !!this.hyp[k]?.validated; }

  /** read a bet size using this opponent's own showdown history (Miller: the gap is the tell) */
  sizeRead(ratio) {
    const big = this.sizeReads.filter(r => r.ratio >= .75), small = this.sizeReads.filter(r => r.ratio < .5);
    if (big.length + small.length < 3) return 0;
    const m = a => a.length ? a.reduce((s, r) => s + r.strong, 0) / a.length : .5;
    const gap = m(big) - m(small);                              // + means big = strong for this player
    return ratio >= .75 ? gap / 2 : ratio < .5 ? -gap / 2 : 0;
  }
  timeRead(think) {
    const k = think < 1 ? 'snap' : think > 4 ? 'tank' : null; if (!k) return 0;
    const [s, w] = this.timeReads[k]; if (s + w < 3) return 0;
    return (s - w) / (s + w + 1);
  }

  decay(r) { for (const bel of Object.values(this.b)) bel.decay(r); }

  label() {
    const v = this.validated();
    if (v.includes('tight_player') && v.includes('calls_everything')) return 'tight but stubborn';
    if (v.includes('bluffs_big')) return 'bluffer';
    if (v.includes('calls_everything')) return 'calling station';
    if (v.includes('always_stabs')) return 'always betting';
    if (v.includes('folds_to_pressure')) return 'easy to push around';
    if (v.includes('tight_player') || (this.get('vpip') < .2 && this.ev('vpip') > 8)) return 'tight';
    if (this.get('vpip') > .55 && this.ev('vpip') > 8) return 'loose';
    if (this.get('aggr') > .5 && this.ev('aggr') > 5) return 'aggressive';
    return 'no read yet';
  }
  toJSON() { return { who: this.who, b: this.b, hyp: this.hyp, sizeReads: this.sizeReads.slice(-40).map(r => ({ ratio: r3(r.ratio), strong: r.strong })), timeReads: this.timeReads, handsSeen: this.handsSeen }; }
  static from(ap, j) {
    const m = new OpponentModel(ap, j.who);
    for (const [k, v] of Object.entries(j.b)) m.b[k] = Belief.from(v);
    Object.assign(m, { hyp: j.hyp, sizeReads: j.sizeReads, timeReads: j.timeReads, handsSeen: j.handsSeen });
    return m;
  }
}
