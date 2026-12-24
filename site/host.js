// The host's dashboard. Text from people is only ever set as text, never as HTML.
const app = document.getElementById('app');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat().filter(k => k != null && k !== false)); return e; };
const btn = (t, onclick, cls = '') => el('button', {type: 'button', textContent: t, onclick, className: cls});
const toast = t => { const e = document.getElementById('toast'); e.textContent = t; clearTimeout(toast.t); toast.t = setTimeout(() => { e.textContent = ''; }, 4000); };
const show = (...kids) => { app.replaceChildren(...kids.flat()); scrollTo(0, 0); };
async function call(path, body) {
  let r; try { r = await fetch('/api/' + path, body === undefined ? {} : {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)}); } catch { throw new Error('No connection. Try again.'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Try again.'), {status: r.status}); return d;
}
const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { if (e.status === 401) door('login'); toast(e.message); } };
const sure = (t, again, fn) => { const b = btn(t, () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = again; setTimeout(() => { delete b.dataset.sure; b.textContent = t; }, 4000); return; } guard(fn)(); }); return b; };
// The password is stretched here, so the server only ever receives the result.
async function stretch(email, password) {
  const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(password), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: t.encode('velvet-booth:' + email.trim().toLowerCase()), iterations: 600000}, k, 256);
  return btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const field = (label, props, hint) => { const i = el('input', props); return Object.assign(el('label', {}, label, i, hint && el('small', {textContent: hint})), {input: i}); };
const size = n => n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.ceil(n / 1e6) + ' MB', when = t => new Date(t).toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'});

/* sign in, sign up, recover */
function door(kind) {
  const up = kind === 'signup', lost = kind === 'recover', email = field('Email', {type: 'email', autocomplete: 'username', required: true, id: 'email'}), pass = field(lost ? 'New password' : 'Password', {type: 'password', id: 'password', autocomplete: kind === 'login' ? 'current-password' : 'new-password', required: true, minLength: kind === 'login' ? 1 : 10}, kind !== 'login' && 'At least 10 characters.');
  const extra = up ? field('Invite code', {id: 'invite', autocomplete: 'off', required: true}, 'From whoever runs this booth service.') : lost ? field('Recovery code', {id: 'recovery', autocomplete: 'off', required: true}, 'You were shown it when you signed up.') : null, bad = el('p', {className: 'bad'}), go = el('button', {className: 'main', textContent: up ? 'Create account' : lost ? 'Set new password' : 'Sign in'}); bad.setAttribute('role', 'alert');
  const form = el('form', {className: 'card slim', noValidate: false}, el('h1', {textContent: up ? 'Create your account' : lost ? 'Use your recovery code' : 'Host sign in'}), email, extra, pass, bad, go, el('div', {className: 'row'}, ...[['login', 'Sign in'], ['signup', 'Create an account'], ['recover', 'Forgot password']].filter(([k]) => k !== kind).map(([k, t]) => btn(t, () => door(k)))));
  form.onsubmit = async e => { e.preventDefault(); bad.textContent = ''; go.disabled = true;
    try { const m = email.input.value, d = await call(kind, {email: m, key: await stretch(m, pass.input.value), invite: up ? extra.input.value : undefined, recovery: lost ? extra.input.value : undefined}); d.recovery ? keepCode(d.recovery) : await home(); } catch (x) { bad.textContent = x.message; } go.disabled = false; };
  show(form); email.input.focus();
}
const keepCode = c => { const ok = el('input', {type: 'checkbox', id: 'kept'}), go = btn('Continue', guard(home), 'main'); go.disabled = true; ok.onchange = () => { go.disabled = !ok.checked; }; show(el('div', {className: 'card slim'}, el('h1', {textContent: 'Save your recovery code'}), el('p', {textContent: 'If you forget your password, this code is the only way back in. It is shown once.'}), el('div', {className: 'code', style: 'font-size:22px', textContent: c.match(/.{5}/g).join('-')}), el('label', {className: 'tick'}, ok, 'I have saved it somewhere safe'), go)); };

