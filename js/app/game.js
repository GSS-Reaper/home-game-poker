// Game state: bankroll, settings, roster of artificial players (with their memories), the
// tournament ladder, and running a table (cash game or tournament). Saved in localStorage.
import { Table } from '../engine/table.js';
import { RNG } from '../engine/cards.js';
import { defaultRoster, newcomer, pickTable, makeCharacter, upgradeChar, ARCHETYPES, EXTRAS, AUTHORED } from '../ap/cast.js';
import { AP } from '../ap/player.js';
import { Director } from '../ap/expression.js';
import { VENUES, venueForBankroll } from './venues.js';
import { ALIENS } from './aliens.js';

const KEY = 'hgp.v2.state';
export const CASH_STAKES = [
  { id: 'c1', label: '10¢/20¢', sb: 10, bb: 20, buyIn: 2000 },
  { id: 'c2', label: '25¢/50¢', sb: 25, bb: 50, buyIn: 5000 },
  { id: 'c3', label: '$0.50/$1', sb: 50, bb: 100, buyIn: 10000 },
  { id: 'c4', label: '$1/$2', sb: 100, bb: 200, buyIn: 20000 },
  { id: 'c5', label: '$2/$5', sb: 200, bb: 500, buyIn: 50000 },
  { id: 'c6', label: '$5/$10', sb: 500, bb: 1000, buyIn: 100000 },
  { id: 'c7', label: '$10/$20', sb: 1000, bb: 2000, buyIn: 200000 },
  { id: 'c8', label: '$25/$50', sb: 2500, bb: 5000, buyIn: 500000 },
  { id: 'c9', label: '$50/$100', sb: 5000, bb: 10000, buyIn: 1000000 },
  { id: 'c10', label: '$100/$200', sb: 10000, bb: 20000, buyIn: 2000000 },
];
// tournament ladder: buy-in in cents; difficulty = average skill of the table
// Each step is a bit more than double, so one win from the minimum bankroll (3x) isn't quite enough to move up: it takes a win plus a second place.
const LADDER_BUYINS = [20, 50, 110, 250, 550, 1200, 2500, 5500, 12000, 25000, 55000, 120000];
export const LADDER = LADDER_BUYINS.map((d, i) => ({
  level: i + 1, buyIn: d * 100, prizes: [4, 2].map(m => d * 100 * m),   // winner 4x buy-in, runner-up 2x (the whole 6-player pool); two wins in a row at a level earn a free seat one level up
  skill: +(.22 + i * (.64 / (LADDER_BUYINS.length - 1))).toFixed(2), venue: VENUES[i].id,
}));
export const BLIND_LEVELS = [[10, 20], [15, 30], [25, 50], [50, 100], [75, 150], [100, 200], [150, 300], [200, 400], [300, 600], [400, 800], [600, 1200], [1000, 2000], [1500, 3000], [2000, 4000]];
export const HANDS_PER_LEVEL = 10;
export const TOURNEY_CHIPS = 1500;
export const START_BANKROLL = 10000;     // $100
export const INFUSION = 10000;           // (legacy) cookie jar
export const BANKROLL_MULT = 3;          // bankroll rule: never sit down with more than a third of your bankroll (was a quarter until v2.27: too slow to climb)
export const BACKER = { name: 'Sal', share: .5, payback: 1.5 };   // the backer takes half your winnings until paid back 1.5x
export const SEVEN_DEUCE_BBS = 3;   // 7-2 bounty: each player pays 3 big blinds (at the current blinds)

