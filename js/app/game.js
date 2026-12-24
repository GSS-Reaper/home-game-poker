// Game state: bankroll, settings, roster of artificial players (with their memories), the
// tournament ladder, and running a table (cash game or tournament). Saved in localStorage.
import { Table } from '../engine/table.js';
import { RNG } from '../engine/cards.js';
import { defaultRoster, newcomer, facesLeft, pickTable, makeCharacter, upgradeChar, ARCHETYPES, EXTRAS, AUTHORED } from '../ap/cast.js';
import { AP } from '../ap/player.js';
import { plainBio } from '../ap/styles.js';
import { Director } from '../ap/expression.js';
import { VENUES, venueForBankroll } from './venues.js';
import { ALIENS } from './aliens.js';
import { writeStore, onSaveFailed, saveHand, readHand, dropHand } from './store.js';
import { foldIn } from './book.js';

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
// how a tournament is set up: starting chips, and how many hands between blind raises (0 = they never go up).
// Chosen when you enter (settings.structure), then fixed for that tournament (snap.structure). Money and prizes don't depend on it.
export const CHIP_CHOICES = [1000, 1500, 2000, 3000, 4000], EVERY_CHOICES = [6, 8, 10, 15, 20, 0];
export const PRESETS = { quick: { chips: 1500, every: 6 }, standard: { chips: 1500, every: 10 }, long: { chips: 3000, every: 15 } };
export const HANDS_PER_LEVEL = PRESETS.standard.every, TOURNEY_CHIPS = PRESETS.standard.chips;
// typical number of hands down to one winner, for each of CHIP_CHOICES (measured: node js/sim/length.js 600)
export const LENGTHS = { 6: [39, 46, 51, 57, 61], 8: [48, 57, 62, 70, 77], 10: [55, 64, 70, 82, 91], 15: [71, 82, 92, 106, 118], 20: [84, 97, 108, 128, 142], 0: [241, 355, 413, 580, 819] };
/** a setup that's safe to play, whatever was saved */
export function cleanStructure(x) {
  if (PRESETS[x?.kind]) return { kind: x.kind, ...PRESETS[x.kind] };
  return CHIP_CHOICES.includes(x?.chips) && EVERY_CHOICES.includes(x?.every) ? { kind: 'custom', chips: x.chips, every: x.every } : { kind: 'standard', ...PRESETS.standard };
}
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

export const DEFAULT_SETTINGS = { sevenDeuce: true, structure: { kind: 'standard', ...PRESETS.standard }, difficulty: .3, testing: true, speed: 1, humanName: 'You', autoDeal: false, showDealer: false, sound: true, talk: 'quiet', coach: true, rabbit: 'bb' };

