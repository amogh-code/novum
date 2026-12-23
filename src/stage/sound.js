// Sound. The ring is the circle of fifths: places next to each other are in harmony, opposite places clash.
// Notes have no octave (each is a stack of octaves under a fixed bell), so the circle closes on itself.
// Your belief hums at the place you point to; the truth strikes at the place it lands. Close is consonant.
const TAU = Math.PI * 2, BASE = 55;
export function createSound() {
  let ac = null, out, wet, hum = null, muted = false;
  const S = {
    get on() { return !!ac && !muted; },
    start() {
      if (ac) { ac.resume?.(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { ac = new AC(); } catch { return; }
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; out = ac.createGain(); out.gain.value = .75; out.connect(comp).connect(ac.destination);
      const n = Math.floor(ac.sampleRate * 3.4), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, w = (Math.random() * 2 - 1) * (1 - t) ** 3.2; lp += (w - lp) * (.55 - .45 * t); d[i] = lp; } }
      const verb = ac.createConvolver(); verb.buffer = ir; wet = ac.createGain(); wet.gain.value = .5; wet.connect(verb).connect(out);
      hum = { gain: ac.createGain(), voices: [] }; hum.gain.gain.value = 0; hum.gain.connect(out); hum.gain.connect(wet);
      for (let v = 0; v < 2; v++) { const g = ac.createGain(); g.gain.value = 0; g.connect(hum.gain); const os = []; for (let o = 0; o < 4; o++) { const x = ac.createOscillator(), a = ac.createGain(); x.type = 'sine'; a.gain.value = 0; x.connect(a).connect(g); x.start(); os.push({ x, a }); } hum.voices.push({ g, os }); }
    },
    mute(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : .75, ac.currentTime, .05); }, get muted() { return muted; },
    // how loud the belief hums and where: two neighbouring fifths blend as you turn
    belief(th, c) { if (!ac) return; const t = ac.currentTime, x = ((th / TAU * 12) % 12 + 12) % 12, i = Math.floor(x), f = x - i; hum.gain.gain.setTargetAtTime(.05 * c, t, .09); hum.voices.forEach((v, k) => { const note = (i + k + (k === 0 ? 0 : 0)) % 12; v.g.gain.setTargetAtTime(k ? Math.sin(f * Math.PI / 2) : Math.cos(f * Math.PI / 2), t, .06); v.os.forEach((o, j) => { const hz = freq(note) * 2 ** (j + 1); o.x.frequency.setTargetAtTime(hz, t, .03); o.a.gain.setTargetAtTime(bell(hz) * (1 - .55 * j / 3), t, .05); }); }); },
    strike(th, bits = null) { const close = bits === null ? .5 : Math.min(1, Math.max(0, bits / 4)); ring(freq(Math.round(((th / TAU * 12) % 12 + 12) % 12) % 12), .15 + .06 * close, 2.2 + 1.8 * close, close); },
    note(k, g = .1, len = 1.6) { ring(freq(((k % 12) + 12) % 12), g, len, .3); },
    tick(g = .03) { if (!S.on) return; const t = ac.currentTime, o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(700, t + .03); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(1e-4, t + .06); o.connect(a); a.connect(out); a.connect(wet); o.start(t); o.stop(t + .08); },
    thud(g = .22) { if (!S.on) return; const t = ac.currentTime, o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + .16); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(1e-4, t + .45); o.connect(a); a.connect(out); a.connect(wet); o.start(t); o.stop(t + .5); },
    beat(g = .16) { S.thud(g); }, chord(k = 0) { [0, 1, 4].forEach((d, i) => setTimeout(() => ring(freq((k + d) % 12), .09, 4, .6), i * 90)); },
    // light passing through the glass
    sweep(up = true) { if (!S.on) return; const t = ac.currentTime, o = ac.createOscillator(), a = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(up ? 440 : 880, t); o.frequency.exponentialRampToValueAtTime(up ? 1320 : 330, t + .5); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.035, t + .1); a.gain.exponentialRampToValueAtTime(1e-4, t + .6); o.connect(a); a.connect(out); a.connect(wet); o.start(t); o.stop(t + .65); },
  };
  const freq = k => { let h = BASE * 2 ** (((k * 7) % 12) / 12); return h; }, bell = hz => Math.exp(-((Math.log2(hz / 330) / 1.25) ** 2));
  function ring(f0, g, len, bright) {
    if (!S.on) return; const t = ac.currentTime, a = ac.createGain(); a.gain.value = 1; a.connect(out); a.connect(wet);
    for (let j = 1; j <= 4; j++) { const hz = f0 * 2 ** j, w = bell(hz) * g; for (const [m, k, d] of [[1, 1, 1], [2.756, .28 + .25 * bright, .35], [5.404, .1 * bright, .16]]) { if (hz * m > 9000) continue; const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = hz * m; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(w * k, t + .006); e.gain.exponentialRampToValueAtTime(1e-5, t + len * d); o.connect(e).connect(a); o.start(t); o.stop(t + len * d + .05); } }
  }
  return S;
}
