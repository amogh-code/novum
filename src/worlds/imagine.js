// Imagine. You watch something happen once. Then one body is taken out of the past and you say
// where the white one would have gone instead. The only way to answer is to run a world that never existed.
// After the counterfactual simulation work of Gerstenberg, Goodman, Lagnado and Tenenbaum (2021).
import { TAU, RAD, wrap, diff, bits, promise, bestGesture } from '../core/belief.js';
export const PUCK = 0.095;
const D2 = (2 * PUCK) ** 2;

// exact event-driven motion: straight lines between clean, equal-mass, elastic hits
export function run(pucks, tmax = 6) {
  const b = pucks.map(p => ({ ...p, t: 0, live: true, out: null, path: [[0, p.x, p.y]] })), hits = []; let t = 0;
  for (let guard = 0; guard < 40; guard++) {
    let best = tmax, ev = null;
    for (let i = 0; i < b.length; i++) {
      const p = b[i]; if (!p.live) continue; const vv = p.vx * p.vx + p.vy * p.vy;
      if (vv > 1e-9) { const pv = p.x * p.vx + p.y * p.vy, c = p.x * p.x + p.y * p.y - 1, s = pv * pv - vv * c; const te = (-pv + Math.sqrt(Math.max(0, s))) / vv; if (te >= -1e-9 && t + te < best) { best = t + te; ev = [i, -1]; } }
      for (let j = i + 1; j < b.length; j++) {
        const q = b[j]; if (!q.live) continue; const dx = q.x - p.x, dy = q.y - p.y, dvx = q.vx - p.vx, dvy = q.vy - p.vy, dv = dx * dvx + dy * dvy; if (dv >= -1e-9) continue;
        const v2 = dvx * dvx + dvy * dvy, disc = dv * dv - v2 * (dx * dx + dy * dy - D2); if (disc <= 0) continue; const th = (-dv - Math.sqrt(disc)) / v2; if (th >= -1e-9 && t + th < best) { best = t + th; ev = [i, j]; }
      }
    }
    const dt = best - t; for (const p of b) if (p.live) { p.x += p.vx * dt; p.y += p.vy * dt; } t = best;
    if (!ev) break; const p = b[ev[0]];
    if (ev[1] < 0) { p.live = false; p.out = wrap(Math.atan2(p.y, p.x)); p.path.push([t, p.x, p.y]); p.end = t; if (b.every(q => !q.live || (Math.abs(q.vx) + Math.abs(q.vy) < 1e-6))) break; continue; }
    const q = b[ev[1]]; let nx = q.x - p.x, ny = q.y - p.y; const n = Math.hypot(nx, ny); nx /= n; ny /= n; const k = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny; p.vx -= k * nx; p.vy -= k * ny; q.vx += k * nx; q.vy += k * ny; p.path.push([t, p.x, p.y]); q.path.push([t, q.x, q.y]); hits.push({ t, i: ev[0], j: ev[1], x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
  }
  for (const p of b) if (p.live) p.path.push([tmax, p.x, p.y]);
  return { bodies: b, hits, t };
}
export function at(path, t) { let i = 1; while (i < path.length - 1 && path[i][0] < t) i++; const a = path[i - 1], b = path[i] || a, s = b[0] - a[0] > 1e-9 ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 1; return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s]; }

const heading = (r, sp, toward = 0.45) => { const a = r() * TAU, x = Math.cos(a) * 0.9, y = Math.sin(a) * 0.9, u = r() * TAU, k = r() * toward, dx = Math.cos(u) * k - x, dy = Math.sin(u) * k - y, n = Math.hypot(dx, dy); return { x, y, vx: dx / n * sp, vy: dy / n * sp }; };
const still = r => { const a = r() * TAU, d = r.between(0.05, 0.6); return { x: Math.cos(a) * d, y: Math.sin(a) * d, vx: 0, vy: 0 }; };
const touch = (e, a, b) => e.hits.find(h => (h.i === a && h.j === b) || (h.i === b && h.j === a));

// four kinds of past: struck, struck second-hand, saved from a collision, and second-hand with a bystander
export function makeScene(r, kind) {
  for (let tries = 0; tries < 60000; tries++) {
    const w = heading(r, r.between(0.62, 0.8)), p = [w];
    if (kind === 0) p.push(heading(r, r.between(0.6, 0.9)));
    else { p.push(heading(r, r.between(0.75, 1.05)), still(r)); if (kind === 3) p.push(still(r)); }
    if (p.some((a, i) => p.some((b, j) => j > i && Math.hypot(a.x - b.x, a.y - b.y) < 0.36))) continue;
    const real = run(p); if (real.bodies[0].out === null || real.bodies[0].end > 3.4) continue;
    const hit = touch(real, 0, 1), other = touch(real, 0, 2), knock = touch(real, 1, 2);
    if (kind === 0 && (!hit || hit.t < 0.45)) continue;
    if ((kind === 1 || kind === 3) && (hit || !knock || !other || knock.t > other.t - 0.15 || knock.t < 0.4)) continue;
    if (kind === 2 && (real.hits.some(h => h.i === 0 || h.j === 0) || !knock || knock.t < 0.4)) continue;
    const gone = p.map((b, i) => i === 1 ? { x: 9 + i, y: 9, vx: 0, vy: 0 } : b), alt = run(gone); if (alt.bodies[0].out === null || alt.bodies[0].end > 3.6) continue;
    const turned = Math.abs(diff(alt.bodies[0].out, real.bodies[0].out)); if (turned < 42 * RAD) continue;
    const line = run([w]).bodies[0].out;
    if (kind === 2 && !touch(alt, 0, 2)) continue;
    if (kind === 3 && (!alt.hits.some(h => h.i === 0) || Math.abs(diff(alt.bodies[0].out, line)) < 35 * RAD)) continue;
    // the answer has to be knowable: a careful eye that is slightly off everywhere should still land close
    const spread = sight(r, gone, 90); let s = 0, c = 0; for (const a of spread) { s += Math.sin(a); c += Math.cos(a); } const R = Math.hypot(s, c) / spread.length; if (R < 0.955) continue;
    return { kind, pucks: p, gone, real, alt, answer: alt.bodies[0].out, seen: real.bodies[0].out, line, spread };
  }
  return makeScene(r, Math.max(0, kind - 1));
}
// what a perfect simulation would give when it starts from slightly blurred sight
export function sight(r, pucks, n) { const o = []; for (let k = 0; k < n; k++) { const q = pucks.map(b => { const a = 2.2 * RAD * r.gauss(), s = 1 + 0.02 * r.gauss(), ca = Math.cos(a) * s, sa = Math.sin(a) * s; return { x: b.x + 0.012 * r.gauss(), y: b.y + 0.012 * r.gauss(), vx: b.vx * ca - b.vy * sa, vy: b.vx * sa + b.vy * ca }; }); const e = run(q).bodies[0].out; if (e !== null) o.push(e); } return o; }
export function ideal(scene, n = 72) { const p = new Float64Array(n); for (const a of scene.spread) for (let j = 0; j < n; j++) p[j] += Math.exp(-0.5 * (diff(j / n * TAU, a) / (5 * RAD)) ** 2); return bestGesture(p); }
export function scoreImagine(log) {                         // [{x, mu, c, ideal, seen, line}]
  let you = 0, best = 0, prom = 0, top = 0, stuck = 0; for (const a of log) { you += bits(a.x, a.mu, a.c); best += bits(a.x, a.ideal.mu, a.ideal.c); prom += promise(a.c); top += promise(a.ideal.c); if (a.c > 0.15 && Math.abs(diff(a.mu, a.seen)) < Math.min(25 * RAD, Math.abs(diff(a.mu, a.x)))) stuck++; }
  return { score: Math.max(0, Math.min(1, you / best)), you, best, promised: prom, promisedBest: top, n: log.length, stuck, close: log.filter(a => Math.abs(diff(a.mu, a.x)) < 25 * RAD).length };
}
