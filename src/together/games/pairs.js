import { el } from '../../core/util.js';
import { icon } from '../../ui/ui.js';
const PICS = ['strawberry', 'radish', 'sunflower', 'honey', 'teacup', 'lantern', 'mittens', 'hen', 'duck', 'kitten', 'puppy', 'cake', 'scallop', 'acorn', 'kite', 'fluffbear', 'bee', 'pumpkin', 'umbrella', 'giantbutton', 'bird', 'wx_moon', 'wx_sun', 'heart', 'jampot', 'instrument', 'carousel', 'photo'];
export default {
  id: 'pairs', name: 'Quilt Pairs', icon: 'quiltbed', text: 'Find the matching patches.', how: 'Take turns to turn over two patches. If they match, you keep them and go again. The bear with the most pairs wins!',
  css: `.g-pairs .quilt{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;height:100%;aspect-ratio:6/4.1;max-width:100%}.g-pairs .patch{position:relative;border:0;background:none;padding:0;perspective:700px;min-width:0;min-height:0}.g-pairs .patch i{position:absolute;inset:0;border-radius:22px 18px 24px 17px;backface-visibility:hidden;transition:transform .35s;display:grid;place-items:center;box-shadow:0 5px 0 rgba(90,59,46,.18)}.g-pairs .patch .bk{border:4px dashed rgba(255,255,255,.75)}.g-pairs .patch .fr{background:#fffdf6;border:4px solid var(--cream3);transform:rotateY(180deg)}.g-pairs .patch .fr svg{width:74%;height:74%}.g-pairs .patch.up .bk{transform:rotateY(180deg)}.g-pairs .patch.up .fr{transform:rotateY(360deg)}.g-pairs .patch.bo .fr{border-color:#6d8f4e;background:#eef6df}.g-pairs .patch.ba .fr{border-color:#D9486E;background:#fdeaf0}`,
  make(T) {
    const seen = new Set(), pics = T.rng.shuffle(PICS.filter((p) => { const s = icon(p); return !s.includes('<text') && !seen.has(s) && seen.add(s); })).slice(0, 12), deck = T.rng.shuffle([...pics, ...pics]), COL = ['#d98aa0', '#8fb573', '#e9b45c', '#88b6d8', '#b79ad6', '#e39a72'], got = Array(24).fill(null); let open = [], busy = false, left = 12;
    const cells = deck.map((p, i) => el('button.patch', { 'aria-label': `Patch ${i + 1}`, onclick: () => tap(i) }, el('i.bk', { style: { background: COL[(i * 5 + Math.floor(i / 6) * 2) % 6] } }), el('i.fr', { html: icon(p) }))); T.body.append(el('div.quilt', {}, cells)); T.turn(T.first);
    const flip = async (i, who) => {
      if (got[i] || open.includes(i)) return; open.push(i); cells[i].classList.add('up'); T.sfx('page'); if (open.length < 2) return; busy = true; const [a, b] = open; await T.wait(0.55);
      if (deck[a] === deck[b]) { got[a] = got[b] = who; cells[a].classList.add(who); cells[b].classList.add(who); T.points(who); T.sfx('sparkle'); open = []; busy = false; if (!--left) { await T.wait(0.7); const { bo, ba } = T.score; T.finish({ win: bo === ba ? null : bo > ba ? 'bo' : 'ba', text: `Bo found ${bo}, and Ba found ${ba}.` }); } else T.turn(who, who === T.me ? 'A pair! Go again.' : `A pair for ${who === 'bo' ? 'Bo' : 'Ba'}!`); }
      else { await T.wait(0.8); cells[a].classList.remove('up'); cells[b].classList.remove('up'); open = []; busy = false; T.turn(T.other(who)); }
    };
    const tap = (i) => { if (!cells[i] || T.done || busy || T.now !== T.me || got[i] || open.includes(i)) return; T.send('flip', i); flip(i, T.me); }; T.on('flip', async (i) => { while (busy) await T.wait(0.05); await flip(i, T.them); }); return { tap, get can() { return !busy && T.now === T.me; }, deck, got, get open() { return open; } };
  },
};
