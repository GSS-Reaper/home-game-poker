// The artificial player: composes perception, mind, memory, affect, relations, decision,
// learning and expression behind the table's player interface:
//   newHand(id, seat, hole) · decide(view) · observe(event) · showVoluntarily(view, reason) · tableTalk()
// Identity is by NAME (seats change between sessions). Save/load with toJSON()/AP.from().
import { Notebook, PILOT, afterHandRemark, greetingRemark, actionRemark } from './remarks.js';
import { RNG, evaluate, category, rank } from '../engine/cards.js';
import { OpponentModel, HYPOTHESES } from './mind.js';
import { Memory } from './memory.js';
import { Affect } from './affect.js';
import { Relation } from './relations.js';
import { decide as decideCore } from './decision.js';
import { learnFromHand, socialCopy, betweenSessions } from './learning.js';
import { thinkTime, Speaker, actionLine, addressYou } from './expression.js';
import { alienLines } from '../app/aliens.js';
import { handClass } from './perception.js';
import { bidFor, sayNow } from './talk.js';

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

/** showdown strength of a hand on a given board: 'strong' (two pair+), 'medium' (top pair/overpair), 'weak' */
// what someone says when you show a hand you didn't have to
function showReaction(ap, r) {
  if (ap.char.voice === 'alien') { const pool = alienLines(ap.name, r.kind === 'bluff' && r.me ? 'got_bluffed' : r.kind === 'strong' ? 'adapt_tight_player' : 'call_curious'); return pool.length ? addressYou(ap.rng.pick(pool), ap.humanName) : null; }
  return sayNow(ap, r.kind === 'medium' ? 'show_medium' : `show_${r.kind}_${r.me ? 'me' : 'other'}`);
}
export function strengthOn(hole, board) {
  if (board.length < 3) return null;
  const cat = category(evaluate([...hole, ...board]));
  if (cat >= 2) {
    // two pair that is just the board's pair + a small pair still counts as strong to amateurs
    return 'strong';
  }
  if (cat === 1) {
    const top = Math.max(...board.map(rank));
    const hr = hole.map(rank);
    const pairRank = hr[0] === hr[1] ? hr[0] : hr.find(r => board.some(b => rank(b) === r));
    if (pairRank == null) return 'weak';                 // the pair is on the board
    return pairRank >= top ? 'medium' : 'weak';
  }
  return 'weak';
}

export class AP {
  constructor(char, opts = {}) {
    this.char = char;
    this.name = char.name;
    this.humanName = opts.humanName ?? 'You';
    this.rng = opts.rng ?? new RNG(char.seed ^ (Date.now() & 0xffff));
    this.director = opts.director ?? null;
    this.drinking = char.drinker;
    this.offsets = {}; this.learnLog = []; this.luckTags = 0;
    this.skillDrift = 0; this.rust = 0; this.sessions = 0; this.handNo = 0; this.handsPlayed = 0;
    this.models = {}; this.relations = {};
    this.memory = new Memory(this);
    this.affect = new Affect(this);
    this.speaker = new Speaker(this);
    this.notes = new Notebook();   // facts about you: the ledger between you, and Duke's and Lena's own remarks
    this.seatNames = {}; this.seat = null;
    this.pending = [];             // lines queued for after the hand
    this.trace = [];               // per-decision trace (for logs / "what they think")
    this.met = new Set(); this.left = false;     // who has been at the table tonight; whether this player has gone home
    this.resetHand();
  }
  get traits() { return this.char.traits; }
  get skill() { return clamp(this.char.skill + this.skillDrift - (this.handsPlayed < 60 ? this.rust : 0)); }
  get humanSeat() { const e = Object.entries(this.seatNames).find(([, n]) => n === this.humanName); return e ? +e[0] : -1; }
  nameOf(seat) { return this.seatNames[seat] ?? `seat${seat}`; }
  modelByName(name) { return (this.models[name] ??= new OpponentModel(this, name)); }
  model(seat) { return this.modelByName(this.nameOf(seat)); }
  relByName(name) { return (this.relations[name] ??= new Relation(name)); }
  rel(seat) { return this.relByName(this.nameOf(seat)); }
  recallKind(kind, who) { return this.memory.episodes.some(e => e.kind === kind && e.who === who && this.memory.recallP(e) > .5); }

  resetHand() {
    this.handState = { pfr: false, barreled: false, preflopStrength: 0, lastSize: 0 };
    this.handPlan = null; this.target = null;
    this.h = { acts: [], boards: { preflop: [] }, known: {}, myActs: [], startStacks: null, bb: 2, preflopRaiser: null,
      checkedThisStreet: false, street: 'preflop', shownVoluntary: {}, folded: new Set(), lastBetBy: {} };
  }

