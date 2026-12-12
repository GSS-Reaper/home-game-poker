// Session recaps ("how the night went") and the "story of the night" hand replay.
// The table records a light copy of every hand; at the end of a session we pick out the moments worth
// remembering (biggest win, the bluff, the bad beat, the hero call), say what the table now thinks of you,
// and let you replay the biggest hand step by step.
import { evaluate, category, CATEGORY, RANKS, rank, suit } from '../engine/cards.js';

const KEEP_EVENTS = 8;   // replays kept per session (the biggest pots)

export class SessionTracker {
  constructor({ mode, label, startedAt = Date.now() }) { this.mode = mode; this.label = label; this.startedAt = startedAt; this.hands = []; }
  /** called with the UI's per-hand record when a hand ends */
  add(cur, events) {
    const you = cur.you, board = cur.board || [];
    const net = (cur.end?.[0] ?? 0) - (cur.start?.[0] ?? 0);
    const pot = cur.wins.reduce((a, w) => a + w.amount, 0);
    const myActs = events.filter(e => e.type === 'action' && e.seat === 0);
    const vol = myActs.some(a => a.street === 'preflop' && (a.action === 'call' || a.action === 'raise') && a.toCallBefore > 0);
    const rec = { id: cur.id, names: cur.names, looks: cur.looks, holes: cur.holes, you, board, start: cur.start, end: cur.end, shown: cur.shown, wins: cur.wins, pot, net,
      dealt: !!you, vol, sawFlop: board.length >= 3 && !myActs.some(a => a.action === 'fold' && a.street === 'preflop'),
      showdown: !!cur.shown[0] || (cur.wins.some(w => w.seat === 0) && Object.keys(cur.shown).length > 0),
      aggrPost: myActs.some(a => a.street !== 'preflop' && (a.action === 'bet' || a.action === 'raise')),
      riverCall: myActs.some(a => a.street === 'river' && a.action === 'call'),
      allin: events.some(e => e.type === 'action' && e.allin), events };
    this.hands.push(rec);
    // keep full event lists only for the biggest pots
    const withEv = this.hands.filter(h => h.events).sort((a, b) => b.pot - a.pot);
    for (const h of withEv.slice(KEEP_EVENTS)) if (!this._pinned?.has(h)) h.events = null;
    if (this.hands.length > 600) this.hands.shift();
  }
}

const best = (cards) => cards.length >= 5 ? evaluate(cards) : -1;

/** the moments worth telling, in story order of importance */
export function pickMoments(tr) {
  const H = tr.hands, out = [];
  const used = new Set();
  const take = (kind, h, title, text) => { if (!h || used.has(h.id)) return; used.add(h.id); out.push({ kind, id: h.id, title, text, replay: !!h.events, h }); };
  const nm = (h, s) => s === 0 ? 'you' : h.names[s];
  const winner = h => h.wins[0]?.seat;
  const winCat = h => { const w = h.wins.find(x => x.cat); return w?.cat; };

  // the bluff: you won without a showdown after betting, holding nothing
  const bluffs = H.filter(h => h.net > 0 && h.aggrPost && !h.shown[0] && h.board.length >= 3 && h.you && (() => {
    const mine = category(best([...h.you, ...h.board])), boardOnly = h.board.length >= 5 ? category(best(h.board)) : 0;
    return mine === 0 || (mine === 1 && boardOnly === 1);
  })()).sort((a, b) => b.pot - a.pot);
  // bad beat: you lost a showdown you were winning before the river
  const beats = H.filter(h => h.net < 0 && h.board.length === 5 && h.you && h.shown[winner(h)]?.cards && winner(h) !== 0 && (() => {
    const w = h.shown[winner(h)].cards, turn = h.board.slice(0, 4);
    return best([...h.you, ...turn]) > best([...w, ...turn]);
  })()).sort((a, b) => a.net - b.net);
  // suckout: you won a showdown you were losing before the river
  const sucks = H.filter(h => h.net > 0 && h.board.length === 5 && h.you && Object.entries(h.shown).some(([s, x]) => +s !== 0 && x.cards && (() => {
    const turn = h.board.slice(0, 4); return best([...h.you, ...turn]) < best([...x.cards, ...turn]);
  })())).sort((a, b) => b.pot - a.pot);
  // hero call: you called the river and won the showdown with one pair or less
  const hero = H.filter(h => h.net > 0 && h.riverCall && h.you && h.board.length === 5 && category(best([...h.you, ...h.board])) <= 1).sort((a, b) => b.pot - a.pot);
  const bigWin = H.filter(h => h.net > 0).sort((a, b) => b.net - a.net)[0];
  const bigLoss = H.filter(h => h.net < 0).sort((a, b) => a.net - b.net)[0];

  if (bluffs[0]) take('bluff', bluffs[0], 'The bluff', `You bet with ${handDesc(bluffs[0])} and they folded.`);
  if (hero[0]) take('hero', hero[0], 'The call', `You called the river with ${CATEGORY[category(best([...hero[0].you, ...hero[0].board]))]} — and you were right.`);
  if (beats[0]) take('beat', beats[0], 'The one that got away', `You were ahead until the river. ${cap(nm(beats[0], winner(beats[0])))} caught up${winCat(beats[0]) ? ' with ' + winCat(beats[0]) : ''}.`);
  if (sucks[0]) take('suck', sucks[0], 'Saved by the river', `You were behind going to the river and got there${winCat(sucks[0]) ? ' with ' + winCat(sucks[0]) : ''}.`);
  if (bigWin) take('win', bigWin, 'Biggest pot you won', `${bigWin.wins.find(w => w.seat === 0)?.cat ? 'With ' + bigWin.wins.find(w => w.seat === 0).cat + '.' : 'Nobody saw your cards.'}`);
  if (bigLoss) take('loss', bigLoss, 'Biggest pot you lost', `${cap(nm(bigLoss, winner(bigLoss)) ?? 'Someone')} took it${winCat(bigLoss) ? ' with ' + winCat(bigLoss) : ''}.`);
  return out.slice(0, 4);
}

