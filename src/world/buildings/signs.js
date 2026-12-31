// All painted lettering in the world on one canvas: shop boards, way signs, notices, festival banners.
import * as THREE from 'three';
import { SHOPS } from '../layout.js';
const W = 1024, H = 1920;
export const SIGNS = {}, WHITE = [16 / W, 1 - 16 / H];
const LOOK = { // board, edge, letters
  thatch: ['#f0cf8e', '#9a6a3a', '#5a3a24'], nook: ['#3f5a86', '#26395c', '#fff0cf'], post: ['#d9573f', '#9c3527', '#fff6e4'], bakery: ['#fbe3c4', '#c8793f', '#8a3b32'], woolly: ['#a88bcb', '#6f549a', '#fff6ee'],
  soak: ['#4e9aa0', '#2d6a72', '#fff6e4'], curios: ['#8f3f5c', '#5c2439', '#ffdf9a'], seed: ['#7fa54e', '#4f7430', '#fffbe0'], dock: ['#4f93b8', '#2c6284', '#fffdf0'], barnyard: ['#6f7d4f', '#475433', '#fff3d2'],
};
const list = []; let y = 40;
const put = (id, w, h, o) => { list.push({ id, w, h, ...o }); };
for (const s of SHOPS) { const [b, e, t] = LOOK[s.id] || ['#e8c890', '#8a5c3a', '#5a3b2e']; put(s.id, 508, 124, { text: s.name, b, e, t }); }
const way = (id, text, arrow) => put(id, 250, 70, { text, b: '#f3dcae', e: '#a4713f', t: '#5a3b2e', arrow });
way('to_village', 'Thimblebrook', 1); way('to_home', 'Bo and Ba', -1); way('to_wood', 'The wood', -1); way('to_cove', 'Shell Cove', 1); way('to_home2', 'Home', -1); way('to_village2', 'Village', 1); way('home', 'Bo and Ba'); way('news', 'Today'); way('soon', 'Oswin at work'); way('market', 'Market');
const FEST = { blossom: ['Blossom Picnic', '#f7b7c8', '#b84a72', '#7a2f4d'], seedfair: ['Seed Fair', '#d9e8a0', '#7f9e3f', '#4b6424'], regatta: ['Lantern Regatta', '#9fd6ea', '#3f8fb5', '#1f5674'], derby: ['Fishing Derby', '#7cc0d8', '#2f6f94', '#fffdf0'], harvest: ['Harvest Table', '#f4bd63', '#b8651f', '#6e3312'], moon: ['Moon Night', '#4a5591', '#2b3364', '#ffe9ae'], snowbear: ['Snow Bear Contest', '#e4f0fb', '#7fa3cf', '#3f5f92'], longnight: ['The Long Night', '#a83c4a', '#6e2230', '#ffe2a6'] };
for (const [id, [text, b, e, t]] of Object.entries(FEST)) put('fest_' + id, 508, 84, { text, b, e, t });
put('fest_join', 508, 84, { text: 'Join in here!', b: '#fff3c9', e: '#d9486e', t: '#a82f52' });
put('to_mountain', 380, 84, { text: 'Snowy Mountain', b: '#e4f0fb', e: '#5f86b8', t: '#2f4f80' }); put('mine', 380, 84, { text: 'The old mine', b: '#e0b77a', e: '#7a5232', t: '#4a2f2a' }); put('course', 380, 84, { text: 'The Tumble Run', b: '#d9486e', e: '#8a2747', t: '#fff6e4' }); put('to_valley', 380, 84, { text: 'Back to the wood', b: '#f3dcae', e: '#a4713f', t: '#5a3b2e' });
put('notes', 250, 180, { draw: notes }); put('clock', 180, 180, { draw: clock }); put('letter', 120, 84, { draw: letter }); put('books', 380, 90, { draw: books }); put('ruler', 380, 40, { draw: ruler }); put('straw', 256, 200, { draw: straw });
{ let x = 40, row = 0; for (const s of list) { if (x + s.w > W) { x = 0; y += row + 4; row = 0; } s.x = x; s.y = y; x += s.w + 4; row = Math.max(row, s.h); SIGNS[s.id] = { u0: (x - s.w - 3) / W, u1: (x - 5) / W, v0: 1 - (y + s.h - 1) / H, v1: 1 - (y + 1) / H, aspect: s.w / s.h }; } if (y + row > H) console.warn('sign atlas is too small', y + row); }

