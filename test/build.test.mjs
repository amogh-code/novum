import test from 'node:test'; import assert from 'node:assert/strict';
import { shortestAll, MARKS, SPARE, attempt, scoreBuild } from '../src/worlds/build.js';
test('the stored shortest ways are really the shortest, and they arrive', () => {
  const best = shortestAll(144, 14);
  for (const set of MARKS) for (const [target, touches, way] of set) {
    assert.equal(best[target].touches, touches, 'mark ' + target);
    const a = attempt({ target, best: touches, allowed: touches + SPARE }); for (const w of way.split(' ')) w === 'k' ? a.keep() : a.go(+w);
    assert.equal(a.over, 'reached'); assert.equal(a.touches, touches);
    assert.ok(touches + (target > 10 ? SPARE : 1) < target, 'walking must not be enough');
  }
});
test('one tool is not enough for the long mark, tools made of tools are', () => {
  for (const [target, best] of MARKS[2]) { let one = 1e9; for (let k = 2; k < target; k++) one = Math.min(one, k + 1 + Math.floor((target - k) / k) + (target % k)); assert.ok(one > best + SPARE, target + ' needs ' + one + ' with a single tool'); }
});
test('scores fall with waste and retries', () => {
  const s = (touches, tries, reached = true, far = 1) => scoreBuild([{ target: 120, best: 14, touches, tries, reached, far, kept: 1 }]).score;
  assert.equal(s(14, 1), 1); assert.ok(s(17, 1) < .85); assert.ok(s(14, 2) < .9); assert.ok(s(18, 1, false, .5) < .2);
});
