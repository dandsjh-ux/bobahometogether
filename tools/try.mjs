// Developer test runner. Opens the built game in headless Chrome from disk and runs a script against it.
//   node tools/try.mjs "fresh&hour=10&at=24,34" [script.mjs] [--size 1280x800] [--out folder]
// script.mjs:  export default async ({ page, ev, step, shot, tap, log }) => { … }
//   ev(fn, ...args) runs fn in the page (window.__G is the game); step(s) advances the game s seconds; shot('name') saves a PNG.
// Without a script it steps 1.5 s and takes one picture. Always prints console errors. At most 4 copies of Chrome run at once.
import puppeteer from 'puppeteer-core'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A.splice(i, 2)[1]; };
const [W, H] = opt('size', '1280x800').split('x').map(Number), out = path.resolve(opt('out', path.join(root, '.shots'))), touch = A.includes('--touch'); if (touch) A.splice(A.indexOf('--touch'), 1); const query = A[0] || 'fresh', script = A[1]; fs.mkdirSync(out, { recursive: true });
const CH = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find((p) => fs.existsSync(p));
const alive = (d) => { try { process.kill(+fs.readFileSync(path.join(d, 'pid'), 'utf8'), 0); return true; } catch (e) { return e.code === 'EPERM' || (e.code === 'ENOENT' && Date.now() - fs.statSync(d).mtimeMs < 5000); } }, free = (d) => fs.rmSync(d, { recursive: true, force: true });
let lock; for (let n = 0; !lock; n++) { for (let i = 0; i < 4 && !lock; i++) { const d = path.join(os.tmpdir(), 'bobahome-chrome-' + i); try { fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'pid'), String(process.pid)); lock = d; } catch { try { if (!alive(d)) free(d); } catch {} } } if (!lock) { if (n > 600) { console.log('no free browser slot'); process.exit(1); } await new Promise((r) => setTimeout(r, 500)); } }
const br = await puppeteer.launch({ executablePath: CH, headless: true, pipe: true, args: [...(process.platform === 'win32' ? ['--use-angle=d3d11'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']), '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--mute-audio', '--autoplay-policy=no-user-gesture-required', `--window-size=${W},${H}`] });
let code = 0; try {
  const page = await br.newPage(); await page.setViewport({ width: W, height: H, hasTouch: touch, isMobile: false }); let errs = 0;
  page.on('console', (m) => { if (['error', 'warn'].includes(m.type()) && errs++ < 40) console.log(`[${m.type()}]`, m.text().slice(0, 600)); else if (m.type() === 'log') console.log('[page]', m.text()); }); page.on('pageerror', (e) => { errs++; console.log('[pageerror]', e.stack || e); });
  const url = pathToFileURL(path.join(root, 'index.html')).href + '?' + query, t0 = Date.now(); await page.goto(url); await page.waitForFunction('window.__ready', { timeout: 60000 }); console.log(`ready in ${Date.now() - t0} ms`);
  const ev = (f, ...a) => page.evaluate(f, ...a), step = (s = 1) => ev((q) => window.__step(q), s);
  const shot = async (n) => { await new Promise((r) => setTimeout(r, 380)); await ev(() => window.__G.render()); const p = path.join(out, n + '.png'); fs.writeFileSync(p, await page.screenshot()); console.log('saved', p); return p; };
  const tap = async (sel) => { const h = await page.$(sel); if (!h) throw new Error('no element ' + sel); await h.click(); };
  if (script) await (await import(pathToFileURL(path.resolve(script)).href)).default({ page, ev, step, shot, tap, log: console.log, root, url }); else { await step(1.5); await shot('view'); const i = await ev(() => { const r = __G.renderer.info.render; return `${r.calls} draw calls, ${r.triangles} triangles`; }); console.log(i); }
  if (errs) { console.log(errs + ' console problems'); }
} catch (e) { console.log('FAILED', e.stack || e); code = 1; } finally { await br.close().catch(() => {}); free(lock); } process.exit(code);
