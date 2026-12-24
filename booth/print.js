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
const O = 'stroke="#1b0710" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const STICKERS = [
  ['Shades', 200, 80, `<path d="M8 14h184l-6 20c-3 24-16 38-40 38-22 0-34-14-37-36h-18c-3 22-15 36-37 36-24 0-37-14-40-38z" fill="#16151d" ${O}/><path d="M28 28l22 0-14 24zM124 28h22l-14 24z" fill="#fff" opacity=".5"/>`],
  ['Heart glasses', 210, 100, `<path d="M52 90C10 62 6 40 12 26c8-18 32-18 40 0 8-18 32-18 40 0 6 14 2 36-40 64zM158 90c-42-28-46-50-40-64 8-18 32-18 40 0 8-18 32-18 40 0 6 14 2 36-40 64z" fill="#ff4d6d" ${O}/><path d="M92 38q13-10 26 0" fill="none" ${O}/><path d="M24 34q4-10 14-10M130 34q4-10 14-10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`],
  ['Moustache', 200, 80, `<path d="M100 26c14-20 44-20 56 4 8 16 22 16 36 2-2 26-22 42-48 40-22-2-34-12-44-24-10 12-22 22-44 24-26 2-46-14-48-40 14 14 28 14 36-2 12-24 42-24 56-4z" fill="#3b1d10" ${O}/>`],
  ['Party hat', 150, 190, `<path d="M75 28 138 176q-63 18-126 0z" fill="#19a7a0" ${O}/><path d="M56 73l44 14M39 113l72 22M24 150l66 24" stroke="#ffd23f" stroke-width="11"/><path d="M75 4l8 14 16-2-9 14 9 14-16-2-8 14-8-14-16 2 9-14-9-14 16 2z" fill="#ff5a5f" ${O}/>`],
  ['Crown', 200, 140, `<path d="M20 126 8 36l46 36L100 12l46 60 46-36-12 90z" fill="#ffc52e" ${O}/><path d="M22 106h156" ${O}/><circle cx="100" cy="86" r="11" fill="#ff4d6d" ${O}/><circle cx="56" cy="90" r="8" fill="#19a7a0" ${O}/><circle cx="144" cy="90" r="8" fill="#19a7a0" ${O}/>`],
  ['Bow tie', 200, 110, `<path d="M90 46 20 10q-14 45 0 90l70-36zM110 46l70-36q14 45 0 90l-70-36z" fill="#d61f45" ${O}/><rect x="82" y="36" width="36" height="38" rx="10" fill="#ff5a74" ${O}/>`],
  ['Star', 160, 160, `<path d="M80 8l21 46 51 6-38 34 11 50-45-26-45 26 11-50L8 60l51-6z" fill="#ffd23f" ${O}/><path d="M62 74v8M98 74v8M62 98q18 16 36 0" fill="none" ${O}/>`],
  ['Heart', 160, 150, `<path d="M80 140C6 88 4 46 20 24 38 2 70 8 80 38 90 8 122 2 140 24c16 22 14 64-60 116z" fill="#ff4d6d" ${O}/><path d="M30 48q2-20 20-22" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`],
  ['Hooray bubble', 230, 150, `<path d="M20 10h190q12 0 12 12v70q0 12-12 12H100l-40 36 4-36H20q-12 0-12-12V22q0-12 12-12z" fill="#fff" ${O}/><text x="115" y="72" font-family="Georgia,serif" font-weight="900" font-style="italic" font-size="44" text-anchor="middle" fill="#d61f45">Hooray!</text>`],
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

// Stand-in guests for devices without a camera
const demoPeople = (W, H, t) => [[.31, .5], [.69, .5], [.5, .6]].map(([x, y], k) => { const u = H * .17; return {u, x: W * x + Math.sin(t * 1.3 + k * 2) * u * .12, y: H * y + Math.abs(Math.sin(t * 2.6 + k)) * -u * .16, r: Math.sin(t * 1.7 + k) * .07, e: u * .82}; });
function drawDemo(c, W, H, t, only) {
  if (!only) {
  c.fillStyle = '#2b7a78'; c.fillRect(0, 0, W, H); c.fillStyle = '#358f8b';
  for (let i = -2; i < 14; i++) { c.beginPath(); c.moveTo(i * W / 9, 0); c.lineTo(i * W / 9 + W / 18, 0); c.lineTo(i * W / 9 - W / 18, H); c.lineTo(i * W / 9 - W / 9, H); c.fill(); }
  }
  const spots = demoPeople(W, H, t), act = Math.floor(t / 2.4) % 3;
  [[.31, .5, '#c98556', '#1d1210', '#ffd23f', 0], [.69, .5, '#f3c6a0', '#b5431d', '#ff5a5f', 1], [.5, .6, '#7b4a2e', '#0f0b12', '#fff3dc', 2]].forEach(([x, y, skin, hair, top, k]) => {
    const {u, x: px, y: py, r} = spots[k]; c.save(); c.translate(px, py); c.rotate(r); c.scale(u, u);
    const f = (col, d) => { c.fillStyle = col; c.beginPath(); d(); c.fill(); };
    if (k === 1) f(hair, () => { c.ellipse(0, .25, 1.13, 1.35, 0, 0, 7); });
    if (k === 2) f(hair, () => { c.arc(0, -.35, 1.25, 0, 7); });
    f(top, () => { c.ellipse(0, 3.1, 1.75, 1.75, 0, 0, 7); });
    f(skin, () => { c.rect(-.32, .7, .64, .85); }); f(skin, () => { c.ellipse(0, 0, .88, 1.02, 0, 0, 7); });
    if (k !== 2) f(hair, () => { c.ellipse(0, -.62, .92, .55, k ? -.18 : .12, Math.PI, 0); });
    const wink = (Math.sin(t * 1.1 + k * 3) > .93) || (act === 2 && k === 1);
    for (const s of [-1, 1]) if (wink && (s > 0 || act !== 2)) { c.strokeStyle = '#1b0f0c'; c.lineWidth = .07; c.beginPath(); c.arc(s * .33, 0, .13, Math.PI, 0); c.stroke(); } else f('#1b0f0c', () => { c.ellipse(s * .33, -.05, .1, .13, 0, 0, 7); });
    if (act === 1 && k !== 1) f('#5a1420', () => { c.ellipse(0, .5, .22, .28, 0, 0, 7); });
    else { f('#fff', () => { c.arc(0, .32, .4, .1, Math.PI - .1); }); }
    f('#ff7a6b55', () => { c.arc(-.55, .27, .17, 0, 7); }); f('#ff7a6b55', () => { c.arc(.55, .27, .17, 0, 7); });
    if ((act + k) % 3 !== 1) { const s = k === 1 ? 1 : -1; c.strokeStyle = skin; c.lineWidth = .4; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * 1.2, 2.2); c.lineTo(s * 1.55, .7); c.stroke(); c.lineWidth = .17; c.beginPath(); c.moveTo(s * 1.5, .6); c.lineTo(s * 1.35, -.02); c.moveTo(s * 1.62, .6); c.lineTo(s * 1.8, 0); c.stroke(); }
    c.restore();
  });
}
