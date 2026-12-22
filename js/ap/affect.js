// Emotion on three clocks (Report 2 §6, B5; Report 1 A5):
//   emotions (anger, joy, fear, relief) last ~1–2 hands,
//   mood/tilt has a 5–20 hand half-life and partly carries across sessions,
//   session state (stuck / ahead, boredom, fatigue, drinks) lasts the sitting.
// Loss sensitivity is the main tilt multiplier (Palomäki B = .598); losses shift
// play far more than wins; being ahead makes players more careful (Eil & Lien).

const KEPT = ['tilt', 'carry', 'sessionNet', 'sessionPeak', 'scared', 'euphoria', 'boredom', 'foldStreak', 'drinks', 'handsThisSession'];
export class Affect {
  constructor(ap) {
    this.ap = ap;
    this.e = { anger: 0, joy: 0, fear: 0, relief: 0 };
    this.tilt = 0; this.scared = 0; this.euphoria = 0;
    this.boredom = 0; this.foldStreak = 0; this.drinks = 0;
    this.sessionNet = 0; this.sessionPeak = 0; this.handsThisSession = 0;
    this.carry = 0;                                   // mood carried from last session
  }
  get t() { return this.ap.traits; }

  // ---------------- appraisals (called by the player after events)
  badBeat(potBB) { const k = this.t.lossSensitivity * (.5 + this.t.volatility); this.e.anger = Math.min(1, this.e.anger + .5 * k); this.tilt = Math.min(1, this.tilt + k * (.12 + Math.min(.25, potBB / 100))); }
  bigLoss(potBB) { const k = this.t.lossSensitivity; this.tilt = Math.min(1, this.tilt + k * Math.min(.2, potBB / 150)); this.scared = Math.min(1, this.scared + (1 - this.t.ego) * .25 * k); }
  gotBluffed(potBB, proud) { const k = this.t.volatility * (.6 + .6 * this.t.ego); this.e.anger = Math.min(1, this.e.anger + .45 * k); this.tilt = Math.min(1, this.tilt + .08 * k + Math.min(.1, potBB / 300)); }
  bigWin(potBB) { this.e.joy = Math.min(1, this.e.joy + .6); this.euphoria = Math.min(1, this.euphoria + Math.min(.4, potBB / 150)); this.scared *= .5; }
  sucked(potBB) { this.e.relief = Math.min(1, this.e.relief + .6); }

  handEnd(netBB, played) {
    this.handsThisSession++;
    this.sessionNet += netBB; this.sessionPeak = Math.max(this.sessionPeak, this.sessionNet);
    if (played) { this.foldStreak = 0; this.boredom *= .5; }
    else { this.foldStreak++; this.boredom = Math.min(1, this.boredom + .02 * (1 - this.t.patience)); }
    if (this.ap.drinking && this.ap.rng.next() < (this.ap.char.dials?.drinkRate ?? 1) / 30) this.drinks = Math.min(5, this.drinks + 1);
    // decay: emotions within ~2 hands, mood half-life 5–20 hands (calmer players recover faster)
    for (const k in this.e) this.e[k] *= .45;
    const half = 5 + 15 * this.t.volatility * this.t.lossSensitivity;
    const r = 1 - Math.pow(.5, 1 / half);
    this.tilt *= 1 - r; this.scared *= 1 - r; this.euphoria *= 1 - r * 1.5;
    // stuck floor: being well down keeps a simmer under volatile, loss-sensitive players
    const stuck = -this.sessionNet;
    if (stuck > 60) this.tilt = Math.max(this.tilt, Math.min(.35, stuck / 400) * this.t.lossSensitivity);
    this.tilt = Math.max(this.tilt, this.carry * Math.exp(-this.handsThisSession / 25));
  }
  newSession() {
    this.carry = .4 * Math.max(this.tilt, Math.max(0, -this.sessionNet) / 300) * this.t.lossSensitivity;
    this.sessionNet = 0; this.sessionPeak = 0; this.handsThisSession = 0; this.drinks = 0; this.boredom = 0; this.foldStreak = 0;
    for (const k in this.e) this.e[k] = 0;
    this.tilt = this.carry; this.scared = 0; this.euphoria = 0;
  }

