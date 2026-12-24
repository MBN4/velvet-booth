// Animated overlays, speed effects and music for GIFs and videos. All drawn and composed here.

/* Every overlay repeats exactly after T, so loops have no visible jump. t and T are in milliseconds. */
const OVERLAYS = (() => {
  const seeds = (n, s) => { const r = rnd(s); return Array.from({length: n}, () => [r(), r(), r(), r()]); }, wrap = v => v - Math.floor(v), TAU = Math.PI * 2;
  const beat = (T, every) => Math.max(1, Math.round(T / every)); // whole cycles that fit in T
  const heart = (c, z) => { c.beginPath(); c.moveTo(0, z * .9); c.bezierCurveTo(-z * 1.5, -z * .1, -z * .8, -z * 1.1, 0, -z * .35); c.bezierCurveTo(z * .8, -z * 1.1, z * 1.5, -z * .1, 0, z * .9); c.fill(); };
  const star = (c, z) => { c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? z * .2 : z; c.lineTo(Math.cos(i * Math.PI / 4) * q, Math.sin(i * Math.PI / 4) * q); } c.fill(); };
  const A = seeds(70, 11), B = seeds(34, 29), C = seeds(26, 57), D = seeds(90, 83), E = seeds(12, 101), party = ['#ff4d6d', '#ffd23f', '#19c7b9', '#ffffff', '#ff8a3d'];
  return [{name: 'None'},
    {name: 'Confetti', draw(c, W, H, t, T) { const p = t / T, n = beat(T, 3200); A.forEach(([a, b, d, e], i) => { const y = wrap(b + p * (n + (i % 2))), z = W * (.012 + d * .014); c.save(); c.translate(wrap(a + .03 * Math.sin(TAU * (p * n + e))) * W, y * H * 1.1 - H * .05); c.rotate(TAU * (e + p * n)); c.scale(1, Math.cos(TAU * (p * n * 2 + d))); c.fillStyle = party[i % 5]; c.fillRect(-z, -z * .45, z * 2, z * .9); c.restore(); }); }},
    {name: 'Sparkles', draw(c, W, H, t, T) { const p = t / T, n = beat(T, 1300); B.forEach(([a, b, d, e], i) => { const s = Math.max(0, Math.sin(TAU * (p * n + e))) ** 2; if (s < .02) return; const edge = i % 3; c.save(); c.translate(a * W, (edge ? b < .5 ? b * .5 : 1 - (1 - b) * .5 : b) * H); c.rotate(e); c.globalAlpha = s; c.fillStyle = i % 4 ? '#fff6d8' : '#ffd23f'; c.shadowColor = '#ffd98a'; c.shadowBlur = W * .02; star(c, W * (.018 + d * .034) * (.5 + s * .5)); c.restore(); }); }},
    {name: 'Hearts', draw(c, W, H, t, T) { const p = t / T, n = beat(T, 3000); C.forEach(([a, b, d, e], i) => { const y = wrap(b - p * n), z = W * (.018 + d * .034); c.save(); c.translate(a * W + Math.sin(TAU * (p * n + e)) * W * .03, y * H * 1.15 - H * .07); c.rotate(Math.sin(TAU * (p * n + e)) * .3); c.globalAlpha = Math.min(1, y * 3) * .95; c.fillStyle = ['#ff4d6d', '#ff8fab', '#d61f45'][i % 3]; heart(c, z); c.restore(); }); }},
    {name: 'Bubbles', draw(c, W, H, t, T) { const p = t / T, n = beat(T, 3800); C.forEach(([a, b, d, e]) => { const y = wrap(b - p * n), z = W * (.014 + d * .046), x = a * W + Math.sin(TAU * (p * n + e)) * W * .025, Y = y * H * 1.15 - H * .07; const g = c.createRadialGradient(x - z * .3, Y - z * .3, z * .1, x, Y, z); g.addColorStop(0, '#ffffff55'); g.addColorStop(.7, '#9fe8ff22'); g.addColorStop(1, '#ffffffbb'); c.fillStyle = g; c.beginPath(); c.arc(x, Y, z, 0, TAU); c.fill(); c.fillStyle = '#ffffffdd'; c.beginPath(); c.arc(x - z * .4, Y - z * .42, z * .14, 0, TAU); c.fill(); }); }},
    {name: 'Snow', draw(c, W, H, t, T) { const p = t / T, n = beat(T, 4200); c.fillStyle = '#fff'; D.forEach(([a, b, d, e], i) => { c.globalAlpha = .45 + d * .5; c.beginPath(); c.arc(wrap(a + .02 * Math.sin(TAU * (p * n + e))) * W, wrap(b + p * (n + (i % 3 === 0))) * H * 1.04 - H * .02, W * (.003 + d * .009), 0, TAU); c.fill(); }); c.globalAlpha = 1; }},
    {name: 'Light leaks', draw(c, W, H, t, T) { const p = t / T, n = beat(T, 2600); c.globalCompositeOperation = 'screen'; E.slice(0, 5).forEach(([a, b, d, e], i) => { const s = .35 + .65 * Math.sin(TAU * (p * n + e)) ** 2, x = (i % 2 ? 1.02 : -.02) * W + Math.sin(TAU * (p * n + a)) * W * .2, y = b * H, z = Math.max(W, H) * (.3 + d * .25); const g = c.createRadialGradient(x, y, 0, x, y, z), k = ['255,110,40', '255,60,110', '255,190,70'][i % 3]; g.addColorStop(0, `rgba(${k},${.8 * s})`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H); }); c.globalCompositeOperation = 'source-over'; }},
    {name: 'Marquee', draw(c, W, H, t, T) { const n = beat(T, 520), on = Math.floor(t / T * n * 2) % 2, m = W * .035, w = W - 2 * m, h = H - 2 * m, P = 2 * (w + h), k = Math.round(P / (W * .075) / 2) * 2; for (let i = 0; i < k; i++) { let d = i / k * P, x, y; if (d < w) { x = d; y = 0; } else if ((d -= w) < h) { x = w; y = d; } else if ((d -= h) < w) { x = w - d; y = h; } else { x = 0; y = h - (d - w); } const lit = (i + on) % 2; c.fillStyle = lit ? '#fff6d8' : '#a8702a'; c.shadowColor = '#ffc95e'; c.shadowBlur = lit ? W * .03 : 0; c.beginPath(); c.arc(m + x, m + y, W * .0125, 0, TAU); c.fill(); } c.shadowBlur = 0; }},
  ];
})();