  // ======================================================== sessions
  startSession(hoursSince = 24) {
    if (this.sessions > 0) betweenSessions(this, hoursSince);
    this.affect.newSession();
    this.notes.startNight(this.sessions);
    this.handsPlayed = 0; this.met = new Set(); this.left = false;
    this.sessionGreeted = false;
  }
  endSession() {
    if (this.left) return;           // went home earlier tonight: already counted
    this.left = true; this.sessions++;
    for (const r of Object.values(this.relations)) r.endSession(this.met.has(r.who));
  }
  /** greeting at the start of a session (the app shows it as table chat) */
  greet(hand = 0) {
    const level = this.director?.level ?? 'normal';
    if (level === 'off') return null;
    if (PILOT.has(this.name)) { const g = greetingRemark(this); if (g) return { text: addressYou(g, this.humanName), sit: 'greet_remark' }; }
    const r = this.relations[this.humanName];
    const known = r && r.sessions > 0;
    // cash games: now and then they bring up who's ahead between the two of you
    const L = this.notes.ledger, D = this.director;
    if (known && D?.cash && this.char.voice !== 'alien' && L.nights >= 1 && Math.abs(L.net) >= 15 * D.bb && this.rng.chance(.35)) {
      const c = Math.abs(L.net), t = sayNow(this, L.net > 0 ? 'greet_up' : 'greet_down', { amt: `$${(c / 100).toFixed(c % 100 ? 2 : 0)}` }); if (t) return { text: t, sit: 'greet_ledger' };
    }
    const sit = known ? (this.recallKind('bluffed_by', this.humanName) && this.rng.chance(.5) ? 'callback_bluff'
      : this.recallKind('bad_beat_by', this.humanName) && this.rng.chance(.5) ? 'callback_beat'
      : r.rivalry > .4 && this.rng.chance(.6) ? 'rival_jab' : 'greet_return') : 'greet_new';
    return this.speaker.say(sit, hand, { p: .5 + .5 * this.traits.chattiness });
  }

  // ======================================================== table interface
  newHand(id, seat, hole) {
    this.seat = seat; this.hole = hole; this.handNo = id;
  }

  decide(view) {
    this.seat = view.seat;
    const d = decideCore(this, view, this.rng);
    this.target = d.target ?? null;
    d.think = thinkTime(this, d, view, this.rng);
    const level = this.director?.level ?? 'normal';
    const line = level === 'off' ? null : PILOT.has(this.name) ? ((() => { try { const t = actionRemark(this, d, view); return t ? { text: t } : null; } catch { return null; } })()) : actionLine(this, d, view, this.rng);
    if (line) d.line = line;
    const ratio = d.kind === 'raise' ? (d.to - view.myStreetBet) / Math.max(1, view.pot) : view.toCall / Math.max(1, view.pot);
    this.h.myActs.push({ street: view.street, kind: d.kind, cls: d.cls, ratio, E: d.E, facing: view.toCall > 0, toCall: view.toCall, pot: view.pot });
    this.trace.push({ hand: view.hand, street: view.street, kind: d.kind, to: d.to, cls: d.cls, E: +(d.E ?? 0).toFixed(2),
      trueE: d.trueE != null ? +d.trueE.toFixed(2) : null, think: d.think, why: d.reasons?.slice(0, 3) ?? [], mood: this.affect.summary(), size: d.sizeLabel });
    if (this.trace.length > 200) this.trace.shift();
    return d;
  }

  /** a hand being picked up again after the app closed: what they did the first time stands */
  redo(d, was) {
    if (d.kind === was.k && (d.to ?? 0) === (was.to ?? 0)) return;
    const a = this.h.myActs.at(-1), t = this.trace.at(-1);
    if (a) a.kind = was.k; if (t) { t.kind = was.k; t.to = was.to; }
  }

