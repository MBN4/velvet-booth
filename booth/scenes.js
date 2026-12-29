// Backdrops and props. The pictures were modelled and rendered in 3D for this booth, and load when they are first needed.
const asset = (src) => { const img = new Image(); let p; return {img, get ready() { return img.complete && img.naturalWidth > 0; }, load: () => p ||= (async () => { img.src = src; await img.decode(); })().catch(e => { p = null; throw e; })}; };

const SCENES = (() => {
  const plain = (name, a, b, mid) => { let art; return {name, plain: true, art() { if (!art) { art = document.createElement('canvas'); art.width = art.height = 900; const c = art.getContext('2d'), g = c.createRadialGradient(450, 330, 0, 450, 400, 760); g.addColorStop(0, a); g.addColorStop(.55, mid || a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, 900, 900); } return art; }}; };
  const shot = (name, file) => { const a = asset(`scenes/${file}.webp`); return {name, thumb: `scenes/${file}-s.webp`, load: a.load, art: () => a.ready ? a.img : null}; };
  return [{name: 'As it is'}, {name: 'Blur', blur: true},
    shot('Gold sequins', 'sequins'), shot('Rose wall', 'flowers'), shot('Balloon arch', 'balloons'), shot('Pink tinsel', 'tinsel'), shot('Disco balls', 'disco'), shot('Neon heart', 'neon'),
    shot('Garden wall', 'hedge'), shot('Fairy lights', 'fairy'), shot('Paper fans', 'fans'), shot('Red velvet', 'satin'), shot('Sunset sea', 'beach'), shot('Sun arches', 'arches'),
    shot('Desert dunes', 'dunes'), shot('Snowy pines', 'pines'), shot('City at night', 'city'), shot('On stage', 'stage'), shot('Portrait canvas', 'canvas'),
    plain('White', '#ffffff', '#e4e3e6'), plain('Grey', '#a5a6ac', '#3b3c42', '#7d7f86'), plain('Blush', '#ffd9d3', '#d98f92', '#f4b7b3'), plain('Black', '#2b2a2e', '#050506', '#161518')];
})();

// Props that follow faces. Sizes are in eye distances: [width, height, middle above the eyes].
const PROPS = (() => {
  const SIZE = /*sizes*/{aviator: [2.7, 1.3, -0.08], wayfarer: [2.75, 1.15, -0.05], hearts: [2.85, 1.35, -0.06], stars: [2.75, 1.4, -0.03], rounds: [2.5, 1.1, -0.06], movie: [2.65, 1.0, -0.02], cat: [2.95, 1.95, 2.25], catnose: [2.9, 0.95, -0.62], bunny: [2.95, 3.0, 2.75], crown: [3.05, 1.75, 1.78], tiara: [2.8, 1.3, 1.95], party: [2.1, 2.75, 2.5], tophat: [3.6, 2.35, 2.45], santa: [3.6, 3.3, 2.62], beard: [2.9, 2.9, -1.65], moustache: [2.4, 0.95, -0.8], bow: [2.7, 1.2, -2.75], horns: [2.95, 2.0, 2.3], halo: [3.2, 1.5, 3.0], nose: [0.8, 0.8, -0.55], cowboy: [4.3, 2.3, 2.4], blooms: [3.2, 1.45, 1.55], laurel: [3.0, 1.35, 1.68], puppy: [4.6, 2.4, 1.35], dognose: [0.85, 0.65, -0.5], antlers: [3.7, 2.5, 2.7]}/*end*/, parts = {};
  const part = f => parts[f] ||= {...asset(`props/${f}.webp`), size: SIZE[f]};
  const prop = (name, ...files) => { const on = files.map(part); return {name, on, thumb: `props/${files.join('-')}-s.webp`, load: () => Promise.all(on.map(p => p.load()))}; };
  return [{name: 'None'}, prop('Aviators', 'aviator'), prop('Black shades', 'wayfarer'), prop('Heart glasses', 'hearts'), prop('Star glasses', 'stars'), prop('Rose rounds', 'rounds'), prop('3D glasses', 'movie'),
    prop('Crown', 'crown'), prop('Tiara', 'tiara'), prop('Flower crown', 'blooms'), prop('Gold laurel', 'laurel'), prop('Party hat', 'party'), prop('Top hat', 'tophat'), prop('Cowboy hat', 'cowboy'),
    prop('Kitty', 'cat', 'catnose'), prop('Bunny', 'bunny'), prop('Puppy', 'puppy', 'dognose'), prop('Reindeer', 'antlers', 'nose'), prop('Santa', 'santa', 'beard'),
    prop('Horns', 'horns'), prop('Halo', 'halo'), prop('Moustache', 'moustache'), prop('Bow tie', 'bow'), prop('Gentleman', 'tophat', 'moustache', 'bow')];
})();
function drawProps(c, faces, id) {
  for (const f of faces || []) for (const p of PROPS[id].on || []) {
    const [w, h, up] = p.size, e = f.e; if (!p.img.complete || !p.img.naturalWidth) continue;
    c.save(); c.translate(f.x, f.y); c.rotate(f.r); c.shadowColor = '#1a060a66'; c.shadowBlur = e * .13; c.shadowOffsetY = e * .06; c.drawImage(p.img, -w * e / 2, (-up - h / 2) * e, w * e, h * e); c.restore();
  }
}

// Stickers: the same props as cut-outs, and words that look like they came off a sticker sheet
let wordSticker;
{
  const cut = n => { const p = PROPS.find(p => p.name === n), q = p.on[0]; return {name: n, w: q.size[0] * 100, h: q.size[1] * 100, img: q.img, thumb: p.thumb, load: q.load}; };
  const words = (name, fill, tilt = -.06) => { const c = document.createElement('canvas'), x = c.getContext('2d'), lines = name.split('\n'), s = {name: lines.join(' '), w: 460, h: 190, img: c, load: async () => { await document.fonts.load('96px Shrikhand').catch(() => {}); draw(); }}; c.width = 920; c.height = 380;
    const draw = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 920, 380); x.translate(460, 190); x.rotate(tilt); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; let z = 200; do x.font = `${z -= 4}px Shrikhand, Georgia, serif`; while (lines.some(l => x.measureText(l).width > 780) || z * lines.length > 290 && lines.length > 1); x.shadowColor = '#0006'; x.shadowBlur = 14; x.shadowOffsetY = 7; x.strokeStyle = '#fff'; x.lineWidth = Math.min(46, z * .34); const each = fn => lines.forEach((l, i) => fn(l, 6 + (i - (lines.length - 1) / 2) * z * .92)); each((l, y) => x.strokeText(l, 0, y)); x.shadowColor = 'transparent'; x.fillStyle = fill; each((l, y) => x.fillText(l, 0, y)); s.thumb = c.toDataURL(); }; draw(); document.fonts.load('96px Shrikhand').then(draw, () => {}); return s; };
  STICKERS.unshift(...['Aviators', 'Heart glasses', 'Star glasses', 'Crown', 'Flower crown', 'Party hat', 'Top hat', 'Cowboy hat', 'Moustache', 'Bow tie', 'Halo', 'Horns'].map(cut));
  wordSticker = words; STICKERS.push(words('Hooray!', '#d61f45'), words('Cheers', '#0d6b62', .05), words('Love this', '#c2366f'), words('Best night', '#5a2a9c', .04), words('So fancy', '#b9770c'));
}
