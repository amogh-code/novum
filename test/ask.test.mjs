import test from 'node:test'; import assert from 'node:assert/strict';
import { rng } from '../src/core/rng.js'; import { TAU, RAD, wrap, diff, bestGesture } from '../src/core/belief.js'; import { AskMind, makeHidden, trace, beamFrom, scoreAsk } from '../src/worlds/ask.js';
const mind = new AskMind(); const t0 = performance.now(); while (mind.work(50) < 1); const built = performance.now() - t0;
test('light travels straight when nothing is there', () => { for (const th of [0, 1, 4]) { const b = beamFrom(th, .3), o = trace(b, [0, 0, 0]); assert.ok(Math.abs(diff(o.out, Math.atan2(b.y + 2 * b.dy * Math.sqrt(.91), b.x + 2 * b.dx * Math.sqrt(.91)))) < .05); } });
function run(pick, answer, seeds = 10) {
  let S = { score: 0, asked: 0, used: 0 }, left = 0; for (let k = 0; k < seeds; k++) {
    const r = rng(k * 31 + 3), log = []; for (const sign of [1, -1]) { const w = makeHidden(r, mind, sign); mind.reset(); const beams = []; for (let i = 0; i < 4; i++) { const best = mind.best(), b = pick(r, best, i); const worth = mind.worth(mind.codes(b)); beams.push({ worth, best: Math.max(worth, best.worth) }); mind.see(b, trace(b, w.m)); } left += mind.entropy(); const answers = w.tests.map(q => { const ideal = bestGesture(mind.forecast(q.b)); return { x: q.o.out, ideal, ...answer(q, ideal, r) }; }); log.push({ beams, answers }); }
    const s = scoreAsk(log); for (const f in S) S[f] += s[f] / seeds; } return { ...Object.fromEntries(Object.entries(S).map(([a, b]) => [a, +b.toFixed(2)])), bitsLeft: +(left / seeds / 2).toFixed(2) };
}
test('better questions score higher, whatever the luck of the answer', () => {
  console.log('table built in', built.toFixed(0), 'ms for', mind.h.length, 'worlds x', mind.beams.length, 'beams');
  const same = beamFrom(0.3, .3);
  const R = { perfect: run((r, b) => b.beam, (q, i) => i), random: run(r => beamFrom(r() * TAU, r()), (q, i) => i), repeat: run(() => same, (q, i) => i), edge: run(r => beamFrom(r() * TAU, .9), (q, i) => i), assumeStraight: run(r => beamFrom(r() * TAU, r()), q => ({ mu: q.straight, c: .6 })), shrug: run(r => beamFrom(r() * TAU, r()), () => ({ mu: 0, c: 0 })) };
  console.table(R); assert.ok(R.perfect.score > .97); assert.ok(R.perfect.asked > R.random.asked); assert.ok(R.random.asked > R.repeat.asked); assert.ok(R.shrug.used === 0);
});
