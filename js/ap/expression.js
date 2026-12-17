import { alienLines } from '../app/aliens.js';
// How an AP shows itself: think time (timing tells) and table talk (verbal tells + personality).
// Report 3 #2/#3: rule-matched pre-written lines, priority tiers, cooldowns, shuffle-bags so
// nothing repeats soon, one table-level "director" so the table never gets noisy.
import { BANK } from './dialogue.js';
import { mergeInto } from './dialogue_more.js';
import { lineFits } from './linefacts.js';
mergeInto(BANK);

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

// ------------------------------------------------------------------ think time
// Bands (R133): snap 0.4–1s, normal 1.5–3s, tank 3–6s, hard cap 8s.
// Timing habits are personal and only ~70% reliable (R128).
export function thinkTime(ap, d, view, rng) {
  const tempo = ap.char.tempo;                 // 0 fast … 1 slow
  const mood = ap.affect.mods();
  const hab = ap.char.timingHabit;
  let t;
  const preflop = view.street === 'preflop';
  if (preflop && d.kind === 'fold' && view.toCall <= view.bb * 3) t = rng.uniform(.4, 1.1);
  else if (d.difficulty < .3) t = rng.uniform(.5, 1.4) + .8 * tempo;
  else if (d.difficulty < .65) t = rng.uniform(1.3, 2.8) + .8 * tempo;
  else t = rng.uniform(2.8, 5.5) + 1.2 * tempo;
  if (d.to && d.to >= view.maxTo) t += rng.uniform(.8, 2);   // all-in decisions take a beat
  if (view.street === 'river' && d.kind !== 'fold' && d.kind !== 'check') t += .5;
  const habitOn = rng.next() < .7;
  if (habitOn) {
    if (hab === 'snap_check_weak' && d.kind === 'check' && (d.cls === 'air' || d.cls === 'medium')) t = rng.uniform(.4, .9);
    if (hab === 'tank_then_strong' && (d.cls === 'nuts' || d.cls === 'strong') && view.toCall > 0 && d.kind !== 'fold') t = rng.uniform(4, 7);
    if (hab === 'snap_bet_bluff' && d.kind === 'raise' && d.cls === 'air') t = rng.uniform(.5, 1);
    if (hab === 'quick_call_draw' && d.kind === 'call' && d.cls === 'draw') t = rng.uniform(.5, 1.1);
  }
  // generic amateur timing (Elwood): a pause before betting a big hand ("how much can I get?"),
  // a quick bet when bluffing (get it over with). Only about half the time, weaker for regulars.
  if (view.toCall === 0 && d.kind === 'raise' && view.street !== 'preflop' && rng.next() < .5 * (1.1 - ap.skill)) {
    if (d.cls === 'nuts' || d.cls === 'strong') t = rng.next() < .2 ? rng.uniform(.6, 1.1) : Math.max(t, rng.uniform(3.2, 5.5));   // sometimes snap the nuts too
    else if (d.cls === 'air') t = Math.min(t, rng.uniform(.6, 1.15));
  }
  t *= 1 - .35 * clamp(mood.speed, -1, 1);
  t += ap.target != null ? ap.memory.latency(ap.nameOf(ap.target)) : 0;
  return Math.round(clamp(t, .4, 8) * 10) / 10;
}

// ------------------------------------------------------------------ the director
// One per table: at most two lines per hand, higher tiers first (tier 1 = must-hear).
export class Director {
  // level: 'off' | 'quiet' | 'normal' | 'chatty' (the Table talk setting). Quiet: no filler (small talk, boredom,
  // superstition, grumbles), fewer lines overall; reactions to real events and the verbal tells stay.
  constructor(level = 'quiet') { this.budget = 2; this.hand = 0; this.recent = []; this.level = level; this.cash = false; this.bb = 2; this.fmt = null; }
  newHand(h) { this.hand = h; this.budget = this.level === 'chatty' ? 3 : this.level === 'quiet' ? 1 : 2; }
  allow(tier) {
    if (tier === 1) return this.budget-- > -1;      // tier 1 may exceed budget by one
    if (this.budget <= 0) return false;
    if (tier === 3 && this.budget < 2) return false;
    this.budget--; return true;
  }
  heard(text) { this.recent.push(text); if (this.recent.length > 40) this.recent.shift(); }
  wasRecent(text) { return this.recent.includes(text); }
}

export const TIER = {
  seven_deuce: 1, adapt_bluffs_big: 1, adapt_always_stabs: 1, adapt_folds_to_pressure: 1, adapt_calls_everything: 1,
  adapt_raise_means_monster: 1, adapt_tight_player: 1, bad_beat: 1, got_bluffed: 1, greet_new: 1, greet_return: 1,
  call_grudge: 2, callback_bluff: 2, callback_beat: 2, rival_jab: 2, show_bluff: 2, win_needle: 2, lose_excuse: 2,
  big_win: 2, bust: 2, tilt_rant: 2, friend_soft: 2, bet_strong: 2, bet_weak: 2, bet_bluff_polite: 2, call_curious: 2, fold_grumble: 3,
  small_talk: 3, bored: 3, superstition: 3, nice_hand: 3, leave: 1,
};