export const money = c => {
  const neg = c < 0; c = Math.abs(Math.round(c));
  const s = c % 100 === 0 ? (c / 100).toLocaleString('en-US') : (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (neg ? '−$' : '$') + s;
};
export const chipsFmt = c => Math.round(c).toLocaleString('en-US');

export const DEFAULT_SETTINGS = { sevenDeuce: true, risingBlinds: true, difficulty: .3, testing: true, speed: 1, humanName: 'You', autoDeal: false, showDealer: false, sound: true, talk: 'quiet', coach: true, rabbit: 'bb' };

export class Game {
  constructor() {
    this.rng = new RNG();
    this.load();
  }
  // ------------------------------------------------------------ persistence
  load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { s = null; }
    if (!s) {
      const roster = defaultRoster((Math.random() * 1e9) | 0);
      s = { v: 2, bankroll: START_BANKROLL, infusions: 0, settings: { ...DEFAULT_SETTINGS }, ladder: { unlocked: 1, history: [] },
        roster: roster.map(c => ({ char: c })), lastSeen: {}, sessionCount: 0, lastPlayedAt: null, career: { hands: 0, net: 0, tourneys: 0, cashes: 0, wins: 0 }, current: null };
    }
    s.settings = { ...DEFAULT_SETTINGS, ...s.settings };
    if (!s.settings.coachIntro) { s.settings.coach = true; s.settings.coachIntro = true; }   // the coach starts switched on once, so it can be found
    if (s.ladder.unlocked > 12) s.ladder.unlocked = 12;
    // retire early random newcomers that have no matching face (only if you've barely met them)
    const known = new Set([...EXTRAS.map(e => e.name), 'Dot', 'Gus', 'Priya', 'Marty', 'Lena', 'Ray', 'Sol', 'Tomás', 'Bev', 'Hank', 'Keisha', 'Walt', 'Mei', 'Duke', 'Rosa', 'Eli']);
    s.roster = s.roster.filter(r => known.has(r.char.name) || (r.relations?.[s.settings.humanName]?.sessions ?? 0) >= 2);
    for (const r of s.roster) { const ex = EXTRAS.find(e => e.name === r.char.name); if (ex) r.char.look = { ...ex.look }; }
    // v2.30: everyone gets a specific playing style and personal quirks. Name, face, skill and voice stay;
    // memories, reads, feelings and what they've learned are stored outside `char` and are kept as they are.
    const taken = new Set(s.roster.filter(r => r.char.styleV >= 2).map(r => r.char.arch));
    for (const r of s.roster) if (!(r.char.styleV >= 2)) r.char = upgradeChar(r.char, taken);
    this.s = s;
    this.save();
  }
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.s)); }
    catch (e) { console.warn('save failed', e); this.trimForSpace(); try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* give up */ } }
  }
  trimForSpace() {
    for (const r of this.s.roster) if (r.memory?.episodes) r.memory.episodes = r.memory.episodes.slice(-40);
    const c = this.s.coach; if (c) { c.spots = (c.spots || []).slice(-80); c.decisions = (c.decisions || []).slice(-120); }
  }
  reset() { localStorage.removeItem(KEY); this.load(); }
  get settings() { return this.s.settings; }
  get bankroll() { return this.s.bankroll; }

  // ------------------------------------------------------------ roster
  rosterAPs() { return this.s.roster; }
  apFromRecord(rec, director) {
    // saved players keep their own copy of their description: refresh it so wording fixes reach them
    const A = ARCHETYPES[rec.char?.arch], au = AUTHORED.find(a => a.name === rec.char?.name);
    if (A) { rec.char.archLabel = A.label; rec.char.archBlurb = A.blurb; }
    if (au?.bio && !rec.char.alien) rec.char.bio = au.bio;
    const opts = { humanName: this.settings.humanName, director, rng: new RNG(this.rng.int(2 ** 31)) };
    return rec.models || rec.memory ? AP.from(rec, opts) : new AP(rec.char, opts);
  }
  saveAP(ap) {
    if (ap.char.alien) { const list = this.alienRecords(), k = list.findIndex(r => r.char.name === ap.name); list[k >= 0 ? k : list.length] = ap.toJSON(); return; }
    const i = this.s.roster.findIndex(r => r.char.name === ap.name);
    const j = ap.toJSON();
    if (i >= 0) this.s.roster[i] = j; else this.s.roster.push(j);
  }
  /** make sure the roster can field a table at this difficulty; grow it with newcomers if needed */
  ensureCoverage(target) {
    const chars = this.s.roster.map(r => r.char);
    const used = new Set(chars.map(c => c.name)), taken = new Set(chars.map(c => c.arch));
    const near = chars.filter(c => Math.abs(c.skill - target) < .15).length;
    let add = Math.max(0, 6 - near);
    while (add-- > 0) {
      const arch = target > .7 ? this.rng.pick(['grinder', 'grinder', 'thinker', 'omc']) : target > .5 ? this.rng.pick(['grinder', 'omc', 'thinker', 'weaktight', 'lagfish']) : null;
      const lo = Math.max(.08, target - .12), hi = Math.min(.95, target + .12);
      const c = newcomer(this.rng, used, arch, this.rng.uniform(lo, hi), taken);
      this.s.roster.push({ char: c });
    }
  }
  /** rotation: now and then a non-regular retires and a newcomer shows up */
  rotate() {
    const r = this.s.roster;
    if (r.length > 22 && this.rng.chance(.35)) {
      const authored = new Set(['Dot', 'Gus', 'Priya', 'Marty', 'Lena', 'Ray', 'Sol', 'Tomás', 'Bev', 'Hank', 'Keisha', 'Walt', 'Mei', 'Duke', 'Rosa', 'Eli']);
      const cand = r.filter(x => !authored.has(x.char.name) && (x.relations?.[this.settings.humanName]?.sessions ?? 0) < 2);
      if (cand.length) { const out = this.rng.pick(cand); this.s.roster.splice(r.indexOf(out), 1); }
    }
    if (this.rng.chance(.3)) {
      const used = new Set(r.map(x => x.char.name)), taken = new Set(r.map(x => x.char.arch));
      this.s.roster.push({ char: newcomer(this.rng, used, null, null, taken) });
    }
  }
  pickOpponents(target, n = 5) {
    this.ensureCoverage(target);
    const chars = this.s.roster.map(r => r.char);
    const now = Date.now();
    const lastSeen = Object.fromEntries(Object.entries(this.s.lastSeen).map(([k, t]) => [k, Math.max(0, 3 - (now - t) / 3.6e6)]));
    const picked = pickTable(chars, n, target, this.rng, { lastSeen });
    return picked.map(c => this.s.roster.find(r => r.char.name === c.name));
  }

  // ------------------------------------------------------------ the Far Table (secret)
  /** free entry by invitation; prizes scale with how far up the ladder you are */
  farLevel() {
    const top = LADDER[Math.max(0, this.s.ladder.unlocked - 1)];
    return { level: 'far', far: true, buyIn: 0, prizes: [top.buyIn * 4, top.buyIn * 2], skill: .6, venue: 'far' };
  }
  alienRecords() {
    const have = (this.s.aliens ??= []);
    for (const a of ALIENS) if (!have.some(r => r.char.name === a.name)) {
      const c = makeCharacter({ name: a.name, arch: a.arch, skill: a.skill, voice: 'alien', look: { alien: a.kind, hue: a.hue }, bio: a.blurb });
      c.alien = true; c.archLabel = a.label; c.look = { alien: a.kind, hue: a.hue };
      have.push({ char: c });
    }
    for (const r of have) { const a = ALIENS.find(x => x.name === r.char.name); if (a) r.char.archLabel = a.label; }   // keep labels current
    return have;
  }
  // ------------------------------------------------------------ money
  canAfford(c) { return this.s.bankroll >= c; }
  /** bankroll rule: a buy-in can be at most a third of your bankroll */
  needFor(buyIn) { return buyIn * BANKROLL_MULT; }
  canEnter(buyIn) { return this.s.bankroll >= this.needFor(buyIn); }
  /** free seats won by winning two tournaments in a row one level down (like a satellite): level -> count */
  get tickets() { return (this.s.tickets ??= {}); }
  hasTicket(level) { return (this.tickets[level] ?? 0) > 0; }
  get backer() { return (this.s.backer ??= { owed: 0, stakes: 0, lent: 0, repaid: 0 }); }
  /** Sal will stake you back up to one level below your best tournament level (never below level 1) */
  backerOffer() {
    if (this.s.current) return null;
    const lvl = Math.max(1, this.s.ladder.unlocked - 1);
    const need = this.needFor(LADDER[lvl - 1].buyIn);
    if (this.s.bankroll >= need) return null;
    const amount = Math.ceil((need - this.s.bankroll) / 1000) * 1000;
    return { level: lvl, amount, owe: Math.round(amount * BACKER.payback), stakes: this.backer.stakes };
  }
  takeStake() {
    const o = this.backerOffer(); if (!o) return null;
    const b = this.backer; b.owed += o.owe; b.stakes++; b.lent += o.amount;
    this.s.bankroll += o.amount;
    (b.history ??= []).push({ at: Date.now(), type: 'stake', amount: o.amount, owe: o.owe, owedAfter: b.owed, note: `So you could play level ${o.level}` });
    this.save(); return o;
  }
  /** half of any winnings go to the backer until the debt is paid; returns what was paid */
  repayFrom(winnings, note = '') {
    const b = this.backer; if (!(winnings > 0) || !b.owed) return 0;
    const pay = Math.min(b.owed, Math.round(winnings * BACKER.share));
    b.owed -= pay; b.repaid += pay; this.s.bankroll -= pay;
    (b.history ??= []).push({ at: Date.now(), type: 'repay', amount: pay, won: winnings, owedAfter: b.owed, note });
    return pay;
  }
  needsInfusion() { return false; }
  takeInfusion() { this.s.bankroll += INFUSION; this.s.infusions++; this.save(); }
  roomVenue() { return venueForBankroll(this.s.bankroll / 100); }
}

