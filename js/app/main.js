// The app: lobby, table, animations, your controls, logs and flags.
import { Game, Sitting, CASH_STAKES, LADDER, money, chipsFmt, PRESETS, CHIP_CHOICES, EVERY_CHOICES, LENGTHS, cleanStructure, BACKER, BANKROLL_MULT } from './game.js';
import { openStore, settled, dropHand } from './store.js';
import { Log } from './log.js';
import { portrait as humanPortrait, dealerPortrait } from './portrait.js';
import { alienPortrait, ALIENS, FAR_TABLE } from './aliens.js';
const portrait = (look, size, opts) => look?.alien ? alienPortrait(look, size) : humanPortrait(look, size, opts);
import { venueById, applyVenue, VENUES } from './venues.js';
import { RANKS, rank, suit, describeHand, whyWon } from '../engine/cards.js';
import { sfx, unlockAudio, setSound, hush } from './sound.js';
import { SessionTracker, pickMoments, storyHand, sessionStats, replaySteps } from './recap.js';
import { attachHaptics, setHaptics } from './haptics.js';
import { CoachTracker, reviewHand, tallyReview, sessionPatterns, cardTxt, isRoutine, describeShown } from './coach.js';
import { tablePatterns, habitsOf } from './opponents.js';
import { foldIn } from './book.js';
import { purse } from './purse.js';
import { YouModel } from './coachmodel.js';
import { makeCoachUI } from './coachui.js';
import { glossify, bindGlossary } from './glossary.js';
import { rabbitOutcome, rabbitFee, apWantsRabbit, talkKind, rabbitFacts, rabbitAsk, rabbitReact, rabbitBystander } from './rabbit.js';

const $ = id => document.getElementById(id);
// your saved game: read before anything else starts. If a newer copy exists but the phone can't hand it over, stop here rather than
// start from an older one and overwrite it.
let saved = null;
try { saved = await openStore(); }
catch (e) { document.body.innerHTML = '<div style="padding:30vh 28px 0;text-align:center;font:17px/1.5 system-ui;color:#eee"><b>Your game is safe, but the phone couldn\'t open it just now.</b><p>Close the app completely, then open it again.</p></div>'; throw e; }
let hurry = false;      // putting an open hand back on the table: no waiting, no sounds, no speech bubbles
const sleep = ms => hurry ? Promise.resolve() : new Promise(r => setTimeout(r, ms));
// freeze monitor: notices when the app stops ticking (or a step runs long) and notes what it was doing,
// plus where your recent taps landed, so a "the app froze" flag shows exactly what happened
const diag = {
  phase: 'starting', stalls: [], taps: [], lastTick: performance.now(), wasHidden: false, lastProgress: performance.now(), pending: [], dead: [],
  note(kind, ms, phase = this.phase, more = {}) { const e = { kind: 'stall', what: kind, ms: Math.round(ms), phase, nowPhase: this.phase, hand: ui?.handId ?? null, at: Date.now(), screen: screenState(), ...more }; this.stalls.push(e); if (this.stalls.length > 20) this.stalls.shift(); try { log.put(e); } catch {} try { checkpoint(); } catch {} },
  slow(what, t0) { const ms = performance.now() - t0; if (ms > 800) this.note(what + ' took long', ms); },
  progress() { this.lastProgress = performance.now(); this.stuckNoted = false; },
  recentTaps() { const now = performance.now(); return this.taps.filter(t => now - t[0] < 90000).map(t => [Math.round((t[0] - now) / 1000) + 's', t[1], t[3] ? (t[2] ? 'worked' : 'did nothing') : '']); },
};
// what the screen looks like right now: which controls and overlays are showing, and whether iOS has shifted the page
function screenState() {
  const vis = id => { const e = document.getElementById(id); return e && !e.classList.contains('hidden') && e.getClientRects().length > 0; };      // (offsetParent is always null for panels fixed to the screen)
  const vv = window.visualViewport;
  return {
    showing: ['action-row', 'quick', 'pre-row', 'bet-panel', 'between', 'showmuck', 'scrim', 'modal', 'banner', 'toast'].filter(vis),
    sheets: [...document.querySelectorAll('.sheet:not(.hidden)')].map(e => e.id),
    busy: !!ui?.busy, handOver: !!ui?.handOver, yourTurn: !!curView, runout: !!ui?.runout, queue: ui?.queue?.length ?? 0,
    view: [innerWidth, innerHeight, Math.round(scrollY), vv ? Math.round(vv.offsetTop) : null, vv ? Math.round(vv.height) : null],
  };
}
/** the phone may close the app any moment: write down how much of this hand you've seen */
function noteOpenHand() { try { if (ui?.busy) sit?.noteHand(ui.shown); } catch { /* still starting up */ } }
function checkpoint() { if (typeof log === 'undefined') return; log.checkpoint({ version: VERSION, phase: diag.phase, trouble: diag.stalls.slice(-8), taps: diag.recentTaps().slice(-15), screen: screenState(), log: ui?.logLines?.slice(-15).map(l => l.replace(/<[^>]+>/g, '')) }); }
// 1) the app itself stops (nothing runs for a while)
setInterval(() => { const now = performance.now(), gap = now - diag.lastTick; diag.lastTick = now; const away = diag.wasHidden; if (document.visibilityState === 'visible') diag.wasHidden = false;   // the phone was locked or in another app: a pause there isn't a freeze
  if (gap > 2500 && !away && document.visibilityState === 'visible') diag.note('app stopped responding', gap, diag.tickPhase); diag.tickPhase = diag.phase; }, 500);
// 2) the app runs but the game isn't moving and nothing is waiting on you
setInterval(() => {
  if (document.visibilityState !== 'visible' || typeof sit === 'undefined' || !sit || !ui?.busy) return;
  const sc = screenState(), waitingOnYou = sc.yourTurn || sc.showing.some(x => ['between', 'showmuck', 'modal', 'banner'].includes(x)) || sc.sheets.length;
  const idle = performance.now() - diag.lastProgress;
  if (!waitingOnYou && idle > 20000 && !diag.stuckNoted) { diag.stuckNoted = true; diag.note('game not moving', idle); }
  if (sc.yourTurn && !sc.showing.includes('action-row') && !sc.showing.includes('bet-panel') && idle > 4000 && !diag.stuckNoted) { diag.stuckNoted = true; diag.note('your turn but no buttons', idle); }
}, 3000);
// 3) taps that don't do anything (e.g. something invisible covering the buttons, or the page shifted under your finger)
document.addEventListener('pointerdown', e => {
  const SEL = 'button, .pre, .act, .btn, [data-act], [data-stake]';
  const t = e.target, el = t.closest?.('[id]'); let btn = t.closest?.(SEL), covered = null;
  // a tap that lands on something else while a button sits right underneath it: something is covering the buttons
  if (!btn) { const under = document.elementsFromPoint?.(e.clientX, e.clientY) ?? []; const b = under.find(x => x !== t && x.matches?.(SEL)); if (b) { btn = b; covered = (t.id || t.className || t.tagName) + ''; } }
  const rec = [performance.now(), (t.tagName || '').toLowerCase() + (el ? '#' + el.id : '') + (typeof t.className === 'string' && t.className ? '.' + t.className.split(' ')[0] : ''), false];
  diag.taps.push(rec); if (diag.taps.length > 25) diag.taps.shift();
  if (btn) { rec[3] = btn; diag.pending.push(rec); setTimeout(() => { const i = diag.pending.indexOf(rec); if (i < 0) return; diag.pending.splice(i, 1); const now = performance.now(); diag.dead = diag.dead.filter(d => now - d < 15000); diag.dead.push(now); if (diag.dead.length >= 3 && !diag.deadNoted) { diag.deadNoted = true; setTimeout(() => diag.deadNoted = false, 30000); diag.note('taps not registering', 0, diag.phase, { tapAt: [Math.round(e.clientX), Math.round(e.clientY)], button: btn.id || btn.textContent.trim().slice(0, 20), coveredBy: covered, top: (document.elementFromPoint(e.clientX, e.clientY)?.outerHTML || '').slice(0, 160) }); } }, 1200); }
}, { capture: true, passive: true });
document.addEventListener('click', e => { for (const p of diag.pending.slice()) if (p[3]?.contains(e.target)) { p[2] = true; diag.pending.splice(diag.pending.indexOf(p), 1); } }, { capture: true });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { diag.wasHidden = true; checkpoint(); noteOpenHand(); } else diag.lastProgress = performance.now(); });
window.addEventListener('pagehide', () => { checkpoint(); noteOpenHand(); });
setInterval(() => { if (typeof sit !== 'undefined' && sit && ui?.busy) checkpoint(); }, 4000);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const boot = Date.now(), STYLES_SINCE = Date.UTC(2026, 11, 19, 17);
const VERSION = 'v2.40.1';
const APP_URL = 'https://gss-reaper.github.io/home-game-poker/';
const READ_LABEL = { bluffs_big: 'bluff with big bets', always_stabs: 'bet whenever checked to', folds_to_pressure: 'fold under pressure', calls_everything: 'call everything', raise_means_monster: 'only raise with a very strong hand', big_means_strong: 'bet big when strong', snap_is_weak: 'act fast when weak', tight_player: 'only play the best hands' };

const game = new Game(saved); saved = null;
game.saveFailed = () => toast('Your phone is out of storage, so this game isn\'t being saved. Free up some space.');
let coachModel = new YouModel(game.s);
let coachUI = null;   // built after the helpers below exist
// optional painted artwork: images/art.json lists what exists, e.g. {"portraits":{"Dot":"images/portraits/dot.jpg"},"rooms":{"kitchen":"..."},"dealer":"..."}
let ART = { portraits: {}, rooms: {}, dealer: null };
const artReady = fetch('images/art.json').then(r => r.ok ? r.json() : null).then(j => { if (j) ART = { portraits: {}, rooms: {}, ...j }; }).catch(() => {});
function faceHTML(nameKey, look, size) { const src = ART.portraits[nameKey]; return src ? `<img src="${esc(src)}" alt="">` : portrait(look, size, { bg: '#2a221c' }); }
function setRoomPhoto(venue) { const el = $('room-photo'); const src = ART.rooms[venue.id]; if (src) { el.style.backgroundImage = `url("${src}")`; el.classList.add('on'); } else el.classList.remove('on'); }
const log = new Log(); setTimeout(() => log.prune().catch(() => {}), 8000);
const recovered = log.recoverCheckpoint();
// (only mention it if something actually went wrong; closing the app mid-hand is normal)
if (recovered?.hand && recovered.trouble?.length) setTimeout(() => toast('Something went wrong last time; the details were saved to the logs'), 1500);
// iOS 26 home-screen bug: the window is shorter than the screen (by about the status bar's height) and the strip below is covered
function checkWindow() {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const short = standalone && screen.height - window.innerHeight > 30 && screen.height > screen.width;
  document.body.classList.toggle('short-window', short);
  diag.window = [window.innerHeight, screen.height];
}
checkWindow(); window.addEventListener('resize', () => setTimeout(checkWindow, 50));   // a hand that was cut off last time (app froze or was closed mid-hand) goes into the logs
let updatePending = false;   // a new version has been downloaded and is waiting for a quiet moment
let sit = null;              // current Sitting
let ui = null;               // per-sitting UI state

// ======================================================================= lobby
function difficultyName(x) { return x < .2 ? 'Kitchen-table amateurs' : x < .4 ? 'Weekend regulars' : x < .6 ? 'Mixed home game' : x < .8 ? 'Card-room crowd' : 'Casino regulars'; }
function skillName(x) { return x < .3 ? 'Amateurs' : x < .45 ? 'Home regulars' : x < .6 ? 'Mixed' : x < .75 ? 'Card-room' : 'Casino pros'; }

