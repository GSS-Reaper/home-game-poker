// Calibration of the playing styles (v2.30): several players of every style at mixed 6-handed tables,
// long sessions (so night-arc styles show), stats pooled per style.
//   node js/sim/styles.js [hands=60000] [perStyle=3] [seed=1]
import { Table } from '../engine/table.js';
import { RNG } from '../engine/cards.js';
import { makeCharacter, STYLES, FAMILIES } from '../ap/cast.js';
import { AP } from '../ap/player.js';
import { Director } from '../ap/expression.js';

const N = +(process.argv[2] || 60000), PER = +(process.argv[3] || 3), seed = +(process.argv[4] || 1);
const rng = new RNG(seed);
const director = new Director();
const all = [];
let k = 0;
// NOQUIRK=1: style only (no personal quirks); CONTROL=1: the nine plain families instead of styles
const KEYS = process.env.KEYS ? process.env.KEYS.split(',') : process.env.CONTROL ? Object.keys(FAMILIES) : Object.keys(STYLES);
for (const st of KEYS) for (let i = 0; i < PER; i++) {
  const c = makeCharacter({ name: `${st}#${i}`, arch: st, quirks: process.env.NOQUIRK || process.env.CONTROL ? [] : undefined }, 1000 + k++);
  all.push(new AP(c, { rng: new RNG(rng.int(1e9)), director, humanName: 'Nobody' }));
}
const S = {}; const g = st => (S[st] ??= { hands: 0, vpip: 0, pfr: 0, bets: 0, calls: 0, sawFlop: 0, wtsd: 0, net: 0, allin: 0,
  faceBet: 0, foldBet: 0, cbetOpp: 0, cbet: 0, limp: 0, tbOpp: 0, tb: 0, stealOpp: 0, steal: 0, bbOpp: 0, bbDef: 0,
  early: 0, earlyV: 0, late: 0, lateV: 0, down: 0, downV: 0, up: 0, upV: 0, rivBetOpp: 0, rivBet: 0, bigBets: 0, betSizes: [] });
const styleOf = name => name.split('#')[0];

let handsInSession = {};
const listener = (table) => {
  let names, cur;
  return ev => {
    if (ev.type === 'hand_start') {
      director.newHand(ev.hand); names = ev.names;
      cur = { vol: new Set(), pfr: new Set(), raises: 0, firstIn: true, pfRaiser: null, cbetDone: false, folded: new Set(), sd: new Set(), bb: ev.bbSeat, button: ev.button, n: Object.keys(names).length, allin: new Set(), stacks: ev.stacks };
      for (const [s, n] of Object.entries(names)) if (ev.stacks[s] > 0) {
        const o = g(styleOf(n)); o.hands++;
        const ap = table.players[s], h = ap.affect.handsThisSession, net = ap.affect.sessionNet;
        cur[s] = { st: o, h, net };
      }
    } else if (ev.type === 'action') {
      const me = cur[ev.seat]; if (!me) return; const o = me.st;
      if (ev.street === 'preflop') {
        // steal chance: first in from the last two seats before the blinds (button or the seat before it)
        const seatsToBtn = (cur.button - ev.seat + 60) % 6;
        if (cur.firstIn && seatsToBtn <= 1 && ev.seat !== cur.bb) { o.stealOpp++; if (ev.action === 'raise') o.steal++; }
        if (cur.raises === 1 && !cur.vol.has(ev.seat)) { o.tbOpp++; if (ev.action === 'raise') o.tb++; }
        if (cur.raises === 1 && ev.seat === cur.bb && !cur.vol.has(ev.seat)) { o.bbOpp++; if (ev.action !== 'fold') o.bbDef++; }
        if (ev.action === 'call' || ev.action === 'raise') { if (!cur.vol.has(ev.seat) && ev.action === 'call' && !cur.raises) o.limp++; cur.vol.add(ev.seat); cur.firstIn = false; }
        if (ev.action === 'raise') { cur.pfr.add(ev.seat); cur.raises++; cur.pfRaiser = ev.seat; }
      } else {
        if (ev.action === 'bet' || ev.action === 'raise') { o.bets++; if (ev.amount && ev.potBefore) { const r = ev.amount / ev.potBefore; o.betSizes.push(r); if (r >= 1) o.bigBets++; } }
        if (ev.action === 'call') o.calls++;
        if (ev.toCallBefore > 0) { o.faceBet++; if (ev.action === 'fold') o.foldBet++; }
        if (ev.street === 'river' && ev.toCallBefore === 0) { o.rivBetOpp++; if (ev.action === 'bet') o.rivBet++; }
        if (ev.street === 'flop' && ev.seat === cur.pfRaiser && !cur.cbetDone) { cur.cbetDone = true; if (ev.toCallBefore === 0) { o.cbetOpp++; if (ev.action === 'bet') o.cbet++; } }
      }
      if (ev.action === 'fold') cur.folded.add(ev.seat);
      if (ev.allin) cur.allin.add(ev.seat);
    } else if (ev.type === 'board' && ev.street === 'flop') {
      for (const s of Object.keys(names)) if (!cur.folded.has(+s) && cur[s]) cur[s].st.sawFlop++;
    } else if (ev.type === 'showdown') cur.sd.add(ev.seat);
    else if (ev.type === 'hand_end') {
      for (const s of Object.keys(names)) {
        const me = cur[s]; if (!me) continue; const o = me.st, v = cur.vol.has(+s) ? 1 : 0;
        o.vpip += v; o.pfr += cur.pfr.has(+s) ? 1 : 0; o.wtsd += cur.sd.has(+s) ? 1 : 0; o.allin += cur.allin.has(+s) ? 1 : 0;
        o.net += (ev.net[s] ?? 0) / 2;
        if (me.h < 30) { o.early++; o.earlyV += v; } else if (me.h >= 100) { o.late++; o.lateV += v; }
        if (me.net < -60) { o.down++; o.downV += v; } else if (me.net > 60) { o.up++; o.upV += v; }
      }
    }
  };
};

