// Table talk after a hand. One rule: a comment has to be about something that really happened.
//
// 1. TableTracker watches the public action (never anyone's hidden cards) and keeps the night's tallies: who folded
//    to whom, who beat whom, streaks, dry spells.
// 2. When the hand ends, each player works out which events are true from their own side ("you folded to me, for the
//    third time") and, if they feel like talking, bids with the most specific one.
// 3. The Director picks the best bid at the table, so the person with the most to say about it speaks.
// The wording comes from talk_lines_*.js: lines per event, per character and per voice, with tags for extra conditions.
// A line that was heard recently isn't used again; with nothing fresh to say, nobody speaks.
import { evaluate, category, describeHand, rank } from '../engine/cards.js';
import { WINS } from './talk_lines_win.js';
import { LOSSES } from './talk_lines_lose.js';
import { WATCHING } from './talk_lines_watch.js';
import { OTHER } from './talk_lines_other.js';
import { RABBIT } from './talk_lines_rabbit.js';

// ------------------------------------------------------------------ the lines
// Format: "# event" then "speaker: line | line". Speaker = a character's name, a voice, or "any". "<tag !tag>" at the
// start of a line adds conditions (see tagsOf); "{foe}" etc. are filled in with facts (see eventsFor).
export function parseLines(text, into = {}) {
  let cur = null;
  for (const raw of text.split('\n')) {
    const l = raw.trim(); if (!l) continue;
    if (l[0] === '#') { cur = (into[l.slice(1).trim()] ??= {}); continue; }
    const c = l.indexOf(':'), who = l.slice(0, c).trim();
    for (const part of l.slice(c + 1).split('|')) {
      const s = part.trim(); if (!s) continue;
      const m = s.match(/^<([^>]+)>\s*(.*)$/);
      (cur[who] ??= []).push(m ? { t: m[2], tags: m[1].split(/\s+/) } : { t: s });
    }
  }
  return into;
}
export const LINES = {};
for (const t of [WINS, LOSSES, WATCHING, OTHER, RABBIT]) parseLines(t, LINES);

