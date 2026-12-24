// Terms, surveys and signatures.
const KINDS = {choice: 'Pick one', many: 'Pick several', stars: 'Star rating', text: 'Short answer', email: 'Email address'};
const TERMS = 'By using this booth you agree that we can take, print and keep your photos and videos for this event. They are stored on this device.\n\nIf you are under 18, ask a parent or guardian first.\n\nIf you want your photos deleted, tell the host.';
const TERMS_ONLINE = TERMS.replace('They are stored on this device.', 'They are stored on this device and online, where you open your own with a private link. If the event has a shared gallery, your photos can appear in it.').replace('tell the host.', 'use the delete button on your private page, and tell the host.');
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const press = (text, onclick, cls = 'quiet') => make('button', {type: 'button', textContent: text, className: cls, onclick});

/* signatures are kept as pen strokes, so they stay sharp at any size and can take any colour */
function signBounds(lines) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const l of lines) for (const [x, y] of l) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a - 8, b - 8, c - a + 16, d - b + 16]; }
function drawSign(c, lines, w, h, color) {
  if (!lines?.length) return; const [x, y, W, H] = signBounds(lines), k = Math.min(w / W, h / H); c.save(); c.scale(k, k); c.translate(-x - W / 2, -y - H / 2);
  c.strokeStyle = c.fillStyle = color; c.lineWidth = 6; c.lineCap = c.lineJoin = 'round';
  for (const l of lines) { if (l.length < 3) { c.beginPath(); c.arc(l[0][0], l[0][1], 4, 0, 7); c.fill(); continue; } c.beginPath(); c.moveTo(...l[0]); for (let i = 1; i < l.length - 1; i++) c.quadraticCurveTo(...l[i], (l[i][0] + l[i + 1][0]) / 2, (l[i][1] + l[i + 1][1]) / 2); c.lineTo(...l.at(-1)); c.stroke(); }
  c.restore();
}
const SAMPLE_SIGN = [Array.from({length: 60}, (_, i) => [40 + i * 7 + Math.sin(i * .55) * 26, 130 - Math.cos(i * .55) * (52 - i * .6)]), [[60, 196], [200, 186], [430, 178]]];
function signPad(label, onchange = () => {}) {
  const cv = make('canvas', {width: 640, height: 280, className: 'pad', ariaLabel: label}), c = cv.getContext('2d'); let lines = [], now = null;
  const paint = () => { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, 640, 280); c.fillStyle = '#2a061033'; c.fillRect(40, 214, 560, 3); if (!lines.length) { c.fillStyle = '#2a061088'; c.font = '600 26px Figtree, sans-serif'; c.textAlign = 'center'; c.fillText('Sign here with your finger', 320, 130); return; }
    const [x, y, w, h] = signBounds(lines); c.translate(x + w / 2, y + h / 2); drawSign(c, lines, w, h, '#1b0710'); };
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.x) * 640 / r.width, (e.clientY - r.y) * 280 / r.height]; };
  cv.setAttribute('role', 'img');
  cv.addEventListener('pointerdown', e => { if (now) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); now = e.pointerId; lines.push([at(e)]); paint(); });
  cv.addEventListener('pointermove', e => { if (e.pointerId !== now) return; const l = lines.at(-1); for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = at(q), z = l.at(-1); if (Math.hypot(p[0] - z[0], p[1] - z[1]) > 3) l.push(p.map(v => Math.round(v * 10) / 10)); } paint(); });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (e.pointerId === now) { now = null; onchange(); } });
  paint(); return {el: cv, lines: () => lines, set(l) { lines = l || []; paint(); onchange(); }};
}

