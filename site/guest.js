const $ = id => document.getElementById(id), msg = t => { $('msg').textContent = t; };
const send = (path, body = {}) => fetch(path, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)}).then(r => { if (!r.ok) throw new Error(); });
if (document.querySelector('[data-wait]')) { // opened before the booth finished sending
  const id = location.pathname.split('/').pop(), since = Date.now();
  const look = async () => { try { if ((await (await fetch('/api/p/' + id)).json()).ready) return location.reload(); } catch {}
    const m = (Date.now() - since) / 6e4; if (m > 2) msg('Still waiting. The booth may be offline, so save this link and try again later. If the photo was deleted or has expired, it will not come back.'); setTimeout(look, m > 2 ? 20000 : 3000); };
  setTimeout(look, 2000);
} else {
  const box = document.querySelector('.guest'), {id, type} = box.dataset, save = $('save'); let file = null;
  // phones can only put a picture in the photo library through the share sheet, and that needs the file ready before the tap
  if (navigator.canShare && matchMedia('(pointer:coarse)').matches) fetch('/f/' + id).then(r => r.ok && r.blob()).then(b => { if (!b) return; const f = new File([b], 'photo-booth.' + {'image/jpeg': 'jpg', 'image/gif': 'gif', 'video/mp4': 'mp4', 'video/webm': 'webm'}[type], {type}); if (navigator.canShare({files: [f]})) file = f; }).catch(() => {});
  save.onclick = e => { if (!file) return; e.preventDefault(); navigator.share({files: [file]}).catch(x => { if (x.name !== 'AbortError') location.href = save.href; }); };
  if ($('shown')) $('shown').onchange = async e => { const on = e.target.checked; try { await send(`/api/p/${id}/shown`, {shown: on}); msg(on ? 'It is in the event gallery.' : 'It is out of the event gallery.'); } catch { e.target.checked = !on; msg('That did not work. Try again.'); } };
  $('remove').onclick = async e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to delete it for good'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Delete the online copy'; }, 4000); return; }
    try { await send(`/api/p/${id}/delete`); box.replaceChildren(Object.assign(document.createElement('h1'), {textContent: 'Deleted'}), Object.assign(document.createElement('p'), {textContent: 'The online copy is gone. The booth may still hold one, so ask the host if you want that deleted too.'})); } catch { msg('That did not work. Try again.'); } };
}