const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const num = n => NUM[n] ?? String(n), nth = n => NTH[n] ?? `${n}th`;
const CARD = ['deuce', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'];
const cap = s => s[0].toUpperCase() + s.slice(1);
export function fillLine(t, v) {
  return t.replace(/\{(\w+)\}/g, (_, k) => { const low = k[0].toLowerCase() + k.slice(1), x = v[low]; return x == null ? '\u0000' : low !== k ? cap(String(x)) : String(x); });
}

// ------------------------------------------------------------------ what everyone at the table could see
export class TableTracker {
  constructor(j = null) {
    this.hands = 0; this.dryFrom = {}; this.streak = { who: null, n: 0 }; this.folds = {}; this.beats = {}; this.stabs = {};
    this.lost = {}; this.sat = {}; this.played = {}; this.alive = null; this.rabbits = {};
    if (j) Object.assign(this, j);
    this.h = null; this.r = null; this.last = null;
  }
  toJSON() { const { h, r, last, ...keep } = this; return keep; }
  observe(ev) {
    if (ev === this.last) return; this.last = ev;      // every player passes on the same event: count it once
    if (ev.type === 'hand_start') {
      this.r = null;
      this.h = { names: ev.names, start: ev.stacks.slice(), bb: ev.bb, acts: [], folded: new Set(), shown: {}, showed: {}, wins: {}, uncontested: false, board: [], seven: null };
      return;
    }
    const h = this.h; if (!h) return;
    switch (ev.type) {
      case 'board': h.board = ev.board.slice(); break;
      case 'action': h.acts.push({ seat: ev.seat, street: ev.street, a: ev.action }); if (ev.action === 'fold') h.folded.add(ev.seat); break;
      case 'reveal': case 'showdown': h.shown[ev.seat] = ev.cards; break;
      case 'show': h.shown[ev.seat] = ev.cards; if (ev.voluntary) h.showed[ev.seat] = true; break;
      case 'win': h.wins[ev.seat] = (h.wins[ev.seat] ?? 0) + ev.amount; if (ev.uncontested) h.uncontested = true; break;
      case 'bonus': if (ev.kind === 'seven_deuce') h.seven = ev.seat; break;
      case 'hand_end': this.finish(ev); break;
    }
  }
  finish(ev) {
    const h = this.h, n = s => h.names[s], bets = a => a.a === 'bet' || a.a === 'raise', chips = a => bets(a) || a.a === 'call';
    const dealt = Object.keys(h.names).map(Number).filter(s => h.start[s] > 0);
    const left = dealt.filter(s => !h.folded.has(s)), winners = Object.keys(h.wins).map(Number), w = winners.length === 1 ? winners[0] : null;
    const flop = h.board.length >= 3, net = ev.net ?? {};
    this.hands++;
    const r = this.r = { ...h, dealt, left, winners, w, net, end: ev.stacks, flop, showdown: left.length > 1,
      payers: s => new Set(h.acts.filter(a => a.seat !== s && chips(a) && (!flop || a.street !== 'preflop')).map(a => a.seat)).size,
      val: s => (h.shown[s] && flop ? evaluate([...h.shown[s], ...h.board]) : null),
      hand: s => (h.shown[s] && flop ? phrase([...h.shown[s], ...h.board]) : null), lastBet: h.acts.filter(bets).pop() ?? null };
    // a one-on-one finish: the winner and the one other player left at the end
    r.loser = w != null && left.length === 2 ? left.find(s => s !== w) : null;
    const lastFold = h.acts.filter(a => a.a === 'fold').pop();
    // "folded to": the last player left let it go after the flop, facing the winner's bet
    r.folder = w != null && !r.showdown && lastFold && lastFold.street !== 'preflop' && r.lastBet?.seat === w && r.lastBet.street === lastFold.street ? lastFold.seat : null;
    r.foldStreet = r.folder != null ? lastFold.street : null;
    const bothShown = r.loser != null && h.shown[w] && h.shown[r.loser] && flop;
    r.lucky = !!bothShown && h.board.length === 5 && evaluate([...h.shown[w], ...h.board.slice(0, 4)]) < evaluate([...h.shown[r.loser], ...h.board.slice(0, 4)]);
    // caught: the last bet (after the flop) came from the loser, who turned out to have nothing
    r.caught = !!bothShown && r.lastBet?.seat === r.loser && r.lastBet.street !== 'preflop' && h.board.length === 5 && h.acts.filter(a => a.street === r.lastBet.street).pop()?.a === 'call' && category(r.val(r.loser)) === 0;
    r.close = !!bothShown && !r.lucky && category(r.val(w)) === category(r.val(r.loser)) && category(r.val(w)) <= 2;
    r.amount = w != null ? Math.max(0, net[w] ?? 0) : 0;
    r.big = w != null && (r.amount >= 25 * h.bb || r.amount >= .6 * h.start[w]) && r.amount >= 10 * h.bb;
    r.busted = dealt.filter(s => ev.stacks[s] <= 0);
    // tallies
    const key = (a, b) => `${n(a)}>${n(b)}`, add = (o, k) => (o[k] = (o[k] ?? 0) + 1);
    if (r.folder != null) add(this.folds, key(r.folder, w));
    if (r.loser != null && flop) add(this.beats, key(w, r.loser));
    if (w != null) this.streak = this.streak.who === n(w) ? { who: n(w), n: this.streak.n + 1 } : { who: n(w), n: 1 }; else this.streak = { who: null, n: 0 };
    r.dry = {};
    for (const s of dealt) {
      const k = n(s), own = h.acts.filter(a => a.seat === s);
      r.dry[s] = this.hands - (this.dryFrom[k] ??= this.hands - 1) - 1;       // hands since they last won one (before this one)
      if (winners.includes(s)) this.dryFrom[k] = this.hands;
      const inIt = own.some(chips);
      if (own.length) this.sat[k] = own.some(a => a.a !== 'fold') ? 0 : (this.sat[k] ?? 0) + 1;   // folds in a row (a hand that never reached them doesn't count)
      this.played[k] = [...(this.played[k] ?? []), inIt ? 1 : 0].slice(-10);
      // pots they fought for (put chips in after the flop, or went to a showdown) and lost, in a row
      if (winners.includes(s)) this.lost[k] = 0;
      else if (own.some(a => chips(a) && a.street !== 'preflop') || (left.includes(s) && r.showdown)) add(this.lost, k);
    }
    // x bet right after y checked, same street
    r.stab = {};
    for (const st of ['flop', 'turn', 'river']) {
      const acts = h.acts.filter(a => a.street === st), first = acts.findIndex(bets);
      if (first < 0 || acts[first].a !== 'bet') continue;
      for (const c of acts.slice(0, first)) if (c.a === 'check') { const k = key(acts[first].seat, c.seat); if (!r.stab[k]) { r.stab[k] = true; } }
    }
    for (const k of Object.keys(r.stab)) add(this.stabs, k);
    const alive = ev.stacks.filter(x => x > 0).length;
    r.alive = alive; r.aliveWas = this.alive ?? dealt.length; this.alive = alive;
  }
}
/** a hand in plain words that fit after "with": "a pair of nines", "two pair", "ace high" */
function phrase(cards) {
  const d = describeHand(cards);
  return d.cat === 2 ? 'two pair' : d.cat === 4 ? 'a straight' : d.cat === 5 ? 'a flush' : d.cat === 6 ? 'a full house' : d.text;
}

// ------------------------------------------------------------------ what's true from one player's side
// [event, how specific it is (higher wins), how likely it gets a comment (0–1), facts for the wording]
export function eventsFor(ap, T, cash) {
  const r = T.r, me = ap.seat, out = []; if (!r || !r.names[me] || r.names[me] !== ap.name || !(r.start[me] > 0)) return out;
  const you = ap.humanSeat, youIn = you >= 0 && r.start[you] > 0, nm = s => r.names[s], fmt = ap.director?.fmt ?? (c => `${Math.round(c)} chips`);
  const W = r.w, L = r.loser, big = r.big, hand = r.hand, bb = r.bb, river = r.board.length === 5 ? CARD[rank(r.board[4])] : null;
  const base = { amt: fmt(r.amount), lost: fmt(Math.max(0, -(r.net[me] ?? 0))), street: r.foldStreet, river, mine: hand(me), yours: youIn ? hand(you) : null, winning: W != null ? hand(W) : null };
  const ev = (id, score, p, v = {}) => out.push({ id, score, p, vars: { ...base, ...v } });
  const count = (o, a, b) => o[`${nm(a)}>${nm(b)}`] ?? 0, N = n => ({ n: num(n), nth: nth(n), times: n === 2 ? 'twice' : `${num(n)} times` });
  const ace = r.shown[me] && r.shown[me].every(c => rank(c) === 12);

  if (W === me) {
    if (r.seven === me) ev('my_seven_deuce', 9, 1);
    if (r.folder != null) {
      const f = r.folder, n = count(T.folds, f, me);
      if (r.showed[me] && r.val(me) != null && category(r.val(me)) === 0) ev(f === you ? 'showed_you_bluff' : 'showed_bluff', 8, .95, { foe: nm(f) });
      else if (f === you) { ev('you_folded', 3, .5); if (n >= 3) ev('you_folded_n', 6, .75, N(n)); }
      else ev('foe_folded', 2, .22, { foe: nm(f) });
    } else if (L != null && r.flop) {
      const v = { foe: nm(L), theirs: hand(L) };
      if (L === you) {
        ev('beat_you', 3.5, .6);
        if (big) ev('beat_you_big', 5, .8);
        if (r.caught) ev('caught_you', 7, .95);
        if (r.lucky) ev('lucky_vs_you', 7, .95);
        if (r.close) ev('close_vs_you', 5, .7);
        const n = count(T.beats, me, you); if (n >= 3) ev('beat_you_n', 6, .75, N(n));
        if (r.end[you] <= 0) ev('busted_you', 9, 1);
      } else {
        ev('beat_foe', 2.5, .35, v);
        if (big) ev('beat_foe_big', 4, .6, v);
        if (r.lucky) ev('lucky_vs_foe', 5.5, .8, v);
        if (r.end[L] <= 0) ev('busted_foe', 6, .9, v);
      }
    }
    if (r.showdown && r.flop) {
      const c = r.val(me) != null ? category(r.val(me)) : null;
      if (c >= 6) ev('monster', 6, .85); else if (c === 0) ev('won_cheap', 5, .75);
      if (ace) ev('aces_held', 5.5, .8);
    }
    if (r.payers(me) >= 3) ev('crowd', 4.5, .65, N(r.payers(me)));
    if (r.dry[me] >= 15) ev('drought', 4.5, .7, N(r.dry[me]));
    if (T.streak.who === nm(me) && T.streak.n >= 3) ev('my_streak', 5, .7, N(T.streak.n));
    if (r.start[me] <= 10 * bb && r.end[me] >= 1.8 * r.start[me]) ev('comeback', 5.5, .8);
  } else if (W != null) {
    const onMe = r.folder === me, v = { foe: nm(W), theirs: hand(W) };
    if (onMe) {
      const n = count(T.folds, me, W);
      if (W === you) { if (!r.showed[you]) { ev('folded_to_you', 3, .45); if (n >= 3) ev('folded_to_you_n', 6, .75, N(n)); } }
      else if (!r.showed[W]) ev('folded_to_foe', 2, .2, v);
    } else if (L === me && r.flop) {
      const myVal = r.shown[me] ? r.val(me) : null, had = myVal != null ? category(myVal) : null;
      if (W === you) {
        ev('lost_to_you', 3.5, .6);
        if (big) ev('lost_to_you_big', 5, .8);
        if (r.lucky) ev('you_got_lucky', 7.5, 1);
        if (r.caught) ev('you_caught_me', 7, .9);
        const n = count(T.beats, you, me); if (n >= 3) ev('you_beat_me_n', 6, .75, N(n));
      } else {
        ev('lost_to_foe', 2.5, .35, v);
        if (big) ev('lost_to_foe_big', 4, .6, v);
        if (r.lucky) ev('foe_got_lucky', 6.5, .95, v);
      }
      if (had >= 3) ev('cooler', 6, .85);
      if (ace) ev('aces_cracked', 7, .95);
    }
    if (r.end[me] <= 0) ev(cash ? 'bust_cash' : 'bust_tourney', 10, 1, v);
    else if (L === me || onMe) {
      if ((T.lost[nm(me)] ?? 0) >= 4) ev('lose_streak', 5, .7, N(T.lost[nm(me)]));
      if (r.end[me] <= 10 * bb && r.start[me] > 10 * bb) ev('short', 5.5, .75);
    }
    // ---- watching someone else's pot
    if (!onMe && L !== me && r.folder !== me) {
      if (W === you && r.seven === you) ev('you_seven_deuce', 6, .8);
      if (L != null && r.flop) {
        if (W === you) {
          if (r.lucky) ev('saw_you_lucky', 4.5, .5, { foe: nm(L) }); else if (big) ev('saw_you_win', 3, .4, { foe: nm(L) });
        } else if (L === you) {
          if (r.caught) ev('saw_you_caught', 4.5, .45, v);
          if (r.lucky) ev('saw_you_unlucky', 5, .6, v); else if (big) ev('saw_you_lose', 3, .4, v);
        } else if (big || r.lucky) ev('saw_duel', 2, .18, { foe: nm(W), other: nm(L) });
      }
      const gone = r.busted.find(s => s !== you && s !== me);
      if (gone != null) ev('saw_bust', 4, .35, { foe: nm(gone), left: num(r.alive) });
    }
  } else if (r.winners.includes(me) && r.winners.length === 2) {
    const o = r.winners.find(s => s !== me); if (o === you) ev('split_you', 5, .8); else ev('split_foe', 3, .4, { foe: nm(o) });
  }
  // ---- the night so far
  if (youIn) {
    const yn = nm(you);
    if (T.streak.who === yn && T.streak.n >= 3 && W === you) ev('you_streak', 5, .5, N(T.streak.n));
    if (r.stab[`${yn}>${nm(me)}`] && count(T.stabs, you, me) >= 3) ev('you_bet_my_checks', 6, .6, N(count(T.stabs, you, me)));
    if (T.sat[yn] >= 12 && T.sat[yn] % 4 === 0) ev('you_quiet', 3, .3, N(T.sat[yn]));
    const pl = T.played[yn] ?? [], k = pl.reduce((a, b) => a + b, 0);
    if (pl.length === 10 && k >= 8 && pl[9]) ev('you_busy', 3, .25, { n: num(k) });
  }
  if (T.sat[nm(me)] >= 12) ev('card_dead', 2.5, .3, N(T.sat[nm(me)]));
  if (!cash && r.end[me] > 0 && r.alive < r.aliveWas) {
    if (r.alive === 2 && you >= 0 && r.end[you] > 0) ev('heads_up_you', 8, 1);
    else if (r.alive === 3) ev('three_left', 5, .6);
  }
  if ((ap.affect?.tilt ?? 0) > .45 && (T.lost[nm(me)] ?? 0) >= 2) ev('steaming', 3, .5);
  return out;
}

/** extra conditions a line can ask for */
function tagsOf(ap, T, cash) {
  const r = T.r, me = ap.seat, you = ap.humanSeat, rel = ap.relations?.[ap.humanName];
  return { big: !!r?.big, showdown: !!r?.showdown, cash, tourney: !cash, regular: (rel?.sessions ?? 0) >= 3, stranger: (rel?.sessions ?? 0) === 0,
    grudge: (rel?.grudge ?? 0) > .3, friend: (rel?.opinion ?? 0) > 15, late: T.hands >= 40, early: T.hands <= 12,
    river: r?.foldStreet === 'river', allfive: r?.board?.length === 5, called: !!r && r.lastBet?.seat === r.w && r.lastBet?.street === 'river', checked: !!r && r.showdown && r.board.length === 5 && !r.acts.some(a => a.street === 'river' && a.a !== 'check'),
    youshort: you >= 0 && !!r && r.end[you] > 0 && r.end[you] <= 10 * r.bb, full: (r?.dealt.length ?? 0) >= 4, mebig: !!r && r.end[me] === Math.max(...r.end) };
}
const passes = (line, tags) => !line.tags || line.tags.every(t => (t[0] === '!' ? tags[t.slice(1)] === false : tags[t] === true));
const keyOf = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };

