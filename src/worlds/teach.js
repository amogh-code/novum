// Teach. You can see where the light is and another mind cannot. You may only show it a few places.
// The pupil is a small network wired with the real connection strengths of the human brain; what you show
// enters through the visual areas that really look at that part of the world, spreads through the wiring,
// and the pupil generalises from the activity it leaves behind. Good teaching means knowing what it already
// believes and choosing the one example that changes it most.
// Teaching as choosing examples for a mind you model: Shafto, Goodman and Griffiths (2014), Vélez et al. (2023).
// Using the human connectome as a working network: Suárez et al. (2021).
import { TAU, RAD, wrap, diff } from '../core/belief.js';
import { links } from '../data/wiring.js';
export const N = 72, STEPS = 7;

// The visual field is laid out across the back of the brain: each half sees the opposite side, the fold's upper
// lip (cuneus) sees below, its lower lip (lingual) sees above, the bottom of the fold sees the horizon.
const EYES = [[3, 45, 1], [11, -45, 1], [19, 0, 1], [9, 0, 0.55], [37, 135, 1], [45, 225, 1], [53, 180, 1], [43, 180, 0.55]];   // region, angle it looks at (y down), sharpness
let NET = null;
export function network() {
  if (NET) return NET; const W = links(), n = 68; let v = new Float64Array(n).fill(1), lam = 1;
  for (let k = 0; k < 60; k++) { const u = new Float64Array(n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) u[i] += W[i][j] * v[j]; lam = Math.hypot(...u); v = u.map(x => x / lam); }
  const wave = theta => {                                  // activity after each step along the wiring
    const b = new Float64Array(n); for (const [i, a, s] of EYES) b[i] = Math.exp(3.2 * s * (Math.cos(theta - a * RAD) - 1)) * (0.6 + 0.4 * s);
    let x = new Float64Array(n); const out = []; for (let t = 0; t < STEPS; t++) { const y = new Float64Array(n); for (let i = 0; i < n; i++) { let s = b[i] * 1.6; for (let j = 0; j < n; j++) if (W[i][j]) s += 0.95 / lam * W[i][j] * x[j]; y[i] = Math.tanh(s); } x = y; out.push(x); } return out;
  };
  const waves = Array.from({ length: N }, (_, i) => wave(i / N * TAU)), feat = waves.map(w => { const f = []; w.forEach(x => f.push(...x)); return f; });
  // what counts is how an example differs from the average one
  const mean = feat[0].map((_, k) => feat.reduce((a, f) => a + f[k], 0) / N); const z = feat.map(f => f.map((x, k) => x - mean[k])), len = z.map(f => Math.hypot(...f));
  const K = z.map((a, i) => Float64Array.from(z, (b, j) => { let s = 0; for (let k = 0; k < a.length; k++) s += a[k] * b[k]; return s / (len[i] * len[j]); }));
  return NET = { W, wave, waves, K, lam };
}
export class Pupil {
  constructor(prior = null) { const { K } = network(); this.f = prior ? Float64Array.from(prior) : new Float64Array(N); this.C = K.map(r => Float64Array.from(r)); }
  copy() { const p = Object.create(Pupil.prototype); p.f = Float64Array.from(this.f); p.C = this.C.map(r => Float64Array.from(r)); return p; }
  learn(i, lit) {                                          // one example, one exact update
    const y = lit ? 1 : -1, c = Float64Array.from(this.C[i]), g = 1 / (c[i] + 0.06), e = y - this.f[i];
    for (let a = 0; a < N; a++) this.f[a] += c[a] * g * e; for (let a = 0; a < N; a++) { const ca = c[a] * g; if (Math.abs(ca) > 1e-9) for (let b = 0; b < N; b++) this.C[a][b] -= ca * c[b]; }
  }
  p(i) { const z = 2.2 * this.f[i] / Math.sqrt(1 + 2.2 * Math.max(0, this.C[i][i])); return Math.min(0.96, Math.max(0.04, 1 / (1 + Math.exp(-1.7 * z)))); }
  belief() { return Float64Array.from({ length: N }, (_, i) => this.p(i)); }
  knows(world) { let s = 0; for (let i = 0; i < N; i++) { const p = this.p(i); s += 1 + Math.log2(world[i] ? p : 1 - p); } return s / N; }   // bits about each place, 1 is everything
}
export const place = theta => Math.round(wrap(theta) / TAU * N) % N;
export function worthOf(pupil, world, i) { const q = pupil.copy(); q.learn(i, world[i]); return q.knows(world) - pupil.knows(world); }
// The best set of lessons, not just the best next one: start greedy and from the edges of the light, then
// keep swapping single lessons for better ones until nothing improves.
export function bestLessons(pupil, world, n, mid, half) {
  const after = set => { const q = pupil.copy(); for (const i of set) q.learn(i, world[i]); return q; }, value = set => after(set).knows(world);
  const greedy = []; for (let k = 0; k < n; k++) { const q = after(greedy); let v = -9, b = 0; for (let i = 0; i < N; i += 2) { const p = q.copy(); p.learn(i, world[i]); const w = p.knows(world); if (w > v) { v = w; b = i; } } greedy.push(b); }
  const edges = [mid - half + 0.1, mid + half - 0.1, mid - half - 0.35, mid + half + 0.35, mid + Math.PI].slice(0, n).map(place);
  let top = null; for (const set of [greedy, edges]) {
    let v = value(set); for (let sweep = 0; sweep < 3; sweep++) { let moved = false; for (let k = 0; k < n; k++) { const q = after(set.filter((_, j) => j !== k)); let bv = v, b = set[k]; for (let i = 0; i < N; i++) { const p = q.copy(); p.learn(i, world[i]); const w = p.knows(world); if (w > bv + 1e-6) { bv = w; b = i; } } if (b !== set[k]) { set[k] = b; v = bv; moved = true; } } if (!moved) break; }
    if (!top || v > top.value) top = { set, value: v };
  }
  return top;
}
const arc = (mid, half) => Uint8Array.from({ length: N }, (_, i) => (Math.abs(diff(i / N * TAU, mid)) <= half ? 1 : 0));
export function makePupil(r, level) {                      // level 0 knows nothing, level 1 is sure of something false
  const mid = r() * TAU, half = r.between(level ? 40 : 46, level ? 52 : 62) * RAD, world = arc(mid, half); let prior = null, wrong = null;
  if (level) { wrong = wrap(mid + (r() < 0.5 ? -1 : 1) * r.between(95, 150) * RAD); prior = Float64Array.from({ length: N }, (_, i) => 1.5 * Math.exp(4.5 * (Math.cos(i / N * TAU - wrong) - 1)) - 0.55); }
  const lessons = level ? 5 : 4, pupil = new Pupil(prior), best = bestLessons(pupil, world, lessons, mid, half);
  return { world, mid, half, wrong, lessons, pupil, start: pupil.knows(world), plan: best.set, top: best.value, level };
}
export function scoreTeach(log) {                          // [{lessons:[{worth}], start, end, top}]
  let got = 0, all = 0, wasted = 0; for (const s of log) { for (const l of s.lessons) if (l.worth < 0.03) wasted++; got += Math.max(0, s.end - s.start); all += s.top - s.start; }
  return { score: Math.max(0, Math.min(1, got / all)), wasted, n: log.reduce((a, s) => a + s.lessons.length, 0), end: log.map(s => s.end), top: log.map(s => s.top), start: log.map(s => s.start) };
}
