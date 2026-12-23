// node tools/build.mjs [--watch] [--dev]   → build/game.js, build/style.css, build/server.mjs (the whole server in one file, so a tablet needs no npm) and build/version.txt
import esbuild from 'esbuild'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs'; import crypto from 'node:crypto';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dev = process.argv.includes('--dev'), watch = process.argv.includes('--watch');
const common = { bundle: true, minify: !dev, legalComments: 'eof', logLevel: 'info', absWorkingDir: root };
const js = { ...common, entryPoints: ['src/main.js'], outfile: 'build/game.js', format: 'iife', target: ['es2022', 'safari16'], loader: { '.css': 'text' }, charset: 'utf8' };
const css = { ...common, entryPoints: ['src/ui/style.css'], outfile: 'build/style.css', external: ['../fonts/*'] };
const srv = { ...common, entryPoints: ['server/index.mjs'], outfile: 'build/server.mjs', format: 'esm', platform: 'node', target: 'node22', external: ['bufferutil', 'utf-8-validate'], banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } };
if (watch) { for (const o of [js, css, srv]) (await esbuild.context(o)).watch(); } else {
  await Promise.all([esbuild.build(js), esbuild.build(css), esbuild.build(srv)]);
  const h = crypto.createHash('sha1'); for (const f of ['build/game.js', 'build/style.css', 'index.html', 'build/server.mjs']) h.update(fs.readFileSync(path.join(root, f)));
  fs.writeFileSync(path.join(root, 'build/version.txt'), h.digest('hex').slice(0, 10) + '\n'); // the server tells every device, so an old page knows it is old
}
