// The front door: which home, and which bear? Plain HTML, shown before the game itself is built. Resolves with a Link that has a home.
import { el, addCSS } from '../core/util.js';
import { newState } from '../core/state.js';
import { icon } from '../ui/icons.js';
import { Link, other } from './link.js';
import { qrSvg } from './qr.js';
const NAME = { bo: 'Bo', ba: 'Ba' }, AGAIN = 'bobahome2.again';
const CSS = `#lobby{position:fixed;inset:0;z-index:80;overflow:auto;background:radial-gradient(circle at 50% 20%,#fffaf0,#e3efd7 75%,#cfe4c4);color:var(--cocoa);display:flex;flex-direction:column;align-items:center;gap:20px;padding:calc(26px + var(--safeT)) 24px calc(26px + var(--safeB));text-align:center;font:600 20px/1.4 'Nunito',sans-serif}#lobby h1{font:800 clamp(44px,8vh,72px)/.95 'Baloo 2';color:var(--cream);-webkit-text-stroke:12px var(--cocoa);paint-order:stroke fill;margin:0;filter:drop-shadow(0 6px 0 rgba(90,59,46,.3))}
#lobby .sheet{width:min(900px,100%);background:#fffdf6;border:4px solid var(--cream3);border-radius:36px 30px 38px 28px;padding:22px 26px 26px;box-shadow:0 10px 0 rgba(90,59,46,.12)}#lobby h2{font:800 30px/1.1 'Baloo 2';color:var(--berry);margin:0 0 6px}#lobby p{margin:6px 0 0}#lobby .sub{color:var(--cocoa2);font-size:18px}
#lobby .bears{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:16px}#lobby .bear{pointer-events:auto;cursor:pointer;background:#f5fbec;border:4px solid var(--cream3);border-radius:30px 24px 32px 22px;padding:14px 12px 16px;font:700 24px/1.15 'Baloo 2';color:var(--cocoa);display:flex;flex-direction:column;align-items:center;gap:4px}#lobby .bear .ico{width:104px;height:104px;display:block}#lobby .bear small{font:700 18px/1.2 'Nunito';color:var(--cocoa2)}#lobby .bear.last{border-color:var(--leaf);background:#e8f6d8}#lobby .bear.busy{opacity:.62}#lobby .bear:active{transform:scale(.98)}
#lobby .join{display:flex;gap:22px;align-items:center;justify-content:center;text-align:left}#lobby .join svg{width:148px;height:148px;flex:none;border-radius:12px;background:#fff}#lobby .join b{font:800 24px/1.2 'Baloo 2';color:var(--berry);word-break:break-all;user-select:text}#lobby .more{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:16px}#lobby .btn{pointer-events:auto;min-height:58px}#lobby .homes{display:grid;gap:14px;margin-top:14px}#lobby .spin{width:120px;height:120px;margin:0 auto;animation:lob 1.6s ease-in-out infinite alternate}@keyframes lob{from{transform:rotate(-8deg)}to{transform:rotate(8deg) translateY(-6px)}}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Homes this device has kept a copy of: [{code, uid, seat, at, day, …}] newest first, one for each home. */
function copies() { const m = new Map(); try { for (let i = 0; i < localStorage.length; i++) { const q = /^bobahome2\.copy\.([A-Z-]+)\.(bo|ba)$/.exec(localStorage.key(i)); const c = q && Link.copy(q[1], q[2]); if (c?.base?.time && (!m.has(q[1]) || m.get(q[1]).rev < c.rev)) m.set(q[1], { ...c, seat: q[2], day: c.base.time.day }); } } catch {} return [...m.values()].sort((a, b) => b.at - a.at); }

export async function lobby(q) {
  const link = new Link(q.get('server') ? `ws://${q.get('server')}/play` : undefined), auto = q.get('auto'); let again = null; try { again = sessionStorage.getItem(AGAIN); sessionStorage.removeItem(AGAIN); } catch {} addCSS(CSS);
  const sheet = el('div.sheet'), root = el('div', { id: 'lobby' }, el('h1', { html: 'Bo and Ba’s Home' }), sheet), boot = document.getElementById('boot'); let shown = null; const show = (k, ...kids) => { if (!root.isConnected) { document.body.append(root); if (boot) boot.style.display = 'none'; } if (shown === k && k) return; shown = k; sheet.replaceChildren(...kids.flat().filter(Boolean)); };
  const spin = () => el('div.spin', { html: icon('bo') }), done = () => { fresh(); root.remove(); if (boot) boot.style.display = ''; return link; };
  const fresh = link.hear('hi', (m) => { if (link.build && m.v !== link.build) location.reload(); link.build = m.v; }); // the server came back with a newer game while this page was waiting
  const asleep = () => show('asleep', spin(), el('h2', { text: 'Your home is asleep' }), el('p', { text: 'Start the game on the tablet that keeps your home, and this page will carry on by itself.' }), el('p.sub', { text: 'Both devices need to be on the same Wi-Fi. If the tablet shows a new address, open that one instead.' }));
  const ready = async () => { link.open(); let t = 0; while (link.status !== 'open') { if ((t += 100) > (link.tries > 1 ? 0 : 2500)) asleep(); await wait(100); } };
  const WORDS = { taken: 'Somebody is already playing as that bear.', none: 'That home isn’t on this tablet any more.', many: 'There are already twenty homes here, and that is plenty!', store: 'The tablet couldn’t open its home book. Please try again in a moment.', closed: 'The tablet went quiet for a moment. Please try once more.', slow: 'Phew, that was a lot at once. Please wait a minute.' };
  const oops = (e) => alertBox(WORDS[e] || 'Oh dear, that didn’t work. Please try again.'); const alertBox = (text) => new Promise((res) => { shown = null; show(null, el('h2', { text: 'Oh dear' }), el('p', { text }), el('div.more', {}, el('button.btn', { text: 'OK', onclick: () => res() }))); });
  const ask = (title, text, yes, no) => new Promise((res) => { shown = null; show(null, el('h2', { text: title }), el('p', { text }), el('div.more', {}, el('button.btn', { text: yes, onclick: () => res(true) }), el('button.btn.plain', { text: no, onclick: () => res(false) }))); });
  const opening = () => { shown = null; show(null, spin(), el('h2', { text: 'Opening the door…' })); };
  await ready();
  // Straight back in after a reload that the game asked for itself, or in tests.
  const last = Link.last(); if ((again || auto) && (last || auto)) { let code = last?.code, seat = auto || last.seat; if (auto) { const h = await link.homes(); code = q.get('home') || h.list?.[0]?.code; if (!code) { const m = await link.create(newState(), seat); if (!m.err) return done(); } } if (code) for (let i = 0; i < 4; i++) { const m = await link.join(code, seat, again === 'take' || i > 1); if (!m.err) return done(); if (m.err === 'none') break; await ready(); await wait(700); } }
  for (;;) {
    await ready(); const got = await link.homes(); if (got.err) { await wait(600); continue; } const pick = await choose(link, got, show, ask, () => (shown = null)); if (!pick) continue; let m = null;
    if (pick.make) { opening(); m = await link.create(newState(), pick.seat); }
    else if (pick.back) { opening(); const c = Link.copy(pick.back.code, pick.back.seat); m = await link.create(c.base, pick.back.seat, { code: c.code, uid: c.uid }); }
    else { if (pick.busy && !(await ask(`Is ${NAME[pick.seat]} already playing?`, `Somebody is playing as ${NAME[pick.seat]} on another device right now. If you carry on here, that one will stop.`, `Play as ${NAME[pick.seat]} here`, 'Go back'))) continue; opening(); m = await link.join(pick.code, pick.seat, pick.busy); }
    if (!m.err) return done(); link.code = null; await oops(m.err);
  }
}
/** The list of homes. Looks again every few seconds, so the other player's bear lights up when they arrive. → what was chosen */
function choose(link, got, show, ask, fresh) {
  return new Promise((res) => {
    let timer = null, off = null, key = ''; const out = (v) => { clearInterval(timer); off?.(); fresh(); res(v); }, last = Link.last();
    const bear = (id, h, note, cls = '') => el('button.bear' + cls, { onclick: () => out(h ? { code: h.code, seat: id, busy: h.on[id] } : { make: true, seat: id }) }, el('span.ico', { html: icon(id) }), `${h ? 'Play as' : 'I’ll be'} ${NAME[id]}`, el('small', { text: note }));
    const home = (h) => el('div', {}, el('p', {}, el('b', { text: h.started ? `Day ${h.day}` : 'A brand new story' })), el('div.bears', {}, ['bo', 'ba'].map((id) => { const mine = last?.code === h.code && last.seat === id; return bear(id, h, h.on[id] ? 'Playing right now' : mine ? 'You, last time' : h.on[other(id)] ? `${NAME[other(id)]} is waiting for you!` : 'Free', (mine ? '.last' : '') + (h.on[id] ? '.busy' : '')); })));
    const draw = (g) => {
      const k = JSON.stringify([g.list, g.where]); if (k === key) return; key = k; fresh(); const have = new Set(g.list.map((h) => h.code)), lost = copies().filter((c) => !have.has(c.code)).slice(0, 3), addr = g.where?.[0], kids = [];
      if (g.list.length) { kids.push(el('h2', { text: g.list.length > 1 ? 'Which home, and which bear?' : 'Welcome home! Which bear are you?' }), el('p.sub', { text: 'Each of you plays on your own device, one as Bo and one as Ba.' }), el('div.homes', {}, g.list.map(home))); }
      else kids.push(el('h2', { text: 'Two bears, one home' }), el('p', { text: 'Bo is sleepy and shaggy, and hums while he fishes. Ba is curious and round, and counts on her paws. Which bear are you?' }), el('div.bears', {}, bear('bo', null, 'The other player will be Ba'), bear('ba', null, 'The other player will be Bo')));
      kids.push(el('div.more', {}, lost.map((c) => el('button.btn.plain', { text: `Bring back the home from day ${c.day}`, onclick: async () => { clearInterval(timer); if (await ask('Bring this home back?', `This device kept a copy of a home on day ${c.day}, which isn’t on the tablet any more. Shall I put it back?`, 'Yes, please', 'Not now')) out({ back: c }); else out(null); } })), g.list.length ? el('button.btn.plain', { text: 'Start another home', onclick: async () => { clearInterval(timer); const bo = await ask('A whole new home?', 'Your other homes stay just as they are. Which bear would you like to be in the new one?', 'I’ll be Bo', 'I’ll be Ba'); out({ make: true, seat: bo ? 'bo' : 'ba' }); } }) : null));
      show(null, kids, addr ? el('div.join', { style: 'margin-top:20px;border-top:3px dashed var(--cream3);padding-top:18px' }, el('div', { html: qrSvg(addr) }), el('div', {}, el('span', { text: 'On the other device, scan this picture, or open' }), el('br'), el('b', { text: addr }), el('br'), el('span.sub', { text: 'It must be on the same Wi-Fi.' }))) : null);
    };
    draw(got); timer = setInterval(async () => { if (link.status !== 'open') return; const g = await link.homes(); if (!g.err && timer) draw(g); }, 2500); off = link.hear('status', (s) => { if (s === 'closed') out(null); });
  });
}