/** pick a fresh line for an event in this character's voice; null if there's nothing new to say.
 *  must: somebody has to speak, so once everything has been heard, use one of those heard longest ago.
 *  own: only their own lines, not the ones written for anyone */
export function lineFor(ap, id, vars, tags, rng = ap.rng, { must = false, own = false } = {}) {
  const L = LINES[id]; if (!L) return null;
  let cands = []; const stale = [], D = ap.director;
  for (const [who, weight] of [[ap.name, 3], [ap.char.voice, 1.3], ['any', own ? 0 : .5]]) for (const l of weight ? L[who] ?? [] : []) {
    if (!passes(l, tags)) continue;
    if (D?.heardLately(keyOf(l.t))) {
      if (must) { const text = fillLine(l.t, vars); if (!text.includes('\u0000')) stale.push([text, 1, l.t, D.heard_.lastIndexOf(keyOf(l.t))]); }
      continue;
    }
    const text = fillLine(l.t, vars); if (text.includes('\u0000')) continue;     // a fact it needs isn't known
    cands.push([text, weight * (l.tags ? 1.8 : 1) * (l.t.includes('{') ? 1.4 : 1), l.t]);
  }
  if (!cands.length && stale.length) cands = stale.sort((a, b) => a[3] - b[3]).slice(0, 3);
  if (!cands.length) return null;
  let x = rng.next() * cands.reduce((a, c) => a + c[1], 0);
  for (const c of cands) if ((x -= c[1]) <= 0) return { text: c[0], key: keyOf(c[2]) };
  return { text: cands[cands.length - 1][0], key: keyOf(cands[cands.length - 1][2]) };
}