export class Game {
  /** saved: what openStore() found (null for a new player) */
  constructor(saved = null) {
    this.rng = new RNG(); this.saveFailed = null;
    onSaveFailed(() => this.lastResort());
    this.load(saved);
  }
  // ------------------------------------------------------------ persistence
  load(s = null) {
    this.text = new WeakMap();      // each player's saved text, reused until that player changes (see save)
    if (!s) {
      const roster = defaultRoster((Math.random() * 1e9) | 0);
      s = { v: 2, bankroll: START_BANKROLL, infusions: 0, settings: { ...DEFAULT_SETTINGS }, ladder: { unlocked: 1, history: [] },
        roster: roster.map(c => ({ char: c })), lastSeen: {}, sessionCount: 0, lastPlayedAt: null, career: { hands: 0, net: 0, tourneys: 0, cashes: 0, wins: 0 }, current: null, book: {}, bookFrom: Date.now() };
    }
    // before v2.39 the only choice was a switch: blinds go up, or never. Keep what they had, also for a tournament still going.
    const was = s.settings?.risingBlinds === false ? { kind: 'custom', chips: TOURNEY_CHIPS, every: 0 } : null;
    s.settings = { ...DEFAULT_SETTINGS, ...s.settings }; delete s.settings.risingBlinds;
    if (was) s.settings.structure = was;
    s.settings.structure = cleanStructure(s.settings.structure);
    if (s.current?.snap?.mode === 'tourney' && !s.current.snap.structure) s.current.snap.structure = was ?? cleanStructure(null);
    if (!s.settings.coachIntro) { s.settings.coach = true; s.settings.coachIntro = true; }   // the coach starts switched on once, so it can be found
    if (s.ladder.unlocked > 12) s.ladder.unlocked = 12;
    // retire early random newcomers that have no matching face (only if you've barely met them)
    const known = new Set([...EXTRAS.map(e => e.name), 'Dot', 'Gus', 'Priya', 'Marty', 'Lena', 'Ray', 'Sol', 'Tomás', 'Bev', 'Hank', 'Keisha', 'Walt', 'Mei', 'Duke', 'Rosa', 'Eli']);
    for (const n of s.current?.snap?.names ?? []) known.add(n);     // never anyone from a game you can still resume
    s.roster = s.roster.filter(r => known.has(r.char.name) || (r.relations?.[s.settings.humanName]?.sessions ?? 0) >= 2);
    for (const r of s.roster) { const ex = EXTRAS.find(e => e.name === r.char.name); if (ex) r.char.look = { ...ex.look }; }
    // v2.30: everyone gets a specific playing style and personal quirks. Name, face, skill and voice stay;
    // memories, reads, feelings and what they've learned are stored outside `char` and are kept as they are.
    const taken = new Set(s.roster.filter(r => r.char.styleV >= 2).map(r => r.char.arch));
    for (const r of s.roster) if (!(r.char.styleV >= 2)) r.char = upgradeChar(r.char, taken);
    this.s = s;
    if (s.settings.humanName !== 'You') this.renameInMemories('You', s.settings.humanName);   // (before v2.31, setting your name made everyone forget you)
    this.save();
  }
  /** Players' records are most of the save, and only the ones at the table change, so everyone else's text is reused. */
  save() {
    const { roster, aliens, ...rest } = this.s, at = rest.savedAt = this.s.savedAt = Math.max(Date.now(), (this.s.savedAt ?? 0) + 1);
    const list = a => '[' + a.map(r => { let t = this.text.get(r); if (!t) this.text.set(r, t = JSON.stringify(r)); return t; }).join(',') + ']';
    writeStore(`${JSON.stringify(rest).slice(0, -1)},"roster":${list(roster)}${aliens ? `,"aliens":${list(aliens)}` : ''}}`, at);
  }
  /** neither copy could be written (the phone is out of space): let go of what players remember about each other's
   *  small pots, never anything about you, and try once more. If that fails too, the app says so. */
  lastResort() {
    if (this.trimmed) { this.saveFailed?.(); return; }
    this.trimmed = true; const you = this.settings.humanName;
    for (const r of this.s.roster) if (r.memory?.episodes) { const other = r.memory.episodes.filter(e => e.who !== you && !e.defining), drop = new Set(other.slice(0, Math.max(0, other.length - 40))); r.memory.episodes = r.memory.episodes.filter(e => !drop.has(e)); }
    this.text = new WeakMap(); this.save(); setTimeout(() => { this.trimmed = false; }, 60000);
  }
  reset() { this.load(null); }         // the new game overwrites the old one
  /** you changed your name: everyone's memories, reads and feelings about you move with it */
  setHumanName(v) { const old = this.settings.humanName; if (v === old) return; this.settings.humanName = v; this.renameInMemories(old, v); this.save(); }
  renameInMemories(from, to) {
    for (const r of [...this.s.roster, ...(this.s.aliens ?? [])]) {
      let hit = false;
      for (const [k, more] of [['models', x => x.handsSeen ?? 0], ['relations', x => x.hands ?? 0]]) {
        const o = r[k]; if (!o?.[from]) continue;
        if (!o[to] || more(o[from]) > more(o[to])) { if (k === 'relations' && o[to]) o[from].sessions += o[to].sessions; o[to] = { ...o[from], who: to }; }
        else if (k === 'relations') o[to].sessions += o[from].sessions;
        delete o[from]; hit = true;
      }
      for (const e of r.memory?.episodes ?? []) if (e.who === from) { e.who = to; hit = true; }
      if (hit) this.text.delete(r);
    }
  }
  /** a name nobody at any table has (so they can't mix you up) */
  nameTaken(v) { const n = v.toLowerCase(); return [...EXTRAS, ...AUTHORED, ...ALIENS].some(x => x.name.toLowerCase() === n) || this.s.roster.some(r => r.char.name.toLowerCase() === n); }
  get settings() { return this.s.settings; }
  get bankroll() { return this.s.bankroll; }

