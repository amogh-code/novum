import { makeSource, scoreSource } from '../worlds/letgo.js';
import { TAU } from '../core/belief.js';
import { flower } from '../stage/figures.js';
import { SAY } from '../core/score.js';
export async function letgo(S, r) {
  const w = makeSource(r), said = []; S.belief.on = 1; S.words('Stay where the next one will land.'); let t = -1, k = 0; const seen = [];
  S.draw(() => { if (k > 0) S.arc(1 + .24 * (1 - k), 0, TAU, `rgba(236,238,242,${.42 * k})`, 1); seen.forEach(([a, i]) => { const age = t - i; if (age < 7) S.dot(Math.cos(a), Math.sin(a), 2.4, `rgba(236,238,242,${.75 * (1 - age / 7)})`); }); });
  await S.wait(900);
  for (t = 0; t < w.n; t++) {
    S.probe = { world: 'letgo', t, seen: w.x.slice(0, t), w }; await S.tween(t < 4 ? 1750 : 1420, v => { k = v; }, x => x * x); const b = S.value(); if (!S.pointer.seen) b.c = 0; said.push(b); k = 0; S.land(w.x[t], null, true); seen.push([w.x[t], t]); if (t === 3) S.words('');
  }
  S.probe = null; await S.wait(700); S.belief.on = 0; const q = scoreSource(w, said); await S.wait(500);
  let p = 0; S.draw(() => flower(S, w, q, said, p));
  S.words('White is you. Gold is a perfect mind that saw the same sparks.'); await S.tween(4200, v => { p = v; }, x => x); await S.wait(600); S.words(SAY.letgo(q)); await S.gauge(q.score); await S.tap(); return q;
}
