// Pages guests open on their phones. Everything that came from a person goes through esc().
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const page = (title, body, script = '') => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#26040f"><title>${esc(title)}</title><link rel="stylesheet" href="/pages.css">${script && `<script src="/${script}" defer></script>`}</head><body>${body}</body></html>`;
const day = t => new Date(t).toLocaleDateString('en', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});
const media = (src, type, label) => type.startsWith('video') ? `<video src="${src}" controls playsinline loop preload="metadata" aria-label="${label}"></video>` : `<img src="${src}" alt="${label}">`;
export const plainPage = (h, p) => page(h, `<main class="one"><h1>${esc(h)}</h1><p>${esc(p)}</p></main>`);
export const missingPage = could => could ? page('On its way', `<main class="one wait" data-wait><div class="bulbs"><i></i><i></i><i></i></div><h1>On its way</h1><p id="msg">Your photo is still travelling from the booth. This page opens it as soon as it lands.</p></main>`, 'guest.js') : plainPage('Nothing here', 'Check the link and try again.');
export function guestPage(i) {
  const video = i.type.startsWith('video'), what = i.kind === 'message' ? 'message' : video ? 'video' : 'photo', src = '/f/' + i.id;
  return page(`Your ${what} from ${i.title}`, `<main class="guest" data-id="${i.id}" data-type="${i.type}"><h1>${esc(i.title)}</h1><div class="print">${media(src, i.type, 'Your ' + what)}</div>
<a class="main" id="save" href="${src}?save" download>Save ${what}</a>
<p id="msg" role="status">This link is yours alone. It works until ${day(i.created + i.keep * 864e5)}.</p>
<div class="small">${i.gallery && i.kind === 'print' ? `<label><input type="checkbox" id="shown"${i.shown ? ' checked' : ''}> Show it in the <a href="/g/${i.slug}">event gallery</a></label>` : ''}<button id="remove">Delete the online copy</button></div></main>`, 'guest.js');
}
export const galleryPage = (e, list, later) => page(e.name, `<main class="wall"><h1>${esc(e.name)}</h1>${list.length ? `<div class="grid">${list.map(i => { const src = `/g/${e.slug}/${i.pub}`; return `<a href="${src}"${i.type.startsWith('video') ? ' class="film"' : ''}>${i.type.startsWith('video') ? `<video src="${src}#t=0.5" muted playsinline preload="metadata" aria-label="Booth video"></video>` : `<img src="${src}" alt="Booth photo" loading="lazy">`}</a>`; }).join('')}</div>` : `<p>${later ? 'That is everything.' : 'No photos yet. They appear here as guests make them.'}</p>`}${list.length === 60 ? `<a class="main" href="?before=${list.at(-1).created}">Older photos</a>` : ''}</main>`);

export const setupPage = list => plainPage('Almost there', `This booth still needs ${new Intl.ListFormat('en').format(list)}. Add what is missing in your Vercel project, then redeploy.`);
