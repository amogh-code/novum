import { makeScene, ideal, at, PUCK, scoreImagine } from '../worlds/imagine.js';
import { bits } from '../core/belief.js';
import { WHITE } from '../stage/stage.js';
import { SAY } from '../core/score.js';
export async function imagine(S, r) {
  const log = [], kinds = [0, 2, 1, 3];
  for (const [n, kind] of kinds.entries()) {
    S.clear(); const w = makeScene(r, kind), id = ideal(w), end = Math.min(4, Math.max(...w.real.bodies.map(b => b.end || 0)) + .1); let t = 0, now = w.real, gone = 0, trail = 0, start = 0, hush = 1;
    S.draw(() => {
      const B = [];
      now.bodies.forEach((b, i) => {
        const white = i === 0, fade = i === 1 ? 1 - gone : 1, p = at(b.path, t), out = b.end !== undefined && t >= b.end; const col = a => (white ? `rgba(255,255,255,${a})` : i === 1 ? `rgba(160,190,255,${a})` : `rgba(236,238,242,${a})`);
        // what really happened stays on the glass, with a mark every quarter second
        if (trail && now === w.real) { const pts = [], last = Math.min(t, b.end ?? 99); for (let u = 0; u <= last; u += .04) pts.push(at(b.path, u)); pts.push(at(b.path, last)); if (Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) > .01) S.line(pts, col(.5 * trail * (white ? 1 : .7)), white ? 1.6 : 1); }
        if (!out && fade > .02) { S.hoop(p[0], p[1], PUCK * .93, col(.9 * fade), white ? 2 : 1.4); if (white) { S.glow(p[0], p[1], PUCK * 2.4, .4); S.dot(p[0], p[1], PUCK * S.R * .5, col(1)); } else S.dot(p[0], p[1], PUCK * S.R * .22, col(.75 * fade)); B.push([p[0], p[1], 62 * fade * (white ? 1.25 : 1), PUCK * 1.05]); }
        if (i === 1 && gone > .02) S.hoop(p[0], p[1], PUCK * .93, `rgba(160,190,255,${.55 * gone})`, 1, [2, 6]);
        if (start && !(i === 1 && gone > .5)) { const q = w.pucks[i], v = Math.hypot(q.vx, q.vy); if (v > .01) { const u = PUCK * 1.15, L = u + .24 * v * start; S.line([[q.x + q.vx / v * u, q.y + q.vy / v * u], [q.x + q.vx / v * L, q.y + q.vy / v * L]], col(.95), 2); } }
      });
      if (gone > .5 && w.trace) { for (const tr of w.trace) S.line(tr.pts, tr.col, tr.w, tr.dash); } S.bodies = B;
    });
    const hits = (from, to, e) => { for (const h of e.hits) if (h.t > from && h.t <= to) S.sound?.note(h.i * 3 + h.j, .12, 1.4); }, runTo = async (e, sp = 1) => { let p = 0; await S.tween(e / sp * 1000, v => { hits(p, v * e, now); p = t = v * e; }, x => x); };
    S.words(n ? '' : 'Watch the white one.'); trail = 1; await S.wait(700); await runTo(end); S.land(w.seen, null, true); await S.wait(500);
    // keep the real past as faint lines, then run it backwards and take one thing out
    w.trace = w.real.bodies.map((b, i) => { const pts = []; for (let u = 0; u <= Math.min(end, b.end ?? end); u += .04) pts.push(at(b.path, u)); return { pts, col: i === 0 ? 'rgba(255,255,255,.42)' : 'rgba(160,190,255,.26)', w: i ? 1 : 1.4, dash: i ? [3, 5] : null }; });
    S.sound?.sweep(false); await S.tween(900, v => { t = end * (1 - v); }); await S.tween(700, v => { gone = v; start = v; });
    S.words(n ? '' : 'Without that one, where does the white one go?'); S.belief.on = 1; S.probe = { world: 'imagine', ideal: id, x: w.answer }; const a = await S.commit(); S.probe = null; S.words(''); log.push({ x: w.answer, mu: a.mu, c: a.c, ideal: id, seen: w.seen, line: w.line });
    now = w.alt; start = 0; await runTo(w.alt.bodies[0].end); S.land(w.answer, bits(w.answer, a.mu, a.c)); await S.wait(1500); S.free();
  }
  S.belief.on = 0; const q = scoreImagine(log); S.words(SAY.imagine(q)); await S.gauge(q.score); await S.tap(); return q;
}
