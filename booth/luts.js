// LUT filters: a colour table that maps every colour to another. Six made here, plus the host's own .cube files.
const LUT_BASE = FILTERS.length; // filters past this number are LUTs
const lutOf = i => i < LUT_BASE ? i : LUTS[i - LUT_BASE] || 0; // what fx() should be given for filter i
function bakeLut(name, fn, n = 17) { // red changes fastest, then green, then blue; stored as n tiles side by side, one per blue step
  const data = new Uint8Array(n * n * n * 3); for (let b = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++) { const v = fn(r / (n - 1), g / (n - 1), b / (n - 1)), o = (g * n * n + b * n + r) * 3; for (let k = 0; k < 3; k++) data[o + k] = Math.round(Math.max(0, Math.min(1, v[k])) * 255); }
  return {name, n, data};
}
const LUTS = (() => {
  const lum = (r, g, b) => .299 * r + .587 * g + .114 * b, mix = (a, b, t) => a + (b - a) * t, S = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, sat = (c, l, k) => c.map(v => mix(l, v, k)), curve = (v, k) => mix(v, S(0, 1, v), k);
  const tint = (c, l, dark, light, k) => c.map((v, i) => v + (mix(dark[i], light[i], l) - .5) * k); // dark and light are colours around mid grey
  return [
    bakeLut('Golden hour', (r, g, b) => { const l = lum(r, g, b); return tint(sat([r, g, b], l, 1.08), l, [.55, .46, .44], [.66, .54, .3], .3).map(v => curve(v, .25)); }),
    bakeLut('Night drive', (r, g, b) => { const l = lum(r, g, b); return tint(sat([r, g, b], l, .95), l, [.3, .54, .68], [.68, .52, .36], .34).map(v => curve(v, .5)); }),
    bakeLut('Faded film', (r, g, b) => { const l = lum(r, g, b); return tint(sat([r, g, b], l, .78), l, [.48, .54, .56], [.56, .52, .42], .22).map(v => .09 + curve(v, .2) * .84); }),
    bakeLut('Rosewater', (r, g, b) => { const l = lum(r, g, b); return tint(sat([r, g, b], l, .9), l, [.6, .42, .56], [.6, .49, .52], .24).map(v => Math.max(0, v) ** .9); }),
    bakeLut('Fern', (r, g, b) => { const l = lum(r, g, b); return tint(sat([r, g, b], l, .86), l, [.42, .56, .48], [.56, .56, .4], .28).map(v => curve(v, .35)); }),
    bakeLut('Ember', (r, g, b) => { const l = lum(r, g, b), k = S(.02, .22, r - (g + b) / 2); return sat([r, g, b], l, mix(.12, 1.25, k)).map(v => curve(v, .45)); }), // only warm reds keep their colour
  ];
})();
const LUTS_MADE = LUTS.length;
function readCube(text) {
  let n = 0, one = 0, lo = [0, 0, 0], hi = [1, 1, 1]; const v = [];
  for (const raw of text.split(/\r\n|\n|\r/)) { const s = raw.trim(); if (!s || s[0] === '#') continue; const p = s.split(/\s+/);
    if (p[0] === 'LUT_3D_SIZE') n = +p[1]; else if (p[0] === 'LUT_1D_SIZE') one = +p[1]; else if (p[0] === 'DOMAIN_MIN') lo = p.slice(1, 4).map(Number); else if (p[0] === 'DOMAIN_MAX') hi = p.slice(1, 4).map(Number);
    else if (p[0] === 'LUT_3D_INPUT_RANGE') { lo = Array(3).fill(+p[1]); hi = Array(3).fill(+p[2]); } else if (/^[-+.\d]/.test(p[0])) { if (p.length < 3) throw new Error('short line'); v.push(+p[0], +p[1], +p[2]); } }
  if (n && one) throw new Error('combined'); const size = n || one, need = n ? n ** 3 * 3 : one * 3; if (!(size >= 2 && Number.isInteger(size)) || n > 129 || v.length !== need || v.some(x => !Number.isFinite(x)) || hi.some((h, i) => !(h > lo[i]))) throw new Error('not a cube file');
  const at = (x, i) => Math.max(0, Math.min(1, (x - lo[i]) / (hi[i] - lo[i]))) * (size - 1);
  if (one) return bakeLut('', (...c) => c.map((x, i) => { const p = at(x, i), a = Math.floor(p), b = Math.min(size - 1, a + 1); return v[a * 3 + i] + (v[b * 3 + i] - v[a * 3 + i]) * (p - a); }), 33);
  return bakeLut('', (...c) => { const p = c.map(at), a = p.map(Math.floor), o = [0, 0, 0]; for (let k = 0; k < 8; k++) { let w = 1; const q = a.map((x, i) => { const up = k >> i & 1, f = p[i] - x; w *= up ? f : 1 - f; return Math.min(size - 1, x + up); }); if (w) for (let i = 0; i < 3; i++) o[i] += v[(q[2] * size * size + q[1] * size + q[0]) * 3 + i] * w; } return o; }, Math.min(33, size));
}