  showVoluntarily(view, reason) {
    const t = this.traits, rng = this.rng;
    if (reason === 'won_uncontested') {
      const cls = view.board.length >= 3 ? handClass(view.hole, view.board, .5) : null;
      const bluffed = this.h.myActs.some(a => a.kind === 'raise' && a.cls === 'air');
      let p = bluffed ? .05 + .3 * t.ego * t.expressiveness + (this.char.voice === 'showman' || this.char.voice === 'cocky' ? .15 : 0) : .04 * t.expressiveness;
      if (this.skill > .7) p *= .3;          // regulars rarely give away information
      const show = rng.next() < p;
      if (show && bluffed) this.pending.push(['show_bluff', { p: 1 }]);
      return show;
    }
    // beaten at showdown: at a home game plenty of people table their cards anyway ("I had the jack...");
    // casino regulars mostly muck. After a checked-down river there's nothing to protect, so it's more common.
    if (reason === 'lost_showdown' || reason === 'lost_checked') {
      const home = this.director?.cash ? .8 : 1;
      const p = (reason === 'lost_checked' ? .45 : .25) * (.5 + t.expressiveness) * (1.15 - this.skill) * home;
      return rng.next() < Math.min(.7, p);
    }
    return false;
  }

  tableTalk() {
    const order = this.pending.sort((a, b) => (TIER_OF(a[0]) - TIER_OF(b[0])));
    this.pending = [];
    const D = this.director;
    if (!D || D.level === 'off') return null;
    // you chose to show your hand: one reaction, from the player it mattered to most, and nothing else
    if (D._showHand === this.handNo && D._showBest) {
      if (!this.showReact || D._showBest.name !== this.name) return null;
      const t = showReaction(this, this.showReact); if (t) D.heard(t); return t;
    }
    if (this.char.voice === 'alien') {   // the Far Table has its own lines
      for (const [sit, o] of order) { const r = this.speaker.say(sit, this.handNo, o); if (r) return r.text; }
      const r = this.speaker.say('small_talk', this.handNo, { p: .25 }); return r ? r.text : null;
    }
    return D.spoken(this);
  }
  /** after the hand: work out what this player might say about it (see talk.js); the Director picks who speaks */
  bidToTalk() {
    const D = this.director; if (!D || D.level === 'off' || this.char.voice === 'alien') return;
    if (PILOT.has(this.name) && this.rng.next() < ({ quiet: .4, normal: .7 }[D.level] ?? 1)) { const t = afterHandRemark(this, this.handNo); if (t) { D.bid(this, { score: 6.5, id: 'remark', text: t, key: null }); return; } }
    D.bid(this, bidFor(this, this.pending.filter(([k]) => k.startsWith('adapt_')).map(([id]) => ({ id, score: 8.5, p: 1, vars: {} }))));
  }

  // ======================================================== observing
  attends(seat, ev) {
    // attention gate: low-skill players miss a lot of what others do, more so when not in the hand
    if (seat === this.seat) return false;
    const involved = !this.h.folded.has(this.seat);
    const potBig = (ev.pot ?? 0) > 20 * (this.h.bb || 2);
    let p = .35 + .55 * this.skill + (involved ? .2 : 0) + (potBig ? .2 : 0);
    if (seat === this.humanSeat) p += .1;                     // the new player gets watched
    p -= .25 * this.affect.drunk + .15 * this.affect.tilt;
    return this.rng.next() < p;
  }

  observe(ev) {
    this.director?.table?.observe(ev);   // the table's shared record of the night (what anyone could see)
    const h = this.h;
    switch (ev.type) {
      case 'hand_start': {
        this.resetHand(); this.handNo = ev.hand;
        this.seatNames = Object.fromEntries(Object.entries(ev.names).map(([k, v]) => [+k, v]));
        this.h.startStacks = ev.stacks.slice(); this.h.bb = ev.bb; this.h.button = ev.button;
        this.h.sbSeat = ev.sbSeat; this.h.bbSeat = ev.bbSeat;
        this.memory.tick();
        for (const s of Object.keys(this.seatNames)) if (+s !== this.seat) { this.rel(+s).decayHand(); this.met.add(this.seatNames[s]); }
        break;
      }
      case 'board':
        h.street = ev.street; h.boards[ev.street] = ev.board.slice(); h.checkedThisStreet = false;
        break;
      case 'reveal': case 'showdown':
        h.known[ev.seat] = ev.cards; break;
      case 'show':
        h.known[ev.seat] = ev.cards; if (ev.voluntary) h.shownVoluntary[ev.seat] = true; break;
      case 'action': this.onAction(ev); break;
      case 'bonus':
        if (ev.kind === 'seven_deuce' && ev.seat === this.seat) this.pending.push(['seven_deuce', { p: 1 }]);
        break;
      case 'hand_end': this.onHandEnd(ev); try { this.bidToTalk(); } catch (e) { console.warn('talk', e); } break;
    }
  }

