// Small hand-drawn pictures for the shops: emblems, tab pictures, rods, clothes and Oswin's plans.
const K = '#5A3B2E';
const S = (inner, w = 64, h = 64) => `<svg class="ic" viewBox="0 0 ${w} ${h}" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const EMBLEMS = {
  lantern: '<path d="M32 6v8" stroke-width="3"/><rect x="22" y="13" width="20" height="6" rx="3" fill="#7D5A45"/><ellipse cx="32" cy="33" rx="18" ry="15" fill="#F4B740"/><path d="M24 20c-4 8-4 18 0 26M40 20c4 8 4 18 0 26M32 18v30"/><rect x="24" y="46" width="16" height="5" rx="2.5" fill="#7D5A45"/><path d="M32 51v8" stroke="#D9486E" stroke-width="4"/>',
  bun: '<path d="M8 40c0-16 11-25 24-25s24 9 24 25c0 6-4 9-9 9H17c-5 0-9-3-9-9Z" fill="#E9A95B"/><path d="M14 32c2-9 9-14 18-14s16 5 18 14c-6-4-10 3-14 0s-7 4-11 0-7 2-11 0Z" fill="#fff"/><circle cx="32" cy="15" r="4.5" fill="#D9486E"/>',
  mallet: '<path d="M29 30h7l2 26h-11Z" fill="#D9AB74"/><rect x="12" y="10" width="40" height="21" rx="7" fill="#B98350"/><path d="M20 10v21M44 10v21"/>',
  sprout: '<path d="M32 54V31" stroke-width="4"/><path d="M32 33C31 19 20 13 9 14c0 13 9 20 23 19Z" fill="#7CC267"/><path d="M32 29c1-10 9-16 23-15 0 11-9 18-23 15Z" fill="#9BD67F"/><path d="M14 55c4-8 32-8 36 0Z" fill="#9A6A44"/>',
  yarn: '<path d="m8 8 26 26" stroke="#D9AB74" stroke-width="5"/><circle cx="31" cy="35" r="20" fill="#B9A2DE"/><path d="M15 25c12 3 24 12 30 24M13 39c10-1 19 5 24 15M25 16c10 3 20 10 25 21"/><path d="M49 46c6 4 9 3 9 9"/>',
  float: '<circle cx="32" cy="36" r="17" fill="#fff"/><path d="M15 36a17 17 0 0 0 34 0Z" fill="#D9486E"/><path d="M32 19V7M32 53v5"/><path d="M4 47c4-4 7-4 10 0M50 47c4-4 7-4 10 0" stroke="#5F9AD0"/>',
  steam: '<path d="M7 36h50c0 14-9 20-25 20S7 50 7 36Z" fill="#9CCBE4"/><path d="M20 28c-5-6 5-9 0-17M32 28c-5-6 5-9 0-17M44 28c-5-6 5-9 0-17" stroke="#7FA9C0" stroke-width="4"/>',
  book: '<path d="M32 17C24 10 14 10 7 13v38c8-3 18-3 25 4 7-7 17-7 25-4V13c-7-3-17-3-25 4Z" fill="#FFF7E8"/><path d="M32 17v38M14 23c4-1 8 0 11 2M14 32c4-1 8 0 11 2M50 23c-4-1-8 0-11 2M50 32c-4-1-8 0-11 2"/>',
  key: '<circle cx="21" cy="22" r="13" fill="#F4C542"/><circle cx="21" cy="22" r="4.5" fill="#fff"/><path d="m31 31 22 22M45 46l6-6M39 40l5-5" stroke-width="5"/>',
  horseshoe: '<path d="M17 55 9 51c-7-24 2-42 23-42s30 18 23 42l-8 4c-3-2-4-5-3-8 5-16 0-25-12-25s-17 9-12 25c1 3 0 6-3 8Z" fill="#AEBCCB"/><path d="M15 33v.1M19 21v.1M45 21v.1M49 33v.1" stroke-width="4.5"/>',
  stamp: '<path d="M8 12h48v40H8Z" fill="#FFF7E8" stroke-dasharray="5 4"/><path d="M15 19h34v26H15Z" fill="#F0A58E"/><path d="m15 20 17 14 17-14"/>',
};
const TABS = {
  sell: '<path d="M13 24h38l4 30H9Z" fill="#F4C542"/><path d="M22 28v-7a10 10 0 0 1 20 0v7"/><path d="M23 42h16M33 35l7 7-7 7"/>',
  basket: '<path d="M8 28h48l-6 26H14Z" fill="#D9AB74"/><path d="M14 28C18 8 46 8 50 28M18 36h28M20 45h24"/>',
  box: '<path d="M8 20 32 9l24 11v26L32 57 8 46Z" fill="#D9AB74"/><path d="M8 20l24 11 24-11M32 31v26"/><path d="m20 14 24 11" stroke="#D9486E" stroke-width="4"/>',
  cupboard: '<path d="M17 20h30l3 34H14Z" fill="#FFF7E8"/><path d="M17 20c-3-6 2-11 6-9 4-5 14-5 18 0 4-2 9 3 6 9Z" fill="#fff"/><path d="M32 29v17M25 34c5 0 7 3 7 7M39 34c-5 0-7 3-7 7" stroke="#C98A1E"/>',
  cloche: '<path d="M9 45a23 23 0 0 1 46 0Z" fill="#C3CCD6"/><path d="M5 46h54v6H5Z" fill="#E8EDF2"/><circle cx="32" cy="18" r="4" fill="#F4C542"/><path d="M18 39c1-7 5-11 10-12" stroke="#fff"/>',
  lesson: '<path d="M14 10h32a5 5 0 0 1 5 5v39H19a5 5 0 0 1-5-5Z" fill="#D9486E"/><path d="M14 49a5 5 0 0 1 5-5h32"/><path d="M26 32c-6-1-5-9 1-8 1-6 11-6 12 0 6-1 7 7 1 8v5H26Z" fill="#fff"/>',
  plan: '<path d="M9 13h46v38H9Z" fill="#4F7FB8"/><path d="M20 43V30l12-9 12 9v13ZM29 43v-8h6v8" stroke="#fff" stroke-width="2.6"/>',
  tools: '<path d="m14 52 24-28" stroke="#B98350" stroke-width="6"/><path d="M31 15 47 30l7-7c1-6-3-13-11-15Z" fill="#AEBCCB"/><path d="m50 53-13-15" stroke="#B98350" stroke-width="6"/><path d="M16 10c-8 5-9 16-1 23l10-10Z" fill="#D98650"/>',
  logs: '<circle cx="20" cy="43" r="12" fill="#D9AB74"/><circle cx="44" cy="43" r="12" fill="#D9AB74"/><circle cx="32" cy="22" r="12" fill="#D9AB74"/><circle cx="20" cy="43" r="5"/><circle cx="44" cy="43" r="5"/><circle cx="32" cy="22" r="5"/>',
  packet: '<path d="M14 14h36v42H14Z" fill="#FFF7E8"/><path d="m14 14 4-7h28l4 7Z" fill="#7CC267"/><path d="M32 47V34M32 36c-1-7-6-9-12-9 0 7 5 10 12 9ZM32 33c1-6 6-8 12-7 0 6-5 9-12 7Z" fill="#9BD67F"/>',
  flower: '<path d="M32 58V34" stroke="#4A8A47" stroke-width="4"/><g fill="#F79AC0"><circle cx="32" cy="14" r="8"/><circle cx="43" cy="22" r="8"/><circle cx="39" cy="35" r="8"/><circle cx="25" cy="35" r="8"/><circle cx="21" cy="22" r="8"/></g><circle cx="32" cy="25" r="7" fill="#F4C542"/>',
  sapling: '<path d="M32 58V28" stroke="#8A5C3A" stroke-width="5"/><circle cx="32" cy="21" r="15" fill="#7CC267"/><circle cx="25" cy="18" r="1.6" fill="#D9486E" stroke="#D9486E"/><circle cx="38" cy="24" r="1.6" fill="#D9486E" stroke="#D9486E"/><path d="M18 57h28"/>',
  palm: '<path d="M30 57c-1-12 0-20 4-28" stroke="#8A5C3A" stroke-width="5"/><path d="M34 28C24 16 13 18 8 27c10-3 18-1 26 1ZM34 28c0-14 10-20 20-15-8 3-14 8-20 15ZM34 28c10-5 20 0 21 11-6-6-13-9-21-11Z" fill="#69A85A"/>',
  hanger: '<path d="M32 24v-5a5 5 0 1 0-5-5M32 24 8 43c-3 3-1 7 3 7h42c4 0 6-4 3-7Z" fill="#E7DCF5"/>',
  pair: '<path d="M22 48C6 38 5 22 14 19c5-1 7 3 8 5 1-2 3-6 8-5 9 3 8 19-8 29Z" fill="#D9486E"/><path d="M44 54C32 46 31 34 38 32c4-1 5 2 6 4 1-2 2-5 6-4 7 2 6 14-6 22Z" fill="#F49AB8"/>',
  sky: '<circle cx="25" cy="23" r="11" fill="#F4C542"/><path d="M19 48c-13 0-12-16-1-16 2-10 18-11 21-1 14-2 16 17 2 17Z" fill="#fff"/><path d="m24 53-2 6M35 53l-2 6" stroke="#5F9AD0"/>',
  bath: '<path d="M13 34V16c0-9 13-8 13 0"/><path d="M7 34h50c0 14-7 19-15 19H22C14 53 7 48 7 34Z" fill="#fff"/><path d="m18 53-3 6M46 53l3 6"/><circle cx="40" cy="25" r="5" fill="#CDE8F5"/><circle cx="50" cy="19" r="3.4" fill="#CDE8F5"/>',
  cup: '<path d="M10 24h36v15c0 9-6 15-18 15S10 48 10 39Z" fill="#fff"/><path d="M46 28c11-1 11 15-1 15"/><path d="M22 17c-4-5 4-6 0-11M34 17c-4-5 4-6 0-11" stroke="#A8A29C"/>',
  gossip: '<path d="M50 24c5 0 8 2 8 6v10c0 4-2 5-5 5v9l-9-9H31c-3 0-5-2-5-4" fill="#F9D9A0"/><path d="M7 14h32c4 0 5 3 5 6v10c0 4-2 6-5 6H22L11 46V36c-3 0-5-2-5-6V20c0-3-3-6 1-6Z" fill="#fff"/><path d="M17 25h.1M25 25h.1M33 25h.1" stroke-width="5"/>',
  museum: '<path d="M7 24 32 9l25 15Z" fill="#E8D9B8"/><path d="M12 28v20M25 28v20M39 28v20M52 28v20" stroke-width="5" stroke="#B9A582"/><path d="M7 26h50M6 53h52" stroke-width="4"/>',
  books: '<path d="M9 12h13v42H9Z" fill="#D9486E"/><path d="M22 18h11v36H22Z" fill="#6B7FA8"/><path d="m35 17 11-3 9 38-11 3Z" fill="#F4C542"/><path d="M9 21h13M9 45h13M22 26h11"/>',
  chair: '<path d="M18 8h28v26H18Z" fill="#D98650"/><path d="M13 34h38v9H13Z" fill="#E9A95B"/><path d="M17 43v14M47 43v14M26 14v14M38 14v14"/>',
  bow: '<path d="M27 36 18 56M37 36l9 20"/><path d="M32 28C22 14 8 13 8 22v14c0 9 14 8 24-6 10 14 24 15 24 6V22c0-9-14-8-24 6Z" fill="#D9486E"/><circle cx="32" cy="29" r="6" fill="#F49AB8"/>',
  swap: '<path d="M10 24h36M36 13l11 11-11 11" stroke="#4A8A47" stroke-width="5"/><path d="M54 43H18M28 32 17 43l11 11" stroke="#D9486E" stroke-width="5"/>',
  letter: '<path d="M7 16h50v34H7Z" fill="#FFF7E8"/><path d="m8 18 24 19 24-19M8 49l17-17M56 49 39 32"/><circle cx="32" cy="36" r="5" fill="#D9486E"/>',
  list: '<path d="M12 8h40v48H12Z" fill="#FFF7E8"/><path d="M21 20h.1M21 32h.1M21 44h.1" stroke-width="5"/><path d="M29 20h15M29 32h15M29 44h10"/>',
  gift: '<path d="M10 26h44v30H10Z" fill="#F49AB8"/><path d="M7 17h50v10H7Z" fill="#D9486E"/><path d="M32 17v39" stroke="#F4C542" stroke-width="5"/><path d="M32 17c-4-11-17-12-15-4 1 4 9 4 15 4ZM32 17c4-11 17-12 15-4-1 4-9 4-15 4Z" fill="#F4C542"/>',
  job: '<path d="M23 22v-8h18v8"/><path d="M8 22h48v32H8Z" fill="#C0563A"/><path d="M8 34h48"/><path d="M28 31h8v7h-8Z" fill="#F4C542"/>',
  feed: '<path d="M14 20c-5 14-5 26 0 36h36c5-10 5-22 0-36Z" fill="#D9AB74"/><path d="M14 20c4-4 0-8 3-11h30c3 3-1 7 3 11Z" fill="#C99657"/><path d="M32 30v18M25 35c5 0 7 3 7 7M39 35c-5 0-7 3-7 7" stroke="#7E5A22"/>',
  paw: '<g fill="#C98F4E"><ellipse cx="32" cy="42" rx="15" ry="12"/><ellipse cx="13" cy="29" rx="6" ry="8"/><ellipse cx="25" cy="17" rx="6" ry="8"/><ellipse cx="40" cy="17" rx="6" ry="8"/><ellipse cx="51" cy="29" rx="6" ry="8"/></g>',
  mirror: '<path d="M32 47v11M20 58h24"/><ellipse cx="32" cy="26" rx="18" ry="21" fill="#CDE8F5"/><path d="M23 19c2-5 5-7 9-8" stroke="#fff"/>',
  star: '<path d="m32 7 8 17 18 2-13 12 4 19-17-10-17 10 4-19L6 26l18-2Z" fill="#F4C542"/>',
  home: '<path d="M12 30v25h40V30" fill="#FFF7E8"/><path d="M6 33 32 10l26 23Z" fill="#D9803A"/><path d="M27 55V40h10v15Z" fill="#8A5C3A"/>',
};
const CLOTH = {
  hat: (c) => `<path d="M14 40c0-19 7-28 18-28s18 9 18 28Z" fill="${c}"/><path d="M5 40h54c0 8-8 11-27 11S5 48 5 40Z" fill="${c}"/><path d="M15 36c10 4 24 4 34 0" stroke="#fff" stroke-width="4"/>`,
  face: (c) => `<path d="M31 32c1-2 2-2 3 0M7 31 3 27M57 31l4-4" stroke-width="4"/><circle cx="19" cy="33" r="12" fill="#fff" stroke-width="8"/><circle cx="45" cy="33" r="12" fill="#fff" stroke-width="8"/><circle cx="19" cy="33" r="12" stroke="${c}" stroke-width="4"/><circle cx="45" cy="33" r="12" stroke="${c}" stroke-width="4"/>`,
  neck: (c) => `<path d="M39 38c5 7 4 13 2 20l10-2c2-8 0-15-4-21Z" fill="${c}"/><path d="M9 22c6 13 40 13 46 0l3 9c-7 13-45 13-52 0Z" fill="${c}"/><path d="m43 51 7-1" stroke="#fff"/>`,
  body: (c) => `<path d="M21 11 7 20l5 14 7-3v24h26V31l7 3 5-14-14-9c-4 8-18 8-22 0Z" fill="${c}"/><path d="M22 39h20M22 46h20" stroke="#fff" stroke-width="3.5"/>`,
  back: (c) => `<path d="M26 8c0-5 12-5 12 0"/><path d="M14 25c0-12 8-17 18-17s18 5 18 17v27c0 5-36 5-36 0Z" fill="${c}"/><path d="M20 36h24v13H20Z" fill="#fff" fill-opacity=".55"/><path d="M29 41h6"/>`,
  paws: (c) => `<path d="M10 13h13v24h9c7 0 9 13 1 13H10Z" fill="${c}"/><path d="M36 17h12v22h6c7 0 8 13 1 13H36Z" fill="${c}"/><path d="M12 20h9M38 24h8" stroke="#fff"/>`,
};
CLOTH.head = CLOTH.hat; CLOTH.feet = CLOTH.paws; CLOTH.scarf = CLOTH.neck;
export const art = {
  emblem: (id) => S(EMBLEMS[id] || EMBLEMS.bun),
  cloth: (slot, c = '#c98f4e') => S((CLOTH[slot] || CLOTH.body)(c)),
  rod: (lv = 0) => S(`<path d="M8 56C22 38 38 20 56 7" stroke="${K}" stroke-width="8"/><path d="M8 56C22 38 38 20 56 7" stroke="${['#D9AB74', '#E28A3C', '#9DB4CC'][lv]}" stroke-width="3.6"/><path d="M56 7c3 12-2 20-2 31" stroke-width="2"/><circle cx="54" cy="45" r="5.500" fill="${['#D9486E', '#F4C542', '#8F8FE0'][lv]}"/><circle cx="22" cy="42" r="${6 + lv * 1.5}" fill="${['#D9AB74', '#D98650', '#E8EDF2'][lv]}"/><path d="m22 42 7 5"/>${lv === 2 ? '<path d="m17 8 2.600 5.400 6 .7-4.400 4 1.200 5.900L17 21l-5.400 3 1.200-5.900-4.400-4 6-.7Z" fill="#F4C542" stroke-width="2"/>' : ''}`),
};
for (const k in TABS) art[k] = () => S(TABS[k]);

// ------------------------------------------------ Oswin's plans, drawn on blue paper
const W = '#EAF3FF', HI = '#FFD97A';
const p = (d, hi) => `<path d="${d}" fill="${hi ? HI : '#fff'}" fill-opacity="${hi ? 0.95 : 0.12}" stroke="${hi ? K : W}"/>`;
const l = (d, hi) => `<path d="${d}" stroke="${hi ? K : W}"/>`;
const pane = (x, y, w, h, hi) => `<path d="M${x} ${y}h${w}v${h}h${-w}Z" fill="#fff" fill-opacity="${hi ? 0.9 : 0.28}" stroke="${hi ? K : W}"/>` + l(`M${x + w / 2} ${y}v${h}`, hi);
const hole = (d) => `<path d="${d}" fill="#fff" stroke="${K}"/>`;
const cottage = () => p('M75 32v-9h6v14') + p('M46 48h38v32H46Z') + p('M41 50 65 28l24 22Z') + p('M61 80V65h9v15Z') + pane(50, 57, 7, 7) + pane(74, 57, 7, 7);
const two = () => p('M46 52h38v28H46Z') + p('M46 33h38v19H46Z') + p('M41 35 65 15l24 20Z') + p('M61 80V67h9v13Z') + pane(50, 60, 7, 7) + pane(74, 60, 7, 7);
const WAVES = 'M14 79c5-4 9-4 14 0s9 4 14 0 9-4 14 0 9 4 14 0 9-4 14 0 9 4 14 0';
const PLANS = {
  kitchen: () => cottage() + p('M99 49v-9h6v9', 1) + p('M84 58h24v22H84Z', 1) + p('m82 58 6-9h18l6 9Z', 1) + pane(88, 63, 8, 7, 1) + hole('M99 80V67h6v13Z') + l('M102 35c-3-4 3-5 0-9'),
  bathroom: () => cottage() + p('M24 60h22v20H24Z', 1) + p('m20 60 7-9h17l2 9Z', 1) + `<circle cx="35" cy="68" r="4.500" fill="#fff" stroke="${K}"/>` + `<g stroke="${W}"><circle cx="20" cy="43" r="3.500"/><circle cx="28" cy="37" r="2.200"/><circle cx="17" cy="34" r="1.600"/></g>`,
  bedroom: () => cottage() + p('M18 56h28v24H18Z', 1) + p('M13 57 31 43l15 9v5Z', 1) + pane(26, 62, 11, 9, 1) + `<path d="M17 18a9 9 0 1 0 10 12 8 8 0 0 1-10-12Z" fill="${W}" fill-opacity=".5" stroke="${W}"/>`,
  living: () => cottage() + p('M103 49V37h6v14', 1) + p('M84 55h28v25H84Z', 1) + p('M84 55v-5l14-8 19 13Z', 1) + pane(90, 61, 16, 11, 1) + l('M106 32c-3-3 3-5 0-9'),
  sunroom: () => cottage() + p('M84 80V60c10 0 22 4 26 12v8Z', 1) + l('M92 80V61M101 80V65M84 70h25', 1) + `<circle cx="106" cy="30" r="6" fill="${W}" fill-opacity=".4" stroke="${W}"/>` + l('M106 19v-3M106 44v-3M95 30h-3M120 30h-3'),
  side: () => cottage() + p('M18 58h28v22H18Z', 1) + p('M14 58h32v-8H20Z', 1) + hole('M25 64h14v11H25Z') + l('M30 64v11M35 64v11', 1),
  stairs: () => two() + p('M50 80V50h7v-5h7v-5h7v-5h7v45Z', 1),
  west: () => two() + p('M46 33h19v19H46Z', 1) + p('M41 35 65 15v20Z', 1) + pane(51, 39, 8, 8, 1),
  east: () => two() + p('M65 33h19v19H65Z', 1) + p('M89 35 65 15v20Z', 1) + pane(71, 39, 8, 8, 1),
  attic: () => two() + p('M41 35 65 15l24 20Z', 1) + `<circle cx="65" cy="27" r="4" fill="#fff" stroke="${K}"/>`,
  cellar: () => p('M46 28h38v26H46Z') + p('M41 30 65 10l24 20Z') + p('M61 54V41h9v13Z') + l('M8 54h114') + p('M38 56h54v27H38Z', 1) + l('M44 72h18M68 72h18', 1) + hole('M46 64h5v8h-5ZM54 64h5v8h-5ZM70 66h12v6H70Z'),
  tower: () => two() + p('M88 34h20v46H88Z', 1) + p('M84 35 98 12l14 23Z', 1) + pane(94, 42, 8, 8, 1) + `<circle cx="98" cy="64" r="4" fill="#fff" stroke="${K}"/>`,
  coop: () => p('M38 44h44v28H38Z', 1) + p('M32 46 60 24l28 22Z', 1) + hole('M54 72V58a6 6 0 0 1 12 0v14Z') + l('M43 72v8M77 72v8M54 72l-16 8', 1) + p('M93 74c0-6 9-8 13-4l5-4v9c-3 7-18 6-18-1Z'),
  coop2: () => p('M26 46h58v26H26Z', 1) + p('M20 48 40 28h30l20 20Z', 1) + hole('M34 72V60a5 5 0 0 1 10 0v12ZM64 72V60a5 5 0 0 1 10 0v12Z') + pane(50, 54, 8, 8, 1) + l('M31 72v8M79 72v8', 1) + p('M95 74c0-6 9-8 13-4l5-4v9c-3 7-18 6-18-1Z'),
  barn: () => p('M30 46h60v34H30Z', 1) + p('m24 48 9-17 27-13 27 13 9 17Z', 1) + hole('M48 80V56h24v24Z') + l('m48 56 24 24M72 56 48 80M55 36h10', 1),
  barn2: () => p('M18 46h84v34H18Z', 1) + p('m12 48 10-15h30l8-13 26 13 22 15Z', 1) + hole('M56 80V56h24v24Z') + l('m56 56 24 24M80 56 56 80', 1) + pane(25, 56, 9, 9, 1) + pane(41, 56, 9, 9, 1) + pane(87, 56, 9, 9, 1),
  hutch: () => p('M32 48h56v22H32Z', 1) + p('m27 48 7-10h52l7 10Z', 1) + hole('M38 53h22v12H38Z') + l('M43 53v12M49 53v12M55 53v12M37 70v10M83 70v10', 1) + hole('M68 70V60a5 5 0 0 1 10 0v10Z') + p('M99 80c-3-7 2-11 6-10-2-6-1-10 1-10s3 5 2 10c5 1 6 7 4 10Z'),
  stable: () => p('M22 46h72v34H22Z', 1) + p('m16 47 10-17h64l10 17Z', 1) + hole('M30 80V56h22v24ZM64 80V56h22v24Z') + l('M30 69h22M64 69h22', 1) + `<path d="M36 69V61c0-4 9-4 9 1l4 3v4Z" fill="#D9AB74" stroke="${K}"/>`,
  glasshouse: () => p('M24 48h70v32H24Z', 1) + p('M24 48c6-18 20-26 35-26s29 8 35 26Z', 1) + l('M41 80V32M77 80V32M24 64h70', 1) + '<path d="M58 80c0-8 1-13 3-18M61 62c-6-4-11-2-13 2M61 62c5-5 10-4 13 0" stroke="#4A8A47"/>',
  sluice: () => p('M36 36h8v40h-8ZM76 36h8v40h-8Z', 1) + p('M46 44h28v18H46Z', 1) + p('M32 30h56v8H32Z', 1) + l('M60 30V18M53 18h14M46 53h28', 1) + l('M50 67c3 6 0 8 3 13M61 67c3 6 0 8 3 13M71 67c3 6 0 8 3 13M10 68c4-3 8-3 12 0M98 68c4-3 8-3 12 0'),
  duckhouse: () => p('M44 44h32v22H44Z', 1) + p('M39 46 60 28l21 18Z', 1) + hole('M55 66V56a5 5 0 0 1 10 0v10Z') + p('M34 66h52v6H34Z', 1) + l(WAVES),
  bridge: () => p('M14 72c14-36 78-36 92 0H94c-12-20-56-20-68 0Z', 1) + l('M24 54V42M42 42V30M60 38V26M78 42V30M96 54V42M24 44C40 24 80 24 96 44', 1) + l('M34 80c5-4 9-4 14 0s9 4 14 0 9-4 14 0'),
  island: () => p('M24 68c10-14 62-14 72 0-8 9-64 9-72 0Z', 1) + l('M44 58V46h24v12M44 52h24', 1) + p('M83 60c-2-9 0-15 3-20') + l('M86 40c-7-6-13-4-15 1M86 40c5-7 12-6 15 0M86 40c-3-9 2-13 8-12') + l('M8 80c5-4 9-4 14 0M98 80c5-4 9-4 14 0'),
};
/** Blueprint of one building, 130 x 90. */
export const plan = (id) => `<svg class="ic sh-plan" viewBox="0 0 130 90" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="130" height="90" rx="9" fill="#4F7FB8"/><path d="M0 18h130M0 36h130M0 54h130M0 72h130M18 0v90M36 0v90M54 0v90M72 0v90M90 0v90M108 0v90M126 0v90" stroke="#fff" stroke-opacity=".13" stroke-width="1"/><path d="M6 82h118" stroke="${W}" stroke-dasharray="4 4"/>${(PLANS[id] || cottage)()}</svg>`;
/** How far one touch of a tool reaches: level 0 to 3, on a five by five patch. */
export function reach(lv, col) {
  const on = (x, y) => (lv === 0 ? x === 2 && y === 2 : lv === 1 ? y === 2 && x > 0 && x < 4 : lv === 2 ? x > 0 && x < 4 && y > 0 && y < 4 : true); let s = '';
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) s += `<rect x="${x * 13 + 1.5}" y="${y * 13 + 1.5}" width="11" height="11" rx="3" fill="${on(x, y) ? col : '#EFD9B4'}" stroke="${on(x, y) ? K : 'none'}" stroke-width="1.6"/>`;
  return `<svg class="ic" viewBox="0 0 66 66">${s}</svg>`;
}
