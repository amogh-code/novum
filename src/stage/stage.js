// The stage: one disc of glass, one line of words, one pointer. It owns the clock, the layout, the
// gesture, and what is drawn each frame. Worlds only tell it what is true and what to show.
import { createGL } from './gl.js';
import { TAU, RAD, wrap, diff, certainty, density, choiceP, REST, FULL } from '../core/belief.js';
import { colourAt } from '../core/light.js';

export const GOLD = 'rgb(246,204,112)', WHITE = 'rgb(236,238,242)';
export const ease = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), out = t => 1 - (1 - t) ** 3;
export class Stop extends Error {}
// bits of light on the rim, as optical delay: nothing is grey, a little is white, more is gold, violet, blue
export const delayOf = bits => (bits >= 0 ? 105 + 118 * bits : 105 * 2 ** (bits * 1.3));

export function createStage(glass, ink, calm) {
  const gl = createGL(glass); if (!gl) return null;
  const ctx = ink.getContext('2d'), S = { W: 0, H: 0, dpr: 1, cx: 0, cy: 0, R: 100, now: 0, speed: 1, calm, gl, ctx };
  const place = { cx: 0, cy: 0, R: 100 }; let layout = 'play', settled = false, awake = 0, scale = 1, slow = 0;

  // where the disc sits for each kind of moment; everything else is measured from it
  function targets() {
    const { W, H } = S, wide = S.wide = W / H > 1.05 && (W > 900 || H <= 500);
    if (layout === 'front') return wide ? { cx: W * .655, cy: H * .5, R: Math.min(H * .455, W * .315) } : { cx: W / 2, cy: Math.max(120, H * .33 - Math.max(0, 780 - H) * .35), R: Math.min(W * .445, H * .235) };
    if (layout === 'home') return wide ? { cx: W * .665, cy: H * .5, R: Math.min(H * .39, W * .225) } : { cx: W / 2, cy: H * .075 + Math.min(W * .37, H * .19) * 1.12 + 26, R: Math.min(W * .37, H * .19) };
    if (layout === 'side') return wide ? { cx: W * .305, cy: H * .5, R: Math.min(H * .42, W * .25) } : { cx: W / 2, cy: 48 + Math.max(90, Math.min(W * .43, (H - 400) / 2)) * 1.1, R: Math.max(90, Math.min(W * .43, (H - 400) / 2)) };
    if (layout === 'result') return wide ? { cx: W * .32, cy: H * .5, R: Math.min(H * .375, W * .222) } : { cx: W / 2, cy: Math.min(W * .4, H * .27) + 40, R: Math.min(W * .335, H * .225) };
    const foot = Math.max(96, H * .16), top = Math.max(24, H * .045); return { cx: W / 2, cy: top + (H - foot - top) / 2 + 6, R: Math.min(W * .445, (H - foot - top) / 2 / 1.09) };
  }
  function resize() {
    S.dpr = Math.min(2, devicePixelRatio || 1); S.W = innerWidth; S.H = innerHeight;
    ink.width = Math.round(S.W * S.dpr); ink.height = Math.round(S.H * S.dpr); glass.width = Math.round(S.W * S.dpr * scale); glass.height = Math.round(S.H * S.dpr * scale); settled = false; S.wake();
  }
  S.wake = (ms = 900) => { awake = Math.max(awake, performance.now() + ms); };
  S.layout = (name, jump) => { layout = name; settled = false; if (jump) Object.assign(place, targets()); S.wake(1500); };
  addEventListener('resize', resize);

  // ---- light ----
  const ring = new Float32Array(256), ringTo = new Float32Array(256);
  const scene = S.scene = { cx: 0, cy: 0, R: 0, time: 0, fade: 1, grain: .03, edge: 0, glass: 0, bias: 0, plate: null, look: [135, 200, 820, 170], sun: [-.7, -.7], loads: [], bodies: [], chains: [], band: [0, .05, 1], ring };
  const plate = S.plate = { name: null, x: 0, y: 0, s: .94, a: 0, w: new Float32Array(9) };
  S.setRing = f => { for (let i = 0; i < 256; i++) ringTo[i] = delayOf(f(i / 256 * TAU)); };
  S.ringOn = 0; let ringAmt = 0;
  S.loads = [];                                            // things pressing on the rim: {a, f, s, life, age}
  S.strike = (a, f = 150, s = .05, life = 1.1) => { S.loads.push({ a, f, s, life, age: 0 }); S.wake(1500); };
  S.bodies = []; S.chains = [];

  // ---- drawing on top ----
  const layers = new Set(); S.draw = f => { layers.add(f); return () => layers.delete(f); };
  S.clear = () => { layers.clear(); S.loads.length = 0; S.bodies = []; S.chains = []; B.on = 0; B.fixed = null; B.choices = null; S.ringOn = 0; S.words(''); };
  S.X = (x, y) => [S.cx + x * S.R, S.cy + y * S.R]; S.P = (a, r) => [S.cx + Math.cos(a) * r * S.R, S.cy + Math.sin(a) * r * S.R];
  S.line = (pts, colour, w = 1, dash) => { if (pts.length < 2) return; ctx.beginPath(); pts.forEach((p, i) => { const q = S.X(p[0], p[1]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.strokeStyle = colour; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); };
  S.arc = (r, a0, a1, colour, w = 1, dash) => { ctx.beginPath(); ctx.arc(S.cx, S.cy, r * S.R, a0, a1); ctx.strokeStyle = colour; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); };
  S.dot = (x, y, px, colour) => { const q = S.X(x, y); ctx.beginPath(); ctx.arc(q[0], q[1], px, 0, TAU); ctx.fillStyle = colour; ctx.fill(); };
  S.hoop = (x, y, r, colour, w = 1, dash) => { const q = S.X(x, y); ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(0, r * S.R), 0, TAU); ctx.strokeStyle = colour; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); };
  S.glow = (x, y, r, alpha, tint = '255,255,255') => { if (alpha <= .003) return; const q = S.X(x, y), g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], r * S.R); g.addColorStop(0, `rgba(${tint},${alpha})`); g.addColorStop(.25, `rgba(${tint},${alpha * .35})`); g.addColorStop(1, `rgba(${tint},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q[0], q[1], r * S.R, 0, TAU); ctx.fill(); };
  S.text = (t, x, y, { size = 15, weight = 400, align = 'center', colour = WHITE, a = 1 } = {}) => { const q = S.X(x, y); ctx.globalAlpha = a; ctx.font = `${weight} ${size}px "Ysabeau Office", sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = colour; const w = ctx.measureText(t).width, lo = 8 + (align === 'left' ? 0 : align === 'right' ? w : w / 2), hi = S.W - 8 - (align === 'right' ? 0 : align === 'left' ? w : w / 2); ctx.fillText(t, Math.max(lo, Math.min(hi, q[0])), q[1]); ctx.globalAlpha = 1; };
  // a word placed just outside the rim, turned so it always reads from the outside in
  S.rimText = (t, a, o = {}) => { const c = Math.cos(a); S.text(t, Math.cos(a) * (o.r || 1.075), Math.sin(a) * (o.r || 1.075), { align: c > .3 ? 'left' : c < -.3 ? 'right' : 'center', ...o }); };

  // ---- the gesture ----
  const pointer = S.pointer = { x: 0, y: 0, th: -Math.PI / 2, r: 0, down: false, over: false, touch: false, seen: false, moved: 0, last: 0 };
  const B = S.belief = { th: -Math.PI / 2, r: 0, c: 0, on: 0, a: 0, choices: null, fixed: null, x: 0, y: 0 };
  let commit = null, raws = new Set();
  const read = e => { const x = (e.clientX - S.cx) / S.R, y = (e.clientY - S.cy) / S.R; pointer.moved += Math.hypot(x - pointer.x, y - pointer.y); pointer.x = x; pointer.y = y; pointer.th = Math.atan2(y, x); pointer.r = Math.hypot(x, y); pointer.touch = e.pointerType === 'touch'; pointer.seen = true; pointer.over = pointer.r < 1.3; pointer.last = S.now; S.wake(); };
  const tell = (kind, e) => { for (const f of [...raws]) f(kind, pointer, e); };
  ink.addEventListener('pointermove', e => { read(e); tell('move', e); });
  ink.addEventListener('pointerdown', e => { read(e); pointer.down = true; try { ink.setPointerCapture(e.pointerId); } catch { /* synthetic */ } tell('down', e); });
  ink.addEventListener('pointerup', e => { read(e); pointer.down = false; if (commit && pointer.r < 1.4) { const f = commit; commit = null; f(); } tell('up', e); if (pointer.touch) pointer.over = false; });
  ink.addEventListener('pointercancel', () => { pointer.down = false; tell('up'); }); ink.addEventListener('pointerleave', () => { pointer.over = false; tell('leave'); });
  addEventListener('keydown', e => {
    if (!S.keys || e.metaKey || e.ctrlKey || e.altKey || /^(A|BUTTON|INPUT)$/.test(document.activeElement?.tagName || '')) return;
    const turn = e.shiftKey ? 15 : 4; let th = pointer.th, r = Math.min(1, pointer.r), hit = true;
    if (e.key === 'ArrowRight') th += turn * RAD; else if (e.key === 'ArrowLeft') th -= turn * RAD; else if (e.key === 'ArrowUp') r = Math.min(1, r + .06); else if (e.key === 'ArrowDown') r = Math.max(0, r - .06); else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (e.repeat) return; if (commit) { const f = commit; commit = null; f(); } tell('down', e); tell('up', e); return; } else hit = false;
    if (!hit) return; e.preventDefault(); pointer.th = th; pointer.r = r; pointer.x = Math.cos(th) * r; pointer.y = Math.sin(th) * r; pointer.seen = pointer.over = true; pointer.last = S.now; S.wake(); tell('move', e);
  });
  S.listen = f => { raws.add(f); return () => raws.delete(f); };
  S.value = () => ({ mu: wrap(pointer.th), c: certainty(Math.min(1, pointer.r)) });
  // wait for a decision; the belief then stays put until the world has answered
  S.commit = () => { S.wake(); return hold(res => { commit = () => { const v = S.value(); B.fixed = { th: pointer.th, r: pointer.r }; S.sound?.tick(); try { if (pointer.touch) navigator.vibrate?.(8); } catch { /* not allowed */ } res(v); }; }); };
  S.poke = () => { for (const f of [...raws]) f('up', pointer); };     // a button that means the same as touching the glass
  S.free = () => { B.fixed = null; };

  // ---- the clock ----
  const waits = new Set(); let token = 0;
  function hold(start) { return new Promise((res, rej) => { const w = { rej, done: false }; waits.add(w); start(v => { if (!w.done) { w.done = true; waits.delete(w); res(v); } }, w); }); }
  S.hold = hold;
  S.stop = () => { token++; commit = null; raws = new Set(); const all = [...waits]; waits.clear(); for (const w of all) { w.done = true; w.rej(new Stop()); } ticks.clear(); };
  const ticks = new Set();
  S.tween = (ms, f, e = ease) => hold((res, w) => { const t0 = S.now; const g = () => { if (w.done) { ticks.delete(g); return; } const t = Math.min(1, (S.now - t0) / ms); f(e(t), t); if (t >= 1) { ticks.delete(g); res(); } }; ticks.add(g); });
  S.wait = ms => S.tween(ms, () => {}); S.until = f => hold((res, w) => { const g = () => { if (w.done || f()) { ticks.delete(g); res(); } }; ticks.add(g); });
  S.tap = () => hold(res => { const off = S.listen(k => { if (k === 'up') { off(); res(); } }); });
  S.tapOr = ms => hold((res, w) => { const t0 = S.now, off = S.listen(k => { if (k === 'up') end(); }), g = () => { if (w.done || S.now - t0 > ms) end(); }, end = () => { off(); ticks.delete(g); res(); }; ticks.add(g); });

  // the circle that closes in: something is coming, from nowhere in particular. Then one place is true.
  S.arrive = async (a, { ms = 620, bits = null, quiet = false, sound = true } = {}) => {
    let t = 0; const off = S.draw(() => { const r = 1 + .24 * (1 - t); S.arc(r, 0, TAU, `rgba(236,238,242,${.5 * t * (1 - .2 * t)})`, 1); }); await S.tween(ms, v => { t = v; }, x => x * x); off(); S.land(a, bits, quiet, sound);
  };
  S.land = (a, bits = null, quiet = false, sound = true) => {
    if (sound) S.sound?.strike(a, bits); S.strike(a, quiet ? 80 : 170, .035, quiet ? .7 : 1.2); const t0 = S.now;
    const off = S.draw(() => { const t = (S.now - t0) / (quiet ? 700 : 1500); if (t >= 1) { off(); return; } const k = 1 - out(Math.min(1, t)); S.glow(Math.cos(a), Math.sin(a), .22 + .1 * t, .95 * k); S.dot(Math.cos(a), Math.sin(a), 2 + 3 * k, WHITE); if (bits !== null) S.rimText((bits >= 0.05 ? '+' : bits <= -.05 ? '\u2212' : '') + Math.abs(bits).toFixed(1), a, { r: 1.1 + .02 * out(t), size: 17, weight: 400, a: Math.min(1, 6 * t) * Math.min(1, 3 * (1 - t)) }); });
  };

  // ---- words ----
  const el = document.getElementById('line'); let said = '';
  S.words = (t, cls = '') => { if (t === said) return; said = t; el.classList.add('gone'); const mine = t; setTimeout(() => { if (said !== mine) return; el.textContent = t; el.className = cls; }, t && el.textContent ? 170 : 0); };

  // ---- one frame ----
  let last = performance.now(), under = 0;
  function frame(real) {
    requestAnimationFrame(frame); const rdt = Math.min(.1, (real - last) / 1000); last = real; const dt = rdt * S.speed; S.now += dt * 1000;
    for (const f of [...ticks]) f();
    if (real > awake && !ticks.size && !layers.size && settled && !B.on) return;
    // glide to the layout
    const to = targets(), k = 1 - Math.exp(-dt * 5); let far = 0; for (const p of ['cx', 'cy', 'R']) { const d = to[p] - place[p]; far = Math.max(far, Math.abs(d)); place[p] += Math.abs(d) < .05 ? d : d * k; } settled = far < .06; S.cx = place.cx; S.cy = place.cy; S.R = place.R; if (!settled || !under) { under = Math.round(Math.min(to.cy + to.R * 1.16 + 14, S.H - 104)); el.style.top = under + 'px'; }
    // the belief follows the hand on a short spring
    const src = B.fixed || pointer, px = Math.cos(src.th) * Math.min(1, src.r), py = Math.sin(src.th) * Math.min(1, src.r), q = 1 - Math.exp(-dt * 26); B.x += (px - B.x) * q; B.y += (py - B.y) * q; B.r = Math.hypot(B.x, B.y); B.th = Math.atan2(B.y, B.x); B.c = certainty(B.r); B.a += ((B.on ? 1 : 0) - B.a) * (1 - Math.exp(-dt * 8)); if (B.a < .002) B.a = 0;
    if (B.on) { const u = B.th, c = B.c; if (B.choices) { const n = B.choices.length; let near = 0, nd = 9; B.choices.forEach((a, i) => { const d = Math.abs(diff(a, u)); if (d < nd) { nd = d; near = i; } }); B.near = near; const p = choiceP(n, c), lo = (1 - p) / (n - 1); S.setRing(f => { const d = Math.abs(diff(f, B.choices[near])), half = Math.PI / n, inn = Math.min(1, Math.max(0, (half - d) / .05)); const v = p * inn + lo * (1 - inn); return Math.log2(v * n); }); } else S.setRing(f => Math.log2(density(f, u, c) * TAU)); }
    const kr = 1 - Math.exp(-dt * 22); for (let i = 0; i < 256; i++) ring[i] += (ringTo[i] - ring[i]) * kr; ringAmt += ((B.on || S.ringOn ? 1 : 0) - ringAmt) * (1 - Math.exp(-dt * 7)); if (ringAmt < .002) ringAmt = 0;
    // everything that presses on the glass
    const L = []; if (B.a > .01 && B.c > .01) { const s = .03 + .5 * (1 - B.c) ** 1.6; L.push([Math.cos(B.th) * 1.02, Math.sin(B.th) * 1.02, 175 * B.c ** 1.2 * B.a, s]); }
    for (let i = S.loads.length - 1; i >= 0; i--) { const l = S.loads[i]; l.age += dt; if (l.life && l.age > l.life) { S.loads.splice(i, 1); continue; } const e = l.life ? Math.min(1, l.age / .05) * (1 - l.age / l.life) ** 1.7 : l.k ?? 1; L.push([Math.cos(l.a) * 1.02, Math.sin(l.a) * 1.02, l.f * e, l.s]); }
    const g = scale * S.dpr; scene.loads = L.slice(-24); scene.bodies = S.bodies; scene.chains = S.chains; scene.cx = S.cx * g; scene.cy = S.cy * g; scene.R = S.R * g; scene.time = calm ? 0 : S.now / 1000; scene.band[0] = ringAmt; scene.plate = plate.a > .002 ? plate : null; gl.draw(scene);
    // ink
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); ctx.clearRect(0, 0, S.W, S.H); if (S.rim > .003) rim(S.rim); for (const f of [...layers]) f(ctx, S.now); if (B.a > .01) hand(B.a);
    // if this machine is struggling, draw the glass a little coarser
    if (S.speed === 1 && rdt > .034) slow++; else slow = Math.max(0, slow - .5); if (slow > 40 && scale > .5) { scale = Math.max(.5, scale * .75); slow = 0; resize(); }
  }
  S.rim = 0; S.rimTo = v => S.tween(900, (() => { const a = S.rim; return t => { S.rim = a + (v - a) * t; }; })());
  // the graduated ring: the marks nearest to where you point stand up
  function rim(a) {
    S.arc(1, 0, TAU, `rgba(236,238,242,${.26 * a})`, 1); ctx.lineWidth = 1; const near = B.a * Math.min(1, B.r * 1.6);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 120; i++) { const t = i / 120 * TAU, d = Math.abs(diff(t, B.th)), lift = near * Math.exp(-((d / .22) ** 2)); if ((lift > .04) !== (pass === 1)) continue; const len = (i % 10 === 0 ? .026 : .012) + .03 * lift, p = S.P(t, 1.018), q = S.P(t, 1.018 + len); ctx.strokeStyle = `rgba(236,238,242,${((i % 10 === 0 ? .3 : .15) + .6 * lift) * a})`; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke(); }
  }
  function hand(a) {
    const [x0, y0] = S.X(0, 0), [x, y] = S.X(B.x, B.y); ctx.strokeStyle = `rgba(236,238,242,${.45 * a})`; ctx.lineWidth = 1; if (B.r > .02) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(x0, y0, REST * S.R, 0, TAU); ctx.strokeStyle = `rgba(236,238,242,${(.13 + .25 * Math.max(0, 1 - B.r / REST)) * a})`; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, pointer.down ? 4 : 5.5, 0, TAU); ctx.fillStyle = '#000'; ctx.fill(); ctx.strokeStyle = `rgba(236,238,242,${.95 * a})`; ctx.lineWidth = 1.4; ctx.stroke();
  }
  S.begin = () => { resize(); Object.assign(place, targets()); requestAnimationFrame(frame); };
  // how much of a perfect mind that was: one turn of the ring is all of it
  S.gauge = async score => { let v = 0; S.draw(() => { const a0 = -Math.PI / 2; S.arc(1.055, a0, a0 + TAU, 'rgba(246,204,112,.28)', 1); S.arc(1.055, a0, a0 + TAU * Math.max(.002, v), WHITE, 2.4); S.rimText(Math.round(v * 100) + '%', a0 + TAU * v, { r: 1.1, size: 19, a: Math.min(1, v * 8 + .2) }); }); await S.tween(1500, t => { v = score * t; }); };
  S.fadePlate = (to, ms = 900) => { const a = plate.a; return S.tween(ms, t => { plate.a = a + (to - a) * t; }); };
  S.colour = colourAt; return S;
}
export { TAU, RAD, wrap, diff, FULL, REST };
