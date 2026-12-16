// The coach's screens: the Coach tab (an open model of your game), choosing a focus, practice from your own hands,
// and the coach's lines added to hand reviews and session recaps. Research round 5, rules 172–205.
import { TOPICS, TILT_PLAN, normAction } from './coachmodel.js';
import { RANKS, rank, suit } from '../engine/cards.js';
import * as AI from './aicoach.js';
import { TERMS, glossify } from './glossary.js';

export function makeCoachUI({ $, esc, modal, toast, cardHTML, game, model, getAPs, onChange }) {
  const pct = x => Math.round(100 * x) + '%';
  const bbTxt = (x, bb) => { const v = x / bb; return (v >= 10 ? Math.round(v) : +v.toFixed(1)) + ' big blinds'; };
  const cards = cs => (cs || []).map(c => cardHTML(c)).join('');
  const cardTxt = c => (RANKS[rank(c)] === 'T' ? '10' : RANKS[rank(c)]) + '♣♦♥♠'[suit(c)];
  const ACT = { fold: 'Fold', call: 'Call', raise: 'Raise', bet: 'Bet', check: 'Check' };
  // taps that change something inside an open modal without closing it ([data-cx] buttons; [data-act] still closes)
  let hooks = {};
  $('modal-card').addEventListener('click', e => { const b = e.target.closest('[data-cx]'); if (b && hooks[b.dataset.cx]) hooks[b.dataset.cx](b, e); });
  const setHooks = h => { hooks = h; };
  const needTxt = s => { const need = s.toCall / (s.pot + s.toCall); return need > 0 ? `need to win 1 in ${(1 / need).toFixed(need > .4 ? 1 : 0)}` : ''; };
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
    parts.push(`<div class="card cz-card" id="ai-card">${aiCardInner()}</div>`);
    if (d.spots.length) parts.push(`<div class="card cz-card"><div class="eyebrow">Practice from your own hands</div>
      <p class="cz-p">${ready ? `<b>${ready} spot${ready === 1 ? '' : 's'}</b> from your hands ${ready === 1 ? 'is' : 'are'} ready.` : 'Nothing due right now.'} You decide first, then see what the coach thinks — trying before you're told is what makes it stick.</p>
      <button class="btn primary wide" data-cz="practice" ${ready ? '' : 'disabled'}>Practice ${Math.min(6, ready) || ''} spot${Math.min(6, ready) === 1 ? '' : 's'}</button>
      <p class="muted small cz-note">Spots you miss come back the next day; each time you get one right it waits longer — longer still when you were sure. ${pracLine()}</p></div>`);
    parts.push(gameCard());
    const L = model.topLeaks(4);
    if (L.length) parts.push(`<div class="card cz-card"><div class="eyebrow">What's costing you</div>${L.map(l => `<div class="cz-leak">
        <div class="cz-lt">${esc(l.title)}${l.back ? ' <span class="cz-down">back again</span>' : ''}${l.trend >= .15 ? ' <span class="cz-up">improving</span>' : l.trend <= -.15 ? ' <span class="cz-down">slipping</span>' : ''}</div>
        ${l.evidence.map(x => `<div class="cz-ev">${esc(x)}</div>`).join('')}</div>`).join('')}
      <p class="muted small cz-note">Costs are rough estimates from each decision's odds. They're for comparing habits, not for your bankroll.</p></div>`);
    const S = model.strengths();
    if (S.length) parts.push(`<div class="card cz-card"><div class="eyebrow">Where you're sound</div>${S.map(s => `<div class="cz-good">✓ ${esc(s.text)} <span class="muted small">(${s.right} of your last ${s.of})</span></div>`).join('')}</div>`);
    parts.push(calibCard());
    parts.push(mindCard());
    parts.push(readsCard());
    parts.push(sessionsCard());
    parts.push(prefsCard());
    parts.push(`<div class="card cz-card"><details class="gl-list"><summary>Poker words, explained</summary>${TERMS.map(t => `<p><b>${esc(t.name)}</b> ${esc(t.def)}</p>`).join('')}</details></div>`);
    el.innerHTML = parts.filter(Boolean).join('');
    el.onclick = e => {
      const b = e.target.closest('[data-cz]'); if (!b || b.disabled) return;
      const a = b.dataset.cz;
      if (a === 'practice') practice();
      else if (a === 'practice-focus') practice(model.d.focus?.topic);
      else if (a === 'pick') pickFocus();
      else if (a === 'retire') { const t = TOPICS[model.d.focus.topic].title; model.retireFocus(); game.save(); toast(`“${t}” — marked fixed. It stays on watch.`); renderTab(el); onChange?.(); }
      else if (a.startsWith('set:')) { model.setFocus(a.slice(4)); game.save(); renderTab(el); onChange?.(); }
      else if (a.startsWith('ai')) { aiAction(a, el); return; }
      else if (a.startsWith('detail:')) { model.d.prefs.detail = a.slice(7); game.save(); renderTab(el); }
      else if (a === 'ask') { model.d.prefs.ask = !model.d.prefs.ask; model.d.prefs.skips = 0; game.save(); renderTab(el); }
      else if (a === 'tiltplan') { model.setTiltPlan(!model.d.tiltPlan); game.save(); toast(model.d.tiltPlan ? 'Plan set. I\'ll remind you right after a big loss.' : 'Plan off.'); renderTab(el); }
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
    if (!C.length) return model.d.hands >= 30 ? `<div class="card cz-card"><div class="eyebrow">Your focus</div><p class="cz-p">No clear weak spot yet. Keep playing and I'll suggest one as soon as a pattern shows up.</p></div>` : '';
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
        <div class="cz-ns">solid players: ${x.ratio ? `${x.lo}–${x.hi}` : `${pct(x.lo)}–${pct(x.hi)}`} · ${x.n} ${x.ratio ? 'actions' : 'chances'}</div></div>`).join('')}</div>${pushHTML()}${vsOppHTML()}${sizesHTML()}</div>`;
  }
  // ============================================================ on-device AI coach
  const aiPrefs = () => (model.d.prefs.ai ??= { on: false, model: AI.AI_MODELS[0].id });
  const aiModel = () => AI.AI_MODELS.find(m => m.id === aiPrefs().model) ?? AI.AI_MODELS[0];
  let aiDownloaded = null, aiTest = null;
  function aiCardInner() {
    const p = aiPrefs(), st = AI.aiState(), m = aiModel();
    if (!AI.aiSupported()) return `<div class="eyebrow">AI coach on this phone</div><p class="cz-p">This browser can't run the on-device AI (it needs WebGPU, which comes with iOS 26 or later). The built-in coach text is used instead.</p>`;
    if (aiDownloaded == null) AI.isDownloaded(m).then(v => { aiDownloaded = v; refreshAI(); });
    const busy = st.status === 'loading';
    const bar = busy ? `<div class="ai-bar"><div style="width:${Math.round(st.progress * 100)}%"></div></div><p class="muted small">${esc(st.text)}</p>` : '';
    const err = st.status === 'error' ? `<p class="cz-p ai-err">It didn't load: ${esc(st.error)}</p><p class="muted small">If the app restarted by itself while loading, the phone ran out of memory for this model; try a smaller one.</p>` : '';
    const opts = AI.AI_MODELS.map(x => `<button class="cz-seg ai-m ${x.id === m.id ? 'on' : ''}" data-cz="aim:${x.id}" ${busy ? 'disabled' : ''}>${x.name} <span class="muted">${x.size}</span></button>`).join('');
    const ready = st.status === 'ready';
    return `<div class="eyebrow">AI coach on this phone</div>
      <p class="cz-p">A small AI model runs on your iPhone, with no internet needed once it's downloaded. It rewrites the coach's notes on the key decision of each hand in its own words. It can't change the coach's verdicts, and if it gets a number wrong, the built-in text is shown instead.</p>
      <div class="ai-models">${opts}</div><p class="muted small cz-note">${esc(m.note)}</p>
      ${bar}${err}
      ${aiDownloaded ? `<p class="cz-p small">✓ ${esc(m.name)} is downloaded on this phone.${ready ? ' Loaded and ready.' : ''}</p>` : `<p class="cz-p small">Not downloaded yet. The download is ${m.size} — use Wi-Fi. You only download once.</p>`}
      <div class="cz-acts">${ready ? '' : `<button class="btn ${aiDownloaded ? '' : 'primary'}" data-cz="aiload" ${busy ? 'disabled' : ''}>${aiDownloaded ? 'Load it' : 'Download'}</button>`}
        ${ready ? '<button class="btn" data-cz="aitest">Speed test</button>' : ''}</div>
      ${aiTest ? `<p class="cz-p small">${aiTest.err ? `Test failed: ${esc(aiTest.err)}` : `Wrote at <b>${aiTest.tokensPerSec}</b> word-pieces per second (${aiTest.secs}s). Sample: <i>${esc(aiTest.text)}</i>`}</p>` : ''}
      <div class="cz-row"><span>Use the AI coach in hand reviews</span><button class="cz-seg ${p.on ? 'on' : ''}" data-cz="aion" ${aiDownloaded || ready ? '' : 'disabled'}>${p.on ? 'On' : 'Off'}</button></div>
      ${aiDownloaded ? '<button class="linkish" data-cz="aidel">Delete the model from this phone</button>' : ''}`;
  }
  function refreshAI() { const el = document.getElementById('ai-card'); if (el) el.innerHTML = aiCardInner(); }
  AI.onAiState(() => refreshAI());
  if (typeof window !== 'undefined') window.__hgpAI = AI;   // used by automated tests
  async function aiAction(a, el) {
    const p = aiPrefs();
    if (a.startsWith('aim:')) { p.model = a.slice(4); aiDownloaded = null; aiTest = null; game.save(); refreshAI(); return; }
    if (a === 'aion') { p.on = !p.on; game.save(); refreshAI(); return; }
    if (a === 'aiload') { try { await AI.load(aiModel()); aiDownloaded = true; if (!p.on) { p.on = true; game.save(); } toast('AI coach ready'); } catch { } refreshAI(); return; }
    if (a === 'aitest') { aiTest = null; refreshAI(); try { aiTest = await AI.speedTest(); } catch (err) { aiTest = { err: String(err?.message ?? err) }; } refreshAI(); return; }
    if (a === 'aidel') { await AI.deleteModel(aiModel()); aiDownloaded = false; p.on = false; game.save(); toast('Model deleted'); refreshAI(); }
  }
  const aiOn = () => !!aiPrefs().on && AI.aiSupported();
  // the AI writes up decisions worth talking about; plain correct checks and folds keep their one-line note
  const aiWorthy = st => st.verdict !== 'good' || !!st.sizing || (st.push && st.push.call !== 'close' && !(st.push.call === 'hold' && st.push.youDid === 'passive')) || st.line?.fits === false || !!st.opp || st.kind === 'call_post' || st.kind === 'value_bet';
  // the slot in a hand review where the AI note goes
  function aiSlot(hand, i) {
    const t = hand.ai?.[i];
    return `<div class="co-ai" data-ai="${i}">${t ? aiHTML(t) : '<p class="co-ai-wait">The coach is writing…</p>'}</div>`;
  }
  const aiHTML = t => t.split(/\n+/).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
  let aiRun = 0;
  async function fillAI(hand, r) {
    const run = ++aiRun;
    const card = $('modal-card');
    const slots = [...card.querySelectorAll('.co-ai[data-ai]')];
    const todo = slots.filter(el => !hand.ai?.[+el.dataset.ai]);
    if (!todo.length) return;
    const alive = () => run === aiRun && document.body.contains(todo[0]) && !$('modal').classList.contains('hidden');
    if (AI.aiState().status !== 'ready') {
      if (!(await AI.isDownloaded(aiModel()))) { for (const el of todo) fallback(el, r.steps[+el.dataset.ai], 'the AI model isn\'t downloaded on this phone yet — see the Coach tab'); return; }
      for (const el of todo) el.innerHTML = '<p class="co-ai-wait">Loading the AI coach (a few seconds the first time each session)…</p>';
      try { await AI.load(aiModel()); } catch (err) { for (const el of todo) fallback(el, r.steps[+el.dataset.ai], 'the AI coach couldn\'t load'); return; }
    }
    for (const el of todo) {
      if (!alive()) return;
      const i = +el.dataset.ai, st = r.steps[i];
      el.innerHTML = '<p class="co-ai-wait">The coach is writing…</p>';
      const res = await AI.writeNote(st, hand, (t, reset) => { if (document.body.contains(el)) el.innerHTML = reset ? '<p class="co-ai-wait">Rewriting…</p>' : aiHTML(t) + '<span class="co-ai-cursor">▍</span>'; }, { cancelled: () => !alive() });
      if (res.ok) { (hand.ai ??= {})[i] = res.text; if (document.body.contains(el)) { el.innerHTML = aiHTML(res.text); glossify(el); } }
      else if (res.reason !== 'cancelled') fallback(el, st, res.reason);
      else return;
    }
  }
  function fallback(el, st, reason) {
    if (!document.body.contains(el)) return;
    el.innerHTML = `<p class="co-ai-note">AI note not used (${esc(reason ?? 'error')}). The coach's own notes are below.</p>`;
    const det = el.parentElement?.querySelector('details.co-more'); if (det) det.open = true;
  }

  // when to push: how often you took the spots where pressure works, and how often you forced it where it doesn't
  function pushHTML() {
    const z = model.d.pushes; if (!z || z.push + z.hold < 8) return '';
    const took = z.push ? z.pushTaken / z.push : null, forced = z.hold ? z.holdForced / z.hold : null;
    const a = took == null ? '' : `<p class="cz-p">When a bet would likely have taken the pot, you bet <b>${pct(took)}</b> of the time (${z.pushTaken} of ${z.push}).${took < .5 ? ' You\'re leaving pots on the table that nobody else wanted.' : ''}</p>`;
    const b = forced == null ? '' : `<p class="cz-p">When pushing was unlikely to work, you pushed anyway <b>${pct(forced)}</b> of the time (${z.holdForced} of ${z.hold}).${forced > .3 ? ' That\'s trying to make something happen when the table won\'t let you.' : ''}</p>`;
    return `<div class="eyebrow" style="margin-top:12px">Pushing your luck</div>${a}${b}`;
  }
  // how you handle other players' habits (blind stealers, wild raisers, tight raisers, limpers, constant flop-bettors)
  function vsOppHTML() {
    const V = model.d.vsOpp; if (!V) return '';
    const NAMES = { steal: 'Players stealing your blinds', maniac: 'Wild raisers', nit_raise: 'Tight players raising', threebettor: 'Frequent re-raisers', limpers: 'Players who often just call', cbettor: 'Players who bet every flop' };
    const rows = Object.entries(V).filter(([k, z]) => z.n >= 4 && NAMES[k]);
    if (!rows.length) return '';
    return `<div class="eyebrow" style="margin-top:12px">Adjusting to other players</div>${rows.map(([k, z]) => `<p class="cz-p">${NAMES[k]}: you made the adjusted play <b>${pct(z.fit / z.n)}</b> of the time (${z.fit} of ${z.n})${k === 'steal' ? `; you folded ${z.fold} of ${z.n} times` : ''}.${z.fit / z.n < .6 ? ' This is a gap.' : ''}</p>`).join('')}`;
  }
  // how big you bet, by what the bet was for, against the range that fits those spots
  function sizesHTML() {
    const Z = model.d.sizes ?? {};
    const rows = [['preflop', 'Opening raises'], ['preflop_raise', 'Re-raises before the flop'], ['value', 'Bets with strong hands'], ['thin', 'Bets with medium hands'], ['semi', 'Bets with draws'], ['bluff', 'Bluffs'], ['value_raise', 'Raises with strong hands']]
      .map(([k, t]) => [t, Z[k]]).filter(([, z]) => z && z.n >= 4);
    if (!rows.length) return '';
    const v = (z, x) => z.unit === 'pot' ? pct(x) + ' of the pot' : z.unit === 'x' ? x.toFixed(1) + '× their bet' : x.toFixed(1) + ' big blinds';
    return `<div class="cz-sizes"><div class="eyebrow" style="margin-top:12px">Your bet sizes</div>${rows.map(([t, z]) => {
      const judge = z.avg < z.lo * .85 ? 'low' : z.avg > z.hi * 1.25 ? 'high' : 'ok';
      const offN = z.small + z.big;
      return `<div class="cz-num"><div class="cz-nl">${t}</div><div class="cz-nv"><b>${v(z, z.avg)}</b> <span class="cz-tag ${judge}">${judge === 'low' ? 'small' : judge === 'high' ? 'big' : 'about right'}</span></div>
        <div class="cz-ns">fits these spots: ${v(z, z.lo)}–${v(z, z.hi)} · ${z.n} bets${offN ? ` · ${z.small ? `${z.small} too small` : ''}${z.small && z.big ? ', ' : ''}${z.big ? `${z.big} too big` : ''}` : ''}</div></div>`;
    }).join('')}<p class="muted small cz-note">The right size depends on the spot (the board, who you're against, what the bet is for), so the range shown is the average of what fit the spots you were actually in.</p></div>`;
  }

  function pracLine() {
    const P = model.d.prac; if (P.length < 8) return '';
    const a = P.reduce((x, y) => x + y, 0) / P.length;
    return a > .85 ? `You're getting ${pct(a)} right lately, so I'm giving you the harder ones.` : a < .6 ? `You're getting ${pct(a)} right lately, so I'm mixing in more you already know.` : '';
  }
  // rule 209: how well your gut matches the coach (Kahneman & Klein: in poker, confidence is a poor guide unless you check it)
  function calibCard() {
    const c = model.calibration(); if (!c) return '';
    const lines = [];
    if (c.self) lines.push(`When you rate your own hands, you agree with the coach <b>${pct(c.self.match)}</b> of the time.${c.self.over >= .25 ? ` About ${pct(c.self.over)} of the time you think a hand went better than it did — those are the hands worth a second look.` : c.self.under >= .25 ? ` You're often harder on yourself than the coach is (${pct(c.self.under)} of hands).` : ''} <span class="muted small">(${c.self.n} hands)</span>`);
    if (c.sure) lines.push(`In practice, when you're sure you're right <b>${pct(c.sure.right)}</b> of the time${c.unsure ? `; when you're not sure, ${pct(c.unsure.right)}` : ''}.${c.sure.right < .75 ? ' Your “sure” is more confident than it should be — slow down on those.' : c.unsure && c.unsure.right > .75 ? ' Your “not sure” answers are mostly right; trust the reasoning more.' : ''} <span class="muted small">(${c.sure.n + (c.unsure?.n ?? 0)} answers)</span>`);
    return `<div class="card cz-card"><div class="eyebrow">Your gut vs the coach</div>${lines.map(x => `<p class="cz-p">${x}</p>`).join('')}</div>`;
  }
  // rules 206, 211: how much the coach says, and whether it asks first
  function prefsCard() {
    const p = model.d.prefs, cur = p.detail ?? 'auto';
    const opt = (k, t) => `<button class="cz-seg ${(cur === 'short' ? 'short' : 'full') === k ? 'on' : ''}" data-cz="detail:${k}">${t}</button>`;
    return `<div class="card cz-card"><div class="eyebrow">How the coach talks to you</div>
      <div class="cz-row"><span>Hand reviews</span><span class="cz-segs">${opt('full', 'Full')}${opt('short', 'Short')}</span></div>
      <p class="muted small cz-note">Each review leads with the one decision that mattered most. Full opens the breakdown of every decision underneath; Short keeps it folded away.</p>
      ${model.d.disputes ? `<p class="muted small cz-note">You've disagreed with the coach ${model.d.disputes} time${model.d.disputes === 1 ? '' : 's'}; those decisions don't count against you.</p>` : ''}</div>`;
  }

  function mindCard() {
    const t = model.tilt(), l = model.lateSession();
    const lines = [];
    if (t) {
      const bits = [`After you lose a big pot (20+ big blinds), you play <b>${pct(t.afterVpip)}</b> of the next 12 hands, against <b>${pct(t.baseVpip)}</b> normally.`];
      if (t.afterErr != null && t.baseErr != null) bits.push(`Mistakes in those hands: ${pct(t.afterErr)} of decisions, against ${pct(t.baseErr)} otherwise.`);
      if (t.faster) bits.push(`You also decide faster then (${(t.afterMs / 1000).toFixed(1)}s vs ${(t.baseMs / 1000).toFixed(1)}s).`);
      lines.push(bits.join(' '));
      if (t.looser || t.sloppier) {
        lines.push(`That's the most common pattern in poker: chasing the loss back. What works best is deciding in advance what you'll do, not trying to feel calm.`);
        const P = model.d.tiltPlan;
        lines.push(P ? `Your plan: <i>“${esc(P.plan)}”</i>${P.kept + P.broke ? ` You've kept it ${P.kept} of ${P.kept + P.broke} times.` : ''} <button class="linkish" data-cz="tiltplan">Turn off</button>`
          : `<button class="btn wide" data-cz="tiltplan">Use this plan: “${esc(TILT_PLAN)}”</button>`);
      }
      else lines.push('No measurable change in your play after big losses.');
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
    const LABEL = { tight_player: 'only plays the best hands', calls_everything: 'calls everything', folds_to_pressure: 'folds when someone bets', always_stabs: 'bets every time it\'s checked to you', bluffs_big: 'bluffs with big bets', big_means_strong: 'only bets big with a real hand', raise_means_monster: 'only raises with huge hands' };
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
      <div class="cz-sess">${S.map(s => `<div class="cz-srow"><span>${esc(dayWord(s.at))}</span><span>${s.hands} hands</span><span><b>${pct(s.score)}</b> sound</span><span class="${s.netBB >= 0 ? 'pos' : 'neg'}">${s.netBB >= 0 ? '+' : ''}${s.netBB} big blinds</span></div>`).join('')}</div>
      <p class="muted small cz-note">Over a few hundred hands, luck swamps skill: even a strong player can lose for weeks. "Sound" is the share of your reviewed decisions the coach agreed with. That's the number to watch.</p></div>`;
  }

  // ============================================================ choosing a focus
  function pickFocus() {
    const C = model.focusCandidates();
    if (!C.length) { toast('No clear weak spot to work on yet.'); return; }
    modal(`<button class="modal-x" data-act="close" aria-label="Close">✕</button><div class="eyebrow">Coach</div><h2>Pick one thing to work on</h2>
      <p>These cost you the most lately. Pick whichever you want; one at a time works best.</p>
      ${C.map((c, i) => `<button class="cz-opt" data-act="f${i}"><b>${esc(c.title)}</b><span>${esc(c.evidence[0] || '')}</span><span class="cz-plan2">“${esc(c.plan)}”</span></button>`).join('')}
      ${model.d.focus ? '<button class="btn ghost" data-act="none">No focus for now</button>' : ''}`,
    { ...Object.fromEntries(C.map((c, i) => [`f${i}`, () => { model.setFocus(c.topic); game.save(); toast(`Focus: ${c.title}`); onChange?.(); }])), none: () => { model.clearFocus(); game.save(); onChange?.(); } });
  }

  // ============================================================ practice from your own hands
  // You choose, say how sure you are, then see the answer (ask before telling; hypercorrection; ShadowBox's expert question).
  function practice(topic = null) {
    const set = model.practiceSet(6, topic);
    if (!set.length) { toast('Nothing to practise right now.'); return; }
    let i = 0, right = 0, surprises = 0;
    const label = (a, s) => s.sizeOpts ? s.sizeOpts[a] : a === 'call' ? `Call ${bbTxt(s.toCall, s.bb)}` : a === 'raise' && !(s.toCall > 0) && s.street !== 'preflop' ? 'Bet' : ACT[a];
    const bestTxt = (x) => x.spot.sizeOpts ? x.spot.sizeOpts[x.answer] : x.answer === 'raise' && !(x.spot.toCall > 0) && x.spot.street !== 'preflop' ? 'Bet' : ACT[x.answer];
    const sitTxt = s => {
      const bb = s.bb, facing = s.toCall > 0;
      return s.street === 'preflop'
        ? (facing ? `${s.toCall > bb ? `${esc(s.villain ?? 'Someone')} has raised. ` : 'Nobody has raised. '}It costs ${bbTxt(s.toCall, bb)} to call.` : 'Nobody raised; you can check.')
        : facing ? `${esc(s.villain ?? 'Someone')} bets. It costs ${bbTxt(s.toCall, bb)} to call into a ${bbTxt(s.pot, bb)} pot.` : `It's checked to you. The pot is ${bbTxt(s.pot, bb)}.`;
    };
    const ask = () => {
      const x = set[i], s = x.spot;
      const street = s.street[0].toUpperCase() + s.street.slice(1);
      const against = s.against?.length > 1 ? ` You're up against ${s.against.length} players.` : s.against?.length ? ` Against ${esc(s.against[0])}.` : '';
      let choice = null;
      modal(`<button class="modal-x" data-act="close" aria-label="Close">✕</button><div class="eyebrow">Practice · ${i + 1} of ${set.length}${x.topic ? ' · ' + esc(TOPICS[x.topic]?.title ?? '') : ''}</div>
        ${x.twinOf ? '<p class="cz-twin">This one looks a lot like the last spot. Look closely.</p>' : ''}
        <div class="co-cards cz-spotcards"><span class="co-lbl">You</span>${cards(s.you)}${s.board?.length ? `<span class="co-lbl">Board</span>${cards(s.board)}` : ''}</div>
        <p class="cz-sit"><b>${street}</b>, ${s.pos === 'last to act' ? 'you act last' : s.pos === 'first or middle to act' ? 'others act after you' : `you're in ${esc(s.pos)}`}. ${sitTxt(s)}${against}</p>
        ${s.read ? `<p class="co-read" style="margin-left:0">${esc(s.read)}</p>` : ''}
        <p class="cz-q">${s.sizeOpts ? `${esc(s.sizeQ ?? '')} How much?` : 'What do you do?'}</p>
        <div class="cz-acts${s.sizeOpts ? ' cz-col' : ''}">${s.opts.map(a => `<button class="btn" data-cx="pick" data-a="${a}">${label(a, s)}</button>`).join('')}</div>
        <div class="cz-sure hidden"><p class="cz-q small">How sure are you?</p><div class="cz-acts"><button class="btn primary" data-act="sure">I'm sure</button><button class="btn" data-act="guess">Not sure</button></div></div>`,
      { sure: () => reveal(x, choice, true), guess: () => reveal(x, choice, false) });
      setHooks({ pick: b => {
        choice = b.dataset.a;
        for (const o of $('modal-card').querySelectorAll('[data-cx="pick"]')) o.classList.toggle('chosen', o === b);
        $('modal-card').querySelector('.cz-sure')?.classList.remove('hidden');
      } });
    };
    const reveal = (x, choice, sure) => {
      setHooks({});
      if (!choice) { ask(); return; }
      const g = model.grade(x.id, choice, sure); game.save();
      if (!g) { next(); return; }
      if (g.right) right++; if (g.surprise) surprises++;
      const s = x.spot;
      const best = bestTxt(x);
      const didTxt = { fold: 'folded', call: 'called', raise: 'raised', bet: 'bet', check: 'checked' }[x.did] ?? x.did;
      const result = x.netBB > 0 ? `won ${x.netBB} big blinds` : x.netBB < 0 ? `lost ${-x.netBB} big blinds` : 'broke even';
      const resulting = (x.verdict === 'leak' || x.verdict === 'ok') && x.netBB > 0 ? ' The result was good, but the decision loses over time.' : (x.verdict === 'good' || x.verdict === 'tune') && x.netBB < 0 ? ' The result was bad, but the decision was right.' : '';
      const shown = x.shown?.length ? ` ${x.shown.map(sh => `${esc(sh.name)} had ${sh.cards.map(cardTxt).join(' ')}`).join('; ')}.` : '';
      const head = g.right ? '✓ Correct' : g.surprise ? '✗ Wrong — and you were sure' : '✗ Wrong';
      const sub = g.surprise ? '<p class="cz-surprise">You were confident and wrong. That means the reasoning you\'re using here is off, not just the answer. It comes back within a day.</p>' : '';
      // contrasting pair: put the two spots side by side (rule 216)
      const prev = x.twinOf ? set.find(y => y.id === x.twinOf) : null;
      const cmp = prev ? `<div class="cz-cmp"><div class="eyebrow">Compare</div>
        <div class="cz-cmprow"><span>${cards(prev.spot.you)}${prev.spot.board?.length ? ' ' + cards(prev.spot.board) : ''}</span><span>${prev.spot.toCall > 0 ? `${bbTxt(prev.spot.toCall, prev.spot.bb)} into ${bbTxt(prev.spot.pot, prev.spot.bb)} · ${needTxt(prev.spot)}` : 'checked to you'}</span><b>${bestTxt(prev)}</b></div>
        <div class="cz-cmprow"><span>${cards(s.you)}${s.board?.length ? ' ' + cards(s.board) : ''}</span><span>${s.toCall > 0 ? `${bbTxt(s.toCall, s.bb)} into ${bbTxt(s.pot, s.bb)} · ${needTxt(s)}` : 'checked to you'}</span><b>${best}</b></div>
        <p class="cz-p small">Same kind of spot, opposite answer.${prev.spot.toCall > 0 && s.toCall > 0 && needTxt(prev.spot) && needTxt(prev.spot) !== needTxt(s) ? ` The price changed: ${needTxt(prev.spot).replace('need to win ', '')} there, ${needTxt(s).replace('need to win ', '')} here — and so did how often your hand wins.` : ' What changed between them is the thing to remember.'}${TOPICS[x.topic]?.ask ? ` A strong player asks: <i>${esc(TOPICS[x.topic].ask)}</i>` : ''}</p></div>` : '';
      const expert = !prev && TOPICS[x.topic]?.ask ? `<p class="cz-expert">A strong player here asks: <i>${esc(TOPICS[x.topic].ask)}</i></p>` : '';
      const last = i === set.length - 1;
      modal(`<div class="eyebrow">Practice · ${i + 1} of ${set.length}</div><h2 class="${g.right ? 'cz-ok' : 'cz-no'}">${head}</h2>${sub}
        <p style="margin-bottom:6px">${g.right ? `<b>${best}</b> is the play here.` : `Best here: <b>${best}</b>.`} ${x.verdict === 'leak' || x.verdict === 'ok' ? `In the real hand: ${esc(x.title.toLowerCase())}.` : 'That\'s what you did in the real hand.'}</p>
        <p class="co-why" style="margin-left:0;text-align:left">${esc(x.why)}</p>${x.tip ? `<p class="co-tune" style="margin-left:0;text-align:left">💡 ${esc(x.tip)}</p>` : ''}
        ${cmp}${expert}
        <p class="co-outcome">In the real hand you ${didTxt} and ${result}.${shown}${resulting}</p>
        <button class="btn primary" data-act="next">${last ? 'Finish' : 'Next spot'}</button>`, { next });
    };
    const next = () => { if (i === set.length - 1) done(); else { i++; ask(); } };
    const done = () => {
      setHooks({});
      const missed = set.length - right;
      modal(`<div class="eyebrow">Practice</div><h2>${right} of ${set.length} right</h2>
        <p>${missed ? `You missed ${missed}. ${missed === 1 ? 'It comes' : 'They come'} back soon${surprises ? ', the ones you were sure about soonest' : ''}.` : 'No misses.'} The ones you got right wait longer before coming back. Spaced out like this, they stick.</p>
        ${pracLine() ? `<p class="muted small">${pracLine()}</p>` : ''}
        <button class="btn primary" data-act="ok">Done</button>`, { ok: () => onChange?.() });
    };
    ask();
  }

  // ============================================================ lines added to the hand review and recap
  // Before the review: "How do you think you played it?" (rule 206). Skippable; then(result|null) opens the review.
  function askRating(hand, then) {
    const r = hand?.review;
    if (!r || !model.wantsRating(r)) { then(null); return; }
    modal(`<button class="modal-x" data-act="skip" aria-label="Close">✕</button><div class="eyebrow">Coach · hand #${hand.id}</div><h2>How do you think you played it?</h2>
      <div class="co-cards"><span class="co-lbl">You</span>${cards(hand.you)}${hand.board?.length ? `<span class="co-lbl">Board</span>${cards(hand.board)}` : ''}</div>
      <p class="muted small">Judge your decisions, not whether you won. Guessing first, then checking, is how your own judgment gets better.</p>
      <div class="cz-rate"><button class="btn" data-act="well">Well</button><button class="btn" data-act="mostly">Mostly OK</button><button class="btn" data-act="badly">Made a mistake</button></div>
      <button class="linkish" data-act="skip">Just show me</button>`, {
      well: () => then(model.selfRate(r, 'well')), mostly: () => then(model.selfRate(r, 'mostly')), badly: () => then(model.selfRate(r, 'badly')),
      skip: () => { model.skipRate(); game.save(); then(null); } });
  }
  function ratingLine(c) {
    if (!c) return '';
    const W = { well: 'it went well', mostly: 'it was mostly OK', badly: 'you made a mistake' };
    const txt = c.match ? `You said ${W[c.rating]} — the coach agrees.`
      : c.over ? (c.actual === 'badly' ? `You thought ${W[c.rating]}, but there's a costly decision in here. That gap is the most useful thing a review can show you.` : `You thought ${W[c.rating]}; the coach sees something that could be better.`)
      : `You were harder on yourself than the coach: ${c.actual === 'well' ? 'these decisions were sound' : 'nothing here was costly'}.`;
    return `<p class="co-personal co-self">${esc(txt)}</p>`;
  }
  function reviewExtras(r, rating = null) {
    const f = model.d.focus;
    const focusHit = f && r.steps.some(st => st.ctx && TOPICS[f.topic].opp(st));
    const disputed = new Set(model.d.decisions.filter(x => x.disputed).map(x => x.id));
    setHooks({ dis: b => {
      const id = b.dataset.id;
      if (model.dispute(id)) { game.save(); onChange?.(); }
      b.outerHTML = '<span class="cz-disdone">Noted. This decision won\'t count against your record.</span>';
    } });
    return {
      top: `${ratingLine(rating)}${focusHit ? `<div class="co-focus">🎯 Your focus: <b>${esc(TOPICS[f.topic].title)}</b></div>` : ''}${(r.personal ?? []).filter(x => !(/^This came/.test(x) && r.moment?.paras.some(p => /after you lost/.test(p.text)))).map(x => `<p class="co-personal">${esc(x)}</p>`).join('')}`,
      step: st => `${st.history && !(st.pattern && /^Pattern:/.test(st.history)) ? `<p class="co-hist">📈 ${esc(st.history)}</p>` : ''}${(st.verdict === 'leak' || st.verdict === 'ok') && st.decId ? (disputed.has(st.decId) ? '<span class="cz-disdone">You disagreed with this one.</span>' : `<button class="cz-dis" data-cx="dis" data-id="${esc(st.decId)}">I disagree</button>`) : ''}`,
      close: st => st.verdict === 'ok' && (st.cost ?? 0) < .5,
      small: st => model.isSmall(st),
    };
  }
  // Structured debrief (rule 218): what went well, one thing to change, your plan
  function recapCard(c) {
    if (!c || !c.dec) return '';
    const lines = [`${c.dec} decision${c.dec === 1 ? '' : 's'} reviewed: ${pct(c.score)} correct${c.cost >= 2 ? `, mistakes costing roughly ${Math.round(c.cost)} big blinds (rough estimate)` : ''}.`];
    if (c.lesson) lines.push(`<b>The main thing to change:</b> ${esc(c.lesson.title.toLowerCase())}. Next time: “${esc(c.lesson.plan)}”`);
    if (c.focus && c.focus.n) lines.push(`<b>Your focus</b> (${esc(TOPICS[c.focus.topic].title.toLowerCase())}): ${c.focus.right} of ${c.focus.n} correct tonight.${c.focus.right < c.focus.n * .7 ? ' Not fixed yet.' : ''}`);
    if (c.plan) lines.push(`<b>Your plan after big losses:</b> kept ${c.plan.kept} of ${c.plan.kept + c.plan.broke} time${c.plan.kept + c.plan.broke === 1 ? '' : 's'} tonight.${c.plan.broke ? ' Broken plans are the ones that cost.' : ''}`);
    if (c.best) lines.push(`<b>Done right:</b> ${esc(c.best.title.toLowerCase())}.`);
    const ready = model.readySpots().length;
    const btns = [];
    if (c.focusOffer && TOPICS[c.focusOffer]) btns.push(`<button class="linkish" data-act="cfocus">Make “${esc(TOPICS[c.focusOffer].title.toLowerCase())}” my focus ›</button>`);
    if (c.tiltOffer && !model.d.tiltPlan) btns.push(`<p class="small">After big losses tonight your play got looser. A plan that helps: <i>“${esc(TILT_PLAN)}”</i></p><button class="linkish" data-act="ctilt">Use this plan ›</button>`);
    if (ready) btns.push('<button class="linkish" data-act="practice">Practice spots from tonight ›</button>');
    return `<div class="rc-coach"><div class="eyebrow">Coach's debrief</div>${lines.map(x => `<p>${x}</p>`).join('')}${btns.join('')}</div>`;
  }
  function recapActions(c) {
    return {
      cfocus: () => { if (c?.focusOffer) { model.setFocus(c.focusOffer); game.save(); toast(`Focus: ${TOPICS[c.focusOffer].title}`); onChange?.(); } },
      ctilt: () => { model.setTiltPlan(true); game.save(); toast('Plan set. I\'ll remind you right after a big loss.'); },
    };
  }
  return { renderTab, pickFocus, practice, askRating, reviewExtras, recapCard, recapActions, aiOn, aiWorthy, aiSlot, fillAI };
}