/** "story of the night": the hand worth replaying (biggest pot you played, else the biggest at the table) */
export function storyHand(tr) {
  const withEv = tr.hands.filter(h => h.events);
  const mine = withEv.filter(h => h.vol || h.net !== 0 && Math.abs(h.net) > 0).sort((a, b) => b.pot - a.pot)[0];
  return mine ?? withEv.sort((a, b) => b.pot - a.pot)[0] ?? null;
}

export function sessionStats(tr) {
  const dealt = tr.hands.filter(h => h.dealt);
  return {
    hands: dealt.length,
    played: dealt.length ? Math.round(100 * dealt.filter(h => h.vol).length / dealt.length) : 0,
    potsWon: dealt.filter(h => h.wins.some(w => w.seat === 0)).length,
    showdownsWon: dealt.filter(h => h.showdown && h.net > 0).length,
    showdowns: dealt.filter(h => h.showdown).length,
    minutes: Math.max(1, Math.round((Date.now() - tr.startedAt) / 60000)),
  };
}

function handDesc(h) {
  const r = h.you.map(c => RANKS[rank(c)]); const suited = suit(h.you[0]) === suit(h.you[1]);
  const hi = r.sort((a, b) => RANKS.indexOf(b) - RANKS.indexOf(a));
  return `${hi[0] === 'T' ? '10' : hi[0]}-${hi[1] === 'T' ? '10' : hi[1]}${suited ? ' suited' : ''}`;
}
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

// ---------------------------------------------------------------- replay
/** Steps of a hand for the replay, skipping preflop folds by people who never got involved. */
export function replaySteps(h, fmt) {
  const ev = h.events; const steps = [];
  const nm = s => s === 0 ? 'You' : h.names[s];
  const involved = new Set([0]);
  for (const e of ev) if (e.type === 'action' && e.action !== 'fold') involved.add(e.seat);
  for (const s of Object.keys(h.shown)) involved.add(+s);
  for (const w of h.wins) involved.add(w.seat);
  if (!h.you) involved.delete(0);
  const start = ev.find(e => e.type === 'hand_start');
  const dealt = [...involved].filter(s => s !== 0 && h.holes?.[s]).map(s => `${h.names[s]} ${cardsTxt(h.holes[s])}`).join(', ');
  steps.push({ cap: `Blinds ${fmt(start?.sb ?? 0)}/${fmt(start?.bb ?? 0)}. ${h.you ? 'You have ' + cardsTxt(h.you) : ''}${dealt ? (h.you ? '; ' : '') + dealt : ''}.`, board: 0, pot: ev.filter(e => e.type === 'blind').reduce((a, e) => a + e.amount, 0), act: {} });
  let board = 0, pot = steps[0].pot; const act = {}; const shown = {};
  for (const e of ev) {
    if (e.type === 'action') {
      pot = e.pot;
      if (e.action === 'fold' && !involved.has(e.seat)) continue;
      const verb = { fold: 'folds', check: 'checks', call: `calls ${fmt(e.amount)}`, bet: `bets ${fmt(e.to)}`, raise: `raises to ${fmt(e.to)}` }[e.action] + (e.allin ? ' — all-in' : '');
      act[e.seat] = e.allin ? 'All-in' : e.action === 'fold' ? 'Fold' : e.action[0].toUpperCase() + e.action.slice(1);
      steps.push({ cap: `${nm(e.seat)} ${verb}.${e.chat ? ` “${e.chat}”` : ''}`, board, pot, act: { ...act }, shown: { ...shown }, focus: e.seat, folded: e.action === 'fold' ? e.seat : null });
    } else if (e.type === 'board') {
      board = e.board.length; pot = e.pot; for (const k of Object.keys(act)) if (act[k] !== 'Fold' && act[k] !== 'All-in') delete act[k];
      const name = board === 3 ? 'The flop' : board === 4 ? 'The turn' : 'The river';
      steps.push({ cap: `${name}: ${cardsTxt(e.board.slice(board === 3 ? 0 : board - 1))}.`, board, pot, act: { ...act }, shown: { ...shown }, street: true });
    } else if (e.type === 'reveal' || e.type === 'showdown' || e.type === 'show') {
      shown[e.seat] = e.cards;
      steps.push({ cap: `${nm(e.seat)} ${e.seat === 0 ? 'show' : 'shows'} ${cardsTxt(e.cards)}${e.category ? ' — ' + e.category : ''}.`, board, pot, act: { ...act }, shown: { ...shown }, focus: e.seat });
    } else if (e.type === 'win') {
      steps.push({ cap: `${nm(e.seat)} ${e.seat === 0 ? 'win' : 'wins'} ${fmt(e.amount)}${e.put > 0 && e.amount > e.put ? ` (${fmt(e.amount - e.put)} more than ${e.seat === 0 ? 'you' : 'they'} put in)` : ''}${e.category ? ' with ' + e.category : ''}.`, board, pot, act: { ...act }, shown: { ...shown }, winner: e.seat, final: true });
    }
  }
  return { steps, seats: [...involved].sort((a, b) => (a === 0 ? -1 : b === 0 ? 1 : a - b)) };
}

export function cardsTxt(cs) { return cs.map(c => { const r = RANKS[rank(c)]; return (r === 'T' ? '10' : r) + '♣♦♥♠'[suit(c)]; }).join(' '); }
