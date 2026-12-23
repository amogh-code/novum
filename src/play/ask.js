import { beamFrom, trace, makeHidden, scoreAsk } from '../worlds/ask.js';
import { TAU, bits, bestGesture } from '../core/belief.js';
import { GOLD, WHITE } from '../stage/stage.js';
import { SAY } from '../core/score.js';
import { colourAt } from '../core/light.js';
const TINT = [300, 440, 610, 690, 790].map(d => a => colourAt(d, a));
export async function ask(S, r, { mind }) {
  await S.until(() => mind.work(6) >= 1); const log = [];
  for (const sign of r() < .5 ? [1, -1] : [-1, 1]) {
    S.clear(); mind.reset(); const h = makeHidden(r, mind, sign), sent = [], entry = { beams: [], answers: [] }; let aim = true, show = 0, test = null;
    S.draw(() => {
      sent.forEach((q, i) => { const n = q.o.path.length, c = TINT[i % 5], head = Math.min(n, Math.round(q.t * n)), stub = Math.round(n * .13); const shown = Math.max(stub, Math.round(show * n));
        S.line(q.o.path.slice(0, Math.min(head, shown)), c(.95), 2); if (show) S.line(q.o.path.slice(0, head), c(.9), 1.6); if (q.t >= 1) S.line(q.o.path.slice(n - stub), c(.95), 2);
        S.dot(q.b.x, q.b.y, 3, c(1)); if (q.t >= 1) { const e = q.o.path[n - 1]; S.dot(e[0], e[1], 4.4, c(1)); S.dot(e[0], e[1], 1.8, '#000'); }
        if (show) { const a = Math.atan2(q.b.y, q.b.x), P = (f, col, w) => S.line([[Math.cos(a) * 1.07, Math.sin(a) * 1.07], [Math.cos(a) * (1.07 + f), Math.sin(a) * (1.07 + f)]], col, w); if (q.best) { P(.032 * q.best * show, GOLD, 1.4); P(.032 * Math.max(.1, q.worth) * show, WHITE, 4); } } });
      if (aim && S.pointer.seen) { const p = S.pointer, b = beamFrom(p.th, Math.min(.96, p.r)), c = TINT[sent.length % 5], e = [b.x + b.dx * 2 * Math.sqrt(1 - b.rho ** 2), b.y + b.dy * 2 * Math.sqrt(1 - b.rho ** 2)]; S.line([[b.x, b.y], e], c(.3), 1, [2, 7]); S.line([[b.x, b.y], [b.x + b.dx * .2, b.y + b.dy * .2]], c(.9), 2); S.dot(b.x, b.y, 4, c(1)); S.hoop(p.x, p.y, .014, c(.9), 1.2); }
      for (let i = 0; aim && i < 4; i++) S.dot(-.045 + i * .03, 1.0 + .075, 2.2, i < sent.length ? 'rgba(236,238,242,.2)' : WHITE);
      if (test) { const n = test.o.path.length, k = .5 + .5 * Math.sin(S.now / 260); S.line([[test.b.x - test.b.dx * .16, test.b.y - test.b.dy * .16], [test.b.x + test.b.dx * .13, test.b.y + test.b.dy * .13]], WHITE, 2.4); S.dot(test.b.x, test.b.y, 3.5 + 1.5 * k, WHITE); if (test.t) S.line(test.o.path.slice(0, Math.round(test.t * n)), 'rgba(255,255,255,.0)', 1); }
    });
    S.words(log.length ? 'Another one. It may not behave the same.' : 'Something in here bends light. Send four beams.');
    for (let k = 0; k < 4; k++) {
      const best = mind.best(); S.probe = { world: 'ask', phase: 'beam', best: best.beam, h }; const c = await S.commit(); S.free(); S.probe = null; const b = beamFrom(S.pointer.th, Math.min(.96, S.pointer.r)), o = trace(b, h.m, true), q = { b, o, t: 0, worth: mind.worth(mind.codes(b)), best: best.worth };
      entry.beams.push({ worth: q.worth, best: Math.max(q.best, q.worth) }); sent.push(q); S.sound?.sweep(true); aim = false; await S.tween(620, t => { q.t = t; }, x => x); S.strike(o.out, 90, .04, .8); S.sound?.strike(o.out); mind.see(b, o); await S.wait(260); aim = k < 3; if (k === 0) S.words('');
    }
    S.belief.on = 1;
    for (let k = 0; k < 2; k++) {
      const u = h.tests[k], f = bestGesture(mind.forecast(u.b)); test = { b: u.b, o: trace(u.b, h.m, true), t: 0 }; S.words(k ? '' : 'Where will this one come out?'); S.probe = { world: 'ask', phase: 'predict', ideal: f, x: u.o.out }; const a = await S.commit(); S.probe = null; S.words('');
      entry.answers.push({ mu: a.mu, c: a.c, x: u.o.out, ideal: { mu: f.mu, c: f.c } }); S.sound?.sweep(false); await S.arrive(u.o.out, { ms: 760, bits: bits(u.o.out, a.mu, a.c) }); sent.push({ b: u.b, o: test.o, t: 1 }); await S.wait(950); S.free(); test = null;
    }
    S.belief.on = 0; log.push(entry); S.words(h.m[2] > 0 ? 'It was here, pulling light in.' : 'It was here, pushing light away.'); await S.tween(1700, t => { show = t; S.bodies = [[h.m[0], h.m[1], 330 * t, .1]]; }); if (log.length === 1) await S.tapOr(4200);
  }
  const q = scoreAsk(log); S.words(SAY.ask(q)); await S.gauge(q.score); await S.tap(); return q;
}