// ------------------------------------------------------------------ speaker
// Each AP keeps its own shuffle-bags and cooldowns (saved, so lines don't repeat across sessions).
export class Speaker {
  constructor(ap) {
    this.ap = ap;
    this.bags = {};            // situation -> remaining indices
    this.lastSaid = {};        // situation -> hand number
    this.lastAny = -99;
    this.recentLines = [];
  }
  pool(sit) {
    if (this.ap.char.voice === 'alien') return alienLines(this.ap.name, sit);   // the Far Table: their own lines only
    const s = BANK[sit]; if (!s) return [];
    const mine = s[this.ap.char.voice] || [];
    // mostly in their own voice; generic lines fill in
    return mine.length ? [...mine, ...mine, ...(s.any || [])] : (s.any || []);
  }
  /** try to say something; returns {text, sit} or null */
  say(sit, hand, opts = {}) {
    const ap = this.ap, rng = ap.rng, tier = TIER[sit] ?? 2;
    const chat = ap.char.traits.chattiness;
    const level = ap.director?.level ?? 'normal';
    if (level === 'off') return null;
    if (level === 'quiet' && (tier === 3 || sit === 'tilt_rant') && !opts.force) return null;
    const lvlMul = level === 'quiet' ? .55 : level === 'chatty' ? 1.5 : 1;
    if (!opts.force) {
      const gap = Math.round((3 + 10 * (1 - chat)) * (level === 'chatty' ? .6 : level === 'quiet' ? 1.6 : 1));                   // quieter players wait longer between lines
      if (tier > 1 && hand - this.lastAny < gap) return null;
      const sitGap = tier === 3 ? 25 : 8;
      if (hand - (this.lastSaid[sit] ?? -99) < sitGap) return null;
      const p = Math.min(1, lvlMul * (opts.p ?? 1) * (tier === 1 ? .45 + .55 * chat : tier === 2 ? .15 + .6 * chat : .05 + .25 * chat));
      if (rng.next() > p) return null;
    }
    const pool = this.pool(sit); if (!pool.length) return null;
    const bag = (this.bags[sit] ??= []);
    if (!bag.length) { const idx = [...pool.keys()]; this.bags[sit] = rng.shuffle(idx); }
    let text = null;
    // lines that don't fit this hand go back in the bag for another time
    const unfit = [];
    for (let tries = 0; tries < 4 && this.bags[sit].length;) {
      const i = this.bags[sit].pop(), cand = pool[i];
      if (cand && !lineFits(cand, opts.facts)) { unfit.push(i); continue; }
      tries++;
      if (cand && !this.recentLines.includes(cand) && !(ap.director?.wasRecent(cand))) { text = cand; break; }
    }
    if (!text && !this.bags[sit].length) this.bags[sit] = rng.shuffle([...pool.keys()]);   // only misfits left: start a fresh bag for next time
    else this.bags[sit].unshift(...unfit);
    if (!text) return null;
    if (ap.director && !opts.force && !ap.director.allow(tier)) return null;
    this.lastSaid[sit] = hand; this.lastAny = hand;
    this.recentLines.push(text); if (this.recentLines.length > 30) this.recentLines.shift();
    ap.director?.heard(text);
    return { text: text.replace('{you}', ap.humanName), sit };
  }
  toJSON() { return { lastSaid: this.lastSaid, recentLines: this.recentLines }; }
  load(j) { if (!j) return; this.recentLines = j.recentLines || []; this.lastSaid = {}; this.lastAny = -99; }
}

/** what an AP says while acting (verbal tells: strong talk ≈ strong, polite/quiet ≈ bluff, "I'm on a draw" ≈ strong) */
export function actionLine(ap, d, view, rng) {
  const sp = ap.speaker, h = view.hand;
  const vsHuman = d.target === ap.humanSeat;
  const rel = d.target != null ? ap.rel(d.target) : null;
  if (d.kind === 'raise') {
    if (d.cls === 'nuts' || d.cls === 'strong') {
      // actors (mid-skill, ego) sometimes misdirect ("I'm on a draw") — Elwood: weak talk = strong
      if (ap.skill > .3 && ap.skill < .7 && ap.char.traits.ego > .5 && rng.next() < .35) return sp.say('bet_weak', h, { p: .6, facts: { opps: view.canAct?.filter(s => s !== ap.seat).length ?? 0 } });
      return sp.say('bet_strong', h, { p: .7 });
    }
    if (d.cls === 'air') return sp.say('bet_bluff_polite', h, { p: .35 });
    return null;
  }
  if (d.kind === 'call' && view.street !== 'preflop') {
    if (vsHuman && rel && rel.grudge > .3) return sp.say('call_grudge', h, { p: 1 });
    if (vsHuman && ap.recallKind('bluffed_by', ap.humanName)) return sp.say('callback_bluff', h, { p: .5 });
    if (rel && rel.rivalry > .4) return sp.say('rival_jab', h, { p: .5 });
    if (d.cls === 'air' || d.cls === 'medium') return sp.say('call_curious', h, { p: .5 });
  }
  if (d.kind === 'check' && rel && rel.friendship > .7 && view.street === 'river') return sp.say('friend_soft', h, { p: .4 });
  if (d.kind === 'fold' && view.toCall > view.pot * .5 && view.street !== 'preflop') return sp.say('fold_grumble', h, { p: .4 });
  return null;
}
