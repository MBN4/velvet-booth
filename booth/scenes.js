// Backdrops, painted square so any print shape can crop them.
const SCENES = (() => {
  const S = 1400, TAU = 7, r0 = s => rnd(s);
  const wash = (c, stops, x1 = 0, y1 = S) => { const g = c.createLinearGradient(0, 0, x1, y1); stops.forEach(([p, k]) => g.addColorStop(p, k)); c.fillStyle = g; c.fillRect(0, 0, S, S); };
  const glow = (c, x, y, r, k, k2 = 'transparent') => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, k); g.addColorStop(1, k2); c.fillStyle = g; c.fillRect(0, 0, S, S); };
  const dot = (c, x, y, r, k) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const poly = (c, k, pts) => { c.fillStyle = k; c.beginPath(); pts.forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); };
  const list = [
    {name: 'Studio', paint(c) { wash(c, [[0, '#e8465f'], [.72, '#ff8a6b'], [.74, '#d93a58'], [1, '#a81f45']]); glow(c, 700, 520, 780, '#ffd9a8cc', '#ffd9a800'); }},
    {name: 'Dusk beach', paint(c) {
      wash(c, [[0, '#3b2a78'], [.3, '#c4497c'], [.52, '#ff9a5a'], [.6, '#ffd37a']]); glow(c, 960, 800, 520, '#fff1b8', '#fff1b800'); dot(c, 960, 800, 105, '#fff6d6');
      const r = r0(7); c.fillStyle = '#5b3a86'; c.fillRect(0, 840, S, 260); for (let i = 0; i < 170; i++) { const y = 846 + r() * 240; c.fillStyle = r() > .4 ? '#ffb36b99' : '#8b55a099'; c.fillRect(960 + (r() - .5) * (300 + (y - 840) * 4), y, 30 + r() * 120, 3 + (y - 840) / 40); }
      c.fillStyle = '#e8b27c'; c.beginPath(); c.moveTo(0, 1110); c.quadraticCurveTo(600, 1040, S, 1120); c.lineTo(S, S); c.lineTo(0, S); c.fill();
      c.strokeStyle = '#2a1440'; c.lineCap = 'round'; [[150, 1200, 260, 380], [60, 1220, 40, 520]].forEach(([x, y, tx, ty]) => { c.lineWidth = 32; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 60, (y + ty) / 2, tx, ty); c.stroke(); c.fillStyle = '#2a1440'; for (let i = 0; i < 9; i++) { const a = -3.4 + i * .48; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * 150, ty + Math.sin(a) * 150 - 80, tx + Math.cos(a) * 270, ty + Math.sin(a) * 200 + 60); c.quadraticCurveTo(tx + Math.cos(a) * 130, ty + Math.sin(a) * 120 - 10, tx, ty); c.fill(); } }); }},
    {name: 'Moon', paint(c) {
      wash(c, [[0, '#080a24'], [1, '#232a63']]); const r = r0(19); for (let i = 0; i < 380; i++) dot(c, r() * S, r() * 1000, r() * 2.8 + .5, r() > .8 ? '#ffd9a0' : '#fff');
      dot(c, 1060, 320, 190, '#2f78c9'); c.save(); c.beginPath(); c.arc(1060, 320, 190, 0, TAU); c.clip(); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#4fae78' : '#ffffffaa'; c.beginPath(); c.ellipse(900 + r() * 320, 160 + r() * 320, 40 + r() * 60, 18 + r() * 28, r() * 3, 0, TAU); c.fill(); } dot(c, 1190, 400, 210, '#0a0c2c99'); c.restore();
      c.fillStyle = '#8e93ad'; c.beginPath(); c.moveTo(0, 960); c.quadraticCurveTo(420, 850, 760, 940); c.quadraticCurveTo(1100, 1020, S, 910); c.lineTo(S, S); c.lineTo(0, S); c.fill();
      for (let i = 0; i < 24; i++) { const y = 1010 + r() * 360, w = 25 + (y - 960) / 3.4 * r(), x = r() * S; c.fillStyle = '#646a88'; c.beginPath(); c.ellipse(x, y, w, w * .32, 0, 0, TAU); c.fill(); c.fillStyle = '#b4b8cc'; c.beginPath(); c.ellipse(x, y + w * .09, w * .9, w * .24, 0, 0, TAU); c.fill(); } }},
    {name: 'Under the sea', paint(c) {
      wash(c, [[0, '#25b7cf'], [.6, '#0a5f94'], [1, '#062f5c']]); for (let i = 0; i < 8; i++) poly(c, '#ffffff16', [[i * 190 + 40, 0], [i * 190 + 120, 0], [i * 230 - 60, S], [i * 230 - 260, S]]);
      const r = r0(5); for (let i = 0; i < 70; i++) { c.strokeStyle = '#ffffff77'; c.lineWidth = 3; c.beginPath(); c.arc(r() * S, r() * 1200, 4 + r() * 20, 0, TAU); c.stroke(); }
      for (let i = 0; i < 13; i++) { const x = r() * S, y = 130 + r() * 760, z = 26 + r() * 40, f = r() > .5 ? 1 : -1, k = ['#ffb52e', '#ff6f61', '#ffe66d'][i % 3]; c.fillStyle = k; c.beginPath(); c.ellipse(x, y, z, z * .58, 0, 0, TAU); c.fill(); poly(c, k, [[x - f * z * .8, y], [x - f * z * 1.6, y - z * .55], [x - f * z * 1.6, y + z * .55]]); dot(c, x + f * z * .5, y - z * .12, z * .11, '#10233a'); }
      for (let i = 0; i < 22; i++) { const x = i * 68, h = 130 + r() * 330; c.strokeStyle = ['#e0476b', '#17a07c', '#f08a4b'][i % 3]; c.lineWidth = 26; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, S); c.bezierCurveTo(x - 60, S - h * .4, x + 70, S - h * .7, x + (r() - .5) * 80, S - h); c.stroke(); } }},
    {name: 'Disco', paint(c) {
      wash(c, [[0, '#4a0d6b'], [1, '#b3155f']]); const cols = ['#ff4fa3', '#ffd23f', '#3fd8ff', '#8dff8a']; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; poly(c, cols[i % 4] + '38', [[700, 330], [700 + Math.cos(a) * 1700, 330 + Math.sin(a) * 1700], [700 + Math.cos(a + .24) * 1700, 330 + Math.sin(a + .24) * 1700]]); }
      c.strokeStyle = '#ddd'; c.lineWidth = 6; c.beginPath(); c.moveTo(700, 0); c.lineTo(700, 160); c.stroke(); c.save(); c.beginPath(); c.arc(700, 330, 180, 0, TAU); c.clip(); const r = r0(3); for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) { const l = 40 + r() * 55; c.fillStyle = `hsl(${270 + r() * 90} 55% ${l}%)`; c.fillRect(520 + x * 20, 150 + y * 20, 18, 18); } glow(c, 640, 260, 170, '#fff', '#fff0'); c.restore();
      for (let i = 0; i < 90; i++) { c.fillStyle = cols[i % 4] + '99'; c.beginPath(); c.ellipse(r() * S, r() * S, 7 + r() * 13, 5 + r() * 9, r() * 3, 0, TAU); c.fill(); } }},
    {name: 'Jungle', paint(c) {
      wash(c, [[0, '#cfe86a'], [.5, '#3f9d4f'], [1, '#0d4030']]); glow(c, 700, 380, 700, '#fbffc8', '#fbffc800'); const r = r0(23);
      for (let L = 0; L < 3; L++) for (let i = 0; i < 26; i++) { const side = i % 3, x = side === 0 ? r() * 330 - 60 : side === 1 ? S - r() * 330 + 60 : r() * S, y = side === 2 ? (r() > .5 ? r() * 150 : S - r() * 200) : r() * S, l = 190 + r() * 210, a = Math.atan2(700 - y, 700 - x) + (r() - .5) * 1.7; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = [['#2f8a52', '#3c9a55'], ['#1c6b45', '#25794b'], ['#0b4a36', '#125a3e']][L][i % 2]; c.beginPath(); c.moveTo(-60, 0); c.quadraticCurveTo(l * .4, -l * .36, l, 0); c.quadraticCurveTo(l * .4, l * .36, -60, 0); c.fill(); c.strokeStyle = '#ffffff30'; c.lineWidth = 5; c.beginPath(); c.moveTo(-40, 0); c.lineTo(l * .92, 0); c.stroke(); c.restore(); }
      for (let i = 0; i < 12; i++) { const x = i % 2 ? r() * 260 : S - r() * 260, y = r() * S; for (let k = 0; k < 6; k++) dot(c, x + Math.cos(k * 1.05) * 26, y + Math.sin(k * 1.05) * 26, 20, i % 3 ? '#ff5f8f' : '#ffb52e'); dot(c, x, y, 14, '#fff3b0'); } }},
    {name: 'Balloons', paint(c) {
      wash(c, [[0, '#4fb7ee'], [1, '#d9f3ff']]); const r = r0(31); for (let i = 0; i < 8; i++) { const x = r() * S, y = 200 + r() * 1100; for (let k = 0; k < 5; k++) dot(c, x + (k - 2) * 62, y - Math.abs(2 - k) * -20, 66 - Math.abs(2 - k) * 13, '#ffffffcc'); }
      const pts = Array.from({length: 26}, () => [r() * S, r() * 1200]).filter(([x, y]) => Math.hypot(x - 700, y - 800) > 330);
      pts.forEach(([x, y], i) => { const z = 62 + r() * 46, k = ['#ff4d6d', '#ffc52e', '#ff8a3d', '#8f5bd6', '#19a7a0'][i % 5]; c.strokeStyle = '#ffffffcc'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + z); c.bezierCurveTo(x - 24, y + z + 90, x + 24, y + z + 160, x, y + z + 250); c.stroke(); c.fillStyle = k; c.beginPath(); c.ellipse(x, y, z * .84, z, 0, 0, TAU); c.fill(); poly(c, k, [[x, y + z * .94], [x - 13, y + z * 1.15], [x + 13, y + z * 1.15]]); c.fillStyle = '#ffffff77'; c.beginPath(); c.ellipse(x - z * .32, y - z * .42, z * .14, z * .27, .5, 0, TAU); c.fill(); }); }},
    {name: 'City lights', paint(c) {
      wash(c, [[0, '#101a3f'], [.6, '#3d2a5e'], [1, '#1a1230']]); const r = r0(77); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 150; i++) { const x = r() * S, y = 380 + (r() + r()) * 480, z = 16 + r() * 58; dot(c, x, y, z, ['#ffb34730', '#ff5f6d2b', '#66d9ff24', '#fff0b52e'][i % 4]); c.strokeStyle = '#ffffff16'; c.lineWidth = 3; c.stroke(); } c.globalCompositeOperation = 'source-over'; }},
    {name: 'White', paint(c) { wash(c, [[0, '#f6f6f7'], [.7, '#fff'], [1, '#e9e9ec']]); glow(c, 700, 560, 900, '#fff', '#ffffff00'); }},
    {name: 'Grey', paint(c) { wash(c, [[0, '#6d6f76'], [1, '#3d3f46']]); glow(c, 700, 560, 820, '#b9bbc2', '#b9bbc200'); }},
  ];
  for (const s of list) { let art; s.art = () => { if (!art) { art = document.createElement('canvas'); art.width = art.height = S; s.paint(art.getContext('2d')); } return art; }; }
  return [{name: 'As it is'}, {name: 'Blur', blur: true}, ...list];
})();

