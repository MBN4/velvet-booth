// Shows guests how the booth works: the host's welcome video, then a light on each control in turn, read aloud if asked.
const HELP = {modes: 'Pick what you want to make.', deck: 'Try a filter, a scene or some props.', shutter: 'Tap the big button, then look at the camera.', end: 'After your photos, decorate them and tap Finish.'};
const HELP_AT = {modes: '#modes', deck: '.deck', shutter: '#shutter'};

const Voice = (() => {
  const s = window.speechSynthesis; const all = () => { try { const v = s?.getVoices() || [], here = v.filter(x => x.localService); return here.length ? here : v; } catch { return []; } }; // voices on this device come first
  return {
    ok: !!s, all, hush() { try { s?.cancel(); } catch {} },
    prime() { try { s?.speak(new SpeechSynthesisUtterance('')); } catch {} }, // iPads only talk later if they were first asked during a tap
    say(text, name) { return new Promise(done => { if (!s || !text) return done(false); try { s.cancel(); const u = new SpeechSynthesisUtterance(text), v = all(), lang = (navigator.language || 'en').slice(0, 2), pick = v.find(x => x.name === name) || v.find(x => x.default && x.lang.startsWith(lang)) || v.find(x => x.lang.startsWith(lang)); if (pick) { u.voice = pick; u.lang = pick.lang; } u.rate = .96; u.onend = () => done(true); u.onerror = () => done(false); Voice.now = u; s.speak(u); } catch { done(false); } }); },
  };
})();

function makeGuide({$, set, welcome, say, poke}) {
  const box = $('guide'), card = $('guideCard'), spot = $('guideSpot'), vid = $('guideVid'); let list = [], i = 0, turn = 0;
  // the part of a control that shows: its children, cut to its own box
  const around = el => { const o = el.getBoundingClientRect(), k = el.id === 'modes' ? [...el.children].map(c => c.getBoundingClientRect()).filter(c => c.width) : []; if (!k.length) return o; const left = Math.max(o.left, Math.min(...k.map(c => c.left))), right = Math.min(o.right, Math.max(...k.map(c => c.right))), top = Math.max(o.top, Math.min(...k.map(c => c.top))), bottom = Math.min(o.bottom, Math.max(...k.map(c => c.bottom))); return {left, right, top, bottom, width: right - left}; };
  const place = () => {
    const at = HELP_AT[list[i]?.key], el = at && document.querySelector(at), r = el && around(el), W = innerWidth, H = innerHeight, w = card.offsetWidth, h = card.offsetHeight, m = 14; spot.classList.toggle('none', !r?.width); if (!r?.width) spot.style.cssText = '';
    let x = (W - w) / 2, y = (H - h) / 2;
    if (r?.width) { const p = 10, a = Math.max(4, r.left - p), b = Math.max(4, r.top - p), c = Math.min(W - 4, r.right + p), d = Math.min(H - 4, r.bottom + p); spot.style.cssText = `left:${a}px;top:${b}px;width:${c - a}px;height:${d - b}px;border-radius:${at === '#shutter' ? 999 : 24}px`;
      if (W - c > w + 2 * m || a > w + 2 * m) { x = W - c > w + 2 * m ? c + m : a - m - w; y = (b + d) / 2 - h / 2; } else y = b > h + 2 * m ? b - m - h : d + m; }
    card.style.left = Math.max(m, Math.min(W - w - m, x)) + 'px'; card.style.top = Math.max(m, Math.min(H - h - m, y)) + 'px';
  };
  const show = async () => {
    const s = list[i], me = ++turn, last = i === list.length - 1; vid.pause(); vid.hidden = !s.video; $('guideText').hidden = !!s.video; $('guideSound').hidden = true; card.classList.toggle('film', !!s.video);
    $('guideNext').textContent = last ? 'Start' : 'Next'; $('guideSkip').hidden = last; const n = list.filter(x => !x.video).length; $('guideNo').textContent = s.video || n < 2 ? '' : `${i + 1 - (list.length - n)} of ${n}`;
    if (s.video) { say(''); vid.src = s.video; vid.muted = false; vid.onloadedmetadata = place; vid.onended = () => { if (me === turn) next(); }; vid.onerror = () => { if (me === turn) next(); }; place(); vid.play().catch(() => { if (me !== turn) return; vid.muted = true; $('guideSound').hidden = false; place(); vid.play().catch(() => {}); }); return; }
    $('guideText').textContent = s.text; place(); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) card.animate([{transform: 'translateY(18px) scale(.96)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 380, easing: 'cubic-bezier(.2,1.3,.4,1)'});
    if (set.voice && await say(s.text)) { poke(); setTimeout(() => { if (me === turn && box.open) next(); }, 900); }
  };
  const next = () => { if (i < list.length - 1) { i++; show(); } else close(); }, close = () => { turn++; vid.pause(); vid.removeAttribute('src'); vid.load(); say(''); if (box.open) box.close(); };
  $('guideNext').onclick = next; $('guideSkip').onclick = close; box.addEventListener('cancel', e => { e.preventDefault(); close(); }); vid.addEventListener('timeupdate', () => { if (!vid.paused) poke(); });
  $('guideSound').onclick = () => { vid.muted = false; vid.currentTime = 0; $('guideSound').hidden = true; vid.play().catch(() => {}); }; addEventListener('resize', () => { if (box.open) place(); });
  return {close, open() {
    const url = welcome(); list = [...(url ? [{video: url}] : []), ...Object.keys(HELP).filter(k => set.helpText[k]?.trim() && (k !== 'modes' || $('modes').children.length > 1)).map(k => ({key: k, text: set.helpText[k].trim()}))];
    if (!list.length || box.open) return; i = 0; box.showModal(); show(); $('guideNext').focus();
  }};
}