// ======================================================================== a sitting
/**
 * One sitting at a table (cash game or tournament). The UI drives hands one at a time.
 * mode 'cash': {stake}; mode 'tourney': {level}
 */
export class Sitting {
  constructor(game, mode, cfg, log) {
    this.game = game; this.mode = mode; this.cfg = cfg; this.log = log;
    const S = game.settings;
    this.director = new Director(S.talk ?? 'quiet');
    for (const k of game.s.talkHeard ?? []) this.director.markHeard(k);   // lines heard lately aren't used again
    if (cfg.resume?.talk) this.director.load(cfg.resume.talk);
    const hoursSince = game.s.lastPlayedAt ? (Date.now() - game.s.lastPlayedAt) / 3.6e6 : 24;
    let target, venueId;
    if (mode === 'cash') { target = .2 + .55 * S.difficulty; this.stake = cfg.stake; venueId = game.roomVenue().id; this.director.cash = true; this.director.bb = cfg.stake.bb; }
    else { this.level = cfg.level === 'far' ? game.farLevel() : LADDER[cfg.level - 1]; target = this.level.skill; venueId = this.level.venue; }
    this.venueId = venueId;
    this.target = target;
    const snap = cfg.resume || null;
    if (snap) venueId = this.venueId = snap.venueId;
    if (!snap && cfg.level !== 'far') game.rotate();
    const far = this.level?.far;
    const pool = far ? game.alienRecords() : game.s.roster;
    const recs = snap ? snap.names.map(n => pool.find(r => r.char.name === n)).filter(Boolean)
      : far ? game.rng.sample(game.alienRecords(), 5) : game.pickOpponents(target, 5);
    if (snap && recs.length !== 5) throw new Error('could not find the same players to resume');
    this.aps = recs.map(r => game.apFromRecord(r, this.director));
    if (!snap) for (const ap of this.aps) ap.startSession(hoursSince);
    this.human = { name: S.humanName, interactive: true };
    // seat order: human at seat 0, APs around
    const players = [this.human, ...this.aps];
    let stacks, sb, bb;
    if (mode === 'cash') {
      stacks = players.map(() => cfg.stake.buyIn); sb = cfg.stake.sb; bb = cfg.stake.bb;
      if (!snap) game.s.bankroll -= cfg.stake.buyIn;
      this.buyIns = snap ? snap.buyIns : cfg.stake.buyIn;
    } else {
      stacks = players.map(() => TOURNEY_CHIPS); [sb, bb] = BLIND_LEVELS[0];
      this.paid = snap ? (snap.paid ?? this.level.buyIn) : cfg.ticket && game.hasTicket(cfg.level) ? 0 : this.level.buyIn;
      if (!snap) { if (cfg.ticket && !this.paid) game.tickets[cfg.level]--; else game.s.bankroll -= this.paid; }
      this.blindLevel = snap ? snap.blindLevel : 0; this.finishOrder = snap ? snap.finishOrder.slice() : []; // seats in order of elimination
      if (snap) [sb, bb] = BLIND_LEVELS[this.blindLevel];
    }
    if (snap) stacks = snap.stacks.slice();
    this.table = new Table(players, { sb, bb, stacks, rng: new RNG(game.rng.int(2 ** 31)),
      sevenDeuce: { on: S.sevenDeuce, bbs: SEVEN_DEUCE_BBS }, firstHandId: game.s.career.hands, dead: snap?.dead ?? 0, deadFrom: snap?.deadFrom ?? {} });
    this.table.listeners.push(ev => { if (ev.type === 'hand_start') this.director.newHand(ev.hand); });
    this.handsHere = snap ? snap.handsHere : 0;
    if (snap) { this.table.button = snap.button; if (snap.sb) this.table.setBlinds(snap.sb, snap.bb, 0); }
    this.greetings = [];
    if (!snap) for (const ap of this.aps) { const g = ap.greet(0); if (g) this.greetings.push({ seat: ap.seat, text: g.text }); }
    this.greetings = this.greetings.slice(0, 2);
    this.resumed = !!snap;
    // cash games: who has sat at this table tonight, and which seats are empty (seat -> hands until someone sits down; -1 = nobody left to come)
    this.seen = new Set(snap?.seen ?? this.aps.map(a => a.name)); this.empty = { ...(snap?.empty ?? {}) };
    game.s.current = snap ? game.s.current : { mode, startedAt: Date.now(), humanStack: mode === 'cash' ? cfg.stake.buyIn : null, buyIn: mode === 'tourney' ? this.paid : null };
    this.snapshot();
    game.save();
    log?.session({ mode, cfg: mode === 'cash' ? cfg.stake : this.level, opponents: this.aps.map(a => ({ name: a.name, type: a.char.archLabel, skill: +a.skill.toFixed(2) })), venue: venueId, settings: S });
  }
  /** saved after every hand so the game can pick up where it left off if the phone closes the app */
  snapshot() {
    const t = this.table;
    if (!this.game.s.current) return;
    this.game.s.talkHeard = this.director.heard_.slice();
    this.game.s.current.snap = { mode: this.mode, talk: this.director.toJSON(), stakeId: this.stake?.id ?? null, level: this.level?.level ?? null, names: this.aps.map(a => a.name),
      stacks: t.stacks.slice(), button: t.button, sb: t.sb, bb: t.bb, blindLevel: this.blindLevel ?? 0, finishOrder: (this.finishOrder || []).slice(),
      handsHere: this.handsHere, paid: this.paid ?? null, buyIns: this.buyIns ?? 0, venueId: this.venueId, seen: [...(this.seen ?? [])], empty: { ...(this.empty ?? {}) }, dead: t.dead ?? 0, deadFrom: { ...(t.deadFrom ?? {}) }, coach: this.coachNotes?.() ?? this.cfg.resume?.coach ?? null, at: Date.now() };
  }
  get humanSeat() { return 0; }
  get humanStack() { return this.table.stacks[0]; }

