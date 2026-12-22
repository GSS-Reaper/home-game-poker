// No-limit hold'em table. Knows nothing about AI.
// Players implement: newHand(handId, seat, hole), decide(view) -> Decision,
// observe(event) for PUBLIC events, showVoluntarily(view, reason) -> bool.
// A player with `interactive = true` is asked through the generator instead
// (playHand() yields {type:'decide'|'show', seat, view}; resume with .next(answer)).
import { Deck, evaluate, category, CATEGORY, RNG, rank, suit } from './cards.js';

export const STREETS = ['preflop', 'flop', 'turn', 'river'];

export class Table {
  constructor(players, opts = {}) {
    this.players = players;
    this.n = players.length;
    this.sb = opts.sb ?? 1; this.bb = opts.bb ?? 2; this.ante = opts.ante ?? 0;
    this.rng = opts.rng ?? new RNG();
    this.stacks = opts.stacks ? opts.stacks.slice() : Array(this.n).fill(opts.startingStack ?? 200);
    this.sevenDeuce = opts.sevenDeuce ?? { on: false, bbs: 0 };
    this.listeners = opts.listeners ?? [];
    this.button = this.rng.int(this.n);
    this.handId = opts.firstHandId ?? 0;
    players.forEach((p, i) => { p.seat = i; });
    this.names = Object.fromEntries(players.map((p, i) => [i, p.name]));
    // rabbit hunting: money paid to see the cards that would have come goes into the NEXT pot ("dead money")
    this.dead = opts.dead ?? 0; this.deadFrom = { ...(opts.deadFrom ?? {}) }; this.rabbit = null;
  }

  /** someone pays to see the rabbit: their fee waits on the table for the next pot. Returns what was paid. */
  payRabbit(seat, amount) {
    const amt = Math.max(0, Math.min(amount, this.stacks[seat]));
    this.stacks[seat] -= amt; this.dead += amt; this.deadFrom[seat] = (this.deadFrom[seat] ?? 0) + amt;
    return amt;
  }
  /** give rabbit money back to whoever paid it (leaving before the next hand) */
  refundDead() { for (const [s, a] of Object.entries(this.deadFrom)) this.stacks[s] += a; this.dead = 0; this.deadFrom = {}; }

  setBlinds(sb, bb, ante = 0) { this.sb = sb; this.bb = bb; this.ante = ante; }

  emit(ev) {
    this.history.push(ev);
    for (const p of this.players) p.observe?.(ev);
    for (const l of this.listeners) l(ev);
  }
  nextSeat(seat, pred) {
    for (let k = 1; k <= this.n; k++) { const s = (seat + k) % this.n; if (pred(s)) return s; }
    return null;
  }
  inHand() { const r = []; for (let i = 0; i < this.n; i++) if (!this.folded.has(i)) r.push(i); return r; }
  canAct() { return this.inHand().filter(i => !this.allin.has(i)); }
  orderFrom(first) { const r = []; for (let k = 0; k < this.n; k++) r.push((first + k) % this.n); return r; }

  /** Play a hand with no interactive players (simulations). */
  playHandSync() {
    const g = this.playHand();
    const r = g.next();
    if (!r.done) throw new Error('interactive player present: drive playHand() instead');
    return r.value;
  }

