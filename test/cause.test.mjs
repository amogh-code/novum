import test from 'node:test'; import assert from 'node:assert/strict';
import { rng } from '../src/core/rng.js'; import { CauseMind, makeColony, scoreCause } from '../src/worlds/cause.js';
const t0 = performance.now(); new CauseMind(); const built = performance.now() - t0;
function play(pick, answer, seeds = 24) {
  const S = { score: 0, asked: 0, used: 0, right: 0 }; for (let k = 0; k < seeds; k++) { const r = rng(k * 19 + 7), log = []; for (const lv of [0, 1]) { const w = makeColony(r, lv), m = new CauseMind(); w.beats.forEach(b => m.watch(b)); const touches = [], seen = []; for (let i = 0; i < 3 + lv; i++) { const best = m.best(), b = pick(r, best, seen, w, m); touches.push({ worth: m.worth(b), best: best.worth }); const o = w.reach(b); m.touch(b, o); seen.push([b, o]); } assert.ok(m.belief()[w.driver] > 0); const id = m.answer(), a = answer(id, seen, r, w); log.push({ touches, c: a.c, right: a.body === w.driver, ideal: id.worth }); } const s = scoreCause(log); S.score += s.score / seeds; S.asked += s.asked / seeds; S.used += s.used / seeds; S.right += s.right / seeds / 2; } return Object.fromEntries(Object.entries(S).map(([a, b]) => [a, +b.toFixed(2)]));
}
test('watching leaves several suspects, touching settles it', () => { let s = 0; for (let k = 0; k < 20; k++) { const w = makeColony(rng(k), k % 2), m = new CauseMind(); w.beats.forEach(b => m.watch(b)); s += [...m.belief()].filter(v => v > .01).length / 20; } console.log('possible wirings', new CauseMind().count, 'built in', built.toFixed(0), 'ms; suspects after watching', s.toFixed(1)); assert.ok(s >= 3.5); });
test('stopping at the first thing that works is punished', () => {
  const rnd = (r, b, seen) => { let i; do i = r.int(6); while (seen.some(s => s[0] === i)); return i; };
  const R = { perfect: play((r, b) => b.body, id => id), random: play(rnd, id => id), firstThatWorks: play(rnd, (id, seen) => { const h = seen.find(s => s[1] & 64); return h ? { body: h[0], c: .85 } : { body: 0, c: 0 }; }), guess: play(rnd, (id, s, r) => ({ body: r.int(6), c: .5 })) }; console.table(R);
  assert.ok(R.perfect.asked > .999 && R.perfect.score > .84); assert.ok(R.perfect.asked > R.random.asked); assert.ok(R.random.score > R.firstThatWorks.score);
});
