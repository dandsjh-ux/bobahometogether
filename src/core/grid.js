// Walkability grid with reference counts, sliding movement and A* paths.
export class Grid {
  /** Covers x0..x0+w, z0..z0+d metres, in cells of `cell` metres. */
  constructor(x0, z0, w, d, cell = 0.5) {
    Object.assign(this, { x0, z0, cell });
    this.nx = Math.round(w / cell); this.nz = Math.round(d / cell);
    this.n = new Uint8Array(this.nx * this.nz);
    this.shapes = new Map();
  }
  ix(x) { return Math.floor((x - this.x0) / this.cell); }
  iz(z) { return Math.floor((z - this.z0) / this.cell); }
  inside(i, j) { return i >= 0 && j >= 0 && i < this.nx && j < this.nz; }
  cellFree(i, j) { return this.inside(i, j) && this.n[j * this.nx + i] === 0; }
  isFree(x, z) { return this.cellFree(this.ix(x), this.iz(z)); }
  _cells(s) {
    const out = [], c = this.cell;
    if (s.r !== undefined) {
      for (let j = this.iz(s.z - s.r); j <= this.iz(s.z + s.r); j++) for (let i = this.ix(s.x - s.r); i <= this.ix(s.x + s.r); i++) {
        if (!this.inside(i, j)) continue;
        const cx = this.x0 + (i + 0.5) * c, cz = this.z0 + (j + 0.5) * c;
        if (Math.hypot(cx - s.x, cz - s.z) <= s.r) out.push(j * this.nx + i);
      }
      if (!out.length && this.inside(this.ix(s.x), this.iz(s.z))) out.push(this.iz(s.z) * this.nx + this.ix(s.x));
    } else {
      // rectangle centred on x,z with size w,d, turned by a
      const a = s.a || 0, ca = Math.cos(a), sa = Math.sin(a), R = Math.hypot(s.w, s.d) / 2;
      for (let j = this.iz(s.z - R); j <= this.iz(s.z + R); j++) for (let i = this.ix(s.x - R); i <= this.ix(s.x + R); i++) {
        if (!this.inside(i, j)) continue;
        const dx = this.x0 + (i + 0.5) * c - s.x, dz = this.z0 + (j + 0.5) * c - s.z;
        const lx = dx * ca - dz * sa, lz = dx * sa + dz * ca;
        if (Math.abs(lx) <= s.w / 2 && Math.abs(lz) <= s.d / 2) out.push(j * this.nx + i);
      }
    }
    return out;
  }
  /** Block one or more shapes under an id. Shape: {x,z,r} circle or {x,z,w,d,a} rectangle centred on x,z. Same id replaces. */
  block(id, shapes) {
    this.unblock(id);
    const cells = (Array.isArray(shapes) ? shapes : [shapes]).flatMap((s) => this._cells(s));
    for (const k of cells) if (this.n[k] < 255) this.n[k]++;
    this.shapes.set(id, cells);
  }
  unblock(id) { const c = this.shapes.get(id); if (c) { for (const k of c) if (this.n[k] > 0) this.n[k]--; this.shapes.delete(id); } }
  /** Move a point by dx,dz with radius r, sliding along anything solid. Returns true if it moved. */
  move(p, dx, dz, r = 0.3) {
    const ok = (x, z) => this.isFree(x, z) && this.isFree(x + r, z) && this.isFree(x - r, z) && this.isFree(x, z + r) && this.isFree(x, z - r);
    const stuck = !ok(p.x, p.z);
    const can = (x, z) => ok(x, z) || (stuck && this.isFree(x, z)) || (stuck && !this.isFree(p.x, p.z));
    if (can(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; return true; }
    if (Math.abs(dx) > 1e-5 && can(p.x + dx, p.z)) { p.x += dx; return true; }
    if (Math.abs(dz) > 1e-5 && can(p.x, p.z + dz)) { p.z += dz; return true; }
    return false;
  }
  /** Walking straight into something with a way round close by: step sideways towards the gap. Returns true if it moved. */
  slip(p, dx, dz, r = 0.3, reach = 1.21) {
    const s = Math.hypot(dx, dz); if (s < 1e-5) return false; const ux = dx / s, uz = dz / s, open = [true, true];
    const ok = (x, z) => this.isFree(x, z) && this.isFree(x + r, z) && this.isFree(x - r, z) && this.isFree(x, z + r) && this.isFree(x, z - r);
    for (let o = 0.15; o <= reach; o += 0.15) for (const k of [0, 1]) {
      if (!open[k]) continue; const g = k ? 1 : -1, x = p.x - uz * g * o, z = p.z + ux * g * o; if (!ok(x, z)) { open[k] = false; continue; }
      if (ok(x + ux * 0.45, z + uz * 0.45)) return this.move(p, -uz * g * s * 0.75, ux * g * s * 0.75, r);
    }
    return false;
  }
  /** Nearest free point to x,z within max metres, or null. */
  nearestFree(x, z, max = 6) {
    if (this.roomy(this.ix(x), this.iz(z))) return { x, z };
    const c = this.cell, i0 = this.ix(x), j0 = this.iz(z); let best = null, bd = 1e9;
    const R = Math.ceil(max / c);
    for (let r = 1; r <= R; r++) {
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r || !this.roomy(i0 + i, j0 + j)) continue;
        const px = this.x0 + (i0 + i + 0.5) * c, pz = this.z0 + (j0 + j + 0.5) * c, d = Math.hypot(px - x, pz - z);
        if (d < bd) { bd = d; best = { x: px, z: pz }; }
      }
      if (best) return best;
    }
    return null;
  }
  roomy(i, j) { return this.cellFree(i, j) && this.cellFree(i + 1, j) && this.cellFree(i - 1, j) && this.cellFree(i, j + 1) && this.cellFree(i, j - 1); }
  clearLine(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (this.cell * 0.5));
    for (let k = 0; k <= n; k++) { const t = n ? k / n : 0; if (!this.roomy(this.ix(ax + (bx - ax) * t), this.iz(az + (bz - az) * t))) return false; }
    return true;
  }
  /** A* from a to b. Returns [{x,z}…] ending as near b as possible, or null. */
  path(ax, az, bx, bz, maxNodes = 60000) {
    const start = this.nearestFree(ax, az, 3), goal = this.nearestFree(bx, bz, 5);
    if (!start || !goal) return null;
    if (this.clearLine(start.x, start.z, goal.x, goal.z)) return [goal];
    const nx = this.nx, S = this.iz(start.z) * nx + this.ix(start.x), T = this.iz(goal.z) * nx + this.ix(goal.x);
    const tx = T % nx, tz = (T / nx) | 0;
    const N = this.n.length;
    if (!this._g || this._g.length !== N) { this._g = new Float32Array(N); this._from = new Int32Array(N); this._mark = new Uint32Array(N); this._gen = 0; }
    const g = this._g, from = this._from, mark = this._mark, gen = ++this._gen;
    const H = (k) => { const dx = Math.abs((k % nx) - tx), dz = Math.abs(((k / nx) | 0) - tz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const heap = [], push = (k, f) => { let i = heap.length; heap.push([k, f]); while (i) { const p = (i - 1) >> 1; if (heap[p][1] <= f) break; heap[i] = heap[p]; i = p; } heap[i] = [k, f]; };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][1] < heap[c][1]) c++; if (heap[c][1] >= last[1]) break; heap[i] = heap[c]; i = c; } heap[i] = last; } return top; };
    g[S] = 0; from[S] = -1; mark[S] = gen; push(S, H(S));
    let best = S, bh = H(S), count = 0;
    while (heap.length && count++ < maxNodes) {
      const [k, f] = pop(); const i = k % nx, j = (k / nx) | 0;
      if (f > g[k] + H(k) + 1e-3) continue;
      if (k === T) { best = T; break; }
      const h = H(k); if (h < bh) { bh = h; best = k; }
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const a = i + di, b = j + dj; if (!this.cellFree(a, b)) continue;
        if (di && dj && (!this.cellFree(i, b) || !this.cellFree(a, j))) continue;
        const m = b * nx + a, tight = this.roomy(a, b) ? 0 : 6;
        const ng = g[k] + (di && dj ? 1.414 : 1) + tight;
        if (mark[m] !== gen || ng < g[m] - 1e-4) { mark[m] = gen; g[m] = ng; from[m] = k; push(m, ng + H(m)); }
      }
    }
    const pts = []; for (let k = best; k !== -1; k = from[k]) pts.push({ x: this.x0 + ((k % nx) + 0.5) * this.cell, z: this.z0 + (((k / nx) | 0) + 0.5) * this.cell });
    pts.reverse(); if (best === T) pts.push(goal);
    // pull the string tight
    const out = []; let a = 0; while (a < pts.length - 1) { let b = Math.min(pts.length - 1, a + 60); while (b > a + 1 && !this.clearLine(pts[a].x, pts[a].z, pts[b].x, pts[b].z)) b--; out.push(pts[b]); a = b; }
    return out.length ? out : [goal];
  }
}