const LEVEL = { quiet: .16, normal: .42, chatty: .8 };   // how ready they are to comment, by the Table talk setting
/** does this player want to say something about the hand, and what? { score, id, text, key } or null */
export function bidFor(ap, extra = []) {
  const D = ap.director, T = D?.table; if (!T?.r || D.level === 'off') return null;
  const rng = ap.rng, chat = ap.traits.chattiness, mul = (LEVEL[D.level] ?? 1) * (.35 + .75 * chat), tags = tagsOf(ap, T, D.cash);
  const list = [...eventsFor(ap, T, D.cash), ...extra];
  for (const e of list) {
    // variety: the same kind of remark, from the table or from this player, gets less likely for a while
    const t = D.lastEvent[e.id], m = ap.talked?.[e.id];
    e.s = e.score + rng.next() * 1.5 - (t != null && T.hands - t < 6 && e.p < .9 ? 1.5 : 0) - (m != null && T.hands - m < 20 && e.p < .9 ? 2.5 : 0);
  }
  list.sort((a, b) => b.s - a.s);
  const since = T.hands - (ap.lastTalk ?? -99), gap = (D.level === 'quiet' ? 7 : D.level === 'normal' ? 4 : 2) * (1.2 - chat);
  for (const e of list.slice(0, 3)) {
    if (e.s <= 0) break;
    const aboutYou = /you/.test(e.id);
    if (e.p < .9 && since < gap) continue;
    if (rng.next() > e.p * mul * (aboutYou ? 1.15 : .8)) return null;      // didn't feel like it
    const l = lineFor(ap, e.id, e.vars ?? {}, tags); if (l) return { score: e.s, id: e.id, ...l };
  }
  // nothing about the hand: now and then some small talk (never on Quiet)
  if (D.level !== 'quiet' && since > 12 && rng.next() < .012 * mul * T.r.dealt.length) { const l = lineFor(ap, 'small_talk', {}, tags); if (l) return { score: .1, id: 'small_talk', ...l }; }
  return null;
}
/** a line for a situation outside the bidding (greetings, reactions to a hand you showed) */
export function sayNow(ap, id, vars = {}, tags = {}, opts = {}) {
  const D = ap.director, T = D?.table; const l = lineFor(ap, id, vars, { ...tagsOf(ap, T ?? new TableTracker(), !!D?.cash), ...tags }, ap.rng, opts);
  if (l) D?.markHeard(l.key); return l?.text ?? null;
}
