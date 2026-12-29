// Layouts, frames, stickers, and drawing the finished print.
const grid = (n, cols, x, y, w, h, g) => Array.from({length: n}, (_, i) => [x + (i % cols) * (w + g), y + (i / cols | 0) * (h + g), w, h]);
const MODES = {
  photo: {name: 'Photo', shots: 1, W: 1200, H: 1800, cells: [[60, 60, 1080, 1410]], foot: [1470, 1800], icon: '<path d="M3 1h26v34H3zM6 4v22h20V4z" fill-rule="evenodd"/>'},
  strip: {name: 'Strip', shots: 4, W: 600, H: 1800, cells: grid(4, 1, 32, 32, 536, 374, 20), foot: [1588, 1800], icon: '<path d="M9 0h14v36H9zM11 2v6h10V2zm0 8v6h10v-6zm0 8v6h10v-6zm0 8v6h10v-6z" fill-rule="evenodd"/>'},
  grid: {name: 'Grid', shots: 4, W: 1200, H: 1800, cells: grid(4, 2, 50, 50, 535, 730, 30), foot: [1540, 1800], icon: '<path d="M3 1h26v34H3zM6 4v11h9V4zm11 0v11h9V4zM6 17v11h9V17zm11 0v11h9V17z" fill-rule="evenodd"/>'},
  gif: {name: 'GIF', shots: 4, W: 520, H: 640, loop: 420, cells: [[24, 24, 472, 472]], foot: [496, 640], icon: '<path d="M1 9h22v24H1zM4 12v18h16V12zM8 3h23v23h-5V8H8z" fill-rule="evenodd"/>'},
  boom: {name: 'Boomerang', shots: 1, burst: 14, W: 520, H: 640, loop: 75, cells: [[24, 24, 472, 472]], foot: [496, 640], icon: '<path d="M9 8 1 15l8 7v-5h14v5l8-7-8-7v5H9z"/>'},
  slow: {name: 'Slow-mo', shots: 1, burst: 48, gap: 33, W: 588, H: 736, loop: 1, slow: 3600, cells: [[24, 24, 540, 540]], foot: [564, 736], icon: '<path d="M16 3a15 15 0 1 0 0 30 15 15 0 0 0 0-30zm0 3.500a11.500 11.500 0 1 1 0 23 11.500 11.500 0 0 1 0-23zM14.300 10v9.200l7 4 1.700-3-5.300-3V10z" fill-rule="evenodd"/>'},
  spin: {name: '360 video', shots: 1, clip: true, W: 720, H: 1280, loop: 1, cells: [[0, 0, 720, 1280]], foot: [1090, 1280], icon: '<path d="M16 6c8.500 0 15 5 15 11.500 0 5-4 9.200-9.700 10.800l-.8-3.300C24.700 23.800 27.500 21 27.500 17.500c0-4.500-5-8-11.500-8s-11.500 3.500-11.500 8c0 3.700 3.300 6.700 8 7.700V21l7 5.800-7 5.700v-3.800C6 27.500 1 23 1 17.500 1 11 7.500 6 16 6z"/>'},
  guest: {name: 'Message', shots: 1, record: true, W: 720, H: 1040, cells: [[30, 30, 660, 825]], foot: [855, 1040], icon: '<path d="M1 8h20v20H1zM23 15l8-5v16l-8-5zM7 14v2h8v-2zm0 5v2h5v-2z" fill-rule="evenodd"/>'},
};
const BRAND = {logo: null};
// Which frame a looping print shows at a given time. Slow-mo rushes in, lingers, rushes out.
function frameAt(M, len, ms) {
  if (!M.loop || M.clip) return 0; if (!M.slow) return Math.floor(ms / M.loop) % len;
  const p = (ms % M.slow) / M.slow, q = p < .14 ? p / .14 * .27 : p < .86 ? .27 + (p - .14) / .72 * .46 : .73 + (p - .86) / .14 * .27;
  return q * (len - 1);
}
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const FRAMES = [
  {name: 'Paper', ink: '#2a0610', bg(c, W, H) { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); }},
  {name: 'Curtain', ink: '#ffe9b8', bg(c, W, H) {
    const n = Math.round(W / 60), g = c.createLinearGradient(0, 0, W, 0), v = getComputedStyle(document.documentElement);
    for (let i = 0; i <= n * 2; i++) g.addColorStop(i / (n * 2), v.getPropertyValue(i % 2 ? '--v' : '--mid').trim());
    c.fillStyle = g; c.fillRect(0, 0, W, H); }},
  {name: 'Checker', ink: '#fff', plate: '#000', bg(c, W, H) {
    const s = W / (W < 700 ? 15 : 24); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = '#000';
    for (let y = 0; y * s < H; y++) for (let x = y % 2; x * s < W; x += 2) c.fillRect(x * s, y * s, s, s); }},
  {name: 'Confetti', ink: '#1c2a6b', plate: '#fff', bg(c, W, H) {
    c.fillStyle = '#ffd23f'; c.fillRect(0, 0, W, H); const r = rnd(41), k = W < 700 ? 1 : 1.5;
    for (let i = 0; i < W * H / 3200 / k; i++) { c.save(); c.translate(r() * W, r() * H); c.rotate(r() * 6); c.fillStyle = ['#ff5a5f', '#1c2a6b', '#fff', '#19a7a0'][r() * 4 | 0]; c.beginPath(); i % 3 ? c.rect(-11 * k, -4 * k, 22 * k, 8 * k) : c.arc(0, 0, 7 * k, 0, 7); c.fill(); c.restore(); } }},
  {name: 'Sunburst', ink: '#7a1d00', bg(c, W, H) {
    c.fillStyle = '#ffb347'; c.fillRect(0, 0, W, H); c.fillStyle = '#ff7a3d'; const R = H * 1.2;
    for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; c.beginPath(); c.moveTo(W / 2, H * .93); c.lineTo(W / 2 + Math.cos(a) * R, H * .93 + Math.sin(a) * R); c.lineTo(W / 2 + Math.cos(a + .175) * R, H * .93 + Math.sin(a + .175) * R); c.fill(); } }, plate: '#ffe2b0'},
  {name: 'Night', ink: '#fff', bg(c, W, H) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }},
];
const STICKERS = [
  ['Heart', 170, 160, `<path d="M85 144C14 94 12 54 26 34 42 12 74 18 85 46 96 18 128 12 144 34c14 20 12 60-59 110z" fill="#e8274b" stroke="#fff" stroke-width="12" stroke-linejoin="round" paint-order="stroke"/><path d="M40 58q2-18 18-21" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"/>`],
  ['Star', 170, 168, `<path d="M85 16l20 45 49 6-36 34 10 49-43-25-43 25 10-49L16 67l49-6z" fill="#ffc52e" stroke="#fff" stroke-width="13" stroke-linejoin="round" paint-order="stroke"/>`],
].map(([name, w, h, body]) => { const img = new Image(); img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 3}" height="${h * 3}" viewBox="0 0 ${w} ${h}">${body}</svg>`); return {name, w, h, img}; });

function fitText(c, s, max, size) { do c.font = `${size}px Shrikhand, Georgia, serif`; while (c.measureText(s).width > max && --size > 12); return size; }
// job: {mode, frame, stickers, fil:[canvas...]}; dev(i) is 0..1, how far photo i has developed; n is the loop frame
function drawPrint(c, job, text, {scale = 1, n = 0, dev = () => 1, t = 0, T = 1} = {}) {
  const M = MODES[job.mode], F = FRAMES[job.frame], {W, H} = M;
  if (M.layout) { drawLayout(c, M.layout, n => job.fil[M.numbers.indexOf(n)], text, {scale, dev: i => dev(M.numbers.indexOf(i + 1))}); return drawStickers(c, job); }
  c.setTransform(scale, 0, 0, scale, 0, 0);
  F.bg(c, W, H);
  M.cells.forEach(([x, y, w, h], i) => {
    const d = dev(i);
    c.fillStyle = '#2d2620'; c.fillRect(x, y, w, h);
    if (d > 0) { c.globalAlpha = d; c.drawImage(job.fil[M.loop ? Math.floor(n) : i], x, y, w, h); const f = n % 1; if (f > .02 && job.fil[Math.ceil(n)]) { c.globalAlpha = d * f; c.drawImage(job.fil[Math.ceil(n)], x, y, w, h); } c.globalAlpha = 1; }
    if (d < 1) { c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 1 - d; c.fillStyle = '#ffb45e'; c.fillRect(x, y, w, h); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  });
  if (M.loop) { // moving extras sit on the picture, under the words and stickers
    const [x, y, w, h] = M.cells[0]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); if (job.over) OVERLAYS[job.over].draw(c, w, h, t % T, T); if (M.clip && !BRAND.overlay) { const g = c.createLinearGradient(0, h * .8, 0, h); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000b'); c.fillStyle = g; c.fillRect(0, h * .8, w, h * .2); }
    if (BRAND.overlay) { const o = BRAND.overlay, k = Math.max(w / o.width, h / o.height); c.drawImage(o, (w - o.width * k) / 2, (h - o.height * k) / 2, o.width * k, o.height * k); } c.restore();
  }
  if (M.clip && BRAND.overlay) return drawStickers(c, job); // the host's own artwork replaces the event name
  const [a, b] = M.foot, pad = W * .09, mid = (a + b) / 2;
  if (F.plate && !M.clip) { c.fillStyle = F.plate; c.beginPath(); const m = (b - a) * .14; c.rect(M.cells[0][0], a + m, W - 2 * M.cells[0][0], b - a - 2 * m); c.fill(); }
  if (F.trim && !M.clip) { c.save(); F.trim(c, W, H); c.restore(); } // garlands and the like, hanging over the top edge
  c.fillStyle = M.clip ? '#fff' : F.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (BRAND.logo) { const L = BRAND.logo, k = Math.min((W - pad * 2) / L.width, (b - a) * (text.line2 ? .44 : .6) / L.height); c.drawImage(L, W / 2 - L.width * k / 2, mid - (text.line2 ? (b - a) * .09 : 0) - L.height * k / 2, L.width * k, L.height * k); }
  else { fitText(c, text.title, W - pad * 2, (b - a) * .36); c.fillText(text.title, W / 2, mid - (text.line2 ? (b - a) * .1 : 0)); }
  if (text.line2) { let z = (b - a) * .13; do c.font = `600 ${z}px Figtree, sans-serif`; while (c.measureText(text.line2).width > W - pad * 2 && --z > 9); c.fillText(text.line2, W / 2, mid + (b - a) * .21); }
  drawStickers(c, job);
}
const stickerOf = k => k.sign || STICKERS[k.id]; // a signature is a sticker that carries its own picture
function drawStickers(c, job) {
  for (const k of job.stickers) { const S = stickerOf(k), h = k.s * S.h / S.w; c.save(); c.translate(k.x, k.y); c.rotate(k.r); c.drawImage(S.img, -k.s / 2, -h / 2, k.s, h); c.restore(); }
}

// Stand-in guests for devices without a camera: rendered in 3D, like the props. Each has three moods.
const GUESTS = [0, 1, 2].map(k => [0, 1, 2].map(m => Object.assign(new Image(), {src: `guests/${k}${m}.webp`}))), demoReady = Promise.all(GUESTS.flat().map(g => g.decode().catch(() => {})));
const demoPeople = (W, H, t) => [[.28, .45], [.72, .47], [.5, .56]].map(([x, y], k) => { const u = H * .17; return {u, x: W * x + Math.sin(t * 1.3 + k * 2) * u * .12, y: H * y + Math.abs(Math.sin(t * 2.6 + k)) * -u * .16, r: Math.sin(t * 1.7 + k) * .07, e: u * .68}; });
function drawDemo(c, W, H, t, only) {
  if (!only) { const g = c.createRadialGradient(W * .4, H * .25, 0, W * .5, H * .4, W * .75); g.addColorStop(0, '#7fb3ab'); g.addColorStop(.6, '#3f7f7c'); g.addColorStop(1, '#23504f'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  const act = Math.floor(t / 2.4) % 3;
  demoPeople(W, H, t).forEach(({x, y, r, e}, k) => {
    const g = GUESTS[k][k === 2 ? 2 : (act + k) % 3]; if (!g.complete || !g.naturalWidth) return;
    c.save(); c.translate(x, y); c.rotate(r); if (!only) { c.shadowColor = '#0a1f1f70'; c.shadowBlur = e * .5; c.shadowOffsetY = e * .12; } c.drawImage(g, -3.1 * e, -2.85 * e, 6.2 * e, 8 * e); c.restore();
  });
}