const t0 = Date.now(); let hands = 0;
while (hands < N) {
  const seats = rng.sample(all, 6);
  seats.forEach(a => a.startSession(24));
  const table = new Table(seats, { rng: new RNG(rng.int(1e9)), startingStack: 200, sb: 1, bb: 2, firstHandId: hands, listeners: [] });
  table.listeners = [listener(table)];
  for (let i = 0; i < 160 && hands < N; i++) {
    for (let j = 0; j < 6; j++) if (table.stacks[j] < 60 || table.stacks[j] > 800) table.stacks[j] = 200;
    table.playHandSync(); hands++;
  }
  seats.forEach(a => a.endSession());
}
const dt = (Date.now() - t0) / 1000;
const pc = (a, b) => b >= 20 ? (100 * a / b).toFixed(0).padStart(4) : '   -';
const out = [];
console.log(`${hands} hands in ${dt.toFixed(0)}s`);
console.log('style         family     VPIP PFR  AF   3bet stl  BBd  FtB  cbet limp WTSD rivB big% allin early late  down  up   bb/100');
for (const st of KEYS) {
  const o = S[st]; if (!o) continue;
  const row = { st, fam: STYLES[st]?.family ?? st, vpip: o.vpip / o.hands, pfr: o.pfr / o.hands, af: o.bets / Math.max(1, o.calls), tb: o.tb / Math.max(1, o.tbOpp),
    steal: o.steal / Math.max(1, o.stealOpp), bbd: o.bbDef / Math.max(1, o.bbOpp), ftb: o.foldBet / Math.max(1, o.faceBet), cbet: o.cbet / Math.max(1, o.cbetOpp),
    limp: o.limp / o.hands, wtsd: o.wtsd / Math.max(1, o.sawFlop), early: o.earlyV / Math.max(1, o.early), late: o.lateV / Math.max(1, o.late),
    down: o.downV / Math.max(1, o.down), up: o.upV / Math.max(1, o.up), bb100: 100 * o.net / o.hands };
  out.push(row);
  console.log(`${st.padEnd(13)} ${row.fam.padEnd(9)} ${pc(o.vpip, o.hands)} ${pc(o.pfr, o.hands)} ${row.af.toFixed(1).padStart(4)} ${pc(o.tb, o.tbOpp)} ${pc(o.steal, o.stealOpp)} ${pc(o.bbDef, o.bbOpp)} ${pc(o.foldBet, o.faceBet)} ${pc(o.cbet, o.cbetOpp)} ${pc(o.limp, o.hands)} ${pc(o.wtsd, o.sawFlop)} ${pc(o.rivBet, o.rivBetOpp)} ${pc(o.bigBets, o.bets)} ${pc(o.allin, o.hands)} ${pc(o.earlyV, o.early)} ${pc(o.lateV, o.late)} ${pc(o.downV, o.down)} ${pc(o.upV, o.up)} ${row.bb100.toFixed(0).padStart(6)}`);
}
if (process.env.JSON) (await import('fs')).writeFileSync(process.env.JSON, JSON.stringify(out, null, 1));
