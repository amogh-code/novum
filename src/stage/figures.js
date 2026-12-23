// Pictures used both in play and on the start page.
import { TAU, diff } from '../core/belief.js'; import { GOLD, WHITE } from './stage.js'; import { colourAt } from '../core/light.js'; import { PLACE } from '../data/wiring.js'; import { network } from '../worlds/teach.js';

// Time runs outward: the centre is the first spark, the rim is the last. Grey is where the source really was.
export function flower(S, w, q, said, p) {
  const R = i => .1 + .84 * (i / (w.n - 1)), end = p * (w.n - 1);
  for (let i = 0; i <= end && i < w.n; i++) { const half = w.sd[i] * 1.3; S.arc(R(i), w.mean[i] - half, w.mean[i] + half, 'rgba(236,238,242,.13)', S.R * .84 / (w.n - 1) * .8); S.dot(Math.cos(w.x[i]) * R(i), Math.sin(w.x[i]) * R(i), 2.3, 'rgba(236,238,242,.85)'); }
  const thread = (at, colour, width) => { const pts = []; for (let i = 1; i < w.n && i <= end + 1; i++) { const a0 = at(i - 1), d = diff(at(i), a0); for (let j = 0; j <= 14; j++) { const u = j / 14, f = i - 1 + u; if (f > end) break; const h = a0 + d * u * u * (3 - 2 * u); pts.push([Math.cos(h) * R(f), Math.sin(h) * R(f)]); } } S.line(pts, colour, width); const l = pts[pts.length - 1]; if (l) S.dot(l[0], l[1], width + 1.2, colour); };
  thread(i => q.track[i].mu, GOLD, 1.6); thread(i => said[i].mu, WHITE, 2.4);
}

// 68 regions of the human cortex seen from above, front at the top, joined by their strongest links.
const K = 100, XY = PLACE.map(([x, y]) => [x / K, -(y + 17) / K]); let edges = null;
export function brainNet(S, act, a = 1) {
  const { W } = network(); if (!edges) { edges = []; for (let i = 0; i < 68; i++) for (let j = i + 1; j < 68; j++) if (W[i][j] > .3) edges.push([i, j, W[i][j]]); edges.sort((p, q) => p[2] - q[2]); }
  const flows = []; for (const [i, j, v] of edges) { const e = act[i] * act[j]; S.line([XY[i], XY[j]], `rgba(214,222,240,${a * Math.min(.9, .05 + .3 * (v - .3) + .4 * e)})`, .7 + .7 * (v - .3)); if (e > .1) flows.push([e * v, i, j]); }
  flows.sort((p, q) => q[0] - p[0]); S.chains = flows.slice(0, 24).map(([e, i, j]) => [...XY[i], ...XY[j], 620 * e, .014]);
  XY.forEach(([x, y], i) => { if (act[i] > .2) S.glow(x, y, .075, .6 * act[i]); S.dot(x, y, S.R / 330 * (2.5 + 4 * act[i]), act[i] > .05 ? colourAt(215 + 430 * act[i], a) : `rgba(236,238,242,${.8 * a})`); });
}
// how activity travels after one place is shown, as v goes from 0 to 1
export function travel(wave, v, act) { const s = v * (wave.length + 1.5), q = Math.floor(s), f = s - q; for (let n = 0; n < 68; n++) { const x0 = q > 0 ? wave[Math.min(q - 1, wave.length - 1)][n] : 0, x1 = wave[Math.min(q, wave.length - 1)][n]; act[n] = Math.min(1, Math.abs(x0 + (x1 - x0) * f) * 1.1) * (v > .8 ? (1 - v) / .2 : 1); } }