  onAction(ev) {
    const h = this.h, s = ev.seat, street = ev.street;
    const prev = h.acts.filter(a => a.seat === s);
    const rec = { ...ev, board: (h.boards[street] || []).slice(), checkedTo: street !== 'preflop' && ev.toCallBefore === 0 && h.checkedThisStreet };
    h.acts.push(rec);
    if (ev.action === 'fold') h.folded.add(s);
    if (street === 'preflop' && ev.action === 'raise') h.preflopRaiser = s;
    if (ev.action === 'check') h.checkedThisStreet = true;
    if (ev.action === 'bet' || ev.action === 'raise') h.lastBetBy[street] = s;
    if (s === this.seat || !this.attends(s, ev)) { rec.unseen = s !== this.seat; return; }
    const m = this.model(s);
    if (street !== 'preflop') {
      const facing = ev.toCallBefore > 0;
      if (facing) {
        const ratio = ev.toCallBefore / Math.max(1, ev.potBefore - ev.toCallBefore);
        const folded = ev.action === 'fold' ? 1 : 0;
        m.update(this, 'foldToBet', folded);
        if (ratio >= .75) m.update(this, 'foldToBig', folded);
        m.test(this, 'folds_to_pressure', !!folded);
        m.test(this, 'calls_everything', !folded);
        // being pushed around by the same player (resentment, Report 1 adaptation)
        const bettor = h.lastBetBy[street];
        if (folded && s === this.seat) { /* handled in hand end */ }
        if (ev.action !== 'fold') m.update(this, 'aggr', ev.action === 'raise' ? 1 : 0);
      } else {
        if (rec.checkedTo) { const b = ev.action === 'bet' ? 1 : 0; m.update(this, 'stab', b, 1, { negative: !!b && this.seat !== s && !h.folded.has(this.seat) }); m.test(this, 'always_stabs', !!b); }
        if (street === 'flop' && h.preflopRaiser === s && !prev.some(a => a.street === 'flop')) m.update(this, 'cbet', ev.action === 'bet' ? 1 : 0);
        if (ev.action === 'bet') m.update(this, 'aggr', 1);
      }
    } else if (s === h.sbSeat || s === h.bbSeat) {
      // facing a lone steal from late position?
      const raises = h.acts.filter(a => a.street === 'preflop' && a.action === 'raise' && a !== rec);
      const callers = h.acts.filter(a => a.street === 'preflop' && a.action === 'call' && a !== rec);
      if (raises.length === 1 && !callers.length && prev.length === 0) m.update(this, 'foldToSteal', ev.action === 'fold' ? 1 : 0);
    }
    // facing MY bet and folding repeatedly → I start to think they fold too much; they fold to me → I like that
    // (my own folds to them are handled at hand end)
  }