  // Everything needed to rebuild this hand is kept in `tape`: the deck, and every answer in order. Passing a tape to
  // playHand() replays it: same cards, same actions, then the hand carries on from there.
  /** what this seat did here when the hand was first played (null once the replay has caught up) */
  before(seat, kind) {
    if (!this.past.length) return null;
    const a = this.past.shift();
    if (a.s !== seat || (kind === 'show') !== ('show' in a)) throw new Error('the saved hand does not match');
    return a;
  }
  *ask(seat, view) {
    const p = this.players[seat], was = this.before(seat, 'act');
    let d;
    if (p.interactive) d = was ? { kind: was.k, to: was.to, think: was.t, ms: was.ms } : yield { type: 'decide', seat, view };
    else {
      d = p.decide(view);           // on a replay too, so they remember having thought about it
      if (was) { p.redo?.(d, was); d = { ...d, kind: was.k, to: was.to, think: was.t, line: was.line ? { text: was.line } : null }; }
    }
    this.tape.acts.push({ s: seat, k: d?.kind, to: d?.to, t: d?.think, line: d?.line?.text, ms: d?.ms });
    return d;
  }
  *askShow(seat, view, reason) {
    const p = this.players[seat], was = this.before(seat, 'show');
    let r;
    if (p.interactive) r = was ? was.show : !!(yield { type: 'show', seat, view, reason });
    else { r = !!p.showVoluntarily?.(view, reason); if (was) r = was.show; }
    this.tape.acts.push({ s: seat, show: r });
    return r;
  }

  *playHand(tape = null) {
    const live = []; for (let i = 0; i < this.n; i++) if (this.stacks[i] > 0) live.push(i);
    if (live.length < 2) return null;
    const hid = ++this.handId;
    this.button = this.nextSeat(this.button, s => this.stacks[s] > 0);
    this.history = [];
    const deck = new Deck(this.rng);
    if (tape) deck.cards = tape.deck.slice();
    this.tape = { deck: deck.cards, acts: [] }; this.past = tape ? tape.acts.slice() : [];
    this.board = [];
    this.folded = new Set(); for (let i = 0; i < this.n; i++) if (this.stacks[i] <= 0) this.folded.add(i);
    this.allin = new Set(); this.revealed = new Set();
    this.contrib = Array(this.n).fill(0); this.streetBet = Array(this.n).fill(0);
    this.hole = {};
    const startStacks = this.stacks.slice();
    const sbSeat = live.length === 2 ? this.button : this.nextSeat(this.button, s => !this.folded.has(s));
    const bbSeat = this.nextSeat(sbSeat, s => !this.folded.has(s));
    this.sbSeat = sbSeat; this.bbSeat = bbSeat;
    this.rabbit = null;
    this.emit({ type: 'hand_start', hand: hid, button: this.button, sbSeat, bbSeat, sb: this.sb, bb: this.bb, ante: this.ante,
      stacks: startStacks.slice(), names: { ...this.names }, dead: this.dead });
    this.deadFrom = {};
    for (const s of live) { this.hole[s] = deck.deal(2); this.players[s].newHand?.(hid, s, this.hole[s]); }
    if (this.ante > 0) for (const s of live) this.post(s, this.ante, 'ante', false);
    this.post(sbSeat, this.sb, 'sb', true);
    this.post(bbSeat, this.bb, 'bb', true);
    // preflop position rank: 0 = first to act, 1 = big blind (acts last preflop)
    const order = []; let s = bbSeat;
    for (let k = 0; k < live.length; k++) { s = this.nextSeat(s, x => !this.folded.has(x)); order.push(s); }
    this.posRank = {}; order.forEach((seat, i) => { this.posRank[seat] = i / Math.max(1, order.length - 1); });
    let lastRaiser = null;
    for (const street of STREETS) {
      this.street = street;
      if (street !== 'preflop') {
        deck.deal(1);
        this.board.push(...deck.deal(street === 'flop' ? 3 : 1));
        this.streetBet = Array(this.n).fill(0);
        this.emit({ type: 'board', hand: hid, street, board: this.board.slice(), pot: this.pot() });
      }
      if (this.inHand().length > 1 && this.canAct().length >= 1) {
        const first = street === 'preflop' ? this.nextSeat(bbSeat, x => !this.folded.has(x)) : this.nextSeat(this.button, x => !this.folded.has(x));
        // showdown order follows the LAST betting round only: whoever bet or raised there shows first;
        // if that round was checked through, the first player left of the button shows first
        lastRaiser = yield* this.bettingRound(first, street);
      }
      if (this.inHand().length === 1) break;
      if (this.inHand().length > 1 && this.canAct().length <= 1 && this.revealed.size === 0 && street !== 'river') {
        for (const x of this.inHand()) { this.revealed.add(x); this.emit({ type: 'reveal', hand: hid, street, seat: x, cards: this.hole[x].slice() }); }
      }
    }
    // the cards that WOULD have come (same deck, same burns): shown only if someone pays to rabbit hunt
    if (this.board.length < 5) {
      const r = []; let have = this.board.length;
      while (have < 5) { deck.deal(1); const k = have === 0 ? 3 : 1; r.push(...deck.deal(k)); have += k; }
      this.rabbit = r;
    }
    const winners = yield* this.settle(lastRaiser);
    this.applySevenDeuce(winners);
    if (this.stacks.some(x => !(x >= 0))) throw new Error('a stack went wrong: ' + this.stacks.join(','));
    const net = {}; for (let i = 0; i < this.n; i++) net[i] = this.stacks[i] - startStacks[i];
    this.emit({ type: 'hand_end', hand: hid, board: this.board.slice(), stacks: this.stacks.slice(), net });
    for (const i of live) {      // only people who were dealt in: someone who went out earlier has gone quiet
      const line = this.players[i].tableTalk?.();
      if (line) this.emit({ type: 'chat', hand: hid, seat: i, chat: line });
    }
    return hid;
  }

