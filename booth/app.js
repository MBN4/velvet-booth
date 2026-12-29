{
const $ = id => document.getElementById(id), body = document.body;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const SPRING = CSS.supports('transition-timing-function', 'linear(0,1)') ? getComputedStyle(document.documentElement).getPropertyValue('--spring').trim() : 'cubic-bezier(.3,1.5,.5,1)';
const anim = (el, k, o) => el.animate(k, {fill: 'both', ...o, duration: calm ? 1 : o.duration}).finished.catch(() => {});
const COLORS = {Crimson: ['#8c1230', '#4a0a1d', '#26040f'], Midnight: ['#1d3a8f', '#0f1f52', '#060d27'], Emerald: ['#0c6b4c', '#073e2d', '#031c14'], Plum: ['#6a1f83', '#3a1049', '#1a0622'], ...Object.fromEntries(THEMES.map(t => [t.name, t.curtain]))};

/* settings */
const set = {theme: '', title: 'Say Velvet!', line2: 'Step in, strike a pose', curtain: 'Crimson', count: '3', idle: '90', link: '', pin: '', key: '0', strength: '1', length: '30', open: false, hide: [], help: true, helpText: {...HELP}, voice: false, voiceName: '', intro: 'None', outro: 'None', bye: 'Thanks for coming', spin: '8', over: 'None', tune: 'No music', survey: false, questions: [{ask: 'How was your time in the booth?', kind: 'stars', options: [], must: false}, {ask: 'What was the best part of tonight?', kind: 'choice', options: ['The music', 'The food', 'The people', 'This booth'], must: false}], terms: false, termsText: TERMS, termsSign: false, share: false, signing: true, cam: '', camName: '', mirror: 'auto', turn: '0', res: 'std', asks: 'What is your best memory of tonight?\nWhat advice would you give the hosts?\nTell us how you all met.\nWhat should happen at the next party?', sound: true};
const WORDS = {title: set.title, line2: set.line2, bye: set.bye}; // the wording before any theme or host changes it
try { Object.assign(set, JSON.parse(localStorage.getItem('booth-setup') || '{}')); } catch {}
set.helpText = {...HELP, ...set.helpText};
if (!COLORS[set.curtain]) set.curtain = 'Crimson';
const theme = () => THEMES.find(t => t.name === set.theme);
function applySettings() {
  $('title').textContent = set.title || 'Photo booth'; $('line2').textContent = set.line2;
  const c = COLORS[set.curtain], r = document.documentElement.style;
  r.setProperty('--v', c[0]); r.setProperty('--mid', c[1]); r.setProperty('--deep', c[2]); Curtain.color(c[0]);
  for (const b of $('s-curtain').children) b.setAttribute('aria-checked', b.title === set.curtain);
}
const store = () => { try { localStorage.setItem('booth-setup', JSON.stringify(set)); } catch {} applySettings(); };
$('s-curtain').setAttribute('role', 'radiogroup'); $('s-curtain').setAttribute('aria-label', 'Curtain colour');
for (const n in COLORS) { const b = document.createElement('button'); b.title = n; b.ariaLabel = n; b.setAttribute('role', 'radio'); b.style.background = COLORS[n][0]; b.onclick = () => { set.curtain = n; store(); }; $('s-curtain').append(b); }
for (const k of ['title', 'line2', 'count', 'idle', 'link', 'pin', 'key', 'strength', 'length', 'asks', 'spin', 'bye']) { $('s-' + k).value = set[k]; $('s-' + k).addEventListener('input', e => { set[k] = e.target.value.trim(); store(); }); }
$('s-open').checked = set.open; $('s-open').onchange = e => { set.open = e.target.checked; store(); };
$('s-sound').checked = set.sound; $('s-sound').onchange = e => { set.sound = e.target.checked; store(); };
applySettings();

/* sound */
let ac;
const wake = () => { try { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); } catch {} };
function tone(f, len = .12, vol = .15, type = 'sine', to = f) { if (!ac || !set.sound) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(); o.stop(t + len); }
function noise(len, vol, freq) { if (!ac || !set.sound) return; const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.5); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(ac.destination); s.start(); }

function toast(s, ms = 3200) { const e = $('toast'); if (e.showPopover) { e.popover = 'manual'; if (e.matches(':popover-open')) e.hidePopover(); e.showPopover(); } // as a popover it also shows on top of Setup
  e.textContent = s; $('toast').classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').classList.remove('on'), ms); }
const VIEWS = ['attract', 'booth', 'review', 'share', 'gallery', 'layouts', 'editor', 'survey', 'forms'];
function show(v) { body.dataset.view = v; if (v !== 'review') stopTune(); if (v !== 'share') { $('finalv').pause(); body.classList.remove('checking'); } for (const x of VIEWS) $(x).inert = x !== v; }
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());

/* picture source: camera, a chosen photo, or demo guests */
const video = document.createElement('video'); video.playsInline = true; video.muted = true;
let source = null, stream = null, still = null, facing = 'user';
const demo = document.createElement('canvas'); demo.width = 1280; demo.height = 960;
function stopCamera() { Tether.stop(); stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; }
let camNow = null; // a camera the guest switched to, for this visit only
const filmed = () => source === 'camera' || source === 'tether';
const mirrored = () => filmed() && (set.mirror === 'on' || set.mirror === 'auto' && (stream?.getVideoTracks()[0]?.getSettings().facingMode || facing) !== 'environment');
async function openCamera() {
  stopCamera();
  if (set.cam === 'usb' && !camNow) {
    try { const no = Tether.blocked(); if (no) throw new Error(no); await Tether.start(); if (!Tether.frame) throw new Error('stopped'); source = 'tether'; return; }
    catch (e) { console.warn('USB camera:', e.message); Tether.stop(); toast('The USB camera is not answering, so the booth is using another one. Check it in Setup.'); }
  }
  const big = set.res === 'max', want = camNow || (set.cam && set.cam !== 'usb' ? {id: set.cam, name: set.camName} : null); let s;
  try { s = await Cams.open(want, facing, big); }
  catch (e) { if (e.name !== 'Missing') throw e; toast(`${want.name || 'The chosen camera'} is not connected, so the booth is using another one.`); s = await Cams.open(null, facing, big); }
  stream = s; video.srcObject = s; await video.play(); source = 'camera'; s.getVideoTracks()[0].onended = () => { if (stream === s) lostCamera(); };
}
function lostCamera() { if ($('setup').open) { stopCamera(); source = null; camSay('That camera was disconnected.'); fillCams(); return; } if (body.dataset.view === 'booth' && filmed()) { toast('The camera was disconnected.'); reset(); } }
Tether.onlost = () => { if (source === 'tether' || $('setup').open) lostCamera(); };
function frameInto(cv, mirror, full) {
  let src, w, h; const c = cv.getContext('2d'), t = performance.now() / 1000;
  if (full || source === 'tether') { src = full || Tether.frame; w = src?.width; h = src?.height; }
  else if (source === 'camera') { src = video; w = video.videoWidth; h = video.videoHeight; }
  else if (source === 'still') { src = still; w = still.width; h = still.height; }
  else { drawDemo(demo.getContext('2d'), 1280, 960, t); src = demo; w = 1280; h = 960; }
  if (!w) return null;
  const turn = filmed() ? +set.turn : 0, [W, H] = turn % 180 ? [h, w] : [w, h], k = Math.max(cv.width / W, cv.height / H);
  c.setTransform(mirror ? -k : k, 0, 0, k, cv.width / 2, cv.height / 2); c.rotate(turn * Math.PI / 180); c.imageSmoothingQuality = 'high';
  c.drawImage(src, -w / 2, -h / 2, w, h); c.setTransform(1, 0, 0, 1, 0, 0);
  return {k, ox: (W - cv.width / k) / 2, oy: (H - cv.height / k) / 2, t};
}
const canvas = (w, h) => Object.assign(document.createElement('canvas'), {width: w, height: h});

/* booth */
let mode = 'photo', run = 0, busy = false, job = null;
const START = {filter: 0, scene: 0, prop: 0, glam: 0, soft: .6}, live = {...START}, smooth = makeSmooth(), fxG = makeFX();
const fx = makeFX(), fxS = makeFX(), comp = makeComp(), compJ = makeComp(), raw = canvas(10, 10), tiny = canvas(110, 110), view = $('view');
function radio(box, list, get, pick) {
  box.replaceChildren(...list.map(([v, el]) => { const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.append(...el); b.setAttribute('aria-checked', get() === v);
    b.onclick = () => { pick(v); box.sync(); tone(620, .06, .06); }; return b; }));
  box.sync = () => [...box.children].slice(0, list.length).forEach((x, i) => x.setAttribute('aria-checked', list[i][0] === get()));
}
const svg = d => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 32 36" aria-hidden="true">${d}</svg>`; return t.content.firstChild; };
const startFrame = () => { const own = FRAMES.findIndex(f => f.custom), i = own < 0 && set.theme ? FRAMES.findIndex(f => f.theme === set.theme) : own; return Math.max(0, i); }; // the host's own frame, then the theme's
const fits = x => !x.theme || x.theme === set.theme, lead = list => [...list.filter(([, , t]) => t), ...list.filter(([, , t]) => !t)]; // the theme's own things come first
const text = () => ({title: set.title || 'Photo booth', line2: set.line2});
const clipText = () => ({...text(), colors: COLORS[set.curtain], bye: set.bye || 'Thank you'});
const words = j => ({...text(), answers: guest.answers?.map(a => a.answer), sign: j.ink});
let guest = {files: []}; // this visit: terms, answers and saved files
const label = s => Object.assign(document.createElement('span'), {textContent: s});

/* the host's own layouts become choices in the booth */
let layouts = [], cell = 0;
try { layouts = JSON.parse(localStorage.getItem('booth-layouts') || '[]').filter(l => SIZES[l.size] && Array.isArray(l.items)); } catch {}
const keepLayouts = () => { try { localStorage.setItem('booth-layouts', JSON.stringify(layouts)); } catch { toast('This browser is not keeping your layouts.'); } };
const poses = [];
const poseShot = n => poses[n] ||= (() => { const c = canvas(1280, 960); drawDemo(c.getContext('2d'), 1280, 960, n * 2.75 - 1.7); return c; })();
function mini(L, h) { const c = canvas(h * L.W / L.H, h); const go = () => drawLayout(c.getContext('2d'), L, poseShot, text(), {scale: h / L.H}); go(); loadFonts(L).then(go); return c; }
function useLayouts() {
  for (const k in MODES) if (MODES[k].layout) delete MODES[k];
  for (const L of layouts) { const numbers = shotNumbers(L); if (!numbers.length) continue;
    MODES['own-' + L.id] = {name: L.name, layout: L, numbers, shots: numbers.length, W: L.W, H: L.H, cells: numbers.map(n => { const i = L.items.find(i => i.t === 'photo' && i.n === n); return [i.x - i.w / 2, i.y - i.h / 2, i.w, i.h]; })}; }
  const all = Object.keys(MODES), shown = all.filter(k => !set.hide.includes(k)), use = shown.length ? shown : all;
  if (!use.includes(mode)) mode = use[0];
  radio($('modes'), use.map(k => [k, [MODES[k].layout ? mini(MODES[k].layout, 72) : svg(MODES[k].icon), label(MODES[k].name)]]), () => mode, k => { mode = k; cell = 0; fitLive(); setGuest(); });
  $('s-modes').replaceChildren(...all.map(k => { const l = document.createElement('label'), i = document.createElement('input'); l.className = 'check'; i.type = 'checkbox'; i.checked = use.includes(k); i.onchange = () => { const off = [...$('s-modes').querySelectorAll('input')].every(x => !x.checked); if (off) { i.checked = true; toast('Leave at least one thing for guests to make.'); return; } set.hide = i.checked ? set.hide.filter(x => x !== k) : [...set.hide, k]; store(); useLayouts(); }; l.append(i, MODES[k].name); return l; }));
}
function fitLive() {
  const [, , w, h] = MODES[mode].cells[cell] || MODES[mode].cells[0], b = $('livebox').getBoundingClientRect(), k = Math.min((b.width - 16) / w, (b.height - 16) / h);
  if (k <= 0) return;
  const W = Math.round(w * k), H = Math.round(h * k), d = MODES[mode].record || MODES[mode].clip ? w / W : Math.min(2, devicePixelRatio, 1100 / Math.max(W, H));
  $('live').style.width = W + 'px'; $('live').style.height = H + 'px';
  view.width = raw.width = Math.round(W * d); view.height = raw.height = Math.round(H * d);
}
const liveSize = new ResizeObserver(fitLive); liveSize.observe($('livebox'));

