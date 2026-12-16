// On-device AI coach: a small language model running on the phone's GPU (WebGPU, via WebLLM).
// The coach's own analysis (coach.js, sizing.js, aggression.js, story.js, coachmodel.js) works out the facts of each
// decision. The model only writes them up as fresh, specific prose. It never decides anything.
// Safety net: every number the model writes must appear in the facts it was given, and it must avoid praise words;
// otherwise it tries once more, then the built-in text is used.
// Works offline once the model has been downloaded (the model files are kept in the browser's cache storage).

const LIB = '../vendor/web-llm-0.2.89.js';

// Models small enough for iPhone Safari's memory limit for one web page (about 2 GB, reports say).
export const AI_MODELS = [
  { id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC', f32: 'Llama-3.2-1B-Instruct-q4f32_1-MLC', name: 'Llama 3.2 1B', size: '~0.9 GB', note: 'Recommended: the best balance of writing and memory.' },
  { id: 'gemma3-1b-it-q4f16_1-MLC', f32: null, name: 'Gemma 3 1B', size: '~0.7 GB', note: 'Smallest. Try if the first one crashes.' },
  { id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', f32: 'Qwen2.5-1.5B-Instruct-q4f32_1-MLC', name: 'Qwen 2.5 1.5B', size: '~1.6 GB', note: 'Bigger and a bit smarter. Close to the iPhone page memory limit — may crash.' },
];

const BANNED = /\b(great|nice|well done|excellent|awesome|fantastic|solid play|good job|bravo|kudos|amazing|impressive)\b/i;

const state = { engine: null, modelId: null, loading: null, status: 'off', progress: 0, text: '', error: null, speed: null };
let listeners = [];
const emit = () => listeners.forEach(f => { try { f({ ...state }); } catch { } });
export const aiState = () => ({ ...state });
export const onAiState = f => { listeners.push(f); return () => { listeners = listeners.filter(x => x !== f); }; };

export function aiSupported() { return state.modelId === 'mock' || (typeof navigator !== 'undefined' && !!navigator.gpu); }

async function pickVariant(m) {
  try {
    const ad = await navigator.gpu.requestAdapter();
    if (!ad) return null;
    return ad.features.has('shader-f16') || !m.f32 ? m.id : m.f32;
  } catch { return m.id; }
}

export async function isDownloaded(m) {
  try { const w = await import(LIB); const id = await pickVariant(m); return id ? await w.hasModelInCache(id) : false; } catch { return false; }
}
export async function deleteModel(m) {
  const w = await import(LIB);
  for (const id of [m.id, m.f32].filter(Boolean)) { try { await w.deleteModelAllInfoInCache(id); } catch { } }
  if (state.modelId === m.id || state.modelId === m.f32) await unload();
}
export async function unload() {
  try { await state.engine?.unload?.(); } catch { }
  state.engine = null; state.modelId = null; state.status = 'off'; emit();
}

/** download (first time) and load the model; resolves when it is ready to write */
export function load(m) {
  if (state.engine && (state.modelId === m.id || state.modelId === m.f32)) return Promise.resolve(state.engine);
  if (state.loading) return state.loading;
  state.loading = (async () => {
    try {
      if (!aiSupported()) throw new Error('This browser has no WebGPU, which the AI coach needs (iOS 26 or later).');
      if (state.engine) await unload();
      state.status = 'loading'; state.progress = 0; state.text = 'Starting…'; state.error = null; emit();
      const w = await import(LIB);
      const id = await pickVariant(m);
      if (!id) throw new Error('No GPU adapter available.');
      const initProgressCallback = r => { state.progress = r.progress ?? 0; state.text = r.text ?? ''; emit(); };
      let engine;
      try {
        const worker = new Worker(new URL('./aiworker.js', import.meta.url), { type: 'module' });
        engine = await w.CreateWebWorkerMLCEngine(worker, id, { initProgressCallback });
      } catch (err) {
        // some browsers can't use the GPU from a worker: run on the page instead
        state.text = 'Retrying without a background worker…'; emit();
        engine = await w.CreateMLCEngine(id, { initProgressCallback });
      }
      state.engine = engine; state.modelId = id; state.status = 'ready'; state.progress = 1; state.text = 'Ready'; emit();
      return engine;
    } catch (err) {
      state.status = 'error'; state.error = String(err?.message ?? err); emit();
      throw err;
    } finally { state.loading = null; }
  })();
  return state.loading;
}

// ------------------------------------------------------------------ the facts for one decision, in plain lines
const RANKS = '23456789TJQKA';
const SUITS = { 0: '♣', 1: '♦', 2: '♥', 3: '♠' };
const cardTxt = c => (RANKS[c >> 2] === 'T' ? '10' : RANKS[c >> 2]) + SUITS[c & 3];
const bb = (v, b) => `${+(v / b).toFixed(1)} BB`;
const pct = x => `${Math.round(x * 100)}%`;
const VERDICT = { good: 'Correct', tune: 'Imprecise (right idea, executed imperfectly)', ok: 'Mistake', leak: 'Costly mistake' };

export function factsFor(st, hand) {
  const s = st.spot, L = [];
  // the key decision comes with the coach's full notes: the situation, the read, the night, the pressure, the verdict
  const M = hand?.review?.moment;
  if (M && hand.review.steps[M.i] === st) {
    const H = { scene: 'Situation', read: 'What the opponent could have', night: 'Earlier tonight', tour: 'Tournament pressure', hard: 'Why it was hard', verdict: 'Answer', root: 'Where it started', size: 'Bet size', tune: 'What was better' };
    for (const x of M.paras) L.push(`${H[x.k] ?? 'Note'}: ${x.text}`);
    if (M.next) L.push(`Advice for next time: ${M.next}`);
    if (st.pattern) L.push(`Player's long-term record: ${st.pattern}`);
    return L.join('\n');
  }
  if (s) {
    L.push(`Street: ${s.street}. Your cards: ${s.you.map(cardTxt).join(' ')}.${s.board?.length ? ` Board: ${s.board.map(cardTxt).join(' ')}.` : ''}`);
    L.push(`Pot: ${bb(s.pot, s.bb)}. ${s.toCall > 0 ? `You had to call ${bb(s.toCall, s.bb)}${s.villain ? ` (bet by ${s.villain})` : ''}.` : 'Nobody had bet yet.'} Position: ${s.pos}.`);
    if (s.against?.length) L.push(`Opponents still in: ${s.against.join(', ')}.${s.read ? ` What we know about ${s.villain ?? s.against[0]}: ${s.read}` : ''}`);
  }
  L.push(`What you did: ${st.verb}.`);
  L.push(`Coach's verdict: ${VERDICT[st.verdict] ?? st.verdict} — ${st.title}.${st.better && st.verdict !== 'good' ? ` Better play: ${st.better}.` : ''}`);
  if (st.why) L.push(`Analysis: ${st.why}`);
  if (st.math) L.push(`Numbers: ${st.math}`);
  const z = st.sizing;
  if (z) {
    const v = x => z.unit === 'pot' ? pct(x) + ' of the pot' : z.unit === 'x' ? x.toFixed(1) + ' times their bet' : x.toFixed(1) + ' BB';
    L.push(`Bet size check: ${z.label}. ${z.sizeDesc ?? ''} A size of ${v(z.lo)} to ${v(z.hi)} fit this spot because ${(z.reasons ?? []).slice(0, 2).join('; and ')}.`);
  }
  const P = st.push;
  if (P) L.push(`Push-or-hold check: ${P.label}. ${P.pros?.length ? `For pushing: ${P.pros.join('; ')}. ` : ''}${P.cons?.length ? `Against: ${P.cons.join('; ')}. ` : ''}A bet would win the pot right away about ${pct(P.fe)} of the time. Pushing was worth about ${P.diffBB} BB ${P.diffBB >= 0 ? 'more' : 'less'} than ${P.passDesc} by rough estimate.`);
  if (st.opp) L.push(`Opponent's habits tonight (${st.opp.label}): ${st.opp.text.replace(/\n+/g, ' ')}`);
  const Li = st.line;
  if (Li) L.push(`How it fits the player's earlier actions this hand: ${Li.label}. Their line: ${Li.lineSoFar}. ${Li.signal}`);
  if (st.pattern) L.push(`Player's long-term record: ${st.pattern}`);
  if (st.history) L.push(`More history: ${st.history}`);
  if (st.tune?.length) L.push(`Detail: ${st.tune.join(' ')}`);
  return L.join('\n');
}

const SYSTEM = `You are a blunt, neutral poker coach talking to a player about one decision.
Rules:
- Write 4 to 6 sentences of plain, everyday English, speaking to the player as "you". No headings, no lists.
- Describe how the moment looked at the table, then say what the right play was and why. Be critical rather than kind.
- If the facts mention something from earlier tonight or the tournament, use it: it matters more than general advice.
- Avoid poker slang. Say "just called", not "limped"; "the hands they could have", not "range".
- If the facts say it was close, say it was close. Do not call it a mistake.
- Use only the facts provided. Every number you write must appear in the facts. Never invent odds, sizes or history.
- Do not praise. Never use words like great, nice, well done, excellent, solid.`;

const recentOpenings = [];

function numbersIn(t) { return (t.match(/\d+(?:\.\d+)?/g) ?? []).map(Number); }
function verify(out, facts) {
  if (!out || out.trim().length < 40) return 'too short';
  if (BANNED.test(out)) return 'praise';
  const ok = new Set(numbersIn(facts));
  for (const n of numbersIn(out)) {
    if (n <= 3 || ok.has(n)) continue;
    if ([...ok].some(x => Math.abs(x - n) <= Math.max(.5, x * .02))) continue;
    return `number ${n} not in facts`;
  }
  return null;
}

/** write the note for one decision; onText(textSoFar) streams. Returns { text, ok, reason } */
export async function writeNote(st, hand, onText, opts = {}) {
  const engine = state.engine; if (!engine) return { ok: false, reason: 'not loaded' };
  const facts = factsFor(st, hand);
  const avoid = recentOpenings.length ? `\nRecent notes began like this; begin differently: ${recentOpenings.map(x => `"${x}…"`).join(' / ')}` : '';
  let reason = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const user = `Facts about the decision:\n${facts}\n${avoid}\n\nWrite the coaching note now.${attempt ? ' Use fewer numbers, only ones listed above, and no praise.' : ''}`;
    let text = '';
    const t0 = performance.now(); let toks = 0;
    try {
      const stream = await engine.chat.completions.create({ messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }],
        stream: true, temperature: attempt ? .5 : .8, top_p: .9, max_tokens: 220 });
      for await (const ch of stream) {
        if (opts.cancelled?.()) { try { await engine.interruptGenerate(); } catch { } return { ok: false, reason: 'cancelled' }; }
        const d = ch.choices?.[0]?.delta?.content ?? '';
        if (d) { text += d; toks++; onText?.(text, false); }
      }
    } catch (err) { return { ok: false, reason: String(err?.message ?? err) }; }
    const secs = (performance.now() - t0) / 1000; if (toks > 5) state.speed = +(toks / secs).toFixed(1);
    text = text.trim();
    reason = verify(text, facts);
    if (!reason) {
      recentOpenings.push(text.split(/\s+/).slice(0, 6).join(' ')); if (recentOpenings.length > 4) recentOpenings.shift();
      return { ok: true, text };
    }
    onText?.('', true);
  }
  return { ok: false, reason };
}

/** a quick check from the settings screen: how fast does it write on this phone? */
export async function speedTest() {
  const engine = state.engine; if (!engine) throw new Error('Load the model first');
  const t0 = performance.now(); let n = 0, text = '';
  const stream = await engine.chat.completions.create({ messages: [{ role: 'user', content: 'In three sentences, explain why calling a big bet with a weak hand loses money over time.' }], stream: true, max_tokens: 120, temperature: .7 });
  for await (const ch of stream) { const d = ch.choices?.[0]?.delta?.content ?? ''; if (d) { n++; text += d; } }
  const secs = (performance.now() - t0) / 1000;
  state.speed = +(n / secs).toFixed(1); emit();
  return { tokensPerSec: state.speed, secs: +secs.toFixed(1), text };
}

// test hook: a fake engine for automated tests (no GPU in the test browser)
export function _useMockEngine(make) { state.engine = make(); state.modelId = 'mock'; state.status = 'ready'; emit(); }
