import test from 'node:test'; import assert from 'node:assert/strict';
import { rng } from '../src/core/rng.js'; import * as T from '../src/worlds/teach.js';
const net = T.network();
test('the pupil is wired like a brain: 68 regions, 697 links, similar places leave similar traces', () => {
  let links = 0; for (let i = 0; i < 68; i++) for (let j = i + 1; j < 68; j++) if (net.W[i][j]) links++; assert.equal(links, 697);
  for (let i = 0; i < T.N; i++) assert.ok(net.K[i][(i + 2) % T.N] > .8 && net.K[i][(i + 36) % T.N] < .1);
});
const play = (level, teach, n = 4) => { let s = 0, w = 0; for (let k = 0; k < n; k++) { const r = rng(k * 7 + 3), c = T.makePupil(r, level), l = []; for (let i = 0; i < c.lessons; i++) { const p = teach(c, i, r); l.push({ worth: T.worthOf(c.pupil, c.world, p) }); c.pupil.learn(p, c.world[p]); } const q = T.scoreTeach([{ lessons: l, start: c.start, end: c.pupil.knows(c.world), top: c.top }]); s += q.score / n; w += q.wasted / n; } return [+s.toFixed(2), +w.toFixed(1)]; };
test('knowing the pupil beats showing it what you know', () => {
  const same = (c, i, r) => T.place(c.mid), rnd = (c, i, r) => r.int(T.N), light = (c, i, r) => { let p; do p = r.int(T.N); while (!c.world[p]); return p; }, plan = (c, i) => c.plan[i];
  const edges = (c, i) => T.place([c.mid - c.half + .1, c.mid + c.half - .1, c.mid - c.half - .35, c.mid + c.half + .35, c.mid + Math.PI][i]);
  const R = {}; for (const [k, f] of Object.entries({ plan, edges, same, light, random: rnd })) R[k] = { blank: play(0, f), wrong: play(1, f) }; console.log(JSON.stringify(R));
  assert.ok(R.plan.blank[0] > .999 && R.plan.wrong[0] > .999); assert.ok(R.edges.blank[0] > R.same.blank[0] && R.edges.wrong[0] > R.light.wrong[0]); assert.ok(R.random.blank[0] < .6 && R.light.wrong[0] < .6);
});
