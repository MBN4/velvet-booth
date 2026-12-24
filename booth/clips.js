// Intro and outro clips for slow-mo and 360 videos. Each is drawn over the video's first or last frame; p runs 0 to 1.
const CLIPS = (() => {
  const TAU = Math.PI * 2, ease = (a, b, p) => { p = Math.max(0, Math.min(1, (p - a) / (b - a))); return p * p * (3 - 2 * p); }, pop = (a, b, p) => { p = Math.max(0, Math.min(1, (p - a) / (b - a))); return p === 1 ? 1 : 1 - Math.cos(p * 9) * Math.exp(-p * 5.5); };
  const words = (c, s, x, y, max, size, color) => { fitText(c, s, max, size); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, x, y); };
  const name = (c, t, x, y, W, size, color = '#fff0cf') => { const L = BRAND.logo; if (L) { const k = Math.min(W * .74 / L.width, size * 2.4 / L.height); c.drawImage(L, x - L.width * k / 2, y - L.height * k / 2, L.width * k, L.height * k); } else words(c, t.title, x, y, W * .84, size, color); };
  const under = (c, s, x, y, W, color) => { if (!s) return; let z = W * .046; do c.font = `600 ${z}px Figtree, sans-serif`; while (c.measureText(s).width > W * .84 && --z > 8); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, x, y); };
  function drape(c, W, H, open, [hi, mid, low]) {
    for (const side of [0, 1]) { const w = W / 2 * (1 - open) + 1, n = 7; c.save(); if (side) { c.translate(W, 0); c.scale(-1, 1); }
      for (let i = 0; i < n; i++) { const a = i / n * w, z = w / n + 1, g = c.createLinearGradient(a, 0, a + z, 0); g.addColorStop(0, low); g.addColorStop(.35, hi); g.addColorStop(.6, mid); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(a, 0, z, H); }
      if (w > 2) { c.save(); c.globalAlpha *= Math.min(1, open * 25); c.fillStyle = '#e9b44c'; c.fillRect(w - W * .012, 0, W * .012, H); c.restore(); const s = c.createLinearGradient(w, 0, w + W * .07, 0); s.addColorStop(0, '#0009'); s.addColorStop(1, '#0000'); c.fillStyle = s; c.fillRect(w, 0, W * .07, H); } c.restore(); }
  }
  function rays(c, W, H, turn, [hi, mid]) { c.fillStyle = hi; c.fillRect(0, 0, W, H); c.fillStyle = mid; const R = Math.hypot(W, H); for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(W / 2, H * .46); c.arc(W / 2, H * .46, R, (i / 12) * TAU + turn, (i + .5) / 12 * TAU + turn); c.fill(); } }
  const circle = (c, W, H, r) => { c.beginPath(); c.arc(W / 2, H * .46, Math.max(0, r) * Math.hypot(W, H) * .6, 0, TAU); };
  const ring = (c, W, H, r) => { circle(c, W, H, r); c.rect(0, 0, W, H); c.clip('evenodd'); }; // paints everywhere but the circle
  const grown = (c, x, y, k, fn) => { if (k <= 0) return; c.save(); c.translate(x, y); c.scale(k, k); fn(); c.restore(); };
  return {
    intro: [{name: 'None'},
      {name: 'Curtain up', len: 2600, draw(c, W, H, p, t) { drape(c, W, H, ease(.5, 1, p), t.colors); c.globalAlpha = 1 - ease(.44, .56, p); grown(c, W / 2, H * .45, .9 + .1 * pop(0, .3, p), () => name(c, t, 0, 0, W, W * .17)); under(c, t.line2, W / 2, H * .45 + W * .16, W, '#fff0cf'); c.globalAlpha = 1; }},
      {name: 'Film countdown', len: 3000, draw(c, W, H, p, t) { if (p > .985) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); return; } const q = p / .985 * 3, n = 3 - Math.floor(q), f = q % 1, y = H * .46, r = W * .34; c.fillStyle = '#efe3c8'; c.fillRect(0, 0, W, H); c.fillStyle = '#cdbd9a'; c.beginPath(); c.moveTo(W / 2, y); c.arc(W / 2, y, Math.hypot(W, H), -TAU / 4, -TAU / 4 + f * TAU); c.fill();
        c.strokeStyle = '#2a0610'; c.lineWidth = W * .008; for (const k of [1, .86]) { c.beginPath(); c.arc(W / 2, y, r * k, 0, TAU); c.stroke(); } c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.moveTo(W / 2, 0); c.lineTo(W / 2, H * .8); c.stroke(); words(c, String(n), W / 2, y + W * .02, W, W * .42, '#2a0610'); under(c, t.title, W / 2, H * .88, W, '#2a0610'); }},
      {name: 'Big title', len: 2400, draw(c, W, H, p, t) { c.save(); if (p > .76) ring(c, W, H, ease(.76, 1, p) * 1.15); rays(c, W, H, p * .7, t.colors); grown(c, W / 2, H * .45, pop(.06, .5, p), () => { c.rotate(-.05); name(c, t, 0, 0, W, W * .19); }); c.globalAlpha = ease(.28, .42, p); under(c, t.line2, W / 2, H * .45 + W * .19, W, '#fff'); c.restore(); }}],
    outro: [{name: 'None'},
      {name: 'Curtain down', len: 2800, draw(c, W, H, p, t) { drape(c, W, H, 1 - ease(0, .45, p), t.colors); c.globalAlpha = ease(.42, .56, p); words(c, t.bye, W / 2, H * .41, W * .84, W * .13, '#fff0cf'); under(c, t.title, W / 2, H * .41 + W * .14, W, '#fff0cf'); c.globalAlpha = 1; }},
      {name: 'Thank you card', len: 2800, draw(c, W, H, p, t) { c.save(); circle(c, W, H, ease(0, .24, p) * 1.15); c.clip(); rays(c, W, H, p * .7, t.colors); grown(c, W / 2, H * .36, pop(.18, .6, p), () => { c.rotate(-.05); words(c, t.bye, 0, 0, W * .84, W * .16, '#fff0cf'); }); c.globalAlpha = ease(.4, .55, p); name(c, t, W / 2, H * .56, W, W * .09, '#fff'); c.restore(); }},
      {name: 'Spotlight out', len: 1600, draw(c, W, H, p) { c.save(); ring(c, W, H, (1 - ease(0, .8, p)) * .92); c.fillStyle = '#0b0206'; c.fillRect(0, 0, W, H); c.restore(); }}],
  };
})();
const CLIP_MAX = 6000;
function loadClip(url, wait = 12000) { return new Promise((r, no) => { const v = Object.assign(document.createElement('video'), {muted: true, playsInline: true, preload: 'auto', src: url}); v.onloadeddata = () => r(v); v.onerror = () => no(new Error('clip')); setTimeout(() => no(new Error('clip timed out')), wait); v.load(); }); }
// Gets a clip ready to play: {len, start, draw, stop}
async function cueClip(k) {
  if (!k || k.draw) return k?.draw ? {len: k.len, start() {}, stop() {}, draw: k.draw} : null; const f = k.file; if (!f) return null;
  const cover = (c, W, H, s, w, h) => { const z = Math.max(W / w, H / h); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.drawImage(s, (W - w * z) / 2, (H - h * z) / 2, w * z, h * z); };
  if (f.pic) return {len: 2500, start() {}, stop() {}, draw: (c, W, H) => cover(c, W, H, f.pic, f.pic.width, f.pic.height)};
  const v = await loadClip(f.url); return {len: Math.min(CLIP_MAX, Number.isFinite(v.duration) ? v.duration * 1000 : CLIP_MAX), start() { v.play().catch(() => {}); }, stop() { v.pause(); }, draw: (c, W, H) => cover(c, W, H, v, v.videoWidth, v.videoHeight)};
}