function renderLobby() {
  const S = game.settings;
  const venue = game.roomVenue();
  $('room-name').textContent = venue.name;
  artReady.then(() => { const src = ART.rooms[venue.id]; $('lobby-bg').style.backgroundImage = src ? `url("${src}")` : 'none'; });
  $('bankroll').textContent = money(game.bankroll);
  renderBacker();
  { const rc = game.s.lastRecap, el = $('last-recap'); el.classList.toggle('hidden', !rc);
    if (rc) el.innerHTML = `<span><span class="eyebrow">Last time · ${esc(rc.venue)}</span><br><b>${esc(rc.headline || '')}</b> <span class="muted small">· ${rc.stats.hands} hands</span></span><span class="badge">Recap ›</span>`; }
  // stakes
  $('stakes').innerHTML = CASH_STAKES.map(st => {
    const ok = game.canEnter(st.buyIn);
    return `<button class="item ${ok ? '' : 'locked'}" data-stake="${st.id}" ${ok ? '' : 'disabled'}>
      <div class="grow"><div class="title">${st.label}</div><div class="sub">Buy-in ${money(st.buyIn)} · 6 players${ok ? '' : ` · needs a ${money(game.needFor(st.buyIn))} bankroll`}</div></div>
      <div class="right">${ok ? '<span class="badge">Sit down ›</span>' : '<span class="badge">🔒</span>'}</div></button>`;
  }).join('');
  // ladder
  const un = game.s.ladder.unlocked;
  $('ladder').innerHTML = LADDER.map(L => {
    const open = L.level <= un, ticket = open && game.hasTicket(L.level), ok = open && (ticket || game.canEnter(L.buyIn));
    const best = game.s.ladder.history.filter(h => h.level === L.level).reduce((a, h) => Math.min(a, h.place), 9);
    const dots = Array.from({ length: 5 }, (_, i) => `<i class="${L.skill >= .22 + i * .15 ? 'on' : ''}"></i>`).join('');
    return `<button class="item ${open ? '' : 'locked'} ${L.level === un ? 'current' : ''}" data-level="${L.level}" ${ok ? '' : 'disabled'}>
      <div class="rung" style="background:${ART.rooms[VENUES[L.level - 1].id] ? `linear-gradient(#0005,#0005), url('${ART.rooms[VENUES[L.level - 1].id]}') center 40%/cover` : `radial-gradient(circle at 50% 40%, ${VENUES[L.level - 1].felt}, #0008 140%)`};box-shadow:0 0 0 3px ${VENUES[L.level - 1].rail}, 0 0 0 4px #0006">${L.level}</div>
      <div class="grow"><div class="title">${esc(VENUES[L.level - 1].name)}</div>
        <div class="sub">Buy-in ${money(L.buyIn)} · 1st ${money(L.prizes[0])} · 2nd ${money(L.prizes[1])}</div>
        <div class="sub"><span class="dots">${dots}</span> ${skillName(L.skill)}${best < 9 ? ` · best finish: ${ordinal(best)}` : ''}</div>
        ${game.s.ladder.streak?.level === L.level && L.level < LADDER.length ? `<div class="sub">🔥 Won the last one: win again for a free seat at level ${L.level + 1}</div>` : ''}
        ${ticket ? `<div class="sub">🎟 You've won a free seat here</div>` : open && !ok ? `<div class="sub warn">Needs a ${money(game.needFor(L.buyIn))} bankroll to enter${L.level > 1 ? `, or win level ${L.level - 1} twice in a row` : ''}${L.level === un && L.level > 1 && game.backer.owed && game.s.ladder.history.some(h => h.level === un && !h.free) ? `. ${BACKER.name} will stake you here again once you've paid him off` : ''}</div>` : ''}</div>
      <div class="right">${!open || !ok ? '<span class="badge">🔒</span>' : `<span class="badge">${ticket ? 'Free seat ›' : 'Play ›'}</span>`}</div></button>`;
  }).join('');
  if (game.s.secret?.aliens) {
    const F = game.farLevel(), wins = game.s.secret.farWins ?? 0;
    $('ladder').insertAdjacentHTML('afterbegin', `<button class="item far-card" data-level="far">
      <div class="rung far-rung">${ART.portraits['The Hum'] ? `<img src="${esc(ART.portraits['The Hum'])}" alt="">` : alienPortrait({ alien: 'jelly', hue: 200 }, 44)}</div>
      <div class="grow"><div class="title">${FAR_TABLE.name}</div><div class="sub">By invitation · free entry · 1st ${money(F.prizes[0])} · 2nd ${money(F.prizes[1])}</div>
      <div class="sub">Not from around here${wins ? ` · won ${wins}×` : ''}</div></div><div class="right"><span class="badge">Play ›</span></div></button>`);
  }
  // settings
  $('set-difficulty').value = S.difficulty; $('difficulty-label').textContent = difficultyName(S.difficulty);
  $('set-seven').checked = S.sevenDeuce; $('set-testing').checked = S.testing;
  $('set-autodeal').checked = S.autoDeal; $('set-large').checked = !!S.largeText; document.body.classList.toggle('large', !!S.largeText); $('set-dealer').checked = !!S.showDealer; $('set-sound').checked = S.sound !== false; $('set-haptics').checked = S.haptics === true; $('set-coach').checked = !!S.coach; $('set-talk').value = S.talk ?? 'quiet'; $('set-rabbit').value = S.rabbit ?? 'bb'; $('set-speed').value = S.speed; $('set-name').value = S.humanName;
  const c = game.s.career;
  $('career').innerHTML = `Hands played: ${c.hands.toLocaleString()}<br>Net result: ${money(c.net)}<br>Tournaments: ${c.tourneys} (cashed ${c.cashes}, won ${c.wins})<br>Stakes from ${BACKER.name}: ${game.backer.stakes}${game.backer.owed ? ` (still owe ${money(game.backer.owed)})` : ''}<br>Players you know: ${game.s.roster.filter(r => r.relations?.[S.humanName]).length}`;
  log.count().then(n => { $('log-count').textContent = `${n} entries`; });
  $('version').textContent = VERSION;
  applyVenue(document.documentElement, venue);
}
function renderPlayers() {
  const S = game.settings;
  const recs = game.s.roster.slice().sort((a, b) => (b.relations?.[S.humanName]?.sessions ?? -1) - (a.relations?.[S.humanName]?.sessions ?? -1) || a.char.name.localeCompare(b.char.name));
  $('players').innerHTML = recs.map(r => {
    const rel = r.relations?.[S.humanName];
    const met = rel ? `${rel.sessions + 1} game${rel.sessions ? 's' : ''}` : 'not met yet';
    const op = rel ? (rel.mods || []).reduce((a, m) => a + (m.value || 0), 0) : 0;
    const mood = !rel ? '' : op > 15 ? 'likes you' : op < -15 ? 'has it in for you' : '';
    return `<button class="face-card ${rel ? '' : 'stranger'}" data-name="${esc(r.char.name)}">
      <div class="face-img">${ART.portraits[r.char.name] ? `<img src="${esc(ART.portraits[r.char.name])}" alt="">` : portrait(r.char.look, 64)}</div>
      <div class="face-name">${esc(r.char.name)}</div><div class="face-sub">${esc(met)}${mood ? ' · ' + mood : ''}</div></button>`;
  }).join('');
}
let backerDismissed = false;
// every stake Sal gave you and every payment back, newest first
async function backfillSal() {
  // payments made before the book existed are rebuilt from the play logs on this phone (stakes weren't logged, so they stay a total)
  const b = game.backer; if (b.backfilled) return; b.backfilled = true;
  try {
    const ents = (await log.all()).sort((x, y) => x.at - y.at); let last = null; const add = [];
    for (const e of ents) {
      if (e.kind === 'session') last = e.info;
      const r = e.kind === 'event' && e.ev?.type === 'session_end' ? e.ev.result : null;
      if (!r?.backerPaid) continue;
      const note = r.place ? `Level ${last?.cfg?.level ?? '?'} tournament, ${r.place === 1 ? '1st' : '2nd'} place` : `Cash game${last?.cfg?.label ? ' ' + last.cfg.label : ''}, up ${money(r.net)}`;
      add.push({ at: e.at, type: 'repay', amount: r.backerPaid, won: r.place ? r.prize : r.net, owedAfter: null, note });
    }
    const have = new Set((b.history ?? []).map(h => h.type + h.amount + Math.round(h.at / 60000)));
    b.history = [...add.filter(h => !have.has(h.type + h.amount + Math.round(h.at / 60000))), ...(b.history ?? [])].sort((x, y) => x.at - y.at);
    game.save();
  } catch { b.backfilled = false; }
}
async function showSalLedger() {
  await backfillSal();
  const b = game.backer, hist = (b.history ?? []).slice().reverse();
  const when = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ', ' + new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const known = (b.history ?? []).reduce((a, h) => { a[h.type] += h.amount; if (h.type === 'stake') a.n++; return a; }, { stake: 0, repay: 0, n: 0 });
  const earlier = { lent: b.lent - known.stake, repaid: b.repaid - known.repay, n: b.stakes - known.n };
  const rows = hist.map(h => `<div class="sal-row ${h.type}"><div><div class="sal-what">${h.type === 'stake' ? `${BACKER.name} staked you` : 'You paid back'}</div><div class="sal-note">${esc(h.note || '')}${h.type === 'stake' ? ` · you owe back ${money(h.owe)}` : h.won ? ` · half of ${money(h.won)}` : ''}</div><div class="sal-when">${when(h.at)}</div></div>
    <div class="sal-amt">${h.type === 'stake' ? '+' : '−'}${money(h.amount)}<div class="sal-left">${h.owedAfter == null ? '' : h.owedAfter ? 'owe ' + money(h.owedAfter) : 'paid off'}</div></div></div>`).join('');
  const early = earlier.n > 0 || earlier.repaid > 0 ? `<div class="sal-row early"><div><div class="sal-what">Before this list started</div><div class="sal-note">${earlier.n} stake${earlier.n === 1 ? '' : 's'} totalling ${money(earlier.lent)}${earlier.repaid > 0 ? `; you paid back ${money(earlier.repaid)}` : ''}</div></div></div>` : '';
  modal(`<button class="modal-x" data-act="close" aria-label="Close">✕</button><h2>${BACKER.name}'s book</h2>
    <div class="sal-sum"><div><b>${money(b.lent)}</b><span>staked to you</span></div><div><b>${money(b.repaid + b.owed)}</b><span>to pay back (1.5×)</span></div><div><b>${money(b.repaid)}</b><span>paid so far</span></div><div><b>${money(b.owed)}</b><span>still owed</span></div></div>
    <p class="small muted">${b.stakes} stake${b.stakes === 1 ? '' : 's'}. Sal's terms: every dollar he stakes you comes back as $1.50, paid from half of what you win. ${money(b.repaid + b.owed)} − ${money(b.repaid)} paid = ${money(b.owed)} left.</p>
    <div class="sal-list">${rows}${early || (rows ? '' : '<p class="muted">Nothing yet.</p>')}</div>
    <button class="btn primary wide" data-act="close" style="margin-top:12px">Done</button>`, {});
}
function renderBacker() {
  const o = game.backerOffer(), b = game.backer;
  $('debt').classList.toggle('hidden', !b.owed && !b.stakes);
  $('debt').innerHTML = b.owed ? `You owe ${BACKER.name} <b>${money(b.owed)}</b>. Half of your winnings go to him until it's paid. <span class="debt-more">See all ›</span>`
    : `You're square with ${BACKER.name}. <span class="debt-more">History ›</span>`;
  $('debt').onclick = showSalLedger;
  const show = !!o && !backerDismissed;
  $('backer').classList.toggle('hidden', !show);
  if (!show) return;
  const rec = game.s.roster.find(r => r.char.name === BACKER.name);
  $('backer-face').innerHTML = ART.portraits[BACKER.name] ? `<img src="${esc(ART.portraits[BACKER.name])}" alt="">` : portrait(rec?.char.look ?? { sex: 'm', age: 70, hat: 'fedora', hair: 'bald' }, 56);
  const lines = o.stakes === 0 ? [`Running low, kid? I'll put you back in the game.`, `I've seen you play. I'll stake you.`]
    : o.stakes === 1 ? [`Again? Alright. One more time.`, `You burned through my money already? Fine.`]
    : [`This is getting to be a habit.`, `Last time I'm saying yes. Probably.`, `You know you still owe me, right?`];
  $('backer-say').textContent = `“${lines[o.stakes % lines.length]}”`;
  $('backer-terms').innerHTML = `${BACKER.name} gives you <b>${money(o.amount)}</b>: enough to play level ${o.level} again.${o.top && o.level > 1 ? ` He'll only do this at your top level while you owe him nothing.` : ''} You pay back <b>${money(o.owe)}</b> out of half your future winnings.`;
}
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');

function bindLobby() {
  document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === t));
    ['cash', 'ladder', 'players', 'coach', 'settings'].forEach(k => $('tab-' + k).classList.toggle('hidden', k !== t.dataset.tab));
    if (t.dataset.tab === 'players') artReady.then(renderPlayers);
    if (t.dataset.tab === 'coach') renderCoachTab();
  });
  $('stakes').onclick = e => { const b = e.target.closest('[data-stake]'); if (b && !b.disabled) startSitting('cash', { stake: CASH_STAKES.find(s => s.id === b.dataset.stake) }); };
  $('ladder').onclick = e => { const b = e.target.closest('[data-level]'); if (b && !b.disabled) b.dataset.level === 'far' ? confirmFar() : confirmTourney(+b.dataset.level); };
  $('players').onclick = e => { const b = e.target.closest('[data-name]'); if (b) openLobbyPlayer(b.dataset.name); };
  $('btn-backer').onclick = () => { const o = game.takeStake(); if (o) { renderLobby(); toast(`${BACKER.name} stakes you ${money(o.amount)}. Don't make him regret it.`); } };
  $('btn-backer-no').onclick = () => { backerDismissed = true; renderBacker(); };
  const S = new Proxy({}, { get: (_, k) => game.settings[k], set: (_, k, v) => { game.settings[k] = v; return true; } });   // always the current game's settings, also after "Start over"
  $('set-difficulty').oninput = e => { S.difficulty = +e.target.value; $('difficulty-label').textContent = difficultyName(S.difficulty); game.save(); };
  $('set-seven').onchange = e => { S.sevenDeuce = e.target.checked; game.save(); };
  $('set-testing').onchange = e => { S.testing = e.target.checked; game.save(); };
  $('set-dealer').onchange = e => { S.showDealer = e.target.checked; game.save(); };
  $('set-large').onchange = e => { S.largeText = e.target.checked; document.body.classList.toggle('large', S.largeText); game.save(); };
  $('set-autodeal').onchange = e => { S.autoDeal = e.target.checked; game.save(); };
  document.querySelectorAll('#pre-row .pre').forEach(b => b.onclick = () => { ui.pre = ui.pre === b.dataset.pre ? null : b.dataset.pre; updatePre(); });
  $('set-talk').onchange = e => { S.talk = e.target.value; if (sit) sit.director.level = S.talk; game.save(); };
  $('set-coach').onchange = e => { S.coach = e.target.checked; game.save(); };
  $('set-rabbit').onchange = e => { S.rabbit = e.target.value; game.save(); updateRabbitBtn(); };
  $('btn-coach').onclick = () => showCoach();
  $('btn-rabbit').onclick = () => rabbitYou();
  $('btn-coach-log').onclick = () => { closeSheets(); showCoach(); };
  $('set-haptics').onchange = e => { S.haptics = e.target.checked; setHaptics(S.haptics); game.save(); };
  $('last-recap').onclick = () => showRecap(game.s.lastRecap);
  $('set-sound').onchange = e => { S.sound = e.target.checked; setSound(S.sound); game.save(); if (S.sound) { unlockAudio(); sfx.chips(3); } };
  $('set-speed').oninput = e => { S.speed = +e.target.value; game.save(); };
  $('set-name').onchange = e => {
    const v = e.target.value.trim().slice(0, 14); if (!v || v === game.settings.humanName) { e.target.value = game.settings.humanName; return; }
    if (game.nameTaken(v)) { toast(`There's already a player called ${v}. Pick another name so nobody mixes you up.`); e.target.value = game.settings.humanName; return; }
    game.setHumanName(v); toast(`You're ${v} now. Everyone still remembers you.`);
  };
  $('btn-export').onclick = async () => {
    let prep; try { prep = await log.prepareExport({ state: game.s }); } catch (e) { return toast('Couldn\'t gather the logs: ' + e.message); }
    modal(`<h2>Logs ready</h2><p>${prep.hands} hands · ${prep.kb} KB.<br>Tap <b>Share</b>, then pick <b>Drive</b> (or Mail, Messages, Save to Files).</p>
      <button class="btn primary" data-act="share">Share…</button><button class="btn" data-act="copy">Copy as text instead</button><button class="btn" data-act="no">Cancel</button>`, {
      share: () => log.share(prep).then(() => toast('Sent. Thanks!'), e => { if (e.name !== 'AbortError') toast('Sharing didn\'t work here — try "Copy as text" and paste it into a message.'); }),
      copy: () => log.copy(prep).then(() => toast('Copied. Paste it into a message.'), () => toast('Couldn\'t copy — the log may be too big.')),
    });
  };
  $('btn-share').onclick = async () => {
    const text = 'Come play Adaptive AI Poker with me. Open this on your phone and it will show you how to add it to your Home Screen. (On an iPhone, use Safari.)';
    try {
      if (navigator.share) await navigator.share({ title: 'Adaptive AI Poker', text, url: APP_URL });
      else { await navigator.clipboard.writeText(APP_URL); toast('Link copied. Paste it into a message.'); }
    } catch (e) { if (e.name !== 'AbortError') modal(`<h2>Share this link</h2><p style="user-select:text;-webkit-user-select:text;word-break:break-all">${APP_URL}</p><button class="btn primary" data-act="ok">Done</button>`, {}); }
  };
  // a copy of the whole game as a file: for a new phone, or if this one ever loses it
  $('btn-backup').onclick = async () => {
    const day = new Date().toISOString().slice(0, 10), f = new File([JSON.stringify({ app: 'Adaptive AI Poker backup', version: VERSION, at: Date.now(), state: game.s })], `adaptive-ai-poker-backup-${day}.txt`, { type: 'text/plain' });
    try {
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: 'Adaptive AI Poker backup' });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }
      toast('Backup made. Keep it somewhere safe, like iCloud Drive.');
    } catch (e) { if (e.name !== 'AbortError') toast('Couldn\'t make the backup: ' + e.message); }
  };
  $('btn-restore').onclick = () => $('restore-file').click();
  $('restore-file').onchange = async e => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
    let j = null; try { j = JSON.parse(await file.text()); } catch { }
    const s = j?.state, ok = s && Array.isArray(s.roster) && s.roster.length > 4 && s.roster.every(r => r?.char?.name) && Number.isFinite(s.bankroll) && s.ladder?.history && s.career && s.settings;
    if (!ok) return toast('That file isn\'t a Adaptive AI Poker backup.');
    const when = j.at ?? Date.parse(j.exportedAt) ?? s.savedAt;
    modal(`<h2>Restore this backup?</h2><p>${when ? `From ${esc(new Date(when).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }))}. ` : ''}Bankroll ${money(s.bankroll)}, ${Number(s.career.hands || 0).toLocaleString()} hands played, ${s.roster.length} players.</p>
      <p>It replaces the game on this phone (bankroll ${money(game.bankroll)}, ${game.s.career.hands.toLocaleString()} hands).</p>
      <button class="btn danger-outline" data-act="yes">Replace with the backup</button><button class="btn" data-act="no">Cancel</button>`,
    { yes: async () => { s.savedAt = Math.max(s.savedAt ?? 0, game.s.savedAt ?? 0); game.load(s); await settled(); location.reload(); } });
  };
  $('btn-reset').onclick = () => modal(`<h2>Start over?</h2><p>This erases your bankroll, your ladder progress, and everything the players remember about you. Your logs are kept.</p>
    <button class="btn danger-outline" data-act="yes">Erase everything</button><button class="btn" data-act="no">Cancel</button>`, { yes: () => { game.reset(); coachModel = new YouModel(game.s); coachUI = buildCoachUI(); renderLobby(); } });
}

function confirmFar() {
  const F = game.farLevel(), seen = game.s.aliens?.length ? ' They remember you.' : '';
  modal(`<div class="eyebrow">Secret tournament</div><h2>${FAR_TABLE.name}</h2><p>${FAR_TABLE.blurb}${seen}</p>
    <p>No buy-in: the card was the invitation.<br>1st wins ${money(F.prizes[0])} · 2nd wins ${money(F.prizes[1])}.</p>
    <div id="structure"></div>
    <button class="btn primary" data-act="go">Take a seat</button><button class="btn" data-act="no">Not tonight</button>`,
  { go: () => startSitting('tourney', { level: 'far', structure: keepStructure(pick()) }) });
  const pick = structurePicker();
}
function confirmTourney(level) {
  const L = LADDER[level - 1];
  modal(`<div class="eyebrow">Level ${L.level} · ${esc(VENUES[L.level - 1].name)}</div><h2>${money(L.buyIn)} tournament</h2>
    <p>1st wins ${money(L.prizes[0])} · 2nd wins ${money(L.prizes[1])}.<br>Six players. Opponents: ${skillName(L.skill).toLowerCase()}.</p>
    <div id="structure"></div>
    ${game.hasTicket(level) ? `<p>🎟 You won a free seat here by winning the level ${level - 1} tournament twice in a row.</p><button class="btn primary" data-act="free">Use your free seat</button>` : `<button class="btn primary" data-act="go">Pay ${money(L.buyIn)} and play</button>`}<button class="btn" data-act="no">Not now</button>`,
  { go: () => startSitting('tourney', { level, structure: keepStructure(pick()) }), free: () => startSitting('tourney', { level, ticket: true, structure: keepStructure(pick()) }) });
  const pick = structurePicker();
}
/** the choice of how long a tournament runs, inside the sheet that starts one. Returns a function that says what's picked. */
function structurePicker() {
  let x = cleanStructure(game.settings.structure);
  const host = $('structure'), seg = (key, label, list, on) => `<div class="seg" role="group" aria-label="${label}" style="--n:${list.length}">${list.map(([v, t]) => `<button type="button" data-${key}="${v}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
  const draw = () => {
    host.innerHTML = `${seg('kind', 'Length', [['quick', 'Quick'], ['standard', 'Standard'], ['long', 'Long'], ['custom', 'Custom']], x.kind)}
      ${x.kind === 'custom' ? `<div class="seg-label">Starting chips</div>${seg('chips', 'Starting chips', CHIP_CHOICES.map(c => [c, chipsFmt(c)]), x.chips)}
      <div class="seg-label">Hands before the blinds go up</div>${seg('every', 'Hands before the blinds go up', EVERY_CHOICES.map(e => [e, e || 'Never']), x.every)}` : ''}
      <div class="structure-note" aria-live="polite">${structureText(x)}</div>`;
    glossify(host.querySelector('.structure-note'));
  };
  host.onclick = e => {
    const d = e.target.closest('.seg button')?.dataset; if (!d) return;
    if (d.kind) x = d.kind === 'custom' ? { ...x, kind: 'custom' } : { kind: d.kind, ...PRESETS[d.kind] };   // Custom starts from whatever was picked before it
    if (d.chips) x.chips = +d.chips;
    if (d.every) x.every = +d.every;
    draw();
    host.querySelector(d.kind ? `[data-kind="${d.kind}"]` : d.chips ? `[data-chips="${d.chips}"]` : `[data-every="${d.every}"]`)?.focus({ preventScroll: true });
  };
  draw(); return () => x;
}
const keepStructure = x => { game.settings.structure = { ...x }; return x; };
function structureText({ chips, every }) {
  const n = LENGTHS[every][CHIP_CHOICES.indexOf(chips)], near = Math.round(n / 5) * 5;
  const feel = !every ? 'This can run for hundreds of hands. You can stop and come back to it.'
    : n < 55 ? 'Over quickly. The blinds soon eat into your chips, so you can\'t wait long for good cards.'
    : n < 80 ? 'A steady pace, with some time to wait for good cards.'
    : n < 110 ? 'Plenty of time to wait for good cards and get to know the other players.'
    : 'A long night. Lots of time to wait, and to learn how everyone plays.';
  return `<b>${chipsFmt(chips)} chips each</b> (${chips / 20} big blinds). ${every ? `The blinds go up every ${every} hands. Usually about ${near} hands until someone wins.` : 'The blinds stay at 10/20 and never go up.'}<br>${feel}`;
}

