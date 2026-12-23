// Everything lives on this device. Two alternating slots in localStorage, plus a daily copy in IndexedDB.
// Nothing is ever sent anywhere.
const KEY = 'bobahome.save.';
let mem = null; // used when storage is blocked, or for tests with ?fresh
export const Save = {
  volatile: false, blocked: false,
  read() {
    if (this.volatile) return mem;
    let best = null;
    for (const s of ['a', 'b']) {
      try { const t = localStorage.getItem(KEY + s); if (!t) continue; const o = JSON.parse(t); if (o && o.state && (!best || o.n > best.n)) { best = o; best.slot = s; } } catch (e) { console.warn('save slot unreadable', s, e); }
    }
    return best;
  },
  n: 0, slot: 'a',
  write(state) {
    const o = { n: ++this.n, at: Date.now(), state };
    if (this.volatile) { mem = JSON.parse(JSON.stringify(o)); return true; }
    const slot = this.slot === 'a' ? 'b' : 'a';
    try { localStorage.setItem(KEY + slot, JSON.stringify(o)); this.slot = slot; this.blocked = false; return true; } catch (e) { this.blocked = true; console.warn('could not save', e); return false; }
  },
  load() { const o = this.read(); if (o) { this.n = o.n; this.slot = o.slot || 'a'; } return o; },
  clear() { mem = null; for (const s of ['a', 'b']) try { localStorage.removeItem(KEY + s); } catch {} },
  // ---- daily copies
  _db() { return new Promise((res, rej) => { const r = indexedDB.open('bobahome', 1); r.onupgradeneeded = () => r.result.createObjectStore('days', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async snapshot(state) {
    if (this.volatile) return;
    try {
      const db = await this._db(); const tx = db.transaction('days', 'readwrite'), st = tx.objectStore('days');
      st.put({ id: state.time.day, at: Date.now(), json: JSON.stringify(state) });
      const keys = await new Promise((r) => { const q = st.getAllKeys(); q.onsuccess = () => r(q.result); q.onerror = () => r([]); });
      keys.filter((k) => k <= state.time.day - 14 || k > state.time.day).forEach((k) => st.delete(k));
    } catch (e) { console.warn('no daily copy', e); }
  },
  async snapshots() { try { const db = await this._db(); return await new Promise((r) => { const q = db.transaction('days').objectStore('days').getAll(); q.onsuccess = () => r(q.result.sort((a, b) => b.id - a.id)); q.onerror = () => r([]); }); } catch { return []; } },
  async keepSafe() { try { if (navigator.storage?.persist) return await navigator.storage.persist(); } catch {} return false; },
};
