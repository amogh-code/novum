// Let go. Sparks keep arriving from a hidden source. They scatter, and now and then the
// source moves without warning. The question is always: was that noise, or has the world changed?
// After the change-point tasks of Nassar et al. (2010) and McGuire et al. (2014).
import { TAU, RAD, wrap, diff, bits, promise, bestGesture } from '../core/belief.js';

export function makeSource(r, n = 32) {
  const x = [], mean = [], sd = [], jumps = [];
  let m = r() * TAU, s = 9 * RAD, run = 0, next = 6 + r.int(3), stage = 0;
  for (let t = 0; t < n; t++) {
    if (run >= next) {
      const turn = (55 + r() * 125) * RAD * (r() < 0.5 ? -1 : 1);
      m = wrap(m + turn); run = 0; stage++; jumps.push(t);
      s = (stage === 2 || stage === 3 ? 21 : 9) * RAD;                 // a noisy stretch in the middle, where chasing is the mistake
      next = stage === 2 ? 8 + r.int(3) : 4 + r.int(4);
    }
    x.push(wrap(m + r.gauss() * s)); mean.push(m); sd.push(s); run++;
  }
  return { x, mean, sd, jumps, n };
}

// A perfect mind for this world. It is not told how noisy the source is or how often it moves.
export class SourceMind {
  constructor(bins = 90) {
    this.n = bins; this.S = [6, 9, 13, 20, 29].map(d => d * RAD); this.H = [1 / 24, 1 / 10, 1 / 5];
    this.w = this.H.map(() => this.S.map(() => new Float64Array(bins).fill(1 / (3 * 5 * bins))));
    this.K = this.S.map(s => { const k = new Float64Array(bins); let t = 0; for (let i = 0; i < bins; i++) { const d = diff(i / bins * TAU, 0); k[i] = Math.exp(-0.5 * (d / s) ** 2); t += k[i]; } return k.map(v => v / t * bins / TAU); });
    this.move();
  }
  move() {                                                             // the source may have jumped since last time
    this.w.forEach((byS, h) => { let tot = 0; for (const a of byS) for (const v of a) tot += v; const u = this.H[h] * tot / (this.S.length * this.n); for (const a of byS) for (let i = 0; i < this.n; i++) a[i] = a[i] * (1 - this.H[h]) + u; });
  }
  predict() {                                                          // density of the next spark, one value per bin
    const p = new Float64Array(this.n);
    this.S.forEach((_, s) => { const m = new Float64Array(this.n); for (const byS of this.w) for (let i = 0; i < this.n; i++) m[i] += byS[s][i]; const K = this.K[s]; for (let i = 0; i < this.n; i++) if (m[i] > 1e-9) for (let j = 0; j < this.n; j++) p[j] += m[i] * K[(j - i + this.n) % this.n]; });
    return p;
  }
  see(x) {
    let tot = 0; const n = this.n;
    this.w.forEach(byS => byS.forEach((a, s) => { for (let i = 0; i < n; i++) { const d = diff(x, i / n * TAU), sd = this.S[s]; a[i] *= Math.exp(-0.5 * (d / sd) ** 2) / sd; tot += a[i]; } }));
    for (const byS of this.w) for (const a of byS) for (let i = 0; i < n; i++) a[i] /= tot;
    this.move();
  }
}

// beliefs: [{mu, c}], one per spark, fixed before the spark landed
export function scoreSource(world, beliefs) {
  const mind = new SourceMind(); const track = []; let you = 0, best = 0, promisedSum = 0, promisedBest = 0;
  for (let t = 0; t < world.n; t++) {
    const g = bestGesture(mind.predict()), ideal = bits(world.x[t], g.mu, g.c), b = beliefs[t] || { mu: 0, c: 0 };
    const got = bits(world.x[t], b.mu, b.c); you += got; best += ideal; promisedSum += promise(b.c); promisedBest += promise(g.c);
    track.push({ mu: g.mu, c: g.c, ideal, got }); mind.see(world.x[t]);
  }
  const lag = who => {                                                 // sparks seen at the new place before moving there
    const out = []; world.jumps.forEach((j, k) => { const end = world.jumps[k + 1] ?? world.n; if (end - j < 3) return; let l = end - j; for (let t = j + 1; t < end; t++) if (Math.abs(diff(who(t), world.mean[j])) < 30 * RAD) { l = t - j; break; } out.push(l); }); return out.length ? out.reduce((a, b) => a + b, 0) / out.length : 0;
  };
  // how far a single stray spark drags the belief while nothing has really changed
  const pull = who => { let a = 0, b = 0; for (let t = 1; t < world.n; t++) { const since = t - Math.max(0, ...world.jumps.filter(j => j <= t)); if (world.jumps.includes(t) || since < 4) continue; const e = diff(world.x[t - 1], who(t - 1)); if (Math.abs(e) < 8 * RAD) continue; a += diff(who(t), who(t - 1)) / e; b++; } return b ? Math.max(0, Math.min(1, a / b)) : 0; };
  return { you, best, score: Math.max(0, Math.min(1, you / best)), track, moves: world.jumps.length, lag: lag(t => beliefs[t]?.mu ?? 0), lagBest: lag(t => track[t].mu), pull: pull(t => beliefs[t]?.mu ?? 0), pullBest: pull(t => track[t].mu), promised: promisedSum, promisedBest, n: world.n };
}