// ======================================================================= table setup
const SEAT_POS = [[50, 90], [10, 68], [10, 36], [27, 14], [73, 14], [90, 52]];   // % of the felt area
const CENTER = [50, 47];
// shown cards go where that player's face-down cards were, right beside them (pixel offsets from the seat)
// beside each portrait, never over it, and clear of the "Wins" label above the portrait
const FRONT_OFF = [[0, 0], [62, 22], [62, 22], [-60, -4], [60, -4], [-60, 100]];
// where each player's bet sits, clear of the board and of each other: the top two players' bets go straight below them,
// a row above the upper-left player's (they used to share one row and pile up)
const BET_POS = [[52, 75], [40, 66], [36, 36], [27, 27], [73, 27], [70, 62]];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function resumeSitting(snap) {
  const cfg = snap.mode === 'cash' ? { stake: CASH_STAKES.find(x => x.id === snap.stakeId), resume: snap } : { level: snap.level, resume: snap };
  startSitting(snap.mode, cfg);
}
function startSitting(mode, cfg) {
  const before = { bankroll: game.s.bankroll, tickets: { ...game.tickets } };
  try { sit = new Sitting(game, mode, cfg, log); }
  catch (e) {
    if (cfg.resume && game.openHand()) { console.warn('open hand', e); dropHand(); return startSitting(mode, cfg); }      // the hand can't be put back: carry on from before it
    console.error(e); toast('Could not start: ' + e.message);
    log.flag('bug', 'could not start: ' + e.message, { stack: String(e.stack).slice(0, 800) }); sit = null;
    if (cfg.resume) game.settleAbandoned({ refund: true });      // chips go back to your bankroll; a tournament entry is refunded
    else { game.s.bankroll = before.bankroll; game.s.tickets = before.tickets; game.s.current = null; game.save(); }
    renderLobby(); return;
  }
  sit.director.fmt = c => (mode === 'tourney' ? chipsFmt(c) : money(c));
  ui = { coach: new CoachTracker(structuredClone(game.s.book ?? {})).load(cfg.resume?.coach), session: new SessionTracker({ mode, label: mode === 'cash' ? cfg.label ?? '' : 'Level ' + (cfg.level ?? '') }), mode, potBase: 0, bets: {}, hands: [], logLines: [], handId: null, busy: false, leaveAfter: false, waiting: null, handOver: true, folded: new Set() };
  sit.table.listeners.push(ev => ui.queue.push(ev));
  ui.queue = [];
  try { coachModel.startSession({ mode, sid: log.sid }); } catch (e) { console.warn('coach session', e); }
  $('lobby').classList.add('hidden'); $('table-screen').classList.remove('hidden');
  const venue = venueById(sit.venueId);
  applyVenue(document.documentElement, venue);
  $('venue-name').textContent = venue.name;
  const dl = ART.dealers?.length ? ART.dealers[VENUES.indexOf(venue) % ART.dealers.length] : ART.dealer;
  $('dealer').classList.toggle('hidden', !game.settings.showDealer);
  $('dealer').innerHTML = dl ? `<img src="${esc(dl)}" alt="Dealer" style="width:100%;height:100%;object-fit:cover">` : dealerPortrait(118, venue);
  artReady.then(() => setRoomPhoto(venue));
  buildSeats();
  setBlindsLabel();
  showBetween(false);
  hideControls();
  $('you-cards').innerHTML = '';
  $('board').innerHTML = ''; $('pot-amt').textContent = fmt(0); $('table-msg').textContent = venue.blurb;
  // greetings
  const here = sit;
  (async () => {
    await sleep(500);
    for (const g of here.greetings) { if (sit !== here) return; bubble(g.seat, g.text); addLog(`<span class="chat">${esc(name(g.seat))}: “${esc(g.text)}”</span>`); await sleep(1300); }
    await sleep(400);
    if (sit === here) nextHand();      // (you may have left already)
  })();
}

const fmt = c => sit?.mode === 'tourney' ? chipsFmt(c) : money(c);
const name = s => sit.table.players[s].name;

async function blindsBanner(n) {
  const el = document.createElement('div'); el.className = 'banner';
  el.innerHTML = `<div class="banner-kicker">Level ${n.level + 1}</div><div class="banner-title">Blinds up</div><div class="banner-sub">${fmt(n.sb)} / ${fmt(n.bb)}</div>`;
  $('table-screen').appendChild(el);
  $('blinds').classList.add('pulse'); setTimeout(() => $('blinds').classList.remove('pulse'), 3000);
  sfx.alert();
  await sleep(2300); el.classList.add('out'); await sleep(450); el.remove();
}
function setBlindsLabel() {
  const t = sit.table;
  let s = `Blinds ${fmt(t.sb)}/${fmt(t.bb)}`;
  if (sit.mode === 'tourney') {
    const left = sit.blindsUpIn();
    s += left ? ` · up in ${left}` : '';
    const ts = sit.tourneyState(); s = `${ts.alive} left · ` + s;
  }
  $('blinds').textContent = s;
}