  pot() { return this.contrib.reduce((a, b) => a + b, 0) + (this.dead || 0); }

  post(seat, amt, kind, toStreet) {
    amt = Math.min(amt, this.stacks[seat]);
    this.stacks[seat] -= amt; this.contrib[seat] += amt;
    if (toStreet) this.streetBet[seat] += amt;
    if (this.stacks[seat] === 0) this.allin.add(seat);
    this.emit({ type: 'blind', hand: this.handId, street: 'preflop', seat, action: kind, amount: amt, to: this.streetBet[seat], pot: this.pot(), stack: this.stacks[seat] });
  }

  /** what everyone has to match right now. Before the flop that's at least the full big blind, even if the player who
   *  posted it was too short to cover it (unless nobody else can still put chips in). */
  price(seat) {
    const cur = Math.max(...this.streetBet);
    return this.street === 'preflop' && cur < this.bb && this.canAct().some(s => s !== seat) ? this.bb : cur;
  }
  /** a short all-in raise doesn't reopen the betting: someone who already acted may only call or fold,
   *  unless what they now face adds up to a full raise */
  mayRaise(seat, cur) { return this.actedAt[seat] === undefined || cur - this.actedAt[seat] >= this.lastRaiseSize; }

  view(seat) {
    const cur = this.price(seat);
    const lastRaise = Math.max(this.bb, this.lastRaiseSize);
    const all = this.streetBet[seat] + this.stacks[seat], maxTo = this.mayRaise(seat, cur) ? all : Math.min(all, cur);
    return {
      hand: this.handId, seat, hole: this.hole[seat], board: this.board.slice(), street: this.street,
      pot: this.pot(), toCall: Math.min(cur - this.streetBet[seat], this.stacks[seat]), currentBet: cur,
      minRaiseTo: cur + lastRaise, maxTo, myStreetBet: this.streetBet[seat],
      stacks: this.stacks.slice(), streetBets: this.streetBet.slice(), inHand: this.inHand(), canAct: this.canAct(),
      button: this.button, bb: this.bb, sb: this.sb, names: this.names, history: this.history,
      positionRank: this.posRank[seat] ?? 0.5, bbSeat: this.bbSeat, sbSeat: this.sbSeat,
      contrib: this.contrib.slice(), raiseClosed: !this.mayRaise(seat, cur),
    };
  }