  // ------------------------------------------------------------ roster
  rosterAPs() { return this.s.roster; }
  apFromRecord(rec, director) {
    // saved players keep their own copy of their description: refresh it so wording fixes reach them
    const A = ARCHETYPES[rec.char?.arch], au = AUTHORED.find(a => a.name === rec.char?.name);
    if (A) { rec.char.archLabel = A.label; rec.char.archBlurb = A.blurb; }
    if (rec.char?.alien) rec.char.bio = ALIENS.find(a => a.name === rec.char.name)?.blurb ?? rec.char.bio;
    else if (rec.char) rec.char.bio = au?.bio ?? plainBio(rec.char.bio);
    this.text.delete(rec);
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
    const used = new Set([...chars.map(c => c.name), this.settings.humanName]), taken = new Set(chars.map(c => c.arch));
    const near = chars.filter(c => Math.abs(c.skill - target) < .15).length;
    let add = Math.max(0, 6 - near);
    while (add-- > 0) {
      // every face is taken: someone you barely know, and who doesn't suit this table, moves away to make room
      if (!facesLeft(used)) {
        const out = this.barelyKnown().filter(r => Math.abs(r.char.skill - target) >= .15).sort((a, b) => Math.abs(b.char.skill - target) - Math.abs(a.char.skill - target))[0];
        if (out) { this.s.roster.splice(this.s.roster.indexOf(out), 1); used.delete(out.char.name); this.forget(out.char.name); }
      }
      const arch = target > .7 ? this.rng.pick(['grinder', 'grinder', 'thinker', 'omc']) : target > .5 ? this.rng.pick(['grinder', 'omc', 'thinker', 'weaktight', 'lagfish']) : null;
      const lo = Math.max(.08, target - .12), hi = Math.min(.95, target + .12);
      const c = newcomer(this.rng, used, arch, this.rng.uniform(lo, hi), taken);
      this.s.roster.push({ char: c });
    }
  }
  barelyKnown() {
    const authored = new Set(AUTHORED.map(a => a.name));
    return this.s.roster.filter(x => !authored.has(x.char.name) && (x.relations?.[this.settings.humanName]?.sessions ?? 0) < 2);
  }
  /** rotation: now and then a non-regular retires and a newcomer shows up */
  rotate() {
    const r = this.s.roster;
    if (r.length > 22 && this.rng.chance(.35)) {
      const cand = this.barelyKnown();
      if (cand.length) { const out = this.rng.pick(cand); this.s.roster.splice(r.indexOf(out), 1); this.forget(out.char.name); }
    }
    if (this.rng.chance(.3)) {
      const used = new Set([...r.map(x => x.char.name), this.settings.humanName]), taken = new Set(r.map(x => x.char.arch));
      if (facesLeft(used)) this.s.roster.push({ char: newcomer(this.rng, used, null, null, taken) });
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
  /** Sal will stake you back into your top level if you've paid your own way in there before and owe him nothing;
   *  otherwise back up to one level below it (never below level 1) */
  backerOffer() {
    if (this.s.current) return null;
    const un = this.s.ladder.unlocked, top = !this.backer.owed && this.s.ladder.history.some(h => h.level === un && !h.free);
    const lvl = top ? un : Math.max(1, un - 1);
    const need = this.needFor(LADDER[lvl - 1].buyIn);
    if (this.s.bankroll >= need) return null;
    const amount = Math.ceil((need - this.s.bankroll) / 1000) * 1000;
    return { level: lvl, top, amount, owe: Math.round(amount * BACKER.payback), stakes: this.backer.stakes };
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
  /** how a tournament ended: prize, records, the next level, win streak and free seats, Sal's half */
  recordTourney(level, place, paid) {
    const s = this.s, prize = place <= 2 ? level.prizes[place - 1] : 0, L = level.level;
    s.bankroll += prize;
    s.career.tourneys++; if (prize) s.career.cashes++; if (place === 1) s.career.wins++;
    s.career.net += prize - paid;
    if (place <= 2 && s.ladder.unlocked === L) s.ladder.unlocked = Math.min(LADDER.length, L + 1);
    s.ladder.history.push({ level: L, place, prize, at: Date.now(), ...(paid || level.far ? {} : { free: true }) });
    const result = { place, prize, net: prize - paid, unlocked: s.ladder.unlocked, free: !paid };
    if (!level.far) {
      // win streak: two 1st places in a row at the same level earn a free seat one level up (any other finish resets it)
      const st = s.ladder.streak, n = place === 1 ? (st?.level === L ? st.count : 0) + 1 : 0;
      if (n >= 2 && L < LADDER.length) { this.tickets[L + 1] = (this.tickets[L + 1] ?? 0) + 1; result.ticket = L + 1; s.ladder.streak = null; }
      else { s.ladder.streak = n ? { level: L, count: n } : null; if (n === 1 && L < LADDER.length) result.streak = L; }
    }
    result.backerPaid = this.repayFrom(prize, `${level.far ? 'The Far Table' : `Level ${L} tournament`}, ${place === 1 ? '1st' : '2nd'} place`);
    if (level.far) { result.far = true; if (place === 1) (s.secret ??= {}).farWins = (s.secret.farWins ?? 0) + 1; }
    return result;
  }
  recordCash(cashOut, buyIns, label) {
    this.s.bankroll += cashOut;
    const net = cashOut - buyIns; this.s.career.net += net;
    return { cashOut, net, backerPaid: this.repayFrom(net, `Cash game ${label}, up ${money(net)}`) };
  }
  /** a game the phone closed and that you're not going back to: settled exactly as if you'd left the table.
   *  refund: the game can't be reopened through no fault of yours, so a tournament entry comes back. */
  settleAbandoned({ refund = false } = {}) {
    const cur = this.s.current; if (!cur) return null;
    if (!refund) this.finishHand();
    dropHand(); this.keepReads();
    const snap = cur.snap; let r = null;
    if (cur.mode === 'cash') {
      const st = CASH_STAKES.find(x => x.id === snap?.stakeId), stack = snap ? snap.stacks[0] + (snap.deadFrom?.[0] ?? 0) : cur.humanStack ?? 0;
      r = this.recordCash(stack, snap?.buyIns ?? stack, st?.label ?? '');
    } else {
      const paid = snap?.paid ?? cur.buyIn ?? 0, L = snap?.level === 'far' ? this.farLevel() : LADDER[(snap?.level ?? 1) - 1];
      if (refund || !(snap?.handsHere > 0)) { if (paid) this.s.bankroll += paid; else if (snap && !L.far) this.tickets[L.level] = (this.tickets[L.level] ?? 0) + 1; r = { refunded: true }; }
      else { const out = snap.finishOrder ?? [], i = out.indexOf(0); r = this.recordTourney(L, 6 - (i >= 0 ? i : out.length), paid); }
    }
    this.s.current = null; this.save(); return r;
  }
  /** the hand you were in when the app closed, if it belongs to the game that's saved: { at, rng, deck, acts, shown } */
  openHand() {
    const cur = this.s.current, h = cur?.snap ? readHand() : null;
    return h && h.game === cur.startedAt && h.hand === cur.snap.handsHere && Array.isArray(h.deck) && h.deck.length === 52 && Array.isArray(h.acts) && h.at?.stacks?.length === 6 ? h : null;
  }
  /** you're not going back to that hand: it's played out without you (you check or fold), so what you'd put in counts */
  finishHand() {
    const h = this.openHand(); if (!h) return;
    const snap = this.s.current.snap;
    try {
      const sit = new Sitting(this, snap.mode, { stake: CASH_STAKES.find(x => x.id === snap.stakeId), level: snap.level, resume: snap }, null);
      const startStacks = sit.table.stacks.slice(), g = sit.beginHand(); let r = g.next();
      while (!r.done) r = g.next(r.value.type === 'decide' ? { kind: 'fold' } : false);
      sit.afterHand({ startStacks });
    } catch (e) { console.warn('could not finish the open hand', e); }
  }
  /** what the coach saw of everyone in the game that's ending joins what it has seen of them before */
  keepReads() { const p = this.s.current?.snap?.coach?.p; if (p) foldIn(this.s.book ??= {}, p); }
  /** someone moved away: a newcomer may one day use the same name */
  forget(name) { if (this.s.book) delete this.s.book[name]; }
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
    // closed mid-hand? then the table is put back exactly as it was when that hand was dealt
    this.open = cfg.resume ? game.openHand() : null;
    const snap = this.open ? { ...cfg.resume, ...this.open.at } : cfg.resume || null;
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
    if (snap) for (const ap of this.aps) if (snap.gone?.includes(ap.name)) ap.left = true;
    if (mode === 'cash') {
      stacks = players.map(() => cfg.stake.buyIn); sb = cfg.stake.sb; bb = cfg.stake.bb;
      if (!snap) game.s.bankroll -= cfg.stake.buyIn;
      this.buyIns = snap ? snap.buyIns : cfg.stake.buyIn;
    } else {
      this.structure = cleanStructure(snap ? snap.structure : cfg.structure ?? S.structure);
      stacks = players.map(() => this.structure.chips); [sb, bb] = BLIND_LEVELS[0];
      this.paid = snap ? (snap.paid ?? this.level.buyIn) : cfg.ticket && game.hasTicket(cfg.level) ? 0 : this.level.buyIn;
      if (!snap) { if (cfg.ticket && !this.paid) game.tickets[cfg.level]--; else game.s.bankroll -= this.paid; }
      this.blindLevel = snap ? snap.blindLevel : 0; this.finishOrder = snap ? snap.finishOrder.slice() : []; // seats in order of elimination
      if (snap) [sb, bb] = BLIND_LEVELS[this.blindLevel];
    }
    if (snap) stacks = snap.stacks.slice();
    this.table = new Table(players, { sb, bb, stacks, rng: new RNG(game.rng.int(2 ** 31)),
      sevenDeuce: { on: this.open ? !!this.open.sevenDeuce : S.sevenDeuce, bbs: SEVEN_DEUCE_BBS }, firstHandId: game.s.career.hands, dead: snap?.dead ?? 0, deadFrom: snap?.deadFrom ?? {} });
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
    log?.session({ mode, cfg: mode === 'cash' ? cfg.stake : { ...this.level, structure: this.structure }, opponents: this.aps.map(a => ({ name: a.name, type: a.char.archLabel, skill: +a.skill.toFixed(2) })), venue: venueId, settings: S });
  }
  /** saved after every hand so the game can pick up where it left off if the phone closes the app */
  snapshot() {
    const t = this.table;
    if (!this.game.s.current) return;
    this.game.s.talkHeard = this.director.heard_.slice();
    this.game.s.current.snap = { mode: this.mode, talk: this.director.toJSON(), stakeId: this.stake?.id ?? null, level: this.level?.level ?? null, structure: this.structure ?? null, names: this.aps.map(a => a.name),
      stacks: t.stacks.slice(), button: t.button, sb: t.sb, bb: t.bb, blindLevel: this.blindLevel ?? 0, finishOrder: (this.finishOrder || []).slice(),
      handsHere: this.handsHere, paid: this.paid ?? null, buyIns: this.buyIns ?? 0, venueId: this.venueId, seen: [...(this.seen ?? [])], empty: { ...(this.empty ?? {}) }, dead: t.dead ?? 0, deadFrom: { ...(t.deadFrom ?? {}) }, gone: this.aps.filter(a => a.left).map(a => a.name), coach: this.coachNotes?.() ?? this.cfg.resume?.coach ?? null, at: Date.now() };
  }
  /** hands until the blinds go up, counting the next one; null if they won't (cash, "never", or the top level) */
  blindsUpIn() { const e = this.structure?.every; return e && this.blindLevel < BLIND_LEVELS.length - 1 ? e - (this.handsHere % e) : null; }
  get humanSeat() { return 0; }
  get humanStack() { return this.table.stacks[0]; }

  /** deal the next hand, or carry on with the one that was open when the app closed. Drive the returned generator. */
  beginHand() {
    const t = this.table, h = this.open; this.open = null;
    if (this.mode === 'tourney') for (const ap of this.aps) ap.tourney = { paid: 2 };
    if (h) this.aps.forEach((ap, i) => { if (h.rng?.[i] != null) ap.rng.s = h.rng[i]; });
    this.note = { game: this.game.s.current?.startedAt, hand: this.handsHere, sevenDeuce: !!t.sevenDeuce?.on, rng: this.aps.map(a => a.rng.s),
      at: { names: this.aps.map(a => a.name), stacks: t.stacks.slice(), button: t.button, sb: t.sb, bb: t.bb, blindLevel: this.blindLevel ?? 0,
        seen: [...this.seen], empty: { ...this.empty }, dead: t.dead ?? 0, deadFrom: { ...t.deadFrom }, gone: this.aps.filter(a => a.left).map(a => a.name) } };
    return t.playHand(h);
  }
  /** write down the hand so far. shown: how many of its events you've already watched */
  noteHand(shown) { if (this.note && this.table.tape) saveHand({ ...this.note, ...this.table.tape, shown }); }
  dropHand() { this.note = null; dropHand(); }

  /** before each hand: rebuys (cash), blinds (tourney) */
  prepareHand() {
    const t = this.table;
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
      if (notes.some(n => n.kind === 'join' || n.kind === 'leave')) { this.snapshot(); this.game.save(); }
    } else {
      for (const ap of this.aps) ap.tourney = { paid: 2 };
      const every = this.structure.every;
      if (every || this.rushFrom != null) {
        const lvl = Math.min(BLIND_LEVELS.length - 1, Math.floor(every ? this.handsHere / every : (this.handsHere - this.rushFrom) / HANDS_PER_LEVEL));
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
    this.aps[i - 1] = ap; this.table.players[i] = ap; this.table.names[i] = ap.name; ap.seat = i; this.table.stacks[i] = this.stake.buyIn;
    this.seen.add(ap.name); delete this.empty[i]; this.game.saveAP(ap);
    const g = ap.greet(0);
    notes.push({ seat: i, kind: 'join', name: ap.name, text: `${ap.name} sits down with ${money(this.stake.buyIn)}`, greet: g?.text });
  }
  /** cash: you have busted everyone who sat down tonight and nobody is left to come in */
  get cleanedOut() {
    if (this.mode !== 'cash') return false;
    for (let i = 1; i < this.table.n; i++) if (this.table.stacks[i] > 0 || (this.empty[i] ?? 0) > 0 || (this.empty[i] === undefined)) return false;
    return true;
  }
  /** after each hand: eliminations, saving (quiet: the others playing on after you went out, saved once at the end) */
  afterHand(ev, quiet = false) {
    this.handsHere++;
    if (!quiet) this.game.s.career.hands++;
    const t = this.table;
    if (this.mode === 'tourney') {
      const busted = [];
      for (let i = 0; i < t.n; i++) if (t.stacks[i] <= 0 && !this.finishOrder.includes(i)) busted.push(i);
      // players busted in the same hand: smaller starting stack finishes lower
      busted.sort((a, b) => (ev.startStacks?.[a] ?? 0) - (ev.startStacks?.[b] ?? 0));
      this.finishOrder.push(...busted);
    }
    if (quiet) return;
    for (const ap of this.aps) { this.game.saveAP(ap); this.game.s.lastSeen[ap.name] = Date.now(); }
    this.game.s.lastPlayedAt = Date.now();
    if (this.game.s.current && this.mode === 'cash') this.game.s.current.humanStack = t.stacks[0];
    this.snapshot();
    this.game.save(); this.dropHand();
  }
  rebuyHuman() {
    if (this.mode !== 'cash' || !this.game.canAfford(this.stake.buyIn)) return false;
    this.game.s.bankroll -= this.stake.buyIn; this.buyIns += this.stake.buyIn;
    this.table.stacks[0] += this.stake.buyIn; if (this.game.s.current) this.game.s.current.humanStack = this.table.stacks[0]; this.snapshot(); this.game.save(); return true;
  }
  /** between hands, bring your stack back up to a full buy-in, like anyone at a real table can. Returns what it cost (0 = not possible). */
  chipsToAdd() { return this.mode === 'cash' && this.humanStack > 0 ? Math.max(0, this.stake.buyIn - this.humanStack) : 0; }
  addChips() {
    const add = this.chipsToAdd(); if (!add || !this.game.canAfford(add)) return 0;
    this.game.s.bankroll -= add; this.buyIns += add; this.table.stacks[0] += add;
    if (this.game.s.current) this.game.s.current.humanStack = this.table.stacks[0];
    this.snapshot(); this.game.save(); return add;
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
    const t = this.table, level = this.director.level; let guard = 0;
    if (!this.structure.every) this.rushFrom = this.handsHere;   // without rising blinds the others could go on for a thousand hands
    this.director.level = 'off';                    // nobody is there to hear them
    while (t.stacks.filter(s => s > 0).length > 1 && guard++ < 3000) {
      this.prepareHand(); const startStacks = t.stacks.slice();
      const g = t.playHand(); let r = g.next();
      while (!r.done) r = g.next(r.value.type === 'decide' ? { kind: 'fold' } : false);
      this.afterHand({ startStacks }, true);
    }
    this.director.level = level;                    // finish() saves everyone
  }
  /** leave the table: settle money, close the session for everyone */
  finish() {
    const g = this.game, t = this.table;
    if (t.dead) t.refundDead();   // rabbit money nobody got to win yet goes back to whoever paid it
    let result = {};
    if (this.mode === 'cash') {
      result = g.recordCash(t.stacks[0], this.buyIns, this.stake.label);
    } else {
      const order = [...this.finishOrder];
      const winner = t.stacks.findIndex(s => s > 0);
      if (winner >= 0 && !order.includes(winner)) order.push(winner);
      result = g.recordTourney(this.level, 6 - order.indexOf(0), this.paid ?? this.level.buyIn);
    }
    for (const ap of this.aps) { ap.endSession(); g.saveAP(ap); }
    this.dropHand(); g.keepReads();
    g.s.sessionCount++; g.s.current = null; g.s.lastPlayedAt = Date.now();
    g.save();
    this.log?.event({ type: 'session_end', result });
    return result;
  }
}
