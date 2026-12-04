import { Table } from '../engine/table.js';
import { RNG } from '../engine/cards.js';
import { defaultRoster, makeCharacter } from '../ap/cast.js';
import { AP } from '../ap/player.js';
import { Director } from '../ap/expression.js';
import { Stats } from './stats.js';

const N = +(process.argv[2] || 3000), seed = +(process.argv[3] || 1);
const rng = new RNG(seed);
const roster = defaultRoster(seed);
const stats = new Stats();
const director = new Director();
let chats = 0, chatLines = [];
// flop participation counter
let flopPlayers = 0, flops = 0, inHandAtFlop = null;
const all = roster.map(c => new AP(c, { rng: new RNG(rng.int(1e9)), director, humanName: 'Nobody' }));
const t0 = Date.now(); let hands = 0;
for (let block = 0; hands < N; block++) {
  const seats = rng.sample(all, 6);
  seats.forEach(a => a.startSession(24));
  const table = new Table(seats, { rng: new RNG(rng.int(1e9)), startingStack: 200, sb: 1, bb: 2,
    listeners: [stats.listener(), ev => {
      if (ev.type === 'hand_start') { director.newHand(ev.hand); inHandAtFlop = new Set(Object.keys(ev.stacks).filter(s => ev.stacks[s] > 0).map(Number)); }
      if (ev.type === 'action' && ev.action === 'fold') inHandAtFlop.delete(ev.seat);
      if (ev.type === 'board' && ev.street === 'flop') { flops++; flopPlayers += inHandAtFlop.size; }
      if (ev.chat) { chats++; if (chatLines.length < 25) chatLines.push(`${table.names[ev.seat]}: ${ev.chat}`); }
    }], firstHandId: hands });
  for (let k = 0; k < 150 && hands < N; k++) {
    // rebuy busted players (friendly cash game)
    for (let i = 0; i < 6; i++) if (table.stacks[i] < 100 || table.stacks[i] > 600) table.stacks[i] = 200;
    table.playHandSync(); hands++;
  }
  seats.forEach(a => a.endSession());
}
const dt = (Date.now() - t0) / 1000;
console.log(`${hands} hands in ${dt.toFixed(1)}s (${(hands / dt).toFixed(0)} hands/s)`);
console.log(`flops seen ${(100 * flops / hands).toFixed(0)}%, players per flop ${(flopPlayers / flops).toFixed(2)}, hands with all-in ${(100 * stats.allins / hands).toFixed(1)}%, showdown ${(100 * stats.showdowns / hands).toFixed(0)}%, chat lines/hand ${(chats / hands).toFixed(2)}`);
const pct = (a, b) => b ? (100 * a / b).toFixed(0).padStart(3) : '  -';
console.log('name     type              skill VPIP PFR  AF  WTSD W$SD FtB cbet limp  bb/100 allin%');
for (const a of all) {
  const s = stats.get(a.name); if (!s.hands) continue;
  console.log(`${a.name.padEnd(8)} ${a.char.archLabel.padEnd(17)} ${a.skill.toFixed(2)} ${pct(s.vpip, s.hands)}  ${pct(s.pfr, s.hands)}  ${(s.bets / Math.max(1, s.calls)).toFixed(1).padStart(4)} ${pct(s.wtsd, s.sawFlop)}  ${pct(s.wsd, s.wtsd)}  ${pct(s.foldBet, s.faceBet)}  ${pct(s.cbet, s.cbetOpp)}  ${pct(s.limp, s.hands)}  ${(100 * s.net / s.hands).toFixed(1).padStart(6)} ${(100 * s.allin / s.hands).toFixed(1)}`);
}
console.log('\nsample chat:'); chatLines.forEach(l => console.log('  ' + l));
const a = all[0]; console.log('\nlearned by', a.name, JSON.stringify(a.learnLog.slice(-5)));
console.log('opinion', all[1].name, 'of', all[2].name, JSON.stringify(all[1].opinionOf(all[2].name)));
