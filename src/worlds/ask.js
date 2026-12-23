// Ask. Something invisible sits in the disc and bends light. You choose where to send each
// beam, and only see where it comes out. The score is how much each beam could have told you,
// against the most any beam could have told you at that moment.
// Expected information gain: Lindley (1956); as a model of human questions: Nelson (2005), Coenen et al. (2019).
import { TAU, RAD, wrap, diff, bits, promise, bestGesture } from '../core/belief.js';

const EPS2 = 0.1 * 0.1, DT = 0.022;
const NO = 72, ND = 36, SO = 5 * RAD, SD = 9 * RAD;       // where a beam leaves and which way it is heading, each read with a little blur
const bell = (n, sd) => { const k = [], w = Math.ceil(2.6 * sd / TAU * n); let t = 0; for (let d = -w; d <= w; d++) { const v = Math.exp(-0.5 * (d / n * TAU / sd) ** 2); k.push(v); t += v; } return { w, k: k.map(v => v / t) }; };
const KO = bell(NO, SO), KD = bell(ND, SD), Hk = k => -k.k.reduce((a, p) => a + p * Math.log2(p), 0), BLUR = Hk(KO) + Hk(KD);
export const PULLS = [-0.17, -0.085, 0.085, 0.17];        // pushes light away or draws it in, weakly or strongly

// A beam is a straight cut across the disc. The point where you hold it is the closest it would pass to the centre.
export function beamFrom(theta, rho) { const rx = Math.cos(theta), ry = Math.sin(theta), dx = -ry, dy = rx, h = Math.sqrt(Math.max(0, 1 - rho * rho)); return { x: rx * rho - dx * h, y: ry * rho - dy * h, dx, dy, theta, rho }; }

export function trace(b, m, keep = false) {
  let { x, y, dx, dy } = b; const path = keep ? [[x, y]] : null; const [mx, my, g] = m;
  for (let i = 0; i < 420; i++) {
    let ax = mx - x, ay = my - y; const q = ax * ax + ay * ay + EPS2, k = g / (q * Math.sqrt(q)); dx += ax * k * DT; dy += ay * k * DT; x += dx * DT; y += dy * DT;
    if (keep) path.push([x, y]);
    if (x * x + y * y > 1 && i > 2) break;
  }
  const n = Math.hypot(dx, dy); return { out: wrap(Math.atan2(y, x)), dir: wrap(Math.atan2(dy, dx)), dx: dx / n, dy: dy / n, path };
}