function board(c, s) {
  const { x, y: Y, w, h, b, e, t, text, arrow } = s; c.fillStyle = b; c.fillRect(x, Y, w, h); c.globalAlpha = 0.09; for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#fff' : e; c.fillRect(x, Y + (h * i) / 9 + Math.sin(i * 5) * 3, w, h / 16); } c.globalAlpha = 1;
  c.strokeStyle = e; c.lineWidth = h * 0.06; c.strokeRect(x + c.lineWidth / 2, Y + c.lineWidth / 2, w - c.lineWidth, h - c.lineWidth); c.setLineDash([h * 0.13, h * 0.09]); c.lineWidth = Math.max(2, h * 0.026); c.strokeStyle = t; c.globalAlpha = 0.55; c.strokeRect(x + h * 0.12, Y + h * 0.12, w - h * 0.24, h - h * 0.24); c.setLineDash([]); c.globalAlpha = 1;
  let size = h * 0.66; const room = w - h * (arrow ? 0.95 : 0.46), font = () => (c.font = `700 ${size}px "Baloo 2","Nunito",sans-serif`); font(); while (c.measureText(text).width > room && size > 8) { size -= 1; font(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = t; const cx = x + w / 2 - (arrow ? arrow * h * 0.22 : 0); c.fillText(text, cx, Y + h * 0.545);
  if (arrow) { const ax = arrow > 0 ? x + w - h * 0.42 : x + h * 0.42, r = h * 0.17; c.beginPath(); c.moveTo(ax + arrow * r, Y + h / 2); c.lineTo(ax - arrow * r * 0.6, Y + h / 2 - r); c.lineTo(ax - arrow * r * 0.6, Y + h / 2 + r); c.fill(); }
}
function notes(c, { x, y: Y, w, h }) {
  c.fillStyle = '#c99a63'; c.fillRect(x, Y, w, h); c.globalAlpha = 0.25; c.fillStyle = '#8a5c3a'; for (let i = 0; i < 260; i++) c.fillRect(x + ((i * 73.3) % w), Y + ((i * 41.7) % h), 3, 2); c.globalAlpha = 1;
  const P = [[10, 12, 72, 84, '#fffaf0', -0.05], [94, 8, 66, 70, '#fde3a7', 0.06], [172, 16, 66, 92, '#fffaf0', 0.03], [18, 106, 66, 62, '#cfe6f2', 0.05], [96, 90, 68, 80, '#fffaf0', -0.03], [176, 116, 58, 52, '#f7c9d4', -0.07]];
  P.forEach(([a, b, q, r, col, rot], i) => { c.save(); c.translate(x + a + q / 2, Y + b + r / 2); c.rotate(rot); c.fillStyle = 'rgba(70,40,20,.25)'; c.fillRect(-q / 2 + 3, -r / 2 + 4, q, r); c.fillStyle = col; c.fillRect(-q / 2, -r / 2, q, r); c.fillStyle = '#5a3b2e'; for (let k = 0; k < 3; k++) c.fillRect(-q * 0.34, r * 0.12 + k * 9, q * (0.68 - (k % 2) * 0.2), 3.5); c.fillStyle = ['#d9486e', '#5fa55a', '#e0913a', '#4f93b8', '#8f6fc0', '#d9573f'][i]; c.beginPath(); if (i % 3 === 0) c.arc(0, -r * 0.16, r * 0.17, 0, 7); else if (i % 3 === 1) { c.moveTo(0, -r * 0.36); c.lineTo(q * 0.2, 0); c.lineTo(-q * 0.2, 0); } else c.rect(-q * 0.18, -r * 0.3, q * 0.36, r * 0.28); c.fill(); c.beginPath(); c.arc(0, -r / 2 + 6, 4, 0, 7); c.fillStyle = '#c0392b'; c.fill(); c.restore(); });
}
function clock(c, { x, y: Y, w, h }) {
  c.fillStyle = '#fff6df'; c.fillRect(x, Y, w, h); const cx = x + w / 2, cy = Y + h / 2; c.strokeStyle = '#d9a441'; c.lineWidth = 7; c.beginPath(); c.arc(cx, cy, w * 0.45, 0, 7); c.stroke(); c.fillStyle = '#5a3b2e'; c.font = '700 30px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; if (i % 3 === 0) c.fillText(String(i), cx + Math.cos(a) * w * 0.34, cy + 3 + Math.sin(a) * w * 0.34); else { c.beginPath(); c.arc(cx + Math.cos(a) * w * 0.35, cy + Math.sin(a) * w * 0.35, 4, 0, 7); c.fill(); } }
}
function letter(c, { x, y: Y, w, h }) { c.fillStyle = '#fffaf0'; c.fillRect(x, Y, w, h); c.strokeStyle = '#c9a98a'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 4, Y + 6); c.lineTo(x + w / 2, Y + h * 0.58); c.lineTo(x + w - 4, Y + 6); c.stroke(); c.fillStyle = '#d9486e'; c.beginPath(); c.arc(x + w / 2, Y + h * 0.56, 12, 0, 7); c.fill(); }
function books(c, { x, y: Y, w, h }) { c.fillStyle = '#4a3226'; c.fillRect(x, Y, w, h); const C = ['#d9573f', '#5fa55a', '#f0c05a', '#4f7fb8', '#b86a9a', '#e58a4a', '#6fb0a8', '#f3e6cc']; let a = 4, i = 0; while (a < w - 16) { const q = 11 + ((i * 7) % 11), r = h * (0.68 + ((i * 13) % 7) * 0.04); c.fillStyle = C[(i * 5 + (i >> 2)) % 8]; c.fillRect(x + a, Y + h - r, q, r); c.fillStyle = 'rgba(255,246,220,.75)'; c.fillRect(x + a + 2, Y + h - r * 0.82, q - 4, 4); c.fillRect(x + a + 2, Y + h - r * 0.3, q - 4, 3); a += q + 1; i++; if (i % 9 === 8) a += 8; } }
function ruler(c, { x, y: Y, w, h }) { c.fillStyle = '#f6cf66'; c.fillRect(x, Y, w, h); c.fillStyle = '#6b4530'; for (let i = 0; i <= 38; i++) c.fillRect(x + 3 + i * (w - 6) / 38 - 1, Y, 3, h * (i % 5 ? 0.3 : 0.55)); c.font = `700 ${h * 0.45}px "Baloo 2",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; for (let i = 1; i < 8; i++) c.fillText(String(i), x + 3 + i * 5 * (w - 6) / 38, Y + h - 3); }

function straw(c, { x, y: Y, w, h }) { c.fillStyle = '#e9e2d2'; c.fillRect(x, Y, w, h); const r = (i) => { const s = Math.sin(i * 91.7) * 4375.5; return s - Math.floor(s); }; c.lineCap = 'round'; for (let i = 0; i < 420; i++) { const a = x + r(i) * w, b = Y + r(i + 0.3) * h * 1.2 - h * 0.1, l = h * (0.25 + r(i + 0.6) * 0.45), k = r(i + 0.8); c.strokeStyle = k < 0.36 ? 'rgba(120,84,40,.34)' : k < 0.72 ? 'rgba(255,255,255,.75)' : 'rgba(196,160,96,.5)'; c.lineWidth = 2 + r(i + 0.1) * 3.4; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + (r(i + 0.4) - 0.5) * 10, b + l / 2, a + (r(i + 0.5) - 0.5) * 16, b + l); c.stroke(); } }

let tex = null;
export function atlas() {
  if (tex) return tex; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const paint = () => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); for (const s of list) { c.save(); c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip(); (s.draw || board)(c, s); c.restore(); } };
  paint(); tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  document.fonts?.ready.then(() => { if (document.fonts.check('700 20px "Baloo 2"')) { paint(); tex.needsUpdate = true; } }); return tex;
}