  get drunk() { return Math.min(1, this.drinks / 4); }
  get ahead() { return this.sessionNet > 40 ? Math.min(1, this.sessionNet / 200) : 0; }
  get fatigue() { return Math.min(1, Math.max(0, this.handsThisSession - 120) / 200); }

  /** trait deltas from current state; applied only to marginal decisions by the decision module */
  mods() {
    const T = Math.min(1, this.tilt + .5 * this.e.anger), F = this.scared, E = this.euphoria, B = this.boredom, D = this.drunk, A = this.ahead;
    const m = {
      looseness: .3 * T - .2 * F + .12 * E + .25 * B + .2 * D - .08 * A,
      aggression: .3 * T - .25 * F + .12 * E + .08 * D - .1 * A,
      bluff: .3 * T - .2 * F + .08 * E + .12 * B + .08 * D - .08 * A,
      stick: .2 * T - .2 * F + .15 * D,
      consistency: -.45 * T - .2 * D - .2 * this.fatigue,
      speed: .35 * T + .1 * D - .15 * F,
      skill: -.25 * T - .2 * D - .1 * this.fatigue,
      lossAversion: -.3 * T + .4 * F + .2 * A,
    };
    // playing style (styles.js): how the night wears on them and how they take winning and losing
    const d = this.ap.char.dials; if (!d) return m;
    const h = this.handsThisSession;
    if (d.arc === 'warms_up') { const w = Math.max(0, 1 - h / 40); m.looseness += -.12 * w + .03 * (1 - w); m.aggression -= .1 * w; m.bluff -= .08 * w; }
    else if (d.arc === 'fades') { const f = Math.min(1, Math.max(0, h - 40) / 80); m.looseness += .08 * f; m.consistency -= .3 * f; m.skill -= .1 * f; m.stick += .06 * f; }
    else if (d.arc === 'loosens_late') { const f = Math.min(1, h / 110); m.looseness += .15 * f; m.aggression += .08 * f; m.bluff += .08 * f; }
    const down = this.sessionNet < -25 ? Math.min(1, -this.sessionNet / 140) : 0;
    if (d.whenDown === 'chase') { const c = down * (d.chaseK ?? 1); m.looseness += .18 * c; m.aggression += .1 * c; m.bluff += .12 * c; m.stick += .08 * c; m.consistency -= .12 * c; }
    else if (d.whenDown === 'shell') { m.looseness -= .1 * down; m.aggression -= .12 * down; m.bluff -= .1 * down; m.lossAversion += .3 * down; }
    if (d.whenUp === 'house_money') { m.looseness += .22 * A; m.aggression += .1 * A; m.bluff += .1 * A; m.lossAversion -= .3 * A; }
    else if (d.whenUp === 'protect') { m.looseness -= .1 * A; m.aggression -= .08 * A; m.bluff -= .06 * A; }
    return m;
  }
  summary() {
    const s = [];
    if (this.tilt > .35) s.push('tilted'); else if (this.tilt > .15) s.push('a bit hot');
    if (this.scared > .25) s.push('playing scared');
    if (this.euphoria > .3) s.push('on a high');
    if (this.boredom > .4) s.push('bored');
    if (this.drinks >= 2) s.push(this.drinks >= 4 ? 'tipsy' : 'had a drink or two');
    return s.join(', ') || 'calm';
  }
  // everything about tonight is kept, so a table resumed after the phone closed the app has the same moods and drinks
  toJSON() { const o = {}; for (const k of KEPT) if (this[k]) o[k] = Math.round(this[k] * 1000) / 1000; return o; }
  load(j) { for (const k of KEPT) this[k] = j[k] || 0; }
}
