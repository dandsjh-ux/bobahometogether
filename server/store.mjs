// Where homes are kept: one SQLite database in one file, using the SQLite that comes with Node. Nothing else has to be installed.
//   DATA_DIR     the folder for the database. On a tablet: ~/bobahome-data, outside the game's own folder, so an update never touches it.
//   BACKUP_DIR   a second place for daily copies. On a tablet: Downloads/BoAndBa, which survives even if Termux is removed.
import fs from 'node:fs'; import path from 'node:path';
export const KEEP_DAYS = 14, KEEP_PICS = 200;
const home = process.env.HOME || process.env.USERPROFILE || '.', tablet = !!process.env.TERMUX_VERSION || /com\.termux/.test(process.env.PREFIX || '');
export const places = (root) => ({ dir: process.env.DATA_DIR || (tablet ? path.join(home, 'bobahome-data') : path.join(root, 'data')), out: process.env.BACKUP_DIR ?? (tablet ? path.join(home, 'storage/downloads/BoAndBa') : '') });
const stamp = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export class Store {
  constructor({ dir, out }) { this.dir = dir; this.out = out; this.file = path.join(dir, 'bobahome.db'); this.keep = path.join(dir, 'backups'); this.changed = false; }
  async start() {
    fs.mkdirSync(this.keep, { recursive: true }); const warn = process.emitWarning; process.emitWarning = (w, ...a) => (String(w?.message || w).includes('SQLite') ? undefined : warn.call(process, w, ...a)); let S; try { S = (await import('node:sqlite')).DatabaseSync; } catch { throw new Error('This version of Node has no SQLite. Please install Node 22.13 or newer.'); } this.S = S;
    try { this._open(); } catch (e) {
      // A damaged file is put aside, never deleted, and the newest good copy takes its place.
      if (!fs.existsSync(this.file) || !/malformed|not a database|damaged/i.test(e.message)) throw e; try { this.db?.close(); } catch {} const aside = `${this.file}.damaged-${Date.now()}`; for (const x of ['', '-wal', '-shm']) if (fs.existsSync(this.file + x)) fs.renameSync(this.file + x, aside + x); console.warn(`The database was damaged, so it was put aside as ${aside}.`); const b = this.backups()[0]; if (b) { fs.copyFileSync(b, this.file); console.warn(`Using the copy from ${path.basename(b)} instead.`); } this._open();
    }
  }
  _open() {
    const db = (this.db = new this.S(this.file)); db.exec('pragma journal_mode = wal; pragma synchronous = full; pragma busy_timeout = 4000; pragma foreign_keys = on;'); if (db.prepare('pragma quick_check').get().quick_check !== 'ok') throw new Error('damaged');
    db.exec(`create table if not exists homes (code text primary key, uid text not null, rev integer not null default 0, day integer not null default 1, meta text not null default '{}', doc text not null, created text not null default (datetime('now')), updated text not null default (datetime('now')));
      create table if not exists home_days (code text not null references homes(code) on delete cascade, day integer not null, saved text not null default (datetime('now')), at integer not null, doc text not null, primary key (code, day));
      create table if not exists pics (code text not null references homes(code) on delete cascade, id text not null, at integer not null, info text not null, jpg blob not null, primary key (code, id));`);
    const p = (q) => db.prepare(q); this.q = { load: p('select code, uid, rev, meta, doc from homes where code = ?'), save: p(`insert into homes (code, uid, rev, day, meta, doc) values (?, ?, ?, ?, ?, ?) on conflict (code) do update set uid = excluded.uid, rev = excluded.rev, day = excluded.day, meta = excluded.meta, doc = excluded.doc, updated = datetime('now')`), list: p('select code, day, doc, updated from homes order by updated desc'), snap: p(`insert into home_days (code, day, at, doc) values (?, ?, ?, ?) on conflict (code, day) do update set doc = excluded.doc, at = excluded.at, saved = datetime('now')`), trim: p('delete from home_days where code = ? and day not in (select day from home_days where code = ? order by at desc limit ?)'), days: p(`select day, at, json_extract(doc, '$.buttons') as buttons from home_days where code = ? order by at desc`), day: p('select doc from home_days where code = ? and day = ?'), count: p('select count(*) as n from homes'),
      pic: p('insert into pics (code, id, at, info, jpg) values (?, ?, ?, ?, ?) on conflict (code, id) do update set info = excluded.info'), pics: p('select id, info from pics where code = ? order by at'), jpg: p('select jpg from pics where code = ? and id = ?'), unpic: p('delete from pics where code = ? and id = ?'), trimpics: p(`delete from pics where code = ? and json_extract(info, '$.kind') is not 'home' and id not in (select id from pics where code = ? and json_extract(info, '$.kind') is not 'home' order by at desc limit ?)`) };
  }
  load(code) { const r = this.q.load.get(code); return r ? { ...r, meta: JSON.parse(r.meta), doc: JSON.parse(r.doc) } : null; }
  /** The home, and a copy of its day when a new one has begun, go in together or not at all. */
  save(h, snap) { this.db.exec('begin immediate'); try { this.q.save.run(h.code, h.uid, h.rev, h.day, JSON.stringify(h.meta), h.text); if (snap) { this.q.snap.run(h.code, h.day, Date.now(), h.text); this.q.trim.run(h.code, h.code, KEEP_DAYS); } this.db.exec('commit'); } catch (e) { try { this.db.exec('rollback'); } catch {} throw e; } this.changed = true; }
  list() { return this.q.list.all().map((r) => { const d = JSON.parse(r.doc); return { code: r.code, day: r.day, started: !!d.started, look: { bo: d.bears?.bo?.look, ba: d.bears?.ba?.look }, updated: r.updated }; }); }
  days(code) { return this.q.days.all(code).map((r) => ({ ...r })); }
  day(code, day) { const r = this.q.day.get(code, day); return r ? JSON.parse(r.doc) : null; }
  count() { return this.q.count.get().n; }
  pics(code) { return this.q.pics.all(code).map((r) => ({ ...JSON.parse(r.info), id: r.id })); }
  jpg(code, id) { return this.q.jpg.get(code, id)?.jpg || null; }
  addPic(code, id, info, jpg) { this.q.pic.run(code, id, Date.now(), JSON.stringify(info), jpg); this.q.trimpics.run(code, code, KEEP_PICS); this.changed = true; }
  dropPic(code, id) { this.q.unpic.run(code, id); this.changed = true; }
  // ------------------------------------------------------------ copies of the whole database
  backups(dir = this.keep) { try { return fs.readdirSync(dir).filter((f) => /^bobahome-\d{4}-\d\d-\d\d\.db$/.test(f)).sort().reverse().map((f) => path.join(dir, f)); } catch { return []; } }
  /** Today's copy, written afresh each time and only swapped in when it is complete. The last 14 are kept. */
  backup(force) {
    if (!this.db || (!this.changed && !force) || !this.count()) return null; const name = `bobahome-${stamp()}.db`, tmp = path.join(this.keep, 'new.db'); fs.rmSync(tmp, { force: true }); this.db.prepare('vacuum into ?').run(tmp); const to = path.join(this.keep, name); fs.rmSync(to, { force: true }); fs.renameSync(tmp, to); this.changed = false; for (const f of this.backups().slice(KEEP_DAYS)) fs.rmSync(f, { force: true }); let out = null;
    if (this.out && (!process.env.TERMUX_VERSION || fs.existsSync(path.dirname(this.out)))) try { fs.mkdirSync(this.out, { recursive: true }); out = path.join(this.out, name); fs.copyFileSync(to, out + '.new'); fs.rmSync(out, { force: true }); fs.renameSync(out + '.new', out); for (const f of this.backups(this.out).slice(KEEP_DAYS)) fs.rmSync(f, { force: true }); } catch (e) { out = null; if (!this._said) { this._said = true; console.warn('No copy in Downloads:', e.message); } } return { to, out };
  }
  stop() { try { this.db?.exec('pragma wal_checkpoint(truncate)'); } catch {} this.db?.close(); this.db = null; }
}
/** Put a copy in place of the database. The present one is kept beside it. The server must not be running. */
export function restore({ dir }, from) { const file = path.join(dir, 'bobahome.db'), fd = fs.openSync(from, 'r'), b = Buffer.alloc(16); fs.readSync(fd, b, 0, 16, 0); fs.closeSync(fd); if (!b.toString('latin1').startsWith('SQLite format 3')) throw new Error('That file is not a Bo and Ba backup.'); fs.mkdirSync(dir, { recursive: true }); let aside = null; if (fs.existsSync(file)) { aside = path.join(dir, `before-restore-${Date.now()}.db`); for (const x of ['', '-wal', '-shm']) if (fs.existsSync(file + x)) fs.renameSync(file + x, aside + x); } fs.copyFileSync(from, file); return aside; }