  *bettingRound(first, street) {
    this.lastRaiseSize = this.bb; this.actedAt = {};
    let pending = this.orderFrom(first).filter(s => this.canAct().includes(s));
    let lastRaiser = null;
    const ca = this.canAct();
    if (ca.length === 1 && Math.max(...this.streetBet) <= this.streetBet[ca[0]]) return null;
    while (pending.length) {
      const seat = pending.shift();
      if (this.folded.has(seat) || this.allin.has(seat)) continue;
      if (this.inHand().length === 1) break;
      const v = this.view(seat);
      if (v.toCall === 0 && !v.canAct.some(s => s !== seat)) continue;     // everyone else is all-in for no more: nothing to decide
      const d = yield* this.ask(seat, v);
      const [kind, to] = this.legalize(seat, d, v);
      let amount = 0, label = kind;
      if (kind === 'fold') this.folded.add(seat);
      else if (kind === 'call') amount = Math.min(v.currentBet - this.streetBet[seat], this.stacks[seat]);
      else if (kind === 'raise') {
        amount = to - this.streetBet[seat];
        label = v.currentBet === 0 ? 'bet' : 'raise';
        const rs = to - v.currentBet;
        if (rs >= this.lastRaiseSize) this.lastRaiseSize = rs;
        lastRaiser = seat;
      }
      if (amount) { this.stacks[seat] -= amount; this.contrib[seat] += amount; this.streetBet[seat] += amount; }
      this.actedAt[seat] = Math.max(v.currentBet, this.streetBet[seat]);
      const wentAllin = this.stacks[seat] === 0 && kind !== 'fold';
      if (wentAllin) this.allin.add(seat);
      this.emit({ type: 'action', hand: this.handId, street, seat, action: label, amount, to: this.streetBet[seat],
        pot: this.pot(), toCallBefore: v.toCall, potBefore: v.pot, allin: wentAllin, stack: this.stacks[seat],
        think: d?.think ?? 1, line: d?.line ?? null, chat: d?.line?.text ?? null });
      if (kind === 'raise') pending = this.orderFrom(seat).slice(1).filter(s => this.canAct().includes(s));
    }
    return lastRaiser;
  }

  legalize(seat, d, v) {
    let kind = d?.kind ?? 'fold';
    if (kind === 'check' && v.toCall > 0) kind = 'fold';
    if (kind === 'fold' && v.toCall === 0) kind = 'check';
    if (kind === 'call' && v.toCall === 0) kind = 'check';
    if (kind === 'raise') {
      const others = v.canAct.filter(s => s !== seat);
      if (v.maxTo <= v.currentBet || others.length === 0) return [v.toCall > 0 ? 'call' : 'check', 0];
      let to = Math.max(Number.isFinite(d.to) ? Math.round(d.to) : 0, v.minRaiseTo);
      to = Math.min(to, v.maxTo);
      return ['raise', to];
    }
    return [kind, 0];
  }

