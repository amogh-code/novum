// The one gesture. Where you point is what you believe, how far you reach from the
// centre is how sure you are. This turns that into a probability and scores it in bits.
export const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const wrap = a => { a %= TAU; return a < 0 ? a + TAU : a; };
export const diff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };   // a minus b, shortest way
const FLOOR = 0.1, KMAX = 131;                   // even the surest reach keeps a tenth in hand; the tightest is about 5 degrees
export const REST = 0.16, FULL = 0.94;           // inside REST the reach counts as "I don't know"
export const certainty = rho => Math.min(1, Math.max(0, (rho - REST) / (FULL - REST)));
export const kappa = c => KMAX * c ** 2.2;
const logI0 = k => { if (k < 3.75) { const t = (k / 3.75) ** 2; return Math.log(1 + t * (3.5156229 + t * (3.0899424 + t * (1.2067492 + t * (0.2659732 + t * (0.0360768 + t * 0.0045813)))))); } const t = 3.75 / k; return k - 0.5 * Math.log(k) + Math.log(0.39894228 + t * (0.01328592 + t * (0.00225319 + t * (-0.00157565 + t * (0.00916281 + t * (-0.02057706 + t * (0.02635537 + t * (-0.01647633 + t * 0.00392377)))))))); };
export const density = (phi, mu, c) => { const k = kappa(c); return FLOOR / TAU + (1 - FLOOR) * Math.exp(k * Math.cos(phi - mu) - logI0(k)) / TAU; };
export const bits = (phi, mu, c) => Math.log2(density(phi, mu, c) * TAU);      // information gained over knowing nothing
// what a given certainty promises: the bits you would earn on average if it were justified
const promised = new Float64Array(101).fill(NaN);
export function promise(c) {
  const i = Math.round(c * 100); if (!Number.isNaN(promised[i])) return promised[i];
  let s = 0; const n = 1440; for (let j = 0; j < n; j++) { const p = density(j / n * TAU, 0, i / 100); s += p * Math.log2(p * TAU) * TAU / n; }
  return promised[i] = s;
}
// the same gesture when the answers are k separate things around the ring
export const choiceP = (k, c) => 1 / k + (0.97 - 1 / k) * c;
export const choiceBits = (k, c, right) => Math.log2(right ? choiceP(k, c) * k : (1 - choiceP(k, c)) / (k - 1) * k);
export const choicePromise = (k, c) => { const p = choiceP(k, c), q = (1 - p) / (k - 1); return p * Math.log2(p * k) + (k - 1) * q * Math.log2(q * k); };
// best certainty to show for a spread of `sd` radians: used by the test players
export function bestCertainty(sd) { let best = 0, bv = -9; for (let c = 0; c <= 1.0001; c += 0.02) { let s = 0; for (let i = -40; i <= 40; i++) { const x = i / 40 * Math.min(Math.PI, 4 * sd); s += Math.exp(-0.5 * (x / sd) ** 2) * bits(x, 0, c); } if (s > bv) { bv = s; best = c; } } return best; }

// the best single gesture for a whole distribution (n equal bins round the ring): what a perfect mind would show with your hand
const table = new Map();
function bitTable(n) {                              // bits earned at an offset of j bins for each certainty step
  if (table.has(n)) return table.get(n); const T = [];
  for (let i = 0; i <= 25; i++) { const a = new Float64Array(n); for (let j = 0; j < n; j++) a[j] = bits(j / n * TAU, 0, i / 25); T.push(a); }
  table.set(n, T); return T;
}
export function bestGesture(p) {
  const n = p.length, T = bitTable(n); let tot = 0; for (const v of p) tot += v;
  // candidate directions: the highest smoothed peaks
  const sm = new Float64Array(n); for (let i = 0; i < n; i++) for (let d = -4; d <= 4; d++) sm[i] += p[(i + d + n) % n] * Math.exp(-d * d / 8);
  const order = Array.from(sm.keys()).sort((a, b) => sm[b] - sm[a]), cand = []; for (const i of order) { if (cand.every(j => Math.min((i - j + n) % n, (j - i + n) % n) > n / 12)) cand.push(i); if (cand.length === 2) break; }
  let best = { mu: 0, c: 0, v: 0 };
  for (const i0 of cand) for (let o = -3; o <= 3; o++) { const i = (i0 + o + n) % n; for (let k = 1; k <= 25; k++) { let v = 0; const a = T[k]; for (let j = 0; j < n; j++) v += p[j] * a[(j - i + n) % n]; v /= tot; if (v > best.v) best = { mu: i / n * TAU, c: k / 25, v }; } }
  return best;
}
