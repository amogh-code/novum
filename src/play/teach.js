import { makePupil, network, worthOf, place, scoreTeach, N } from '../worlds/teach.js';
import { TAU } from '../core/belief.js';
import { GOLD, WHITE } from '../stage/stage.js';
import { SAY } from '../core/score.js';
import { brainNet, travel } from '../stage/figures.js';
export async function teach(S, r) {
  const net = network(), log = [];
  for (const level of [0, 1]) {
    S.clear(); const w = makePupil(r, level), P = w.pupil, act = new Float64Array(68), shown = [], les = []; let can = true, over = -1, fin = 0, hand = { th: 0, r: 0 }, bel = P.belief();
    const paint = () => { bel = P.belief(); }; const ringFrom = () => S.setRing(f => { const x = f / TAU * N, i = Math.floor(x) % N, k = x - Math.floor(x), p = bel[i] * (1 - k) + bel[(i + 1) % N] * k; return (p - .5) * 6.4; }); ringFrom(); S.ringOn = level ? 0 : 1;
    // a pupil that keeps its thoughts to itself can still point, the way you do
    const aim = () => { let x = 0, y = 0, m = 0; for (let i = 0; i < N; i++) { const q = Math.max(0, bel[i] - .5) ** 2; x += Math.cos(i / N * TAU) * q; y += Math.sin(i / N * TAU) * q; m = Math.max(m, bel[i]); } return { th: Math.atan2(y, x), r: Math.max(0, (m - .5) * 2) * .84 }; }; hand = aim(); let h = { x: 0, y: 0 };
    S.draw(ctx => {
      brainNet(S, act);
      const a0 = w.mid - w.half, a1 = w.mid + w.half; S.arc(1.075, a0, a1, 'rgba(255,255,255,.16)', S.R * .075); S.arc(1.075, a0, a1, '#fff', S.R * .022);
      over = can && S.pointer.seen && S.pointer.r < 1.4 && S.pointer.r > .3 ? S.pointer.th : null; if (over !== null) { S.line([[Math.cos(over) * .9, Math.sin(over) * .9], [Math.cos(over) * 1.02, Math.sin(over) * 1.02]], WHITE, 2.4); S.hoop(Math.cos(over), Math.sin(over), .03, WHITE, 1.4); }
      for (const q of shown) { const x = Math.cos(q.a) * .955, y = Math.sin(q.a) * .955; if (q.lit) { S.dot(x, y, 4.4, '#fff'); S.glow(x, y, .1, .7); } else { S.dot(x, y, 4.6, '#000'); S.hoop(x, y, 4.6 / S.R, 'rgba(236,238,242,.9)', 1.4); } }
      if (fin) for (const i of w.plan) { const a = i / N * TAU; S.line([[Math.cos(a) * 1.125, Math.sin(a) * 1.125], [Math.cos(a) * (1.125 + .035 * fin), Math.sin(a) * (1.125 + .035 * fin)]], GOLD, 3); }
      if (level && !fin) { h.x += (Math.cos(hand.th) * hand.r - h.x) * .06; h.y += (Math.sin(hand.th) * hand.r - h.y) * .06; S.line([[0, 0], [h.x, h.y]], 'rgba(246,204,112,.85)', 1.6); S.hoop(h.x, h.y, .022, GOLD, 1.8); }
      for (let i = 0; can && i < w.lessons; i++) S.dot((i - (w.lessons - 1) / 2) * .03, 1.17, 2.2, i < shown.length ? 'rgba(236,238,242,.2)' : WHITE);
    });
    S.words(level ? 'This one is sure of something false. It will only point.' : 'You see where the light is. This mind doesn\u2019t. Show it a place.'); S.sound?.chord(level);
    for (let k = 0; k < w.lessons; k++) {
      S.probe = { world: 'teach', place: w.plan[k], N }; let i; do { await S.commit(); S.free(); i = place(S.pointer.th); } while (S.pointer.r < .3); S.probe = null; const lit = !!w.world[i], a = i / N * TAU; les.push({ worth: worthOf(P, w.world, i) }); can = false; shown.push({ a, lit }); if (lit) { S.strike(a, 150, .04, 1); S.sound?.strike(a, 3); } else S.sound?.thud(.2); if (k === 0) S.words(level ? '' : 'It thinks with the wiring of a human brain.');
      const wave = net.waves[i]; await S.tween(1250, v => travel(wave, v, act), x => x); act.fill(0);
      const before = bel; P.learn(i, w.world[i]); const after = P.belief(); await S.tween(620, v => { bel = after.map((x, n) => before[n] + (x - before[n]) * v); ringFrom(); hand = aim(); }); can = k < w.lessons - 1; if (k === 0) S.words(level ? 'Watch where it points.' : 'The rim is what it believes now.'); if (k === 1) S.words('');
    }
    S.ringOn = 1; log.push({ lessons: les, start: w.start, end: P.knows(w.world), top: w.top }); S.words(level ? 'What it believes now.' : 'Gold: where a perfect teacher would have shown it.'); await S.tween(900, v => { fin = v; }); if (!level) await S.tapOr(4500);
  }
  const q = scoreTeach(log); await S.wait(900); S.words(SAY.teach(q)); await S.gauge(q.score); await S.tap(); return q;
}
