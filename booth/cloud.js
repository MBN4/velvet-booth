// Sends finished prints to the online service, when this booth is running from one. Does nothing inside claude.ai.
// Every print gets its private link before it is sent, so the QR code shows at once and still works if the Wi-Fi drops.
function makeCloud({items, save, changed}) {
  let link = null, live = false, note = '', busy = false, wait = 4000, timer; try { link = JSON.parse(localStorage.getItem('booth-cloud')); } catch {}
  const put = v => { link = v; try { v ? localStorage.setItem('booth-cloud', JSON.stringify(v)) : localStorage.removeItem('booth-cloud'); } catch {} };
  const ask = async (path, o = {}) => { const r = await fetch('/api/' + path, {...o, headers: {...(link ? {authorization: 'Bearer ' + link.token} : {}), ...o.headers}}), d = await r.json().catch(() => null); if (!r.ok || !d) throw Object.assign(new Error(d?.error || 'offline'), {status: d ? r.status : 0}); return d; };
  const waiting = () => link ? items().filter(i => i.link && !i.up && i.ev === link.event) : [];
  const lost = () => { put(null); note = 'The host disconnected this booth. Connect it again to send photos online.'; changed(); };
  // for servers that take files straight into storage: ask, send, confirm
  async function direct(i) {
    const post = (path, b) => ask('upload/' + i.link + path, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(b)}), want = {type: i.blob.type.split(';')[0], bytes: i.blob.size}, r = await post('', want); if (r.done) return;
    try { await window.sendDirect(r.key, i.blob, `/api/upload/${i.link}/sign`, {authorization: 'Bearer ' + link.token}, JSON.stringify(want)); } catch (e) { throw Object.assign(e, {status: 0}); } await post('/done', {kind: i.kind || 'print', name: i.name || ''});
  }
  async function send() {
    clearTimeout(timer); if (busy || !link || !live) return; busy = true;
    try { for (let i; link && (i = waiting().at(-1));) { // oldest first
        try { await (window.sendDirect ? direct(i) : ask('upload/' + i.link, {method: 'POST', body: i.blob, headers: {'content-type': i.blob.type.split(';')[0], 'x-kind': i.kind || 'print', 'x-name': encodeURIComponent(i.name || '')}})); i.up = 'yes'; wait = 4000; note = ''; }
        catch (e) { if ([400, 409, 411, 413, 415].includes(e.status)) { i.up = 'no'; note = e.message; } else throw e; }
        save(i); changed(i); }
    } catch (e) { if (e.status === 401) lost(); else { note = e.status === 507 ? 'Online storage is full. Delete old events on your dashboard.' : 'No connection. Photos will be sent when it returns.'; timer = setTimeout(send, wait); wait = Math.min(wait * 2, 120000); changed(); } }
    busy = false;
  }
  const check = async () => { try { const d = await ask('booth'); put({...link, ...d}); changed(); send(); } catch (e) { if (e.status === 401 && link) lost(); } };
  addEventListener('online', () => { wait = 4000; send(); }); setInterval(() => { if (live && link) check(); }, 300000);
  return {
    get on() { return live && !!link; }, get live() { return live; }, get info() { return link; }, get note() { return note; }, get waiting() { return waiting().length; }, send,
    url: i => i.link && i.up !== 'no' && link && i.ev === link.event ? `${location.origin}/p/${i.link}` : '', gallery: () => link?.gallery ? `${location.origin}/g/${link.gallery}` : '',
    // gives a new print its private link
    tag(i) { if (live && link) { i.link = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); i.ev = link.event; } return i; },
    async pair(code) { const d = await ask('pair', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({code})}); note = ''; put(d); changed(); },
    async leave() { try { await ask('booth/leave', {method: 'POST'}); } catch {} put(null); note = ''; changed(); },
    async start() { if (window.claude?.use) return; if (link) live = true; else try { live = (await fetch('/api/booth')).headers.get('content-type')?.includes('json') || false; } catch {} changed(); if (link) check(); },
  };
}
