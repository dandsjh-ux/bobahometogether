// Alder's window: animals, feed and tack. He is enormous and very shy, so he lets the animals do the talking.
import { el, rand, clamp, plural } from '../../core/util.js';
import { ico } from '../../ui/ui.js';
import { item } from '../../data/items.js';
import { KINDS, HOMES, HIVE, HIVES, TEMPERS, TEMPER_IDS, SADDLES, TACK } from './data.js';
import { portrait, clearPortraits, PIC } from './pics.js';
const pick = (l) => l[Math.floor(rand() * l.length)];
const LINES = ['Oh. Hello. I can tell that they like you already.', 'Do take your time. They always do.', 'I’ve brushed every single one of them. Twice.', 'Watch out for that hen. She thinks she’s in charge.', 'Um. The carrots are in that pocket, if you need one.'];

/** Why this animal cannot come home yet, or ''. Second value is a kind explanation. */
function hurdle(sys, kind) {
  if (kind === 'bees') { if (!sys.beeGround()) return ['Clear Bee Meadow first', 'Bees need their meadow first. Clear the patch of land north of the pond, then come back for a hive.']; return sys.s.hives.length >= HIVES.length ? ['All four hives are home', 'There’s room for four hives, and you have all four. What lucky bees!'] : ['', '']; }
  const K = KINDS[kind], id = K.home, H = HOMES[id]; if (!sys.built(id)) return [`Needs a ${H.name}`, `${K.plural[0].toUpperCase() + K.plural.slice(1)} live in a ${H.name}. Oswin at Thatch Works can build one for ${H.cost.toLocaleString('en-GB')} buttons and some materials, once you’ve cleared the land.`];
  if (sys.at(id).length >= sys.cap(id)) return [`The ${H.name} is full`, H.more && sys.cap(id) < 8 ? `There are no beds left in the ${H.name}. Oswin can make it bigger, with room for eight.` : `Every single bed in the ${H.name} is taken. What a full house!`]; return ['', ''];
}
export function openShop(sys) {
  const G = sys.G; let live = true;
  const w = G.ui.window({ title: 'Alder’s Barnyard', icon: 'paw', width: 960, cls: 'an-shop', tabs: [{ id: 'animals', label: 'Animals', render: animals }, { id: 'feed', label: 'Feed', icon: 'feed', render: feed }, { id: 'tack', label: 'Tack', render: tack }], onClose: () => { live = false; clearPortraits(); } });
  G.ui.tip('alder', 'Animals need a home before they can move in. Oswin can build one.'); return w;

  function animals(box) {
    const g = el('div.an-kinds'); box.append(el('p.an-said', { text: `“${pick(LINES)}”` }), g); const later = [];
    for (const kind of [...Object.keys(KINDS), 'bees']) {
      const K = KINDS[kind] || { name: 'Bees', price: HIVE.price, rhythm: `Honey every ${HIVE.every} days`, feed: 0 }, [why] = hurdle(sys, kind), H = kind === 'bees' ? null : HOMES[K.home], n = kind === 'bees' ? sys.s.hives.length : sys.at(K.home).length, cap = kind === 'bees' ? HIVES.length : sys.cap(K.home), pic = el('span.pic');
      g.append(el('button.an-kind' + (why ? '.no' : ''), { 'aria-label': K.name, onclick: () => choose(kind) }, pic, el('b', { text: kind === 'bees' ? 'Bees and hive' : K.name }), G.ui.price(K.price.toLocaleString('en-GB')), el('small', { text: K.rhythm }), el('small', { text: K.feed ? `Eats ${K.feed} a day` : 'Finds its own food' }), el('span.st', { text: why || `${H ? H.name[0].toUpperCase() + H.name.slice(1) : 'Hives'}: ${n} of ${cap}` })));
      if (kind === 'bees') pic.append(ico('honey')); else later.push([pic, kind, K]);
    }
    (async () => { for (const [p, kind, K] of later) { await G.sched.wait(0.03); if (!live || !p.isConnected) return; p.append(portrait(G, kind, K.coats[0].id, 116, { bg: '#e6f2dc' })); } })();
  }
  async function choose(kind) {
    const [why, text] = hurdle(sys, kind); G.audio.sfx(why ? 'nope' : 'tap'); if (why) { await G.ui.ask(why, text, [{ id: 1, text: 'Right you are' }], { icon: 'paw' }); return; }
    if (kind === 'bees') { if (await G.ui.ask('A hive of bees', `You get one straw hive, one queen and a great many of her sisters. They make honey every ${HIVE.every} days and find their own food. With ten flowers in bloom they work even faster.`, [{ id: 1, text: `Buy for ${HIVE.price}`, icon: 'button' }, { id: 0, text: 'Not today', kind: 'plain' }], { icon: 'honey' })) { if (G.pay(HIVE.price, 'animal')) { sys.addHive(); w.refresh(); G.ui.card({ title: 'Bzzz!', text: `Your ${['first', 'second', 'third', 'fourth'][sys.s.hives.length - 1]} hive is waiting for you on Bee Meadow.`, icon: 'honey' }); } } return; }
    adopt(kind);
  }
  function adopt(kind) {
    const K = KINDS[kind], H = HOMES[K.home], used = new Set(sys.s.list.map((a) => a.name)), free = K.names.filter((n) => !used.has(n)); let coat = pick(K.coats).id, temper = pick(TEMPER_IDS), name = pick(free.length ? free : K.names), gate = false; const roll = () => { const t = temper; while (temper === t) temper = pick(TEMPER_IDS); coat = pick(K.coats).id; };
    const input = el('input', { type: 'text', maxLength: 14, value: name, 'aria-label': 'Name', oninput: () => (name = input.value) }), pic = el('div.an-big'), sw = el('div.an-coats'), meet = el('div.an-meet'), chips = el('div.an-names');
    const setName = (n) => { name = n; input.value = n; G.audio.sfx('tap'); }, draw = () => {
      pic.replaceChildren(portrait(G, kind, coat, 300, { bg: '#e6f2dc' })); sw.replaceChildren(...K.coats.map((c) => el('button' + (c.id === coat ? '.on' : ''), { 'aria-label': c.name, onclick: () => { coat = c.id; G.audio.sfx('tap'); draw(); } }, el('i', { style: { background: `linear-gradient(135deg, ${c.main} 52%, ${c.tip} 53%)` } }), el('span', { text: c.name }))));
      meet.replaceChildren(el('b', { text: TEMPERS[temper].name }), el('span', { text: `This one ${TEMPERS[temper].meet}. ${TEMPERS[temper].line}` }));
    }; const names = () => chips.replaceChildren(...rand.shuffle(free.length > 3 ? free : K.names).slice(0, 4).map((n) => el('button.btn.plain.small', { text: n, onclick: () => setName(n) })));
    const v = G.ui.window({ title: `Meet a ${K.name.toLowerCase()}`, icon: 'paw', width: 860, cls: 'an-adopt', body: el('div.an-cols', {}, el('div', {}, pic, sw), el('div', {}, meet, el('button.btn.plain', { onclick: () => { roll(); G.audio.sfx(K.sound); draw(); } }, 'Say hello to another'), el('h3', { text: 'What shall we call them?' }), input, chips, el('p.an-small', { text: `Lives in ${H.the}. ${K.rhythm}. Eats ${K.feed} feed on wet days, grass on dry ones.` }))),
      foot: [el('button.btn', { onclick: buy }, `Bring ${kind === 'sheep' ? 'this sheep' : 'them'} home`, el('span.btncoin', {}, ico('button'), K.price.toLocaleString('en-GB'))), el('button.btn.plain', { text: 'Not today', onclick: () => v.close() })] }); names(); draw(); G.audio.sfx(K.sound);
    async function buy() { if (gate) return; const nm = name.trim() || pick(K.names); if (!G.pay(K.price, 'animal')) return; gate = true; const first = !G.hasStamp('animals', kind), a = sys.adopt(kind, { name: nm, coat, temper, treat: pick(K.treats) }), art = portrait(G, kind, coat, 140, { bg: '#e6f2dc' }).toDataURL(); v.close(); w.refresh(); G.audio.sfx(K.sound); await G.ui.card({ title: `Welcome, ${a.name}!`, text: `${a.name} has trotted on ahead to ${H.the}. ${first ? 'Somewhere out there is a favourite treat just waiting to be discovered.' : 'The others are very pleased.'}`.replace('trotted', kind === 'duck' || kind === 'hen' ? 'waddled' : kind === 'rabbit' ? 'hopped' : 'trotted'), art: `<img src="${art}" style="width:100%;height:100%;border-radius:50%">`, button: `Hello, ${a.name}!` }); }
  }
  function feed(box) {
    const PER = item('feed').buy;
    const day = Object.keys(HOMES).reduce((n, id) => n + sys.need(id), 0), room = Object.keys(HOMES).reduce((n, id) => n + (sys.built(id) ? sys.room(id) : 0), 0), have = G.count('feed');
    box.append(el('p.an-said', { text: day ? `Your animals eat ${day} feed on a rainy day. On dry days they munch the grass for free.` : 'You have no animals to feed just yet, but the feed will keep.' }), el('div.an-stock', {}, ico('feed'), el('span', { text: `In your backpack: ${have}` })));
    const row = (n, note, go, price, off) => el('div.row', {}, el('span.pic', { html: '' }, ico('feed', 'ico an-f')), el('div.grow', {}, el('b', { text: n }), el('small', { text: note })), el('button.btn', { disabled: off, onclick: go }, el('span.btncoin', {}, ico('button'), String(price))));
    for (const [n, t] of [[10, 'A little paper bag'], [30, 'A good scoopful'], [90, 'A big sack, tied with ribbon']]) box.append(row(`${n} feed`, t, () => { if (G.pay(n * PER, 'feed')) { G.add('feed', n); w.refresh(); } }, n * PER));
    if (day) box.append(row('Fill every trough', room ? `Alder's cart brings ${room} feed and tops up all your troughs` : 'Every trough is already full', () => { if (G.pay(room * PER, 'feed')) { for (const id in HOMES) if (sys.built(id)) sys.s.trough[id] += sys.room(id); sys.yards.levels(); G.ui.toast('All troughs are full', 'feed'); G.save(); w.refresh(); } }, room * PER, !room));
  }
  function tack(box) {
    const t = sys.s.tack, pony = sys.count('pony') > 0; for (const q of TACK) { const own = t[q.id], need = q.need === 'pony' && !pony; box.append(el('div.row', {}, el('span.pic', q.id === 'softbrush' ? { html: PIC.brush } : { html: CART }), el('div.grow', {}, el('b', { text: q.name }), el('small', { text: need ? `${q.note} You’ll need to have a pony first.` : q.note })), own ? el('b.an-own', { text: 'Yours' }) : el('button.btn', { disabled: need, onclick: () => { if (!G.pay(q.price, 'tack')) return; t[q.id] = true; G.audio.sfx('sparkle'); if (q.id === 'cart') { sys.ride.parkCart(); G.ui.toast('The cart is parked by your lane', 'paw'); } G.save(); w.refresh(); } }, el('span.btncoin', {}, ico('button'), String(q.price))))); }
    box.append(el('h3.an-h', { text: 'Saddle blankets' }), pony ? '' : el('p.an-small', { text: 'These are for when you have a pony. There’s no harm in looking.' }), el('div.an-saddles', {}, SADDLES.map((S) => { const own = t.saddles.includes(S.id), on = t.saddle === S.id; return el('button' + (on ? '.on' : ''), { onclick: () => { if (!own) { if (!G.pay(S.price, 'tack')) return; t.saddles.push(S.id); } t.saddle = S.id; sys.ride.dress(); G.audio.sfx('sparkle'); G.save(); w.refresh(); } }, el('span.cloth', { style: { background: S.col, borderColor: S.trim } }), el('b', { text: S.name }), own ? el('small', { text: on ? 'Worn now' : 'Tap to wear' }) : G.ui.price(S.price)); })));
  }
}
const CART = '<svg class="ic" viewBox="0 0 64 64" fill="none" stroke="#5A3B2E" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M8 22H44L48 40H12Z" fill="#6FA35C"/><path d="M14 22V12H36V22" fill="#D9486E"/><path d="M46 34L60 28"/><circle cx="28" cy="46" r="11" fill="#D9AB74"/><circle cx="28" cy="46" r="3" fill="#D9486E"/><path d="M28 35V57M17 46H39"/></svg>';