function buildSeats() {
  const S = game.settings;
  $('seats').innerHTML = sit.table.players.map((p, i) => {
    const [x, y] = SEAT_POS[i];
    const ap = i ? sit.aps[i - 1] : null;
    const edge = x < 20 ? 'edge-left' : x > 80 ? 'edge-right' : '';
    if (i && sit.empty?.[i] !== undefined) return `<div class="seat empty ${edge}" id="seat-${i}" data-seat="${i}" style="left:${x}%;top:${y}%"><div class="face"></div><div class="plate"><div class="name">Empty seat</div><div class="stack"></div></div></div>`;
    return `<div class="seat ${edge}" id="seat-${i}" data-seat="${i}" style="left:${x}%;top:${y}%">
      <div class="status hidden"></div>
      <div class="face">${i ? faceHTML(ap.name, ap.char.look, 50) : youFace()}</div>
      <div class="think"><i></i><i></i><i></i></div>
      <div class="cards mini ${i === 3 ? 'right' : i === 4 ? 'left' : x > 50 ? 'right' : 'left'}"></div>
      <div class="plate"><div class="name">${esc(p.name)}</div><div class="stack"></div>${ap && S.testing ? `<div class="type">${esc(ap.char.archLabel)}</div>` : ''}</div>
    </div>`;
  }).join('') + `<div class="btn-dealer" id="dbtn" style="display:none">D</div>`;
  document.querySelectorAll('.seat').forEach(el => el.onclick = () => { const s = +el.dataset.seat; if (s === 0) offerChips(); else if (!el.classList.contains('empty')) openPlayer(s); });
  $('fx').innerHTML = ''; if ($('fronts')) $('fronts').innerHTML = '';
  updateStacks(sit.table.stacks);
}
/** cash games: tap your own seat between hands to top your stack back up */
function offerChips() {
  const add = sit?.chipsToAdd() ?? 0; if (!add) return;
  if (ui.busy || !ui.handOver) return toast('You can add chips between hands.');
  if (!game.canAfford(add)) return toast(`Topping up takes ${money(add)}, and your bankroll is ${money(game.bankroll)}.`);
  modal(`<h2>Add chips?</h2><p>You have ${money(sit.humanStack)}. Adding ${money(add)} from your bankroll brings you back to a full ${money(sit.stake.buyIn)}. (Bankroll: ${money(game.bankroll)})</p>
    <button class="btn primary" data-act="add">Add ${money(add)}</button><button class="btn" data-act="no">Not now</button>`,
  { add: () => { if (ui.busy) return; const n = sit.addChips(); if (n) { updateStacks(sit.table.stacks); addLog(`You add ${money(n)}`); sfx.chips(4); } } });
}
function youFace() {
  // you: a plain dark silhouette, no drawn face
  return `<svg viewBox="0 0 100 100" width="50" height="50" aria-hidden="true"><defs><radialGradient id="yb" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="#3a2e24"/><stop offset="1" stop-color="#120d0a"/></radialGradient></defs>
    <rect width="100" height="100" fill="url(#yb)"/><circle cx="50" cy="40" r="17" fill="#0b0908"/><path d="M14 104 C16 78 32 66 50 66 C68 66 84 78 86 104Z" fill="#0b0908"/></svg>`;
}
function youLook() { return { sex: 'm', age: 40, hair: 'short', hairColor: '#3b2a1e', skin: 1, shirt: '#e9c46a' }; }
const seatEl = s => $('seat-' + s);
function updateStacks(stacks) {
  myChips(stacks[0]);
  stacks.forEach((v, i) => stackChips(i, v));
  stacks.forEach((v, i) => { const el = seatEl(i)?.querySelector('.stack'); if (seatEl(i)?.classList.contains('empty')) { if (el) el.textContent = ''; return; } if (el) el.textContent = v > 0 ? fmt(v) : (sit.mode === 'tourney' ? 'Out' : 'Busted'); seatEl(i)?.classList.toggle('out', v <= 0 && ui.handOver); });
}
// ---- your money, one tap away during a game. It uses the chips you can see on the table, never the engine's own count,
// which may already know how the hand ends.
function myChips(v) {
  ui.chips = v; const p = purse(game, sit, v);
  $('btn-purse').textContent = `${money(p.total)} ›`;
  if (!$('sheet-purse').classList.contains('hidden')) renderPurse();
}
function renderPurse() {
  const p = purse(game, sit, ui.chips ?? sit.table.stacks[0]), cash = p.mode === 'cash', el = $('sheet-purse');
  const inPot = cash && ui.busy && !ui.handOver ? Math.max(0, (ui.startStacks?.[0] ?? 0) - p.chips) : 0;
  const row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`;
  const level = x => {
    const have = Math.min(1, p.total / x.need), todo = [];
    if (x.unlock) todo.push(`Finish 1st or 2nd at level ${x.unlock} to unlock it.`);
    if (x.short) todo.push(`It takes a ${money(x.need)} bankroll, so you need <b>${money(x.short)} more</b>.`);
    else if (x.ticket) todo.push('You have a free seat, so you don\'t need the money.');
    else if (x.unlock) todo.push(`It takes a ${money(x.need)} bankroll, and you have that.`);
    else todo.push('You can enter it now.');
    return `<div class="pu-level"><div><b>Level ${x.level}</b> <span class="muted">· ${money(x.buyIn)} buy-in</span></div>${x.ticket ? '' : `<div class="pu-bar"><i style="width:${Math.round(have * 100)}%"></i></div>`}<p>${todo.join(' ')}</p></div>`;
  };
  const end = e => row(`If you finish ${ordinal(e.place)}`, `<b>${money(e.total)}</b>${e.free ? `, plus a free seat at level ${e.free}` : e.opens ? `, enough for level ${e.opens}` : e.ahead ? `, ${money(e.ahead.short)} short of level ${e.ahead.level}` : ''}`);
  el.innerHTML = `<div class="sheet-grip"></div><div class="eyebrow">${cash ? 'If you cashed out now' : 'Your bankroll'}</div><h2 class="pu-total">${money(p.total)}</h2>
    <dl class="kv">${cash ? row('In your bankroll', money(p.bank)) + row('On the table', `${money(p.chips)} (${p.net >= 0 ? 'up' : 'down'} ${money(Math.abs(p.net))})`) + (inPot ? row('In this pot', `${money(inPot)}, not counted above`) : '') + (p.salCut ? row(`${BACKER.name}'s half`, `−${money(p.salCut)}`) : '')
      : p.ends.map(end).join('') + row('3rd or lower', `${money(p.total)}, no prize`)}${p.owed ? row(`You owe ${BACKER.name}`, `${money(p.owed)}${cash ? '' : ' (his half is already taken off above)'}`) : ''}</dl>
    <div class="eyebrow">Next tournament level</div>${p.levels.map(level).join('')}`;
}
function setStatus(s, text, cls = '') {
  const el = seatEl(s)?.querySelector('.status'); if (!el) return;
  if (!text) { el.classList.add('hidden'); return; }
  el.className = 'status ' + cls; el.textContent = text;
  clearTimeout(el._t);
  if (cls !== 'win' && text !== 'All-in') el._t = setTimeout(() => el.classList.add('fade'), 1800);
}
// What someone says stays up until the game moves on: the next action, card or deal clears it, but never before there
// has been time to read it. While nothing is happening (your turn, between hands) it stays. Tap one to dismiss it.
function bubble(s, text, fresh = false) {
  const el = seatEl(s); if (!el || hurry) return;
  el.querySelector('.bubble')?.remove();
  const b = document.createElement('div'); b.className = 'bubble'; b.textContent = text; el.appendChild(b);
  b._until = performance.now() + 4000 + text.length * 45; b._hand = fresh ? null : ui?.handId;
  b.onclick = e => { e.stopPropagation(); b.remove(); };
  // the two players at the top: a long remark leans toward the middle rather than cover Leave or Log
  const top = el.getBoundingClientRect().top - 10 - b.offsetHeight;
  if ((s === 3 || s === 4) && top < ($(s === 3 ? 'btn-leave' : 'btn-log').getBoundingClientRect().bottom)) b.classList.add('inward');
}
/** the game moved on: clear what's been read, and let the rest go once its time is up */
function clearBubbles(ev) {
  for (const b of document.querySelectorAll('#seats .bubble')) {
    const left = b._until - performance.now();
    // you dealt the next hand: talk about the last one goes at once (greetings and "Topping up" stay)
    if (left <= 0 || (ev.type === 'hand_start' && b._hand != null && b._hand !== ev.hand && !game.settings.autoDeal)) b.remove();
    else if (!b._going) { b._going = true; setTimeout(() => b.remove(), left); }
  }
}

// ---------------------------------------------------------------- cards
function cardHTML(c, extra = '') {
  if (c == null) return `<div class="cardf back ${extra}"></div>`;
  const r = RANKS[rank(c)], s = '♣♦♥♠'[suit(c)];
  return `<div class="cardf ${suit(c) === 1 || suit(c) === 2 ? 'red' : ''} ${extra}" data-c="${c}"><span class="r">${r === 'T' ? '10' : r}</span><span class="s">${s}</span><span class="big">${s}</span></div>`;
}
function frontCards(s, cards, label = '') {
  let el = $('front-' + s);
  if (!cards) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.className = 'front'; el.id = 'front-' + s; ($('fronts') ?? $('fx')).appendChild(el); }
  const [x, y] = SEAT_POS[s], [dx, dy] = FRONT_OFF[s];
  el.style.left = `calc(${x}% + ${dx}px)`; el.style.top = `calc(${y}% + ${dy}px)`;
  el.innerHTML = `<div class="front-cards">${cards.map(c => cardHTML(c, 'deal')).join('')}</div>${label ? `<div class="front-label">${esc(label)}</div>` : ''}`;
}
function seatCards(s, cards, show) {
  if (show && cards && s !== 0) { frontCards(s, cards); const el = seatEl(s)?.querySelector('.cards'); if (el) el.innerHTML = ''; return; }
  if (!cards) frontCards(s, null);
  const el = seatEl(s)?.querySelector('.cards'); if (!el) return;
  if (s === 0) { el.innerHTML = ''; return; }
  el.innerHTML = cards ? cards.map(c => cardHTML(show ? c : null)).join('') : '';
}

// ---------------------------------------------------------------- chips
// each player's chips in front of them: one column of 8 at a full buy-in (or the tournament's starting stack),
// more columns as they win (up to 4), fewer chips as they lose
const STACK_COLS = ['#b3262a', '#23804a', '#1c1c1c', '#1f5fa8'];
// each player's stack sits on the felt in front of them (bets go further in, toward the pot)
// pixel offsets from each player's seat, so the stack stays clear of their name, their cards and the board on any phone
const STACK_OFF = [[-47, -16], [62, 70], [0, 94], [52, -5], [-52, -5], [-5, 90]];
function stackChips(s, v) {
  const host = $('seats'); if (!host || !STACK_OFF[s]) return;
  let el = $('stackchips-' + s);
  if (!el) { el = document.createElement('div'); el.className = 'stackchips'; el.id = 'stackchips-' + s; host.appendChild(el); const [x, y] = SEAT_POS[s], [dx, dy] = STACK_OFF[s]; el.style.left = `calc(${x}% + ${dx}px)`; el.style.top = `calc(${y}% + ${dy}px)`; }
  const ref = sit.mode === 'cash' ? (sit.stake?.buyIn ?? 100 * sit.table.bb) : sit.structure.chips;
  const n = v > 0 ? Math.max(1, Math.min(32, Math.round(8 * v / ref))) : 0;
  if (el.dataset.n === String(n)) return;
  el.dataset.n = n;
  let h = '';
  for (let c = 0; c * 8 < n; c++) {
    const k = Math.min(8, n - c * 8);
    h += `<div class="scol">${Array.from({ length: k }, (_, i) => `<i style="bottom:${i * 2.2}px;--c:${STACK_COLS[c % 4]}"></i>`).join('')}</div>`;
  }
  el.innerHTML = h;
}
const CHIP_COLORS = ['#7a7a80', '#b3262a', '#1f5fa8', '#23804a', '#1c1c1c', '#6a2f96', '#d08a1e'];
function chipStack(amount) {
  const bb = sit.table.bb || 1;
  const units = Math.max(1, Math.min(6, Math.round(Math.log2(1 + amount / bb * 1.5))));
  const col = CHIP_COLORS[Math.min(CHIP_COLORS.length - 1, Math.max(0, Math.floor(Math.log10(Math.max(1, amount / bb)) * 2.2)))];
  let h = ''; for (let i = 0; i < units; i++) h += `<div class="chip" style="top:${-i * 3}px;--c:${i % 3 === 2 ? CHIP_COLORS[(CHIP_COLORS.indexOf(col) + 2) % CHIP_COLORS.length] : col}"></div>`;
  return `<div class="chips">${h}</div>`;
}
function betPos(s) { return BET_POS[s]; }
function setBet(s, amount, animateFrom = true) {
  const fx = $('fx');
  let el = $('bet-' + s);
  if (!amount) { el?.remove(); delete ui.bets[s]; return; }
  const [bx, by] = betPos(s);
  if (!el) {
    el = document.createElement('div'); el.className = 'bet'; el.id = 'bet-' + s;
    const [sx, sy] = SEAT_POS[s];
    el.style.left = (animateFrom ? sx : bx) + '%'; el.style.top = (animateFrom ? sy : by) + '%';
    fx.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.left = bx + '%'; el.style.top = by + '%'; }));
  }
  el.innerHTML = chipStack(amount) + `<span class="amt">${fmt(amount)}</span>`;
  ui.bets[s] = amount;
}
async function collectBets() {
  const seats = Object.keys(ui.bets).map(Number); if (!seats.length) return;
  for (const s of seats) { const el = $('bet-' + s); if (el) { el.style.left = CENTER[0] + '%'; el.style.top = (CENTER[1] - 6) + '%'; el.style.opacity = '0'; } }
  await sleep(480 * spd());
  for (const s of seats) setBet(s, 0);
}
async function pushPot(winner, amount) {
  const fx = $('fx');
  const el = document.createElement('div'); el.className = 'pot-chips';
  el.innerHTML = chipStack(amount) + chipStack(amount / 2);
  el.style.left = CENTER[0] + '%'; el.style.top = (CENTER[1] - 6) + '%';
  fx.appendChild(el);
  await sleep(30);
  const [x, y] = SEAT_POS[winner];
  el.style.left = x + '%'; el.style.top = y + '%';
  await sleep(600);
  el.style.opacity = '0'; setTimeout(() => el.remove(), 400);
}
function spd() { return ui?.fast ? .05 : Math.max(.4, game.settings.speed); }
function setDealerButton(btnSeat) {
  // the D sits on the dealer's own seat, beside the face on the side away from their chips (never on the board)
  $('dbtn')?.classList.add('hidden');
  document.querySelectorAll('.seat.has-d').forEach(el => el.classList.remove('has-d', 'd-left', 'd-right'));
  const seat = seatEl(btnSeat); if (!seat) return;
  const chipsRight = !seat.querySelector('.cards')?.classList.contains('right');
  seat.classList.add('has-d', chipsRight ? 'd-left' : 'd-right');
}

// ======================================================================= the hand loop
function nextHand() {
  if (ui.busy) return;
  if (sit.open) { hideControls(); showBetween(false); return startHand(); }      // the hand you were in when the app closed
  if (ui.rabbitRun) {   // a rabbit hunt is still going: deal as soon as it's over (and someone has commented)
    if (!ui.dealQueued) { ui.dealQueued = true; updateDealBtn(); const p = ui.rabbitRun; p.finally(() => setTimeout(() => { if (ui.dealQueued && ui.rabbitRun == null) { ui.dealQueued = false; if (sit && !ui.busy) nextHand(); } }, 0)); }
    return;
  }
  ui.dealQueued = false;
  hideControls(); showBetween(false);
  // tournament / bust checks
  if (sit.mode === 'cash' && sit.humanStack <= 0) return humanBusted();
  if (sit.mode === 'tourney') { const ts = sit.tourneyState(); if (ts.humanOut || ts.over) return tourneyOver(); }
  if (ui.leaveAfter) return sit.mode === 'tourney' ? leaveTourney() : leaveTable();
  const notes = sit.prepareHand();
  const blindsUp = notes.find(n => n.kind === 'blinds');
  if (notes.some(n => n.kind === 'leave' || n.kind === 'join')) buildSeats();
  for (const n of notes) {
    addLog(esc(n.text));
    if (n.kind === 'leave') toast(n.text + '.');
    else if (n.kind === 'join') { toast(n.text + '.'); if (n.greet) setTimeout(() => bubble(n.seat, n.greet), 500); }
    else if (n.seat > 0) bubble(n.seat, 'Topping up.', true);
    else if (n.kind !== 'blinds') toast(n.text);
  }
  if (sit.cleanedOut) return cleanedOut();
  if (blindsUp) { ui.busy = true; setBlindsLabel(); return blindsBanner(blindsUp).then(() => startHand()); }
  startHand();
}
function startHand() {
  ui.busy = false;
  setBlindsLabel();
  if (sit.blindsUpIn() === 1) toast('Last hand at these blinds — they go up next hand.');
  ui.handOver = false; ui.folded = new Set(); ui.fast = false; $('ffwd').classList.add('hidden');
  const T = sit.table; ui.undo = { stacks: T.stacks.slice(), dead: T.dead, deadFrom: { ...T.deadFrom } };
  const open = sit.open;
  ui.shown = 0; ui.catchUp = open?.shown ?? 0; ui.yourTimes = (open?.acts ?? []).filter(a => a.s === 0 && a.k).map(a => a.ms ?? -1);
  ui.gen = sit.beginHand();
  ui.busy = true;
  step(undefined);
}

async function step(answer) {
  let r;
  const t0 = performance.now(); diag.phase = 'players deciding';
  try { r = ui.gen.next(answer); }
  catch (e) { console.error(e); log.flag('bug', 'engine error: ' + e.message, { stack: String(e.stack).slice(0, 800) }); undoHand(); return; }
  diag.slow('players deciding', t0);
  sit.noteHand(ui.shown);
  await drain();
  if (!r.done) sit.noteHand(ui.shown);
  if (r.done) return handFinished(r.value);
  const q = r.value;
  if (q.type === 'decide') showControls(q.view);
  else if (q.type === 'show') askShow(q.view, q.reason);
}

/** a hand hit a bug partway through: everyone gets back the chips they started it with, and the game goes on */
function undoHand() {
  const T = sit.table; sit.dropHand(); T.stacks = ui.undo.stacks.slice(); T.dead = ui.undo.dead; T.deadFrom = { ...ui.undo.deadFrom };
  ui.queue.length = 0; ui.cur = null; ui.busy = false; ui.handOver = true; ui.runout = false; ui.fast = false; ui.rabbit = null; curView = null;
  for (let s = 0; s < T.n; s++) { setBet(s, 0); setStatus(s, ''); seatCards(s, null); seatEl(s)?.classList.remove('acting', 'thinking', 'folded'); }
  $('you-cards').innerHTML = ''; $('board').innerHTML = ''; $('pot-amt').textContent = fmt(0); $('ffwd').classList.add('hidden');
  updateStacks(T.stacks); toast('Something went wrong in that hand, so it was cancelled and everyone got their chips back. It was logged.'); showBetween(true);
}
async function drain() {
  const set = v => { if (v !== hurry) { hurry = v; hush(v); ui.fast = v; } };
  while (ui.queue.length) { const ev = ui.queue.shift(); set(ui.shown++ < ui.catchUp); try { await animate(ev); } catch (e) { console.error('anim', e); } }
  set(false);
}

async function animate(ev) {
  if (ev.type === 'hand_start') ui.pre = null;
  // what each player has put in on this street, as shown so far, so the act-in-advance row knows if you face a bet
  if (ev.type === 'hand_start' || ev.type === 'board') ui.streetTo = {};
  else if ((ev.type === 'blind' || ev.type === 'action') && ev.action !== 'fold') (ui.streetTo ??= {})[ev.seat] = ev.to;
  queueMicrotask(updatePre);
  if (ui.cur && ev.type !== 'hand_start') { const { history, view, ...light } = ev; ui.cur.events.push(light); }
  diag.phase = 'animating ' + ev.type; diag.progress();
  if (['hand_start', 'action', 'board', 'win'].includes(ev.type)) clearBubbles(ev);
  const t = sit.table, S = game.settings;
  if (ev.type !== 'hand_start') log.event(ev);
  switch (ev.type) {
    case 'hand_start': {
      ui.acted = {}; ui.handId = ev.hand; log.startHand(ev.hand); log.event(ev);
      ui.cur = { events: [(({ history, view, ...l }) => l)(ev)], looks: Object.fromEntries(sit.aps.map((a, i) => [i + 1, a.char.look])), id: ev.hand, names: { ...ev.names }, you: sit.table.hole[0]?.slice(), shown: {}, wins: [], board: [], start: ev.stacks.slice(), ctx: handContext(ev) };
      ui.startStacks = ev.stacks.slice();
      $('you-label').className = 'you-label hidden';
      ui.explained = false; ui.runout = false; $('board').classList.remove('suspense'); ui.potBase = 0; $('board').innerHTML = ''; $('pot-amt').textContent = fmt(0); $('table-msg').textContent = ''; $('table-msg').classList.remove('why', 'light'); document.querySelectorAll('.cardf.dim, .cardf.used').forEach(c => c.classList.remove('dim', 'used'));
      for (let s = 0; s < t.n; s++) { setStatus(s, ''); setBet(s, 0); seatEl(s).classList.remove('folded', 'winner-glow'); seatCards(s, null); }
      $('fx').innerHTML = ''; if ($('fronts')) $('fronts').innerHTML = '';
      ui.rabbit = null; ui.rabbitCool = (ui.rabbitCool ?? 9) + 1;
      if (ev.dead > 0) { ui.potBase = ev.dead; $('pot-amt').textContent = fmt(ev.dead); }
      updateStacks(ev.stacks);
      setDealerButton(ev.button);
      addLog(`<div class="hand-head" data-hand="${ev.hand}">Hand #${ev.hand} · blinds ${fmt(ev.sb)}/${fmt(ev.bb)} <span class="muted small">— tap for summary</span></div>`);
      if (ev.dead > 0) addLog(`<span class="muted small">🐇 ${fmt(ev.dead)} of rabbit money is already in this pot</span>`);
      await sleep(150);
      for (let s = 1; s < t.n; s++) if (ev.stacks[s] > 0) { seatCards(s, [null, null], false); if (!ui.fast) { sfx.card(); await sleep(45); } }
      if (ev.stacks[0] > 0) { $('you-cards').innerHTML = t.hole[0].map(c => cardHTML(c, 'deal')).join(''); addLog(`<span class="me">You get ${cardsTxt(t.hole[0])}</span>`); }
      else $('you-cards').innerHTML = '';
      await sleep(350 * spd());
      break;
    }
    case 'blind':
      setBet(ev.seat, ev.to); updateStack(ev.seat, ev.stack); sfx.chips(2);
      addLog(`${esc(name(ev.seat))} posts ${ev.action === 'ante' ? 'ante' : ev.action === 'sb' ? 'small blind' : 'big blind'} ${fmt(ev.amount)}`);
      await sleep(120 * spd());
      break;
    case 'action': {
      const s = ev.seat;
      if (s === 0 && ui.yourTimes.length) { (ui.cur.think ??= []).push(ui.yourTimes.shift()); if (log.hand) log.hand.reopened = true; }      // you did this before the app closed
      if (s !== 0) {
        seatEl(s).classList.add('acting', 'thinking');
        const think = Math.min(6, ev.think ?? 1) * 1000 * .75 * game.settings.speed;
        await sleep(ui.fast ? 30 : Math.max(250, think));
        seatEl(s).classList.remove('thinking', 'acting');
        // the thinking behind THIS action (by now the player may already have decided several more)
        const ap = sit.aps[s - 1], k = ((ui.acted ??= {})[s] = (ui.acted[s] ?? 0) + 1), tr = ap.trace.filter(x => x.hand === ev.hand)[k - 1];
        if (tr) log.decision(ap.name, tr);
      }
      const label = ev.action === 'fold' ? 'Fold' : ev.action === 'check' ? 'Check' : ev.action === 'call' ? `Call` : ev.action === 'bet' ? `Bet ${fmt(ev.to)}` : `Raise ${fmt(ev.to)}`;
      setStatus(s, ev.allin ? 'All-in' : label, ev.action === 'fold' ? 'fold' : ev.action === 'call' || ev.action === 'check' ? 'call' : 'raise');
      if (ev.action === 'fold') { seatEl(s).classList.add('folded'); seatCards(s, null); ui.folded.add(s); if (s === 0) { $('you-cards').querySelectorAll('.cardf').forEach(c => c.classList.add('dim')); $('ffwd').classList.remove('hidden'); } }
      if (ev.amount) setBet(s, ev.to);
      if (!ui.fast) { if (ev.action === 'fold') sfx.fold(); else if (ev.action === 'check') sfx.check(); else sfx.chips(ev.allin ? 6 : ev.action === 'call' ? 3 : 4); }
      updateStack(s, ev.stack);
      if (ev.chat) { bubble(s, ev.chat); }
      const verb = { fold: 'folds', check: 'checks', call: `calls ${fmt(ev.amount)}`, bet: `bets ${fmt(ev.to)}`, raise: `raises to ${fmt(ev.to)}` }[ev.action];
      addLog(`${s === 0 ? '<span class="me">You</span>' : esc(name(s))} ${verb}${ev.allin ? ' (all-in)' : ''}${S.testing && s ? ` <span class="muted small">${(ev.think ?? 0).toFixed(1)}s</span>` : ''}${ev.chat ? ` <span class="chat">“${esc(ev.chat)}”</span>` : ''}`);
      await sleep(260 * spd());
      break;
    }
    case 'board': {
      await collectBets();
      for (let s = 0; s < t.n; s++) if (!ui.folded.has(s)) setStatus(s, '');
      ui.potBase = ev.pot; $('pot-amt').textContent = fmt(ev.pot);
      const have = $('board').children.length;
      if (ui.runout && !ui.fast) {
        // all-in with the cards face up: slow down and let each card land
        const k = Math.max(.75, game.settings.speed);
        $('board').classList.add('suspense');
        await sleep(1300 * k);
        for (let i = have; i < ev.board.length; i++) {
          $('board').insertAdjacentHTML('beforeend', cardHTML(ev.board[i], 'slowdeal')); sfx.card();
          await sleep((i < 3 ? 700 : 900) * k);
        }
        await sleep(900 * k);
      } else
      for (let i = have; i < ev.board.length; i++) { $('board').insertAdjacentHTML('beforeend', cardHTML(ev.board[i], 'deal')); if (!ui.fast) sfx.card(); await sleep(140 * spd()); }
      addLog(`<div class="street">${ev.street} · ${cardsTxt(ev.board)} · pot ${fmt(ev.pot)}</div>`);
      await sleep(350 * spd());
      break;
    }
    case 'reveal':
      ui.runout = true; $('pre-row').classList.add('hidden');
      ui.cur && (ui.cur.shown[ev.seat] = { cards: ev.cards });
      await collectBets();
      seatCards(ev.seat, ev.cards, true);
      addLog(`${esc(name(ev.seat))} shows ${cardsTxt(ev.cards)} (all-in)`);
      await sleep(300 * spd());
      break;
    case 'showdown':
      await collectBets(); $('pot-amt').textContent = fmt(ev.pot ?? t.pot());
      ui.cur && (ui.cur.shown[ev.seat] = { cards: ev.cards, cat: ev.category });
      if (ev.seat !== 0) { seatCards(ev.seat, null); frontCards(ev.seat, ev.cards, ev.category); }
      else { $('you-label').textContent = ev.category; $('you-label').classList.remove('hidden'); }
      addLog(`${ev.seat === 0 ? '<span class="me">You</span>' : esc(name(ev.seat))} ${ev.seat === 0 ? 'show' : 'shows'} ${cardsTxt(ev.cards)} — ${ev.category}`);
      await sleep(450 * spd());
      break;
    case 'muck':
      if (ev.seat) seatCards(ev.seat, null);
      addLog(`${ev.seat === 0 ? 'You muck' : esc(name(ev.seat)) + ' mucks'}`);
      await sleep(200 * spd());
      break;
    case 'show':
      ui.cur && (ui.cur.shown[ev.seat] = { cards: ev.cards, cat: 'shown' });
      if (ev.seat) { seatCards(ev.seat, null); frontCards(ev.seat, ev.cards, 'shown'); }
      addLog(`${ev.seat === 0 ? 'You show' : esc(name(ev.seat)) + ' shows'} ${cardsTxt(ev.cards)}`);
      await sleep(500 * spd());
      break;
    case 'win': {
      await collectBets();
      $('pot-amt').textContent = fmt(ev.pot ?? t.pot());
      // the pot includes the winner's own chips: say how much of it is new money
      const gain = ev.put != null ? ev.amount - ev.put : null;
      setStatus(ev.seat, `Wins ${fmt(ev.amount)}`, 'win');
      if (gain != null && gain > 0 && ev.put > 0) { const st = seatEl(ev.seat)?.querySelector('.status'); if (st) st.insertAdjacentHTML('beforeend', `<small>${ev.seat === 0 ? 'you put in' : 'put in'} ${fmt(ev.put)} · +${fmt(gain)}</small>`); } seatEl(ev.seat).classList.add('winner-glow'); $('front-' + ev.seat)?.classList.add('winner'); if (ev.seat === 0) $('you-label').classList.add('winner');
      ui.cur?.wins.push({ seat: ev.seat, amount: ev.amount, cat: ev.category });
      if (!ev.uncontested && ev.cards && !ui.explained) { ui.explained = true; try { explainWin(ev); } catch (e) { console.warn('explain', e); } }
      sfx.win(); await pushPot(ev.seat, ev.amount);
      const gainTxt = gain == null || !ev.put ? '' : gain > 0 ? ` (${fmt(ev.put)} of it ${ev.seat === 0 ? 'was yours' : 'was their own'}, so ${fmt(gain)} more than ${ev.seat === 0 ? 'you' : 'they'} put in)` : ` (${ev.seat === 0 ? 'you' : 'they'} had put in ${fmt(ev.put)})`;
      addLog(`<b>${ev.seat === 0 ? 'You win' : esc(name(ev.seat)) + ' wins'} ${fmt(ev.amount)}</b>${ev.category ? ' with ' + ev.category : ''}<span class="muted small">${gainTxt}</span>`);
      break;
    }
    case 'return':
      await collectBets(); updateStack(ev.seat, ev.stack ?? sit.table.stacks[ev.seat]);
      addLog(`<span class="muted small">${ev.seat === 0 ? 'Your' : esc(name(ev.seat)) + '\'s'} uncalled ${fmt(ev.amount)} comes back</span>`);
      break;
    case 'bonus': {
      const txt = `7-2! ${ev.seat === 0 ? 'You collect' : name(ev.seat) + ' collects'} ${fmt(ev.amount)} from the table`;
      toast(txt); addLog(`<b>${esc(txt)}</b>`);
      for (const from of Object.keys(ev.from)) { setBet(+from, ev.from[from]); }
      await sleep(500); for (const from of Object.keys(ev.from)) { const el = $('bet-' + from); if (el) { const [x, y] = SEAT_POS[ev.seat]; el.style.left = x + '%'; el.style.top = y + '%'; el.style.opacity = '0'; } }
      await sleep(500); for (const from of Object.keys(ev.from)) setBet(+from, 0);
      break;
    }
    case 'hand_end':
      if (log.hand) log.hand.you = sit.table.hole[0]?.slice();      // your cards, so the coach's advice can be checked from the logs
  if (ui.cur) { ui.cur.holes = Object.fromEntries(Object.entries(sit.table.hole || {}).map(([k, v]) => [k, v.slice()])); ui.cur.board = sit.table.board.slice(); ui.cur.end = ev.stacks.slice(); ui.hands.push(ui.cur); try { ui.session.add(ui.cur, ui.cur.events); } catch (e) { console.warn('recap', e); } try { ui.lastCoachHand = ui.cur; let r = null; try { r = ui.cur.you ? reviewHand(ui.cur, ui.coach) : null; } catch (e) { console.warn('review', e); } ui.cur.review = r; ui.coach.add(ui.cur); if (r) tallyReview(ui.coach, r); if (r?.moment) ui.coach.night.note(r.steps[r.moment.i], ui.cur); sit.coachNotes = () => ui?.coach?.toJSON(); ui.handCount = (ui.handCount ?? 0) + 1; coachModel.addHand(ui.cur, r, { handNo: ui.handCount, think: ui.cur.think ?? [] }); if (coachModel.d.tiltPlan && coachModel.justLostBig()) setTimeout(() => toast(`Big pot gone. Your plan: next 3 hands, strong hands only.`), 900); } catch (e) { console.warn('coach', e); } if (ui.hands.length > 40) ui.hands.shift(); ui.cur = null; }
      ui.handOver = true; ui.fast = false; $('ffwd').classList.add('hidden');
      if (sit.table.rabbit?.length) ui.rabbit = { hand: ev.hand, cards: sit.table.rabbit.slice(), board: ev.board.slice(), holes: Object.fromEntries(Object.entries(sit.table.hole || {}).map(([k, v]) => [k, v.slice()])), folded: new Set(ui.folded), taken: false, record: ui.hands[ui.hands.length - 1] };
      updateStacks(ev.stacks);
      break;
    case 'chat':
      bubble(ev.seat, ev.chat); addLog(`<span class="chat">${esc(name(ev.seat))}: “${esc(ev.chat)}”</span>`);
      await sleep(250);
      break;
  }
}
function updateStack(s, v) { if (s === 0) myChips(v); const el = seatEl(s)?.querySelector('.stack'); if (el) el.textContent = fmt(v); stackChips(s, v); }
const cardsTxt = cs => cs.map(c => { const r = RANKS[rank(c)]; return (r === 'T' ? '10' : r) + '♣♦♥♠'[suit(c)]; }).join(' ');

