// Moving examples: each world played by an invisible hand, in a loop of a few seconds. They are shown on the
// start page and again just before each world, so nobody has to read how to play. Every demo is a plain function
// of time, so leaving one is only a matter of not drawing it again.
import { TAU, RAD } from '../core/belief.js'; import { GOLD, WHITE } from './stage.js'; import { colourAt } from '../core/light.js'; import { rng } from '../core/rng.js';
import { beamFrom, trace } from '../worlds/ask.js'; import { makeScene, at, PUCK } from '../worlds/imagine.js'; import { network, N } from '../worlds/teach.js'; import { brainNet, travel } from './figures.js';

const clamp = v => Math.min(1, Math.max(0, v)), soft = v => { v = clamp(v); return v * v * (3 - 2 * v); }, span = (t, a, b) => clamp((t - a) / (b - a)), ink = a => `rgba(236,238,242,${a})`;
const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
// a hand that moves between keyed places: [[time, x, y], ...]
const along = (keys, t) => { let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++; const a = keys[i], b = keys[i + 1] || a, u = b === a ? 0 : soft((t - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
const finger = (S, x, y, press = 0) => { S.dot(x, y, 7 - 2 * press, '#000'); S.hoop(x, y, (7 - 2 * press) / S.R, WHITE, 1.6); if (press > 0) S.hoop(x, y, (7 + 16 * (1 - press)) / S.R, ink(.7 * press), 1.2); };
const press = (t, at0) => (t >= at0 && t < at0 + .45 ? 1 - (t - at0) / .45 : 0);
const spark = (S, a, age) => { if (age < 0) return; const k = Math.max(0, 1 - age / .9); S.glow(Math.cos(a), Math.sin(a), .22, .95 * k * k); S.dot(Math.cos(a), Math.sin(a), 2.4 + 3 * k, ink(Math.max(.12, 1 - age / 4.5))); };
const point = (S, th, r) => { S.belief.on = 1; S.belief.fixed = { th, r }; };

const DEMOS = {
  letgo: { L: 9.4, still: 7.6, make() { const r = rng(5), A = -2.3, B = .25, x = Array.from({ length: 11 }, (_, i) => (i < 5 ? A : B) + r.gauss() * 7 * RAD); return (S, t) => {
    const n = (t - .3) / .82, i = Math.floor(n), gone = soft(span(t, 5.7, 6.5)), wide = Math.sin(gone * Math.PI); point(S, A + (B - A) * gone, .12 + .7 * soft(span(t, .5, 2.4)) - .45 * wide);
    x.forEach((a, k) => spark(S, a, t - .3 - (k + 1) * .82)); if (i < x.length && i >= 0) { const f = (n - i) ** 2; S.arc(1 + .2 * (1 - f), 0, TAU, ink(.42 * f), 1); } }; } },
  ask: { L: 7.6, still: 6, make() { const m = [.24, -.16, .17], B = [[-2.5, .42], [.4, .16], [1.35, .5]].map(([a, p]) => { const b = beamFrom(a, p); return { b, o: trace(b, m, true) }; }), tint = [300, 440, 690]; return (S, t) => {
    B.forEach(({ b, o }, i) => { const t0 = .9 + i * 1.5, v = span(t, t0, t0 + .7), n = o.path.length, c = a => colourAt(tint[i], a), e = o.path[n - 1]; if (t < t0 - .8) return; const aim = soft(span(t, t0 - .8, t0 - .2)); if (v < 1) S.line([[b.x, b.y], [b.x + b.dx * .3 * aim, b.y + b.dy * .3 * aim]], c(.95), 2.4); S.line(o.path.slice(0, Math.max(2, Math.round(v * n))), c(v ? .9 : 0), 2); S.dot(b.x, b.y, 4, c(aim)); if (v >= 1) { S.dot(e[0], e[1], 4.5, c(1)); S.glow(e[0], e[1], .2, .9 * Math.max(0, 1 - (t - t0 - .7) / .7)); } if (v < 1) finger(S, b.x * 1.0, b.y * 1.0, press(t, t0)); });
    const k = soft(span(t, 5, 5.9)); S.bodies = k ? [[m[0], m[1], 330 * k, .1]] : []; if (k) S.hoop(m[0], m[1], .15 + .1 * (1 - k), ink(.8 * k), 1.2, [2, 5]); }; } },
  imagine: { L: 9.2, still: 5, make() { let w; const r = rng(12); for (let i = 0; i < 40; i++) { w = makeScene(r, 0); const d = Math.abs(Math.atan2(Math.sin(w.answer - w.seen), Math.cos(w.answer - w.seen))); if (d > 1 && d < 2.4) break; } const E = Math.max(...w.real.bodies.map(b => Math.min(3, b.end || 0))), F = w.alt.bodies[0].end; const path = (b, end) => { const p = []; for (let u = 0; u <= Math.min(end, b.end ?? end); u += .04) p.push(at(b.path, u)); return p; }; return (S, t) => {
    const back = soft(span(t, 3, 3.8)), gone = soft(span(t, 3.7, 4.3)), now = t < 6.4 ? w.real : w.alt, u = t < 3 ? span(t, .4, 2.7) * E : t < 6.4 ? E * (1 - back) : span(t, 6.4, 8) * F, B = [];
    if (t > .4) S.line(path(w.real.bodies[0], t < 3 ? u : E), ink(t < 3 ? .6 : .28), 1.5, t < 3 ? null : [3, 5]); if (t > 6.4) S.line(path(w.alt.bodies[0], u), WHITE, 2);
    now.bodies.forEach((b, i) => { const p = at(b.path, u), a = i === 1 ? 1 - gone : 1; if (b.end !== undefined && u >= b.end) return; if (a > .02) { S.hoop(p[0], p[1], PUCK * .93, i ? `rgba(160,190,255,${.95 * a})` : WHITE, i ? 1.5 : 2.2); if (!i) S.dot(p[0], p[1], PUCK * S.R * .5, '#fff'); B.push([p[0], p[1], 66 * a, PUCK * 1.05]); } if (i === 1 && gone > .02) S.hoop(p[0], p[1], PUCK * (1 + .5 * gone), `rgba(160,190,255,${.6 * gone})`, 1.2, [2, 6]); }); S.bodies = B;
    if (t > 4.3) point(S, w.answer + .06, .05 + .82 * soft(span(t, 4.5, 5.6))); else { S.belief.on = 0; } spark(S, w.seen, t < 3.4 ? t - 2.75 : -1); spark(S, w.answer, t - 8); }; } },
  cause: { L: 8.2, still: 7, make() { const ang = [0, 1, 2, 3, 4, 5].map(i => -Math.PI / 2 + (i + .5) * TAU / 6), pos = [...ang.map(a => polar(a, .62)), [0, 0]], beats = [[.4, [0, 1, 2, 3, 4, 5, 6]], [2, [4]], [3.6, [2]], [5.2, [0, 1, 6]]], hand = [[1, .1, .95], [1.8, ...pos[4]], [2.6, ...pos[4]], [3.4, ...pos[2]], [4.2, ...pos[2]], [5, ...pos[0]], [8.2, ...pos[0]]]; return (S, t) => {
    const lit = new Float64Array(7); for (const [t0, who] of beats) for (const i of who) { const d = i === 6 && t0 > 1 ? .22 : 0; if (t >= t0 + d) lit[i] = Math.max(lit[i], 1 - (t - t0 - d) / 1.1); } const k = soft(span(t, 5.6, 6.3));
    if (k) { const [x, y] = pos[0]; S.chains = [[x, y, x * (1 - k), y * (1 - k), 560 * k, .026]]; } else S.chains = [];
    pos.forEach(([x, y], i) => { const v = lit[i], big = i === 6 ? .1 : .068; if (v > 0) S.hoop(x, y, big + .16 * (1 - v), ink(.7 * v * v), 1.2); S.glow(x, y, big * 3.2, .7 * v * v); S.hoop(x, y, big, i === 0 && k ? GOLD : ink(.6 + .4 * v), i === 6 ? 2 : 1.4); S.dot(x, y, big * S.R * (.28 + .5 * v), i === 6 ? WHITE : ink(.5 + .5 * v)); }); S.text('heart', 0, .16, { size: 14, a: .8 });
    if (t > 1) { const [x, y] = along(hand, t); finger(S, x, y, Math.max(press(t, 2), press(t, 3.6), press(t, 5.2))); } }; } },
  build: { L: 8.6, still: 4.4, make() { const TOP = -Math.PI / 2, ST = 20 * RAD, goal = 12, go = [[.8, 0, 1], [1.5, 1, 2], [2.2, 2, 3], [4.6, 3, 6], [5.5, 6, 9], [6.4, 9, 12]]; return (S, t) => {
    let s = 0; for (const [t0, a, b] of go) if (t >= t0) s = a + (b - a) * soft((t - t0) / .5); const now = TOP + s * ST, own = soft(span(t, 3.4, 4.2)), g = polar(TOP + goal * ST, 1), pulse = Math.max(press(t, 3.4), 0), done = span(t, 6.9, 7.3);
    S.ringOn = 1; S.setRing(f => { const x = (((f - TOP) % TAU) + TAU) % TAU / ST; return x > s + .05 ? -9 : x <= 3 ? .9 : 2.1; }); S.line([[g[0] * .94, g[1] * .94], [g[0] * 1.08, g[1] * 1.08]], GOLD, 3); S.glow(g[0], g[1], .16 + .1 * done, .55 + .4 * done, '246,204,112');
    S.arc(.86, now, now + ST, ink(t < 3.4 ? 1 : .4), 3); S.dot(...polar(now + ST, .86), 3.4, ink(t < 3.4 ? 1 : .4)); if (own) { S.arc(.72, now, now + 3 * ST * own, colourAt(425, 1), 5); S.dot(...polar(now + 3 * ST * own, .72), 4.6, WHITE); }
    S.hoop(0, 0, .17 + .03 * pulse, ink(.65 + .35 * pulse), 1.4 + pulse); S.text('remember', 0, 0, { size: Math.max(11, S.R * .045), a: .9 }); S.glow(...polar(now, 1), .2, .9); S.dot(...polar(now, 1), 5.5, '#fff');
    const p = along([[0, ...polar(TOP + ST, .86)], [.8, ...polar(TOP + ST, .86)], [2.3, ...polar(TOP + 3 * ST, .86)], [3.3, 0, .05], [3.7, 0, .05], [4.5, ...polar(TOP + 6 * ST, .72)], [5.4, ...polar(TOP + 9 * ST, .72)], [6.3, ...polar(TOP + 12 * ST, .72)], [8.6, ...polar(TOP + 12 * ST, .72)]], t); finger(S, p[0], p[1], Math.max(...[.8, 1.5, 2.2, 3.4, 4.6, 5.5, 6.4].map(q => press(t, q)))); }; } },
  break: { L: 7, still: 3.4, make() { const W = .5, gap = -.6, half = 17 * RAD, light = [[0, 0, 0], [1.2, 0, 0], [2.2, -.12, -.36], [3.2, .1, -.2], [4.3, ...polar(gap, .46)], [5.6, ...polar(gap, 1)], [7, ...polar(gap, 1)]], hand = [[0, -.3, .8], [1.2, .05, .28], [2.2, -.02, -.08], [3.2, -.26, -.06], [4.3, ...polar(gap, .2)], [5.2, ...polar(gap, .42)], [7, ...polar(gap, .3)]]; return (S, t) => {
    const [x, y] = along(light, t), [hx, hy] = along(hand, t), bump = Math.max(0, 1 - Math.abs(t - 2.25) / .3), pts = []; for (let i = 0; i <= 160; i++) { const a = gap + half + (TAU - 2 * half) * i / 160, d = Math.atan2(Math.sin(a + 1.9), Math.cos(a + 1.9)), R = W + .02 * bump * Math.sin(t * 60) * Math.exp(-((d / .4) ** 2)); pts.push(polar(a, R)); }
    S.line(pts, ink(.9), 2); for (const s of [-1, 1]) S.dot(...polar(gap + s * half, W), 3, WHITE); S.glow(x, y, .22, .9); S.dot(x, y, 5.5, '#fff'); S.bodies = [[x, y, 70, .075], [hx, hy, 95, .13]]; finger(S, hx, hy); if (t > 5.5) spark(S, gap, t - 5.5); }; } },
  teach: { L: 8.4, still: 7.6, make() { const net = network(), mid = -.7, half = .62, show = [mid + .05, mid + 2.1, mid - .45], act = new Float64Array(68); return (S, t) => {
    act.fill(0); let know = 0; show.forEach((a, i) => { const t0 = .9 + i * 2.1, v = span(t, t0, t0 + 1.5); if (v > 0 && v < 1) travel(net.waves[((Math.round(a / TAU * N) % N) + N) % N], v, act); know += soft(span(t, t0 + 1, t0 + 1.8)); }); brainNet(S, act);
    S.arc(1.075, mid - half, mid + half, 'rgba(255,255,255,.16)', S.R * .075); S.arc(1.075, mid - half, mid + half, '#fff', S.R * .022); S.ringOn = 1; S.setRing(f => { const d = Math.atan2(Math.sin(f - mid), Math.cos(f - mid)), w = 1.7 - .36 * know; return -3 + know * 2.1 * Math.exp(-((d / w) ** 4)); });
    show.forEach((a, i) => { const t0 = .9 + i * 2.1, k = soft(span(t, t0, t0 + .25)), p = polar(a, .955); if (!k) return; if (i !== 1) { S.dot(...p, 4.6, ink(k)); S.glow(...p, .16, .9 * Math.max(.4, 1 - (t - t0))); } else { S.dot(...p, 5, '#000'); S.hoop(...p, 5 / S.R, ink(.9 * k), 1.5); } });
    const h = along([[0, .3, .3], [.8, ...polar(show[0], .98)], [2, ...polar(show[0], .98)], [2.9, ...polar(show[1], .98)], [4.1, ...polar(show[1], .98)], [5, ...polar(show[2], .98)], [8.4, ...polar(show[2], .98)]], t); finger(S, h[0], h[1], Math.max(press(t, .9), press(t, 3), press(t, 5.1))); }; } },
};
const made = {};
// starts a demo on the disc and returns a function that takes it off again
export function playDemo(S, name) {
  const d = DEMOS[name], f = made[name] ||= d.make(), t0 = S.now; let turn = 0; S.belief.on = 0; S.belief.fixed = null; S.ringOn = 0; S.bodies = []; S.chains = [];
  const off = S.draw(() => { const s = (S.now - t0) / 1000, k = Math.floor(s / d.L); if (k !== turn) { turn = k; S.belief.on = 0; S.bodies = []; S.chains = []; } f(S, S.calm ? d.still : s - k * d.L); });
  return () => { off(); S.belief.on = 0; S.belief.fixed = null; S.ringOn = 0; S.bodies = []; S.chains = []; };
}
export const DEMO_NAMES = Object.keys(DEMOS), lengthOf = n => DEMOS[n].L;
