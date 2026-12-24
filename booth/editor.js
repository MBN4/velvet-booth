// The print layout editor. Changes save as you make them.
function makeEditor({$, canvas, toast, text, save, remove, addArt, pose, questions}) {
  const said = () => questions().map(q => /choice|many/.test(q.kind) ? q.options[0] || 'Answer' : q.kind === 'stars' ? '5' : 'Their answer');
  { const plain = text; text = () => ({...plain(), answers: said(), sign: SAMPLE_SIGN}); }
  let L = null, sel = -1, past = [], future = [], grip = null, guides = [], raf = 0;
  const cv = $('edCanvas'), box = $('edSel'), stage = $('edStage');
  const button = (label, fn, cls = 'quiet') => { const b = document.createElement('button'); b.textContent = label; b.className = cls; b.onclick = fn; return b; };
  const snap = () => JSON.stringify(L);
  let last = '';
  const commit = () => { const now = snap(); if (now === last) return; past.push(last); if (past.length > 60) past.shift(); future = []; last = now; save(L); buttons(); };
  const travel = (from, to) => { if (!from.length) return; to.push(last); last = from.pop(); Object.assign(L, JSON.parse(last)); sel = Math.min(sel, L.items.length - 1); save(L); $('edName').value = L.name; loadFonts(L).then(draw); fit(); panel(); buttons(); };
  const buttons = () => { $('edUndo').disabled = !past.length; $('edRedo').disabled = !future.length; };
  const draw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
    if (!L) return; const c = cv.getContext('2d'), k = cv.width / L.W; drawLayout(c, L, pose, text(), {scale: k});
    c.setTransform(k, 0, 0, k, 0, 0);
    if (grip) { c.setLineDash([14, 12]); c.lineWidth = 3; c.strokeStyle = '#00a3ff'; c.strokeRect(36, 36, L.W - 72, L.H - 72); c.setLineDash([]); for (const [a, v] of guides) { c.strokeStyle = '#ff2e9a'; c.beginPath(); a === 'x' ? (c.moveTo(v, 0), c.lineTo(v, L.H)) : (c.moveTo(0, v), c.lineTo(L.W, v)); c.stroke(); } }
    place(); }); };
  function fit() { if (!L) return; const r = stage.getBoundingClientRect(), k = Math.min((r.width - 70) / L.W, (r.height - 84) / L.H); if (k <= 0) return; $('edPaper').style.width = L.W * k + 'px'; $('edPaper').style.height = L.H * k + 'px'; const d = Math.min(2, devicePixelRatio); cv.width = L.W * k * d; cv.height = L.H * k * d; draw(); }
  const ro = new ResizeObserver(fit); ro.observe(stage);
  function place() { const it = L.items[sel]; box.hidden = !it; if (!it) return; const f = $('edPaper').clientWidth / L.W, b = boxOf(it, L, text()); box.style.cssText = `left:${it.x * f}px;top:${it.y * f}px;width:${b.w * f}px;height:${b.h * f}px;rotate:${it.r}rad`; }
  const nameOf = it => it.t === 'photo' ? 'Photo ' + it.n : it.t === 'text' ? (fillIn(it.text, text()).split('\n').join(' ') || 'Empty text')   : it.t === 'sign' ? 'Signature' : it.t === 'image' ? (it.file === 'logo' ? 'Your logo' : 'Picture') : it.round >= 50 ? 'Circle' : 'Shape';
  const select = i => { sel = i; panel(); draw(); };

  /* the panel */
  const field = (label, el) => { const l = document.createElement('label'); l.append(label, el); return l; };
  const input = (type, val, on, more = {}) => { const e = document.createElement(type === 'textarea' ? 'textarea' : 'input'); if (type !== 'textarea') e.type = type; Object.assign(e, more); e.value = val; e.oninput = () => { on(e.value); draw(); }; e.onchange = () => { commit(); if (type === 'textarea') layers(); }; return e; };
  const choose = (opts, val, on) => { const e = document.createElement('select'); for (const [v, n] of opts) e.append(new Option(n, v, false, String(v) === String(val))); e.onchange = () => { on(e.value); commit(); draw(); }; return e; };
  function swatches(val, on, frames) {
    const d = document.createElement('div'); d.className = 'chips';
    const mark = b => [...d.children].forEach(x => x.setAttribute('aria-pressed', x === b));
    for (const c of ['#ffffff', '#000000', '#8c1230', '#ff6a4d', '#ffd23f', '#0f8b8d', '#1f2a44', '#f7d9c4']) { const b = button('', () => { on(c); mark(b); commit(); draw(); }, 'chip'); b.style.background = c; b.ariaLabel = 'Colour ' + c; b.setAttribute('aria-pressed', val === c); d.append(b); }
    const any = input('color', typeof val === 'string' ? val : '#ffffff', v => { on(v); mark(null); }, {ariaLabel: 'Any colour', className: 'chip'}); d.append(any);
    if (frames) for (const f of FRAMES) if (!['Paper', 'Night'].includes(f.name)) { const b = button('', () => { on({frame: f.name}); mark(b); commit(); draw(); }, 'chip'); const c = canvas(88, 88), x = c.getContext('2d'); x.scale(.2, .2); f.bg(x, 440, 440); b.append(c); b.ariaLabel = f.name + ' pattern'; b.setAttribute('aria-pressed', val.frame === f.name); d.append(b); }
    return d;
  }
  function group(title, el) { const f = document.createElement('fieldset'), l = document.createElement('legend'); l.textContent = title; f.append(l, el); return f; }
  const row = (...b) => { const d = document.createElement('div'); d.className = 'row'; d.append(...b); return d; };
  function layers() {
    const ul = $('edLayers'); ul.replaceChildren(...L.items.map((it, i) => { const b = button(nameOf(it), () => select(i)); b.setAttribute('aria-pressed', i === sel); return b; }).reverse());
  }
  function panel() {
    const it = L.items[sel], p = $('edProps'), kids = [];
    if (it) {
      if (it.t === 'photo') {
        const most = Math.min(8, shotNumbers(L).length + 1); kids.push(field('Which shot goes here', choose(Array.from({length: Math.max(most, it.n)}, (_, i) => [i + 1, 'Shot ' + (i + 1)]), it.n, v => { it.n = +v; layers(); })));
      }
      if (it.t === 'photo' || it.t === 'shape') kids.push(field('Corners', choose([[0, 'Square'], [8, 'Rounded'], [20, 'Very rounded'], [50, 'Oval or circle']], [0, 8, 20, 50].reduce((a, b) => Math.abs(b - it.round) < Math.abs(a - it.round) ? b : a), v => { it.round = +v; })));
      if (it.t === 'text') {
        kids.push(field('Words', input('textarea', it.text, v => { it.text = v; loadFonts(L).then(draw); }, {rows: 2, maxLength: 160, id: 'edText'})));
        kids.push(row(...[['Event name', '{event}'], ['Second line', '{line2}'], ['Today\'s date', '{date}']].map(([n, v]) => button(n, () => { it.text = v; commit(); panel(); draw(); }))));
        if (questions().length) kids.push(field('Or print an answer', choose([['', 'Choose a question'], ...questions().map((q, i) => [`{answer ${i + 1}}`, q.ask || 'Question ' + (i + 1)])], it.text, v => { if (v) { it.text = v; panel(); } })));
        kids.push(field('Font', choose(FONTS.map(f => [f, f]), it.font, v => { it.font = v; loadFonts(L).then(draw); })));
      }
      if (it.t === 'text' || it.t === 'shape' || it.t === 'sign') kids.push(group('Colour', swatches(it.color, v => { it.color = v; })));
      const acts = [button('Forward', () => move(1)), button('Back', () => move(-1)), button('Duplicate', dup), button('Straighten', () => { it.r = 0; commit(); draw(); })];
      if (it.t === 'image') acts.unshift(button('Cover the whole print', () => { Object.assign(it, {x: L.W / 2, y: L.H / 2, w: L.W, h: L.H, r: 0, fill: true}); commit(); draw(); }));
      kids.push(row(...acts), button('Remove', del));
    } else {
      kids.push(field('Print size', choose(Object.entries(SIZES).map(([k, s]) => [k, s[0]]), L.size, resize)));
      kids.push(group('Background', swatches(L.bg, v => { L.bg = v; }, true)));
      const n = shotNumbers(L).length, note = document.createElement('p'); note.className = 'note'; note.textContent = n ? `Guests take ${n} ${n === 1 ? 'photo' : 'photos'}. Tap anything on the print to change it.` : 'Add a photo space so guests can use this layout.'; kids.push(note);
    }
    $('edWhat').textContent = it ? nameOf(it) : 'The print'; $('edAll').hidden = !it; p.replaceChildren(...kids); layers(); $('edLogo').hidden = !BRAND.logo;
  }
  function resize(k) { const [, W, H] = SIZES[k], a = W / L.W, b = H / L.H, m = Math.min(a, b); for (const i of L.items) { i.x *= a; i.y *= b; if (i.t === 'text') i.size *= m; else if (i.fill) { i.w = W; i.h = H; } else if (i.t === 'image' || i.t === 'sign' || i.round >= 50) { i.w *= m; i.h *= m; } else { i.w *= a; i.h *= b; } } Object.assign(L, {size: k, W, H}); fit(); }

  /* changing items */
  const add = it => { L.items.push(it); sel = L.items.length - 1; commit(); panel(); draw(); };
  const del = () => { L.items.splice(sel, 1); sel = -1; commit(); panel(); draw(); };
  const dup = () => { const c = {...L.items[sel]}; c.x = Math.min(L.W, c.x + 50); c.y = Math.min(L.H, c.y + 50); add(c); };
  const move = d => { const j = sel + d; if (j < 0 || j >= L.items.length) return; [L.items[sel], L.items[j]] = [L.items[j], L.items[sel]]; sel = j; commit(); layers(); draw(); };
  $('edPhoto').onclick = () => { const n = shotNumbers(L), next = n.length ? Math.max(...n) + 1 : 1; if (next > 8) return toast('A print can use up to 8 shots.'); add(ph(next, L.W / 2, L.H / 2, L.W * .45, L.W * .36)); };
  $('edText0').onclick = () => { add(tx('Your words', L.W / 2, L.H / 2, L.W * .09, 'Shrikhand', '#8c1230')); loadFonts(L).then(draw); };
  $('edShape').onclick = () => add(bx(L.W / 2, L.H / 2, L.W * .4, L.W * .2, '#ffd23f'));
  $('edSign').onclick = () => add({t: 'sign', x: L.W / 2, y: L.H * .8, w: L.W * .5, h: L.W * .2, color: '#1b0710', r: 0});
  const picture = (file, p) => { const k = Math.min(L.W * .5 / p.width, L.H * .4 / p.height); add({t: 'image', file, x: L.W / 2, y: L.H / 2, w: p.width * k, h: p.height * k, r: 0}); };
  $('edPic').onclick = async () => { const a = await addArt(); if (a && L) picture(a.id, a.pic); };
  $('edLogo').onclick = () => picture('logo', BRAND.logo);

  /* touch and mouse */
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.x) * L.W / r.width, (e.clientY - r.y) * L.H / r.height]; };
  const inside = (it, x, y) => { const b = boxOf(it, L, text()), dx = x - it.x, dy = y - it.y, a = dx * Math.cos(it.r) + dy * Math.sin(it.r), d = dy * Math.cos(it.r) - dx * Math.sin(it.r); return Math.abs(a) <= b.w / 2 && Math.abs(d) <= Math.max(b.h / 2, L.H * .008) && [a, d]; };
  const px = canvas(1, 1).getContext('2d', {willReadFrequently: true});
  const solid = (it, [a, d]) => { const p = artOf(it); if (it.t !== 'image' || !p) return true; const k = (it.fill ? Math.max : Math.min)(it.w / p.width, it.h / p.height); px.clearRect(0, 0, 1, 1); px.drawImage(p, a / k + p.width / 2, d / k + p.height / 2, 1, 1, 0, 0, 1, 1); return px.getImageData(0, 0, 1, 1).data[3] > 20; }; // clear parts of an overlay let taps through
  const paper = $('edPaper');
  paper.addEventListener('pointerdown', e => {
    if (grip) return; const p = at(e), kind = e.target.closest('#edTurn') ? 'turn' : e.target.closest('#edSize') ? 'size' : 'move';
    if (kind === 'move') { let hit = -1; for (let i = L.items.length - 1; i >= 0; i--) { const q = inside(L.items[i], ...p); if (q && solid(L.items[i], q)) { hit = i; break; } } if (hit !== sel) select(hit); if (hit < 0) return; }
    const it = L.items[sel]; if (!it) return; e.preventDefault(); document.activeElement?.blur?.(); paper.setPointerCapture(e.pointerId); const b = boxOf(it, L, text()); grip = {id: e.pointerId, kind, p, was: {...it}, b}; draw();
  });
  paper.addEventListener('pointermove', e => {
    if (!grip || e.pointerId !== grip.id) return; const it = L.items[sel], [x, y] = at(e), w = grip.was, near = L.W * .012; guides = [];
    if (grip.kind === 'move') {
      let nx = w.x + x - grip.p[0], ny = w.y + y - grip.p[1]; const straight = Math.abs(Math.sin(it.r * 2)) < .01, hw = straight ? (Math.abs(Math.sin(it.r)) > .5 ? grip.b.h : grip.b.w) / 2 : 0, hh = straight ? (Math.abs(Math.sin(it.r)) > .5 ? grip.b.w : grip.b.h) / 2 : 0;
      const others = L.items.filter(o => o !== it).map(o => ({o, b: boxOf(o, L, text())}));
      const pull = (v, half, targets, ax) => { let best = near, out = v; for (const t of targets) for (const off of half ? [0, -half, half] : [0]) { const d = Math.abs(v + off - t); if (d < best) { best = d; out = t - off; guides = guides.filter(g => g[0] !== ax).concat([[ax, t]]); } } return out; };
      nx = pull(nx, hw, [L.W / 2, 36, L.W - 36, ...others.flatMap(({o, b}) => [o.x, o.x - b.w / 2, o.x + b.w / 2])], 'x'); ny = pull(ny, hh, [L.H / 2, 36, L.H - 36, ...others.flatMap(({o, b}) => [o.y, o.y - b.h / 2, o.y + b.h / 2])], 'y');
      it.x = Math.max(0, Math.min(L.W, nx)); it.y = Math.max(0, Math.min(L.H, ny));
    } else if (grip.kind === 'turn') { let r = Math.atan2(y - w.y, x - w.x) + Math.PI / 2; const q = Math.round(r / (Math.PI / 4)) * Math.PI / 4; if (Math.abs(r - q) < .05) r = q; it.r = Math.atan2(Math.sin(r), Math.cos(r)); }
    else {
      const loc = (qx, qy) => { const dx = qx - w.x, dy = qy - w.y; return [dx * Math.cos(w.r) + dy * Math.sin(w.r), dy * Math.cos(w.r) - dx * Math.sin(w.r)]; }, [a, b] = loc(x, y), hw = grip.b.w / 2, hh = grip.b.h / 2;
      let nw, nh; if (it.t === 'photo' || it.t === 'shape') { nw = Math.max(24, a + hw); nh = Math.max(it.t === 'shape' ? 3 : 24, b + hh); if (e.shiftKey) nw = nh = Math.max(nw, nh); } else { const k = Math.max(.08, (a + hw + b + hh) / (2 * (hw + hh))); nw = grip.b.w * k; nh = grip.b.h * k; }
      if (it.t === 'text') it.size = Math.max(14, Math.min(L.H * .5, w.size * grip.b.k * nw / grip.b.w)); else { it.w = nw; it.h = nh; if (it.t === 'image') it.fill = it.fill && it.w === L.W; }
      const ox = (nw - grip.b.w) / 2, oy = (nh - grip.b.h) / 2; it.x = w.x + ox * Math.cos(w.r) - oy * Math.sin(w.r); it.y = w.y + ox * Math.sin(w.r) + oy * Math.cos(w.r); // the opposite corner stays put
    }
    draw();
  });
  for (const t of ['pointerup', 'pointercancel']) paper.addEventListener(t, e => { if (grip?.id !== e.pointerId) return; grip = null; guides = []; commit(); draw(); });
  stage.addEventListener('pointerdown', e => { if (e.target === stage) select(-1); });
  addEventListener('keydown', e => {
    if (document.body.dataset.view !== 'editor' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const it = L?.items[sel], d = e.shiftKey ? 30 : 6, m = {ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d]}[e.key], cmd = e.ctrlKey || e.metaKey;
    if (cmd && e.key.toLowerCase() === 'z') e.shiftKey ? travel(future, past) : travel(past, future); else if (cmd && e.key === 'y') travel(future, past);
    else if (it && m) { it.x += m[0]; it.y += m[1]; commit(); draw(); } else if (it && (e.key === 'Delete' || e.key === 'Backspace')) del(); else if (it && cmd && e.key === 'd') dup(); else if (it && e.key === 'Escape') select(-1); else return;
    e.preventDefault();
  });
  $('edUndo').onclick = () => travel(past, future); $('edRedo').onclick = () => travel(future, past); $('edAll').onclick = () => select(-1);
  $('edName').oninput = e => { L.name = e.target.value.trim() || 'My layout'; }; $('edName').onchange = commit;
  $('edDelete').onclick = e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to delete'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Delete layout'; }, 3500); return; } delete b.dataset.sure; b.textContent = 'Delete layout'; const gone = L; L = null; remove(gone); };
  return {open(layout) { L = layout; sel = -1; past = []; future = []; last = snap(); $('edName').value = L.name; buttons(); panel(); fit(); loadFonts(L).then(draw); }, close() { commit(); L = null; }};
}
