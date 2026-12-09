// The coach's screens: the Coach tab (an open model of your game), choosing a focus, practice from your own hands,
// and the coach's lines added to hand reviews and session recaps. Research round 5, rules 172–205.
import { TOPICS, normAction } from './coachmodel.js';
import { RANKS, rank, suit } from '../engine/cards.js';

export function makeCoachUI({ $, esc, modal, toast, cardHTML, game, model, getAPs, onChange }) {
  const pct = x => Math.round(100 * x) + '%';
  const bbTxt = (x, bb) => { const v = x / bb; return (v >= 10 ? Math.round(v) : +v.toFixed(1)) + ' BB'; };
  const cards = cs => (cs || []).map(c => cardHTML(c)).join('');
  const cardTxt = c => (RANKS[rank(c)] === 'T' ? '10' : RANKS[rank(c)]) + '♣♦♥♠'[suit(c)];
  const ACT = { fold: 'Fold', call: 'Call', raise: 'Raise', bet: 'Bet', check: 'Check' };
  const dayWord = t => { const d = Math.round((Date.now() - t) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 7 ? `${d} days ago` : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };

  // ============================================================ the Coach tab
  function renderTab(el) {
    const d = model.d;
    const ready = model.readySpots().length;
    const parts = [];
    if (d.hands < 30) {
      parts.push(`<div class="card cz-card"><div class="eyebrow">Your coach</div><h3 class="cz-h">I'm watching how you play</h3>
        <p class="cz-p">Every hand you play, cash or tournament, goes into what I know about your game, and none of it resets. After about ${Math.max(10, 30 - d.hands)} more hands I'll have a first read; after a few sessions I'll know your habits well enough to pick what to work on.</p>
        <p class="cz-p muted small">Hands so far: ${d.hands}.</p></div>`);
    }
    parts.push(focusCard());
    if (d.spots.length) parts.push(`<div class="card cz-card"><div class="eyebrow">Practice from your own hands</div>
      <p class="cz-p">${ready ? `<b>${ready} spot${ready === 1 ? '' : 's'}</b> from your hands ${ready === 1 ? 'is' : 'are'} ready.` : 'Nothing due right now.'} You decide first, then see what the coach thinks — trying before you're told is what makes it stick.</p>
      <button class="btn primary wide" data-cz="practice" ${ready ? '' : 'disabled'}>Practice ${Math.min(6, ready) || ''} spot${Math.min(6, ready) === 1 ? '' : 's'}</button>
      <p class="muted small cz-note">Spots you miss come back the next day; each time you get one right it waits longer (3, 7, 16, then 35 days).</p></div>`);
    parts.push(gameCard());
    const L = model.topLeaks(4);
    if (L.length) parts.push(`<div class="card cz-card"><div class="eyebrow">What's costing you</div>${L.map(l => `<div class="cz-leak">
        <div class="cz-lt">${esc(l.title)}${l.trend >= .15 ? ' <span class="cz-up">improving</span>' : l.trend <= -.15 ? ' <span class="cz-down">slipping</span>' : ''}</div>
        ${l.evidence.map(x => `<div class="cz-ev">${esc(x)}</div>`).join('')}</div>`).join('')}
      <p class="muted small cz-note">Costs are rough estimates from each decision's odds. They're for comparing leaks, not for your bankroll.</p></div>`);
    const S = model.strengths();
    if (S.length) parts.push(`<div class="card cz-card"><div class="eyebrow">What you do well</div>${S.map(s => `<div class="cz-good">✓ ${esc(s.text)} <span class="muted small">(${s.right} of your last ${s.of})</span></div>`).join('')}</div>`);
    parts.push(mindCard());
    parts.push(readsCard());
    parts.push(sessionsCard());
    el.innerHTML = parts.filter(Boolean).join('');
    el.onclick = e => {
      const b = e.target.closest('[data-cz]'); if (!b || b.disabled) return;
      const a = b.dataset.cz;
      if (a === 'practice') practice();
      else if (a === 'practice-focus') practice(model.d.focus?.topic);
      else if (a === 'pick') pickFocus();
      else if (a === 'retire') { const t = TOPICS[model.d.focus.topic].title; model.retireFocus(); game.save(); toast(`“${t}” — fixed. Nice work.`); renderTab(el); onChange?.(); }
      else if (a.startsWith('set:')) { model.setFocus(a.slice(4)); game.save(); renderTab(el); onChange?.(); }
    };
  }

  function focusCard() {
    const f = model.d.focus;
    if (f) {
      const T = TOPICS[f.topic], h = f.hist.slice(-12), r = h.filter(x => x).length;
      const dots = h.map(x => `<i class="${x ? 'y' : 'n'}"></i>`).join('') + '<i class="e"></i>'.repeat(Math.max(0, 12 - h.length));
      const n = model.readySpots().filter(s => s.topic === f.topic).length || model.d.spots.filter(s => s.topic === f.topic).length;
      return `<div class="card cz-card cz-focus"><div class="eyebrow">Your focus · since ${esc(dayWord(f.since))}</div><h3 class="cz-h">${esc(T.title)}</h3>
        <p class="cz-plan">“${esc(T.plan)}”</p>
        <div class="cz-dots">${dots}</div>
        <p class="cz-p small">${h.length ? `${r} of your last ${h.length} chances in this spot went right.` : 'No chances in this spot yet since you picked it.'}${f.done ? ' <b>That\'s fixed.</b>' : h.length < 12 ? ` I'll call it fixed when you get 10 of 12 right.` : ''}</p>
        ${f.done ? '<button class="btn primary wide" data-cz="retire">Mark it fixed and pick the next one</button>' : ''}
        <div class="row gap">${n ? `<button class="btn" data-cz="practice-focus">Practice this (${n})</button>` : ''}<button class="btn ghost" data-cz="pick">Change focus</button></div></div>`;
    }
    const C = model.focusCandidates();
    if (!C.length) return model.d.hands >= 30 ? `<div class="card cz-card"><div class="eyebrow">Your focus</div><p class="cz-p">No clear leak yet. Keep playing and I'll suggest one as soon as a pattern shows up.</p></div>` : '';
    return `<div class="card cz-card"><div class="eyebrow">Pick one thing to work on</div><p class="cz-p small muted">One at a time works best. I'll watch for it in every hand and tell you how it's going.</p>
      ${C.map(c => `<button class="cz-opt" data-cz="set:${c.topic}"><b>${esc(c.title)}</b><span>${esc(c.evidence[0] || '')}</span></button>`).join('')}</div>`;
  }

  function gameCard() {
    const st = model.style(); const N = model.numbers().filter(x => x.n >= 8);
    if (!st && !N.length) return '';
    const word = { early: 'too early to say', low: 'low', high: 'high', ok: 'solid' };
    return `<div class="card cz-card"><div class="eyebrow">Your game</div>
      ${st ? `<h3 class="cz-h">${esc(st.name)}</h3><p class="cz-p">${esc(st.gloss)}</p>` : ''}
      <div class="cz-nums">${N.map(x => `<div class="cz-num"><div class="cz-nl">${esc(x.label)}</div>
        <div class="cz-nv"><b>${x.ratio ? x.value.toFixed(1) : pct(x.value)}</b> <span class="cz-tag ${x.judge}">${word[x.judge]}</span></div>
        <div class="cz-ns">solid players: ${x.ratio ? `${x.lo}–${x.hi}` : `${pct(x.lo)}–${pct(x.hi)}`} · ${x.n} ${x.ratio ? 'actions' : 'chances'}</div></div>`).join('')}</div></div>`;
  }

  function mindCard() {
    const t = model.tilt(), l = model.lateSession();
    const lines = [];
    if (t) {
      const bits = [`After you lose a big pot (20+ big blinds), you play <b>${pct(t.afterVpip)}</b> of the next 12 hands, against <b>${pct(t.baseVpip)}</b> normally.`];
      if (t.afterErr != null && t.baseErr != null) bits.push(`Mistakes in those hands: ${pct(t.afterErr)} of decisions, against ${pct(t.baseErr)} otherwise.`);
      if (t.faster) bits.push(`You also decide faster then (${(t.afterMs / 1000).toFixed(1)}s vs ${(t.baseMs / 1000).toFixed(1)}s).`);
      lines.push(bits.join(' '));
      if (t.looser || t.sloppier) lines.push(`That's the most common pattern in poker: chasing the loss back. A line some players use: <i>“That pot is gone. The next hand is a new hand.”</i>`);
      else lines.push('Big losses don\'t seem to knock you off your game. That\'s rarer than you\'d think.');
      lines.push(`<span class="muted small">Based on ${t.windows} big losses.</span>`);
    }
    if (l) lines.push(l.worse ? `Late in long sessions (after hand 80), ${pct(l.late)} of your decisions are mistakes, against ${pct(l.early)} earlier. Consider calling it a night sooner.` : `You play as well late in a long session as early on (${pct(l.late)} vs ${pct(l.early)} mistakes).`);
    if (!lines.length) return '';
    return `<div class="card cz-card"><div class="eyebrow">Your mental game</div>${lines.map(x => `<p class="cz-p">${x}</p>`).join('')}</div>`;
  }

  function readsCard() {
    let R = [];
    try { R = model.tableReads(getAPs(), game.settings.humanName).filter(r => r.verdict); } catch (e) { console.warn('reads', e); }
    if (!R.length) return '';
    const LABEL = { tight_player: 'only plays premium hands', calls_everything: 'calls everything', folds_to_pressure: 'folds when someone bets', always_stabs: 'bets every time it\'s checked to you', bluffs_big: 'bluffs with big bets', big_means_strong: 'only bets big with a real hand', raise_means_monster: 'only raises with monsters' };
    const V = { true: ['right', 'They\'re right'], partly: ['partly', 'Partly right'], false: ['wrong', 'Not any more'] };
    return `<div class="card cz-card"><div class="eyebrow">What the regulars have figured out</div>
      <p class="cz-p small muted">They remember you and adjust. Here's what they think, checked against what you actually do.</p>
      ${R.slice(0, 4).map(r => `<div class="cz-read"><div><b>${esc(r.who.slice(0, 3).join(', '))}${r.who.length > 3 ? ` and ${r.who.length - 3} more` : ''}</b> think you ${esc(LABEL[r.read] || r.read)}.</div>
        <div class="cz-ev"><span class="cz-tag ${V[r.verdict][0]}">${V[r.verdict][1]}</span> ${esc(r.fact)}.</div>
        ${r.verdict !== 'false' && r.advice ? `<div class="cz-ev">${esc(r.advice)}</div>` : ''}</div>`).join('')}</div>`;
  }

  function sessionsCard() {
    const S = model.recentSessions(8).filter(s => s.dec >= 5);
    if (S.length < 2) return '';
    return `<div class="card cz-card"><div class="eyebrow">Decisions vs results</div>
      <div class="cz-sess">${S.map(s => `<div class="cz-srow"><span>${esc(dayWord(s.at))}</span><span>${s.hands} hands</span><span><b>${pct(s.score)}</b> sound</span><span class="${s.netBB >= 0 ? 'pos' : 'neg'}">${s.netBB >= 0 ? '+' : ''}${s.netBB} BB</span></div>`).join('')}</div>
      <p class="muted small cz-note">Over a few hundred hands, luck swamps skill: even a strong player can lose for weeks. "Sound" is the share of your reviewed decisions the coach agreed with. That's the number to watch.</p></div>`;
  }

  // ============================================================ choosing a focus
  function pickFocus() {
    const C = model.focusCandidates();
    if (!C.length) { toast('No clear leak to work on yet.'); return; }
    modal(`<button class="modal-x" data-act="close" aria-label="Close">✕</button><div class="eyebrow">Coach</div><h2>Pick one thing to work on</h2>
      <p>These cost you the most lately. Pick whichever you want; one at a time works best.</p>
      ${C.map((c, i) => `<button class="cz-opt" data-act="f${i}"><b>${esc(c.title)}</b><span>${esc(c.evidence[0] || '')}</span><span class="cz-plan2">“${esc(c.plan)}”</span></button>`).join('')}
      ${model.d.focus ? '<button class="btn ghost" data-act="none">No focus for now</button>' : ''}`,
    { ...Object.fromEntries(C.map((c, i) => [`f${i}`, () => { model.setFocus(c.topic); game.save(); toast(`Focus: ${c.title}`); onChange?.(); }])), none: () => { model.clearFocus(); game.save(); onChange?.(); } });
  }

  // ============================================================ practice from your own hands
  function practice(topic = null) {
    const set = model.practiceSet(6, topic);
    if (!set.length) { toast('Nothing to practise right now.'); return; }
    let i = 0, right = 0;
    const ask = () => {
      const x = set[i], s = x.spot, bb = s.bb;
      const facing = s.toCall > 0;
      const street = s.street[0].toUpperCase() + s.street.slice(1);
      const situation = s.street === 'preflop'
        ? (facing ? `${s.toCall > bb ? `${esc(s.villain ?? 'Someone')} has raised. ` : 'Nobody has raised. '}It costs ${bbTxt(s.toCall, bb)} to call.` : 'Nobody raised; you can check.')
        : facing ? `${esc(s.villain ?? 'Someone')} bets. It costs ${bbTxt(s.toCall, bb)} to call into a ${bbTxt(s.pot, bb)} pot.` : `It's checked to you. The pot is ${bbTxt(s.pot, bb)}.`;
      const against = s.against?.length > 1 ? ` You're up against ${s.against.length} players.` : s.against?.length ? ` Against ${esc(s.against[0])}.` : '';
      const label = a => a === 'call' ? `Call ${bbTxt(s.toCall, bb)}` : a === 'raise' && !facing && s.street !== 'preflop' ? 'Bet' : ACT[a];
      modal(`<button class="modal-x" data-act="close" aria-label="Close">✕</button><div class="eyebrow">Practice · ${i + 1} of ${set.length}${x.topic ? ' · ' + esc(TOPICS[x.topic]?.title ?? '') : ''}</div>
        <div class="co-cards cz-spotcards"><span class="co-lbl">You</span>${cards(s.you)}${s.board?.length ? `<span class="co-lbl">Board</span>${cards(s.board)}` : ''}</div>
        <p class="cz-sit"><b>${street}</b>, ${s.pos === 'last to act' ? 'you act last' : s.pos === 'first or middle to act' ? 'others act after you' : `you're in ${esc(s.pos)}`}. ${situation}${against}</p>
        ${s.read ? `<p class="co-read" style="margin-left:0">${esc(s.read)}</p>` : ''}
        <p class="cz-q">What do you do?</p>
        <div class="cz-acts">${s.opts.map(a => `<button class="btn" data-act="a:${a}">${label(a)}</button>`).join('')}</div>`,
      Object.fromEntries(s.opts.map(a => [`a:${a}`, () => reveal(x, a)])));
    };
    const reveal = (x, choice) => {
      const g = model.grade(x.id, choice); game.save();
      if (g.right) right++;
      const s = x.spot, bb = s.bb;
      const best = g.answer === 'raise' && s.toCall === 0 && s.street !== 'preflop' ? 'Bet' : ACT[g.answer];
      const didTxt = { fold: 'folded', call: 'called', raise: 'raised', bet: 'bet', check: 'checked' }[x.did] ?? x.did;
      const result = x.netBB > 0 ? `won ${x.netBB} BB` : x.netBB < 0 ? `lost ${-x.netBB} BB` : 'broke even';
      const resulting = (x.verdict === 'leak' || x.verdict === 'ok') && x.netBB > 0 ? ' The result was good, but the decision loses over time.' : (x.verdict === 'good' || x.verdict === 'tune') && x.netBB < 0 ? ' The result was bad, but the decision was right.' : '';
      const shown = x.shown?.length ? ` ${x.shown.map(sh => `${esc(sh.name)} had ${sh.cards.map(cardTxt).join(' ')}`).join('; ')}.` : '';
      const last = i === set.length - 1;
      modal(`<div class="eyebrow">Practice · ${i + 1} of ${set.length}</div><h2 class="${g.right ? 'cz-ok' : 'cz-no'}">${g.right ? '✓ Right' : '✗ Not quite'}</h2>
        <p style="margin-bottom:6px">${g.right ? `<b>${best}</b> is the play here.` : `Best here: <b>${best}</b>.`} ${x.verdict === 'leak' || x.verdict === 'ok' ? `In the real hand: ${esc(x.title.toLowerCase())}.` : 'That\'s what you did in the real hand.'}</p>
        <p class="co-why" style="margin-left:0;text-align:left">${esc(x.why)}</p>${x.tip ? `<p class="co-tune" style="margin-left:0;text-align:left">💡 ${esc(x.tip)}</p>` : ''}
        <p class="co-outcome">In the real hand you ${didTxt} and ${result}.${shown}${resulting}</p>
        <button class="btn primary" data-act="next">${last ? 'Finish' : 'Next spot'}</button>`, { next: () => { if (last) done(); else { i++; ask(); } } });
    };
    const done = () => {
      const missed = set.length - right;
      modal(`<div class="eyebrow">Practice</div><h2>${right} of ${set.length} right</h2>
        <p>${missed ? `The ${missed} you missed will come back tomorrow.` : 'All right.'} The ones you got right wait longer before coming back. Spaced out like this, they stick.</p>
        <button class="btn primary" data-act="ok">Done</button>`, { ok: () => onChange?.() });
    };
    ask();
  }

  // ============================================================ lines added to the hand review and recap
  function reviewExtras(r) {
    const f = model.d.focus;
    const focusHit = f && r.steps.some(st => st.ctx && TOPICS[f.topic].opp(st));
    return {
      top: `${focusHit ? `<div class="co-focus">🎯 Your focus: <b>${esc(TOPICS[f.topic].title)}</b></div>` : ''}${(r.personal ?? []).map(x => `<p class="co-personal">${esc(x)}</p>`).join('')}`,
      step: st => st.history ? `<p class="co-hist">📈 ${esc(st.history)}</p>` : '',
    };
  }
  function recapCard(c) {
    if (!c || !c.dec) return '';
    const lines = [`You made ${c.dec} decision${c.dec === 1 ? '' : 's'} worth reviewing; the coach agreed with ${pct(c.score)} of them.`];
    if (c.focus && c.focus.n) lines.push(`Focus (${esc(TOPICS[c.focus.topic].title.toLowerCase())}): ${c.focus.right} of ${c.focus.n} right tonight.`);
    if (c.best) lines.push(`Best decision: ${esc(c.best.title.toLowerCase())}.`);
    if (c.lesson) lines.push(`One thing for next time — <b>${esc(c.lesson.title.toLowerCase())}</b>: “${esc(c.lesson.plan)}”`);
    const ready = model.readySpots().length;
    return `<div class="rc-coach"><div class="eyebrow">Coach's note</div>${lines.map(x => `<p>${x}</p>`).join('')}${ready ? '<button class="linkish" data-act="practice">Practice spots from tonight ›</button>' : ''}</div>`;
  }
  return { renderTab, pickFocus, practice, reviewExtras, recapCard };
}