// Props that follow faces. up: distance from the eyes in eye-widths (negative is below); w: width in eye-widths.
const svgImg = (w, h, body) => { const img = new Image(); img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 3}" height="${h * 3}" viewBox="0 0 ${w} ${h}">${body}</svg>`); return {w, h, img}; };
const PROPS = (() => {
  const st = n => STICKERS.find(s => s.name === n);
  const ears = svgImg(260, 120, `<path d="M22 112 34 8l72 52zM238 112 226 8l-72 52z" fill="#3a2f3c" ${O}/><path d="M42 82l5-46 34 26zM218 82l-5-46-34 26z" fill="#ff9db0"/>`);
  const whisk = svgImg(240, 90, `<path d="M106 26h28l-14 18z" fill="#ff7d96" ${O}/><path d="M120 44v12q-12 14-24 2M120 56q12 14 24 2M70 40 8 26M70 54H6M70 66 12 84M170 40l62-14M170 54h64M170 66l58 18" fill="none" ${O}/>`);
  let d = ''; for (let i = 0; i < 7; i++) { const x = 34 + i * 32, y = 66 - Math.sin(i / 6 * Math.PI) * 30, k = ['#fff', '#ff8fab', '#ffd23f'][i % 3]; for (let p = 0; p < 6; p++) d += `<circle cx="${x + Math.cos(p * 1.047) * 13}" cy="${y + Math.sin(p * 1.047) * 13}" r="10" fill="${k}" stroke="#1b0710" stroke-width="2.5"/>`; d += `<circle cx="${x}" cy="${y}" r="9" fill="${i % 3 === 2 ? '#d61f45' : '#ffb52e'}" stroke="#1b0710" stroke-width="2.5"/>`; }
  const daisies = svgImg(260, 100, `<path d="M20 78Q130 0 240 78" fill="none" stroke="#2f8a52" stroke-width="12"/>${d}`);
  return [{name: 'None'}, {name: 'Shades', on: [[st('Shades'), 2.45, -.08]]}, {name: 'Hearts', on: [[st('Heart glasses'), 2.6, -.1]]}, {name: 'Cat', on: [[ears, 2.9, 1.75], [whisk, 2.7, -.75]]}, {name: 'Daisies', on: [[daisies, 2.9, 1.2]]}, {name: 'Crown', on: [[st('Crown'), 2.4, 1.9]]}, {name: 'Party hat', on: [[st('Party hat'), 1.7, 2.35]]}, {name: 'Moustache', on: [[st('Moustache'), 1.5, -.8]]}, {name: 'Bow tie', on: [[st('Bow tie'), 1.8, -2.35]]}];
})();
function drawProps(c, faces, id) {
  for (const f of faces || []) for (const [s, w, up] of PROPS[id].on || []) { c.save(); c.translate(f.x, f.y); c.rotate(f.r); const W = w * f.e; c.drawImage(s.img, -W / 2, -up * f.e - W * s.h / s.w / 2, W, W * s.h / s.w); c.restore(); }
}
