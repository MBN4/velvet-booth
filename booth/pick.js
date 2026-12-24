// Gives every <select> the booth's own dropdown. The real select stays underneath and keeps the value,
// so the rest of the code uses it as usual. Browsers without popovers keep their own list.
(() => {
  if (!('showPopover' in HTMLElement.prototype)) return;
  let n = 0, open = null; const own = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value'), ownIndex = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
  const make = (tag, cls) => { const e = document.createElement(tag); e.className = cls; return e; };
  const words = s => { const l = s.labels[0]; return s.getAttribute('aria-label') || (l ? [...l.childNodes].filter(c => c.nodeType === 3).map(c => c.data.trim()).join(' ') : ''); };
  function dress(s) {
    if (s.picked || s.multiple || s.size > 1) return; s.picked = true;
    const id = 'pick' + ++n, b = make('button', 'pick'), text = make('span', ''); b.type = 'button'; b.append(text);
    for (const [k, v] of Object.entries({role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': id})) b.setAttribute(k, v);
    const show = () => { text.textContent = s.selectedOptions[0]?.text || ''; b.disabled = s.disabled; b.hidden = s.hidden; b.setAttribute('aria-label', words(s)); };
    for (const [k, d] of [['value', own], ['selectedIndex', ownIndex]]) Object.defineProperty(s, k, {configurable: true, get() { return d.get.call(s); }, set(v) { d.set.call(s, v); show(); }}); // follow changes made by code
    new MutationObserver(show).observe(s, {childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden']});
    s.addEventListener('change', show); s.addEventListener('focus', () => b.focus()); s.classList.add('picksrc'); s.tabIndex = -1; s.ariaHidden = 'true'; s.after(b); show();

    let list, rows, at, typed = '', timer;
    const go = (i, near) => { at = Math.max(0, Math.min(rows.length - 1, i)); rows.forEach((r, j) => r.classList.toggle('at', j === at)); b.setAttribute('aria-activedescendant', rows[at]?.id || ''); if (near) rows[at]?.scrollIntoView({block: 'nearest'}); };
    const place = () => {
      const r = b.getBoundingClientRect(), gap = 8, below = innerHeight - r.bottom - gap * 2, above = r.top - gap * 2, up = below < Math.min(list.scrollHeight + 4, 260) && above > below;
      list.classList.toggle('up', up); list.style.width = Math.min(Math.max(r.width, 190), innerWidth - 16) + 'px'; list.style.maxHeight = Math.min(380, Math.max(110, up ? above : below)) + 'px';
      list.style.left = Math.max(8, Math.min(r.left, innerWidth - list.offsetWidth - 8)) + 'px'; list.style.top = (up ? r.top - gap - list.offsetHeight : r.bottom + gap) + 'px';
    };
    const away = e => { if (!list.contains(e.target) && !b.contains(e.target)) close(); }, moved = e => { if (e.type === 'resize' || !list.contains(e.target) && e.target.contains(b)) close(); };
    const cancel = e => e.preventDefault(); let box;
    function close() {
      if (open !== close) return; open = null; b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-activedescendant'); removeEventListener('pointerdown', away, true); removeEventListener('scroll', moved, true); removeEventListener('resize', moved); box.removeEventListener('cancel', cancel);
      list.remove();
    }
    function start() {
      if (b.disabled || !s.options.length) return; open?.(); list = make('div', 'picklist'); list.id = id; list.popover = 'manual'; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', words(s));
      rows = [...s.options].map((o, i) => { const r = make('div', 'pickrow'); r.id = id + '-' + i; r.setAttribute('role', 'option'); r.ariaSelected = String(o.selected); r.textContent = o.text; r.style.setProperty('--i', Math.min(i, 8)); r.onpointermove = () => at !== i && go(i); r.onclick = () => choose(i); list.append(r); return r; });
      list.onpointerdown = e => e.preventDefault(); // keeps the focus on the button
      box = b.closest('dialog') || document.body; box.append(list); list.showPopover(); open = close; b.setAttribute('aria-expanded', 'true'); place(); go(s.selectedIndex, true);
      addEventListener('pointerdown', away, true); addEventListener('scroll', moved, true); addEventListener('resize', moved); box.addEventListener('cancel', cancel);
    }
    function choose(i) {
      close(); if (i === s.selectedIndex) return; s.selectedIndex = i; for (const t of ['input', 'change']) s.dispatchEvent(new Event(t, {bubbles: true}));
      if (!b.isConnected && s.id) queueMicrotask(() => document.getElementById(s.id)?.focus()); // that choice redrew the form
    }
    b.onclick = () => open === close ? close() : start();
    b.onblur = () => open === close && close();
    b.onkeydown = e => {
      const k = e.key, on = open === close; if (e.ctrlKey || e.metaKey) return; let used = true;
      if (k === 'ArrowDown' || k === 'ArrowUp') on ? go(at + (k === 'ArrowDown' ? 1 : -1), true) : start();
      else if (on && k === 'Home') go(0, true); else if (on && k === 'End') go(rows.length - 1, true);
      else if ((k === 'Enter' || k === ' ') && !(k === ' ' && typed)) on ? choose(at) : start();
      else if (on && k === 'Escape') close();
      else if (k.length === 1) { if (!on) start(); clearTimeout(timer); timer = setTimeout(() => typed = '', 700); typed += k.toLowerCase(); const i = rows?.findIndex(r => r.textContent.toLowerCase().startsWith(typed)); if (i >= 0) go(i, true); }
      else used = false;
      if (used) { e.preventDefault(); e.stopPropagation(); }
    };
  }
  const look = e => { if (e.nodeType !== 1) return; if (e.matches('select')) dress(e); e.querySelectorAll('select').forEach(dress); };
  look(document.documentElement); new MutationObserver(l => { for (const m of l) m.addedNodes.forEach(look); }).observe(document.documentElement, {childList: true, subtree: true});
})();
