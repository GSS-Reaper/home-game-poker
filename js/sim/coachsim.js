// Coach validation: put an AP of a known style in seat 0 (where "you" sit) and check that the coach's
// career model diagnoses that style. Usage: node js/sim/coachsim.js [arch] [hands] [seed]
//   arch: station | lagfish | weaktight | omc | grinder | weekend | gambler | social | thinker
import { Table } from '../engine/table.js';
import { RNG } from '../engine/cards.js';
import { defaultRoster, makeCharacter, ARCHETYPES } from '../ap/cast.js';
import { AP } from '../ap/player.js';
import { Director } from '../ap/expression.js';
import { CoachTracker, reviewHand } from '../app/coach.js';
import { YouModel, TOPICS } from '../app/coachmodel.js';

const arch = process.argv[2] || 'station', N = +(process.argv[3] || 1500), seed = +(process.argv[4] || 3);
const rng = new RNG(seed);
const director = new Director();
const roster = defaultRoster(seed);
const hero = new AP(makeCharacter({ name: 'Hero', arch, sex: 'm' }, seed * 7 + 1), { rng: new RNG(seed + 11), director, humanName: 'Hero' });
const others = roster.map(c => new AP(c, { rng: new RNG(rng.int(1e9)), director, humanName: 'Hero' }));
const state = {}; const model = new YouModel(state);
const lines = []; let hands = 0, sess = 0, t0 = Date.now(), reviews = 0, steps = 0;
while (hands < N) {
  const seats = [hero, ...rng.sample(others, 5)];
  seats.forEach(a => a.startSession(24));
  const tracker = new CoachTracker();
  model.startSession({ mode: 'cash', sid: 'S' + sess++ });
  let cur = null;
  const table = new Table(seats, { rng: new RNG(rng.int(1e9)), startingStack: 200, sb: 1, bb: 2, firstHandId: hands,
    listeners: [ev => {
      const { history, view, ...light } = ev;
      if (ev.type === 'hand_start') cur = { id: ev.hand, events: [light], names: { ...ev.names }, you: null, shown: {}, wins: [], board: [], start: ev.stacks.slice() };
      else if (cur) cur.events.push(light);
      if (!cur) return;
      if (ev.type === 'showdown') cur.shown[ev.seat] = { cards: ev.cards, cat: ev.category };
      if (ev.type === 'show') cur.shown[ev.seat] = { cards: ev.cards, cat: 'shown' };
      if (ev.type === 'win') cur.wins.push({ seat: ev.seat, amount: ev.amount, cat: ev.category });
      if (ev.type === 'hand_end') {
        cur.you = table.hole[0]?.slice(); cur.board = table.board.slice(); cur.end = ev.stacks.slice();
        // tournament flavour for half the sessions: six players, two paid
        if (sess % 2) cur.ctx = { mode: 'tourney', prizes: [4, 2], toNext: 3 };
        const r = cur.you ? reviewHand(cur, tracker) : null;
        tracker.add(cur);
        if (r?.moment) tracker.night.note(r.steps[r.moment.i], cur);
        if (process.env.MOMENT && r?.moment && (!r.moment.small || process.env.MOMENT === 'all') && (!process.env.BAD || r.steps[r.moment.i].verdict === process.env.BAD)) console.log(`\n#${hands} ${r.moment.title} — ${r.moment.label}\n` + r.moment.paras.map(x => `  (${x.k}) ${x.text}`).join('\n') + (r.moment.next ? `\n  NEXT: ${r.moment.next}` : ''));
        if (r) { reviews++; steps += r.steps.length; }
        model.addHand(cur, r, { handNo: k + 1, think: [] });
        if (process.env.LINES && r && hands > 300) { for (const st of r.steps) if (st.history) lines.push(st.history); for (const x of r.personal ?? []) lines.push('* ' + x); }
        if (process.env.SIZES && r) for (const st of r.steps) if (st.sizing && Math.random() < .03) console.log('\n['+st.verb+' | '+st.title+' | '+st.sizing.label+']\n'+st.sizing.text);
        if (process.env.PUSH && r) for (const st of r.steps) if (st.push && Math.random() < .02) console.log('\n['+st.verb+' | '+st.title+' | '+st.push.label+' | diff '+st.push.diffBB+']\n'+st.push.text+'\nPATTERN: '+(st.pattern??''));
        if (process.env.LINE && r) for (const st of r.steps) if (st.line && Math.random() < .04) console.log('\n['+st.verb+' | '+st.title+' | '+st.line.label+' | fits '+st.line.fits+']\n'+st.line.text);
        if (process.env.OPP && r) for (const st of r.steps) if (st.opp) console.log('\n['+st.verb+' | '+st.title+' | '+st.opp.label+' | fits '+st.opp.fits+']\n'+st.opp.text);
        cur = null;
      }
    }] });
  var k = 0;
  for (k = 0; k < 120 && hands < N; k++) {
    for (let i = 0; i < 6; i++) if (table.stacks[i] < 100 || table.stacks[i] > 600) table.stacks[i] = 200;
    table.playHandSync(); hands++;
  }
  seats.forEach(a => a.endSession());
  model.endSession();
}
const dt = (Date.now() - t0) / 1000;
console.log(`${ARCHETYPES[arch].label} in your seat: ${hands} hands, ${steps} decisions reviewed in ${dt.toFixed(1)}s (${(1000 * dt / Math.max(1, hands)).toFixed(1)} ms/hand)`);
const st = model.style(); if (st) console.log(`Style: ${st.name} (${(100 * st.vpip).toFixed(0)}% / ${(100 * st.pfr).toFixed(0)}%) — ${st.gloss}`);
console.log('\nNumbers:'); for (const x of model.numbers()) console.log(`  ${x.label.padEnd(48)} ${x.ratio ? x.value.toFixed(2) : (100 * x.value).toFixed(0) + '%'}  (${x.n})  solid ${x.ratio ? x.lo + '–' + x.hi : 100 * x.lo + '–' + 100 * x.hi + '%'}  → ${x.judge}`);
console.log('\nLeaks (ranked):'); for (const l of model.leaks()) console.log(`  ${l.title.padEnd(34)} err ${(100 * l.err).toFixed(0)}%  ${l.nErr}/${l.n}  ~${l.cost} BB total, ${l.per100} BB/100  score ${l.score.toFixed(2)} trend ${l.trend.toFixed(2)}`);
console.log('\nStrengths:'); for (const s of model.strengths()) console.log(`  ${s.text} (${s.right}/${s.of})`);
console.log('\nAll topics:'); for (const [t, r] of Object.entries(model.d.topics)) console.log(`  ${t.padEnd(15)} opp ${String(r.n).padStart(4)} err ${String(r.nErr).padStart(3)} shrunk ${(100 * model.shrunk(t)).toFixed(0)}%  cost ${r.cost.toFixed(0)}`);
const tl = model.tilt(); console.log('\nTilt:', tl ? JSON.stringify({ w: tl.windows, after: tl.afterVpip.toFixed(2), base: tl.baseVpip.toFixed(2), errA: tl.afterErr?.toFixed(2), errB: tl.baseErr?.toFixed(2) }) : 'not enough');
console.log('Late session:', JSON.stringify(model.lateSession()));
console.log('Practice spots:', model.d.spots.length, 'due now:', model.dueSpots(Date.now() + 864e5).length, 'kinds:', JSON.stringify(model.d.spots.reduce((a, s) => (a[s.topic] = (a[s.topic] ?? 0) + 1, a), {})));
console.log('\nTable reads of you:'); for (const r of model.tableReads(others, 'Hero')) console.log(`  ${r.read} (${r.who.length}: ${r.who.slice(0, 4).join(', ')}) → ${r.verdict ?? 'n/a'}${r.fact ? ' — ' + r.fact : ''}`);
console.log('\nState size:', (JSON.stringify(state).length / 1024).toFixed(0), 'KB');
// a few personal lines, to read for tone
const set = model.practiceSet(6); console.log('\nPractice set:', set.map(s => `${s.topic}:${s.answer}`).join(', '));
const sumPer100 = Object.values(model.d.topics).reduce((a, r) => a + r.cost, 0) / hands * 100;
console.log(`\nActual result: ${(100 * model.d.stats.netBB / hands).toFixed(1)} BB/100; coach's summed mistake cost: ${sumPer100.toFixed(1)} BB/100`);
if (process.env.LINES) { const seen = new Set(); for (const l of lines) { const k = l.slice(0, 40); if (!seen.has(k)) { seen.add(k); console.log('  » ' + l); } } }
if (process.env.DUMP) { const fs = await import('node:fs'); fs.writeFileSync(process.env.DUMP, JSON.stringify(state.coach)); console.log('dumped to', process.env.DUMP); }