/* one question at a time; resolves with the answers, or null if the guest left */
function askSurvey(box, questions, sound) {
  let i = 0, stop; const got = questions.map(() => '');
  const p = new Promise(done => {
    stop = () => done(null);
    const show = dir => {
      const q = questions[i], last = i === questions.length - 1, msg = make('p', {className: 'note'}); msg.setAttribute('role', 'alert');
      const next = () => {
        const v = got[i]; if (q.must && !(Array.isArray(v) ? v.length : v)) { msg.textContent = 'This one needs an answer.'; return; }
        if (q.kind === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { msg.textContent = 'That email address looks incomplete.'; return; }
        sound(); if (last) done(got); else { i++; show(1); }
      };
      const go = press('', next, 'main'), label = () => { const v = got[i]; go.textContent = !q.must && !(Array.isArray(v) ? v.length : v) ? 'Skip' : last ? 'See my print' : 'Next'; };
      let body;
      if (q.kind === 'choice' || q.kind === 'many') {
        body = make('div', {className: 'answers'}); body.setAttribute('role', q.kind === 'choice' ? 'radiogroup' : 'group');
        for (const o of q.options) { const b = press(o, () => { if (q.kind === 'choice') got[i] = o; else { const s = new Set(got[i] || []); s.has(o) ? s.delete(o) : s.add(o); got[i] = [...s]; } mark(); label(); msg.textContent = ''; sound(); }); b.dataset.o = o; b.setAttribute('role', q.kind === 'choice' ? 'radio' : 'checkbox'); body.append(b); }
        const mark = () => { for (const b of body.children) b.setAttribute('aria-checked', q.kind === 'choice' ? got[i] === b.dataset.o : (got[i] || []).includes(b.dataset.o)); }; mark();
      } else if (q.kind === 'stars') {
        body = make('div', {className: 'stars'}); body.setAttribute('role', 'radiogroup');
        for (let n = 1; n <= 5; n++) { const b = press('', () => { got[i] = n; mark(); label(); msg.textContent = ''; sound(); }); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.700 7.300.8-5.400 5 1.500 7.200L12 17.900l-6.500 3.600L7 14.300l-5.400-5 7.300-.8z"/></svg>'; b.ariaLabel = n + (n > 1 ? ' stars' : ' star'); b.setAttribute('role', 'radio'); body.append(b); }
        const mark = () => [...body.children].forEach((b, n) => { b.classList.toggle('lit', n < got[i]); b.setAttribute('aria-checked', got[i] === n + 1); }); mark();
      } else { body = make('input', {type: q.kind === 'email' ? 'email' : 'text', maxLength: 120, value: got[i], autocomplete: 'off', autocapitalize: q.kind === 'email' ? 'none' : 'sentences', ariaLabel: q.ask, oninput: e => { got[i] = e.target.value.trim(); label(); msg.textContent = ''; }, onkeydown: e => { if (e.key === 'Enter') next(); }}); }
      label();
      const card = make('div', {className: 'qcard'}, make('p', {className: 'note', textContent: questions.length > 1 ? `Question ${i + 1} of ${questions.length}` : 'One quick question'}), make('h2', {textContent: q.ask}), body, msg, make('div', {className: 'row'}, ...(i ? [press('Back', () => { i--; show(-1); })] : []), go));
      box.replaceChildren(card); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) card.animate([{transform: `translateX(${dir * 90}px)`, opacity: 0}, {transform: 'none', opacity: 1}], {duration: 380, easing: 'cubic-bezier(.2,1.2,.4,1)'});
    };
    show(1);
  });
  return {done: p, stop};
}

const flat = a => Array.isArray(a) ? a.join('; ') : String(a ?? '');
function toCSV(list, terms) {
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }; // a leading quote stops spreadsheets running an answer as a formula
  const asks = [...new Set(list.flatMap(r => r.answers.map(a => a.ask)))];
  const rows = [['Date and time', 'Agreed to terms', 'Signed', 'Can use photos to promote', ...asks, 'Files']];
  for (const r of list) rows.push([new Date(r.id).toLocaleString(), r.terms ? 'Yes' : 'Not asked', r.terms?.sign ? 'Yes' : 'No', r.terms ? r.terms.share == null ? 'Not asked' : r.terms.share ? 'Yes' : 'No' : 'Not asked', ...asks.map(q => flat(r.answers.find(a => a.ask === q)?.answer)), r.files.join('; ')]);
  return '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n');
}
function toAgreements(list, title) {
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  return `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Agreements</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;color:#111}section{border-top:1px solid #999;padding:20px 0;break-inside:avoid}img{height:90px;display:block}p{white-space:pre-wrap}</style><h1>Agreements for ${esc(title)}</h1>` + list.filter(r => r.terms).map(r => {
    let pic = ''; if (r.terms.sign) { const c = make('canvas', {width: 480, height: 180}), x = c.getContext('2d'); x.translate(240, 90); drawSign(x, r.terms.sign, 460, 160, '#111'); pic = `<img alt="Signature" src="${c.toDataURL()}">`; }
    return `<section><strong>${esc(new Date(r.terms.at).toLocaleString())}</strong><p>${esc(r.terms.text)}</p>${r.terms.share == null ? '' : `<p>Can use photos to promote: ${r.terms.share ? 'Yes' : 'No'}</p>`}${pic || '<p>Agreed by touch, no signature asked.</p>'}<small>${esc(r.files.join(', '))}</small></section>`; }).join('') + '</html>';
}