  onHandEnd(ev) {
    if (this.char.voice !== 'alien') try { this.notes.observe(this, ev); } catch (e) { /* never let talk break the game */ }
    const h = this.h, me = this.seat, bb = h.bb || 2;
    this.handsPlayed++;
    const net = (ev.net?.[me] ?? 0) / bb;
    const potBB = Object.values(ev.net || {}).filter(x => x > 0).reduce((a, b) => a + b, 0) / bb;
    const played = h.myActs.some(a => a.kind !== 'fold' && a.kind !== 'check') || h.acts.some(a => a.seat === me && a.street !== 'preflop');
    const board = ev.board || [];
    const meIn = !h.folded.has(me);
    const winners = Object.entries(ev.net || {}).filter(([, v]) => v > 0).map(([k]) => +k);
    // hands in a row given up to the same player's bets (see fedUp in decision.js)
    const gave = h.acts.findIndex(a => a.seat === me && a.action === 'fold');
    if (gave >= 0) { const by = h.acts.slice(0, gave).filter(a => a.action === 'bet' || a.action === 'raise').at(-1)?.seat ?? (Object.values(this.h.startStacks ?? {}).filter(x => x > 0).length === 2 ? winners[0] : null);
      if (by != null) this.pushed = this.pushed?.by === by ? { by, n: this.pushed.n + 1 } : { by, n: 1 }; }
    else if (meIn && played) this.pushed = null;
    // you showed cards you didn't have to: the player most involved gets first say (one reaction per hand, see tableTalk)
    this.showReact = null;
    const youS = this.humanSeat;
    if (youS >= 0 && h.shownVoluntary[youS] && h.known[youS] && this.director) {
      const st = strengthOn(h.known[youS], board.length >= 3 ? board : []) ?? 'weak';
      const foldedPost = h.myActs.some(a => a.kind === 'fold' && a.street !== 'preflop');
      const foldedAny = h.myActs.some(a => a.kind === 'fold');
      const kind = st === 'weak' || st === 'air' ? 'bluff' : st === 'medium' ? 'medium' : 'strong';
      const score = (foldedPost ? 3 : foldedAny ? 1 : 0) + this.traits.chattiness + this.rng.next() * .5;
      this.showReact = { kind, me: foldedPost, score };
      const d = this.director; if (d._showHand !== this.handNo) { d._showHand = this.handNo; d._showBest = null; }
      if (!d._showBest || score > d._showBest.score) d._showBest = { name: this.name, score };
    }

    // ---------- preflop tendencies, once per hand per attended opponent
    for (const sStr of Object.keys(this.seatNames)) {
      const s = +sStr; if (s === me || h.startStacks?.[s] <= 0) continue;
      const pre = h.acts.filter(a => a.seat === s && a.street === 'preflop');
      if (!pre.length || pre.every(a => a.unseen)) continue;
      const m = this.model(s);
      const vol = pre.some(a => a.action === 'call' || a.action === 'raise');
      m.update(this, 'vpip', vol ? 1 : 0, .8);
      m.update(this, 'pfr', pre.some(a => a.action === 'raise') ? 1 : 0, .8);
      const firstVol = pre.find(a => a.action === 'call' || a.action === 'raise');
      if (firstVol && !h.acts.some(a => a.street === 'preflop' && a.action === 'raise' && h.acts.indexOf(a) < h.acts.indexOf(firstVol)))
        m.update(this, 'limp', firstVol.action === 'call' ? 1 : 0, .7);
      m.test(this, 'tight_player', !vol);
      m.handsSeen++;
    }

    // ---------- what showdowns and shown hands revealed
    for (const [sStr, cards] of Object.entries(h.known)) {
      const s = +sStr; if (s === me) continue;
      const m = this.model(s);
      const victim = h.acts.some(a => a.seat === me && a.street !== 'preflop');
      const w = victim ? 1.5 : 1;
      for (const a of h.acts.filter(a => a.seat === s && a.street !== 'preflop')) {
        const st = strengthOn(cards, a.board.length ? a.board : board);
        if (!st) continue;
        const weak = st === 'weak', strong = st === 'strong';
        if (a.action === 'bet' || a.action === 'raise') {
          const ratio = a.amount / Math.max(1, a.potBefore);
          if (a.street !== 'flop') {
            m.update(this, 'bluff', weak ? 1 : 0, w, { negative: weak });
            if (ratio >= .75) { m.test(this, 'bluffs_big', weak); m.test(this, 'big_means_strong', strong); }
          }
          if (a.action === 'raise') m.test(this, 'raise_means_monster', strong);
          m.sizeReads.push({ ratio, strong: strong ? 1 : st === 'medium' ? .5 : 0 });
          if (m.sizeReads.length > 40) m.sizeReads.shift();
        }
        if (a.action === 'call' && a.street === 'river') m.update(this, 'callLight', weak ? 1 : 0);
        if (a.think < 1 && a.action !== 'fold') { m.test(this, 'snap_is_weak', weak); m.timeReads.snap[weak ? 1 : 0]++; }
        if (a.think > 4 && a.action !== 'fold') m.timeReads.tank[weak ? 1 : 0]++;
      }
      // a shown bluff is loud evidence for everyone watching
      if (h.shownVoluntary[s] && h.acts.some(a => a.seat === s && (a.action === 'bet' || a.action === 'raise'))) {
        const st = strengthOn(cards, board.length ? board : (h.boards.flop || []));
        if (st === 'weak' || !st) { m.update(this, 'bluff', 1, 2, { negative: true }); socialCopy(this, 'bluff_shown'); }
      }
    }

    // ---------- my own experience this hand: appraisals, memories, relationships, learning
    const myBets = h.myActs.filter(a => a.kind === 'raise' && a.street !== 'preflop');
    const iBluffed = myBets.some(a => a.cls === 'air');
    const myCalls = h.myActs.filter(a => a.kind === 'call' && a.street !== 'preflop');
    const callBig = myCalls.some(a => a.toCall >= .6 * a.pot);
    const sdOpps = Object.keys(h.known).map(Number).filter(s => s !== me);
    const myCards = this.hole;
    const learn = { netBB: net };
    // who I tangled with (biggest contributor among others still in, or last bettor)
    const foe = (() => {
      const others = h.acts.filter(a => a.seat !== me && a.street !== 'preflop' && (a.action === 'bet' || a.action === 'raise'));
      return others.length ? others[others.length - 1].seat : winners.find(w => w !== me) ?? null;
    })();
    const foeName = foe != null ? this.nameOf(foe) : null;

    if (meIn && winners.includes(me)) {
      if (iBluffed && !sdOpps.length) learn.bluffWorked = true;
      if (myBets.some(a => a.cls === 'strong' || a.cls === 'nuts') && sdOpps.length) learn.valueWorked = true;
      if (callBig && sdOpps.length) {
        learn.calledAndWon = true; learn.callBig = true;
        // caught a bluff?
        if (foe != null && h.known[foe] && strengthOn(h.known[foe], board) === 'weak') {
          this.memory.add('caught_bluff', foeName, potBB, 6, { hand: this.handNo });
          this.relByName(foeName).add('caught', 'I caught them bluffing', 4, 3);
          this.pending.push(['win_needle', { p: .8 }]);
        }
      }
      if (h.preflopRaiser === me && !h.boards.flop && h.myActs.length === 1) learn.stoleBlinds = true;
      // sucked out: behind on the turn, won on the river
      if (board.length === 5 && sdOpps.length && foe != null && h.known[foe]) {
        const turn = board.slice(0, 4);
        if (evaluate([...myCards, ...turn]) < evaluate([...h.known[foe], ...turn])) { this.affect.sucked(potBB); this.memory.add('sucked_out_on', foeName, potBB, 5, { hand: this.handNo }); }
      }
      if (net >= 40) { this.affect.bigWin(net); this.pending.push(['big_win', { p: .7 }]); }
      else if (net > 5) this.pending.push(['win_needle', { p: .35 }]);
      if (foeName && potBB >= 25) { const r = this.relByName(foeName); r.bigPots++; r.balance += net; }
    }
    if (h.acts.some(a => a.seat === me) && net < 0 && h.myActs.length) {      // (an even split isn't a loss)
      // I lost chips this hand
      if (meIn && sdOpps.length) {
        if (iBluffed) learn.bluffCaught = true;
        if (callBig) { learn.calledAndLost = true; learn.callBig = true; this.pending.push(['lose_excuse', { p: .5 }]); }
        // bad beat: ahead on the turn, lost on the river
        const w = winners[0];
        if (board.length === 5 && w != null && h.known[w]) {
          const turn = board.slice(0, 4);
          if (evaluate([...myCards, ...turn]) > evaluate([...h.known[w], ...turn]) && potBB >= 15) {
            this.affect.badBeat(potBB); learn.badBeat = true;
            const wn = this.nameOf(w);
            this.memory.add('bad_beat_by', wn, potBB, potBB >= 60 ? 9 : 7, { hand: this.handNo }, this.rng.next() < this.traits.selfServing ? 'luck' : null);
            const r = this.relByName(wn); r.add('rivered', 'beat me on the last card', -6 - 6 * this.traits.ego, 4); r.grudge = clamp(r.grudge + .2 * this.traits.volatility);
            this.pending.push(['bad_beat', { p: 1 }]);
          }
        }
      }
      // folded to a bet and the bettor showed a bluff → got bluffed
      if (!meIn && foe != null && h.shownVoluntary[foe] && h.known[foe]) {
        const st = strengthOn(h.known[foe], board.length >= 3 ? board : []);
        const iFoldedPost = h.myActs.some(a => a.kind === 'fold' && a.street !== 'preflop');
        if (iFoldedPost && (st === 'weak' || st == null)) {
          learn.foldedToBluff = true;
          this.affect.gotBluffed(potBB);
          this.memory.add('bluffed_by', foeName, potBB, potBB >= 30 ? 9 : 7, { hand: this.handNo });
          const r = this.relByName(foeName);
          r.add('bluffed', 'bluffed me and showed it', -10 - 10 * this.traits.ego, 5);
          r.grudge = clamp(r.grudge + .25 + .35 * this.traits.ego * this.traits.volatility);
          this.model(foe).update(this, 'bluff', 1, 2.5, { negative: true });
          this.model(foe).test(this, 'bluffs_big', true);
          this.pending.push(['got_bluffed', { p: 1 }]);
        }
      }
      // being pushed around: folded to the same player's postflop bet again
      if (!meIn && foe != null && h.myActs.some(a => a.kind === 'fold' && a.facing && a.street !== 'preflop')) {
        const r = this.relByName(foeName);
        r.pushes = (r.pushes || 0) * .9 + 1;
        if (r.pushes > 3.2) { r.add('pushed', 'keeps pushing me around', -5, 2); r.grudge = clamp(r.grudge + .08 * this.traits.ego); this.model(foe).update(this, 'stab', 1, 1, { negative: true }); }
      }
      if (net <= -40) { this.affect.bigLoss(-net); this.memory.add('big_loss_vs', foeName, -net, 6, { hand: this.handNo }); }
      if (foeName && potBB >= 25) { const r = this.relByName(foeName); r.bigPots++; r.balance += net; }
      if (ev.stacks?.[me] === 0) this.pending.push(['bust', { p: .9 }]);
    }
    // watching: someone else won a big showdown with aggression
    if (!meIn && potBB >= 30 && winners.length === 1 && winners[0] !== me) {
      const w = winners[0];
      if (h.acts.some(a => a.seat === w && (a.action === 'bet' || a.action === 'raise') && a.street !== 'preflop')) socialCopy(this, 'aggressive_win');
      else if (h.acts.some(a => a.seat === w && a.action === 'call' && a.street === 'river')) socialCopy(this, 'station_win');
    }

    this.affect.handEnd(net, played);
    learnFromHand(this, learn);

    // visible adaptation (R159): announce a newly validated read about the human, once
    const hs = this.humanSeat;
    if (hs >= 0) {
      const m = this.model(hs);
      // only say it out loud once there's real evidence (25+ hands together), when the numbers back it up
      // (no "tight player" to someone playing 40% of hands), and when nobody else at the table already said it
      const said = this.director ? (this.director.saidReads ??= new Set()) : new Set();
      // and only right after a hand where it's true between the two of you (a player who sat out says nothing about "when I check")
      const acts = h.acts, post = acts.filter(a => a.street !== 'preflop');
      const youActs = post.filter(a => a.seat === hs), myActs = post.filter(a => a.seat === me);
      const together = youActs.length > 0 && myActs.length > 0;
      const after = (mine, yours) => post.some((a, i) => a.seat === me && mine(a) && post.slice(i + 1).find(b => b.seat === hs && b.street === a.street && yours(b)));
      const fits = {
        always_stabs: () => after(a => a.action === 'check', b => b.action === 'bet' || b.action === 'raise'),
        folds_to_pressure: () => after(a => a.action === 'bet' || a.action === 'raise', b => b.action === 'fold'),
        calls_everything: () => after(a => a.action === 'bet' || a.action === 'raise', b => b.action === 'call'),
        bluffs_big: () => together && youActs.some(a => a.action === 'bet' || a.action === 'raise'),
        big_means_strong: () => together && youActs.some(a => a.action === 'bet' || a.action === 'raise'),
        raise_means_monster: () => together && youActs.some(a => a.action === 'raise'),
        snap_is_weak: () => together,
        tight_player: () => acts.some(a => a.seat === hs && a.street === 'preflop' && a.action !== 'fold') && acts.some(a => a.seat === me && a.street === 'preflop' && a.action !== 'fold'),
      };
      for (const k of m.validated()) {
        if (!(fits[k]?.() ?? together)) continue;
        if (!m.hyp[k].announced && m.handsSeen >= 25 && (READ_CHECK[k]?.(m) ?? true) && !said.has(k) && this.rng.next() < .5 + .4 * this.traits.chattiness) {
          m.hyp[k].announced = true; said.add(k);
          this.pending.push([`adapt_${k}`, { p: 1 }]);
          this.memory.add('read_on', this.humanName, 0, 5, { hand: this.handNo, read: k });
          break;
        }
      }
    }
  }