// ---- round 6 features: self-ratings, practice with confidence, twins, disputes, bandwidth
{
  const set = model.practiceSet(6);
  console.log(`\nPractice set: ${set.length} spots, ${set.filter(x => x.twinOf).length} twin(s): ${set.map(x => (x.twinOf ? '↔' : '') + x.topic + ':' + x.answer).join(', ')}`);
  let now = Date.now();
  for (let day = 0; day < 30; day++) {
    now += 864e5;
    for (const x of model.practiceSet(6, null, now)) {
      const p = .55 + .1 * Math.min(4, x.seen);                       // a learner who gets better with reviews
      const right = Math.random() < p, choice = right ? x.answer : x.spot.opts.find(a => a !== x.answer && !(a === 'bet' && x.answer === 'raise'));
      model.grade(x.id, choice, Math.random() < (right ? .7 : .4), now);
    }
  }
  const S = model.d.spots;
  console.log(`After 30 simulated days of practice: ${S.length} spots, mean strength ${(S.reduce((a, x) => a + x.stab, 0) / S.length).toFixed(1)} days, mastered (≥16d) ${S.filter(x => x.stab >= 16).length}, recent accuracy ${(100 * model.d.prac.reduce((a, b) => a + b, 0) / model.d.prac.length).toFixed(0)}%`);
  console.log('Calibration:', JSON.stringify(model.calibration()));
  const dec = model.d.decisions.filter(x => x.topic && !x.disputed).at(-1);
  if (dec) { const before = model.d.topics[dec.topic].nErr; model.dispute(dec.id); console.log(`Dispute ${dec.topic}: nErr ${before} → ${model.d.topics[dec.topic].nErr}; spot left: ${model.d.spots.some(x => x.id === dec.id)}`); }
  console.log('Phase:', model.phase, 'detail:', model.d.prefs.detail, 'tilt plan:', JSON.stringify(model.d.tiltPlan));
}