/* scenes and props: st is `live` in the booth or the job in review */
const keyed = st => source === 'demo' || st?.demo ? 0 : +set.key; // demo guests come with their own cutout
const wantsMask = st => st.scene > 0 && !keyed(st), wantsFace = st => st.prop > 0;
async function getReady(st) {
  try { await Promise.all([SCENES[st.scene]?.load?.(), PROPS[st.prop]?.load?.()]); } catch { throw new Error(NOART); }
  if (source === 'demo' || st.demo) return;
  if (wantsMask(st)) await AI.loadPerson(); if (wantsFace(st)) await AI.loadFace();
}
const people = canvas(10, 10);
// src: an unfiltered frame, crop: where it came from. Finds people and faces, filling in only what st needs.
function analyse(st, src, crop, had = {}, keep = 0, mirror = false) {
  const demoShot = source === 'demo' || st.demo;
  if (wantsMask(st) && (keep || !had.mask)) {
    had.mask ||= canvas(1, 1);
    if (demoShot) {
      people.width = 1280; people.height = 960; const p = people.getContext('2d'); drawDemo(p, 1280, 960, crop.t, true); p.globalCompositeOperation = 'source-in'; p.fillStyle = '#fff'; p.fillRect(0, 0, 1280, 960);
      const m = had.mask; if (m.width !== 512) { m.width = 512; m.height = 512; } const c = m.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512); c.drawImage(people, crop.ox, crop.oy, src.width / crop.k, src.height / crop.k, 0, 0, 512, 512);
    } else AI.mask(src, had.mask, keep);
  }
  if (wantsFace(st) && (keep || !had.faces)) {
    const f = demoShot ? demoPeople(1280, 960, crop.t).map(q => ({x: (q.x - crop.ox) * crop.k, y: (q.y - crop.oy) * crop.k, e: q.e * crop.k, r: q.r})) : AI.faces(src);
    const old = had.faces; had.faces = keep && !demoShot && old?.length === f.length ? f.map((n, i) => Object.fromEntries(Object.keys(n).map(k => [k, n[k] * .6 + old[i][k] * .4]))) : f;
  }
  return had;
}
function dress(cv, st, an, c = comp) {
  if (st.glam) cv = smooth(cv, st.soft);
  let out = cv;
  if (st.scene && c && (keyed(st) || an.mask) && (!SCENES[st.scene].art || SCENES[st.scene].art())) out = c(cv, keyed(st) ? null : an.mask, SCENES[st.scene], {key: keyed(st), strength: +set.strength});
  if (st.prop && an?.faces) { const d = dress.c ||= canvas(1, 1); if (d.width !== cv.width || d.height !== cv.height) { d.width = cv.width; d.height = cv.height; } const x = d.getContext('2d'); x.drawImage(out, 0, 0); drawProps(x, an.faces, st.prop); out = d; }
  return out;
}
const lit = (cv, st) => st.glam && GLAM[st.glam].tone ? fxG(cv, GLAM[st.glam].tone) : cv;
const NOART = 'That picture could not load. Check the connection and try again.', oops = e => toast(e.message === NOART ? NOART : NOAI);
const NOAI = 'AI could not load on this device. Check the connection, or use a green screen in Setup.';
let readyFor = {scene: 0, prop: 0};
async function pickLive(kind, i) {
  live[kind] = i; if (!i) { readyFor[kind] = 0; return; }
  $('aiwait').textContent = 'Getting it ready'; const id = run;
  try { await getReady(live); if (live[kind] === i) readyFor[kind] = i; }
  catch (e) { console.error(e); if (live[kind] === i) live[kind] = readyFor[kind] = 0; $('filters').sync?.(); oops(e); }
  if (id === run) $('aiwait').textContent = '';
}

