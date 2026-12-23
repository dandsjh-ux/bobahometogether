// Everything the mirror can change, as plain data (no three.js here, so menus can import it cheaply).
/** 24 mixed palettes: [id, name, main, belly, tip] */
export const PALETTES = [
  ['honey', 'Honey', '#dda25c', '#f7e0b4', '#8a5630'], ['bun', 'Cream bun', '#fbebcd', '#fffaf0', '#7d5140'], ['cocoa', 'Cocoa', '#8a5a3e', '#e2bf96', '#4e3024'], ['toffee', 'Toffee', '#b9713a', '#f3d3a0', '#6e3f22'],
  ['oat', 'Oatmeal', '#d9c09a', '#f8eeda', '#a07c56'], ['snow', 'Snowdrop', '#f6f5f2', '#ffffff', '#a9b4c4'], ['smoke', 'Smoke', '#9298a4', '#dfe2e8', '#565c6c'], ['ink', 'Blackberry', '#4b4358', '#b9a9cf', '#2c2638'],
  ['ginger', 'Ginger', '#e0813a', '#fbdcae', '#a1471f'], ['rose', 'Rose', '#eba7a6', '#fde6de', '#b9606e'], ['plum', 'Plum', '#93678f', '#e6cce0', '#5b3a5e'], ['lilac', 'Lilac', '#b9a4d8', '#efe6fa', '#7a62a6'],
  ['sky', 'Sky', '#93bfdc', '#e6f3fb', '#4f7fa8'], ['mint', 'Mint', '#9fd0b2', '#ecf8ec', '#4f9076'], ['moss', 'Moss', '#8f9e5a', '#e2e4b8', '#55632f'], ['lemon', 'Lemon curd', '#f0cf62', '#fdf3c8', '#c08a2a'],
  ['peach', 'Peach', '#f3b487', '#fdeadb', '#cf7450'], ['cherry', 'Cherry', '#b5483f', '#f3c5b0', '#6d2526'], ['walnut', 'Walnut', '#6f4c38', '#cfa680', '#38241c'], ['storm', 'Storm', '#5f7389', '#c9d6e0', '#34414f'],
  ['latte', 'Latte', '#c4a488', '#f6ebe0', '#5f4334'], ['panda', 'Pepper', '#f4f1ea', '#ffffff', '#3a3440'], ['autumn', 'Autumn', '#c56a35', '#f0c987', '#7c8440'], ['candy', 'Sugar mouse', '#f6c3d6', '#fff2f6', '#8fc3e0'],
].map(([id, name, main, belly, tip]) => ({ id, name, main, belly, tip }));
export const PATTERNS = [['plain', 'Plain'], ['belly', 'Belly patch'], ['socks', 'Socks'], ['freckles', 'Freckles'], ['spectacles', 'Spectacles'], ['marbled', 'Marbled'], ['dipped', 'Dipped ears']].map(([id, name]) => ({ id, name }));
export const FUR_LENGTHS = [['plush', 'Plush', 0.62], ['fluffy', 'Fluffy', 1], ['shaggy', 'Shaggy', 1.5]].map(([id, name, k]) => ({ id, name, k }));
/** w, h of the eye; sq squareness; lid resting upper lid; slant; low lower lid; shine 0 round, 1 star, 2 three dots; lash */
export const EYES = [
  ['round', 'Round', { w: 0.92, h: 1, lid: 0, slant: 0, low: 0, shine: 0 }], ['sleepy', 'Sleepy', { w: 1, h: 1.04, lid: 0.27, slant: -0.07, low: 0, shine: 0 }], ['bright', 'Bright', { w: 1.04, h: 1.16, lid: 0, slant: 0, low: 0, shine: 2 }], ['button', 'Button', { w: 0.72, h: 0.76, lid: 0, slant: 0, low: 0, shine: 0 }],
  ['almond', 'Almond', { w: 1.14, h: 0.92, lid: 0.16, slant: 0.16, low: 0.10, shine: 0, sq: 1.9 }], ['tall', 'Tall', { w: 0.76, h: 1.2, lid: 0, slant: 0, low: 0, shine: 0, sq: 2.2 }], ['starry', 'Starry', { w: 1.02, h: 1.08, lid: 0, slant: 0, low: 0, shine: 1 }], ['lashes', 'Lashes', { w: 0.96, h: 1.06, lid: 0.10, slant: 0.08, low: 0, shine: 0, lash: 1 }],
].map(([id, name, d]) => ({ id, name, ...d }));
export const EYE_COLOURS = [['cocoa', 'Cocoa', '#7a4524'], ['hazel', 'Hazel', '#a8782c'], ['amber', 'Amber', '#e09a2a'], ['leaf', 'Leaf', '#4f9a45'], ['sea', 'Sea', '#2f9a94'], ['sky', 'Sky', '#3f8fd0'], ['ink', 'Ink', '#3a4a8a'], ['violet', 'Violet', '#8a5ac0'], ['berry', 'Berry', '#c0446a'], ['coal', 'Coal', '#3a3230']].map(([id, name, col]) => ({ id, name, col }));
export const NOSES = [['button', 'Button'], ['oval', 'Oval'], ['heart', 'Heart'], ['triangle', 'Triangle'], ['tiny', 'Tiny'], ['big', 'Big']].map(([id, name]) => ({ id, name }));
export const MUZZLES = [['wide', 'Wide'], ['small', 'Small'], ['long', 'Long'], ['puffy', 'Puffy'], ['flat', 'Flat']].map(([id, name]) => ({ id, name }));
export const EARS = [['round', 'Round'], ['floppy', 'Floppy'], ['tufted', 'Tufted'], ['large', 'Large'], ['oneup', 'One up, one down']].map(([id, name]) => ({ id, name }));
/** Every look field. height and round and tail run 0..1 with 0.5 in the middle; voicePitch 0.5..2; voiceSpeed 0.6..1.6. */
export const DEFAULT_LOOK = {
  bo: { main: '#dda25c', belly: '#f7e0b4', tip: '#8a5630', pattern: 'belly', furBody: 'fluffy', furCheek: 'shaggy', height: 0.5, round: 0.5, tail: 0.5, eyes: 'sleepy', eyeCol: 'cocoa', nose: 'oval', muzzle: 'wide', blush: true, ears: 'oneup', voicePitch: 1, voiceSpeed: 0.9 },
  ba: { main: '#fbebcd', belly: '#fffaf0', tip: '#7d5140', pattern: 'socks', furBody: 'plush', furCheek: 'fluffy', height: 0.5, round: 0.5, tail: 0.5, eyes: 'bright', eyeCol: 'cocoa', nose: 'tiny', muzzle: 'small', blush: true, ears: 'tufted', voicePitch: 1.3, voiceSpeed: 1.1 },
};
export const fullLook = (id, look) => ({ ...DEFAULT_LOOK[id], ...Object.fromEntries(Object.entries(look || {}).filter(([, v]) => v !== undefined && v !== null)) });