  // ======================================================== introspection (testing pop-up)
  /** what this AP currently thinks of a player (for the "what they think of me" pop-up) */
  opinionOf(name) {
    const m = this.models[name], r = this.relations[name];
    if (!m) return { name, label: 'no read yet', reads: [], hands: 0 };
    const pct = x => Math.round(100 * x);
    let keys = m.validated();
    // "only plays premium hands" + "calls everything" is a real kind of player, said as one thought
    if (keys.includes('tight_player') && keys.includes('calls_everything')) keys = keys.filter(k => k !== 'tight_player' && k !== 'calls_everything').concat('tight_sticky');
    // a read and a number that disagree (e.g. "only plays premium hands" but "plays 60% of hands"): show only the read
    const hideVpip = keys.includes('tight_player') || keys.includes('tight_sticky');
    const hideFold = keys.includes('calls_everything') || keys.includes('folds_to_pressure') || keys.includes('tight_sticky');
    const hideBluff = keys.includes('bluffs_big') || keys.includes('big_means_strong');
    const reads = keys.map(k => k === 'tight_sticky' ? 'plays few hands, but once in, rarely folds' : HYPOTHESES[k].label);
    const lean = [];
    if (m.ev('bluff') > 1.5 && !hideBluff) lean.push(`thinks you bluff about ${pct(m.get('bluff'))}% of the time`);
    if (m.ev('vpip') > 6 && !hideVpip) lean.push(`thinks you play ${pct(m.get('vpip'))}% of hands`);
    if (m.ev('foldToBet') > 3 && !hideFold) lean.push(`thinks you fold to a bet ${pct(m.get('foldToBet'))}% of the time`);
    if (m.ev('stab') > 2) lean.push(`thinks you bet ${pct(m.get('stab'))}% of the time when checked to`);
    const mems = this.memory.episodes.filter(e => e.who === name).sort((a, b) => this.memory.activation(b) - this.memory.activation(a)).slice(0, 3)
      .map(e => ({ kind: e.kind, hand: e.hand, potBB: e.potBB, vivid: e.defining, luck: e.tag === 'luck', read: e.detail?.read }));
    return {
      name, label: m.label(), reads, lean, hands: m.handsSeen,
      opinion: r ? Math.round(r.opinion) : 0, grudge: r ? +r.grudge.toFixed(2) : 0,
      rivalry: r ? +r.rivalry.toFixed(2) : 0, friendship: r ? +r.friendship.toFixed(2) : 0,
      feelings: r ? r.mods.map(x => x.label) : [], memories: mems,
    };
  }
  /** public profile (type info shown in the app) */
  profile() {
    return { name: this.name, type: this.char.archLabel, blurb: this.char.archBlurb, bio: this.char.bio, skill: +this.skill.toFixed(2),
      mood: this.affect.summary(), sessionNetBB: Math.round(this.affect.sessionNet), voice: this.char.voice,
      learned: this.learnLog.slice(-5) };
  }