/* the host's screen: questions, terms, answers */
function makeForms({$, set, store, records, clear, saveFile, toast, hostVideo, say}) {
  const box = $('formBody'); let tab = 'help', open = -1;
  const lbl = (t, ...e) => make('label', {}, t, ...e), tick = (t, key, after = () => {}) => { const i = make('input', {type: 'checkbox', checked: set[key], id: 'f-' + key}); i.onchange = () => { set[key] = i.checked; store(); after(); }; const l = make('label', {className: 'check'}, i, t); return l; };
  const voices = () => { const e = $('f-voiceName'); if (!e) return; e.replaceChildren(new Option('Automatic', ''), ...Voice.all().map(v => new Option(`${v.name} (${v.lang})`, v.name))); e.value = set.voiceName; if (e.selectedIndex < 0) e.selectedIndex = 0; };
  try { speechSynthesis.addEventListener('voiceschanged', voices); } catch {}
  const views = {
    help() {
      const names = {modes: 'Choosing what to make', deck: 'Filters, scenes and props', shutter: 'Taking the photo', end: 'Last step'}, pick = make('select', {id: 'f-voiceName', onchange: () => { set.voiceName = pick.value; store(); }}); setTimeout(voices);
      return [tick('Show guests how the booth works when the curtain opens', 'help'), make('div', {className: 'sum'}, make('h3', {textContent: 'Welcome video'}), hostVideo, make('p', {className: 'note', textContent: 'Film yourself or a host saying hello. It plays first, with sound. Leave it empty to go straight to the steps.'})),
        ...Object.keys(HELP).map(k => lbl(names[k], make('input', {id: 'f-help-' + k, maxLength: 90, value: set.helpText[k] ?? '', oninput: e => { set.helpText[k] = e.target.value; store(); }}))), make('p', {className: 'note', textContent: 'Clear a box to leave that step out.'}),
        ...(Voice.ok ? [tick('Read the steps and pose ideas aloud', 'voice'), lbl('Voice', pick), press('Hear it', () => say(set.helpText.modes || HELP.modes))] : [make('p', {className: 'note', textContent: 'This browser cannot read text aloud.'})])];
    },
    ask() {
      const list = make('div', {className: 'qlist'});
      set.questions.forEach((q, i) => {
        if (i !== open) { list.append(make('div', {className: 'qrow'}, make('b', {textContent: q.ask || 'New question'}), make('span', {textContent: KINDS[q.kind] + (q.must ? ', required' : '')}), press('Edit', () => { open = i; draw(); }))); return; }
        const kind = make('select', {id: 'q-kind'}); for (const k in KINDS) kind.append(new Option(KINDS[k], k, false, k === q.kind)); kind.onchange = () => { q.kind = kind.value; if (/choice|many/.test(q.kind) && !q.options.length) q.options = ['Yes', 'No']; store(); draw(); };
        const must = make('input', {type: 'checkbox', checked: q.must, id: 'q-must'}); must.onchange = () => { q.must = must.checked; store(); };
        const swap = d => { const j = i + d; if (j < 0 || j >= set.questions.length) return; [set.questions[i], set.questions[j]] = [set.questions[j], q]; open = j; store(); draw(); };
        list.append(make('div', {className: 'qrow edit'}, lbl('Question', make('input', {id: 'q-ask', value: q.ask, maxLength: 100, oninput: e => { q.ask = e.target.value.trim(); store(); }})), lbl('Kind of answer', kind),
          ...(/choice|many/.test(q.kind) ? [lbl('Choices, one on each line', make('textarea', {id: 'q-options', rows: 4, maxLength: 400, value: q.options.join('\n'), oninput: e => { q.options = [...new Set(e.target.value.split('\n').map(s => s.trim()).filter(Boolean))].slice(0, 8); store(); }}))] : []),
          make('label', {className: 'check'}, must, 'Guests must answer'), make('div', {className: 'row'}, press('Move up', () => swap(-1)), press('Move down', () => swap(1)), press('Remove', () => { set.questions.splice(i, 1); open = -1; store(); draw(); }), press('Done', () => { open = -1; draw(); }, 'main'))));
      });
      const add = press('Add a question', () => { set.questions.push({ask: '', kind: 'choice', options: ['Yes', 'No'], must: false}); open = set.questions.length - 1; store(); draw(); $('q-ask').focus(); });
      return [tick('Ask guests these questions after their photos', 'survey'), list, ...(set.questions.length < 8 ? [add] : []), make('p', {className: 'note', textContent: 'To print an answer, open a layout, add text, and choose Answer.'}), tick('Let guests sign their prints', 'signing')];
    },
    terms() {
      return [tick('Show these terms before the camera opens', 'terms'), lbl('Your terms', make('textarea', {id: 'f-termsText', rows: 9, maxLength: 3000, value: set.termsText, oninput: e => { set.termsText = e.target.value; store(); }})), tick('Guests sign to agree', 'termsSign'), tick('Also ask if you can use their photos to promote. Guests can say no and still use the booth.', 'share'), make('p', {className: 'note', textContent: 'The starting text is only an example. Have someone who knows your local rules check your wording, above all if children will use the booth.'})];
    },
    answers() {
      const r = records(), kids = [make('p', {className: 'big', textContent: r.length ? `${r.length} ${r.length === 1 ? 'guest session' : 'guest sessions'}` : 'No answers yet. They appear here after guests finish a print.'})]; if (!r.length) return kids;
      for (const ask of [...new Set(r.flatMap(x => x.answers.map(a => a.ask)))]) {
        const a = r.map(x => x.answers.find(q => q.ask === ask)).filter(q => q && flat(q.answer)), g = make('div', {className: 'sum'}, make('h3', {textContent: ask}));
        if (!a.length) g.append(make('p', {className: 'note', textContent: 'Everyone skipped this one.'}));
        else if (/choice|many|stars/.test(a[0].kind)) { const n = {}; for (const q of a) for (const v of [].concat(q.answer)) n[v] = (n[v] || 0) + 1; if (a[0].kind === 'stars') g.append(make('p', {textContent: `${(a.reduce((s, q) => s + q.answer, 0) / a.length).toFixed(1)} out of 5`}));
          for (const [k, v] of Object.entries(n).sort((x, y) => a[0].kind === 'stars' ? y[0] - x[0] : y[1] - x[1])) { const bar = make('i'); bar.style.width = v / a.length * 100 + '%'; g.append(make('div', {className: 'bar'}, make('span', {textContent: a[0].kind === 'stars' ? k + ' stars' : k}), make('u', {}, bar), make('b', {textContent: v}))); } }
        else g.append(...a.slice(0, 5).map(q => make('p', {className: 'said', textContent: q.answer})), ...(a.length > 5 ? [make('p', {className: 'note', textContent: `And ${a.length - 5} more in the spreadsheet.`})] : []));
        kids.push(g);
      }
      const agreed = r.filter(x => x.terms), day = new Date().toISOString().slice(0, 10), wipe = press('Delete all answers', () => { if (!wipe.dataset.sure) { wipe.dataset.sure = 1; wipe.textContent = 'Tap again to delete'; setTimeout(() => { delete wipe.dataset.sure; wipe.textContent = 'Delete all answers'; }, 3500); return; } clear(); draw(); });
      if (agreed.length) kids.push(make('p', {textContent: `${agreed.length} agreed to the terms${agreed.some(x => x.terms.share != null) ? `, and ${agreed.filter(x => x.terms.share).length} said yes to promotion` : ''}.`}));
      kids.push(make('div', {className: 'row'}, press('Save spreadsheet', () => saveFile(`answers-${day}.csv`, new Blob([toCSV(r)], {type: 'text/csv'})), 'main'), ...(agreed.length ? [press('Save agreements', () => saveFile(`agreements-${day}.html`, new Blob([toAgreements(r, set.title)], {type: 'text/html'})))] : []), wipe));
      return kids;
    },
  };
  const draw = () => { document.querySelectorAll('#formTabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.form === tab)); box.replaceChildren(...views[tab]()); };
  document.querySelectorAll('#formTabs button').forEach(b => b.onclick = () => { tab = b.dataset.form; open = -1; draw(); });
  return {draw};
}
