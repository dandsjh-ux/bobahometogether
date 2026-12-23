// One Home is one shared world with two seats, Bo and Ba. The server keeps the true copy, puts everybody's changes in order,
// passes messages between the two players, and writes the home to the store a few seconds after anything changes.
import crypto from 'node:crypto';
import { apply } from '../src/net/sync.js';
const A = 'ACORN APPLE BISCUIT BLOSSOM BRAMBLE BUNNY BUTTER BUTTON CANDLE CHERRY CINNAMON CLOVER COCOA COTTAGE COZY CRUMPET CUDDLE DAISY DAMSON DUMPLING FERN FIDDLE FLUFFY GARDEN GINGER HAZEL HEATHER HONEY JAM KETTLE LANTERN LAVENDER LEMON MAPLE MARMALADE MEADOW MITTEN MOSS MUFFIN NUTMEG OAT ORCHARD PANCAKE PEBBLE PICNIC PILLOW PLUM POPPY PUDDLE PUMPKIN QUILT RADISH RIBBON ROSEHIP SCONE SNOWY SORREL SUNNY TEAPOT THIMBLE TOFFEE TULIP WAFFLE WILLOW'.split(' ');
export const cleanCode = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const makeCode = () => { const p = () => A[crypto.randomInt(A.length)]; let a = p(), b = p(); while (b === a) b = p(); return `${a}-${b}`; };
const other = (s) => (s === 'bo' ? 'ba' : 'bo'), LIMIT = 4e6, SAVE_AFTER = 3000, good = (d) => d && typeof d === 'object' && !Array.isArray(d) && d.time && Number.isFinite(d.time.day) && d.bears?.bo && d.bears?.ba && Number.isFinite(d.seed);

class Home {
  constructor(all, r) { this.all = all; this.code = r.code; this.uid = r.uid; this.rev = r.rev; this.doc = r.doc; this.meta = { epoch: 1, used: {}, seqs: {}, ...r.meta }; this.on = { bo: null, ba: null }; this.leader = null; this.prog = {}; this.pages = {}; this.last = {}; this.dirty = false; this.saved = r.rev; this.snapDay = r.doc.time.day; this.empty = Date.now(); this.size = 0; }
  get online() { return { bo: !!this.on.bo, ba: !!this.on.ba }; }
  touch() { this.dirty = true; this._t ??= setTimeout(() => { this._t = null; this.flush().catch(() => {}); }, SAVE_AFTER); }
  /** Write now. Tries again by itself, with longer and longer pauses, until the store answers. */
  flush() { return (this._q = (this._q || Promise.resolve()).then(() => this._flush())); }
  async _flush() {
    if (!this.dirty) return true; this.dirty = false; const rev = this.rev, day = this.doc.time.day, text = JSON.stringify(this.doc);
    try { this.all.store.save({ code: this.code, uid: this.uid, rev, day, meta: this.meta, text }, day !== this.snapDay); this.snapDay = day; this.saved = rev; this._bad = 0; this.tell({ t: 'saved', rev, ok: true }); return true; }
    catch (e) { this.dirty = true; this._bad = (this._bad || 0) + 1; console.warn(`could not save ${this.code.slice(0, 4)}… (try ${this._bad}): ${e.message}`); this.tell({ t: 'saved', rev: this.saved, ok: false }); if (!this._t && !this.all.closing) this._t = setTimeout(() => { this._t = null; this.flush().catch(() => {}); }, Math.min(30000, 1500 * 2 ** this._bad)); return false; }
  }
  tell(m, not) { const s = JSON.stringify(m); for (const c of [this.on.bo, this.on.ba]) if (c && c !== not) c.raw(s); }
  seats() { this.tell({ t: 'seats', on: this.online, leader: this.leader, used: this.meta.used, prog: this.prog }); }
  /** Which bear for somebody who has only typed the code? */
  freeSeat() { for (const s of ['bo', 'ba']) if (!this.on[s] && !this.meta.used[s]) return s; for (const s of ['ba', 'bo']) if (!this.on[s]) return s; return null; }
  join(c, { seat, sid, take, page }) {
    seat = seat === 'bo' || seat === 'ba' ? seat : this.freeSeat(); if (!seat) return 'full'; const was = this.on[seat]; if (was && was !== c) { if (was.sid !== sid && !take) return 'taken'; was.home = null; was.send({ t: 'err', code: 'moved' }); was.end(); }
    if (this.pages[seat] !== page) { this.pages[seat] = page; delete this.prog[seat]; } // the page was loaded afresh, so that player starts the present step of the story again
    c.home = this; c.seat = seat; c.sid = sid; this.on[seat] = c; this.meta.used[seat] = true; if (!this.leader || !this.on[this.leader]) this.leader = seat; this.empty = 0; return null;
  }
  welcome(c) { const o = other(c.seat); c.send({ t: 'home', code: this.code, uid: this.uid, epoch: this.meta.epoch, rev: this.rev, seq: this.meta.seqs[c.sid] || 0, doc: this.doc, seat: c.seat, on: this.online, leader: this.leader, prog: this.prog, last: this.last[o] || null, where: this.all.where?.() || [] }); this.seats(); this.touch(); }
  leave(c) { if (this.on[c.seat] !== c) return; this.on[c.seat] = null; delete this.last[c.seat]; if (this.leader === c.seat) this.leader = this.on[other(c.seat)] ? other(c.seat) : null; if (!this.on.bo && !this.on.ba) { this.empty = Date.now(); this.flush().catch(() => {}); } this.seats(); }
  ops(c, m) {
    const q = this.meta.seqs, last = q[c.sid] || 0; if (!Number.isInteger(m.seq) || !Array.isArray(m.ops) || m.ops.length > 20000) return; if (m.seq <= last) { c.send({ t: 'ack', seq: m.seq, rev: this.rev }); return; }
    this.size += JSON.stringify(m.ops).length; if (this.size > 5e5) { this.size = 0; if (JSON.stringify(this.doc).length > LIMIT) { c.send({ t: 'err', code: 'big' }); return; } }
    // The night happens once. If it is already morning here, a second morning from somebody who was cut off is thanked for and left out.
    const n = /^night:(\d+)$/.exec(m.tag || ''); if (n && this.doc.time.day > +n[1]) { q[c.sid] = m.seq; c.send({ t: 'ack', seq: m.seq, rev: this.rev }); c.send({ t: 'stale' }); return; }
    apply(this.doc, m.ops); this.rev++; delete q[c.sid]; q[c.sid] = m.seq; for (const k of Object.keys(q).slice(0, -8)) delete q[k]; c.send({ t: 'ack', seq: m.seq, rev: this.rev }); this.on[other(c.seat)]?.send({ t: 'ops', rev: this.rev, ops: m.ops, by: c.seat, tag: m.tag }); this.touch();
  }
  clock(c, m) { if (c.seat !== this.leader || !Number.isFinite(m.min)) return; if (m.day === this.doc.time.day) { this.doc.time.min = m.min; if (Math.abs((this._cm || 0) - m.min) >= 5) { this._cm = m.min; this.touch(); } } this.on[other(c.seat)]?.send(m); }
  /** Put a different world in this home: an earlier morning, a kept copy, or a brand new story. Both devices then load it afresh. */
  replace(doc) { if (!good(doc)) return false; this.doc = doc; this.rev += 1; this.meta.epoch = (this.meta.epoch || 1) + 1; this.meta.seqs = {}; this.prog = {}; this.snapDay = 0; this.touch(); this.tell({ t: 'reset' }); return true; }
}