async function handFinished(hid) {
  ui.busy = false;
  if (hid == null) { // not enough players
    if (sit.mode === 'tourney') return tourneyOver();
    return humanBusted();
  }
  const net = sit.table.stacks[0] - (ui.startStacks?.[0] ?? 0);
  log.endHand({ board: sit.table.board, humanNet: net, stacks: sit.table.stacks.slice(), blinds: [sit.table.sb, sit.table.bb], mode: sit.mode, opponents: sit.aps.map(a => ({ name: a.name, mood: a.affect.summary(), tilt: +a.affect.tilt.toFixed(2) })) });
  { const t1 = performance.now(); diag.phase = 'after-hand learning + save'; try { sit.afterHand({ startStacks: ui.startStacks }); } catch (e) { console.error(e); log.flag('bug', 'after-hand error: ' + e.message, { stack: String(e.stack).slice(0, 800) }); } diag.slow('after-hand learning + save', t1); diag.phase = 'between hands'; }
  setBlindsLabel();
  showBetween(true);
  if (!ui.topUpHint && sit.chipsToAdd() >= .5 * (sit.stake?.buyIn ?? Infinity) && game.canAfford(sit.chipsToAdd())) { ui.topUpHint = true; toast('Running low? Tap your own seat to add chips.'); }
  const here = sit, mine = ui;
  await maybeApRabbit();
  if (sit === here && game.settings.autoDeal && !mine.leaveAfter) {
    await sleep(2200 * spd()); if (mine.rabbitRun) await mine.rabbitRun;
    // only if you're still at this table, looking at it (not reading the coach's review or a player's profile)
    while (sit === here && !mine.busy && overlayOpen()) await sleep(700);
    if (sit === here && !mine.busy && !mine.leaveAfter && !$('between').classList.contains('hidden')) nextHand();
  }
}

const overlayOpen = () => !$('modal').classList.contains('hidden') || !!document.querySelector('.sheet:not(.hidden)');

// ======================================================================= your controls
let curView = null, decideStart = 0;
// ---- act in advance: Check/Fold, Call any, All-in, chosen while others are still acting
function updatePre() {
  const el = $('pre-row'); if (!el || !sit) return;
  const show = ui.busy && !ui.handOver && !curView && !ui.runout && !!ui.cur?.you && !ui.folded.has(0) && (sit.table.stacks?.[0] ?? 0) > 0 && $('showmuck').classList.contains('hidden');
  el.classList.toggle('hidden', !show);
  if (!show && !curView) { /* keep the choice until it's used or the hand ends */ }
  for (const b of el.querySelectorAll('.pre')) b.classList.toggle('on', ui.pre === b.dataset.pre);
  // once someone has bet, checking is no longer possible: the button just says Fold
  const st = ui.streetTo ?? {}, facing = Math.max(0, ...Object.values(st)) > (st[0] ?? 0);
  const fb = el.querySelector('.pre[data-pre=fold] .pl'); if (fb) fb.textContent = facing ? 'Fold' : 'Check/Fold';
  if (show) attachHaptics();
}
function usePre(view) {
  const p = ui.pre; if (!p) return false;
  ui.pre = null;
  const myStack = view.stacks[0], others = view.canAct.filter(s => s !== 0);
  const canRaise = view.maxTo > view.currentBet && view.toCall < myStack && others.length > 0;
  const [kind, to, label] = p === 'fold' ? (view.toCall === 0 ? ['check', 0, 'Checked'] : ['fold', 0, 'Folded'])
    : p === 'call' ? (view.toCall === 0 ? ['check', 0, 'Checked'] : ['call', 0, 'Called'])
    : canRaise ? ['raise', view.maxTo, 'All-in'] : view.toCall === 0 ? ['check', 0, 'Checked'] : ['call', 0, view.toCall >= myStack ? 'All-in' : 'Called'];
  view.preset = true;
  setTimeout(() => { if (curView === view) { toast(`${label} (set in advance)`); act(kind, to); } }, 300);
  return true;
}
// ======================================================================= rabbit hunting
function rabbitCost() { return rabbitFee(game.settings.rabbit, sit.table.bb); }
function updateRabbitBtn() {
  const b = $('btn-rabbit'); if (!b) return;
  const fee = sit ? rabbitCost() : 0;
  const ok = !!(sit && ui.rabbit && !ui.rabbit.taken && game.settings.rabbit !== 'off' && !ui.leaveAfter && sit.table.stacks[0] >= Math.max(fee * 2, 1));
  b.classList.toggle('hidden', !ok);
  if (ok) b.innerHTML = fee ? `🐇 Rabbit<small>${fmt(fee)}</small>` : '🐇 Rabbit';
}
/** turn the cards that would have come face up on the board */
async function showRabbit() {
  const r = ui.rabbit; r.taken = true; updateRabbitBtn();
  const board = $('board'); if (!board) return;
  for (let i = 0; i < r.cards.length; i++) {
    board.insertAdjacentHTML('beforeend', cardHTML(r.cards[i], 'rabbit'));
    sfx.card(); await sleep(260 * Math.max(.6, spd()));
  }
  addLog(`<span class="muted small">🐇 Would have come: ${cardsTxt(r.cards)}</span>`);
  if (r.record) r.record.rabbit = r.cards.slice();
}
function rabbitMsgForYou(r) {
  const full = [...r.board, ...r.cards], mine = r.holes[0];
  if (!mine) return 'The cards that would have come';
  const o = rabbitOutcome(mine, r.board, full);
  if (r.folded.has(0)) return o.kind === 'hit' ? `You'd have made ${o.text}` : o.kind === 'pair' ? `You'd have ended with ${o.text}` : `Wouldn't have helped you: ${o.text}`;
  return `If it had played out, you'd have had ${o.text}`;
}
// A rabbit hunt is one sequence: the cards come out, then someone comments. The next hand can't be dealt
// until it's over: tapping Deal during it just queues the deal (see nextHand).
function rabbitLock(run) {
  const here = sit;
  const p = (async () => { try { await run(); if (sit === here) { sit.snapshot(); game.save(); } } catch (e) { if (e !== GONE) console.warn('rabbit', e); } })();
  ui.rabbitRun = p; updateDealBtn();
  p.finally(() => { if (ui.rabbitRun === p) { ui.rabbitRun = null; updateDealBtn(); } });
  return p;
}
const GONE = 'left the table';
/** a pause during a rabbit hunt; stops everything after it if you've left this table meanwhile */
const pauseAt = (here, ms) => sleep(ms).then(() => { if (sit !== here) throw GONE; });
function updateDealBtn() {
  const b = $('btn-deal'); if (!b || !ui) return;
  const wait = !!ui.rabbitRun;
  b.classList.toggle('waiting', wait);
  b.textContent = wait ? (ui.dealQueued ? 'Dealing after the rabbit…' : 'Rabbit hunt…') : ui.leaveAfter ? 'Leave table' : 'Deal next hand';
}
/** what can be said about this hunt (seat = who paid), and how it went for them */
function rabbitTalk(r, seat, fee) {
  const T = sit.director.table, w = T.r?.w ?? null, kind = r.holes[seat] ? talkKind(r.holes[seat], r.board, [...r.board, ...r.cards]) : null;
  return { kind, facts: rabbitFacts({ table: T, payer: sit.table.players[seat].name, kind, board: r.board, cards: r.cards, fee, fmt, winner: w != null ? T.r.names[w] : null, winnerIsYou: w === 0 }) };
}
async function rabbitYou() {
  if (!ui.rabbit || ui.rabbit.taken || ui.busy || ui.rabbitRun) return;
  ui.rabbit.taken = true; updateRabbitBtn();
  return rabbitLock(async () => {
    const here = sit, fee = rabbitCost();
    if (fee) { sit.table.payRabbit(0, fee); updateStack(0, sit.table.stacks[0]); addLog(`You pay ${fmt(fee)} to rabbit hunt <span class="muted small">(it goes into the next pot)</span>`); }
    sit.snapshot(); game.save();
    await showRabbit(); await pauseAt(here, 0);
    const r = ui.rabbit;
    $('table-msg').textContent = '🐇 ' + rabbitMsgForYou(r) + (fee ? ` · your ${fmt(fee)} goes in the next pot` : '');
    $('table-msg').classList.add('why', 'light');
    const { kind, facts } = rabbitTalk(r, 0, fee);
    await pauseAt(here, 700 * Math.max(.6, spd()));
    const by = rabbitBystander(sit.aps, 0, facts, { kind, stacks: sit.table.stacks, won: !r.folded.has(0) });
    if (by?.text) { bubble(by.seat, by.text); addLog(`<span class="chat">${esc(name(by.seat))}: “${esc(by.text)}”</span>`); }
    await sleep(1600 * Math.max(.6, spd()));   // time to read it
  });
}
async function maybeApRabbit() {
  const r = ui.rabbit;
  if (!r || r.taken || !r.record || game.settings.rabbit === 'off' || ui.leaveAfter || ui.rabbitRun) return;
  const fee = rabbitCost();
  const pick = apWantsRabbit({ hand: r.record, aps: sit.aps, stacks: sit.table.stacks, bb: sit.table.bb, fee, cooldown: ui.rabbitCool ?? 9 });
  if (!pick) return;
  // from here on the rabbit hunt is locked in: the next hand waits for it
  r.taken = true; updateRabbitBtn();
  return rabbitLock(() => apRabbit(r, pick, fee));
}
async function apRabbit(r, pick, fee) {
  const here = sit;
  await pauseAt(here, 900 * spd());
  ui.rabbitCool = 0;
  const nm = name(pick.seat);
  bubble(pick.seat, rabbitAsk(pick.ap, { table: sit.director.table, cards: r.cards, fee, fmt }) ?? 'Rabbit.');
  if (fee) { sit.table.payRabbit(pick.seat, fee); updateStack(pick.seat, sit.table.stacks[pick.seat]); }
  addLog(`${esc(nm)} ${fee ? `pays ${fmt(fee)} to rabbit hunt <span class="muted small">(it goes into the next pot)</span>` : 'asks to rabbit hunt'}`);
  sit.snapshot(); game.save();
  await pauseAt(here, 700 * spd());
  await showRabbit(); await pauseAt(here, 0);
  const { kind, facts } = rabbitTalk(r, pick.seat, fee), line = kind ? rabbitReact(pick.ap, kind, facts) : null;
  $('table-msg').textContent = `🐇 ${nm} wanted to see what was coming` + (r.holes[0] ? ` · ${rabbitMsgForYou(r)}` : '');
  $('table-msg').classList.add('why', 'light');
  await pauseAt(here, 500 * spd());
  const said = line ?? 'Huh.';   // the one who paid always reacts
  bubble(pick.seat, said); addLog(`<span class="chat">${esc(nm)}: “${esc(said)}”</span>`);
  await pauseAt(here, 1400 * Math.max(.6, spd()));
  if (Math.random() < .5) { const by = rabbitBystander(sit.aps, pick.seat, facts, { kind, stacks: sit.table.stacks }); if (by?.text) { bubble(by.seat, by.text); addLog(`<span class="chat">${esc(name(by.seat))}: “${esc(by.text)}”</span>`); await sleep(1400 * Math.max(.6, spd())); } }
  await sleep(400 * Math.max(.6, spd()));
}
function hideControls() { $('pre-row')?.classList.add('hidden'); $('quick').classList.add('hidden'); $('action-row').classList.add('hidden'); $('bet-panel').classList.add('hidden'); $('showmuck').classList.add('hidden'); }
function showBetween(on) {
  $('between').classList.toggle('hidden', !on);
  if (on) { hideControls(); updateDealBtn(); const canCoach = !!(game.settings.coach && ui.lastCoachHand?.review?.steps?.length); $('btn-coach').classList.toggle('hidden', !canCoach); updateRabbitBtn();
    if (canCoach && !game.s.coachHinted) { game.s.coachHinted = true; game.save(); toast('New: tap 🎓 Coach to see how you played that hand'); }
    attachHaptics(); }
}
function showControls(view) {
  diag.progress();
  diag.phase = 'your turn';
  curView = view; decideStart = performance.now(); sfx.turn();
  $('pre-row').classList.add('hidden');   // your turn: the act-in-advance row gives way to the real buttons
  seatEl(0).classList.add('acting');
  showBetween(false);
  $('action-row').classList.remove('hidden'); $('bet-panel').classList.add('hidden');
  const myStack = view.stacks[0];
  const callAll = view.toCall >= myStack;
  $('btn-call').innerHTML = view.toCall === 0 ? 'Check' : `${callAll ? 'Call all-in' : 'Call'}<small>${fmt(Math.min(view.toCall, myStack))}</small>`;
  const others = view.canAct.filter(s => s !== 0);
  const canRaise = view.maxTo > view.currentBet && !callAll && others.length > 0;
  $('btn-raise').disabled = !canRaise;
  $('btn-raise').innerHTML = view.currentBet === 0 || (view.street === 'preflop' && view.currentBet === view.bb && view.toCall === 0) ? 'Bet' : 'Raise';
  if (view.street === 'preflop' && view.currentBet <= view.bb) $('btn-raise').innerHTML = 'Raise';
  $('btn-fold').disabled = false;
  $('btn-raise').innerHTML += '…';
  renderQuick(view, canRaise);
  if (view.raiseClosed && view.toCall < myStack) toast('That all-in was too small to count as a raise, so you can only call or fold.');
  attachHaptics();
  usePre(view);
}
// Option C: three situation-aware amounts. First tap arms ("Bet $X?"), second tap bets.
let quickArmed = null, quickTimer = null;
function quickOptions(v) {
  const potAfterCall = v.pot + v.toCall;
  const toFor = f => Math.round(v.myStreetBet + v.toCall + f * potAfterCall);
  const unraisedPre = v.street === 'preflop' && v.currentBet <= v.bb;
  const list = unraisedPre ? [['3 BB', 3 * v.bb], ['4 BB', 4 * v.bb], ['5 BB', 5 * v.bb]]
    : v.currentBet === 0 ? [['½ pot', toFor(.5)], ['⅔ pot', toFor(2 / 3)], ['Pot', toFor(1)]]
    : [['Min-raise', v.minRaiseTo], ['Pot', toFor(1)], ['All-in', v.maxTo]];
  const out = [];
  for (const [label, raw] of list) {
    const to = Math.max(Math.min(v.minRaiseTo, v.maxTo), Math.min(v.maxTo, nice(raw)));
    const lab = to >= v.maxTo ? 'All-in' : label;
    if (!out.some(o => o.to === to)) out.push({ label: lab, to });
  }
  return out;
}
function renderQuick(v, canRaise) {
  clearTimeout(quickTimer); quickArmed = null;
  const rb0 = $('btn-raise'); rb0._orig = null; delete rb0.dataset.to; rb0.classList.remove('armed');
  const q = $('quick');
  if (!canRaise) { q.classList.add('hidden'); return; }
  const opts = quickOptions(v);
  const verb = v.currentBet === 0 ? 'Bet' : 'Raise to';
  q.innerHTML = opts.map((o, i) => `<button class="qb" data-i="${i}" data-to="${o.to}">${o.label}<small>${o.label === 'All-in' ? fmt(o.to - v.myStreetBet) : (v.currentBet === 0 ? '' : 'to ') + fmt(o.to)}</small></button>`).join('');
  q.style.gridTemplateColumns = `repeat(${opts.length}, 1fr)`;
  q.classList.remove('hidden');
  q.onclick = e => {
    const b = e.target.closest('.qb'); if (!b || !curView) return;
    const to = +b.dataset.to;
    if (quickArmed === b) { act('raise', to); return; }
    q.querySelectorAll('.qb').forEach(x => { x.classList.remove('confirm'); x.innerHTML = x._orig ?? x.innerHTML; });
    b._orig = b.innerHTML; quickArmed = b; b.classList.add('confirm');
    b.innerHTML = `${to >= curView.maxTo ? 'All-in?' : `${verb} ${fmt(to)}?`}<small>tap again</small>`;
    // the big Raise/Bet button now places this amount too
    const rb = $('btn-raise'); rb._orig = rb._orig ?? rb.innerHTML;
    rb.innerHTML = to >= curView.maxTo ? 'All-in' : `${v.currentBet === 0 ? 'Bet' : 'Raise to'}<small>${fmt(to)}</small>`;
    rb.dataset.to = to; rb.classList.add('armed');
    clearTimeout(quickTimer); quickTimer = setTimeout(disarmQuick, 6000);
    attachHaptics();
  };
}
function disarmQuick() {
  if (quickArmed) { quickArmed.classList.remove('confirm'); quickArmed.innerHTML = quickArmed._orig; quickArmed = null; }
  const rb = $('btn-raise'); if (rb._orig) { rb.innerHTML = rb._orig; rb._orig = null; } delete rb.dataset.to; rb.classList.remove('armed');
  attachHaptics();
}
function act(kind, to = 0) {
  diag.progress();
  if (!curView) return;
  const v = curView; curView = null;
  seatEl(0).classList.remove('acting');
  hideControls(); updatePre();
  const ms = v.preset ? -1 : Math.round(performance.now() - decideStart);
  if (ui.cur) (ui.cur.think ??= []).push(ms);
  log.human({ hand: v.hand, street: v.street, kind, to, toCall: v.toCall, pot: v.pot, ms });
  step({ kind, to, think: (performance.now() - decideStart) / 1000, ms });
}