/* Parts of the clip and how fast each one plays. */
const SPEEDS = [
  {name: 'Slow middle', parts: [[.25, 1.6], [.5, .5], [.25, 1.6]]}, {name: 'Fast, then slow', parts: [[.5, 2], [.5, .5]]}, {name: 'Pulse', parts: [[.2, 2], [.2, .5], [.2, 2], [.2, .5], [.2, 2]]}, {name: 'All slow', parts: [[1, .5]]}, {name: 'Real speed', parts: [[1, 1]]}];
const lengthAt = (s, len) => SPEEDS[s].parts.reduce((t, [f, r]) => t + f * len / r, 0);
const rateAt = (s, f) => { let x = 0; for (const [w, r] of SPEEDS[s].parts) { x += w; if (f < x) return r; } return SPEEDS[s].parts.at(-1)[1]; };

/* Music: each tune is played once into a buffer, then looped. */
const TUNES = (() => {
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const kit = (x, out) => {
    const nb = x.createBuffer(1, x.sampleRate, x.sampleRate), nd = nb.getChannelData(0), r = rnd(777); for (let i = 0; i < nd.length; i++) nd[i] = r() * 2 - 1;
    const env = (t, v, a, d) => { const g = x.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(out); return g; };
    const osc = (t, f, type, len, dest, cents = 0) => { const o = x.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = cents; o.connect(dest); o.start(t); o.stop(t + len); return o; };
    const hiss = (t, v, d, type, f) => { const s = x.createBufferSource(), q = x.createBiquadFilter(); s.buffer = nb; q.type = type; q.frequency.value = f; s.connect(q).connect(env(t, v, .001, d)); s.start(t, .1, d + .05); };
    const tone = (t, n, len, v, type, cut, sweep) => { const q = x.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(cut, t); if (sweep) q.frequency.exponentialRampToValueAtTime(sweep, t + len); q.connect(env(t, v, .006, len)); osc(t, hz(n), type, len + .1, q); return q; };
    return {
      kick: (t, v = .85) => { const o = osc(t, 150, 'sine', .4, env(t, v, .002, .3)); o.frequency.exponentialRampToValueAtTime(42, t + .13); },
      clap: (t, v = .32) => { for (const d of [0, .012, .026]) hiss(t + d, v, .13, 'bandpass', 1700); }, hat: (t, v = .1, d = .04) => hiss(t, v, d, 'highpass', 7500), shake: (t, v = .06) => hiss(t, v, .07, 'bandpass', 5200),
      bass: (t, n, len, v = .3) => tone(t, n, len, v, 'sawtooth', 700, 160), sub: (t, n, len, v = .4) => tone(t, n, len, v, 'triangle', 500),
      pluck: (t, n, v = .15, len = .32) => { const q = tone(t, n, len, v, 'triangle', 3200, 500); osc(t, hz(n + 12), 'sine', .2, q); }, bell: (t, n, v = .1) => { osc(t, hz(n), 'sine', 1.3, env(t, v, .002, 1.1)); osc(t, hz(n) * 2.76, 'sine', .5, env(t, v * .35, .001, .35)); },
      pad: (t, ns, len, v = .05) => { for (const n of ns) for (const c of [-8, 7]) { const g = x.createGain(), q = x.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 1300; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .3); g.gain.setValueAtTime(v, t + len - .1); g.gain.linearRampToValueAtTime(0, t + len + .35); q.connect(g).connect(out); osc(t, hz(n), 'sawtooth', len + .4, q, c); } },
      stab: (t, ns, v = .07, len = .16) => { for (const n of ns) tone(t, n, len, v, 'sawtooth', 2600, 700); },
    };
  };
  const list = [
    {name: 'Mirror ball', bpm: 118, play(k, s, bar, i) { const [root, ch] = [[33, [57, 60, 64, 67]], [38, [57, 60, 62, 66]], [31, [55, 59, 62, 66]], [36, [55, 59, 60, 64]]][bar % 4]; if (i % 4 === 0) k.kick(s); if (i % 8 === 4) k.clap(s); k.hat(s, i % 4 === 2 ? .15 : .05, i % 4 === 2 ? .1 : .03); if ([0, 3, 6, 8, 11, 14].includes(i)) k.bass(s, root + (i % 8 === 6 || i === 11 ? 12 : 0), .2); if ([2, 5, 10, 13].includes(i)) k.stab(s, ch); if (bar > 3 && [0, 3, 7, 10, 12].includes(i)) k.pluck(s, ch[(i * 3 + bar) % 4] + 12, .12); }},
    {name: 'Porch swing', bpm: 104, play(k, s, bar, i) { const ch = [[60, 64, 67], [57, 60, 65], [59, 62, 67], [57, 60, 64]][bar % 4], root = [36, 41, 43, 33][bar % 4]; if (i === 0 || i === 8 || i === 11) k.kick(s, .55); if (i % 8 === 4) k.clap(s, .2); if (i % 2 === 0) k.shake(s, i % 4 ? .09 : .05); if (i === 0 || i === 6 || i === 10) k.sub(s, root, .3, .3); if ([0, 3, 4, 7, 10, 12, 14].includes(i)) k.pluck(s, ch[(i + bar) % 3] + (i > 8 ? 12 : 0), .17); if (bar % 2 && i % 6 === 0) k.bell(s, ch[(i / 6 + 1) % 3] + 24, .045); }},
    {name: 'Candle glow', bpm: 76, play(k, s, bar, i, b) { const ch = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 55, 59, 64]][bar % 4]; if (i === 0) { k.pad(s, ch, b * 4 - .1, .034); k.sub(s, ch[0] - 12, b * 2.5, .28); } if ([0, 3, 6, 10, 12].includes(i)) k.bell(s, ch[[0, 2, 3, 1, 2][[0, 3, 6, 10, 12].indexOf(i)]] + 12, .09); if (bar > 3 && i % 8 === 4) k.shake(s, .06); }},
    {name: 'Runway', bpm: 126, play(k, s, bar, i) { const root = [29, 29, 32, 27][bar % 4], build = bar === 3; if (!build || i < 8) { if (i % 4 === 0) k.kick(s, .95); } else k.clap(s, .1 + i * .015); if (i % 8 === 4) k.clap(s, .28); if (i % 4 === 2) k.hat(s, .17, .09); if (i % 2) k.hat(s, .05); if (i % 4 !== 0) k.bass(s, root + (i % 8 === 7 ? 12 : 0), .11, .32); if ([0, 6, 12].includes(i) && bar > 3) k.stab(s, [root + 36, root + 39, root + 43], .075, .26); }},
    {name: 'Beach cart', bpm: 98, play(k, s, bar, i) { const ch = [[62, 66, 69], [59, 62, 67], [57, 61, 64], [59, 62, 66]][bar % 4], root = [38, 43, 45, 35][bar % 4]; if (i % 4 === 0) k.kick(s, .7); if ([3, 6, 11, 14].includes(i)) k.clap(s, .2); k.shake(s, i % 2 ? .04 : .075); if ([0, 6, 12].includes(i)) k.sub(s, root, .25, .38); if ([2, 5, 8, 10, 13].includes(i)) k.bell(s, ch[(i + bar * 2) % 3] + 12, .085); }},
  ];
  for (const t of list) { let done; t.make = rate => done ||= (async () => { // the ringing tail is folded onto the start so the loop is seamless
    const b = 60 / t.bpm, step = b / 4, len = Math.round(b * 32 * rate), tail = Math.round(rate * 1.6), x = new OfflineAudioContext(1, len + tail, rate), bus = x.createDynamicsCompressor(), g = x.createGain(); g.gain.value = .8; bus.connect(g).connect(x.destination); const k = kit(x, bus);
    for (let bar = 0; bar < 8; bar++) for (let i = 0; i < 16; i++) t.play(k, bar * b * 4 + i * step + (i % 2 ? step * .08 : 0), bar, i, b);
    const d = (await x.startRendering()).getChannelData(0), out = new AudioBuffer({length: len, sampleRate: rate, numberOfChannels: 1}), o = out.getChannelData(0); o.set(d.subarray(0, len)); for (let i = 0; i < tail; i++) o[i] += d[len + i]; let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i = 0; i < len; i++) o[i] *= .85 / (m || 1); return out; })().catch(e => { done = null; throw e; }); }
  return [{name: 'No music'}, ...list];
})();
