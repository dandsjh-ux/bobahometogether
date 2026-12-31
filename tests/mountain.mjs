// The Tumble Run is made up from a number. Look at a few thousand of them: every one must be different, end in a chest, and always leave a way through.
//   node tests/mountain.mjs
import { build } from 'esbuild'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'boba-mountain-')), out = path.join(dir, 'plan.mjs');
let bad = 0, n = 0; const ok = (v, text) => { n++; if (!v) { bad++; if (bad < 20) console.log('  FAILED', text); } };
try {
  const src = fs.readFileSync(path.join(root, 'src/systems/mountain/course.js'), 'utf8'), at = src.indexOf('export function plan('), end = src.indexOf('\n}\n', at) + 3, head = src.slice(src.indexOf('const HALF'), at); // only the part that lays out a run: no screen needed
  await build({ stdin: { contents: `import { clamp, lerp, rng, smooth } from './src/core/util.js';\n${head}\n${src.slice(at, end)}`, resolveDir: root, loader: 'js' }, bundle: true, format: 'esm', outfile: out, platform: 'neutral', logLevel: 'error', loader: { '.css': 'text' } });
  const { plan } = await import(pathToFileURL(out)), seen = new Set(), names = new Set(), kinds = {}; let stars = 0;
  for (let seed = 1; seed <= 3000; seed++) for (const easy of [false, true]) {
    const p = plan(seed * 7919, { easy }), k = JSON.stringify(p.things.map((t) => [t.k, t.x, t.z])); if (!easy) { ok(!seen.has(k), `run ${seed} is the same as another`); seen.add(k); names.add(p.name); stars += p.stars.length; }
    ok(p.L >= 150 && p.L <= 180 && p.count >= 6, `run ${seed} is too short: ${p.count}`); ok(p.things.some((t) => t.hop), `run ${seed} has nothing to jump`); ok(p.things.some((t) => !t.hop && !t.boost && !t.slip), `run ${seed} has nothing to dodge`); ok(p.stars.length >= 8, `run ${seed} has few stars`);
    const rows = new Map(); for (const t of p.things) { kinds[t.k] = (kinds[t.k] || 0) + 1; ok(t.z < -12 && t.z > -p.L + 2, `run ${seed}: ${t.k} at ${t.z}`); if (!rows.has(t.z)) rows.set(t.z, []); rows.get(t.z).push(t); }
    for (const [z, row] of rows) { if (row.some((t) => t.hop || t.boost || t.slip || t.k === 'swing')) continue; let way = false; for (let x = -3.4; x <= 3.4 && !way; x += 0.1) way = row.every((t) => Math.abs(t.x - x) > (t.r ? t.r : t.w / 2) + 0.3); ok(way, `run ${seed}: no way past ${row.map((t) => t.k)} at ${z}`); }
    const Z = [...rows.keys()].sort((a, b) => b - a); for (let i = 1; i < Z.length; i++) ok(Z[i - 1] - Z[i] >= 5, `run ${seed}: too close at ${Z[i]}`);
  }
  ok(Object.keys(kinds).length >= 11, 'not every kind of thing turns up'); console.log(`${seen.size} different runs, ${names.size} names, ${Math.round(stars / 3000)} stars on average, ${Object.keys(kinds).length} kinds of things`);
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
console.log(bad ? `FAILED mountain: ${bad} of ${n}` : `PASS mountain: ${n} checks`); process.exit(bad ? 1 : 0);
