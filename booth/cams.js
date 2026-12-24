// Cameras. Two kinds: ones the browser sees as a video camera (built-in, USB webcams, HDMI capture cards,
// camera makers' webcam apps), and DSLR or mirrorless cameras run over USB with libgphoto2 (see tether/).
const Tether = (() => {
  const PTP = {filters: [{classCode: 6, subclassCode: 1}]}, wait = ms => new Promise(r => setTimeout(r, ms));
  const late = (p, ms, why) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(why)), ms); })]).finally(() => clearTimeout(t)); };
  let cam = null, joining = null, running = false, round = 0, misses = 0, busy = false;
  const flat = (c, out = {}) => { if (c?.children) for (const k in c.children) flat(c.children[k], out); else if (c?.name) out[c.name] = c; return out; };
  const me = {
    frame: null, name: '', config: {}, onlost: null,
    get on() { return !!cam; },
    // empty when this browser can do it, otherwise what to tell the host
    blocked() {
      if (/iPad|iPhone|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) return 'Safari and other browsers on iPad and iPhone cannot run a camera this way. Use an HDMI capture card, or open the booth in Chrome, Edge or Brave on a computer.';
      if (!navigator.usb) return 'This browser cannot run a camera over USB. Open the booth in Chrome, Edge or Brave on a computer.';
      if (!window.crossOriginIsolated) return 'USB cameras need the booth’s own web address. Open it there in Chrome, Edge or Brave.';
      return '';
    },
    known: async () => { try { return (await navigator.usb.getDevices()).filter(d => d.configurations?.some(c => c.interfaces.some(i => i.alternates.some(a => a.interfaceClass === 6)))); } catch { return []; } },
    ask: async () => navigator.usb.requestDevice(PTP), // needs a touch
    connect() {
      return joining ||= (async () => {
        if (cam) return;
        const [d] = await me.known(); if (!d) throw new Error('none');
        const {Camera} = me.Camera ? me : await import(new URL('tether/build/camera.js', document.baseURI).href), c = new Camera();
        try { await late(c.connect(), 20000, 'slow'); me.config = flat(await late(c.getConfig(), 20000, 'slow')); } catch (e) { c.disconnect().catch(() => {}); throw e; }
        cam = c; const v = k => me.config[k]?.value; me.name = [v('manufacturer'), v('cameramodel')].filter(Boolean).join(' ').replace(/^(\S+)( \S+)* \1/i, '$1') || d.productName || 'USB camera';
      })().finally(() => { joining = null; });
    },
    // live view runs only while someone is in the booth, so the sensor can rest
    async start() {
      await me.connect(); if (running) return; running = true; misses = 0; const id = ++round;
      const first = new Promise((ok, no) => (async () => {
        while (running && id === round && cam) {
          if (busy) { await wait(30); continue; }
          try { const b = await late(cam.capturePreviewAsBlob(), 8000, 'slow'), f = await createImageBitmap(b, {imageOrientation: 'none'}); me.frame?.close?.(); me.frame = f; misses = 0; ok(); }
          catch (e) { if (busy) continue; if (++misses > 6) { no(e); if (id === round) me.lose(); return; } await wait(250); }
        }
        ok();
      })());
      return first;
    },
    stop() { running = false; round++; },
    lose() { const was = cam; me.stop(); cam = null; me.frame = null; if (was) { was.disconnect().catch(() => {}); me.onlost?.(); } },
    async leave() { me.stop(); const c = cam; cam = null; me.frame = null; await c?.disconnect().catch(() => {}); },
    // fires the real shutter and brings the full-size picture back
    async shoot() {
      busy = true;
      try { const f = await late(cam.captureImageAsFile(), 15000, 'slow'); return await createImageBitmap(new Blob([f], {type: 'image/jpeg'}), {imageOrientation: 'none'}); }
      finally { busy = false; }
    },
    async change(name, value) { await cam.setConfigValue(name, value); me.config = flat(await cam.getConfig()); },
    // the few settings worth having in a booth, by the names different makers use
    dials() { return [['Light sensitivity (ISO)', 'iso', 'isospeed'], ['Aperture', 'aperture', 'f-number'], ['Shutter speed', 'shutterspeed', 'shutterspeed2', 'exptime'], ['White balance', 'whitebalance'], ['Picture type', 'imageformat', 'imagequality', 'imagesize']].map(([label, ...names]) => { const c = names.map(n => me.config[n]).find(c => c && !c.readonly && c.choices?.length > 1); return c && {label, name: c.name, value: c.value, choices: c.choices}; }).filter(Boolean); },
    raw() { const c = me.config.imageformat || me.config.imagequality; return /raw|nef|cr[23]|arw/i.test(c?.value || '') && !/\+|jpe?g/i.test(c.value); },
  };
  navigator.usb?.addEventListener('disconnect', async () => { if (cam && !(await me.known()).length) me.lose(); });
  return me;
})();

const Cams = {
  clean: s => s.replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '').trim(),
  async list() { try { return (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && d.deviceId).map((d, i) => ({id: d.deviceId, name: Cams.clean(d.label) || `Camera ${i + 1}`})); } catch { return []; } },
  // which: {id, name} of a chosen camera or null; ids can change between visits, so the name is a second way to find it
  async open(which, facing, big) {
    const size = big ? {width: {ideal: 3840}, height: {ideal: 2160}} : {width: {ideal: 1920}, height: {ideal: 1440}}, get = v => navigator.mediaDevices.getUserMedia({audio: false, video: {...v, ...size}});
    if (!which) return get({facingMode: facing});
    try { return await get({deviceId: {exact: which.id}}); }
    catch (e) { if (!/NotFound|Overconstrained/.test(e.name)) throw e; const twin = (await Cams.list()).find(d => d.name === which.name && d.id !== which.id); if (twin) return get({deviceId: {exact: twin.id}}); throw Object.assign(new Error('missing'), {name: 'Missing'}); }
  },
};
