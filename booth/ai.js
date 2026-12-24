// On-device person cutout and face tracking. Pictures are never sent anywhere.
const AI = (() => {
  const files = {wasmLoaderPath: new URL('vision_wasm_internal.js', document.baseURI).href, wasmBinaryPath: new URL('vision_wasm_internal.wasm', document.baseURI).href};
  const script = src => new Promise((r, no) => { const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = () => no(new Error('Could not load ' + src)); document.head.append(s); });
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  let libs, queue = Promise.resolve(), person, face;
  const lib = () => libs ||= Promise.all([script('vision.js'), script('models.js')]).catch(e => { libs = null; throw e; });
  const once = make => { let p; return () => p ||= (queue = queue.catch(() => {}).then(lib).then(make)).catch(e => { p = null; throw e; }); };
  const small = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), sc = small.getContext('2d', {willReadFrequently: true});
  const loadPerson = once(async () => { person = await Vision.ImageSegmenter.createFromOptions(files, {baseOptions: {modelAssetBuffer: bytes(MODELS.person), delegate: 'CPU'}, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false}); });
  const loadFace = once(async () => { face = await Vision.FaceDetector.createFromOptions(files, {baseOptions: {modelAssetBuffer: bytes(MODELS.face), delegate: 'CPU'}, runningMode: 'IMAGE', minDetectionConfidence: .5}); });
  return {
    loadPerson, loadFace,
    // white where people are; keep>0 blends with what the canvas already holds, which steadies live edges
    mask(src, out, keep = 0) {
      sc.drawImage(src, 0, 0, 256, 256); const r = person.segment(small), m = r.confidenceMasks[0], a = m.getAsFloat32Array(), W = m.width, H = m.height;
      if (out.width !== W || out.height !== H) { out.width = W; out.height = H; out.img = new ImageData(W, H); keep = 0; }
      const d = out.img.data; for (let i = 0, j = 0; i < a.length; i++, j += 4) { const v = a[i] * 255 * (1 - keep) + d[j] * keep; d[j] = d[j + 1] = d[j + 2] = v; d[j + 3] = 255; }
      out.getContext('2d').putImageData(out.img, 0, 0); r.close?.(); return out;
    },
    faces(src) {
      const k = 320 / Math.max(src.width, src.height), w = Math.round(src.width * k), h = Math.round(src.height * k);
      if (AI.f?.width !== w || AI.f.height !== h) AI.f = Object.assign(document.createElement('canvas'), {width: w, height: h});
      AI.f.getContext('2d', {willReadFrequently: true}).drawImage(src, 0, 0, w, h);
      return face.detect(AI.f).detections.map(({keypoints: [a, b]}) => { if (a.x > b.x) [a, b] = [b, a]; const ax = a.x * src.width, ay = a.y * src.height, bx = b.x * src.width, by = b.y * src.height; return {x: (ax + bx) / 2, y: (ay + by) / 2, e: Math.hypot(bx - ax, by - ay), r: Math.atan2(by - ay, bx - ax)}; }).sort((a, b) => a.x - b.x);
    },
  };
})();
