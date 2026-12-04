// Are tells real but unreliable? For each player: when they bet BIG, how often are they strong?
// When they bet SMALL, how often weak? Snap vs tank decisions? Target (research): 55–80% for the
// player's own tell, not 100%, and different players have different tells.
import { Table } from '../engine/table.js';
import { RNG } from '../engine/cards.js';
import { defaultRoster } from '../ap/cast.js';
import { AP } from '../ap/player.js';
const rng = new RNG(+(process.argv[2] || 2)); const roster = defaultRoster(9);
const aps = roster.map(c => new AP(c, { rng: new RNG(rng.int(1e9)) }));
const S = {};
const get = n => (S[n] ??= { big: [0, 0], small: [0, 0], snapBet: [0, 0], tankBet: [0, 0], allBets: [0, 0], chat: [0, 0], quietBet: [0, 0] });
let hands = 0;
while (hands < 6000) {
  const seats = rng.sample(aps, 6); seats.forEach(a => a.startSession());
  const t = new Table(seats, { rng: new RNG(rng.int(1e9)), startingStack: 200 });
  for (const a of seats) { const d0 = a.decide.bind(a); a.decide = v => { const d = d0(v);
    if (v.street !== 'preflop' && d.kind === 'raise' && v.toCall === 0) {
      const ratio = (d.to - v.myStreetBet) / Math.max(1, v.pot); const strong = d.trueE > .62 ? 1 : 0; const st = get(a.name);
      st.allBets[0]++; st.allBets[1] += strong;
      if (ratio >= .8) { st.big[0]++; st.big[1] += strong; }
      if (ratio <= .45) { st.small[0]++; st.small[1] += 1 - strong; }
      if (d.think < 1.2) { st.snapBet[0]++; st.snapBet[1] += 1 - strong; }
      if (d.think > 3.5) { st.tankBet[0]++; st.tankBet[1] += strong; }
      if (d.line) { st.chat[0]++; st.chat[1] += strong; } else { st.quietBet[0]++; st.quietBet[1] += strong; }
    } return d; }; }
  for (let k = 0; k < 150; k++) { for (let i = 0; i < 6; i++) if (t.stacks[i] < 100 || t.stacks[i] > 600) t.stacks[i] = 200; t.playHandSync(); hands++; }
  seats.forEach(a => a.endSession());
}
const f = ([n, k]) => n < 15 ? '   -   ' : `${String(Math.round(100 * k / n)).padStart(3)}% n${String(n).padEnd(3)}`;
console.log('name     type              base(strong) | big→strong  small→weak  snap→weak  tank→strong | talk→strong');
for (const a of aps) { const s = S[a.name]; if (!s) continue;
  console.log(`${a.name.padEnd(8)} ${a.char.archLabel.padEnd(17)} ${f(s.allBets)} | ${f(s.big)} ${f(s.small)} ${f(s.snapBet)} ${f(s.tankBet)} | ${f(s.chat)}  [${a.char.timingHabit}]`); }
