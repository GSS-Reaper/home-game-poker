// The coach's book on everyone you've played: what each person did in hands you were both dealt into, added up over all
// your games. Only things you could see: actions, and cards that were actually shown.
// The same record is kept for tonight; when a game ends, tonight's record is added to the book.
export const COUNTS = ['dealt', 'vpip', 'pfr', 'bets', 'bigBets', 'faced', 'foldedToBet', 'stealOpp', 'steal', 'stealVsYou', 'limpOpp', 'limp', 'tbOpp', 'tb', 'f3bOpp', 'f3b', 'cbOpp', 'cb', 'callsPost'];
const SHOWN = 24;      // how many shown hands to remember per person (the latest)
export function blank(s = {}) { for (const k of COUNTS) s[k] ??= 0; s.sdAfterBig ??= []; s.shown ??= []; return s; }
/** a + b, with a's counts scaled by k (used to lean on tonight when someone isn't playing like themselves) */
export function addUp(a, b, k = 1) {
  const o = {}; for (const c of COUNTS) o[c] = (a?.[c] ?? 0) * k + (b?.[c] ?? 0);
  for (const c of ['sdAfterBig', 'shown']) o[c] = [...(a?.[c] ?? []), ...(b?.[c] ?? [])].slice(-SHOWN);
  return o;
}
/** add a night's record to the book */
export function foldIn(book, night) { for (const [name, st] of Object.entries(night)) if (st?.dealt) book[name] = addUp(book[name], st); return book; }
/** is this person playing very differently tonight from how they usually do? Returns 'looser' | 'tighter' | null */
export function unlike(old, now) {
  if (!old || !now || old.dealt < 30 || now.dealt < 15) return null;
  const p = Math.min(.95, Math.max(.05, old.vpip / old.dealt)), d = now.vpip / now.dealt - p;
  const z = d / Math.sqrt(p * (1 - p) * (1 / now.dealt + 1 / old.dealt));
  return Math.abs(d) > .13 && Math.abs(z) > 2.3 ? (d > 0 ? 'looser' : 'tighter') : null;
}
