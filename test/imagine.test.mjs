import test from 'node:test'; import assert from 'node:assert/strict';
import { rng } from '../src/core/rng.js'; import { TAU, RAD, wrap, diff } from '../src/core/belief.js'; import { run, makeScene, ideal, scoreImagine } from '../src/worlds/imagine.js';
test('hits conserve momentum and energy', () => { const p = [{ x: -.6, y: .02, vx: 1, vy: 0 }, { x: .1, y: 0, vx: 0, vy: 0 }]; const e = run(p, .8); const m = e.bodies.reduce((s, b) => [s[0] + b.vx, s[1] + b.vy, s[2] + b.vx ** 2 + b.vy ** 2], [0, 0, 0]); assert.equal(e.hits.length, 1); assert.ok(Math.abs(m[0] - 1) < 1e-9 && Math.abs(m[1]) < 1e-9 && Math.abs(m[2] - 1) < 1e-9); });
test('each kind of past can be made, and guessing from what was seen does not work', () => {
  const B = { perfect: (s, i) => i, repeatWhatISaw: s => ({ mu: s.seen, c: .6 }), straight: s => ({ mu: s.line, c: .6 }), shrug: () => ({ mu: 0, c: 0 }), roughSim: (s, i, r) => ({ mu: wrap(s.answer + r.gauss() * 18 * RAD), c: .45 }), goodSim: (s, i, r) => ({ mu: wrap(s.answer + r.gauss() * 9 * RAD), c: .65 }) }, S = {}, t0 = performance.now(); let made = 0;
  const sets = []; for (let k = 0; k < 14; k++) { const r = rng(k * 17 + 2); sets.push([0, 2, 1, 3].map(kind => { const s = makeScene(r, kind); made++; assert.equal(s.kind, kind); return { s, i: ideal(s) }; })); }
  console.log('scene search', ((performance.now() - t0) / made).toFixed(0), 'ms each');
  for (const [n, f] of Object.entries(B)) { let v = 0; const r = rng(4); for (const set of sets) v += scoreImagine(set.map(({ s, i }) => ({ x: s.answer, seen: s.seen, line: s.line, ideal: i, ...f(s, i, r) }))).score; S[n] = +(v / sets.length).toFixed(2); }
  console.log(S); assert.ok(S.perfect === 1); assert.ok(S.repeatWhatISaw < .1); assert.ok(S.goodSim > S.roughSim); assert.ok(S.straight < S.roughSim + .2);
});
