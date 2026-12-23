import { CauseMind, makeColony, scoreCause } from '../worlds/cause.js';
import { TAU, RAD, diff, choiceBits } from '../core/belief.js';
import { GOLD, WHITE } from '../stage/stage.js';
import { SAY } from '../core/score.js';
const H = 6;
export async function cause(S, r) {
  const log = [];
  for (const level of [0, 1]) {
    S.clear(); const w = makeColony(r, level), m = new CauseMind(), ang = [0, 1, 2, 3, 4, 5].map(i => -Math.PI / 2 + (i + .5) * TAU / 6), pos = [...ang.map(a => [Math.cos(a) * .62, Math.sin(a) * .62]), [0, 0]], lit = new Float64Array(7), rows = []; let pick = -1, can = false, wires = 0, names = 0;
    const near = () => { const p = S.pointer; if (!p.seen) return -1; let k = -1, b = .3; for (let i = 0; i < 6; i++) { const d = Math.hypot(p.x - pos[i][0], p.y - pos[i][1]); if (d < b) { b = d; k = i; } } return k; };
    const fire = (mask, by = -1) => { rows.push({ mask, by }); for (let i = 0; i < 7; i++) if (mask & (1 << i)) { lit[i] = 1; if (i < 6) S.sound?.note(i * 2, .06, 1.2); } if (mask & (1 << H)) S.sound?.thud(.3); };
    let last = S.now; const P = [...w.parent, w.driver];
    S.draw(ctx => {
      const dt = (S.now - last) / 1000; last = S.now; pick = can ? near() : -1; const C = [];
      for (let i = 0; i < 7; i++) { lit[i] = Math.max(0, lit[i] - dt * 1.5); const [x, y] = pos[i], v = lit[i], big = i === H ? .085 : .062, e = 1 - v;
        if (v > 0) S.hoop(x, y, big + .16 * e, `rgba(255,255,255,${.7 * v * v})`, 1.2); S.glow(x, y, big * 3.2, .7 * v * v);
        S.hoop(x, y, big, i === pick ? '#fff' : `rgba(236,238,242,${.55 + .45 * v})`, i === pick ? 2.2 : i === H ? 1.8 : 1.2); S.dot(x, y, big * S.R * (.28 + .5 * v), i === H ? WHITE : `rgba(236,238,242,${.5 + .5 * v})`);
        // every beat it has had so far, in order: filled if it fired, gold where you were the one touching
        rows.forEach((q, k) => { const n = 9, px = x + (k - (n - 1) / 2) * .026, py = y + big + .055, on = q.mask & (1 << i); if (q.by === i) S.line([[px, py - .02], [px, py + .02]], GOLD, 3); else if (on) S.line([[px, py - .016], [px, py + .016]], 'rgba(236,238,242,.9)', 2); else S.dot(px, py, .8, 'rgba(236,238,242,.35)'); });
        if (names) S.text(w.names[i] || w.heart, x, y - big - .05, { size: 13, a: names }); }
      if (wires) for (let i = 0; i < 7; i++) if (P[i] !== -1) { const a = pos[P[i]], b = pos[i], k = i === H ? 1 : .42; C.push([a[0], a[1], a[0] + (b[0] - a[0]) * wires, a[1] + (b[1] - a[1]) * wires, 520 * k * wires, .024]); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], tip = [b[0] - u[0] * .1, b[1] - u[1] * .1]; if (wires > .9) S.line([[tip[0] - u[0] * .04 - u[1] * .022, tip[1] - u[1] * .04 + u[0] * .022], tip, [tip[0] - u[0] * .04 + u[1] * .022, tip[1] - u[1] * .04 - u[0] * .022]], i === H ? WHITE : 'rgba(236,238,242,.5)', 1.6); }
      S.chains = C; if (can) for (let i = 0; i < 3 + level; i++) S.dot((i - (2 + level) / 2) * .03, 1.075, 2.2, i < rows.length - 5 ? 'rgba(236,238,242,.2)' : WHITE);
    });
    S.words(level ? 'Another heart, a harder one.' : 'One of these drives the heart.'); await S.wait(1100); for (const b of w.beats) { fire(b); m.watch(b); await S.wait(980); }
    S.words(`Touch ${level ? 'four' : 'three'}. See what each one sets off.`); can = true; const touches = [], used = 3 + level;
    for (let k = 0; k < used; k++) { const best = m.best(); S.probe = { world: 'cause', phase: 'touch', body: best.body, pos }; let i; do { await S.commit(); S.free(); i = near(); } while (i < 0); S.probe = null; const o = w.reach(i); touches.push({ worth: m.worth(i), best: best.worth }); fire(o, i); m.touch(i, o); if (k === 0) S.words(''); if (k === used - 1) can = false; await S.wait(700); }
    const id = m.answer(); S.words('Now point to the one wired straight to the heart.'); S.belief.choices = ang; S.belief.on = 1; S.probe = { world: 'cause', phase: 'answer', body: id.body, c: id.c, ang }; const a = await S.commit(); S.probe = null; S.words('');
    let body = 0; ang.forEach((x, i) => { if (Math.abs(diff(x, a.mu)) < Math.abs(diff(ang[body], a.mu))) body = i; }); const right = body === w.driver, b = choiceBits(6, a.c, right); log.push({ touches, c: a.c, right, ideal: id.worth });
    await S.tween(1200, v => { wires = v; }); lit[w.driver] = lit[H] = 1; S.sound?.thud(.3); S.land(ang[w.driver], b); await S.wait(700); S.belief.on = 0; await S.tween(600, v => { names = v; }); S.words('Real wiring, from the nervous system of a worm.'); if (!level) await S.tapOr(4500); S.free(); S.belief.choices = null;
  }
  const q = scoreCause(log); await S.wait(900); S.words(SAY.cause(q)); await S.gauge(q.score); await S.tap(); return q;
}