export class AskMind {
  constructor() {
    this.h = []; const s = 0.085;
    for (let x = -0.8; x <= 0.801; x += s) for (let y = -0.8; y <= 0.801; y += s) if (x * x + y * y <= 0.66) for (const g of PULLS) this.h.push([x, y, g]);
    this.beams = []; for (let a = 0; a < 20; a++) for (const rho of [0.04, 0.2, 0.36, 0.52, 0.68, 0.84]) this.beams.push(beamFrom((a + (Math.round(rho * 50) % 2) / 2) / 20 * TAU, rho));
    this.table = this.beams.map(() => null); this.reset(); this.ready = 0;
  }
  reset() { this.w = new Float64Array(this.h.length).fill(1 / this.h.length); }
  // the table of what every beam would do in every possible world; built a slice at a time so nothing stutters
  work(ms = 6) { const t0 = performance.now(); while (this.ready < this.beams.length && performance.now() - t0 < ms) { this.table[this.ready] = this.codes(this.beams[this.ready]); this.ready++; } return this.ready / this.beams.length; }
  codes(b) { const c = new Uint16Array(this.h.length); for (let i = 0; i < c.length; i++) { const o = trace(b, this.h[i]); c[i] = Math.floor(o.out / TAU * NO) * ND + Math.floor(wrap(o.dir - o.out) / TAU * ND); } return c; }
  worth(code) {                                            // bits this beam is expected to give, from what is known so far
    const m = this.m1 ||= new Float64Array(NO * ND), q = this.m2 ||= new Float64Array(NO * ND); m.fill(0); q.fill(0);
    for (let i = 0; i < code.length; i++) if (this.w[i] > 1e-7) m[code[i]] += this.w[i];
    for (let o = 0; o < NO; o++) for (let d = 0; d < ND; d++) { const v = m[o * ND + d]; if (v) for (let j = -KO.w; j <= KO.w; j++) q[((o + j + NO) % NO) * ND + d] += v * KO.k[j + KO.w]; }
    let H = 0; for (let o = 0; o < NO; o++) { let any = 0; for (let d = 0; d < ND; d++) any += q[o * ND + d]; if (any < 1e-9) continue; for (let d = 0; d < ND; d++) { let v = 0; for (let j = -KD.w; j <= KD.w; j++) v += q[o * ND + (d + j + ND) % ND] * KD.k[j + KD.w]; if (v > 1e-12) H -= v * Math.log2(v); } }
    return Math.max(0, H - BLUR);
  }
  best() { this.work(1e9); let v = -1, k = 0; this.table.forEach((c, i) => { const w = this.worth(c); if (w > v) { v = w; k = i; } }); return { worth: v, beam: this.beams[k] }; }
  see(b, o) {
    let t = 0;
    for (let i = 0; i < this.h.length; i++) { if (this.w[i] < 1e-12) { this.w[i] = 0; continue; } const q = trace(b, this.h[i]), e = (diff(q.out, o.out) / SO) ** 2 + (diff(q.dir - q.out, o.dir - o.out) / SD) ** 2; this.w[i] *= Math.exp(-0.5 * Math.min(e, 60)) + 1e-9; t += this.w[i]; }
    for (let i = 0; i < this.h.length; i++) this.w[i] /= t;
  }
  entropy() { let H = 0; for (const p of this.w) if (p > 0) H -= p * Math.log2(p); return H; }
  forecast(b, n = 72) { const p = new Float64Array(n), sd = SO; for (let i = 0; i < this.h.length; i++) if (this.w[i] > 1e-5) { const o = trace(b, this.h[i]).out; const c = Math.round(o / TAU * n); for (let d = -5; d <= 5; d++) { const j = (c + d + n) % n; p[j] += this.w[i] * Math.exp(-0.5 * (diff(j / n * TAU, o) / sd) ** 2); } } return p; }
  where() { let x = 0, y = 0, g = 0; this.h.forEach((h, i) => { x += h[0] * this.w[i]; y += h[1] * this.w[i]; g += h[2] * this.w[i]; }); return [x, y, g]; }
}

export function makeHidden(r, mind, sign) {
  for (;;) {
    const m = r.pick(mind.h), d = Math.hypot(m[0], m[1]); if (Math.sign(m[2]) !== sign || Math.abs(m[2]) < 0.1 || d < 0.24 || d > 0.7) continue;
    // two beams to predict: both must really be bent, in clearly different places
    const q = []; for (let k = 0; k < 400 && q.length < 2; k++) { const b = beamFrom(r() * TAU, r.between(0.05, 0.6)); const o = trace(b, m), s = wrap(Math.atan2(b.y + b.dy * 2 * Math.sqrt(1 - b.rho ** 2), b.x + b.dx * 2 * Math.sqrt(1 - b.rho ** 2))); const bend = Math.abs(diff(o.out, s)); if (bend > 32 * RAD && bend < 120 * RAD && q.every(p => Math.abs(diff(p.o.out, o.out)) > 60 * RAD && Math.abs(diff(p.b.theta, b.theta)) > 50 * RAD)) q.push({ b, o, straight: s }); }
    if (q.length === 2) return { m, tests: q };
  }
}
// log: for each scene {beams:[{worth, best}], answers:[{mu,c,x,ideal:{mu,c}}]}
export function scoreAsk(log) {
  let w = 0, W = 0, you = 0, best = 0, prom = 0, top = 0, n = 0;
  for (const s of log) { for (const b of s.beams) { w += Math.min(b.worth, b.best); W += b.best; } for (const a of s.answers) { you += bits(a.x, a.mu, a.c); best += bits(a.x, a.ideal.mu, a.ideal.c); prom += promise(a.c); top += promise(a.ideal.c); n++; } }
  const asked = W ? w / W : 0, used = best > 0 ? Math.max(0, Math.min(1, you / best)) : 0;
  return { score: 0.6 * asked + 0.4 * used, asked, used, worth: w, offer: W, you, best, promised: prom, promisedBest: top, n };
}
export { bestGesture };
