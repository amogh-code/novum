// Learning the gesture: two sparks. The first one nobody could know, and saying so is the right answer.
import { TAU, RAD, wrap, bits } from '../core/belief.js';
export async function practice(S, r) {
  S.words('A spark will land on this ring. Point to where.'); S.belief.on = 1; S.pointer.r = Math.min(S.pointer.r, .9); const seen = [];
  let x = r() * TAU; S.probe = { world: 'practice', x, know: false }; const off = S.draw(() => { for (const [a, t] of seen) { const k = Math.max(.25, 1 - (S.now - t) / 5000); S.dot(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 2.6, `rgba(236,238,242,${k})`); } });
  // show what reaching does while they find it: words change with the hand
  const watch = S.listen(k => { if (k === 'move' || k === 'down') { const c = S.value().c; S.words(c < .02 ? 'The centre means: I don\u2019t know.' : c > .62 ? 'Far out means: I am sure.' : 'A spark will land on this ring. Point to where.'); } });
  const first = await S.commit(); watch(); S.probe = null; S.words(''); await S.arrive(x, { ms: 1100, bits: bits(x, first.mu, first.c) }); seen.push([x, S.now]); await S.wait(500);
  S.words(first.c < .16 ? 'Right. Nobody could know.' : 'Nobody could have known. The centre says that.'); await S.tapOr(2600); S.free();
  const m = r() * TAU, near = () => wrap(m + r.gauss() * 9 * RAD); S.words('Now watch.'); for (let i = 0; i < 5; i++) { const a = near(); await S.arrive(a, { ms: 520, quiet: true }); seen.push([a, S.now]); await S.wait(120); }
  x = near(); S.probe = { world: 'practice', x: m, know: true }; S.words('And the next?'); const second = await S.commit(); S.probe = null; S.words(''); const b = bits(x, second.mu, second.c); await S.arrive(x, { ms: 900, bits: b }); await S.wait(500);
  S.words(b > 2.2 ? 'That is knowing. The brighter it was there, the more you knew.' : second.c < .16 ? 'You knew more than that. Reach out when you do.' : 'What counts is how bright it was where it landed.'); await S.tapOr(3600); S.free(); off(); S.words('');
  return { first: first.c, second: b };
}
