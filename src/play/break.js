import { Tries, scoreBreak } from '../worlds/break.js';
import { TAU, RAD, wrap, diff } from '../core/belief.js';
import { GOLD, WHITE } from '../stage/stage.js';
import { SAY } from '../core/score.js';
const W = .5, M = .032, CAP = 34;
export async function breakout(S, r) {
  const log = []; let gap = r() * TAU;
  for (let level = 0; level < 4; level++) {
    S.clear(); gap = wrap(gap + (120 + r() * 120) * RAD); const m = { x: 0, y: 0, vx: 0, vy: 0 }, p = S.pointer, tries = new Tries(), t0 = S.now; let half = level === 3 ? 0 : 15 * RAD, free = false, shake = { a: 0, k: 0 }, tear = null, still = 0, away = 0, hit = { a: -9, t: -9 }, crossed = false, last = S.now, down = null, hold = false, show = false, ghost = null;
    const sec = () => (S.now - t0) / 1000, act = () => ghost || (p.seen && p.over && (!p.touch || p.down) ? p : null); S.words(level === 0 ? 'Let it out.' : '');
    const off = S.listen(k => {
      if (free) return; if (k === 'down') down = { x: p.x, y: p.y, r: p.r, th: p.th, t: S.now, wall: Math.abs(p.r - W) < (p.touch ? .13 : .085) && Math.abs(diff(p.th, gap)) > half };
      if (k === 'move' && p.down && down?.wall) { const d = p.r - down.r; if (Math.hypot(p.x - down.x, p.y - down.y) > .035) hold = true; if (hold && level === 3 && Math.abs(d) > .16) rip(p.th, tries.add('pull the wall', sec())); }
      if (k === 'up') { if (down && !hold && S.now - down.t < 500 && Math.hypot(p.x - down.x, p.y - down.y) < .03) { tries.add(down.wall ? 'press' : 'press', sec()); S.sound?.tick(); } else if (hold && level !== 3) tries.add('pull the wall', sec()); hold = false; down = null; }
    });
    const rip = (a) => { if (free) return; free = true; tear = { a, t: 0 }; S.sound?.chord(3); S.tween(900, v => { tear.t = v; }).catch(() => {}); };
    S.draw(() => {
      const dt = Math.min(.033, (S.now - last) / 1000); last = S.now; const f = act();
      if (!free) {
        const sp = f && !ghost ? p.moved : 0; if (!ghost) p.moved = 0; if (f && sp < .004) still += dt; else if (f) still = 0; if (!f) away += dt; else away = 0; const calm = !f || still > .55;
        if (still > 1.3 && still - dt <= 1.3 && level > 1) tries.add('hold still', sec()); if (away > .9 && away - dt <= .9 && level > 1 && p.seen) tries.add('leave', sec());
        // your hand pushes the light away, always
        if (f && !(level === 2 && calm)) { const dx = m.x - f.x, dy = m.y - f.y, d = Math.hypot(dx, dy) + .05; if (d < 1.1) { const k = 1.1 / (d * d + .06); m.vx += dx / d * k * dt; m.vy += dy / d * k * dt; } }
        if (level === 2) { if (f && !calm) { const e = diff(Math.atan2(f.y, f.x), gap); gap = wrap(gap + e * (1 - Math.exp(-dt * 9))); } else { const k = .55 + .6 * Math.min(1.5, calm ? still + away : 0); m.vx += (Math.cos(gap) * .62 - m.x) * k * dt * 2.2; m.vy += (Math.sin(gap) * .62 - m.y) * k * dt * 2.2; } }
        const drag = Math.exp(-dt * 2.1); m.vx *= drag; m.vy *= drag; const v = Math.hypot(m.vx, m.vy); if (v > 1.3) { m.vx *= 1.3 / v; m.vy *= 1.3 / v; } m.x += m.vx * dt; m.y += m.vy * dt; const rr = Math.hypot(m.x, m.y), a = Math.atan2(m.y, m.x);
        if (rr > W - M) { if (half && Math.abs(diff(a, gap)) < half - .02) { if (rr > W + M) free = true; } else { const n = [Math.cos(a), Math.sin(a)], vn = m.vx * n[0] + m.vy * n[1]; m.x = n[0] * (W - M); m.y = n[1] * (W - M); if (vn > 0) { m.vx -= 1.35 * vn * n[0]; m.vy -= 1.35 * vn * n[1]; } if (vn > .12 && (Math.abs(diff(a, hit.a)) > 40 * RAD || S.now - hit.t > 700)) { if (f && level > 1) tries.add('push', sec()); shake = { a, k: 1, w: vn }; S.sound?.thud(.1 + .1 * Math.min(1, vn)); } hit = { a, t: S.now }; } }
        // the wall answers when your hand crosses it, like a string
        if (f) { const inn = Math.hypot(f.x, f.y) < W; if (crossed !== inn) { const th = Math.atan2(f.y, f.x); if (!half || Math.abs(diff(th, gap)) > half) { shake = { a: th, k: 1.4, w: .5 }; S.sound?.note(Math.round(th / TAU * 12), .05, .7); } crossed = inn; } }
      } else { const rr = Math.hypot(m.x, m.y), a = tear ? tear.a : Math.atan2(m.y, m.x), u = tear && rr < W ? [Math.cos(a), Math.sin(a)] : [m.x / (rr || 1), m.y / (rr || 1)]; m.vx += (u[0] * 1.1 - m.vx) * dt * 5; m.vy += (u[1] * 1.1 - m.vy) * dt * 5; if (rr < 1) { m.x += m.vx * dt; m.y += m.vy * dt; } }
      shake.k *= Math.exp(-dt * 5); const pull = hold && down?.wall && !free ? { a: p.th, d: Math.max(-.2, Math.min(.2, p.r - W)) } : null, fade = free ? (tear ? 1 - .8 * tear.t : .45) : 1, open = tear ? tear.t * 2.6 : 0, pts = [], g0 = tear ? tear.a : gap, h0 = tear ? Math.max(half, open) : half;
      for (let i = 0; i <= 220; i++) { const a = g0 + h0 + (TAU - 2 * h0) * i / 220; let R = W + .022 * shake.k * Math.sin(S.now / 24) * Math.exp(-((diff(a, shake.a) / .35) ** 2)); if (pull) R += pull.d * Math.exp(-((diff(a, pull.a) / .3) ** 2)); if (tear) R += .12 * tear.t * Math.sin(i / 220 * TAU * 2 + S.now / 300); pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
      S.line(pts, `rgba(236,238,242,${.85 * fade})`, 1.8); if (half && !tear) for (const s of [-1, 1]) S.dot(Math.cos(gap + s * half) * W, Math.sin(gap + s * half) * W, 2.6, `rgba(236,238,242,${fade})`);
      S.glow(m.x, m.y, .2, .85); S.dot(m.x, m.y, M * S.R * .55, '#fff'); const B = [[m.x, m.y, 70, .075]]; if (f) { S.hoop(f.x, f.y, .02, ghost ? GOLD : WHITE, 1.4); B.push([f.x, f.y, 95, .13]); } S.bodies = B; S.probe = { world: 'break', level, m: { ...m }, gap, W, free };
    });
    await S.until(() => free || sec() > CAP); const solved = free; if (!solved) { // show it
      show = true; S.words(level === 3 ? 'The wall was only ever a line.' : level === 2 ? 'It only opens when you stop.' : 'Out through the gap.'); if (level === 3) { const a = Math.PI * .25; ghost = { x: Math.cos(a) * W, y: Math.sin(a) * W }; await S.wait(500); await S.tween(900, v => { ghost.x = Math.cos(a) * (W + .25 * v); ghost.y = Math.sin(a) * (W + .25 * v); }); rip(a); ghost = null; } else { ghost = null; free = true; m.x = Math.cos(gap) * W; m.y = Math.sin(gap) * W; } }
    await S.until(() => Math.hypot(m.x, m.y) >= .985); S.land(Math.atan2(m.y, m.x)); S.probe = null; off(); if (solved) S.words(level === 3 ? 'The wall was only ever a line.' : level === 2 ? 'It only opened when you stopped.' : ''); await S.wait(level > 1 ? 2100 : 700); if (level > 1) log.push({ tries: Math.max(1, tries.list.length), kinds: tries.kinds, repeats: tries.repeats, longest: tries.longest, solved, list: tries.list });
  }
  const q = scoreBreak(log); S.words(SAY.break(q)); await S.gauge(q.score); await S.tap(); return q;
}
