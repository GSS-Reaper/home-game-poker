// Where your game is kept on the phone. Two copies:
//   - localStorage: instant, but iPhones cap it at about 5 MB, which a long career can outgrow
//   - IndexedDB ("the disk copy"): room for hundreds of MB, written in the background after every save,
//     plus one backup a day for the last five days, used only if both main copies turn out unreadable
// On opening, the newest readable copy wins. Nothing is ever trimmed just to fit.
const KEY = 'hgp.v2.state', MARK = 'hgp.v2.saved', DB = 'hgp-save', ST = 'kv', DAYS = 5;
const ls = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const getLS = k => { try { return ls()?.getItem(k) ?? null; } catch { return null; } };
const setLS = (k, v) => { try { ls().setItem(k, v); return true; } catch { return false; } };
const delLS = k => { try { ls()?.removeItem(k); } catch { } };
const parse = t => { try { const s = JSON.parse(t ?? 'null'); return s && Array.isArray(s.roster) && Number.isFinite(s.bankroll) ? s : null; } catch { return null; } };

let dbp = null, queued = null, running = null, onFail = null;
function db() {
  return (dbp ??= new Promise((res, rej) => {
    if (!globalThis.indexedDB) return rej(new Error('no disk storage'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST);
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); r.result.onclose = () => { dbp = null; }; res(r.result); };
    r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
  }).catch(e => { dbp = null; throw e; }));
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => { const t = d.transaction(ST, mode), out = fn(t.objectStore(ST)); t.oncomplete = () => res(out?.result); t.onerror = t.onabort = () => rej(t.error ?? new Error('save failed')); });
}
const within = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timed out')), ms))]);

/** the newest readable copy of the game, or null for a new player. Throws only if a newer copy exists that can't be reached. */
export async function openStore() {
  const quick = parse(getLS(KEY)), mark = +(getLS(MARK) ?? 0);
  // the disk copy is known to be newer than the quick one (the quick one no longer fits): it's worth waiting for
  const must = mark > (quick?.savedAt ?? (quick ? mark : 0));
  let disk = null;
  try { disk = parse(await within(tx('readonly', s => s.get('state')), must ? 12000 : 1500)); } catch (e) { if (must) throw e; }
  let best = [quick, disk].filter(Boolean).sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0))[0] ?? null;
  if (!best) {      // unreadable main copies: fall back on the latest daily backup, if there is one
    try { const keys = (await within(tx('readonly', s => s.getAllKeys()), 1500)).filter(k => String(k).startsWith('day:')).sort().reverse(); for (const k of keys) if ((best = parse(await tx('readonly', s => s.get(k))))) break; } catch { }
  }
  return best;
}
/** save this text (the whole game as JSON, stamped with `at`) */
export function writeStore(text, at) {
  const quick = setLS(KEY, text);
  queued = { text, at, quick };
  if (quick) setLS(MARK, String(at));
  if (globalThis.indexedDB) start();
  else if (!quick) onFail?.();
}
function start() { running ??= flush().finally(() => { running = null; if (queued) start(); }); }
async function flush() {
  while (queued) {
    const q = queued; queued = null;
    try {
      const day = 'day:' + new Date(q.at).toISOString().slice(0, 10);
      await tx('readwrite', s => {
        s.put(q.text, 'state');
        const all = s.getAllKeys(); all.onsuccess = () => {
          const days = all.result.filter(k => String(k).startsWith('day:')).sort();
          if (!days.includes(day)) { s.put(q.text, day); for (const k of days.slice(0, Math.max(0, days.length + 1 - DAYS))) s.delete(k); }
        };
      });
      // too big for the quick copy: now that the disk copy is safe, drop the outdated quick one and note where the game lives
      if (!q.quick) { delLS(KEY); setLS(MARK, String(q.at)); }
    } catch (e) { console.warn('disk save', e); if (!q.quick) onFail?.(); }
  }
}
// ---- the hand being played right now: a small separate note, rewritten after every action, so closing the app
// mid-hand brings you back to the same cards. It only counts if it belongs to the game that's saved.
const HAND = 'hgp.v2.hand';
export const saveHand = h => setLS(HAND, JSON.stringify(h));
export const readHand = () => { try { return JSON.parse(getLS(HAND) ?? 'null'); } catch { return null; } };
export const dropHand = () => delLS(HAND);
/** called when a save reached neither copy */
export function onSaveFailed(fn) { onFail = fn; }
export const settled = async () => { while (running) await running; };