  /** before each hand: rebuys (cash), blinds (tourney) */
  prepareHand() {
    const t = this.table, S = this.game.settings;
    const notes = [];
    if (this.mode === 'cash') {
      for (let i = 1; i < t.n; i++) {
        const ap = this.aps[i - 1];
        if (this.empty[i] !== undefined) {
          // an empty seat: after a few hands someone new sits down (if anyone is left who hasn't played tonight)
          if (this.empty[i] > 0 && --this.empty[i] === 0) this.seatNewcomer(i, notes);
        } else if (t.stacks[i] <= 0) {
          // busted: they go home, and the seat stays empty for a little while
          ap.endSession(); this.game.saveAP(ap);
          this.empty[i] = this.joinerLeft() ? 2 + this.game.rng.int(5) : -1;
          notes.push({ seat: i, kind: 'leave', text: `${ap.name} is out of chips and heads home` });
        } else if (t.stacks[i] < .35 * this.stake.buyIn && ap.rng.chance(.5)) {
          const add = this.stake.buyIn - t.stacks[i];
          t.stacks[i] = this.stake.buyIn; notes.push({ seat: i, kind: 'topup', text: `${ap.name} tops up (${money(add)})` });
        }
      }
      // never leave you sitting alone while someone is on their way: they arrive now
      const live = () => t.stacks.filter(x => x > 0).length;
      for (const [seat, k] of Object.entries(this.empty)) if (live() < 2 && k > 0) this.seatNewcomer(+seat, notes);
    } else {
      for (const ap of this.aps) ap.tourney = { paid: 2 };
      if (S.risingBlinds) {
        const lvl = Math.min(BLIND_LEVELS.length - 1, Math.floor(this.handsHere / HANDS_PER_LEVEL));
        if (lvl !== this.blindLevel) { this.blindLevel = lvl; const [sb, bb] = BLIND_LEVELS[lvl]; t.setBlinds(sb, bb, 0); notes.push({ seat: -1, kind: 'blinds', level: lvl, sb, bb, text: `Blinds go up: ${sb}/${bb}` }); }
      }
    }
    return notes;
  }
  /** cash: someone from the regulars who hasn't sat down tonight (closest to this table's level first) */
  joiner() {
    const seated = new Set(this.aps.map(a => a.name));
    const pool = this.game.s.roster.filter(r => !this.seen.has(r.char.name) && !seated.has(r.char.name) && !r.char.alien);
    if (!pool.length) return null;
    pool.sort((a, b) => Math.abs(a.char.skill - this.target) - Math.abs(b.char.skill - this.target));
    return this.game.rng.pick(pool.slice(0, 4));
  }
  joinerLeft() { return !!this.joiner(); }
  seatNewcomer(i, notes) {
    const rec = this.joiner();
    if (!rec) { this.empty[i] = -1; return; }
    const ap = this.game.apFromRecord(rec, this.director);
    const hoursSince = this.game.s.lastSeen[ap.name] ? (Date.now() - this.game.s.lastSeen[ap.name]) / 3.6e6 : 24;
    ap.startSession(hoursSince);
    this.aps[i - 1] = ap; this.table.players[i] = ap; this.table.stacks[i] = this.stake.buyIn;
    this.seen.add(ap.name); delete this.empty[i];
    const g = ap.greet(0);
    notes.push({ seat: i, kind: 'join', name: ap.name, text: `${ap.name} sits down with ${money(this.stake.buyIn)}`, greet: g?.text });
  }
  /** cash: you have busted everyone who sat down tonight and nobody is left to come in */
  get cleanedOut() {
    if (this.mode !== 'cash') return false;
    for (let i = 1; i < this.table.n; i++) if (this.table.stacks[i] > 0 || (this.empty[i] ?? 0) > 0 || (this.empty[i] === undefined)) return false;
    return true;
  }
  /** after each hand: eliminations, saving */
  afterHand(ev) {
    this.handsHere++;
    this.game.s.career.hands++;
    const t = this.table;
    if (this.mode === 'tourney') {
      const busted = [];
      for (let i = 0; i < t.n; i++) if (t.stacks[i] <= 0 && !this.finishOrder.includes(i)) busted.push(i);
      // players busted in the same hand: smaller starting stack finishes lower
      busted.sort((a, b) => (ev.startStacks?.[a] ?? 0) - (ev.startStacks?.[b] ?? 0));
      this.finishOrder.push(...busted);
    }
    for (const ap of this.aps) { this.game.saveAP(ap); this.game.s.lastSeen[ap.name] = Date.now(); }
    this.game.s.lastPlayedAt = Date.now();
    if (this.game.s.current && this.mode === 'cash') this.game.s.current.humanStack = t.stacks[0];
    this.snapshot();
    this.game.save();
  }
  rebuyHuman() {
    if (this.mode !== 'cash' || !this.game.canAfford(this.stake.buyIn)) return false;
    this.game.s.bankroll -= this.stake.buyIn; this.buyIns += this.stake.buyIn;
    this.table.stacks[0] += this.stake.buyIn; if (this.game.s.current) this.game.s.current.humanStack = this.table.stacks[0]; this.snapshot(); this.game.save(); return true;
  }
  /** tournament status */
  tourneyState() {
    if (this.mode !== 'tourney') return null;
    const alive = this.table.stacks.map((s, i) => [s, i]).filter(([s]) => s > 0);
    const humanOut = this.table.stacks[0] <= 0;
    const place = humanOut ? 6 - this.finishOrder.indexOf(0) : null;
    return { alive: alive.length, humanOut, place, over: alive.length <= 1 };
  }
  /** finish the tournament without the human (fast) after they bust */
  simulateRest() {
    const t = this.table; let guard = 0;
    while (t.stacks.filter(s => s > 0).length > 1 && guard++ < 3000) {
      this.prepareHand();
      const g = t.playHand(); let r = g.next();
      while (!r.done) r = g.next(r.value.type === 'decide' ? { kind: 'fold' } : false);
      this.afterHand({});
    }
  }
  /** leave the table: settle money, close the session for everyone */
  finish() {
    const g = this.game, t = this.table;
    if (t.dead) t.refundDead();   // rabbit money nobody got to win yet goes back to whoever paid it
    let result = {};
    if (this.mode === 'cash') {
      const cashOut = t.stacks[0];
      g.s.bankroll += cashOut;
      result = { cashOut, net: cashOut - this.buyIns };
      result.backerPaid = g.repayFrom(result.net, `Cash game ${this.stake.label}, up ${money(result.net)}`);
      g.s.career.net += result.net;
    } else {
      const order = [...this.finishOrder];
      const winner = t.stacks.findIndex(s => s > 0);
      if (winner >= 0 && !order.includes(winner)) order.push(winner);
      const place = 6 - order.indexOf(0);
      const prize = place <= 2 ? this.level.prizes[place - 1] : 0;
      g.s.bankroll += prize;
      g.s.career.tourneys++; if (prize) g.s.career.cashes++; if (place === 1) g.s.career.wins++;
      const paid = this.paid ?? this.level.buyIn;
      g.s.career.net += prize - paid;
      if (place <= 2 && g.s.ladder.unlocked === this.level.level) g.s.ladder.unlocked = Math.min(LADDER.length, this.level.level + 1);
      g.s.ladder.history.push({ level: this.level.level, place, prize, at: Date.now() });
      result = { place, prize, net: prize - paid, unlocked: g.s.ladder.unlocked, free: !paid };
      if (!this.level.far) {
        // win streak: two 1st places in a row at the same level earn a free seat one level up (any other finish resets it)
        const L = this.level.level, st = g.s.ladder.streak;
        const n = place === 1 ? (st?.level === L ? st.count : 0) + 1 : 0;
        if (n >= 2 && L < LADDER.length) { g.tickets[L + 1] = (g.tickets[L + 1] ?? 0) + 1; result.ticket = L + 1; g.s.ladder.streak = null; }
        else { g.s.ladder.streak = n ? { level: L, count: n } : null; if (n === 1 && L < LADDER.length) result.streak = L; }
      }
      result.backerPaid = g.repayFrom(prize, `${this.level.far ? 'The Far Table' : `Level ${this.level.level} tournament`}, ${place === 1 ? '1st' : '2nd'} place`);
      if (this.level.far) { result.far = true; if (place === 1) (g.s.secret ??= {}).farWins = (g.s.secret.farWins ?? 0) + 1; }
    }
    for (const ap of this.aps) { ap.endSession(); g.saveAP(ap); }
    g.s.sessionCount++; g.s.current = null; g.s.lastPlayedAt = Date.now();
    g.save();
    this.log?.event({ type: 'session_end', result });
    return result;
  }
}
