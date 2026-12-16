// The story of the night. The tracker counts habits; this remembers events: who showed what, who beat you, when you
// were last caught bluffing, how your stack has moved, and the big decisions you've already faced. For one decision it
// returns the few facts that bear on it. Everything here was visible to you at the table.
import { handClass } from '../ap/perception.js';

const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const num = n => NUM[n] ?? String(n);
export const ago = k => k <= 1 ? 'last hand' : `${num(k)} hands ago`;
const REAL = new Set(['strong', 'nuts']);
const bbs = x => { const v = Math.round(x); return `${v} big blind${v === 1 ? '' : 's'}`; };
const cap = s => s[0].toUpperCase() + s.slice(1);
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${num(n)} times`;
const median = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
const WORD = { nuts: 'a huge hand', strong: 'a strong hand', medium: 'a modest pair', draw: 'a hand that never got there', air: 'nothing' };

export class Night {
  constructor() { this.n = 0; this.p = {}; this.you = { net: 0, idle: 0, lossTo: {}, lost: [], won: [], caught: [], decisions: [], recent: [], stack0: null, peak: 0 }; this.lastBluff = null; this.told = {}; this.phr = {}; }
  who(name) { return (this.p[name] ??= { big: [], think: [], lost: [], played: [] }); }

  /** take in a finished hand (call after it has been reviewed) */
  add(hand) {
    const ev = hand.events ?? [], names = hand.names ?? {}, start = ev.find(e => e.type === 'hand_start'); if (!start) return;
    const bb = start.bb || 2, n = ++this.n, y = this.you, board = hand.board ?? [];
    const net = s => ((hand.end?.[s] ?? 0) - (hand.start?.[s] ?? 0)) / bb;
    const youIn = (hand.start?.[0] ?? 0) > 0 && !!hand.you;
    let vol = false, lastBetBy = null, youBet = false, youFoldedTo = null, b = []; const vp = new Set(), big = {};
    for (const e of ev) {
      if (e.type === 'board') { b = e.board; continue; }
      if (e.type !== 'action') continue;
      const pre = e.street === 'preflop', agg = e.action === 'bet' || e.action === 'raise';
      if (pre && (agg || e.action === 'call')) { vp.add(e.seat); if (e.seat === 0) vol = true; }
      if (e.seat !== 0 && e.think) { const T = this.who(names[e.seat]).think; T.push(e.think); if (T.length > 40) T.shift(); }
      if (!pre && agg) {
        if (e.seat === 0) youBet = true;
        else if (e.amount >= .6 * (e.potBefore || 1)) big[e.seat] = { n, street: e.street, think: e.think ?? null, said: e.chat ?? null, amt: e.amount / bb };
      }
      if (agg) lastBetBy = e.seat;
      if (e.seat === 0 && e.action === 'fold' && !pre && lastBetBy) youFoldedTo = { seat: lastBetBy, street: e.street, amt: (e.toCallBefore ?? 0) / bb };
    }
    for (const [s, x] of Object.entries(big)) {
      const sh = hand.shown?.[s]?.cards; x.cls = sh && board.length >= 3 ? handClass(sh, board) : null; x.vsYou = youIn && vol;
      const B = this.who(names[s]).big; B.push(x); if (B.length > 14) B.shift();
      if (x.cls === 'air' || x.cls === 'draw') this.lastBluff = { n, name: names[s], youFolded: youFoldedTo?.seat === +s };
    }
    for (const [s, nm] of Object.entries(names)) {
      if (+s === 0 || !(hand.start?.[s] > 0)) continue;
      const P = this.who(nm), d = net(s);
      P.played.push(vp.has(+s) ? 1 : 0); if (P.played.length > 20) P.played.shift();
      if (d <= -20 || (hand.start[s] > 0 && d * bb <= -.4 * hand.start[s] && d <= -8)) { P.lost.push({ n, bb: -d }); if (P.lost.length > 4) P.lost.shift(); }
    }
    if (youIn) {
      const d = net(0); y.net += d; y.idle = vol ? 0 : y.idle + 1;
      y.stack0 ??= hand.start[0] / bb; y.peak = Math.max(y.peak, (hand.end?.[0] ?? 0) / bb);
      y.recent.push(vol ? 1 : 0); if (y.recent.length > 20) y.recent.shift();
      const w = (hand.wins ?? []).filter(x => x.seat !== 0).sort((a, c) => c.amount - a.amount)[0];
      if (d <= -3 && w) { const nm = names[w.seat]; (y.lossTo[nm] ??= { n: 0, bb: 0 }).n++; y.lossTo[nm].bb -= d; }
      if (d <= -12 || d * bb <= -.3 * hand.start[0]) { y.lost.push({ n, bb: -d, to: w ? names[w.seat] : null }); if (y.lost.length > 6) y.lost.shift(); }
      if (d >= 15) { y.won.push({ n, bb: d }); if (y.won.length > 6) y.won.shift(); }
      if (youBet && hand.shown?.[0]?.cards && board.length === 5 && d < 0 && ['air', 'draw'].includes(handClass(hand.you, board))) y.caught.push(n);
    }
  }
  /** remember the decisions that mattered, so the same spot later tonight can be linked to it */
  note(step, hand) {
    const bb = step.spot?.bb || 2, net = ((hand.end?.[0] ?? 0) - (hand.start?.[0] ?? 0)) / bb;
    this.you.decisions.push({ n: this.n + 1, did: step.did, street: step.street, kind: step.kind, verdict: step.verdict, villain: step.spot?.villain ?? null, net: Math.round(net), big: !!step.ctx?.bigBet, facing: !!step.ctx?.facing });
    if (this.you.decisions.length > 60) this.you.decisions.shift();
  }

  /** the facts from earlier tonight that bear on this decision, most relevant first: [{ k, score, text }] */
  relevant(st) {
    const F = [], now = this.n + 1, y = this.you, v = st.spot?.villain, who = v ?? (st.spot?.against?.length === 1 ? st.spot.against[0] : null);
    const P = who ? this.p[who] : null, pre = st.street === 'preflop', C = st.ctx ?? {};
    const wrong = st.verdict === 'ok' || st.verdict === 'leak', loose = wrong && ['call_no_odds', 'call_loose_pre', 'call_dominated', 'limp_weak', 'raise_loose_pre', 'bluff_bad', 'sb_complete'].includes(st.kind), agg = st.did === 'bet' || st.did === 'raise', called = st.did === 'call' && C.facing, folded = st.did === 'fold';
    const add = (k, score, text) => F.push({ k, score, text });
    // what this player's big bets have turned out to be
    if (v && C.facing && !pre && P) {
      const seen = P.big.filter(x => x.cls && now - x.n <= 45), real = seen.filter(x => REAL.has(x.cls)), last = seen.at(-1);
      if (seen.length >= 2 && C.bigBet) {
        if (real.length === seen.length) add('big:' + v, 9, `You've seen what ${v} had after ${num(seen.length)} big bets tonight, most recently ${ago(now - last.n)}. ${seen.length === 2 ? 'Both were' : 'Every one was'} a strong hand. ${called ? 'That should have counted for more here.' : 'That makes folding easier.'}`);
        else if (real.length <= seen.length / 3) add('big:' + v, 9, `You've seen what ${v} had after ${num(seen.length)} big bets tonight, and ${real.length ? `only ${num(real.length)} was` : 'none of them was'} a strong hand. ${folded ? (wrong || st.close ? 'Against this player, that argues for calling more.' : 'Even so, this hand wasn\'t good enough to test them with.') : 'That supports calling.'}`);
        else add('big:' + v, 6, `${v}'s big bets have been mixed tonight: ${num(real.length)} of the ${num(seen.length)} you saw ${real.length === 1 ? 'was' : 'were'} strong.`);
      } else if (last && C.bigBet) add('big:' + v, 7, `The last time you saw ${v}'s cards after a big bet was ${ago(now - last.n)}, and it was ${WORD[last.cls]}. One hand isn't proof, but it's the best clue you had.`);
      else if (C.bigBet && P.big.length >= 3 && !seen.length) add('big:' + v, 5, `${v} has made ${num(P.big.length)} big bets tonight and you haven't seen one of those hands, so you were guessing.`);
      // someone else's bluff, still fresh in mind
      const L = this.lastBluff;
      if (L && L.name !== v && now - L.n <= 5 && called && wrong) add('otherbluff', 8.5, `${L.name} ${L.youFolded ? 'bluffed you out of a pot' : 'was shown bluffing'} ${ago(now - L.n)}. It's easy to start seeing bluffs everywhere after that, but this was ${v}, not ${L.name}.`);
      if (L && L.name === v && now - L.n <= 12) add('samebluff', 8, `${v} was caught bluffing ${ago(now - L.n)}. ${called ? 'That\'s a fair reason to look them up more often' + (wrong ? ', though not often enough to make up for the price here.' : '.') : (wrong || st.close ? 'That makes this fold harder to defend.' : 'Even so, this hand wasn\'t good enough to test them with.')}`);
      // timing and talk, only when there's evidence from this player
      const t = st.tell;
      if (t && C.bigBet) {
        const side = t.think <= 1.3 ? 'fast' : t.think >= 3.2 ? 'slow' : null, same = seen.filter(x => x.think != null && (side === 'fast' ? x.think <= 1.3 : x.think >= 3.2));
        if (side && same.length >= 2) { const r = same.filter(x => REAL.has(x.cls)).length; if (r === same.length || r === 0) add('time:' + v, 8, `${v} ${side === 'fast' ? 'bet almost instantly' : 'took a long time before betting'}. ${same.length === 2 ? 'Both times' : `All ${num(same.length)} times`} they've done that tonight and shown their cards, it was ${r ? 'a strong hand' : 'weak'}.`); }
        if (t.said) { const talk = seen.filter(x => x.said); const r = talk.filter(x => REAL.has(x.cls)).length; if (talk.length >= 1 && (r === talk.length || r === 0)) add('talk:' + v, 7, `${v} said “${t.said}” while betting. ${talk.length === 1 ? 'The other time' : `The other ${num(talk.length)} times`} they talked while making a big bet, they had ${r ? 'a strong hand' : 'very little'}.`); }
      }
    }
    // is this player steaming, or have they been taking your chips?
    if (who && P) {
      const L = P.lost.at(-1);
      if (L && now - L.n <= 6) { const k = now - L.n - 1, pl = P.played.slice(-k), c = pl.reduce((a, b) => a + b, 0); if (k >= 2 && c >= Math.max(2, k * .7)) add('steam:' + who, 7.5, `${who} lost ${bbs(L.bb)} ${ago(now - L.n)} and has played ${c === k ? `every hand` : `${num(c)} of ${num(k)} hands`} since. That looks like someone chasing a loss, so their bets mean less than usual.`); }
      const T = y.lossTo[who]; if (T && T.n >= 3 && T.bb >= 20) add('nemesis:' + who, called && wrong ? 6.5 : 4, `You've lost ${times(T.n)} to ${who} tonight, ${bbs(T.bb)} in all.${called && wrong ? ' Wanting to win one back is natural, but this hand doesn\'t know about the others.' : ''}`);
    }
    // what just happened to you
    const loss = y.lost.at(-1);
    if (loss && now - loss.n <= 4 && wrong) {
      const by = loss.to ? ` to ${loss.to}` : '', k = now - loss.n;
      if (loose) add('afterloss', 8.8, `This came ${k === 1 ? 'right' : `${num(k)} hands`} after you lost ${bbs(loss.bb)}${by}. That's when most people start playing hands they'd normally fold.`);
      else if (folded && wrong) add('afterloss', 7, `You'd lost ${bbs(loss.bb)}${by} ${ago(now - loss.n)}. Getting too careful right after a loss costs as much as chasing it.`);
    }
    const win = y.won.at(-1);
    if (win && now - win.n <= 3 && loose) add('afterwin', 5.5, `You'd won ${bbs(win.bb)} ${ago(now - win.n)}. Chips you've just won are worth as much as the ones you sat down with.`);
    if (y.idle >= 9 && (loose || (agg && !wrong))) add('idle', loose ? 7 : 5, loose ? `You'd folded ${num(y.idle)} hands in a row before this one. After a stretch like that, an ordinary hand starts to look good.` : agg ? `You'd folded ${num(y.idle)} hands in a row, so the table had every reason to believe this bet.` : `You'd folded ${num(y.idle)} hands in a row before this one.`);
    // how the table sees your bets
    const caught = y.caught.at(-1);
    if (agg && !pre && caught && now - caught <= 15) add('caught', C.strong ? 7 : 8, C.strong ? `You were caught bluffing ${ago(now - caught)}, which helps you here: people are more likely to pay off a real hand.` : `You were caught bluffing ${ago(now - caught)}. The table hasn't forgotten, so this bet gets fewer folds.`);
    // the same spot, earlier tonight
    if (!pre && (called || folded)) {
      const same = y.decisions.filter(x => x.did === st.did && x.facing && x.street !== 'preflop' && x.big === !!C.bigBet && C.bigBet);
      if (same.length >= 2) { const s = same.filter(x => x.net > 0).length;
        if (called) add('again', wrong ? 8.2 : 6, `${same.length > 5 ? `You've now called ${num(same.length + 1)} big bets after the flop tonight.` : `This is the ${['third', 'fourth', 'fifth', 'sixth'][same.length - 2]} time tonight you've called a big bet after the flop.`} You won ${s ? num(s) : 'none'} of the earlier ${num(same.length)}.`);
        else if (wrong) add('again', 7.5, `You've now folded to ${num(same.length + 1)} big bets tonight. The others will notice, and they'll bet big at you more often.`); }
    }
    return F.map(f => ({ ...f, score: f.score - (this.told[f.k] && now - this.told[f.k] < 8 ? 3.5 : 0) })).filter(f => f.score >= 4).sort((a, b) => b.score - a.score);
  }
  tell(k) { this.told[k] = this.n + 1; }
  /** pick one of several ways to say something, not repeating the last ones used */
  phrase(key, options) {
    const used = (this.phr[key] ??= []); let i = options.findIndex((_, j) => !used.includes(j));
    if (i < 0) { i = used[0]; this.phr[key] = used.slice(1); }
    this.phr[key].push(i); return options[i];
  }
  toJSON() { return { n: this.n, p: this.p, you: this.you, lastBluff: this.lastBluff, told: this.told, phr: this.phr }; }
  load(j) { if (j) Object.assign(this, j); return this; }
}