  // ======================================================== persistence
  toJSON() {
    return {
      v: 2, char: this.char, offsets: this.offsets, learnLog: this.learnLog.slice(-30), luckTags: this.luckTags,
      skillDrift: this.skillDrift, sessions: this.sessions, rust: this.rust, handsPlayed: this.handsPlayed,
      // keep what matters: you always, plus the opponents they know best (bounded storage)
      models: Object.fromEntries(Object.entries(this.models).filter(([k, m]) => k === this.humanName || keepNames(this).has(k)).map(([k, m]) => [k, m.toJSON()])),
      relations: Object.fromEntries(Object.entries(this.relations).filter(([k]) => k === this.humanName || keepNames(this).has(k)).map(([k, r]) => [k, r.toJSON()])),
      memory: this.memory.toJSON(), affect: this.affect.toJSON(), speaker: this.speaker.toJSON(), notes: this.notes.toJSON(),
    };
  }
  static from(j, opts = {}) {
    const ap = new AP(j.char, opts);
    Object.assign(ap, { offsets: j.offsets || {}, learnLog: j.learnLog || [], luckTags: j.luckTags || 0, skillDrift: j.skillDrift || 0, sessions: j.sessions || 0, rust: j.rust || 0, handsPlayed: j.handsPlayed || 0 });
    for (const [k, m] of Object.entries(j.models || {})) ap.models[k] = OpponentModel.from(ap, m);
    for (const [k, r] of Object.entries(j.relations || {})) ap.relations[k] = Relation.from(r);
    ap.memory.load(j.memory || {}); ap.affect.load(j.affect || {}); ap.speaker.load(j.speaker); ap.notes.load(j.notes);
    // nights weren't counted before v2.31: start from how often you've sat together
    const L = ap.notes.ledger; if (!L.nights) L.nights = Math.max(0, (ap.relations[ap.humanName]?.sessions ?? 0) - (ap.notes.night ? 1 : 0));
    return ap;
  }
}

function keepNames(ap) {
  if (ap._keep && ap._keepAt === ap.handNo) return ap._keep;
  const ranked = Object.entries(ap.models).sort((a, b) => (b[1].handsSeen || 0) - (a[1].handsSeen || 0)).slice(0, 14).map(([k]) => k);
  ap._keep = new Set(ranked); ap._keepAt = ap.handNo; return ap._keep;
}
const TIER_ORDER = { seven_deuce: 0, bad_beat: 1, got_bluffed: 1, show_bluff: 2, big_win: 2, bust: 2 };
const READ_CHECK = {
  tight_player: m => m.get('vpip') < .26,
  calls_everything: m => m.get('foldToBet') < .36,
  folds_to_pressure: m => m.get('foldToBet') > .5,
  always_stabs: m => m.get('stab') > .55,
};
function TIER_OF(sit) { return sit.startsWith('adapt_') ? 0 : TIER_ORDER[sit] ?? 3; }
