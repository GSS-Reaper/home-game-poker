// One directed relationship per pair (Report 2 §2, §7; B6): opinion is a sum of named,
// decaying modifiers (CK2-style), plus grudge, respect, rivalry (from an even record in
// big pots) and friendship (soft play above ~0.7, Report 3 R140). Head-to-head ledger.

export class Relation {
  constructor(who) {
    this.who = who;
    this.mods = [];           // {key, label, value, handsLeft, sessionsLeft}
    this.grudge = 0; this.respect = 0;
    this.bigPots = 0; this.balance = 0;    // chips (bb) won from them in big pots
    this.sessions = 0; this.hands = 0; this.consoled = 0;
  }
  get opinion() { return Math.max(-100, Math.min(100, this.mods.reduce((a, m) => a + m.value, 0))); }
  get rivalry() {
    if (this.bigPots < 5) return 0;
    const even = 1 - Math.min(1, Math.abs(this.balance) / (this.bigPots * 25));
    return Math.min(1, (this.bigPots / 15) * even);
  }
  get friendship() { return Math.max(0, Math.min(1, (this.opinion + 20) / 100 * Math.min(1, this.sessions / 6) + .1 * this.consoled)); }
  add(key, label, value, sessions = 3) {
    const ex = this.mods.find(m => m.key === key);
    if (ex) { ex.value = Math.max(-40, Math.min(40, ex.value + value / 2)); ex.sessionsLeft = Math.max(ex.sessionsLeft, sessions); }
    else this.mods.push({ key, label, value, sessionsLeft: sessions });
  }
  endSession(met = true) {
    if (met) this.sessions++;        // only nights they were actually at the same table
    for (const m of this.mods) m.sessionsLeft--;
    this.mods = this.mods.filter(m => m.sessionsLeft > 0 || m.permanent);
    this.grudge *= .6;
  }
  decayHand() { this.grudge *= .985; this.hands++; if (this.pushes) this.pushes *= .97; }
  toJSON() { return { ...this }; }
  static from(j) {
    const r = Object.assign(new Relation(j.who), j);
    for (const m of r.mods) if (m.label === 'rivered me') m.label = 'beat me on the last card';     // older saves
    return r;
  }
}
