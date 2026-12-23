// Cause. Six bodies pulse around a heart. Some always beat with it, but only one is wired straight to it.
// Watching cannot tell you which: you have to reach in and make something happen.
// After Steyvers et al. (2003) and Bramley, Lagnado and Speekenbrink (2015).
import { choiceBits, choicePromise } from '../core/belief.js';
import { EASIER, HARDER } from '../data/worm.js';
const H = 6;

// every possible wiring in which each body has at most one driver and the heart has exactly one
let ALL = null;
function wirings() {
  if (ALL) return ALL; const cap = 200000, reach = new Uint8Array(cap * 7), parent = new Int8Array(cap * 7); let n = 0; const p = new Int8Array(7);
  const up = new Int8Array(7);
  for (let code = 0; code < 7 ** 6; code++) {
    let c = code; for (let i = 0; i < 6; i++) { let v = c % 7; c = (c - v) / 7; p[i] = v === 6 ? -1 : v < i ? v : v + 1; }        // skips itself; value 6 is the heart
    for (let d = 0; d < 6; d++) {
      p[H] = d; let good = true;
      for (let i = 0; i < 7 && good; i++) { let x = i, g = 0; while (p[x] !== -1) { x = p[x]; if (++g > 7) { good = false; break; } } }
      if (!good) continue;
      const o = n * 7; for (let i = 0; i < 7; i++) { parent[o + i] = p[i]; reach[o + i] = 0; } for (let i = 0; i < 7; i++) { let x = i; while (x !== -1) { reach[o + x] |= 1 << i; x = p[x]; } } n++;
    }
  }
  return ALL = { n, reach: reach.subarray(0, n * 7), parent: parent.subarray(0, n * 7) };
}
export class CauseMind {
  constructor() { const a = wirings(); this.a = a; this.live = new Uint32Array(a.n); for (let i = 0; i < a.n; i++) this.live[i] = i; this.count = a.n; }
  keep(f) { let k = 0; for (let i = 0; i < this.count; i++) if (f(this.live[i])) this.live[k++] = this.live[i]; this.count = k; }
  watch(mask) { const P = this.a.parent; this.keep(w => { for (let i = 0; i < 7; i++) { const q = P[w * 7 + i]; if (q !== -1 && ((mask >> i) & 1) !== ((mask >> q) & 1)) return false; } return true; }); }
  touch(i, mask) { const R = this.a.reach; this.keep(w => R[w * 7 + i] === mask); }
  belief() { const b = new Float64Array(6), P = this.a.parent; for (let i = 0; i < this.count; i++) b[P[this.live[i] * 7 + H]]++; return b.map(v => v / this.count); }
  worth(i) {                                                // bits touching body i is expected to give about which one drives the heart
    const m = new Map(), P = this.a.parent, R = this.a.reach; for (let k = 0; k < this.count; k++) { const w = this.live[k] * 7, o = R[w + i]; let c = m.get(o); if (!c) m.set(o, c = new Float64Array(6)); c[P[w + H]]++; }
    const ent = c => { let t = 0, h = 0; for (const v of c) t += v; for (const v of c) if (v) h -= v / t * Math.log2(v / t); return [t, h]; }; const all = new Float64Array(6); let after = 0; for (const c of m.values()) { const [t, h] = ent(c); after += t / this.count * h; c.forEach((v, j) => all[j] += v); } return Math.max(0, ent(all)[1] - after);
  }
  best() { let v = -1, k = 0; for (let i = 0; i < 6; i++) { const w = this.worth(i); if (w > v + 1e-9) { v = w; k = i; } } return { worth: v, body: k }; }
  answer() { const b = this.belief(); let k = 0; b.forEach((v, i) => { if (v > b[k]) k = i; }); let best = 0, c = 0; for (let s = 0; s <= 1.001; s += 0.02) { const e = b[k] * choiceBits(6, s, true) + (1 - b[k]) * choiceBits(6, s, false); if (e > best) { best = e; c = s; } } return { body: k, c, worth: best }; }
}
export function makeColony(r, level) {
  const [heart, names, parent0, driver0] = r.pick(level ? HARDER : EASIER); const order = r.shuffle([0, 1, 2, 3, 4, 5]), to = i => (i < 0 || i === H ? i : order.indexOf(i));
  const parent = order.map(i => to(parent0[i])), driver = to(driver0), P = [...parent, driver];
  const reach = i => { let m = 0; for (let j = 0; j < 7; j++) { let x = j; while (x !== -1) { if (x === i) { m |= 1 << j; break; } x = P[x]; } } return m; };
  const roots = [0, 1, 2, 3, 4, 5].filter(i => P[i] === -1), top = (() => { let x = driver; while (P[x] !== -1) x = P[x]; return x; })();
  // a few beats of life: families fire together, strangers fire on their own time
  let beats; do { beats = Array.from({ length: 5 }, () => { let m = 0; for (const q of roots) if (r() < 0.55) m |= reach(q); return m; }); } while (beats.filter(m => m & (1 << H)).length < 3 || beats.every(m => m & (1 << H)) || roots.some(q => q !== top && beats.every(m => ((m >> q) & 1) === ((m >> H) & 1))) || beats.some(m => m === 0));
  return { names: order.map(i => names.split(' ')[i]), heart, parent, driver, reach, beats, top, level };
}
export function scoreCause(log) {                            // [{touches:[{worth,best}], c, right, ideal}]
  let w = 0, W = 0, you = 0, best = 0, prom = 0, top = 0, idle = 0; for (const s of log) { for (const t of s.touches) { w += t.worth; W += t.best; if (t.best > 0.1 && t.worth < 0.06) idle++; } you += choiceBits(6, s.c, s.right); best += s.ideal; prom += choicePromise(6, s.c); top += s.ideal; }
  const asked = W ? w / W : 1, used = best > 0 ? Math.max(0, Math.min(1, you / best)) : 0; return { score: 0.5 * asked + 0.5 * used, asked, used, you, best, promised: prom, promisedBest: top, n: log.length, idle, right: log.filter(s => s.right).length };
}