export class Homes {
  constructor(store, { max = 20, where } = {}) { this.store = store; this.max = max; this.where = where; this.map = new Map(); this.loading = new Map(); this.closing = false; this.timer = setInterval(() => this.tidy(), 60000); this.timer.unref?.(); }
  async open(code) {
    code = cleanCode(code); if (!code) return null; if (this.map.has(code)) return this.map.get(code); if (!this.loading.has(code)) this.loading.set(code, Promise.resolve().then(() => this.store.load(code)).then((r) => { if (!r) return null; const h = new Home(this, r); this.map.set(code, h); return h; }).finally(() => this.loading.delete(code))); return this.loading.get(code);
  }
  /** A new home. code and uid are only given when a device brings back a home that the server has lost. */
  async create(doc, { code, uid } = {}) {
    if (!good(doc)) return 'bad'; if (JSON.stringify(doc).length > LIMIT) return 'big'; if (this.store.count() >= this.max) return 'many'; code = cleanCode(code); if (code) { if (!/^[A-Z]+-[A-Z]+$/.test(code) || (await this.open(code))) return 'bad'; } else { do code = makeCode(); while (await this.open(code)); }
    const h = new Home(this, { code, uid: typeof uid === 'string' && uid ? uid.slice(0, 40) : crypto.randomUUID(), rev: 1, doc, meta: {} }); h.snapDay = 0; this.map.set(code, h); h.dirty = true; if (!(await h.flush())) { this.map.delete(code); clearTimeout(h._t); h.dirty = false; return 'store'; } return h;
  }
  /** Every home on this server, the last one played first. On your own Wi-Fi nobody needs a code. */
  list() { return this.store.list().map((h) => { const o = this.map.get(h.code); return o ? { ...h, day: o.doc.time.day, started: !!o.doc.started, on: o.online, used: o.meta.used, look: { bo: o.doc.bears.bo.look, ba: o.doc.bears.ba.look } } : { ...h, on: { bo: false, ba: false } }; }); }
  tidy() { const now = Date.now(); for (const [k, h] of this.map) if (h.empty && now - h.empty > 300000 && !h.dirty && !h._t) this.map.delete(k); }
  /** The server is stopping: write everything first, and only then let the players go, so they come back to a saved home. */
  async close() { this.closing = true; clearInterval(this.timer); await Promise.all([...this.map.values()].map(async (h) => { clearTimeout(h._t); h._t = null; for (let i = 0; i < 4 && !(await h.flush()); i++) await new Promise((r) => setTimeout(r, 1200)); h.tell({ t: 'bye' }); for (const c of [h.on.bo, h.on.ba]) c?.end(); })); }
}