/* one picker for the booth and the review panel */
const thumb = (src, sw = src.width, sh = src.height) => { const c = canvas(110, 110), q = Math.min(sw, sh); c.getContext('2d').drawImage(src, (sw - q) / 2, (sh - q) / 2, q, q, 0, 0, 110, 110); return c; };
const thumbs = FILTERS.map(() => canvas(110, 110));
const glams = GLAM.map(() => canvas(110, 110)), glamThumbs = (m, to) => to.forEach((t, i) => { const st = {glam: i, soft: .8}; t.getContext('2d').drawImage(lit(dress(m, st), st), 0, 0); });
const pic = src => Object.assign(new Image(), {src, alt: ''});
function crossed() { const c = canvas(110, 110), x = c.getContext('2d'); x.strokeStyle = '#fff9'; x.lineWidth = 6; x.beginPath(); x.arc(55, 55, 26, 0, 7); x.moveTo(37, 73); x.lineTo(73, 37); x.stroke(); return c; }
function blurIcon() { const c = canvas(110, 110), x = c.getContext('2d'); for (const [a, b, r, k] of [[25, 30, 34, '#ffb347'], [85, 45, 38, '#ff5a74'], [45, 90, 40, '#4fb7ee']]) { const g = x.createRadialGradient(a, b, 0, a, b, r * 1.5); g.addColorStop(0, k); g.addColorStop(1, k + '00'); x.fillStyle = g; x.fillRect(0, 0, 110, 110); } return c; }
function picker(box, kind, st, pick, looks) {
  box.dataset.kind = kind; box.setAttribute('role', 'radiogroup'); const names = {look: 'Filter', glam: 'Glam', scene: 'Scene', prop: 'Props'}, key = kind === 'look' ? 'filter' : kind; box.setAttribute('aria-label', names[kind]);
  const items = kind === 'look' ? FILTERS.map((n, i) => [i, [looks[i], n]]) : kind === 'glam' ? GLAM.map((g, i) => [i, [looks[i], g.name]])
    : kind === 'scene' ? SCENES.map((s, i) => [i, [s.thumb ? pic(s.thumb) : s.art ? thumb(s.art()) : s.blur ? blurIcon() : crossed(), s.name]])
    : PROPS.map((p, i) => [i, [p.on ? pic(p.thumb) : crossed(), p.name]]);
  const mine = theme() && (kind === 'look' ? themeLook() : kind === 'scene' ? SCENES.indexOf(theme().scene) : 0); if (mine > 0) items.splice(1, 0, ...items.splice(mine, 1)); // the theme's own goes right after "none"
  const slide = document.createElement('label'), r = Object.assign(document.createElement('input'), {type: 'range', min: .15, max: 1, step: .05, id: 'soft-' + box.id}); slide.className = 'smoothing'; slide.append('Smoothing', r);
  const showSlide = () => { if (kind !== 'glam') return; r.value = st.soft; slide.hidden = !st.glam; };
  radio(box, items, () => st[key], i => { pick(key, i); showSlide(); });
  if (kind === 'glam') { r.oninput = () => { if (st === live) st.soft = +r.value; }; r.onchange = () => pick('soft', +r.value); box.append(slide); showSlide(); }
}
const themeLook = () => theme() ? LUT_BASE + LUTS_MADE : 0, fresh = () => ({...START, filter: themeLook()}); // what every guest starts with
function useLuts(own = []) { LUTS.length = LUTS_MADE; if (theme()) LUTS.push(theme().lut); LUTS.push(...own); FILTERS.length = LUT_BASE; FILTERS.push(...LUTS.map(l => l.name)); while (thumbs.length < FILTERS.length) thumbs.push(canvas(110, 110)); }
useLuts();
let deck = 'look';
function setDeck(k) { deck = k; document.querySelectorAll('#deckTabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.kind === k)); $('filters').scrollTo(0, 0); picker($('filters'), k, live, (key, i) => key === 'scene' || key === 'prop' ? pickLive(key, i) : live[key] = i, k === 'glam' ? glams : thumbs); }
document.querySelectorAll('#deckTabs button').forEach(b => b.onclick = () => setDeck(b.dataset.kind));
setDeck('look');

// the picture lights up the booth around it
const glow = $('glow').getContext('2d'); glow.fillStyle = '#26040f'; glow.fillRect(0, 0, 24, 16);
function shine() { glow.globalAlpha = calm ? 1 : .22; glow.drawImage(view, 0, 0, 24, 16); }
let film_ = null, tick = 0; const seen = {};
function loop() {
  requestAnimationFrame(loop);
  if (body.dataset.view !== 'booth' || !source) return;
  const selfie = mirrored(), mirror = selfie && !MODES[mode].record && !MODES[mode].clip, crop = frameInto(raw, mirror); if (!crop) return;
  body.classList.toggle('mirrored', selfie && !mirror); // messages are filmed the right way round and only shown mirrored
  const st = {...live, scene: readyFor.scene, prop: readyFor.prop}; tick++;
  let out = raw;
  if (st.scene || st.prop || st.glam) {
    try { if ((st.scene || st.prop) && (source === 'demo' || tick % 2 || !seen.mask)) analyse(st, raw, crop, seen, .35); out = dress(raw, st, seen); } catch (e) { console.error(e); live.glam = live.scene = live.prop = readyFor.scene = readyFor.prop = 0; $('filters').sync?.(); toast(NOAI); }
  }
  view.getContext('2d').drawImage(fx(lit(out, st), lutOf(live.filter)), 0, 0); film_?.frame(); if (tick % 5 === 0) shine();
  if (!busy && deck === 'glam' && tick % 12 === 0) { const q = Math.min(raw.width, raw.height); tiny.getContext('2d').drawImage(raw, (raw.width - q) / 2, (raw.height - q) / 2, q, q, 0, 0, 110, 110); glamThumbs(tiny, glams); }
  if (!busy && deck === 'look' && tick % 8 === 0) { const q = Math.min(out.width, out.height); tiny.getContext('2d').drawImage(out, (out.width - q) / 2, (out.height - q) / 2, q, q, 0, 0, 110, 110); thumbs.forEach((t, i) => t.getContext('2d').drawImage(fxS(tiny, lutOf(i), i > 0), 0, 0)); }
}
loop();

/* spoken and on-screen instructions */
const speak = t => { if (!t) { Voice.hush(); return Promise.resolve(false); } return Voice.say(t, set.voiceName); };
const guide = makeGuide({$, set, say: speak, poke: () => poke(), welcome: () => files.find(f => f.kind === 'host')?.url});
$('helpBtn').onclick = () => { if (!busy) guide.open(); };

async function enter() {
  if (body.classList.contains('opening')) return;
  const id = ++run; $('helpBtn').hidden = !set.help; $('flip').hidden = source !== 'camera'; body.classList.toggle('demo', source === 'demo');
  body.classList.add('opening'); show('booth'); $('attract').style.cssText = 'opacity:1;visibility:visible'; fitLive();
  noise(.9, .12, 500);
  await Curtain.part(); $('attract').style.cssText = ''; body.classList.remove('opening');
  if (id === run) { body.classList.add('parted'); poke(); if (set.help) guide.open(); if (source !== 'demo' && !keyed()) AI.loadPerson().catch(() => {}); }
}
/* terms come before the camera */
const termsPad = signPad('Sign to agree', () => { $('termsMsg').textContent = ''; }); $('termsPad').append(termsPad.el, press('Clear signature', () => termsPad.set([])));
$('start').onclick = () => {
  wake(); if ($('start').disabled) return; if (set.voice) Voice.prime(); if (!set.terms || guest.terms) return begin();
  $('termsText').textContent = cloud.on && [TERMS, ''].includes(set.termsText.trim()) ? TERMS_ONLINE : set.termsText.trim() || TERMS; $('termsPad').hidden = !set.termsSign; $('shareRow').hidden = !set.share; $('shareOk').checked = false; $('termsMsg').textContent = ''; termsPad.set([]); $('terms').showModal(); $('termsText').scrollTop = 0; $('termsText').focus();
  clearTimeout(idle); idle = setTimeout(() => $('terms').close(), Math.max(120, +set.idle) * 1000);
};
$('decline').onclick = () => $('terms').close();
$('agree').onclick = () => {
  const lines = termsPad.lines(); if (set.termsSign && lines.reduce((n, l) => n + l.length, 0) < 8) { $('termsMsg').textContent = 'Sign in the box to agree.'; return; }
  guest.terms = {at: Date.now(), text: $('termsText').textContent, sign: set.termsSign ? structuredClone(lines) : null, share: set.share ? $('shareOk').checked : null}; $('terms').close(); begin();
};
$('terms').addEventListener('close', () => clearTimeout(idle));
$('nocam').addEventListener('close', () => { if (!source) guest = {files: []}; });
async function begin() {
  $('start').disabled = true; $('startText').textContent = 'Opening camera';
  try { if (!navigator.mediaDevices?.getUserMedia) throw {name: 'none'}; await openCamera(); enter(); }
  catch (e) {
    $('nocamWhy').textContent = e.name === 'NotAllowedError' ? 'This browser did not let the booth use the camera. Allow camera access and touch start again. The Claude mobile app blocks the camera, so open this page in Safari or Chrome instead.'
      : e.name === 'NotFoundError' ? 'No camera is connected to this device.' : 'The camera could not start. Another app may be using it.';
    $('nocam').showModal();
  }
  $('start').disabled = false; $('startText').textContent = 'Touch to start';
}
$('useDemo').onclick = () => { $('nocam').close(); source = 'demo'; enter(); };
$('useFile').onclick = () => $('file').click();
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { still = await createImageBitmap(f); source = 'still'; $('nocam').close(); enter(); } catch { $('nocamWhy').textContent = 'That file could not be opened as a photo. Choose a JPEG or PNG.'; } };
$('flip').onclick = async () => {
  const now = stream?.getVideoTracks()[0]?.getSettings() || {}, all = now.facingMode ? [] : await Cams.list(), was = camNow;
  if (all.length > 1) { camNow = all[(all.findIndex(c => c.id === now.deviceId) + 1) % all.length]; try { await openCamera(); toast(camNow.name); return; } catch { camNow = was; } }
  else { facing = facing === 'user' ? 'environment' : 'user'; try { if (!now.facingMode) throw 0; await openCamera(); return; } catch { facing = facing === 'user' ? 'environment' : 'user'; } }
  toast('There is no other camera to switch to.'); try { await openCamera(); } catch { reset(); }
};
$('leave').onclick = () => reset();

const POSES = [['Big smiles', 'Now a silly one', 'Strike a pose', 'Everyone squeeze in'], ['Look right here'], ['Move! Jump! Wave!'], ['Hair flip, jump, confetti!'], ['Keep dancing as it spins']];
async function countdown(id, secs, pose) {
  const p = $('pose'); p.textContent = pose; if (set.voice) speak(pose); anim(p, [{opacity: 0, transform: 'translateY(30px)'}, {opacity: 1, transform: 'none'}], {duration: 600, easing: SPRING});
  for (let n = secs; n > 0; n--) {
    if (id !== run) return;
    const c = $('count'); c.textContent = n; tone(n === 1 ? 880 : 520, .16, .2);
    anim(c, [{transform: 'scale(2.1) rotate(9deg)', opacity: 0}, {transform: 'scale(.94) rotate(-3deg)', opacity: 1, offset: .22}, {transform: 'scale(1) rotate(-2deg)', opacity: 1, offset: .34}, {transform: 'scale(.98) rotate(-2deg)', opacity: 1, offset: .75}, {transform: 'scale(.4) rotate(-10deg)', opacity: 0}], {duration: 960, easing: 'ease-out'});
    await sleep(1000);
  }
  $('count').textContent = ''; anim(p, [{opacity: 1}, {opacity: 0}], {duration: 120});
}
function shoot(M, crops, full) { const [, , w, h] = M.cells[cell] || M.cells[0], k = M.layout ? Math.min(2, Math.max(1, 640 / Math.max(w, h))) : 1, s = canvas(Math.round(w * k), Math.round(h * k)); crops.push(frameInto(s, false, full)); return s; }
const flash = () => { noise(.12, .5, 2600); anim($('flash'), [{opacity: 1}, {opacity: 1, offset: .15}, {opacity: 0}], {duration: 650, easing: 'ease-out'}); };
// a camera on USB fires its own shutter; everything else gives the frame that is on screen
async function snap(M, crops) {
  if (source !== 'tether') { const s = shoot(M, crops); flash(); return s; }
  flash(); $('aiwait').textContent = 'Fetching the photo'; let full = null;
  try { full = await Tether.shoot(); } catch (e) { console.warn('USB camera:', e.message); if (Tether.on) toast('The camera did not send that photo, so the live picture was used.'); }
  $('aiwait').textContent = ''; const s = shoot(M, crops, full); full?.close(); return s;
}
$('shutter').onclick = async () => {
  if (busy) return; wake(); busy = true; const id = ++run, M = MODES[mode]; body.classList.add('shooting');
  if (M.record) { try { await message(id, M); } finally { busy = false; body.classList.remove('shooting'); $('aiwait').textContent = ''; $('count').textContent = ''; $('rec').hidden = true; } return; }
  if (M.clip) { try { const j = await spin(id, M); if (j && id === run) { job = j; await survey(); if (id === run) await develop(id); } } catch (e) { console.error(e); toast('The video could not be made. Try once more.'); if (id === run) show('booth'); } finally { busy = false; body.classList.remove('shooting'); $('aiwait').textContent = ''; $('count').textContent = ''; $('rec').hidden = true; } return; }
  const shots = [], crops = [], asks_ = POSES[M.slow ? 3 : M.burst ? 2 : M.shots > 1 ? 0 : 1];
  $('tray').replaceChildren();
  try {
    for (let i = 0; i < M.shots; i++) {
      if (M.layout) { cell = i; fitLive(); }
      await countdown(id, i ? Math.min(3, +set.count) : +set.count, asks_[i % asks_.length]); if (id !== run) return;
      if (M.burst) { $('pose').textContent = 'Keep moving'; anim($('pose'), [{opacity: 1}, {opacity: 1}], {duration: 1}); const t0 = performance.now(), gap = M.gap || 90; for (let b = 0; b < M.burst; b++) { shots.push(shoot(M, crops)); if (!(b % (M.slow ? 6 : 1))) tone(300 + b * (M.slow ? 12 : 45), .05, .06); await sleep(Math.max(0, t0 + (b + 1) * gap - performance.now())); if (id !== run) return; } }
      else { shots.push(await snap(M, crops)); if (id !== run) return; }
      if (M.burst) flash();
      if (M.shots > 1) {
        const t = canvas(220, 220 * shots[i].height / shots[i].width); t.getContext('2d').drawImage(view, 0, 0, t.width, t.height);
        $('tray').append(t); const a = $('live').getBoundingClientRect(), b = t.getBoundingClientRect();
        anim(t, [{transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px,${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${a.width / b.width})`}, {transform: 'none'}], {duration: 800, easing: SPRING});
        await sleep(850);
      } else await sleep(450);
      if (id !== run) return;
    }
    if (M.burst && !M.slow) { shots.push(...shots.slice(1, -1).reverse()); crops.push(...crops.slice(1, -1).reverse()); }
    job = {mode, raw: shots, crops, an: [], demo: source === 'demo', ...extras(M), filter: live.filter, glam: live.glam, soft: live.soft, scene: readyFor.scene, prop: readyFor.prop, frame: startFrame(), stickers: []};
    if (shots.length > 4) $('aiwait').textContent = 'Developing';
    await applyLook(job); $('aiwait').textContent = ''; if (id !== run) return; await survey(); if (id === run) await develop(id);
  } finally { busy = false; if (cell) { cell = 0; fitLive(); } $('aiwait').textContent = ''; body.classList.remove('shooting'); $('tray').replaceChildren(); $('count').textContent = ''; $('pose').style.opacity = ''; $('pose').getAnimations().forEach(a => a.cancel()); }
};

/* 360 video: film one turn, then replay it with speed, overlay and music */
const extras = M => ({over: M.loop ? Math.max(0, OVERLAYS.findIndex(o => o.name === set.over)) : 0, tune: M.slow || M.clip ? Math.max(0, TUNES.findIndex(o => o.name === set.tune)) : 0, speed: 0});
async function spin(id, M) {
  const type = videoType(); if (!type) { toast('This browser cannot record video. Use Safari or Chrome.'); return null; }
  await countdown(id, +set.count, POSES[4][0]); if (id !== run) return null;
  const out = view.captureStream(30), rec = new MediaRecorder(out, {mimeType: type, videoBitsPerSecond: 1e7}), parts = [], max = +set.spin || 8, t0 = performance.now(); let t1 = 0;
  $('rec').hidden = false; $('level').parentElement.style.visibility = 'hidden'; tone(880, .3, .2);
  const blob = await new Promise((done, no) => {
    const end = () => { if (rec.state !== 'inactive') { t1 = performance.now(); rec.stop(); } };
    rec.ondataavailable = e => e.data.size && parts.push(e.data); rec.onerror = no; rec.onstop = () => done(new Blob(parts, {type: type.split(';')[0]}));
    film_ = {end, timer: setTimeout(end, max * 1000), frame() { $('left').textContent = `0:${String(Math.max(0, Math.ceil(max - (performance.now() - t0) / 1000))).padStart(2, '0')}`; }}; film_.frame(); $('stop').onclick = () => { if (performance.now() - t0 > 2000) end(); }; rec.start();
  }).finally(() => { clearTimeout(film_?.timer); film_ = null; out.getTracks().forEach(t => t.stop()); });
  if (id !== run) return null; if (!blob.size) throw new Error('empty recording');
  $('rec').hidden = true; $('aiwait').textContent = 'Developing';
  const v = Object.assign(document.createElement('video'), {muted: true, playsInline: true, src: URL.createObjectURL(blob)});
  await new Promise((r, no) => { v.onloadeddata = r; v.onerror = () => no(new Error('playback')); setTimeout(() => no(new Error('playback timed out')), 15000); });
  $('aiwait').textContent = '';
  return {mode: 'spin', raw: [], crops: [], an: [], fil: [v], clip: {v, len: Number.isFinite(v.duration) && v.duration > 1 ? v.duration * 1000 : t1 - t0, start: 0}, demo: source === 'demo', frame: 0, stickers: [], filter: 0, scene: 0, prop: 0, glam: 0, ...extras(M)};
}
const passOf = j => { const M = MODES[j.mode]; return M.clip ? lengthAt(j.speed, j.clip.len) : M.slow || M.loop * (j.fil?.length || 1); }; // how long one loop lasts
async function cueSpin(j) { const {v} = j.clip; v.pause(); if (v.currentTime > .01) await new Promise(r => { v.onseeked = r; v.currentTime = 0; setTimeout(r, 1500); }); }
async function rewind(j) { await cueSpin(j); const {v} = j.clip; v.playbackRate = rateAt(j.speed, 0); j.clip.start = performance.now(); await v.play().catch(() => {}); }
// keeps the clip at the right speed; true once it has reached the end
function drive(j) { const {v, len} = j.clip, f = v.currentTime * 1000 / len, r = rateAt(j.speed, f); if (v.playbackRate !== r) v.playbackRate = r; return v.ended || f >= .995; }

/* music */
let song = null, songPick = 0;
async function startTune(i, outs) { // outs: where the sound goes besides the speakers
  stopTune(); const t = TUNES[i], me = ++songPick; if (!ac || !t?.make) return null;
  const buf = await t.make(ac.sampleRate); if (me !== songPick) return null; await ac.resume();
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.loop = true; g.gain.value = .8; s.connect(g); g.connect(ac.destination); if (outs) g.connect(outs); s.start(); return song = {s, g};
}
function stopTune() { songPick++; if (song) { try { song.s.stop(); } catch {} song.g.disconnect(); song = null; } }
const hear = i => startTune(i).catch(e => { console.error(e); toast('That music could not be played.'); });

/* the survey, once per visit */
let asking = null;
async function survey() {
  const qs = set.questions.filter(q => q.ask && (!/choice|many/.test(q.kind) || q.options.length)); if (!set.survey || !qs.length || guest.answers) return;
  const was = busy; busy = false; asking = askSurvey($('survey'), qs, () => tone(620, .06, .06)); show('survey'); poke();
  const got = await asking.done; asking = null; busy = was; if (!got) return;
  guest.answers = set.questions.map(q => { const i = qs.indexOf(q); return {ask: q.ask, kind: q.kind, answer: i < 0 ? '' : got[i]}; });
}
/* answers and agreements are only stored once a guest keeps something */
let visits = [];
function logVisit(it) {
  if (!guest.terms && !guest.answers) return; guest.files.push(fileName(it)); guest.id ||= Date.now();
  const r = {id: guest.id, terms: guest.terms || null, answers: (guest.answers || []).filter(a => a.ask), files: guest.files}, i = visits.findIndex(v => v.id === r.id); i < 0 ? visits.unshift(r) : visits[i] = r;
  const no = () => toast('This browser is not keeping answers. Save the spreadsheet before you close the page.'); try { const t = db.transaction('visits', 'readwrite'); t.objectStore('visits').put(r); t.onerror = no; } catch { no(); }
}

/* video messages */
let mic = null, asked = 0, pending = null;
const stopMic = () => { mic?.getTracks().forEach(t => t.stop()); mic = null; };
const asks = () => (set.asks || '').split('\n').map(s => s.trim()).filter(Boolean);
function setGuest() {
  const on = mode === 'guest', q = asks(); $('ask').hidden = !on || !q.length; $('another').hidden = q.length < 2; $('question').textContent = q[asked % (q.length || 1)] || ''; $('shutter').ariaLabel = on ? 'Start recording' : 'Start countdown';
  if (!on) stopMic(); else if (filmed() && !mic) getMic();
}
$('another').onclick = () => { asked++; setGuest(); anim($('question'), [{opacity: 0, transform: 'translateY(-16px)'}, {opacity: 1, transform: 'none'}], {duration: 500, easing: SPRING}); };
let micAsk = null;
const getMic = () => micAsk ||= (async () => {
  try { const m = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}}); if (mode === 'guest' && source) mic = m; else m.getTracks().forEach(t => t.stop()); }
  catch { toast('No microphone here, so messages will have no sound.'); }
  micAsk = null;
})();
const videoType = () => window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
async function message(id, M) {
  const type = videoType(); if (!type) { toast('This browser cannot record video. Use Safari or Chrome.'); return; }
  if (filmed() && !mic) { $('aiwait').textContent = 'Starting the microphone'; await getMic(); $('aiwait').textContent = ''; if (id !== run) return; }
  await document.fonts.load('40px Shrikhand').catch(() => {});
  await countdown(id, 3, 'Get ready'); Voice.hush(); if (id !== run) return;
  const c = canvas(M.W, M.H), x = c.getContext('2d'), [cx, cy, cw, ch] = M.cells[0], frame = startFrame();
  drawPrint(x, {mode: 'guest', frame, stickers: [], fil: [view]}, text());
  const poster = canvas(360, 520), out = c.captureStream(30); mic?.getAudioTracks().forEach(t => out.addTrack(t.clone()));
  const rec = new MediaRecorder(out, {mimeType: type, videoBitsPerSecond: 4e6, audioBitsPerSecond: 128e3}), parts = [];
  let meter = null, data; if (mic && ac) try { meter = ac.createAnalyser(); meter.fftSize = 512; data = new Uint8Array(512); meter.src = ac.createMediaStreamSource(mic); meter.src.connect(meter); } catch { meter = null; }
  const max = +set.length || 30, t0 = performance.now(); let level = 0, posed = false;
  $('rec').hidden = false; $('level').parentElement.style.visibility = meter ? '' : 'hidden';
  const blob = await new Promise((done, no) => {
    const end = () => { if (rec.state !== 'inactive') rec.stop(); };
    rec.ondataavailable = e => e.data.size && parts.push(e.data); rec.onerror = no; rec.onstop = () => done(new Blob(parts, {type: type.split(';')[0]}));
    film_ = {frame() {
      x.drawImage(view, cx, cy, cw, ch); const s = (performance.now() - t0) / 1000;
      if (!posed && s > .8) { posed = true; poster.getContext('2d').drawImage(c, 0, 0, 360, 520); }
      if (meter) { meter.getByteTimeDomainData(data); let m = 0; for (const v of data) m = Math.max(m, Math.abs(v - 128)); level = Math.max(m / 70, level * .85); $('level').style.transform = `scaleX(${Math.min(1, level)})`; }
      const l = Math.max(0, Math.ceil(max - s)); $('left').textContent = `${l / 60 | 0}:${String(l % 60).padStart(2, '0')}`;
    }};
    film_.end = end; film_.timer = setTimeout(end, max * 1000); film_.frame(); $('stop').onclick = () => { if (performance.now() - t0 > 1000) end(); }; rec.start(1000);
  }).finally(() => { clearTimeout(film_?.timer); film_ = null; meter?.src.disconnect(); out.getTracks().forEach(t => t.stop()); });
  if (id !== run) return; if (!posed) poster.getContext('2d').drawImage(c, 0, 0, 360, 520);
  if (!blob.size) { toast('Nothing was recorded. Try once more.'); return; }
  pending = {id: Date.now(), kind: 'message', blob, poster: await new Promise(r => poster.toBlob(r, 'image/jpeg', .85))};
  if (id !== run) return; $('who').value = ''; openShare(pending, true); body.classList.add('checking'); $('shareTitle').textContent = "How's that?"; stopMic();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) film_?.end(); });
$('again').onclick = () => { forget(pending); pending = null; show('booth'); setGuest(); poke(); };
$('keepMsg').onclick = async () => { const it = pending; if (!it) return; pending = null; it.name = $('who').value.trim(); cloud.tag(it); prints.unshift(it); keep(it); cloud.send(); showLink(it, true); const id = run; await survey(); logVisit(it); if (id !== run) return; if (body.dataset.view !== 'share') { openShare(it, true); $('finalv').pause(); } body.classList.remove('checking'); $('shareTitle').textContent = it.name ? `Thank you, ${it.name}` : 'Thank you'; $('done').focus(); };
$('finalv').addEventListener('timeupdate', () => { if (!$('finalv').paused && current?.kind === 'message') poke(); });

/* review */
const sheet = $('sheet'); let sel = -1, tab = 'stickers', devStart = 0, need = true;
// Rebuilds every frame of the print. Newest call wins.
async function applyLook(j) {
  if (j.clip) return;
  const id = j.pass = (j.pass || 0) + 1, fil = [];
  await getReady(j);
  for (let i = 0; i < j.raw.length; i++) {
    const r = j.raw[i], twin = j.raw.indexOf(r); if (twin < i) { fil.push(fil[twin]); continue; }
    j.an[i] = analyse(j, r, j.crops[i], j.an[i]);
    const c = canvas(r.width, r.height); c.getContext('2d').drawImage(fx(lit(dress(r, j, j.an[i], compJ), j), lutOf(j.filter)), 0, 0); fil.push(c);
    if (i % 4 === 3) { await sleep(0); if (j.pass !== id) return; }
  }
  j.fil = fil; need = true;
}
async function pickJob(key, i) {
  const j = job, was = j[key]; j[key] = i; const t = setTimeout(() => { $('working').textContent = 'Developing'; }, 120);
  try { await applyLook(j); } catch (e) { console.error(e); j[key] = was; $('options').firstChild.sync?.(); oops(e); }
  clearTimeout(t); $('working').textContent = '';
}
function fitSheet() {
  if (!job) return; const M = MODES[job.mode], b = $('printclip').getBoundingClientRect(), k = Math.min((b.width - 28) / M.W, (b.height - 16) / M.H); if (k <= 0) return;
  $('print').style.width = M.W * k + 'px'; $('print').style.height = M.H * k + 'px';
  job.scale = Math.min(M.clip ? 1 : M.loop ? 1.5 : 1, k * Math.min(2, devicePixelRatio)); sheet.width = M.W * job.scale; sheet.height = M.H * job.scale; need = true; placeSel();
}
const sheetSize = new ResizeObserver(fitSheet); sheetSize.observe($('printclip'));
const DEV = 1900, STAG = 420;
let lastN = -1, lastPaint = 0;
function paint(now) {
  requestAnimationFrame(paint);
  if (body.dataset.view !== 'review' || !job?.fil) return;
  const M = MODES[job.mode], el = now - devStart, developing = el < DEV + 1200 + STAG * M.cells.length, n = frameAt(M, job.fil.length, now);
  const over = job.over || job.clip; if (over && !developing && now - lastPaint < 30) return; if (!need && !developing && !over && n === lastN) return; lastPaint = now;
  if (job.clip && !job.clip.busy && !busy && drive(job) && !job.clip.turning) { const j = job; j.clip.turning = true; rewind(j).then(() => { j.clip.turning = false; }); }
  need = false; lastN = n;
  const dev = i => { const x = Math.max(0, Math.min(1, (el - 900 - i * STAG) / DEV)); return calm ? 1 : x * x * (3 - 2 * x); };
  drawPrint(sheet.getContext('2d'), job, words(job), {scale: job.scale, n, dev, t: job.clip ? now - job.clip.start : now, T: passOf(job)});
}
requestAnimationFrame(paint);
async function develop(id) {
  await Promise.all([document.fonts.load('40px Shrikhand'), document.fonts.load('600 20px Figtree'), ...(MODES[mode].layout ? [loadFonts(MODES[mode].layout)] : [])]).catch(() => {});
  if (id !== run) return;
  sel = -1; body.classList.add('printing'); show('review'); fitSheet(); setTab('stickers'); document.querySelector('[data-tab=frame]').hidden = !!MODES[mode].layout; document.querySelector('[data-tab=sign]').hidden = !set.signing;
  { const M = MODES[mode], hide = {over: !M.loop, tune: !M.slow && !M.clip, speed: !M.clip, look: M.clip, scene: M.clip, prop: M.clip, glam: M.clip}; for (const k in hide) document.querySelector(`#panel [data-tab=${k}]`).hidden = !!hide[k]; if (M.clip) document.querySelector('#panel [data-tab=frame]').hidden = true; if (M.loop) setTab('over'); if (job.clip) rewind(job); if (job.tune) hear(job.tune); }

  devStart = performance.now(); noise(1.5, .16, 240); tone(70, 1.4, .1, 'sawtooth', 95);
  const h = $('printclip').clientHeight;
  $('print').getAnimations().forEach(a => a.cancel());
  await anim($('print'), [{transform: `translateY(${-h}px)`, easing: 'ease-out'}, {transform: `translateY(${-h * .68}px)`, offset: .25, easing: 'ease-in-out'}, {transform: `translateY(${-h * .36}px)`, offset: .52, easing: 'ease-in-out'}, {transform: 'translateY(0)', offset: .84, easing: 'ease-out'}, {transform: 'translateY(-8px) rotate(.4deg)', offset: .92, easing: 'ease-in'}, {transform: 'none'}], {duration: 1700});
  $('print').getAnimations().forEach(a => a.cancel());
  await sleep(calm ? 0 : 900 + STAG * (MODES[mode].cells.length - 1));
  if (id !== run) return;
  body.classList.remove('printing'); tone(660, .15, .12); setTimeout(() => tone(990, .3, .12), 110); poke();
}
document.querySelectorAll('#panel .tabs button').forEach(b => b.onclick = () => setTab(b.dataset.tab));
function setTab(t) {
  tab = t; document.querySelectorAll('#panel .tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  const box = document.createElement('div'); $('options').replaceChildren(box);
  if (t === 'stickers') {
    box.className = 'looks three stick';
    lead(STICKERS.map((s, i) => [s, i, s.theme])).filter(([s]) => fits(s)).forEach(([s, i]) => { const b = document.createElement('button'); b.ariaLabel = 'Add ' + s.name.toLowerCase(); b.append(pic(s.thumb || s.img.src)); b.onclick = async () => { const j = job; try { await s.load?.(); } catch { return toast(NOART); } if (job === j) addSticker(i); }; box.append(b); });
  } else if (t === 'over') {
    box.className = 'looks three'; const back = job.clip ? null : thumb(job.fil[0]);
    radio(box, OVERLAYS.map((o, i) => { const c = canvas(110, 110), x = c.getContext('2d'); if (back) x.drawImage(back, 0, 0); else { x.fillStyle = '#3d1a4a'; x.fillRect(0, 0, 110, 110); } if (o.draw) { x.save(); x.scale(.4, .4); o.draw(x, 275, 275, 900, 4000); x.restore(); } return [i, [o.draw ? c : crossed(), o.name]]; }), () => job.over, i => { job.over = i; need = true; }); box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', 'Overlay');
  } else if (t === 'tune') { box.className = 'tunes'; radio(box, TUNES.map((o, i) => [i, [o.name]]), () => job.tune, i => { job.tune = i; i ? hear(i) : stopTune(); }); box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', 'Music');
  } else if (t === 'speed') { box.className = 'tunes'; radio(box, SPEEDS.map((o, i) => [i, [o.name]]), () => job.speed, i => { job.speed = i; rewind(job); }); box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', 'Speed');
  } else if (t === 'sign') signTab(box);
  else if (t !== 'frame') {
    box.className = 'looks three'; const m = thumb(job.raw[0]), g = GLAM.map(() => canvas(110, 110)); if (t === 'glam') { box.className = 'looks three'; glamThumbs(m, g); } box.id = 'opts';
    picker(box, t, job, pickJob, t === 'glam' ? g : t === 'look' ? FILTERS.map((n, i) => { const c = canvas(110, 110); c.getContext('2d').drawImage(fxS(m, lutOf(i)), 0, 0); return c; }) : []);
  } else {
    box.className = 'looks three'; box.setAttribute('role', 'radiogroup');
    radio(box, lead(FRAMES.map((f, i) => [f, i, f.theme])).filter(([f]) => fits(f)).map(([f, i]) => { const c = canvas(150, 150), x = c.getContext('2d'); x.scale(.5, .5); f.bg(x, 300, 300); x.drawImage(job.fil[0], 0, 0, job.fil[0].width, Math.min(job.fil[0].width, job.fil[0].height), 36, 36, 228, 228); return [i, [c, f.name]]; }), () => job.frame, i => { job.frame = i; need = true; });
  }
}
function signTab(box) {
  box.className = 'signtab'; const slots = MODES[job.mode].layout?.items.some(i => i.t === 'sign'), pad = signPad('Sign your print'), inks = make('div', {className: 'inks'}); if (job.ink) pad.set(job.ink);
  let ink = job.inkColor || '#1b0710';
  const put = () => {
    const lines = structuredClone(pad.lines()); if (!lines.length) return toast('Sign in the box first.'); job.ink = lines; job.inkColor = ink; need = true; tone(500, .1, .12, 'triangle', 900); if (slots) return;
    const [, , w, h] = signBounds(lines), c = canvas(900, Math.max(60, Math.round(900 * h / w))), x = c.getContext('2d'); x.translate(450, c.height / 2); drawSign(x, lines, 890, c.height - 6, ink);
    const M = MODES[job.mode], [cx, cy, cw, ch] = M.cells.at(-1), at = job.stickers.findIndex(k => k.sign), old = job.stickers[at], S = {w: c.width, h: c.height, img: c}; let s = old?.s || cw * .5; if (s * c.height / 900 > ch * .4) s = ch * .4 * 900 / c.height;
    const k = {sign: S, s, x: old?.x ?? cx + cw * .5, y: old?.y ?? cy + ch * .82, r: old?.r ?? -.05}; if (at < 0) job.stickers.push(k); else job.stickers[at] = k; sel = job.stickers.indexOf(k); placeSel();
  };
  if (!slots) for (const [n, v] of [['Black', '#1b0710'], ['White', '#ffffff'], ['Pink', '#ff4d8d'], ['Gold', '#ffc52e'], ['Blue', '#1f6fe0']]) { const b = press('', () => { ink = v; [...inks.children].forEach(z => z.setAttribute('aria-checked', z === b)); if (job.stickers.some(q => q.sign) && pad.lines().length) put(); }, 'ink'); b.style.background = v; b.ariaLabel = n + ' ink'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', v === ink); inks.append(b); }
  inks.setAttribute('role', 'radiogroup'); inks.setAttribute('aria-label', 'Ink');
  box.append(pad.el, ...(slots ? [] : [inks]), make('div', {className: 'row'}, press('Clear', () => { pad.set([]); job.ink = null; const i = job.stickers.findIndex(k => k.sign); if (i >= 0) job.stickers.splice(i, 1); sel = -1; placeSel(); need = true; }), press('Put it on the print', put, 'main')));
}
function addSticker(id) {
  const M = MODES[job.mode], [x, y, w0, h] = M.cells[job.stickers.length % M.cells.length], w = Math.min(w0, M.W * .8), k = {id, x: x + w * (.5 + (Math.random() - .5) * .3), y: y + h * (.35 + Math.random() * .25), s: w * .4, r: (Math.random() - .5) * .3};
  job.stickers.push(k); sel = job.stickers.length - 1; tone(500, .1, .12, 'triangle', 900);
  const full = k.s, t0 = performance.now();
  (function grow(now) { const p = Math.min(1, Math.max(0, now - t0) / 420); k.s = calm || p === 1 ? full : full * (1 - Math.pow(2, -9 * p) * Math.cos(p * 11)) || 1; if (k.s < 1) k.s = 1; need = true; placeSel(); if (p < 1 && !calm) requestAnimationFrame(grow); })(t0);
}
function placeSel() {
  const k = job?.stickers[sel], el = $('sel'); el.hidden = !k; if (!k) return;
  const M = MODES[job.mode], S = stickerOf(k), f = $('print').clientWidth / M.W;
  el.style.cssText = `left:${k.x * f}px;top:${k.y * f}px;width:${k.s * f + 12}px;height:${k.s * S.h / S.w * f + 12}px;rotate:${k.r}rad`; need = true;
}
const toPrint = e => { const r = sheet.getBoundingClientRect(), f = MODES[job.mode].W / r.width; return [(e.clientX - r.x) * f, (e.clientY - r.y) * f]; };
const hit = (x, y) => { for (let i = job.stickers.length - 1; i >= 0; i--) { const k = job.stickers[i], S = stickerOf(k), dx = x - k.x, dy = y - k.y, a = dx * Math.cos(k.r) + dy * Math.sin(k.r), b = dy * Math.cos(k.r) - dx * Math.sin(k.r); if (Math.abs(a) < k.s / 2 && Math.abs(b) < k.s * S.h / S.w / 2) return i; } return -1; };
const fingers = new Map(); let grip = null;
function regrip() { const k = job.stickers[sel], p = [...fingers.values()]; if (!k || !p.length) { grip = null; return; } grip = {x: k.x, y: k.y, s: k.s, r: k.r, p: p.map(q => [...q])}; }
$('print').addEventListener('pointerdown', e => {
  if (!job || body.classList.contains('printing') || e.target.closest('#selX')) return;
  const p = toPrint(e), turn = !!e.target.closest('#selR');
  if (!turn && fingers.size === 0) { const h = hit(...p); if (h >= 0) sel = h; else if (!e.target.closest('#sel')) sel = -1; placeSel(); }
  if (sel < 0) return; e.preventDefault(); $('print').setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, p); regrip(); if (grip) grip.turn = turn;
});
$('print').addEventListener('pointermove', e => {
  if (!fingers.has(e.pointerId) || !grip) return; fingers.set(e.pointerId, toPrint(e));
  const k = job.stickers[sel], M = MODES[job.mode], p = [...fingers.values()], [a, b] = grip.p; if (!k) return;
  const cl = s => Math.max(M.W * .08, Math.min(M.W * 1.1, s));
  if (grip.turn || (b && p[1])) {
    const c0 = grip.turn ? [grip.x, grip.y] : a, c1 = grip.turn ? c0 : p[0], q0 = grip.turn ? a : b, q1 = grip.turn ? p[0] : p[1];
    const v = [q0[0] - c0[0], q0[1] - c0[1]], w = [q1[0] - c1[0], q1[1] - c1[1]];
    k.s = cl(grip.s * Math.hypot(...w) / Math.max(1, Math.hypot(...v))); k.r = grip.r + Math.atan2(w[1], w[0]) - Math.atan2(v[1], v[0]);
    if (!grip.turn) { k.x = grip.x + (p[0][0] + p[1][0] - a[0] - b[0]) / 2; k.y = grip.y + (p[0][1] + p[1][1] - a[1] - b[1]) / 2; }
  } else { k.x = grip.x + p[0][0] - a[0]; k.y = grip.y + p[0][1] - a[1]; }
  k.x = Math.max(0, Math.min(M.W, k.x)); k.y = Math.max(0, Math.min(M.H, k.y)); placeSel();
});
for (const t of ['pointerup', 'pointercancel']) $('print').addEventListener(t, e => { if (fingers.delete(e.pointerId)) regrip(); });
const removeSel = () => { job.stickers.splice(sel, 1); sel = -1; placeSel(); tone(500, .1, .1, 'triangle', 250); };
$('selX').onclick = removeSel;
$('sel').addEventListener('keydown', e => {
  const k = job.stickers[sel], d = MODES[job.mode].W * .02, m = {ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d]}[e.key];
  if (m) { k.x += m[0]; k.y += m[1]; } else if (e.key === '+' || e.key === '=') k.s *= 1.08; else if (e.key === '-') k.s /= 1.08; else if (e.key === 'Delete' || e.key === 'Backspace') return removeSel(); else return;
  e.preventDefault(); placeSel();
});
const dropJob = () => { if (job?.clip) { job.clip.v.pause(); URL.revokeObjectURL(job.clip.v.src); } job = null; };
$('retake').onclick = () => { run++; dropJob(); show('booth'); };

// Records one pass of the slow-mo in real time, as MP4 where the browser can.
async function film(j, M, c, x) {
  const type = window.MediaRecorder && c.captureStream && [...(j.tune ? ['video/mp4;codecs=avc1.42E01F,mp4a.40.2'] : ['video/mp4;codecs=avc1.42E01F']), 'video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  if (!type) return null;
  const T = passOf(j), passes = M.slow && j.tune ? 2 : 1, total = T * passes, dest = j.tune && ac ? ac.createMediaStreamDestination() : null; // slow-mo runs twice when there is music, so the tune has time to land
  if (j.clip) { j.clip.busy = true; j.clip.v.pause(); }
  const draw = t => drawPrint(x, j, words(j), {n: frameAt(M, j.fil.length, t), t, T});
  if (j.clip) await cueSpin(j);
  const own = async k => { const f = CLIPS[k].find(o => o.name === set[k]); try { return await cueClip(f); } catch (e) { console.error(e); toast(`Your ${k} could not be played, so it was left out.`); return null; } }, pre = await own('intro'), post = await own('outro'), said = clipText();
  const cap = (k, t, p) => { draw(t); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); k.draw(x, M.W, M.H, Math.min(1, p), said); x.restore(); };
  pre ? cap(pre, 0, 0) : draw(0); const s = c.captureStream(30); let tune = null; if (dest) dest.stream.getAudioTracks().forEach(t => s.addTrack(t));
  const r = new MediaRecorder(s, {mimeType: type, videoBitsPerSecond: 7e6, audioBitsPerSecond: 160e3}), parts = [];
  try {
    if (j.tune) tune = await startTune(j.tune, dest);
    return await new Promise((done, no) => {
      let t0; r.ondataavailable = e => e.data.size && parts.push(e.data); r.onerror = no; r.onstop = () => done(new Blob(parts, {type: type.split(';')[0]}));
      let part = pre ? 0 : 1, at = 0; // 0 intro, 1 the video, 2 outro
      const fade = ms => { if (!tune) return; const t = ac.currentTime, e = t + ms / 1000; tune.g.gain.setValueAtTime(.8, Math.max(t, e - .9)); tune.g.gain.linearRampToValueAtTime(.0001, e); };
      const roll = () => { if (j.clip) { j.clip.start = performance.now(); j.clip.v.playbackRate = rateAt(j.speed, 0); j.clip.v.play().catch(no); } if (!post) fade(total); };
      const step = now => {
        t0 ??= now; let t = now - t0;
        if (part === 0) { if (t < pre.len) { cap(pre, 0, t / pre.len); return requestAnimationFrame(step); } pre.stop(); part = 1; t0 = now; t = 0; roll(); }
        if (part === 1) { const end = j.clip ? drive(j) || t > total + 2500 : t >= total; if (!end) { draw(t); at = t; return requestAnimationFrame(step); } if (!post) return r.stop(); if (j.clip) j.clip.v.pause(); part = 2; t0 = now; t = 0; post.start(); fade(post.len); }
        cap(post, at, t / post.len); if (t >= post.len) { post.stop(); return r.stop(); } requestAnimationFrame(step);
      };
      r.start(); if (pre) pre.start(); else roll(); requestAnimationFrame(step);
    });
  } finally { s.getTracks().forEach(t => t.stop()); stopTune(); pre?.stop(); post?.stop(); if (j.clip) j.clip.busy = false; }
}
async function render(j) {
  const M = MODES[j.mode], c = canvas(M.W, M.H), x = c.getContext('2d', {willReadFrequently: !!M.loop});
  if (!M.loop) { drawPrint(x, j, words(j)); return new Promise((r, no) => c.toBlob(b => b ? r(b) : no(new Error('encode')), 'image/jpeg', .93)); }
  if (M.slow || M.clip) { const v = await film(j, M, c, x).catch(e => { console.error(e); return null; }); if (v?.size) return v; if (M.clip) throw new Error('no video'); }
  const g = gifenc.GIFEncoder(), T = passOf(j), fine = !M.slow && j.over && M.loop > 150 ? 4 : 1, N = M.slow ? 36 : j.fil.length * fine, step = M.slow ? 100 : M.loop / fine; // overlays need more steps than the poses do
  for (let f = 0; f < N; f++) { drawPrint(x, j, words(j), {n: frameAt(M, j.fil.length, f * step + .5), t: f * step, T}); const d = x.getImageData(0, 0, M.W, M.H).data, pal = gifenc.quantize(d, 256); g.writeFrame(gifenc.applyPalette(d, pal), M.W, M.H, {palette: pal, delay: step}); await sleep(0); }
  g.finish(); return new Blob([g.bytes()], {type: 'image/gif'});
}
$('finish').onclick = async () => {
  if (busy || !job) return; busy = true; const id = run, b = $('finish'); b.disabled = true; b.textContent = MODES[job.mode].slow || job.clip ? 'Making your video' : MODES[job.mode].loop ? 'Making your GIF' : 'Finishing'; sel = -1; placeSel(); await sleep(30);
  try { const blob = await render(job); if (id !== run) return; const item = {...cloud.tag({}), id: Date.now(), blob, sound: !!job.tune && blob.type.startsWith('video')}; prints.unshift(item); keep(item); cloud.send(); logVisit(item); openShare(item, true); }
  catch (e) { console.error(e); toast('The print could not be made. Try Finish again.'); }
  finally { busy = false; b.disabled = false; b.textContent = 'Finish'; }
};

/* share */
const isVid = it => it.blob.type.startsWith('video'); let shown = $('final');
let current = null, downloads = null; const inClaude = !!window.claude?.use;
if (inClaude) { $('save').hidden = true; window.claude.use('downloads').then(d => { downloads = d; $('save').hidden = !d; }).catch(() => {}); }
const forget = it => { if (it?.url) URL.revokeObjectURL(it.url); };
const url = it => it.url ||= URL.createObjectURL(it.blob);
let linkFor = null; // the print whose private code is on screen
function showLink(it, fresh) {
  const mine = fresh ? cloud.url(it) : ''; linkFor = mine ? it : null; let link = mine || cloud.gallery(); // a private link is only shown to the guest who just made it
  if (!link) try { const u = new URL(set.link); if (u.protocol === 'https:') link = u.href; } catch {}
  $('qr').replaceChildren(); if (link) try { const q = qrcode(0, 'M'); q.addData(link); q.make(); $('qr').innerHTML = q.createSvgTag({cellSize: 4, margin: 0, scalable: true}); } catch { link = ''; }
  $('shareNote').textContent = mine ? it.up ? 'Scan to open it on your phone.' : cloud.note ? 'Scan to keep your link. The booth is offline, so your page opens once it reconnects.' : 'Scan to open it on your phone. It is on its way.' : link ? 'Scan for the event gallery.' : cloud.live ? 'Hosts can give every guest a private QR code: connect this booth in Setup.' : 'Hosts can add a QR code here: put a gallery link in Setup.';
}
function openShare(it, fresh) {
  current = it; const vid = isVid(it); shown = vid ? $('finalv') : $('final'); $('final').hidden = vid; $('finalv').hidden = !vid; shown.src = url(it); const msg = it.kind === 'message'; $('finalv').controls = msg || !!it.sound; $('finalv').loop = !msg; $('finalv').muted = !msg && !it.sound; shown.style.transform = ''; if (vid) shown.play().catch(() => { shown.muted = true; shown.play().catch(() => {}); }); else $('finalv').pause(); $('shareTitle').textContent = fresh ? "It's yours" : it.kind === 'message' ? it.name || 'A message' : 'From the gallery'; $('done').textContent = fresh ? 'Next guest' : 'Back to the curtain'; $('qr').replaceChildren();
  showLink(it, fresh);
  show('share'); poke();
  const el = shown; anim(el, [{transform: 'translateY(60px) rotateX(-28deg) scale(.8)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 900, easing: SPRING}).then(() => el.getAnimations().forEach(a => a.cancel()));
}
$('share').addEventListener('pointermove', e => { if (!calm && current?.kind !== 'message' && !current?.sound) shown.style.transform = `rotateY(${(e.clientX / innerWidth - .4) * 22}deg) rotateX(${(.5 - e.clientY / innerHeight) * 16}deg)`; });
const fileName = it => `${it.kind === 'message' ? 'message' : 'booth'}-${(it.name || '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}${it.name ? '-' : ''}${it.id}.${{'image/gif': 'gif', 'video/mp4': 'mp4', 'video/webm': 'webm'}[it.blob.type] || 'jpg'}`;
async function saveFile(name, blob) {
  if (!inClaude) { const u = URL.createObjectURL(blob); Object.assign(document.createElement('a'), {href: u, download: name}).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); return; }
  if (!downloads) return toast('This page cannot save files here. Open it in Safari or Chrome.');
  try { await downloads.save({filename: name, data: blob}); toast('Saved'); } catch { toast('Not saved. Tap Save to try again.'); }
}
$('save').onclick = () => {
  saveFile(fileName(current), current.blob);
};
$('done').onclick = () => reset(); $('toGallery').onclick = () => openGallery(book && current?.kind === 'message');

/* gallery, kept in this browser */
let prints = [], db = null;
const ready = new Promise(r => { try { const q = indexedDB.open('booth', 3); q.onupgradeneeded = () => { for (const n of ['prints', 'files', 'visits']) if (!q.result.objectStoreNames.contains(n)) q.result.createObjectStore(n, {keyPath: 'id'}); }; q.onsuccess = () => { db = q.result; db.onversionchange = () => db.close(); const v = db.transaction('visits').objectStore('visits').getAll(); v.onsuccess = () => { visits = [...visits, ...v.result.reverse()]; }; const a = db.transaction('prints').objectStore('prints').getAll(); a.onsuccess = () => { prints = [...prints, ...a.result.reverse()]; r(); }; a.onerror = r; }; q.onerror = r; } catch { r(); } });
function keep(it) { const no = () => toast('This browser is not keeping prints. Save this one before you close the page.'); if (!db) return no(); try { const t = db.transaction('prints', 'readwrite'); t.objectStore('prints').put({id: it.id, blob: it.blob, kind: it.kind, name: it.name, poster: it.poster, sound: it.sound, link: it.link, up: it.up, ev: it.ev}); t.onerror = t.onabort = no; } catch { no(); } }
let book = false; // true when a host opened the guestbook from Setup
const playIcon = () => { const t = document.createElement('template'); t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2l16 10L5 22z"/></svg>'; return t.content.firstChild; };
async function openGallery(host = false) {
  await ready; book = host; const w = $('wall'), list = prints.filter(p => host ? p.kind === 'message' : p.kind !== 'message' || set.open);
  $('wallTitle').textContent = host ? 'Guestbook' : "Tonight's prints";
  w.replaceChildren(...list.map((p, i) => {
    const b = document.createElement('button'), msg = p.kind === 'message'; b.ariaLabel = msg ? 'Play message from ' + (p.name || 'a guest') : 'Open print ' + (list.length - i); b.onclick = () => openShare(p, false);
    if (msg) { const s = document.createElement('span'), n = document.createElement('b'); p.posterUrl ||= URL.createObjectURL(p.poster); s.append(pic(p.posterUrl), playIcon()); n.textContent = p.name || 'A guest'; b.className = 'msg'; b.append(s, n); }
    else b.append(isVid(p) ? Object.assign(document.createElement('video'), {src: url(p), muted: true, loop: true, autoplay: true, playsInline: true}) : Object.assign(new Image(), {src: url(p), alt: '', loading: 'lazy'}));
    return b;
  }));
  if (!list.length) w.append(Object.assign(document.createElement('p'), {textContent: host ? 'No messages yet. Guests record them with Message in the booth.' : 'No prints yet. Yours could be the first.'}));
  show('gallery'); const id = run; Curtain.part().then(() => id === run && body.classList.add('parted')); poke();
}
$('openGallery').onclick = () => { wake(); openGallery(); }; $('closeGallery').onclick = () => reset();

/* closing the curtain */
async function reset() {
  guide.close();   film_?.end(); asking?.stop(); guest = {files: []};
  const id = ++run; show('attract'); $('attract').style.opacity = 0; body.classList.remove('printing', 'parted'); noise(.8, .1, 420);
  await Curtain.close(); $('attract').style.opacity = ''; if (id !== run) return;
  stopCamera(); source = null; camNow = null; dropJob(); mode = set.hide.includes('photo') ? '' : 'photo'; cell = 0; if (!mode) useLayouts(); Object.assign(live, fresh()); book = false; forget(pending); pending = null; asked = 0; stopMic(); setGuest(); readyFor = {scene: 0, prop: 0}; $('modes').sync(); setDeck('look');
}
let idle; function poke() { clearTimeout(idle); if (body.dataset.view !== 'attract') idle = setTimeout(() => busy ? poke() : reset(), ['layouts', 'editor', 'forms'].includes(body.dataset.view) ? 9e5 : +set.idle * 1000); }
for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, poke, {passive: true});

/* host */
$('book').onclick = () => { $('setup').close(); openGallery(true); };
$('openSetup').onclick = () => { if (set.pin) { $('pintry').value = ''; $('pinmsg').textContent = ''; $('pinbox').showModal(); } else openSetup(); };
$('pinform').onsubmit = e => { e.preventDefault(); if ($('pintry').value === set.pin) { $('pinbox').close(); openSetup(); } else { $('pinmsg').textContent = 'That PIN does not match.'; $('pintry').select(); } };
$('full').onclick = async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch { toast('Full screen is not available in this browser.'); } $('setup').close(); };
$('wipe').onclick = e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; const n = prints.filter(p => p.link && !p.up).length, wait = n ? 8000 : 3500; b.textContent = n ? `${n} not sent online yet. Tap again to delete anyway` : 'Tap again to delete all'; if (n) toast(`If you delete now, ${n === 1 ? 'one guest’s QR code' : `the QR codes for ${n} prints`} will never open. Wait until the booth is online and everything is sent.`, wait); setTimeout(() => { delete b.dataset.sure; b.textContent = 'Delete all prints and messages'; }, wait); return; }
  prints.forEach(p => p.url && URL.revokeObjectURL(p.url)); prints = []; try { db?.transaction('prints', 'readwrite').objectStore('prints').clear(); } catch {} b.textContent = 'All deleted'; };

/* choosing a camera */
let camTry = 0; const camSay = s => { $('camState').textContent = s; };
async function fillCams() {
  const all = await Cams.list(), e = $('s-cam'), opts = [new Option('Whichever this device picks', '')]; all.forEach(c => opts.push(new Option(c.name, c.id)));
  if (set.cam && set.cam !== 'usb' && !all.some(c => c.id === set.cam)) { const twin = all.find(c => c.name === set.camName); if (twin) { set.cam = twin.id; store(); } else opts.push(new Option(`${set.camName || 'Chosen camera'} (not connected)`, set.cam)); }
  if (set.cam === 'usb' || Tether.on) opts.push(new Option(Tether.on ? `${Tether.name} over USB` : `${set.camName || 'DSLR or mirrorless'} over USB`, 'usb'));
  e.replaceChildren(...opts); e.value = set.cam;
}
async function tryCam() {
  const me = ++camTry; camSay('Starting the camera'); $('camLight').className = 'wait';
  try {
    if (set.cam === 'usb') { const no = Tether.blocked(); if (no) throw new Error(no); if (!(await Tether.known()).length) throw new Error('none'); stopCamera(); await Tether.start(); if (!Tether.frame) throw new Error('stopped'); source = 'tether'; }
    else await openCamera();
    if (me !== camTry || !$('setup').open) { if (!$('setup').open) { stopCamera(); source = null; } return; }
    await fillCams(); $('camLight').className = 'good'; const t = stream?.getVideoTracks()[0];
    camSay(source === 'tether' ? Tether.name : `${Cams.clean(t.label) || 'Camera'}, ${video.videoWidth} × ${video.videoHeight}`);
  } catch (e) {
    if (me !== camTry) return; stopCamera(); source = null; $('camLight').className = 'bad'; console.warn('Camera:', e.name, e.message);
    camSay(e.name === 'NotAllowedError' ? 'This browser is not letting the booth use the camera. Allow it in the address bar, then try again.' : set.cam === 'usb' ? /none|stopped/.test(e.message) ? 'No USB camera is connected yet. Plug it in, switch it on, then press Connect a DSLR.' : / /.test(e.message) && e.message.length > 60 ? e.message : usbHelp() : e.name === 'NotFoundError' ? 'No camera is connected to this device.' : 'That camera did not start. Close any other app that is using it, then try again.');
  }
  drawDials();
}
function usbHelp() {
  const p = navigator.userAgentData?.platform || navigator.platform;
  return 'The camera is plugged in but did not answer. Switch it off and on, set it to still photos, and turn off Wi-Fi on the camera. ' + (/mac/i.test(p) ? 'Then close Photos, Image Capture and the camera maker’s app, which hold on to cameras.' : /win/i.test(p) ? 'On Windows it also needs the WinUSB driver: install it for this camera with the free tool Zadig.' : 'If your files app opened the camera, eject it there first.');
}
function drawDials() {
  const on = source === 'tether'; $('camShot').hidden = !on; $('camDials').hidden = !on; if (!on) return $('camDials').replaceChildren();
  $('camDials').replaceChildren(...Tether.dials().map(d => { const l = make('label', {}, d.label), s = make('select'); s.append(...d.choices.map(c => new Option(c, c))); s.value = d.value; s.onchange = async () => { s.disabled = true; try { await Tether.change(d.name, s.value); } catch (e) { console.warn(e.message); toast('The camera did not accept that. Check its mode dial: M allows the most settings.'); } drawDials(); }; l.append(s); return l; }));
  if (Tether.raw()) $('camDials').append(make('p', {className: 'note wide'}, 'The camera is saving RAW (NEF or CR2) files, which the booth cannot open. Choose a JPEG-only picture type, such as JPEG Fine.'));
}
$('s-cam').onchange = e => { set.cam = e.target.value; if (set.cam !== 'usb') set.camName = set.cam ? e.target.selectedOptions[0].textContent : ''; store(); camNow = null; tryCam(); };
$('camTest').onclick = tryCam;
$('camUsb').onclick = async () => {
  const no = Tether.blocked(); if (no) { $('camLight').className = 'bad'; return camSay(no); }
  try { await Tether.ask(); } catch (e) { return camSay(e.name === 'NotFoundError' ? 'No camera was chosen. If yours was not in the list, check the cable and that the camera is on and awake.' : 'This browser did not allow USB devices.'); }
  await Tether.leave(); set.cam = 'usb'; await tryCam(); if (Tether.on) { set.camName = Tether.name; } store(); fillCams();
};
let peekHold = null;
$('camShot').onclick = async e => { const b = e.target; b.disabled = true; camSay('Taking a test photo'); try { const t0 = performance.now(), f = await Tether.shoot(); peekHold = f; camSay(`${f.width} × ${f.height} photo in ${((performance.now() - t0) / 1000).toFixed(1)} seconds`); setTimeout(() => { if (peekHold === f) peekHold = null; f.close(); }, 3000); } catch (x) { console.warn(x.message); camSay(Tether.raw() ? 'The camera sent a RAW file. Choose a JPEG picture type below.' : 'The camera did not send a photo. Try manual focus, and check there is a card in it.'); } b.disabled = false; };
for (const k of ['mirror', 'turn', 'res']) { $('s-' + k).value = set[k]; $('s-' + k).onchange = e => { set[k] = e.target.value; store(); if (k === 'res' && source === 'camera') tryCam(); }; }
(function camLoop() { requestAnimationFrame(camLoop); if (!$('setup').open || !filmed()) return; frameInto($('camPeek'), mirrored(), peekHold); })();
navigator.mediaDevices?.addEventListener?.('devicechange', () => { if ($('setup').open) fillCams(); });
const openSetup = () => { $('setup').showModal(); drawThemes(); $('setupBody').scrollTop = 0; $('camLight').className = ''; camSay(set.cam ? 'Press Test camera to check it.' : 'Press Test camera to see the picture and find every camera.'); $('camPeek').getContext('2d').clearRect(0, 0, 640, 400); fillCams(); drawDials(); };
{ // side navigation follows the page
  const secs = [...document.querySelectorAll('#setupBody section')], nav = $('setupNav'), at = i => [...nav.children].forEach((b, n) => { b.setAttribute('aria-current', n === i); if (n === i && nav.scrollWidth > nav.clientWidth) nav.scrollTo({left: b.offsetLeft - 60, behavior: 'smooth'}); });
  nav.append(...secs.map(s => make('button', {type: 'button', className: '', onclick: () => $('setupBody').scrollTo({top: s.offsetTop - $('setupBody').offsetTop, behavior: calm ? 'auto' : 'smooth'})}, s.dataset.name))); at(0);
  $('setupBody').addEventListener('scroll', () => { const b = $('setupBody'), y = b.scrollTop + 90, i = b.scrollTop + b.clientHeight >= b.scrollHeight - 4 ? secs.length - 1 : secs.findLastIndex(s => s.offsetTop - b.offsetTop <= y); at(Math.max(0, i)); }, {passive: true});
}
$('setup').addEventListener('close', () => { camTry++; peekHold = null; if (filmed() && body.dataset.view === 'attract') { stopCamera(); source = null; } if (set.link && !/^https:\/\/\S+\.\S+/.test(set.link)) toast('The gallery link needs to start with https://'); });

/* online sharing */
const cloud = makeCloud({items: () => prints, save: i => { if (prints.includes(i)) keep(i); }, changed: drawCloud});
function drawCloud() {
  $('cloudBox').hidden = !cloud.live; if (linkFor) showLink(linkFor, true); if (!cloud.live) return; const c = cloud.info, n = cloud.waiting; $('cloudPair').hidden = !!c; $('cloudLeave').hidden = !c;
  $('cloudState').textContent = [c ? `Connected to ${c.name}. ${n ? n === 1 ? '1 item is waiting to be sent.' : n + ' items are waiting to be sent.' : 'Every guest gets a private QR code.'}` : 'Give every guest a private QR code. Get a code from your dashboard and type it here.', cloud.note].filter(Boolean).join(' ');
}
$('cloudBox').onsubmit = async e => { e.preventDefault(); const b = e.target.querySelector('.main'); b.disabled = true; try { await cloud.pair($('cloudCode').value); $('cloudCode').value = ''; } catch (x) { $('cloudState').textContent = x.message === 'offline' ? 'No connection. Try again.' : x.message; } b.disabled = false; };
$('cloudLeave').onclick = e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = cloud.waiting ? 'Some are not sent yet. Tap again to disconnect' : 'Tap again to disconnect'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Disconnect'; }, 4000); return; } cloud.leave(); };
ready.then(() => cloud.start());

/* layout shelf and editor */
const hostScreen = v => { show(v); const id = run; Curtain.part().then(() => id === run && body.classList.add('parted')); poke(); };
let artDone = null;
const editor = makeEditor({$, canvas, toast, text, questions: () => set.questions, pose: poseShot, save: () => { keepLayouts(); }, remove: L => { layouts = layouts.filter(x => x !== L); keepLayouts(); useLayouts(); shelf(); },
  addArt: () => new Promise(r => { artDone?.(null); artDone = r; $('upfile').dataset.kind = 'art'; $('upfile').accept = 'image/*'; $('upfile').click(); })});
function shelf() {
  useLayouts();
  const card = (L, fn) => { const b = document.createElement('button'); b.append(mini(L, 420), L.name); b.onclick = fn; return b; };
  const edit = L => { show('editor'); editor.open(L); poke(); };
  $('mineBox').hidden = !layouts.length; $('mine').replaceChildren(...layouts.map(L => card(L, () => edit(L))));
  $('temps').replaceChildren(...TEMPLATES.map(t => { const [, W, H] = SIZES[t.size], L = {...t, W, H}; return card(L, () => { const mine = {...JSON.parse(JSON.stringify(L)), id: Date.now().toString(36)}; const same = layouts.filter(x => x.name.replace(/ \d+$/, '') === t.name).length; if (same) mine.name += ' ' + (same + 1); layouts.push(mine); keepLayouts(); edit(mine); }); }));
  hostScreen('layouts');
}
$('openLayouts').onclick = () => { $('setup').close(); shelf(); };
const hostUp = make('div', {className: 'up'}), forms = makeForms({$, set, store, records: () => visits, saveFile, toast, hostVideo: hostUp, say: t => speak(t), clear: () => { visits = []; try { db.transaction('visits', 'readwrite').objectStore('visits').clear(); } catch {} }});
$('openForms').onclick = async () => { $('setup').close(); await ready; forms.draw(); hostScreen('forms'); };
$('closeForms').onclick = () => { Voice.hush(); reset(); };
$('closeLayouts').onclick = () => reset();
$('edDone').onclick = () => { editor.close(); shelf(); };
useLayouts();

/* host's own logo, print frame and scenes */
let files = []; const SHORT = {intro: 'intro', outro: 'outro', host: 'welcome video'};
function useFiles() {
  for (const k of ['intro', 'outro']) { const l = CLIPS[k]; if (l.at(-1).file) l.pop(); const f = files.find(f => f.kind === k); if (f) l.push({name: 'Your own', file: f}); }
  const get = k => files.filter(f => f.kind === k);
  BRAND.logo = get('logo')[0]?.pic || null; BRAND.overlay = get('overlay')[0]?.pic || null;
  while (TUNES.at(-1).custom) TUNES.pop(); get('music').forEach(f => TUNES.push({name: f.name, custom: true, make: () => f.buf ||= f.blob.arrayBuffer().then(b => ac.decodeAudioData(b))}));
  for (const [k, list] of [['tune', TUNES], ['over', OVERLAYS], ['intro', CLIPS.intro], ['outro', CLIPS.outro]]) { const e = $('s-' + k); e.replaceChildren(...list.map(o => new Option(o.name, o.name))); e.value = list.some(o => o.name === set[k]) ? set[k] : list[0].name; e.onchange = () => { set[k] = e.value; store(); }; } for (const f of get('art')) ART[f.id] = f.pic;
  useLuts(get('lut'));
  const i = FRAMES.findIndex(f => f.custom); if (i >= 0) FRAMES.splice(i, 1);
  const fr = get('frame')[0]; if (fr) FRAMES.push({name: 'Event', custom: true, ink: '#2a0610', plate: '#fffaf0', bg(c, W, H) { const p = fr.pic, k = Math.max(W / p.width, H / p.height); c.drawImage(p, (W - p.width * k) / 2, (H - p.height * k) / 2, p.width * k, p.height * k); }});
  while (SCENES.at(-1).custom) SCENES.pop(); if (theme()) SCENES.push(theme().scene); get('scene').forEach((f, n) => SCENES.push({name: 'Event ' + (n + 1), custom: true, art: () => f.pic}));
  for (const kind of ['logo', 'frame', 'scene', 'overlay', 'music', 'lut', 'intro', 'outro', 'host']) {
    const mine = get(kind), add = document.createElement('button'); add.textContent = kind === 'scene' ? 'Add a scene' : kind === 'music' ? 'Add a song' : kind === 'lut' ? 'Add a LUT' : kind === 'host' ? mine.length ? 'Replace' : 'Choose a video' : kind === 'intro' || kind === 'outro' ? mine.length ? 'Replace' : 'Use your own' : mine.length ? 'Replace' : 'Choose a picture'; add.onclick = () => { $('upfile').dataset.kind = kind; $('upfile').accept = {music: 'audio/*,.mp3,.m4a,.wav', lut: '', host: 'video/*', intro: 'video/*,image/*', outro: 'video/*,image/*'}[kind] ?? 'image/*'; $('upfile').click(); };
    (kind === 'host' ? hostUp : $('u-' + kind)).replaceChildren(...mine.map(f => { const b = document.createElement('button'); if (!f.pic) { b.className = 'song'; b.ariaLabel = 'Remove ' + f.name; b.append(f.name + '  ×'); } else { b.className = 'pic'; b.ariaLabel = 'Remove this picture'; b.append(pic(f.url)); } b.onclick = () => { drop(f); useFiles(); }; return b; }), ...(mine.length < 6 ? [add] : []));
  }
  if (deck === 'scene' || deck === 'look') setDeck(deck);
}
const fileStore = () => db.transaction('files', 'readwrite').objectStore('files');
function drop(f) { files = files.filter(x => x !== f); if (f.url) URL.revokeObjectURL(f.url); try { fileStore().delete(f.id); } catch {} }
async function open(rec) { if (rec.kind === 'music' || rec.kind === 'lut') return {...rec}; if (rec.film) return {...rec, url: URL.createObjectURL(rec.blob)}; const p = await createImageBitmap(rec.blob); return {...rec, pic: p, url: URL.createObjectURL(rec.blob)}; }
$('upfile').onchange = async e => {
  const f = e.target.files[0], kind = e.target.dataset.kind; e.target.value = ''; if (!f) return; let item = null;
  if (kind === 'music') { try { wake(); if (f.size > 25e6) return toast('That song is over 25 MB. Use a shorter one.'); await ac.decodeAudioData(await f.arrayBuffer()); let name = f.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Song'; while (TUNES.some(t => t.name === name)) name += ' 2'; const rec = {id: 'music' + Date.now(), kind, name, blob: new Blob([f], {type: f.type})}; files.push({...rec}); useFiles(); await ready; try { fileStore().put(rec); } catch { toast('This browser will forget that song when the page closes.'); } } catch { toast('That song could not be opened. Choose an MP3, M4A or WAV.'); } return; }
  const keepFile = async (rec, it) => { if (SHORT[kind]) files.filter(x => x.kind === kind).forEach(drop); files.push(it); if (kind === 'intro' || kind === 'outro') { set[kind] = 'Your own'; store(); } useFiles(); await ready; try { fileStore().put(rec); } catch { toast('This browser will forget that file when the page closes.'); } };
  const name = f.name.replace(/\.[^.]+$/, '').slice(0, 40);
  if (kind === 'lut') { try { if (f.size > 3e7) throw new Error('size'); const l = readCube(await f.text()); let n = name.slice(0, 18) || 'LUT'; while (FILTERS.includes(n)) n += ' 2'; const rec = {id: 'lut' + Date.now(), kind, name: n, n: l.n, data: l.data}; await keepFile(rec, {...rec}); } catch (e) { console.warn(e.message); toast('That LUT could not be read. Choose a .cube file.'); } return; }
  if (SHORT[kind] && (kind === 'host' || !f.type.startsWith('image/'))) {
    if (f.size > 8e7) return toast('That video is over 80 MB. Use a shorter one.'); const rec = {id: kind + Date.now(), kind, film: true, name: name || 'Video', blob: new Blob([f], {type: f.type})}, it = await open(rec);
    try { const v = await loadClip(it.url); if (!v.videoWidth) throw new Error('no picture'); v.removeAttribute('src'); await keepFile(rec, it); } catch { URL.revokeObjectURL(it.url); toast('That video could not be opened. Choose an MP4 or MOV.'); } return;
  }
  try {
    const p = await createImageBitmap(f), k = Math.min(1, (kind === 'logo' ? 900 : 2100) / Math.max(p.width, p.height)), c = canvas(Math.max(1, Math.round(p.width * k)), Math.max(1, Math.round(p.height * k))); c.getContext('2d').drawImage(p, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, ['logo', 'art', 'overlay'].includes(kind) ? 'image/png' : 'image/jpeg', .9)), rec = {id: kind + Date.now(), kind, blob}; item = await open(rec);
    if (SHORT[kind]) return keepFile(rec, item);
    if (['logo', 'frame', 'overlay'].includes(kind)) files.filter(x => x.kind === kind).forEach(drop);
    files.push(item); useFiles(); await ready; try { fileStore().put(rec); } catch { toast('This browser will forget that picture when the page closes.'); }
  } catch { toast('That file could not be opened as a picture. Choose a JPEG or PNG.'); }
  if (kind === 'art') { artDone?.(item); artDone = null; }
};
useFiles(); Object.assign(live, fresh());

/* the event theme */
function pickTheme(name) {
  const t = THEMES.find(t => t.name === name); set.theme = t ? name : ''; set.curtain = t ? name : 'Crimson'; set.over = t ? t.over : 'None';
  for (const k in WORDS) if (set[k] === WORDS[k] || THEMES.some(x => x[k] === set[k])) { set[k] = (t || WORDS)[k]; $('s-' + k).value = set[k]; } // words the host wrote are left alone
  store(); useFiles(); Object.assign(live, fresh()); setDeck(deck); useLayouts(); themeBox.sync();
}
const themeBox = $('s-theme'), themeCards = [null, ...THEMES].map(t => [t ? t.name : '', [canvas(240, 360), label(t ? t.name : 'No theme')]]);
radio(themeBox, themeCards, () => set.theme, pickTheme);
let themesDrawn = false;
async function drawThemes() { // each card is a small print, made the same way as a real one
  if (themesDrawn) return; themesDrawn = true; await Promise.all([document.fonts.load('40px Shrikhand'), document.fonts.load('600 20px Figtree'), demoReady]).catch(() => {});
  for (const [name, [cv]] of themeCards) { const t = THEMES.find(t => t.name === name), p = canvas(540, 705), c = p.getContext('2d');
    if (t) { const back = pic(t.scene.thumb); await back.decode().catch(() => { themesDrawn = false; }); if (back.naturalWidth) c.drawImage(back, -82, 0, 705, 705); const g = canvas(940, 705); drawDemo(g.getContext('2d'), 940, 705, 1, true); c.drawImage(g, -200, 30); } else c.drawImage(poseShot(1), 290, 0, 735, 960, 0, 0, 540, 705);
    const f = Math.max(0, FRAMES.findIndex(f => f.theme === name)); drawPrint(cv.getContext('2d'), {mode: 'photo', frame: t ? f : 0, stickers: [], fil: [t ? fxS(p, t.lut) : p]}, t || WORDS, {scale: .2}); }
}
let peeking = 0;
$('peekPlay').onclick = async () => {
  const me = ++peeking, cv = $('peek'), c = cv.getContext('2d'), W = cv.width, H = cv.height, back = canvas(1280, 960), said = clipText(), cue = k => cueClip(CLIPS[k].find(o => o.name === set[k])).catch(() => { toast(`Your ${k} could not be played.`); return null; });
  await document.fonts.load('40px Shrikhand').catch(() => {}); const [a, b] = await Promise.all([cue('intro'), cue('outro')]), parts = [...(a ? [a] : []), {len: 1200, start() {}, stop() {}}, ...(b ? [b] : [])];
  for (const p of parts) { if (me !== peeking) return; p.start(); const t0 = performance.now(); await new Promise(done => { const step = now => { const t = Math.max(0, now - t0) / p.len; if (me !== peeking || !$('setup').open || t >= 1) { p.stop(); return done(); } drawDemo(back.getContext('2d'), 1280, 960, now / 1000); const w = 960 * W / H; c.drawImage(back, (1280 - w) / 2, 0, w, 960, 0, 0, W, H); if (p.draw) { c.save(); p.draw(c, W, H, t, said); c.restore(); } requestAnimationFrame(step); }; requestAnimationFrame(step); }); }
};
{ const c = $('peek').getContext('2d'); const go = () => { drawDemo(demo.getContext('2d'), 1280, 960, 1); c.drawImage(demo, 370, 0, 540, 960, 0, 0, 270, 480); }; go(); demoReady.then(() => { go(); poses.length = 0; useLayouts(); }); }
ready.then(() => { if (!db) return; const q = db.transaction('files').objectStore('files').getAll(); q.onsuccess = async () => { const old = (await Promise.all(q.result.map(r => open(r).catch(() => null)))).filter(Boolean); files = [...old, ...files]; const used = new Set(layouts.flatMap(L => L.items.map(i => i.file))); files.filter(f => f.kind === 'art' && !used.has(f.id)).forEach(drop); useFiles(); useLayouts(); }; });

/* chasing bulbs round the start button */
const bulbs = () => { const w = $('start').offsetWidth, h = $('start').offsetHeight, r = h / 2, s = w - h, P = 2 * s + 2 * Math.PI * r, n = Math.round(P / 30 / 2) * 2;
  $('bulbs').replaceChildren(...Array.from({length: n}, (_, i) => { let d = i / n * P, x, y; if (d < s) { x = r + d; y = 0; } else if ((d -= s) < Math.PI * r) { x = w - r + Math.sin(d / r) * r; y = r - Math.cos(d / r) * r; } else if ((d -= Math.PI * r) < s) { x = w - r - d; y = h; } else { d -= s; x = r - Math.sin(d / r) * r; y = r + Math.cos(d / r) * r; }
    const b = document.createElement('i'); b.style.cssText = `left:${x}px;top:${y}px;animation-delay:${i % 2 * -.6}s`; return b; })); };
const bulbSize = new ResizeObserver(bulbs); bulbSize.observe($('start'));
}
