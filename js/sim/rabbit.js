// Checks what people say around rabbit hunts: every line can be filled in, stays short, is true of the cards, and
// doesn't repeat. Usage: node js/sim/rabbit.js [hunts]     (SHOW=30 prints some)
import { RNG, rank, suit, evaluate, category } from '../engine/cards.js';
import { defaultRoster } from '../ap/cast.js';
import { AP } from '../ap/player.js';
import { Director } from '../ap/expression.js';
import { LINES, fillLine } from '../ap/talk.js';
import { ALIENS } from '../app/aliens.js';
import { talkKind, rabbitFacts, rabbitAsk, rabbitReact, rabbitBystander } from '../app/rabbit.js';
const N = +(process.argv[2] ?? 3000), rng = new RNG(7), bad = [];
const TAGS = new Set('one two five ace low paired suited paid free toyou tofoe again hitsagain missagain pairagain ohit opair omiss'.split(' '));
const VARS = new Set('card acard who foe suit fee n times same'.split(' ')), NEEDS = { foe: 'tofoe', fee: 'paid', suit: 'suited' };
const names = new Set([...defaultRoster(5).map(c => c.name), ...ALIENS.map(a => a.name)]);
const voices = new Set('warm gruff nerdy friendly nervous showman quiet cocky oldtimer cool alien any'.split(' '));
let count = 0; const seen = new Map();
for (const [id, who] of Object.entries(LINES)) for (const [w, ls] of Object.entries(who)) for (const l of ls) {
  if (seen.has(l.t)) { if ((/^rab/.test(id) || /^rab/.test(seen.get(l.t))) && l.t.split(' ').length > 3) bad.push(`said in two places: ${l.t}`); } else seen.set(l.t, id);
  if (!/^rab/.test(id)) continue; count++;
  if (!voices.has(w) && !names.has(w)) bad.push(`nobody is called ${w}`);
  for (const t of l.tags ?? []) if (!TAGS.has(t)) bad.push(`unknown tag ${t}: ${l.t}`);
  for (const [, k0] of l.t.matchAll(/\{(\w+)\}/g)) { const k = k0[0].toLowerCase() + k0.slice(1); if (!VARS.has(k)) bad.push(`unknown {${k}}`);
    if (NEEDS[k] && !(l.tags ?? []).includes(NEEDS[k]) && !/scoff|thanks/.test(id)) bad.push(`{${k}} without <${NEEDS[k]}>: ${l.t}`); }
  if (/\b(he|she|his|her|him)\b/i.test(l.t) && !/\ba man/i.test(l.t)) bad.push(`he/she: ${l.t}`);
  if (!/scoff|thanks/.test(id) && /\b(I'll pay|I paid|paid for|paying)\b/i.test(l.t) && !(l.tags ?? []).includes('paid')) bad.push(`says it cost money, but it may be free: ${l.t}`);
  const long = fillLine(l.t, { card: 'queen', acard: 'an eight', who: 'Keisha', foe: 'Keisha', suit: 'diamonds', fee: '$1,200', n: 'three', times: 'three times', same: 'three times' });
  if (long.length > 78) bad.push(`${long.length} letters: ${long}`);
}
console.log(`${count} lines`);
const R = defaultRoster(5); let d = null, aps = null, said = [];
const show = +(process.env.SHOW ?? 0), mk = () => {
  const heard = d?.heard_ ?? []; d = new Director('quiet'); for (const k of heard) d.markHeard(k); d.fmt = c => `$${(c / 100).toFixed(2)}`; d.cash = true;
  const pickd = rng.sample(R, 5); aps = pickd.map(c => new AP(c, { rng: new RNG(rng.int(1e9)), director: d, humanName: 'Sam' })); };
let silent = 0; const kinds = {};
for (let i = 0; i < N; i++) {
  if (i % 6 === 0) mk();
  const n = [1, 1, 2, 2, 5][rng.int(5)], c = rng.shuffle([...Array(52).keys()]), hole = c.slice(0, 2), board = c.slice(2, 7 - n), cards = c.slice(7 - n, 7);
  const mine = rng.chance(.4), seat = mine ? 0 : 1 + rng.int(5), fee = rng.chance(.8) ? 20 : 0, won = mine && rng.chance(.3);
  const w = won ? 0 : [0, 1, 2, 3, 4, 5].filter(s => s !== seat)[rng.int(5)], nameOf = s => (s ? aps[s - 1].name : 'Sam');
  const out = [], put = (who, t) => { if (!t) { silent++; return; } out.push(`${who}: ${t}`); said.push(t); if (/[{}\u0000]|undefined|null/.test(t)) bad.push(`broken: ${t}`); };
  if (!mine) put(aps[seat - 1].name, rabbitAsk(aps[seat - 1], { table: d.table, cards, fee, fmt: d.fmt }));
  const kind = talkKind(hole, board, [...board, ...cards]); kinds[kind] = (kinds[kind] ?? 0) + 1;
  const facts = rabbitFacts({ table: d.table, payer: nameOf(seat), kind, board, cards, fee, fmt: d.fmt, winner: nameOf(w), winnerIsYou: w === 0 });
  const full = [...board, ...cards], last = cards.at(-1);          // independent look at the same facts
  if (facts.tags.suited !== [0, 1, 2, 3].some(s => full.filter(x => suit(x) === s).length >= 3 && cards.some(x => suit(x) === s))) bad.push('suited');
  if (kind === 'hit' && category(evaluate([...hole, ...full])) <= category(evaluate(full))) bad.push('hit');
  if (!mine) put(aps[seat - 1].name, rabbitReact(aps[seat - 1], kind, facts));
  const by = mine || rng.chance(.5) ? rabbitBystander(aps, seat, facts, { kind, won, rng: () => rng.next() }) : null;
  if (by) { if (by.seat === seat) bad.push('commented on their own hunt'); put(aps[by.seat - 1].name, by.text); } else if (mine) bad.push('nobody spoke about your hunt');
  if (i < show) console.log(`[${mine ? (won ? 'you won' : 'you') : nameOf(seat)} · ${kind} · ${n} card${n > 1 ? 's' : ''}]  ${out.join('   /   ')}`);
}
const gaps = [], at = new Map(); said.forEach((t, i) => { if (at.has(t)) gaps.push(i - at.get(t)); at.set(t, i); });
gaps.sort((a, b) => a - b); const first = said.slice(0, 200);
console.log(`${said.length} remarks, ${at.size} different; ${new Set(first).size} different in the first ${first.length}; repeats came back after ${gaps[0]} remarks at the soonest, ${gaps[gaps.length >> 1]} typically`, kinds, `asks with nothing to say: ${silent}`);
console.log(bad.length ? `PROBLEMS ${bad.length}:\n${[...new Set(bad)].slice(0, 40).join('\n')}` : 'no problems');
process.exitCode = bad.length ? 1 : 0;