  *settle(lastRaiser) {
    const hid = this.handId, shown = this.pot();      // the whole pot, last hand's rabbit money included, for the screen
    const alive = this.inHand();
    const won = {};
    if (alive.length === 1) {
      const w = alive[0], pot = this.pot();
      this.stacks[w] += pot; won[w] = pot; this.dead = 0;
      this.emit({ type: 'win', hand: hid, seat: w, amount: pot, pot: shown, put: this.contrib[w], uncontested: true });
      const v = this.view(w);
      if (yield* this.askShow(w, v, 'won_uncontested')) this.emit({ type: 'show', hand: hid, seat: w, cards: this.hole[w].slice(), voluntary: true });
      return won;
    }
    const scores = {}; for (const s of alive) scores[s] = evaluate([...this.hole[s], ...this.board]);
    const start = alive.includes(lastRaiser) ? lastRaiser : this.nextSeat(this.button, s => alive.includes(s));
    const order = this.orderFrom(start).filter(s => alive.includes(s));
    let best = -1;
    for (const s of order) {
      const show = () => this.emit({ type: 'showdown', hand: hid, seat: s, pot: shown, cards: this.hole[s].slice(), category: CATEGORY[category(scores[s])], score: scores[s] });
      if (scores[s] >= best || this.allin.has(s) || this.revealed.has(s)) { best = Math.max(best, scores[s]); show(); }
      else if (yield* this.askShow(s, this.view(s), lastRaiser == null ? 'lost_checked' : 'lost_showdown')) show();
      else this.emit({ type: 'muck', hand: hid, seat: s });
    }
    const levels = [...new Set(this.contrib.filter(x => x > 0))].sort((a, b) => a - b);
    const returned = {};
    let prev = 0, deadLeft = this.dead || 0; this.dead = 0;
    for (const lvl of levels) {
      let pot = 0; for (let i = 0; i < this.n; i++) pot += Math.min(this.contrib[i], lvl) - Math.min(this.contrib[i], prev);
      let eligible = alive.filter(s => this.contrib[s] >= lvl);
      prev = lvl;
      if (pot <= 0) continue;
      if (!eligible.length) eligible = alive;
      // chips nobody else matched (a bigger stack's all-in excess) just go back: that's not winning anything
      const contributors = this.contrib.filter(c => c >= lvl).length;
      if (contributors === 1 && eligible.length === 1) { returned[eligible[0]] = (returned[eligible[0]] ?? 0) + pot; continue; }
      pot += deadLeft; deadLeft = 0;   // last hand's rabbit money rides with the main pot
      const top = Math.max(...eligible.map(s => scores[s]));
      const ws = this.orderFrom((this.button + 1) % this.n).filter(s => eligible.includes(s) && scores[s] === top);   // odd chips go to the first winner left of the button
      const share = Math.floor(pot / ws.length); let rem = pot - share * ws.length;
      for (const w of ws) { const a = share + (rem-- > 0 ? 1 : 0); won[w] = (won[w] ?? 0) + a; }
    }
    if (deadLeft > 0) { const top = Math.max(...alive.map(s => scores[s])); const w = this.orderFrom((this.button + 1) % this.n).find(s => scores[s] === top); won[w] = (won[w] ?? 0) + deadLeft; }
    for (const [w, amt] of Object.entries(returned)) { this.stacks[w] += amt; this.emit({ type: 'return', hand: hid, seat: +w, amount: amt, stack: this.stacks[w] }); }
    for (const [w, amt] of Object.entries(won)) {
      this.stacks[w] += amt;
      this.emit({ type: 'win', hand: hid, seat: +w, amount: amt, pot: shown, put: this.contrib[w] - (returned[w] ?? 0), uncontested: false, category: CATEGORY[category(scores[w])], cards: this.hole[w].slice() });
    }
    return won;
  }

  /** House rule: win a hand holding 7-2 offsuit and everyone dealt in pays you a bounty. */
  applySevenDeuce(won) {
    if (!this.sevenDeuce?.on) return;
    // bounty per player = N big blinds at the blinds this hand was played at (grows with tournament levels)
    const amount = this.sevenDeuce.bbs ? this.sevenDeuce.bbs * this.bb : this.sevenDeuce.amount;
    if (!amount) return;
    for (const w of Object.keys(won).map(Number)) {
      const h = this.hole[w];
      const rs = h.map(rank).sort((a, b) => a - b);
      if (rs[0] === 0 && rs[1] === 5 && suit(h[0]) !== suit(h[1])) {
        const from = {}; let total = 0;
        for (const s of Object.keys(this.hole).map(Number)) {
          if (s === w) continue;
          const pay = Math.min(amount, this.stacks[s]);
          if (pay > 0) { this.stacks[s] -= pay; from[s] = pay; total += pay; }
        }
        this.stacks[w] += total;
        this.emit({ type: 'bonus', hand: this.handId, seat: w, kind: 'seven_deuce', amount: total, from, cards: h.slice() });
      }
    }
  }
}
