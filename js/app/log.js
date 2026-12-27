// Logs everything: every hand (all events, including every artificial player's reasoning),
// your own decisions and timing, and your flags ("bug", "felt unnatural"). Kept on the device in
// IndexedDB. When the page runs as a Claude artifact, each hand is also saved where Claude can read it.
// "Send logs to Claude" exports a file via the iPhone share sheet (e.g. to Google Drive).
const DB = 'hgp-logs', STORE = 'entries';

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { autoIncrement: true });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}

const CK = 'hgp.v2.checkpoint';
export class Log {
  constructor() {
    this.sid = 'S' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12) + Math.random().toString(36).slice(2, 5);
    this.hand = null; this.handCount = 0; this.flags = 0;
    this.dbp = idb().catch(() => null);
    this.remote = null;
    this.remoteReady = (async () => {
      try { if (window.claude?.use) this.remote = await window.claude.use('db'); } catch { this.remote = null; }
    })();
  }
  async put(entry) {
    entry.sid = this.sid; entry.at = entry.at ?? Date.now();
    const db = await this.dbp; if (!db) return;
    await new Promise(r => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).add(entry); tx.oncomplete = r; tx.onerror = r; });
  }
  async remoteSet(path, data) {
    await this.remoteReady;
    if (!this.remote) return;
    try { await this.remote.doc(path).set(JSON.parse(JSON.stringify(data))); } catch (e) { console.warn('remote log failed', e); }
  }
  session(info) {
    this.sessionInfo = info;
    this.put({ kind: 'session', info });
    this.remoteSet(`playtest/${this.sid}`, { kind: 'session', at: Date.now(), info, app: 'v2' });
  }
  startHand(id) { this.hand = { id, events: [], decisions: [], human: [], flags: [] }; }
  event(ev) {
    if (!this.hand) { this.put({ kind: 'event', ev }); return; }
    // the table history array is huge and redundant: never log views
    const { history, ...rest } = ev;
    this.hand.events.push(rest);
  }
  decision(name, trace) { this.hand?.decisions.push({ name, ...trace }); }
  human(d) { this.hand?.human.push(d); }
  // flight recorder: the hand in progress (plus what the app was doing) is copied to local storage every few seconds
  // and whenever the app is hidden, so if it freezes and gets closed, the next launch files it as an 'unfinished' hand
  checkpoint(extra = {}) {
    try { localStorage.setItem(CK, JSON.stringify({ sid: this.sid, at: Date.now(), hand: this.hand ? { ...this.hand, decisions: undefined } : null, ...extra })); } catch {}
  }
  recoverCheckpoint() {
    let ck = null; try { ck = JSON.parse(localStorage.getItem(CK) || 'null'); localStorage.removeItem(CK); } catch {}
    if (ck && (ck.hand || ck.trouble?.length)) { const { sid, at, ...rest } = ck; this.put({ kind: 'unfinished', from: sid, savedAt: at, ...rest }); return ck; }
    return null;
  }
  endHand(extra = {}) {
    if (!this.hand) return;
    const h = { kind: 'hand', ...this.hand, ...extra };
    this.handCount++;
    this.put(h);
    this.remoteSet(`playtest/${this.sid}/hands/h${String(this.handCount).padStart(4, '0')}`, h);
    this.lastHand = h; this.hand = null;
  }
  /** a flag from the player: kind 'bug' | 'unnatural' | 'note' */
  flag(kind, text, ctx = {}) {
    this.flags++;
    const f = { kind: 'flag', flag: kind, text, ctx, hand: ctx.hand ?? this.lastHand?.id ?? null };
    this.put(f);
    this.remoteSet(`playtest/${this.sid}/flags/f${String(this.flags).padStart(3, '0')}`, f);
  }
  async all() {
    const db = await this.dbp; if (!db) return [];
    return new Promise(r => { const q = db.transaction(STORE).objectStore(STORE).getAll(); q.onsuccess = () => r(q.result); q.onerror = () => r([]); });
  }
  async count() {
    const db = await this.dbp; if (!db) return 0;
    return new Promise(r => { const q = db.transaction(STORE).objectStore(STORE).count(); q.onsuccess = () => r(q.result); q.onerror = () => r(0); });
  }
  /** keep the logs from growing without end: past `max` entries the oldest go, except your flags */
  async prune(max = 6000) {
    const over = (await this.count()) - max; if (over < 200) return;
    const db = await this.dbp;
    await new Promise(r => { const tx = db.transaction(STORE, 'readwrite'); let n = over; tx.oncomplete = tx.onerror = r;
      tx.objectStore(STORE).openCursor().onsuccess = e => { const c = e.target.result; if (!c || n <= 0) return; if (c.value.kind !== 'flag') { c.delete(); n--; } c.continue(); }; });
  }
  async clear() {
    const db = await this.dbp; if (!db) return;
    await new Promise(r => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).clear(); tx.oncomplete = r; });
  }
  /** export everything as a file and open the share sheet (falls back to a download) */
  // step 1 (slow, can wait on the database): build the file
  async prepareExport(extra = {}) {
    const entries = await this.all();
    const text = JSON.stringify({ exportedAt: new Date().toISOString(), app: 'Adaptive AI Poker v2', ...extra, entries });
    const name = `poker-logs-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.txt`;
    const file = new File([text], name, { type: 'text/plain' });
    return { text, name, file, hands: entries.filter(e => e.kind === 'hand').length, kb: Math.round(text.length / 1024) };
  }
  // step 2 (must run straight from a tap, or iPhones block it): open the share sheet
  share(prep) {
    if (!navigator.canShare?.({ files: [prep.file] })) return Promise.reject(new Error('unsupported'));
    return navigator.share({ files: [prep.file], title: 'Poker logs for Claude' });
  }
  copy(prep) { return navigator.clipboard.writeText(prep.text); }

}