/* events */
async function home() {
  const me = await call('me'), name = field('Event name', {id: 'newevent', maxLength: 60, required: true, placeholder: 'Sam and Riley'});
  const form = el('form', {className: 'card'}, el('h2', {textContent: 'New event'}), name, el('button', {className: 'main', textContent: 'Create event'})); form.onsubmit = guard(async e => { e.preventDefault(); const {id} = await call('events', {name: name.input.value}); await event(id); });
  show(el('header', {className: 'top'}, el('h1', {textContent: 'Your events'}), el('div', {className: 'row'}, btn('Account', () => account(me)), btn('Sign out', guard(async () => { await call('logout', {}); door('login'); })))),
    el('div', {className: 'events'}, me.events.length ? me.events.map(e => { const b = btn('', guard(() => event(e.id))); b.append(el('b', {textContent: e.name}), el('span', {textContent: e.items === 1 ? '1 item' : e.items + ' items'})); return b; }) : el('p', {textContent: 'No events yet. Create one, then connect your booth to it.'})), form, el('p', {textContent: `${size(me.used)} of ${size(me.limit)} used`}));
}
function account(me) {
  const pass = field('Password', {type: 'password', id: 'password', autocomplete: 'current-password'});
  show(el('header', {className: 'top'}, el('h1', {textContent: 'Account'}), btn('Back', guard(home))), el('div', {className: 'card slim'}, el('p', {textContent: 'Signed in as ' + me.email}), el('h2', {textContent: 'Delete account'}), el('p', {textContent: 'This deletes every event, photo, and video you have online. Guest links stop working. Nothing can be restored.'}), pass, sure('Delete my account', 'Tap again to delete everything', async () => { await call('me/delete', {key: await stretch(me.email, pass.input.value)}); door('login'); toast('Account deleted'); })));
}
let polling = 0;
async function event(id) {
  const e = await call('events/' + id), path = 'events/' + id; clearInterval(polling);
  const name = el('input', {id: 'evname', value: e.name, maxLength: 60, onchange: guard(async () => { await call(path, {name: name.value}); title.textContent = name.value; toast('Saved'); })}), title = el('h1', {textContent: e.name});
  const keep = el('select', {id: 'keep'}, [[7, '1 week'], [30, '30 days'], [90, '90 days'], [365, '1 year']].map(([v, t]) => new Option(t, v, false, v === e.keep))); keep.onchange = guard(async () => { await call(path, {keep: +keep.value}); toast('Saved'); });
  const gal = el('input', {type: 'checkbox', id: 'gallery', checked: e.gallery}), galBox = el('div', {className: 'row'}), link = `${location.origin}/g/${e.slug}`;
  const drawGal = () => { if (!gal.checked) return galBox.replaceChildren(); const q = qrcode(0, 'M'); q.addData(link); q.make(); const qr = el('div', {className: 'qr'}); qr.append(new DOMParser().parseFromString(q.createSvgTag({cellSize: 4, margin: 2, scalable: true}), 'image/svg+xml').documentElement); galBox.replaceChildren(qr, el('a', {href: link, target: '_blank', textContent: 'Open the gallery'})); }; gal.onchange = guard(async () => { await call(path, {gallery: gal.checked}); drawGal(); }); drawGal();
  const booths = el('div', {className: 'events'}), codeBox = el('div'), connect = btn('Connect a booth', guard(async () => { const c = await call(path + '/booths', {}); codeBox.replaceChildren(el('div', {className: 'code', textContent: c.code.slice(0, 4) + ' ' + c.code.slice(4)}), el('p', {}, 'On the iPad, open ', el('b', {textContent: location.host + '/booth'}), ', tap Setup, and type this code. It lasts 15 minutes and works once.')); const n = on; clearInterval(polling); const t0 = Date.now(); polling = setInterval(async () => { if (!connect.isConnected || Date.now() - t0 > 9e5) return clearInterval(polling); const x = await call(path).catch(() => null); if (x && x.booths.filter(b => b.on).length > n) { clearInterval(polling); codeBox.replaceChildren(); drawBooths(x.booths); toast('Booth connected'); } }, 3000); }), 'main'); let on = 0;
  const drawBooths = list => { list = list.filter(b => b.on); on = list.length; booths.replaceChildren(...list.map((b, i) => el('div', {className: 'top'}, el('span', {textContent: `Booth ${i + 1}, last seen ${when(b.seen)}`}), sure('Disconnect', 'Tap again', async () => { await call(`booths/${b.id}/delete`, {}); await event(id); })))); if (!list.length) booths.append(el('p', {className: 'soft', textContent: 'No booth is connected yet.'})); }; drawBooths(e.booths);
  const grid = el('div', {className: 'grid'}), more = btn('Older', guard(async () => { const x = await call(`${path}?before=${last}`); add(x); })); let last = 0;
  const add = x => { for (const i of x.items) { const vid = i.type.startsWith('video'), src = '/f/' + i.id, fig = el('figure', {}, el('a', {href: '/p/' + i.id, target: '_blank', className: vid ? 'film' : ''}, vid ? el('video', {src: src + '#t=0.5', muted: true, playsInline: true, preload: 'metadata'}) : el('img', {src, alt: 'Booth photo', loading: 'lazy'})), el('figcaption', {}, el('span', {textContent: i.kind === 'message' ? 'Message' + (i.name ? ' from ' + i.name : '') : when(i.created)}), sure('Delete', 'Sure?', async () => { await call(`items/${i.id}/delete`, {}); fig.remove(); }))); grid.append(fig); last = i.created; } more.hidden = !x.more; }; add(e);
  show(el('header', {className: 'top'}, title, btn('All events', guard(home))), el('div', {className: 'cols'},
    el('section', {className: 'card'}, el('h2', {textContent: 'Booth'}), booths, codeBox, connect), el('section', {className: 'card'}, el('h2', {textContent: 'Settings'}), el('label', {}, 'Event name', name), el('label', {}, 'Keep photos online for', keep), el('label', {className: 'tick'}, gal, 'Event gallery'), el('small', {textContent: 'Anyone with the gallery link sees every photo, GIF and video from this event, but not video messages. Guests can hide theirs.'}), galBox)),
    el('h2', {textContent: 'Photos and videos'}), e.items.length ? grid : el('p', {textContent: 'Nothing yet. Photos appear here as guests finish them.'}), more, el('div', {}, sure('Delete this event', 'Tap again to delete it all', async () => { await call(path + '/delete', {}); await home(); toast('Event deleted'); })));
}
home().catch(() => door('login'));
