import test from 'node:test'; import assert from 'node:assert/strict';
import { rng } from '../src/core/rng.js'; import { TAU, RAD, wrap, diff, bits, promise, bestGesture, density } from '../src/core/belief.js'; import { makeSource, SourceMind, scoreSource } from '../src/worlds/letgo.js';
test('belief is a probability and the centre is worth exactly nothing', () => {
  for (const c of [0, .3, .7, 1]) { let s = 0; for (let i = 0; i < 3600; i++) s += density(i / 3600 * TAU, 1, c) * TAU / 3600; assert.ok(Math.abs(s - 1) < 1e-3, c + ' ' + s); }
  assert.ok(Math.abs(bits(2, 0, 0)) < 1e-9); assert.ok(bits(0, 0, 1) > 4.5); assert.ok(bits(Math.PI, 0, 1) < -3); assert.ok(promise(1) > promise(.5));
});
const play = (w, f) => { const b = []; for (let t = 0; t < w.n; t++) b.push(f(t, w)); return scoreSource(w, b); };
export const bots = {
  centre: () => ({ mu: 0, c: 0 }),
  last: c => (t, w) => t ? { mu: w.x[t - 1], c } : { mu: 0, c: 0 },
  mean: () => (t, w) => { if (!t) return { mu: 0, c: 0 }; let s = 0, k = 0; for (let i = 0; i < t; i++) { s += Math.sin(w.x[i]); k += Math.cos(w.x[i]); } return { mu: Math.atan2(s, k), c: .5 }; },
  delta: (a, c) => { let mu = null; return (t, w) => { if (!t) { mu = null; return { mu: 0, c: 0 }; } mu = mu === null ? w.x[t - 1] : wrap(mu + a * diff(w.x[t - 1], mu)); return { mu, c }; }; },
};
test('a perfect mind beats every rule of thumb, and never-adapting is punished', () => {
  const avg = f => { let s = 0; for (let k = 0; k < 24; k++) s += play(makeSource(rng(k * 7 + 1)), f()).score; return s / 24; };
  const r = { centre: avg(() => bots.centre), sure: avg(() => bots.last(1)), last: avg(() => bots.last(.55)), mean: avg(() => bots.mean()), delta: avg(() => bots.delta(.5, .6)), slow: avg(() => bots.delta(.2, .6)) };
  console.log(r); assert.equal(r.centre, 0); assert.ok(r.last > r.sure); assert.ok(r.delta > r.slow); for (const v of Object.values(r)) assert.ok(v < .95);
});
test('100% is reachable, and only by the perfect mind', () => {
  let s = 0; for (let k = 0; k < 20; k++) { const w = makeSource(rng(k + 500)), m = new SourceMind(); s += play(w, t => { const g = bestGesture(m.predict()); m.see(w.x[t]); return g; }).score; }
  assert.ok(Math.abs(s / 20 - 1) < 1e-9);
});
