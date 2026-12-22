// Episodic memory (Report 2 §4, B3): ACT-R-style activation with power-law decay,
// importance boosts for vivid events, a few never-fading "defining memories" per
// opponent, self-serving luck tags, and between-session time compression.

export class Memory {
  constructor(ap) {
    this.ap = ap;
    this.episodes = [];       // {id, t:[times], kind, who, potBB, importance, tag, detail, defining, used}
    this.clock = 0;           // AP-subjective time in hands
    this.nextId = 1;
  }
  tick(n = 1) { this.clock += n; }
  /** gap in real hours between sessions → compressed decay time (Pavlik & Anderson h ≈ 0.03) */
  sessionGap(hours) { this.clock += Math.min(400, hours * 25 * 0.03 * 10); }

  add(kind, who, potBB, importance, detail = {}, tag = null) {
    const ep = { id: this.nextId++, t: [this.clock], kind, who, potBB: Math.round(potBB * 10) / 10, importance, tag, detail, defining: false, used: 0, hand: detail.hand };
    this.episodes.push(ep);
    // promote to defining memory (≤4 per opponent) if extreme
    if (importance >= 8 && who != null) {
      const defs = this.episodes.filter(e => e.defining && e.who === who);
      if (defs.length < 4) ep.defining = true;
      else { const weakest = defs.sort((a, b) => a.importance - b.importance)[0]; if (weakest.importance < importance) { weakest.defining = false; ep.defining = true; } }
    }
    // conservative forgetting: memories about you and defining moments are never dropped; other players'
    // faint memories are trimmed only past a generous limit (the strongest 220 are always kept)
    if (this.episodes.length > 300) this.episodes = this.keep(220);
    return ep;
  }

  activation(ep) {
    const d = this.ap.traits.decay;
    let s = 0; for (const t of ep.t) s += Math.pow(Math.max(1, this.clock - t + 1), -d);
    return Math.log(s) + 0.2 * (ep.importance - 3) + (ep.defining ? 3 : 0);
  }
  recallP(ep, s = .4, tau = -1.2) { return 1 / (1 + Math.exp((tau - this.activation(ep)) / s)); }

  /** retrieve up to k memories about someone (each retrieval is rehearsal) */
  recall(who, rng, k = 3, kinds = null) {
    const cands = this.episodes.filter(e => e.who === who && (!kinds || kinds.includes(e.kind)));
    const got = [];
    for (const e of cands.sort((a, b) => this.activation(b) - this.activation(a))) {
      if (got.length >= k) break;
      if (rng.next() < this.recallP(e)) { got.push(e); e.t.push(this.clock); if (e.t.length > 12) e.t.splice(1, 1); }   // keeps when it happened and the latest dozen times it came to mind
    }
    return got;
  }
  /** latency (seconds) of retrieving the strongest memory about someone: feeds think time */
  latency(who) {
    const c = this.episodes.filter(e => e.who === who);
    if (!c.length) return 0;
    const a = Math.max(...c.map(e => this.activation(e)));
    return Math.min(1.2, 0.4 * Math.exp(-a));
  }
  keep(n) {
    const you = this.ap?.humanName;
    const protectedEp = e => e.defining || (you && e.who === you);
    const rest = this.episodes.filter(e => !protectedEp(e)).sort((a, b) => this.activation(b) - this.activation(a)).slice(0, n);
    const keepSet = new Set(rest);
    return this.episodes.filter(e => protectedEp(e) || keepSet.has(e));   // original (time) order preserved
  }
  toJSON() { return { episodes: this.episodes.length > 300 ? this.keep(220) : this.episodes, clock: this.clock, nextId: this.nextId }; }
  load(j) { Object.assign(this, { episodes: j.episodes || [], clock: j.clock || 0, nextId: j.nextId || 1 }); }
}
