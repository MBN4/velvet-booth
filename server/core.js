// Velvet online: host accounts, booth uploads, and a private page for every guest's print.
import {guestPage, missingPage, galleryPage, plainPage} from './pages.js';

const DAY = 864e5, EXT = {'image/jpeg': 'jpg', 'image/gif': 'gif', 'video/mp4': 'mp4', 'video/webm': 'webm'}, MAX_FILE = 95e6, KEEP = [7, 30, 90, 365];
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const secret = (n = 16) => b64(crypto.getRandomValues(new Uint8Array(n)));
const hash = async s => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return !d; };
const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no look-alike letters
const code = n => { let s = ''; while (s.length < n) for (const v of crypto.getRandomValues(new Uint8Array(n))) if (v < 248 && s.length < n) s += CODE[v % 31]; return s; };
const LINK = /^[A-Za-z0-9_-]{22}$/, clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

const GUARD = {'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'x-robots-tag': 'noindex, nofollow'};
const json = (o, status = 200, more = {}) => new Response(JSON.stringify(o), {status, headers: {'content-type': 'application/json', 'cache-control': 'no-store', ...GUARD, ...more}});
const html = (s, status = 200) => new Response(s, {status, headers: {'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; img-src 'self' blob:; media-src 'self' blob:; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", ...GUARD}});
class Stop extends Error { constructor(status, message) { super(message); this.status = status; } }
const no = (status, message) => { throw new Stop(status, message); };

/* limits how often something can be tried; counts first, so parallel guesses cannot slip through */
async function limit(env, key, most, minutes) {
  const now = Date.now(), r = await env.DB.prepare('INSERT INTO tries (k, n, until) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN tries.until < ?3 THEN 1 ELSE tries.n + 1 END, until = CASE WHEN tries.until < ?3 THEN ?2 ELSE tries.until END RETURNING n').bind(await hash(key), now + minutes * 6e4, now).first();
  if (r.n > most) no(429, `Too many tries. Wait ${minutes} minutes and try again.`);
}
const from = q => q.headers.get('x-real-ip') || 'local';

/* sessions */
const COOKIE = '__Host-velvet', cookie = (v, age) => `${COOKIE}=${v}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}`;
async function signIn(env, host) { const t = secret(32); await env.DB.prepare('INSERT INTO sessions VALUES (?, ?, ?)').bind(await hash(t), host, Date.now() + 30 * DAY).run(); return {'set-cookie': cookie(t, 30 * 86400)}; }
const sessionOf = q => q.headers.get('cookie')?.match(/(?:^|; )__Host-velvet=([\w-]+)/)?.[1];
async function hostOf(q, env) { const t = sessionOf(q), r = t && await env.DB.prepare('SELECT h.id, h.email, h.salt, h.pass FROM sessions s JOIN hosts h ON h.id = s.host WHERE s.id = ? AND s.expires > ?').bind(await hash(t), Date.now()).first(); return r || no(401, 'Sign in first.'); }
async function eventOf(env, host, id) { return await env.DB.prepare('SELECT * FROM events WHERE id = ? AND host = ?').bind(id, host.id).first() || no(404, 'That event is not here.'); }
async function boothOf(q, env) { const t = q.headers.get('authorization')?.match(/^Bearer ([\w-]{43})$/)?.[1], r = t && await env.DB.prepare('SELECT b.id AS booth, e.* FROM booths b JOIN events e ON e.id = b.event WHERE b.token = ?').bind(await hash(t)).first(); return r || no(401, 'This booth is not connected.'); }

// Browsers stretch the password (600,000 rounds of PBKDF2) before sending it, so the server never sees it.
const goodKey = k => typeof k === 'string' && /^[\w-]{43}$/.test(k) ? k : no(400, 'That password could not be read.');
const mail = e => { e = clean(e, 200).toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : no(400, 'Check the email address.'); };
const seal = (salt, key) => hash(salt + '.' + key);

/* deletes files first, then their rows, a batch at a time */
const keyOf = i => `${i.event}/${i.id}`;
async function purge(env, where, ...args) {
  for (;;) { const {results} = await env.DB.prepare(`SELECT i.id, i.event FROM items i JOIN events e ON e.id = i.event WHERE ${where} LIMIT 90`).bind(...args).all(); if (!results.length) return;
    await env.FILES.remove(results.map(keyOf)); await env.DB.prepare(`DELETE FROM items WHERE id IN (${results.map(() => '?').join()})`).bind(...results.map(r => r.id)).run(); }
}
const ALIVE = 'i.created + e.keep * 86400000 > ?';
const itemOf = (env, id) => LINK.test(id) ? env.DB.prepare(`SELECT i.*, e.name AS title, e.keep, e.gallery, e.slug FROM items i JOIN events e ON e.id = i.event WHERE i.id = ? AND ${ALIVE}`).bind(id, Date.now()).first() : null;

async function sendFile(q, env, item, save) {
  const range = q.headers.get('range'), m = range?.match(/^bytes=(\d*)-(\d*)$/); let part = null;
  if (m && (m[1] || m[2])) { const a = m[1] ? +m[1] : Math.max(0, item.bytes - +m[2]), z = m[1] && m[2] ? Math.min(+m[2], item.bytes - 1) : item.bytes - 1; if (a > z) return new Response(null, {status: 416, headers: {'content-range': `bytes */${item.bytes}`, ...GUARD}}); part = [a, z]; }
  const f = q.method === 'HEAD' ? null : await env.FILES.read(keyOf(item), part); if (!f && q.method !== 'HEAD') no(404, 'That file is not here.');
  const h = {'content-type': item.type, 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=300', 'content-length': String(part ? part[1] - part[0] + 1 : item.bytes), ...GUARD};
  if (part) h['content-range'] = `bytes ${part[0]}-${part[1]}/${item.bytes}`; if (save) h['content-disposition'] = `attachment; filename="photo-booth-${item.created}.${EXT[item.type]}"`;
  return new Response(f, {status: part ? 206 : 200, headers: h});
}

const body = async q => { if (+q.headers.get('content-length') > 2e4) no(413, 'That is too long.'); try { const o = await q.json(); if (o && typeof o === 'object') return o; } catch {} no(400, 'That request could not be read.'); };

async function mayUpload(env, e, id, d) {
  const bytes = +d.bytes; if (!LINK.test(id)) no(400, 'That link is not valid.'); if (!Object.hasOwn(EXT, d.type)) no(415, 'That kind of file cannot be uploaded.'); if (!Number.isInteger(bytes) || bytes < 1) no(411, 'The file is empty.'); if (bytes > MAX_FILE) no(413, 'That file is too big.');
  const was = await env.DB.prepare('SELECT event FROM items WHERE id = ?').bind(id).first(); if (was) { if (was.event !== e.id) no(409, 'That link is taken.'); return {done: true}; }
  const {used} = await env.DB.prepare('SELECT COALESCE(SUM(i.bytes), 0) AS used FROM items i JOIN events e ON e.id = i.event WHERE e.host = ?').bind(e.host).first(); if (used + bytes > +env.MAX_GB_PER_HOST * 1e9) no(507, 'Online storage is full.');
  return {key: keyOf({event: e.id, id})};
}

/* what each address does; the name after a colon is passed in */
const API = {
  async 'POST /api/signup'(q, env) {
    const d = await body(q); await limit(env, 'signup ' + from(q), 10, 15); if (!env.INVITE_CODE) no(403, 'Sign-up is closed. Set an INVITE_CODE to open it.'); if (!same(await hash(clean(d.invite, 80)), await hash(env.INVITE_CODE))) no(403, 'That invite code is not right.');
    const email = mail(d.email), key = goodKey(d.key), id = secret(), salt = secret(), recovery = code(20);
    const r = await env.DB.prepare('INSERT INTO hosts VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(id, email, salt, await seal(salt, key), await hash(recovery), Date.now()).run(); if (!r.meta.changes) no(409, 'There is already an account with that email.');
    return json({recovery}, 200, await signIn(env, id));
  },
  async 'POST /api/login'(q, env) {
    const d = await body(q), email = mail(d.email), key = goodKey(d.key); await limit(env, 'login ' + from(q), 30, 15); await limit(env, 'login ' + email, 10, 15);
    const h = await env.DB.prepare('SELECT * FROM hosts WHERE email = ?').bind(email).first(), ok = same(await seal(h?.salt || 'none', key), h?.pass || ''); if (!h || !ok) no(401, 'That email and password do not match.');
    await env.DB.prepare('DELETE FROM tries WHERE k = ?').bind(await hash('login ' + email)).run(); return json({ok: true}, 200, await signIn(env, h.id));
  },
  async 'POST /api/recover'(q, env) {
    const d = await body(q), email = mail(d.email), key = goodKey(d.key); await limit(env, 'recover ' + from(q), 10, 15); await limit(env, 'recover ' + email, 10, 15);
    const recovery = code(20), salt = secret(), h = await env.DB.prepare('UPDATE hosts SET salt = ?, pass = ?, recovery = ? WHERE email = ? AND recovery = ? RETURNING id').bind(salt, await seal(salt, key), await hash(recovery), email, await hash(clean(d.recovery, 40).toUpperCase().replace(/[^A-Z0-9]/g, ''))).first(); if (!h) no(401, 'That email and recovery code do not match.');
    await env.DB.prepare('DELETE FROM sessions WHERE host = ?').bind(h.id).run(); return json({recovery}, 200, await signIn(env, h.id));
  },
  async 'POST /api/logout'(q, env) { const t = sessionOf(q); if (t) await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(await hash(t)).run(); return json({ok: true}, 200, {'set-cookie': cookie('', 0)}); },
  async 'GET /api/me'(q, env) {
    const h = await hostOf(q, env), {results} = await env.DB.prepare('SELECT e.id, e.name, e.created, COUNT(i.id) AS items, COALESCE(SUM(i.bytes), 0) AS bytes FROM events e LEFT JOIN items i ON i.event = e.id WHERE e.host = ? GROUP BY e.id ORDER BY e.created DESC').bind(h.id).all();
    return json({email: h.email, events: results, used: results.reduce((n, e) => n + e.bytes, 0), limit: +env.MAX_GB_PER_HOST * 1e9});
  },
  async 'POST /api/me/delete'(q, env) {
    const h = await hostOf(q, env), d = await body(q); await limit(env, 'close ' + h.id, 10, 15); if (!same(await seal(h.salt, goodKey(d.key)), h.pass)) no(403, 'That password is not right.');
    await env.DB.prepare('DELETE FROM booths WHERE event IN (SELECT id FROM events WHERE host = ?)').bind(h.id).run(); await purge(env, 'e.host = ?', h.id); await env.DB.prepare('DELETE FROM hosts WHERE id = ?').bind(h.id).run(); return json({ok: true}, 200, {'set-cookie': cookie('', 0)});
  },
  async 'POST /api/events'(q, env) {
    const h = await hostOf(q, env), d = await body(q), name = clean(d.name, 60) || no(400, 'Give the event a name.'), id = secret(); const {n} = await env.DB.prepare('SELECT COUNT(*) AS n FROM events WHERE host = ?').bind(h.id).first(); if (n >= 200) no(403, 'That is the most events one account can have.');
    await env.DB.prepare('INSERT INTO events (id, host, name, slug, created) VALUES (?, ?, ?, ?, ?)').bind(id, h.id, name, secret(), Date.now()).run(); return json({id});
  },
  async 'GET /api/events/:id'(q, env, id) {
    const h = await hostOf(q, env), e = await eventOf(env, h, id), before = +new URL(q.url).searchParams.get('before') || 9e15;
    const [items, booths] = await env.DB.batch([env.DB.prepare('SELECT id, type, kind, name, shown, created FROM items WHERE event = ? AND created < ? ORDER BY created DESC LIMIT 60').bind(id, before), env.DB.prepare('SELECT id, seen, created, (token IS NOT NULL) AS on_, code_until FROM booths WHERE event = ? AND (token IS NOT NULL OR code_until > ?) ORDER BY created').bind(id, Date.now())]);
    return json({id, name: e.name, slug: e.slug, gallery: !!e.gallery, keep: e.keep, items: items.results, booths: booths.results.map(b => ({id: b.id, seen: b.seen, on: !!b.on_})), more: items.results.length === 60});
  },
  async 'POST /api/events/:id'(q, env, id) {
    const h = await hostOf(q, env), e = await eventOf(env, h, id), d = await body(q), keep = d.keep === undefined ? e.keep : KEEP.includes(+d.keep) ? +d.keep : no(400, 'Choose how long to keep photos.');
    await env.DB.prepare('UPDATE events SET name = ?, gallery = ?, keep = ? WHERE id = ?').bind(d.name === undefined ? e.name : clean(d.name, 60) || e.name, d.gallery === undefined ? e.gallery : d.gallery ? 1 : 0, keep, id).run(); return json({ok: true});
  },
  async 'POST /api/events/:id/delete'(q, env, id) { const h = await hostOf(q, env); await eventOf(env, h, id); await env.DB.prepare('DELETE FROM booths WHERE event = ?').bind(id).run(); await purge(env, 'i.event = ?', id); await env.DB.prepare('DELETE FROM events WHERE id = ?').bind(id).run(); return json({ok: true}); },
  async 'POST /api/events/:id/booths'(q, env, id) {
    const h = await hostOf(q, env); await eventOf(env, h, id); const c = code(8), until = Date.now() + 15 * 6e4;
    await env.DB.batch([env.DB.prepare('DELETE FROM booths WHERE event = ? AND token IS NULL').bind(id), env.DB.prepare('INSERT INTO booths (id, event, code, code_until, created) VALUES (?, ?, ?, ?, ?)').bind(secret(), id, await hash(c), until, Date.now())]); return json({code: c, until});
  },
  async 'POST /api/booths/:id/delete'(q, env, id) { const h = await hostOf(q, env), r = await env.DB.prepare('DELETE FROM booths WHERE id = ? AND event IN (SELECT id FROM events WHERE host = ?)').bind(id, h.id).run(); if (!r.meta.changes) no(404, 'That booth is not here.'); return json({ok: true}); },
  async 'POST /api/items/:id/delete'(q, env, id) { const h = await hostOf(q, env), i = await env.DB.prepare('SELECT i.id FROM items i JOIN events e ON e.id = i.event WHERE i.id = ? AND e.host = ?').bind(id, h.id).first(); if (!i) no(404, 'That is already gone.'); await purge(env, 'i.id = ?', id); return json({ok: true}); },

  /* the booth itself */
  async 'POST /api/pair'(q, env) {
    const d = await body(q); await limit(env, 'pair ' + from(q), 12, 15); const t = secret(32), c = clean(d.code, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const b = await env.DB.prepare('UPDATE booths SET token = ?, code = NULL, seen = ? WHERE code = ? AND code_until > ? RETURNING event').bind(await hash(t), Date.now(), await hash(c), Date.now()).first(); if (!b) no(404, 'That code did not work. Codes last 15 minutes and work once.');
    const e = await env.DB.prepare('SELECT * FROM events WHERE id = ?').bind(b.event).first(); return json({token: t, event: e.id, name: e.name, keep: e.keep, gallery: e.gallery ? e.slug : ''});
  },
  async 'GET /api/booth'(q, env) { const e = await boothOf(q, env); await env.DB.prepare('UPDATE booths SET seen = ? WHERE id = ?').bind(Date.now(), e.booth).run(); return json({event: e.id, name: e.name, keep: e.keep, gallery: e.gallery ? e.slug : ''}); },
  async 'POST /api/booth/leave'(q, env) { const e = await boothOf(q, env); await env.DB.prepare('DELETE FROM booths WHERE id = ?').bind(e.booth).run(); return json({ok: true}); },
  // Sending a print takes three steps: ask, put the file straight into storage, then confirm. Each can be repeated safely.
  async 'POST /api/upload/:id'(q, env, id) { const e = await boothOf(q, env); return json(await mayUpload(env, e, id, await body(q))); },
  async 'POST /api/upload/:id/sign'(q, env, id) {
    const e = await boothOf(q, env), d = await body(q); if (d.type !== 'blob.generate-presigned-url') no(400, 'That request could not be read.'); let want = {}; try { want = JSON.parse(d.payload.clientPayload); } catch {}
    const r = await mayUpload(env, e, id, want); if (r.done || d.payload.pathname !== r.key) no(409, 'That is already here.'); return json(await env.FILES.permit(q, d, r.key, want.type, want.bytes));
  },
  async 'POST /api/upload/:id/done'(q, env, id) {
    const e = await boothOf(q, env), d = await body(q); if (!LINK.test(id)) no(400, 'That link is not valid.'); const key = keyOf({event: e.id, id}), f = await env.FILES.info(key); if (!f) no(425, 'The file has not arrived yet.');
    if (!EXT[f.contentType] || f.size > MAX_FILE) { await env.FILES.remove([key]); no(415, 'That kind of file cannot be uploaded.'); }
    const r = await env.DB.batch([env.DB.prepare('INSERT INTO items (id, pub, event, type, kind, name, bytes, created) SELECT ?1, ?2, e.id, ?3, ?4, ?5, ?6::bigint, ?7::bigint FROM events e WHERE e.id = ?8 ON CONFLICT(id) DO NOTHING').bind(id, secret(), f.contentType, d.kind === 'message' ? 'message' : 'print', clean(d.name, 40), f.size, Date.now(), e.id), env.DB.prepare('SELECT event FROM items WHERE id = ?').bind(id), env.DB.prepare('UPDATE booths SET seen = ? WHERE id = ?').bind(Date.now(), e.booth)]);
    if (r[1].results[0]?.event !== e.id) { await env.FILES.remove([key]); no(409, 'That link is taken.'); } return json({ok: true});
  },

  /* the guest, who is known only by holding the private link */
  async 'GET /api/p/:id'(q, env, id) { return json({ready: !!await itemOf(env, id)}); },
  async 'POST /api/p/:id/delete'(q, env, id) { if (!await itemOf(env, id)) no(404, 'That is already gone.'); await purge(env, 'i.id = ?', id); return json({ok: true}); },
  async 'POST /api/p/:id/shown'(q, env, id) { if (!await itemOf(env, id)) no(404, 'That is already gone.'); const d = await body(q); await env.DB.prepare('UPDATE items SET shown = ? WHERE id = ?').bind(d.shown ? 1 : 0, id).run(); return json({ok: true}); },
};
const ROUTES = Object.entries(API).map(([k, fn]) => { const [method, path] = k.split(' '); return {method, fn, re: new RegExp('^' + path.replace(/:\w+/, '([\\w-]{1,64})') + '$')}; });

async function handle(q, env) {
  const u = new URL(q.url), p = u.pathname, read = q.method === 'GET' || q.method === 'HEAD'; let m;
  if (p.startsWith('/api/')) {
    let site = ''; try { site = new URL(q.headers.get('origin')).host; } catch {} if (!read && site !== (q.headers.get('x-forwarded-host') || q.headers.get('host'))) no(403, 'That request came from another site.');
    for (const r of ROUTES) if (r.method === q.method && (m = p.match(r.re))) return r.fn(q, env, m[1]); no(404, 'Nothing here.');
  }
  if (!read) no(405, 'Nothing here.');
  if (p === '/') return new Response(null, {status: 302, headers: {location: '/host'}}); 
  if (m = p.match(/^\/p\/([\w-]+)$/)) { const i = await itemOf(env, m[1]); return i ? html(guestPage(i)) : html(missingPage(LINK.test(m[1])), 404); }
  if (m = p.match(/^\/f\/([\w-]+)$/)) { const i = await itemOf(env, m[1]) || no(404, 'That file is not here.'); return sendFile(q, env, i, u.searchParams.has('save')); }
  if (m = p.match(/^\/g\/([\w-]+)(?:\/([\w-]+))?$/)) {
    const e = await env.DB.prepare('SELECT * FROM events WHERE slug = ? AND gallery = 1').bind(m[1]).first(); if (!e) return html(plainPage('This gallery is closed', 'The host has not opened it, or has closed it again.'), 404);
    const open = `i.event = ? AND i.shown = 1 AND i.kind = 'print' AND ${ALIVE}`;
    if (m[2]) { const i = await env.DB.prepare(`SELECT i.* FROM items i JOIN events e ON e.id = i.event WHERE i.pub = ? AND ${open}`).bind(m[2], e.id, Date.now()).first() || no(404, 'That file is not here.'); return sendFile(q, env, i, u.searchParams.has('save')); }
    const {results} = await env.DB.prepare(`SELECT i.pub, i.type, i.created FROM items i JOIN events e ON e.id = i.event WHERE ${open} AND i.created < ? ORDER BY i.created DESC LIMIT 60`).bind(e.id, Date.now(), +u.searchParams.get('before') || 9e15).all(); return html(galleryPage(e, results, u.searchParams.has('before')));
  }
  return html(plainPage('Nothing here', 'Check the link and try again.'), 404);
}

export async function fetchWith(q, env) {
  try { return await handle(q, env); }
  catch (e) { const known = e instanceof Stop; if (!known) console.error(e.stack || e); return json({error: known ? e.message : 'Something went wrong. Try again.'}, known ? e.status : 500); }
}
export async function nightly(env) {
  const now = Date.now(); await purge(env, 'i.created + e.keep * 86400000 <= ?', now); await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now), env.DB.prepare('DELETE FROM tries WHERE until < ?').bind(now), env.DB.prepare('DELETE FROM booths WHERE token IS NULL AND code_until < ?').bind(now)]);
  // files whose upload was never confirmed, such as when a booth was switched off for good
  for (let cursor; ;) { const r = await env.FILES.old(cursor), late = r.blobs.filter(b => now - new Date(b.uploadedAt) > 2 * DAY), lost = []; for (const b of late) if (!await env.DB.prepare('SELECT id FROM items WHERE id = ?').bind(b.pathname.split('/')[1] || '').first()) lost.push(b.pathname); await env.FILES.remove(lost); if (!r.hasMore) break; cursor = r.cursor; }
}
