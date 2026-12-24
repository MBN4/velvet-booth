// Print layouts a host can edit. Every item is placed by its centre, in pixels at 300 per inch.
const SIZES = {'2x6': ['2 × 6 strip', 600, 1800], '4x6': ['4 × 6 portrait', 1200, 1800], '6x4': ['6 × 4 landscape', 1800, 1200], '5x7': ['5 × 7 portrait', 1500, 2100], '5x5': ['5 × 5 square', 1500, 1500]};
const FONTS = ['Shrikhand', 'Figtree', 'Abril Fatface', 'Great Vibes', 'Bebas Neue', 'Caveat', 'Fredoka', 'Cormorant Garamond'];
const ph = (n, x, y, w, h, r = 0, round = 0) => ({t: 'photo', n, x, y, w, h, r, round});
const tx = (text, x, y, size, font, color, r = 0) => ({t: 'text', text, x, y, size, font, color, r});
const bx = (x, y, w, h, color, r = 0, round = 0) => ({t: 'shape', x, y, w, h, color, r, round});
const TEMPLATES = [
  {name: 'Classic strip', size: '2x6', bg: '#ffffff', items: [0, 1, 2, 3].map(i => ph(i + 1, 300, 218 + i * 384, 528, 364)).concat(tx('{event}', 300, 1625, 66, 'Shrikhand', '#8c1230'), tx('{date}', 300, 1712, 32, 'Figtree', '#2a0610'))},
  {name: 'Two strips to cut', size: '4x6', bg: '#ffffff', items: [0, 1].flatMap(s => [...[0, 1, 2, 3].map(i => ph(i + 1, 300 + s * 600, 218 + i * 384, 528, 364)), tx('{event}', 300 + s * 600, 1630, 62, 'Shrikhand', '#8c1230'), tx('{date}', 300 + s * 600, 1712, 32, 'Figtree', '#2a0610')])},
  {name: 'Big picture', size: '4x6', bg: '#ffe0d6', items: [ph(1, 600, 740, 1060, 1340, 0, 6), tx('{event}', 600, 1550, 128, 'Shrikhand', '#c2264b'), tx('{line2}', 600, 1680, 44, 'Figtree', '#5a1426')]},
  {name: 'Headliner', size: '6x4', bg: '#14304f', items: [ph(1, 610, 600, 1100, 1080), ...[0, 1, 2].map(i => ph(i + 2, 1475, 218 + i * 306, 530, 288)), tx('{event}', 1475, 1062, 70, 'Abril Fatface', '#ffd98a')]},
  {name: 'Vows', size: '4x6', bg: '#f3f0ee', items: [ph(1, 600, 500, 960, 760, 0, 50), ph(2, 330, 1150, 480, 440), ph(3, 870, 1150, 480, 440), tx('{event}', 600, 1525, 150, 'Great Vibes', '#4d5d4c'), bx(600, 1632, 220, 3, '#4d5d4c'), tx('{date}', 600, 1692, 48, 'Cormorant Garamond', '#4d5d4c')]},
  {name: 'Tossed snaps', size: '4x6', bg: {frame: 'Confetti'}, items: [bx(430, 420, 760, 640, '#ffffff', -.09), ph(1, 430, 395, 690, 530, -.09), bx(770, 960, 760, 640, '#ffffff', .07), ph(2, 772, 935, 690, 530, .07), bx(430, 1370, 760, 640, '#ffffff', -.05), ph(3, 429, 1345, 690, 530, -.05), bx(860, 1640, 620, 170, '#1c2a6b', -.05, 50), tx('{event}', 860, 1640, 74, 'Fredoka', '#ffffff', -.05)]},
  {name: 'Wish you were here', size: '6x4', bg: '#0f8b8d', items: [bx(690, 600, 1220, 1020, '#fff7e0', -.035), ph(1, 690, 560, 1130, 850, -.035), tx('Wish you\nwere here', 1530, 400, 122, 'Caveat', '#fff7e0', .06), bx(1530, 640, 300, 6, '#ffd23f', .06), tx('{event}', 1530, 770, 62, 'Fredoka', '#ffd23f', .06), tx('{date}', 1530, 860, 38, 'Figtree', '#fff7e0', .06)]},
  {name: 'Clean brand', size: '4x6', bg: '#ffffff', items: [bx(600, 160, 1200, 320, '#1f2a44'), tx('{event}', 600, 165, 110, 'Bebas Neue', '#ffffff'), ph(1, 600, 760, 1080, 760), ph(2, 325, 1405, 530, 450), ph(3, 875, 1405, 530, 450), tx('{line2}', 600, 1720, 40, 'Figtree', '#1f2a44')]},
  {name: 'Square four', size: '5x5', bg: '#ff6a4d', items: [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y], i) => ph(i + 1, 412 + x * 676, 412 + y * 676, 640, 640, 0, 8)).concat(bx(750, 750, 470, 470, '#fff3dc', 0, 50), tx('{event}', 750, 750, 62, 'Shrikhand', '#c23318', -.08))},
  {name: 'Bubbles', size: '4x6', bg: '#cfe9ff', items: [bx(160, 1500, 520, 520, '#ffffff', 0, 50), bx(1060, 260, 420, 420, '#ffffff', 0, 50), ph(1, 480, 470, 820, 820, 0, 50), ph(2, 810, 1060, 640, 640, 0, 50), ph(3, 320, 1220, 440, 440, 0, 50), tx('{event}', 690, 1570, 118, 'Fredoka', '#1b4fa0'), tx('{date}', 690, 1690, 44, 'Figtree', '#1b4fa0')]},
  {name: 'Contact sheet', size: '6x4', bg: '#000000', items: [0, 1, 2, 3, 4, 5].map(i => ph(i + 1, 320 + (i % 3) * 580, 285 + (i / 3 | 0) * 440, 550, 410)).concat(tx('{event}', 420, 1080, 84, 'Bebas Neue', '#ffffff'), tx('{date}', 1480, 1080, 44, 'Figtree', '#ffb347'))},
  {name: 'Keepsake', size: '5x7', bg: '#5b1a3a', items: [bx(750, 1050, 1400, 2000, '#f7d9c4'), bx(750, 1050, 1370, 1970, '#5b1a3a'), ph(1, 750, 860, 1240, 1480), tx('{event}', 750, 1755, 170, 'Great Vibes', '#f7d9c4'), tx('{line2}', 750, 1920, 54, 'Cormorant Garamond', '#f7d9c4')]},
];
const ART = {}; // uploaded pictures by id, filled in by the app
const measure = document.createElement('canvas').getContext('2d');
const fontOf = it => `${it.font === 'Figtree' || it.font === 'Cormorant Garamond' || it.font === 'Fredoka' ? '600 ' : ''}${it.size}px "${it.font}", sans-serif`;
const fillIn = (s, t) => s.replace(/\{event\}/g, t.title).replace(/\{line2\}/g, t.line2).replace(/\{answer (\d)\}/g, (_, n) => flat(t.answers?.[n - 1])).replace(/\{date\}/g, new Date().toLocaleDateString(undefined, {day: 'numeric', month: 'long', year: 'numeric'}));
const artOf = it => it.file === 'logo' ? BRAND.logo : ART[it.file];
// Text shrinks to stay on the print, so a long event name never runs off the edge.
function boxOf(it, L, text) {
  if (it.t !== 'text') return {w: it.w, h: it.h, k: 1};
  measure.font = fontOf(it); const lines = fillIn(it.text, text).split('\n'), w = Math.max(20, ...lines.map(l => measure.measureText(l).width)), room = Math.abs(Math.sin(it.r)) > .7 ? L.H : L.W;
  const k = Math.min(1, (it.fit || room - 60) / w); return {w: w * k, h: it.size * 1.12 * lines.length * k, k, lines};
}
function paintBg(c, L) {
  const f = L.bg.frame && FRAMES.find(f => f.name === L.bg.frame);
  if (f) f.bg(c, L.W, L.H); else { c.fillStyle = L.bg.frame ? '#ffffff' : L.bg; c.fillRect(0, 0, L.W, L.H); }
}
const cover = (c, img, w, h) => { const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k; c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, -w / 2, -h / 2, w, h); };
// shot(n) gives the picture for shot number n, counted from 1; dev(i) as in drawPrint
function drawLayout(c, L, shot, text, {scale = 1, dev = () => 1} = {}) {
  c.setTransform(scale, 0, 0, scale, 0, 0); paintBg(c, L);
  for (const it of L.items) {
    c.save(); c.translate(it.x, it.y); c.rotate(it.r);
    if (it.t === 'text') {
      const b = boxOf(it, L, text); c.scale(b.k, b.k); c.font = fontOf(it); c.fillStyle = it.color; c.textAlign = 'center'; c.textBaseline = 'middle';
      b.lines.forEach((l, i) => c.fillText(l, 0, (i - (b.lines.length - 1) / 2) * it.size * 1.12));
    } else if (it.t === 'sign') drawSign(c, text.sign, it.w, it.h, it.color);
    else if (it.t === 'image') { const p = artOf(it); if (p) { const k = Math.min(it.w / p.width, it.h / p.height); it.fill ? cover(c, p, it.w, it.h) : c.drawImage(p, -p.width * k / 2, -p.height * k / 2, p.width * k, p.height * k); } }
    else {
      const {w, h} = it, q = Math.min(w, h) * (it.round || 0) / 100; c.beginPath();
      if (it.round >= 50) c.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); else if (q) { c.moveTo(-w / 2 + q, -h / 2); c.arcTo(w / 2, -h / 2, w / 2, h / 2, q); c.arcTo(w / 2, h / 2, -w / 2, h / 2, q); c.arcTo(-w / 2, h / 2, -w / 2, -h / 2, q); c.arcTo(-w / 2, -h / 2, w / 2, -h / 2, q); c.closePath(); } else c.rect(-w / 2, -h / 2, w, h);
      if (it.t === 'shape') { c.fillStyle = it.color; c.fill(); }
      else { const d = dev(it.n - 1), img = shot(it.n); c.fillStyle = '#2d2620'; c.fill(); c.clip(); if (img && d > 0) { c.globalAlpha = d; cover(c, img, w, h); c.globalAlpha = 1; } if (d < 1) { c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 1 - d; c.fillStyle = '#ffb45e'; c.fillRect(-w / 2, -h / 2, w, h); } }
    }
    c.restore();
  }
}
const loadFonts = L => Promise.all(L.items.filter(i => i.t === 'text').map(i => document.fonts.load(fontOf({...i, size: 40}), fillIn(i.text, {title: 'Aé', line2: 'Aé'})).catch(() => {})));
const shotNumbers = L => [...new Set(L.items.filter(i => i.t === 'photo').map(i => i.n))].sort((a, b) => a - b);