// bet panel: presets place the bet immediately; slider steps scale with the pot; typed amounts allowed
let sliderValues = [];
function openBetPanel() {
  const v = curView; if (!v) return;
  $('bet-hand').innerHTML = (ui.cur?.you ?? []).map(c => cardHTML(c)).join('') + (v.board?.length ? '<span class="bh-gap"></span>' + v.board.map(c => cardHTML(c)).join('') : '');
  $('action-row').classList.add('hidden'); $('quick').classList.add('hidden'); $('bet-panel').classList.remove('hidden');
  const minTo = Math.min(v.minRaiseTo, v.maxTo), maxTo = v.maxTo;
  const potAfterCall = v.pot + v.toCall;
  const toFor = f => Math.round(v.myStreetBet + v.toCall + f * potAfterCall);
  const unraisedPre = v.street === 'preflop' && v.currentBet <= v.bb;
  const presets = unraisedPre
    ? [['Min', minTo], ['3 BB', 3 * v.bb], ['4 BB', 4 * v.bb], ['5 BB', 5 * v.bb], ['Pot', toFor(1)], ['All-in', maxTo]]
    : v.currentBet === 0
      ? [['⅓ pot', toFor(1 / 3)], ['½ pot', toFor(.5)], ['⅔ pot', toFor(2 / 3)], ['¾ pot', toFor(.75)], ['Pot', toFor(1)], ['All-in', maxTo]]
      : [['Min', minTo], ['½ pot', toFor(.5)], ['⅔ pot', toFor(2 / 3)], ['¾ pot', toFor(.75)], ['Pot', toFor(1)], ['All-in', maxTo]];
  $('presets').innerHTML = presets.map(([label, to]) => {
    const amt = Math.max(minTo, Math.min(maxTo, nice(to)));
    const dis = label !== 'All-in' && label !== 'Min' && amt >= maxTo;
    return `<button class="preset" data-to="${amt}" ${dis ? 'disabled style="opacity:.35"' : ''}>${label}<small>${fmt(amt)}</small></button>`;
  }).join('');
  // slider values: fine steps (5% of the pot) up to 2× pot, then coarser (25% of the pot) to all-in
  sliderValues = [];
  const fine = Math.max(1, niceStep(potAfterCall * .05)), coarse = Math.max(fine, niceStep(potAfterCall * .25));
  let x = minTo; const add = y => { y = Math.min(maxTo, y); if (!sliderValues.length || y > sliderValues[sliderValues.length - 1]) sliderValues.push(y); };
  add(minTo);
  x = Math.ceil(minTo / fine) * fine;
  while (x < maxTo && x <= toFor(2)) { add(x); x += fine; }
  x = Math.ceil(x / coarse) * coarse;
  while (x < maxTo) { add(x); x += coarse; }
  add(maxTo);
  const sl = $('bet-slider'); sl.min = 0; sl.max = sliderValues.length - 1; sl.step = 1;
  const start = sliderValues.findIndex(y => y >= toFor(unraisedPre ? 0 : .5)); sl.value = Math.max(0, start === -1 ? 0 : start);
  syncBet(); attachHaptics();
}
function nice(x) { const u = sit.mode === 'cash' ? (sit.table.bb >= 100 ? sit.table.sb / 2 : 5) : 5; return Math.round(x / Math.max(1, u)) * Math.max(1, u); }
function niceStep(x) { if (x <= 1) return 1; const p = Math.pow(10, Math.floor(Math.log10(x))); const m = x / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
function syncBet() {
  const sl = $('bet-slider'), to = sliderValues[+sl.value];
  // a bubble above the slider thumb shows the amount (your finger covers the box below)
  const v = curView, frac = +sl.max ? +sl.value / +sl.max : 0;
  const potNow = v ? v.pot + v.toCall : 0;
  const ratio = v && potNow ? (to - v.myStreetBet - v.toCall) / potNow : 0;
  const bb = $('bet-bubble');
  bb.innerHTML = `${v && to >= v.maxTo ? 'All-in' : fmt(to)}<small>${v && to >= v.maxTo ? fmt(to) : v && v.street === 'preflop' ? +(to / v.bb).toFixed(1) + ' BB' : ratio > 0 ? (ratio < .97 || ratio > 1.03 ? ratio.toFixed(ratio < 1 ? 2 : 1).replace(/^0/, '') + '× pot' : 'pot') : ''}</small>`;
  bb.style.left = `calc(${frac * 100}% + ${(0.5 - frac) * 28}px)`;
  $('bet-input').value = sit.mode === 'cash' ? (to / 100).toFixed(to % 100 ? 2 : 0) : String(to);
  updateGoLabel(to);
}
function updateGoLabel(to) {
  const v = curView; if (!v) return;
  const allin = to >= v.maxTo;
  $('bet-go').textContent = allin ? 'All-in' : `${v.currentBet === 0 ? 'Bet' : 'Raise to'} ${fmt(to)}`;
}
function typedAmount() {
  const raw = parseFloat(($('bet-input').value || '').replace(/[^0-9.]/g, ''));
  if (!isFinite(raw)) return null;
  return sit.mode === 'cash' ? Math.round(raw * 100) : Math.round(raw);
}
function bindControls() {
  $('ffwd').onclick = () => { ui.fast = true; $('ffwd').classList.add('hidden'); };
  $('btn-fold').onclick = () => {
    if (curView && curView.toCall === 0) { toast('No bet to you — checking instead.'); return act('check'); }
    act('fold');
  };
  $('btn-call').onclick = () => act(curView?.toCall ? 'call' : 'check');
  $('btn-raise').onclick = () => { const to = +$('btn-raise').dataset.to; if (to && curView) act('raise', to); else openBetPanel(); };
  $('bet-cancel').onclick = () => { $('bet-panel').classList.add('hidden'); $('action-row').classList.remove('hidden'); if (curView) renderQuick(curView, !$('btn-raise').disabled); };
  $('presets').onclick = e => { const b = e.target.closest('.preset'); if (b && !b.disabled) act('raise', +b.dataset.to); };
  $('bet-slider').oninput = syncBet;
  $('bet-minus').onclick = () => { const s = $('bet-slider'); s.value = Math.max(0, +s.value - 1); syncBet(); };
  $('bet-plus').onclick = () => { const s = $('bet-slider'); s.value = Math.min(+s.max, +s.value + 1); syncBet(); };
  $('bet-input').oninput = () => { const a = typedAmount(); if (a != null && curView) updateGoLabel(Math.max(curView.minRaiseTo, Math.min(curView.maxTo, a))); };
  $('bet-go').onclick = () => {
    const v = curView; if (!v) return;
    let a = typedAmount(); if (a == null) a = sliderValues[+$('bet-slider').value];
    if (a < v.minRaiseTo && a < v.maxTo) { toast(`The smallest raise here is ${fmt(Math.min(v.minRaiseTo, v.maxTo))}.`); a = Math.min(v.minRaiseTo, v.maxTo); $('bet-input').value = sit.mode === 'cash' ? (a / 100).toFixed(a % 100 ? 2 : 0) : a; updateGoLabel(a); return; }
    act('raise', Math.min(v.maxTo, a));
  };
  $('btn-deal').onclick = () => { if (!ui.leaveAfter) nextHand(); else if (sit.mode === 'tourney') leaveTourney(); else leaveTable(); };
  $('btn-show').onclick = () => { hideControls(); step(true); };
  $('btn-muck').onclick = () => { hideControls(); step(false); };
  $('btn-leave').onclick = () => {
    if (ui.busy) { ui.leaveAfter = !ui.leaveAfter; toast(ui.leaveAfter ? 'You\'ll leave after this hand.' : 'Staying.'); return; }
    if (sit.mode === 'tourney') return leaveTourney();
    leaveTable();
  };
  $('btn-log').onclick = () => openSheet('sheet-log');
  $('btn-purse').onclick = () => { renderPurse(); openSheet('sheet-purse'); };
  $('log').onclick = e => { const h = e.target.closest('[data-hand]'); if (h) showHandSummary(+h.dataset.hand); };
  document.querySelectorAll('.flag').forEach(b => b.onclick = () => openFlag(b.dataset.flag));
  $('flag-cancel').onclick = closeSheets;
  $('flag-save').onclick = () => {
    const kind = $('sheet-flag').dataset.kind, text = $('flag-text').value.trim();
    log.flag(kind, text, { hand: ui?.handId, street: sit?.table?.street, inHand: ui?.busy, phase: diag.phase, screen: screenState(), taps: diag.recentTaps(), stalls: diag.stalls.slice(-5), stacks: sit?.table?.stacks?.slice(), board: sit?.table?.board?.slice(), lastLog: ui?.logLines?.slice(-12).map(l => l.replace(/<[^>]+>/g, '')) });
    closeSheets(); toast('Flag saved. Thanks — I\'ll look at it.');
  };
  $('scrim').onclick = closeSheets;
}
function askShow(view, reason) {
  // nothing worth showing: everyone folded before the flop, or the pot is tiny — just muck and move on
  if (reason === 'won_uncontested' && (!view.board?.length || view.pot < 8 * view.bb)) { step(false); return; }
  $('showmuck').classList.remove('hidden'); $('pre-row').classList.add('hidden');
  $('btn-show').textContent = reason === 'won_uncontested' ? 'Show my cards' : 'Show anyway';
}

// ======================================================================= leaving, busting, tournaments
function leaveTable() {
  const rc = captureRecap();
  const r = sit.finish();
  const msg = sit.mode === 'cash' ? `<h2>${r.net >= 0 ? 'Up ' + money(r.net) : 'Down ' + money(-r.net)}</h2><p>You cashed out ${money(r.cashOut)}.${r.backerPaid ? ` ${BACKER.name} took his half: ${money(r.backerPaid)}.` : ''} Bankroll: ${money(game.bankroll)}.</p>` : '';
  if (rc) saveRecap(rc, msg ? (r.net >= 0 ? 'Up ' + money(r.net) : 'Down ' + money(-r.net)) : '');
  backToLobby(); if (msg) modal(msg + (rc ? `<button class="btn primary" data-act="recap">How the night went</button><button class="btn" data-act="ok">OK</button>` : `<button class="btn primary" data-act="ok">OK</button>`), { recap: () => showRecap(game.s.lastRecap) });
}
// ---- the coach: a plain-language review of your decisions in the hand that just finished
function showCoach(hand = ui?.lastCoachHand) {
  const r = hand?.review; if (!r) return;
  showReview(hand, r);
}
// what the coach needs to know about the game this hand was played in
function handContext(ev) {
  if (sit.mode !== 'tourney') return { mode: 'cash' };
  return { mode: 'tourney', level: sit.level.level, prizes: sit.level.prizes, alive: ev.stacks.filter(x => x > 0).length,
    toNext: sit.blindsUpIn() };
}
function showReview(hand, r) {
  const cards = cs => cs.map(c => cardHTML(c)).join('');
  const icon = { good: '✓', tune: '✓', ok: '~', leak: '✗' }, label = { good: 'Correct', tune: 'Imprecise', ok: 'Mistake', leak: 'Costly mistake' };
  const net = (hand.end?.[0] ?? 0) - (hand.start?.[0] ?? 0);
  const real = r.steps.filter(st => !isRoutine(st));
  const xtra = coachUI.reviewExtras(r, hand.rating);
  const M = r.moment, key = M ? r.steps[M.i] : null, ai = !!key && coachUI.aiOn() && !M.small;
  const box = (cls, ok, head, text) => `<div class="co-size ${cls} ${ok ? 'ok' : 'off'}"><div class="co-size-h">${head}</div>${text.split('\n\n').map(p => `<p>${esc(p)}</p>`).join('')}</div>`;
  const stepHTML = st => `<div class="co-step ${st.verdict}" data-gl-scope>
      <div class="co-head"><span class="co-ic">${icon[st.verdict]}</span><div><div class="co-verb">${esc(st.verb)}</div><div class="co-title">${esc(st.title)} <span class="co-tag">${st.close ? 'Close' : xtra.close(st) ? 'Small mistake' : st.verdict === 'tune' && st.sizing?.off && !(st.tune ?? []).length ? 'Size off' : label[st.verdict]}</span></div></div></div>
      <p class="co-why">${esc(st.why)}</p>${st.idea && (st.show?.idea ?? true) ? `<p class="co-idea"><b>The idea:</b> ${esc(st.idea)}</p>` : ''}${st.pattern && (st.show?.pattern ?? true) ? `<p class="co-pattern">🧭 <b>Your game:</b> ${esc(st.pattern)}</p>` : ''}${st.opp && (st.show?.opp ?? true) ? box('co-opp', st.opp.fits, `👥 Who you're up against: <b>${esc(st.opp.label)}</b>`, st.opp.text) : ''}${st.line && (st.show?.line ?? true) ? box('co-line', st.line.fits !== false, `🧵 How this fits what you did earlier: <b>${esc(st.line.label)}</b>`, st.line.text) : ''}${st.push && (st.show?.push ?? true) ? box('co-push', st.push.fits, `⚔️ Push or hold back: <b>${esc(st.push.label)}</b>`, st.push.text) : ''}${st.sizing ? box('', !st.sizing.off, `📏 The size: <b>${esc(st.sizing.label)}</b>`, st.sizing.text) : ''}${(st.tune ?? []).map(t => `<p class="co-tune">💡 ${esc(t)}</p>`).join('')}${st === key ? '' : xtra.step(st)}${st.read ? `<p class="co-read">${esc(st.read)}</p>` : ''}
      <p class="co-nums">${esc(st.math)}</p></div>`;
  const paras = M ? M.paras.map(x => `<p class="km-${x.k}">${esc(x.text)}</p>`).join('') + (M.next ? `<p class="km-next"><b>Next time:</b> ${esc(M.next)}</p>` : '') : '';
  const keyCard = M ? `<div class="km ${M.tone}" data-gl-scope><span class="km-tag">${esc(M.label)}</span>
      ${ai ? `${coachUI.aiSlot(hand, M.i)}<details class="co-more km-more"><summary>The coach's own notes</summary>${paras}</details>` : paras}
      <div class="km-foot">${xtra.step(key)}</div></div>` : '';
  const pats = [...sessionPatterns(ui.coach), ...tablePatterns(ui.coach, Object.values(hand.names ?? {}))];
  const outcome = describeShown(hand), steps = real.length ? real : r.steps;
  modal(`<button class="modal-x" data-act="close" aria-label="Close">✕</button><div class="eyebrow">Coach · hand #${hand.id} · ${net > 0 ? `won ${fmt(net)}` : net < 0 ? `lost ${fmt(-net)}` : 'even'}</div><h2>${esc(M?.title ?? r.summary.grade ?? 'Your hand')}</h2>
    <div class="co-cards"><span class="co-lbl">You</span>${cards(hand.you)}${hand.board?.length ? `<span class="co-lbl">Board</span>${cards(hand.board)}` : ''}</div>
    ${keyCard || (r.summary.line ? `<p class="co-why" style="margin-left:0">${esc(r.summary.line)}</p>` : '')}
    ${outcome ? `<p class="co-outcome">${esc(outcome)}</p>` : ''}${xtra.top}
    ${M && steps.length ? `<details class="co-all"${coachModel.d.prefs.detail === 'full' ? ' open' : ''}><summary>${steps.length === 1 ? 'Full breakdown' : `Every decision in this hand (${steps.length})`}</summary><div class="co-list">${steps.map(stepHTML).join('')}</div></details>` : ''}
    ${pats.length ? `<div class="co-night" data-gl-scope><div class="eyebrow">The table so far</div>${pats.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}
    <button class="btn primary wide" data-act="close" style="margin-top:12px">Got it</button>${coachModel.d.focus ? '' : coachModel.focusCandidates().length ? '<button class="btn ghost wide" data-act="pick">Pick something to work on</button>' : ''}`, { pick: () => coachUI.pickFocus() });
  glossify($('modal-card')); $('modal-card').scrollTop = 0;
  if (!game.s.glossHinted && document.querySelector('#modal-card .gl')) { game.s.glossHinted = true; game.save(); toast('Tap any dotted word to see what it means'); }
  if (ai) coachUI.fillAI(hand, r);
}
// cash: you busted everyone who sat down tonight and nobody is left to come in
function cleanedOut() {
  const firstTime = !game.s.secret?.aliens;
  (game.s.secret ??= {}).aliens = true; game.s.secret.cleanedOut = (game.s.secret.cleanedOut ?? 0) + 1; game.save();
  const n = sit.seen.size;
  modal(`<h2>You cleaned out the room</h2><p>All ${n} players who sat down tonight went home broke. There's nobody left to play.</p>
    ${firstTime ? `<p class="secret-note">On your way out, someone you've never seen slips you a card. It just says <b>THE FAR TABLE</b>, and it's faintly warm. <br><span class="small muted">A secret tournament is now open in the Tournaments tab.</span></p>` : ''}
    <button class="btn primary" data-act="ok">Cash out</button>`, { ok: () => leaveTable() });
}
function humanBusted() {
  const can = game.canAfford(sit.stake.buyIn);
  modal(`<h2>You're out of chips</h2><p>${can ? `Buy back in for ${money(sit.stake.buyIn)}? (Bankroll: ${money(game.bankroll)})` : `Your bankroll (${money(game.bankroll)}) can't cover another buy-in here.`}</p>
    ${can ? '<button class="btn primary" data-act="rebuy">Buy back in</button>' : ''}<button class="btn" data-act="leave">Leave the table</button>`,
  { rebuy: () => { sit.rebuyHuman(); updateStacks(sit.table.stacks); showBetween(true); }, leave: () => leaveTable() });
}
/** leaving a tournament: if it's already decided, show the result; otherwise make sure, and say what you'd be giving up */
function leaveTourney() {
  const ts = sit.tourneyState(); if (ts.humanOut || ts.over) return tourneyOver();
  modal(`<h2>Leave the tournament?</h2><p>You'd give up your chips and finish ${ordinal(ts.alive)}${ts.alive <= 2 ? `, which pays ${money(sit.level.prizes[1])}` : ', out of the money'}.</p>
    <button class="btn danger-outline" data-act="yes">Leave anyway</button><button class="btn" data-act="no">Keep playing</button>`, { yes: () => forfeitTourney(), no: () => { ui.leaveAfter = false; updateDealBtn(); } });
}
function forfeitTourney() {
  sit.table.stacks[0] = 0; if (!sit.finishOrder.includes(0)) sit.finishOrder.push(0);
  tourneyOver();
}
async function tourneyOver() {
  const ts = sit.tourneyState();
  if (ts.humanOut && !ts.over) {
    modal(`<h2>You finished ${ordinal(ts.place)}</h2><p>${ts.place <= 2 ? 'In the money!' : 'Out of the money this time.'} The others will play it out.</p><button class="btn primary" data-act="ok">See the result</button>`, {
      ok: () => { sit.simulateRest(); finishTourney(); } });
    return;
  }
  finishTourney();
}
function finishTourney() {
  const winnerSeat = sit.table.stacks.findIndex(s => s > 0);
  const winnerName = winnerSeat >= 0 ? sit.table.players[winnerSeat].name : '?';
  const order = [...sit.finishOrder]; const w = sit.table.stacks.findIndex(x => x > 0); if (w >= 0 && !order.includes(w)) order.push(w);
  const standings = order.slice().reverse().map((seat, i) => ({ place: i + 1, name: sit.table.players[seat].name, seat, prize: i < 2 ? sit.level.prizes[i] : 0, look: seat ? sit.aps[seat - 1].char.look : null }));
  const rc = captureRecap();
  const openBefore = game.s.ladder.unlocked;
  const r = sit.finish();
  const lvl = sit.level.level;
  if (rc) saveRecap(rc, r.place === 1 ? 'Won the tournament' : `Finished ${ordinal(r.place)}`);
  backToLobby();
  // what this result means for the next level: being allowed in (top two), being able to afford it (bankroll), or a free seat (two wins in a row)
  const up = !r.far && r.place <= 2 && lvl < LADDER.length ? LADDER[lvl] : null, next = [];
  if (up) {
    const isNew = r.unlocked > openBefore, afford = game.canEnter(up.buyIn), n = up.level;
    if (r.ticket) next.push(`🎟 Two wins in a row: you've won a <b>free seat</b> in the level ${n} tournament (${esc(VENUES[n - 1].name)}).`);
    else {
      if (afford && isNew) next.push(`<b>You can now play level ${n}.</b> The buy-in is ${money(up.buyIn)}.`);
      if (!afford) next.push(`${isNew ? `<b>You've qualified for level ${n}</b>, but you` : `To play level ${n}, you`} need a bankroll of ${money(game.needFor(up.buyIn))} to buy in. You have ${money(game.bankroll)}.`);
      if (r.streak) next.push(afford ? `🔥 Win the next level ${lvl} tournament too and your level ${n} seat is free.` : `🔥 Or win the next level ${lvl} tournament too and you get into level ${n} free, whatever your bankroll.`);
    }
  }
  const sal = !r.backerPaid ? '' : game.backer.owed ? ` ${BACKER.name} took his half: ${money(r.backerPaid)}.` : ` ${BACKER.name} took the last ${money(r.backerPaid)} you owed him.`;
  modal(`<div class="eyebrow">${esc(r.far ? FAR_TABLE.name : VENUES[lvl - 1].name)}</div><h2>${r.place === 1 ? (r.far ? 'You beat them all. Every one of them.' : 'You won the tournament!') : `You finished ${ordinal(r.place)}`}</h2>
    <p>${r.prize ? `Prize: ${money(r.prize)}.` : `${esc(winnerName)} won it.`}${sal} Bankroll: ${money(game.bankroll)}.</p>${next.map(x => `<p>${x}</p>`).join('')}
    <div class="standings">${standings.map(x => `<div class="st-row ${x.seat === 0 ? 'me' : ''}"><span class="st-place">${ordinal(x.place)}</span><span class="st-face">${x.seat ? faceHTML(x.name, x.look, 30) : youFace()}</span><span class="st-name">${esc(x.seat === 0 ? 'You' : x.name)}</span><span class="st-prize">${x.prize ? money(x.prize) : ''}</span></div>`).join('')}</div>
    ${rc ? '<button class="btn primary" data-act="recap">How the night went</button><button class="btn" data-act="ok">OK</button>' : '<button class="btn primary" data-act="ok">OK</button>'}`, { recap: () => showRecap(game.s.lastRecap) });
}
function backToLobby() {
  sit = null; backerDismissed = false;   // "Not now" only lasts until the next game ends
  setTimeout(maybeReload, 300);
  $('table-screen').classList.add('hidden'); $('lobby').classList.remove('hidden');
  renderLobby();
}

// ======================================================================= log, player sheets, flags
function addLog(html) {
  ui.logLines.push(html); if (ui.logLines.length > 400) ui.logLines.splice(0, 100);
  if (!$('sheet-log').classList.contains('hidden')) renderLog();
}
function renderLog() {
  $('btn-coach-log')?.classList.toggle('hidden', !(game.settings.coach && ui?.lastCoachHand?.review?.steps?.length));
  const el = $('log'); el.innerHTML = ui.logLines.slice(-160).map(l => `<div>${l}</div>`).join('');
  el.scrollTop = el.scrollHeight; $('sheet-log').scrollTop = $('sheet-log').scrollHeight;
}
function openSheet(id) {
  $('scrim').classList.remove('hidden'); $(id).classList.remove('hidden');
  if (!$(id).querySelector('.sheet-close')) { const b = document.createElement('button'); b.className = 'sheet-close'; b.textContent = 'Done'; b.onclick = closeSheets; $(id).prepend(b); } if (id === 'sheet-log') renderLog(); }
function closeSheets() { $('scrim').classList.add('hidden'); document.querySelectorAll('.sheet').forEach(s => s.classList.add('hidden')); setTimeout(maybeReload, 300); }
function showHandSummary(id) {
  const h = ui?.hands.find(x => x.id === id);
  if (!h) { toast(ui?.cur?.id === id ? 'This hand is still being played.' : 'That hand is too old to summarize.'); return; }
  const row = (seat) => {
    const nm = seat === 0 ? 'You' : h.names[seat];
    const cards = seat === 0 ? h.you : h.shown[seat]?.cards;
    const net = (h.end?.[seat] ?? 0) - (h.start?.[seat] ?? 0);
    const won = h.wins.filter(w => w.seat === seat).reduce((a, w) => a + w.amount, 0);
    return `<div class="hs-row ${won ? 'won' : ''}"><span class="hs-name">${esc(nm)}</span><span class="hs-cards">${cards ? cards.map(c => cardHTML(c)).join('') : '<span class="muted small">mucked / folded</span>'}</span>
      <span class="hs-res">${h.shown[seat]?.cat && h.shown[seat].cat !== 'shown' ? `<span class="muted small">${esc(h.shown[seat].cat)}</span><br>` : ''}${net ? (net > 0 ? '+' : '−') + fmt(Math.abs(net)) : ''}</span></div>`;
  };
  const seats = Object.keys(h.names).map(Number).filter(s => s === 0 || h.shown[s] || h.wins.some(w => w.seat === s) || (h.end?.[s] ?? 0) !== (h.start?.[s] ?? 0));
  closeSheets();
  modal(`<div class="eyebrow">Hand #${h.id}</div><h2 style="font-size:20px">${h.wins.length ? esc(h.wins.map(w => (w.seat === 0 ? 'You' : h.names[w.seat]) + ' won ' + fmt(w.amount)).join(', ')) : 'Hand summary'}</h2>
    <div class="hs-board">${h.board.length ? h.board.map(c => cardHTML(c)).join('') : '<span class="muted small">No flop</span>'}</div>
    <div class="hs">${seats.map(row).join('')}</div>
    <button class="btn" data-act="flag">Flag this hand</button><button class="btn primary" data-act="ok">Close</button>`, { flag: () => { ui.handId = h.id; openFlag('note'); } });
}
function openFlag(kind) {
  closeSheets();
  const s = $('sheet-flag'); s.dataset.kind = kind;
  $('flag-title').textContent = kind === 'bug' ? 'Report a bug' : kind === 'unnatural' ? 'That felt off' : 'Leave a note';
  $('flag-hint').textContent = `Attached to hand #${ui?.handId ?? '—'}. Everything about this hand is already saved; just say what seemed wrong.`;
  $('flag-text').value = '';
  openSheet('sheet-flag');
}
function openLobbyPlayer(nm) {
  const rec = game.s.roster.find(r => r.char.name === nm); if (!rec) return;
  const ap = game.apFromRecord(rec, null);
  showProfile(ap, null);
}
function openPlayer(seat) {
  const ap = sit.aps[seat - 1]; if (!ap) return;
  showProfile(ap, sit.table.stacks[seat]);
}
/** what the coach has seen of this player over all your games (only things you could have noticed yourself) */
function seenHTML(nm) {
  if (!game.settings.coach) return '';
  const h = habitsOf(sit ? ui.coach : new CoachTracker(game.s.book), nm);
  if (!h.facts.length) return `<div class="seen"><div class="eyebrow">What the coach has seen</div><p class="hint small">${h.n ? `Only ${h.n} hand${h.n === 1 ? '' : 's'} together so far. It takes 12 to say anything useful.` : 'No hands together yet.'}</p></div>`;
  return `<div class="seen" data-gl-scope><div class="eyebrow">What the coach has seen · ${h.n} hands</div><dl class="kv">${h.facts.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>${h.advice.map(a => `<p class="small">${esc(a)}</p>`).join('')}</div>`;
}
function showProfile(ap, stack) {
  const S = game.settings;
  const p = ap.profile();
  const rel = ap.relations[S.humanName];
  const el = $('sheet-player');
  el.innerHTML = `<div class="sheet-grip"></div>
    <div class="profile-head"><div class="face">${ART.portraits[ap.name] ? `<img src="${esc(ART.portraits[ap.name])}" style="width:100%;height:100%;object-fit:cover">` : portrait(ap.char.look, 76)}</div>
      <div><h3>${esc(ap.name)}</h3><div class="muted">${esc(p.bio)}</div>${S.testing ? `<div style="margin-top:6px"><span class="pill">${esc(p.type)}</span><span class="pill">skill ${p.skill}</span></div>` : ''}</div></div>
    ${S.testing ? `<p class="hint small" style="margin-top:12px">${esc(p.blurb)}</p>` : ''}
    <dl class="kv">${stack != null ? `<dt>Stack</dt><dd>${fmt(stack)}</dd>` : ''}<dt>Mood</dt><dd>${esc(p.mood)}</dd>
      <dt>Games with you</dt><dd>${rel ? rel.sessions + (rel.sessions === 1 ? ' before this one' : ' before this one') : 'First time'}</dd></dl>
    ${seenHTML(ap.name)}
    ${S.testing ? `<button class="btn" id="btn-think" style="width:100%">What does ${esc(ap.name)} think of me?</button><div id="opinion"></div>` : ''}`;
  openSheet('sheet-player'); glossify(el);
  const b = $('btn-think');
  if (b) b.onclick = () => {
    const o = ap.opinionOf(S.humanName);
    const memTxt = { bluffed_by: 'you bluffed them', bad_beat_by: 'you beat them on the last card', caught_bluff: 'they caught you bluffing', big_loss_vs: 'they lost a big pot to you', sucked_out_on: 'they beat you on the last card', read_on: 'they figured out that you…' };
    $('opinion').innerHTML = `<div class="opinion"><b>Overall read:</b> ${esc(o.label === 'calling station' ? 'never folds' : o.label)}${o.hands ? ` <span class="muted">(${o.hands} hands watched)</span>` : ''}
      ${o.reads?.length ? `<div style="margin-top:6px"><b>Convinced that you…</b><ul>${o.reads.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>` : ''}
      ${o.lean?.length ? `<div style="margin-top:6px"><b>Impressions</b><ul>${o.lean.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>` : ''}
      ${o.feelings?.length ? `<div style="margin-top:6px"><b>Feelings</b><ul>${o.feelings.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>` : ''}
      ${o.memories?.length ? `<div style="margin-top:6px"><b>Remembers</b><ul>${o.memories.map(m => `<li>${esc(m.kind === 'read_on' && m.read ? 'they figured out you ' + (READ_LABEL[m.read] ?? m.read) : memTxt[m.kind] ?? m.kind)}${m.potBB ? ` (${m.potBB} big blinds)` : ''}${m.vivid ? ' — vividly' : ''}${m.luck ? ' — blames luck' : ''}</li>`).join('')}</ul></div>` : ''}
      <div style="margin-top:6px" class="muted small">Opinion ${o.opinion > 0 ? '+' : ''}${o.opinion ?? 0} · grudge ${o.grudge ?? 0} · rivalry ${o.rivalry ?? 0} · friendship ${o.friendship ?? 0}</div></div>`;
  };
}

// ======================================================================= modal, toast
function modal(html, actions) {
  $('modal-card').innerHTML = html; $('modal').classList.remove('hidden');
  $('modal-card').onclick = e => { const b = e.target.closest('[data-act]'); if (!b) return; $('modal').classList.add('hidden'); actions[b.dataset.act]?.(); setTimeout(maybeReload, 300); };
}
/** switch to a downloaded update, but never while you're at a table or reading something */
function maybeReload() { if (updatePending && !sit && !overlayOpen()) location.reload(); }
let toastTimer;
function toast(text) { const t = $('toast'); t.textContent = text; t.classList.toggle('at-table', !$('table-screen').classList.contains('hidden')); t.classList.remove('hidden'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 2600); }

// ======================================================================= first time here
/** What they're playing on, and how to keep the game as an app there. `app` = already opened from the Home Screen. */
const DEVICE = (() => {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = !ios && /Android/.test(ua);
  return { ios, android, samsung: android && /SamsungBrowser/.test(ua), firefox: android && /Firefox/.test(ua),
    inside: ios ? !/Safari\//.test(ua) : android && /; wv\)|FBAN|FBAV|Instagram/.test(ua),      // a page opened inside another app, with its own separate save
    app: !!navigator.standalone || matchMedia('(display-mode: standalone)').matches };
})();
function installSteps() {
  const D = DEVICE, end = '<li>Open <b>Adaptive Poker</b> from your Home screen.</li>', li = (...x) => `<ol class="steps">${x.join('')}</ol>`;
  if (D.ios) return li(D.inside ? '<li>Open this page in <b>Safari</b>.</li>' : '', '<li>Tap the <b>Share</b> button. If you don\'t see it, tap <b>•••</b> first.</li>',
    '<li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li>', '<li>Open <b>Adaptive Poker</b> from your Home Screen.</li>');
  if (D.samsung) return li('<li>Tap the menu button (<b>≡</b>) at the bottom right.</li>', '<li>Tap <b>Add page to</b>, then <b>Home screen</b>.</li>', '<li>Tap <b>Add</b> or <b>Install</b> to confirm.</li>', end);
  return li(D.inside ? '<li>Open this page in <b>Chrome</b>.</li>' : '', `<li>Tap your browser's menu button (<b>⋮</b>${D.firefox ? '' : ', at the top right in Chrome'}).</li>`,
    '<li>Tap <b>Add to Home screen</b>. Some phones say <b>Install app</b>.</li>', '<li>Tap <b>Install</b> to confirm.</li>', end);
}
/** Chrome's own one-tap install, when it offers one. The written steps stay as the way in when it doesn't. */
async function askInstall() {
  const e = window.hgpInstall; if (!e) return;
  window.hgpInstall = null;      // Chrome allows each offer to be used once
  try { await e.prompt(); await e.userChoice; } catch { /* the steps are still there */ }
  dispatchEvent(new Event('hgp-install'));
}
let installed = false;
function renderInstall() {
  const D = DEVICE, one = !!window.hgpInstall, card = $('install-card'), wel = $('wel-install');
  const btn = '<button class="btn" data-install>Install</button>', or = '<p class="hint small ins-or">Or do it yourself:</p>';
  const show = !D.app && !window.claude && (installed || D.ios || D.android || one);
  card.classList.toggle('hidden', !show);
  if (show) card.innerHTML = installed ? `<div class="row"><strong>Installed</strong></div><p class="hint small">Open <b>Adaptive Poker</b> from your ${D.android ? 'Home screen or your ' : ''}list of apps. Your game is already in there.</p>`
    : `<div class="row"><strong>${D.ios ? 'Add to your Home Screen' : D.android ? 'Add to your Home screen' : 'Install on this computer'}</strong></div>
      <p class="hint small">It opens like any other app, full screen, even with no internet.${D.ios || D.inside ? '' : ' Your game comes with you.'}</p>${one ? btn : ''}${D.ios || D.android ? (one ? or : '') + installSteps() : ''}
      ${D.ios || D.inside ? '<p class="hint small"><b>The app starts a new game.</b> To bring this one along, tap <b>Save a backup</b> further down this page first. Then open the app, go to Settings and tap <b>Restore</b>.</p>' : ''}`;
  if (wel) wel.innerHTML = installed ? '<h3>Installed</h3><p>You\'ll find <b>Adaptive Poker</b> on your Home screen or in your list of apps. You can start here or there. It\'s the same game.</p>'
    : `<h3>Keep it on your phone</h3><p>Add the game to your Home screen and it opens like any other app, full screen, even with no internet. You can do it now or after you've played. Your game comes with you either way.</p>
      ${one ? btn + or : ''}${installSteps()}<p class="small">These steps are also in Settings.</p>`;
}
addEventListener('hgp-install', renderInstall);
addEventListener('appinstalled', () => { installed = true; window.hgpInstall = null; renderInstall(); });
document.addEventListener('click', e => { if (e.target.closest?.('[data-install]')) askInstall(); });

/** A new player: what this is, and a name. On an iPhone in the browser, first how to install it, because the Home Screen
 *  app keeps its own separate save (a game started in Safari would be left behind). The same goes for a page opened inside
 *  another app. On Android the save is shared with the browser, so they can install whenever they like. Shown until they start. */
function welcome(here = false) {
  const D = DEVICE, intro = `<div class="eyebrow">Welcome</div><h2 class="wel-title">Adaptive AI Poker</h2><div class="wel-tag">You play. They learn.</div>`;
  if ((D.ios || D.inside) && !D.app && !here) {
    modal(`${intro}<p>Put it on your Home Screen first. It takes a few seconds, and then it works like any other app, even with no internet.</p>
      ${installSteps()}
      <p class="small">Do this before you play, because the app starts a new game.</p>
      <button class="btn" data-act="here">Play here instead</button>`, { here: () => welcome(true) });
    return;
  }
  modal(`${intro}<p>Poker against players with moods, bad habits and long memories. They notice how you play and adjust to it.</p>
    <p>You start at the kitchen table with $100 in play money. Do well and you'll move up to bigger games. After a hand, tap <b>Coach</b> to see what you got right and wrong.</p>
    <label class="wel-label" for="wel-name">What should they call you?</label><input type="text" id="wel-name" maxlength="14" autocomplete="off" autocapitalize="words" placeholder="Your name">
    <p class="small wel-err" id="wel-err"></p>
    <button class="btn primary" id="wel-go">Start playing</button>
    ${D.android && !D.app && !D.inside ? '<div id="wel-install"></div>' : ''}`, { done: () => {} });
  renderInstall();
  const inp = $('wel-name');
  const go = () => {
    const v = inp.value.trim().slice(0, 14);
    if (v && v !== game.settings.humanName) {
      if (game.nameTaken(v)) { $('wel-err').textContent = `There's already a player called ${v}. Try a nickname or add an initial.`; inp.focus(); return; }
      game.setHumanName(v);
    }
    game.settings.welcomed = true; game.save(); renderLobby(); $('modal').classList.add('hidden'); setTimeout(maybeReload, 300);
  };
  $('wel-go').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
}

// ======================================================================= the coach's screens
function buildCoachUI() {
  return makeCoachUI({ $, esc, modal, toast, cardHTML, game, model: coachModel,
    getAPs: () => game.s.roster.filter(r => r.models || r.memory).map(r => { try { return game.apFromRecord(r, null); } catch { return null; } }).filter(Boolean),
    onChange: () => { if (!$('tab-coach').classList.contains('hidden')) renderCoachTab(); renderCoachBadge(); } });
}
function renderCoachTab() { try { coachUI.renderTab($('coach-body')); glossify($('coach-body')); } catch (e) { console.warn('coach tab', e); $('coach-body').innerHTML = '<p class="hint">The coach hit a snag. Please flag it from the table log.</p>'; } renderCoachBadge(); }
function renderCoachBadge() { const n = coachModel.readySpots().length; const t = document.querySelector('.tab[data-tab="coach"]'); if (t) t.classList.toggle('has-dot', n > 0); }
coachUI = buildCoachUI();

// ======================================================================= boot
bindGlossary(); bindLobby(); bindControls(); renderLobby(); renderCoachBadge(); renderInstall(); artReady.then(() => { if (!sit) renderLobby(); });
setSound(game.settings.sound !== false); setHaptics(game.settings.haptics === true);
for (const evn of ['touchstart', 'pointerdown']) document.addEventListener(evn, unlockAudio, { once: true, passive: true });
if (game.s.current) {
  // the app was closed mid-game (iPhones do this to background apps): offer to pick up where you left off
  const cur = game.s.current, snap = cur.snap;
  // not going back: settled just as if you'd left the table (winnings, Sal's half, your record and your streak)
  const settle = () => {
    const r = game.settleAbandoned(); renderLobby();
    if (r?.refunded) toast('No hand had been played, so your entry was refunded.');
    else if (r?.place) toast(`You finished ${ordinal(r.place)}${r.prize ? ` and won ${money(r.prize)}` : ''}.`);
    else if (r) toast(`You cashed out ${money(r.cashOut)} (${r.net >= 0 ? 'up' : 'down'} ${money(Math.abs(r.net))})${r.backerPaid ? `. ${BACKER.name} took ${money(r.backerPaid)}` : ''}.`);
  };
  if (snap && snap.names?.length === 5 && cur.mode === 'tourney' && snap.stacks[0] <= 0) artReady.then(() => resumeSitting(snap));   // you were already out: show the result
  else if (snap && snap.names?.length === 5) {
    const what = cur.mode === 'cash' ? `your ${esc(CASH_STAKES.find(x => x.id === snap.stakeId)?.label ?? '')} cash game (stack ${money(snap.stacks[0])})` : `${snap.level === 'far' ? 'your game at The Far Table' : `your level ${snap.level} tournament`} (${chipsFmt(snap.stacks[0])} chips)`;
    const mid = !!game.openHand();
    modal(`<h2>Welcome back</h2><p>You were in the middle of ${mid ? 'a hand in ' : ''}${what}. Pick up where you left off?${mid ? ' You\'ll have the same cards. If you leave instead, the hand is finished without you: you check, or fold to a bet.' : ''}</p>
      <button class="btn primary" data-act="resume">Resume</button><button class="btn" data-act="leave">${cur.mode === 'cash' ? 'Cash out' : 'Leave (forfeit)'}</button>`, {
      resume: () => artReady.then(() => resumeSitting(snap)),
      leave: settle,
    });
  } else { settle(); toast('Your last game was interrupted; your chips went back into your bankroll.'); }
}
else if (!game.settings.welcomed && !game.s.career.hands && !game.s.sessionCount && !window.claude) welcome();
// v2.33: the coach keeps a book on everyone. Start it off from the hands already in this phone's logs, back to when
// today's playing styles arrived (v2.30). A game still open is counted when it ends.
if (!game.s.bookFrom) setTimeout(async () => {
  try {
    const until = game.s.current?.startedAt ?? boot, tr = new CoachTracker();
    for (const h of await log.all()) {
      if (h.kind !== 'hand' || h.at < STYLES_SINCE || h.at >= until) continue;
      const st = h.events?.find(e => e.type === 'hand_start'); if (!st?.names) continue;
      const shown = {}; for (const e of h.events) if (e.cards && ['showdown', 'reveal', 'show'].includes(e.type)) shown[e.seat] = { cards: e.cards };
      try { tr.add({ id: h.id, names: st.names, events: h.events, start: st.stacks, board: h.board ?? [], shown }); } catch { /* an odd old entry */ }
    }
    if (game.s.bookFrom) return;
    game.s.bookFrom = Date.now();
    const known = new Set(game.s.roster.map(r => r.char.name)), p = Object.fromEntries(Object.entries(tr.p).filter(([n]) => known.has(n)));
    foldIn(game.s.book ??= {}, p); game.save();
  } catch (e) { console.warn('book', e); }
}, 1200);
window.addEventListener('error', e => { try { log.flag('bug', 'uncaught: ' + e.message, { src: e.filename, line: e.lineno }); } catch { } });
window.addEventListener('unhandledrejection', e => { try { log.flag('bug', 'uncaught (async): ' + (e.reason?.message ?? e.reason), { stack: String(e.reason?.stack ?? '').slice(0, 800) }); } catch { } });
// updates: a new version downloads in the background; it switches over as soon as you're not mid-game
if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.claude) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
  navigator.storage?.persist?.().catch(() => {});   // ask the phone not to clear the saved copy when it's short of space
  const offline = t => { $('offline-state').textContent = t; };
  offline('Saving a copy to this phone…');
  navigator.serviceWorker.ready.then(r => {
    const ch = new MessageChannel();
    ch.port1.onmessage = e => offline(e.data ? 'Ready to play offline' : 'Not fully saved yet. Open the game once with a good connection.');
    r.active.postMessage('offline-check', [ch.port2]);
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    updatePending = true;
    if (!sit) maybeReload(); else { toast('A new version is ready. It will load when you leave the table.'); }
  });
  const checkForUpdate = () => navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(); });
  window.addEventListener('online', checkForUpdate);
}


// ======================================================================= recaps & "story of the night"
function captureRecap() {
  let coachNote = null; try { coachNote = coachModel.endSession(); game.save(); } catch (e) { console.warn('coach end', e); }
  const tr = ui?.session; if (!tr || tr.hands.filter(h => h.dealt).length < 3) return null;
  const hn = game.settings.humanName;
  const PHRASE = { bluffer: 'has you down as a bluffer', 'tight but stubborn': 'thinks you play few hands but never let go of them', 'calling station': 'thinks you never fold', 'always betting': 'says you bet every time it\'s checked to you',
    'easy to push around': 'thinks you fold too easily', tight: 'thinks you only play big hands', loose: 'thinks you play too many hands', aggressive: 'finds you aggressive' };
  const opinions = sit.aps.map(a => {
    const o = a.opinionOf(hn); const bits = [];
    if (PHRASE[o.label] && o.hands >= 15) bits.push(PHRASE[o.label]);
    if (o.grudge > .3) bits.push('is holding a grudge');
    else if (o.friendship > .3) bits.push('likes having you at the table');
    if (!bits.length && !o.feelings.length) return null;
    return { name: a.name, look: a.char.look, line: bits.join(', and '), feeling: o.feelings[0] ?? null };
  }).filter(Boolean);
  // people who agree get one line ("Gus, Dot and Lena all think you never fold"); feelings stay personal
  const merged = [], byLine = {};
  for (const o of opinions) {
    if (o.line && !o.feeling) { if (byLine[o.line]) { byLine[o.line].names.push(o.name); continue; } byLine[o.line] = { ...o, names: [o.name] }; merged.push(byLine[o.line]); }
    else merged.push({ ...o, names: [o.name] });
  }
  for (const m of merged) if (m.names.length > 1) { m.name = m.names.slice(0, -1).join(', ') + ' and ' + m.names.at(-1); m.line = 'all ' + m.line.replace(/^thinks /, 'think ').replace(/^has /, 'have ').replace(/^says /, 'say ').replace(/^finds /, 'find ').replace(/^is /, 'are ').replace(/^likes /, 'like '); }
  const story = storyHand(tr);
  const moments = pickMoments(tr).filter(m => m.h !== story).map(m => ({ kind: m.kind, title: m.title, text: m.text, hand: m.h }));
  const venue = venueById(sit.venueId)?.name ?? '';
  return { at: Date.now(), mode: sit.mode, venue, stats: sessionStats(tr), moments: moments.slice(0, 3), story, opinions: merged.slice(0, 5), coach: coachNote };
}
function saveRecap(rc, headline) {
  rc.headline = headline;
  try { game.s.lastRecap = JSON.parse(JSON.stringify(rc)); game.save(); } catch (e) { console.warn('recap save', e); }
}
const recapFmt = rc => c => rc.mode === 'tourney' ? chipsFmt(c) : money(c);
function miniHand(h) {
  return `<div class="rc-cards">${h.you ? h.you.map(c => cardHTML(c)).join('') : ''}<span class="rc-gap"></span>${(h.board || []).map(c => cardHTML(c)).join('')}</div>`;
}
function showRecap(rc) {
  if (!rc) return;
  const f = recapFmt(rc), st = rc.stats;
  const when = new Date(rc.at).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  const story = rc.story;
  const storyWinner = story ? story.wins.map(w => (w.seat === 0 ? 'You' : story.names[w.seat])).join(' & ') : '';
  modal(`<button class="modal-x" data-act="ok" aria-label="Close">✕</button><div class="eyebrow">${esc(rc.venue)} · ${esc(when)}</div><h2>${esc(rc.headline || 'How the night went')}</h2>
    <p class="muted small">${st.hands} hands · you played ${st.played}% · won ${st.potsWon} pot${st.potsWon === 1 ? '' : 's'}${st.showdowns ? ` · ${st.showdownsWon} of ${st.showdowns} showdowns` : ''} · ${st.minutes} min</p>
    ${story ? `<div class="rc-story"><div class="eyebrow">The hand of the night</div><div class="rc-story-line">${f(story.pot)} pot · ${esc(storyWinner)} took it</div>${miniHand(story)}
      <button class="btn primary" data-act="story">▶ Replay it</button></div>` : ''}
    ${rc.moments.length ? `<div class="rc-moments">${rc.moments.map((m, i) => `<div class="rc-moment"><div class="rc-mt">${esc(m.title)}</div><div class="rc-mx">${esc(m.text)}</div>${miniHand(m.hand)}
      ${m.hand.events ? `<button class="linkish" data-act="m${i}">Replay ›</button>` : ''}</div>`).join('')}</div>` : ''}
    <div class="rc-table"><div class="eyebrow">What the table thinks of you now</div>
      ${rc.opinions.length ? rc.opinions.map(o => `<div class="rc-op"><span class="rc-face">${faceHTML(o.names?.[0] ?? o.name, o.look, 30)}</span><span><b>${esc(o.name)}</b> ${esc(o.line || '')}${o.feeling ? `${o.line ? '. ' : ' '}<span class="muted">“${esc(o.feeling)}”</span>` : ''}</span></div>`).join('') : '<p class="muted small">Nobody has figured you out yet.</p>'}</div>
    ${coachUI.recapCard(rc.coach)}
    <button class="btn primary" data-act="ok">Back to lobby</button>`, {
    practice: () => coachUI.practice(),
    ...coachUI.recapActions(rc.coach),
    story: () => playReplay(story, rc),
    ...Object.fromEntries(rc.moments.map((m, i) => [`m${i}`, () => playReplay(m.hand, rc)])),
  });
}
function playReplay(h, rc) {
  if (!h?.events) return;
  const f = recapFmt(rc);
  const { steps, seats } = replaySteps(h, f);
  let i = 0, playing = true, timer = null;
  modal(`<button class="modal-x" data-act="ok" aria-label="Close">✕</button><div class="eyebrow">Hand #${h.id} · replay</div>
    <div class="rp"><div class="rp-board" id="rp-board"></div><div class="rp-pot" id="rp-pot"></div>
      <div class="rp-cap" id="rp-cap"></div><div class="rp-seats" id="rp-seats"></div>
      <div class="rp-bar"><div class="rp-prog" id="rp-prog"></div></div></div>
    <div class="row gap"><button class="btn" data-act="back">‹ Recap</button><button class="btn" id="rp-play">Pause</button><button class="btn" id="rp-next">Step ›</button></div>
    <button class="btn primary" data-act="ok">Back to lobby</button>`, {
    back: () => { clearTimeout(timer); showRecap(rc); },
  });
  const render = () => {
    const s = steps[i];
    $('rp-board').innerHTML = [0, 1, 2, 3, 4].map(k => k < s.board ? cardHTML(h.board[k], k === s.board - 1 && s.street ? 'deal' : '') : '<div class="cardf slot"></div>').join('');
    $('rp-pot').textContent = 'Pot ' + f(s.pot);
    $('rp-cap').textContent = s.cap;
    $('rp-seats').innerHTML = seats.map(seat => {
      const nm = seat === 0 ? 'You' : h.names[seat];
      const folded = Object.entries(s.act).some(([k, v]) => +k === seat && v === 'Fold');
      const cards = seat === 0 ? h.you : (h.holes?.[seat] ?? s.shown?.[seat]);
      const look = h.looks?.[seat];
      return `<div class="rp-seat ${s.focus === seat ? 'focus' : ''} ${s.winner === seat ? 'won' : ''} ${folded ? 'folded' : ''}">
        <span class="rp-face">${seat === 0 ? youFace() : faceHTML(nm, look, 34)}</span><span class="rp-name">${esc(nm)}</span>
        <span class="rp-act">${esc(s.act[seat] ?? '')}</span><span class="rp-cards">${(cards ?? [null, null]).map(c => cardHTML(c)).join('')}</span></div>`;
    }).join('');
    $('rp-prog').style.width = `${Math.round(100 * (i + 1) / steps.length)}%`;
    $('rp-play').textContent = i >= steps.length - 1 ? 'Watch again' : playing ? 'Pause' : 'Play';
  };
  const stopOnClose = new MutationObserver(() => { if ($('modal').classList.contains('hidden') || !$('rp-cap')) { clearTimeout(timer); playing = false; stopOnClose.disconnect(); } });
  stopOnClose.observe($('modal'), { attributes: true, childList: true, subtree: true });
  const tick = () => { clearTimeout(timer); if (!playing || i >= steps.length - 1) { render(); return; } timer = setTimeout(() => { i++; render(); tick(); }, steps[i].street ? 2000 : steps[i + 1]?.final ? 1800 : 1400); };
  $('rp-play').onclick = e => { e.stopPropagation(); if (i >= steps.length - 1) { i = 0; playing = true; } else playing = !playing; render(); tick(); };
  $('rp-next').onclick = e => { e.stopPropagation(); playing = false; clearTimeout(timer); if (i < steps.length - 1) i++; render(); };
  render(); tick();
}

// ------------------------------------------------------------------ why the winner won
// Lights up the five cards that made the winning hand (dims the rest) and says, under the board, what beat what.
function explainWin(ev) {
  const board = sit.table.board.slice(); if (board.length < 5) return;
  const W = describeHand([...ev.cards, ...board]);
  // the best hand it beat: other hands shown down this hand
  let L = null, loser = null;
  for (const [s, x] of Object.entries(ui.cur?.shown ?? {})) {
    if (+s === ev.seat || !x.cards || ui.cur.wins.some(w => w.seat === +s)) continue;
    const d = describeHand([...x.cards, ...board]);
    if (!L || d.score > L.score) { L = d; loser = +s; }
  }
  // you always know your own cards: if you were in to the end and lost, that's the comparison that matters most
  if (ev.seat !== 0 && ui.cur?.you && !ui.folded.has(0) && !ui.cur.wins.some(w => w.seat === 0) && !(0 in (ui.cur.shown ?? {}))) {
    const d = describeHand([...ui.cur.you, ...board]);
    L = d; loser = 0;
  }
  if (game.settings.whyStyle !== 'full') return explainLight(ev, W, L, loser, board);
  const who = ev.seat === 0 ? 'You' : name(ev.seat);
  const whose = s => s === 0 ? 'your' : `${name(s)}'s`;
  let msg = `${who} ${ev.seat === 0 ? 'win' : 'wins'} with ${W.text}`;
  if (L) {
    const why = whyWon(W, L);
    if (why.kicker) msg = `Both had ${why.same.replace(/^a /, 'a ')}. ${ev.seat === 0 ? 'Your' : name(ev.seat) + "'s"} ${why.kicker} kicker wins it`;
    else if (!why.split) msg += `, beating ${whose(loser)} ${L.text.replace(/^a /, '')}`;
  }
  const split = ui.cur.wins.length > 1 && L && whyWon(W, L).split;
  $('table-msg').textContent = split ? `Split pot: same hand (${W.text})` : msg;
  $('table-msg').classList.add('why');
  // highlight the five cards, dim the rest
  const used = new Set(W.five);
  const scope = [$('board'), $('front-' + ev.seat), ev.seat === 0 ? $('you-cards') : null].filter(Boolean);
  for (const el of scope) for (const c of el.querySelectorAll('.cardf[data-c]')) {
    const v = +c.dataset.c; c.classList.toggle('used', used.has(v)); c.classList.toggle('dim', !used.has(v));
  }
}

// the lighter version: one short line, short hand names ("Straight beats your pair of 3s")
function shortHand(d) {
  const W = ['deuce', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'];
  const w = i => W[d.rs[i]], ws = i => (d.rs[i] === 4 ? 'sixes' : W[d.rs[i]] + 's');
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const top = (d.cat === 4 || d.cat === 8) && d.rs[0] === 3 && d.rs[4] === 12 ? 'five' : w(0);
  return cap([`${w(0)} high`, `pair of ${ws(0)}`, `two pair, ${ws(0)} & ${ws(1)}`, `three ${ws(0)}`, `straight to the ${top}`, `${w(0)}-high flush`,
    `${ws(0)} full of ${ws(1)}`, `four ${ws(0)}`, `straight flush to the ${top}`][d.cat]);
}
function explainLight(ev, W, L, loser) {
  let msg = shortHand(W);
  if (L) {
    const why = whyWon(W, L);
    if (why.split) msg = 'Split pot: same hand';
    else if (why.kicker) msg = `${shortHand(W)}, ${why.kicker} kicker wins`;
    else msg += ` beats ${loser === 0 ? 'your' : name(loser) + "'s"} ${shortHand(L).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())}`;
  }
  $('table-msg').textContent = msg; $('table-msg').classList.add('why', 'light');
  const used = new Set(W.five);
  const scope = [$('board'), $('front-' + ev.seat), ev.seat === 0 ? $('you-cards') : null].filter(Boolean);
  for (const el of scope) for (const c of el.querySelectorAll('.cardf[data-c]')) { const v = +c.dataset.c; c.classList.toggle('used', used.has(v)); c.classList.toggle('dim', !used.has(v)); }
}

// iOS 26 sometimes leaves the page shifted after the on-screen keyboard closes (e.g. after typing a bug note),
// which cuts off the bottom buttons. Put the page back where it belongs whenever typing ends.
function settleViewport() { if (window.scrollY || document.scrollingElement?.scrollTop) window.scrollTo(0, 0); }
document.addEventListener('focusout', e => { if (e.target?.matches?.('input, textarea')) { setTimeout(settleViewport, 60); setTimeout(settleViewport, 400); } });
window.visualViewport?.addEventListener('resize', () => setTimeout(settleViewport, 60));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(settleViewport, 60); });
