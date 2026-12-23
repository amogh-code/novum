import { makeMarks, attempt, scoreBuild } from '../worlds/build.js';
import { TAU, RAD } from '../core/belief.js';
import { GOLD, WHITE } from '../stage/stage.js';
import { SAY } from '../core/score.js';
import { colourAt } from '../core/light.js';
const TOP = -Math.PI / 2, band = k => .87 - k * .125, HUB = .2;
export async function build(S, r) {
  const marks = makeMarks(r), log = [];
  for (const [level, mark] of marks.entries()) {
    const STEP = mark.step; let tries = 0, last = null; const goal = TOP + mark.target * STEP * RAD;
    while (tries < (level ? 2 : 4)) {
      tries++; S.clear(); S.ringOn = 1; const a = attempt(mark); const road = []; let shown = 0, flash = 0, fold = null, dim = 0, over = -1, live = false, trail = 0;
      const choose = () => { const p = S.pointer; if (!live || !p.seen || p.r > 1.35) return -1; if (p.r < HUB) return 'keep'; let k = -1, d = .16; a.moves.forEach((m, i) => { const e = Math.abs(Math.min(p.r, .95) - band(i)); if (e < d) { d = e; k = i; } }); return k < 0 ? a.moves.length - 1 : k; };
      S.draw(ctx => {
        over = choose(); const at = TOP + shown * STEP * RAD, can = a.at > 1 && !a.moves.includes(a.at);
        // the road so far, and the mark
        S.setRing(f => { const x = ((f - TOP) % TAU + TAU) % TAU / (STEP * RAD); if (x > shown + .05) return -9; const q = road.find(s => x <= s[0]); return (q ? .9 + 1.15 * q[1] : 0) * (1 - dim) - 6 * dim; });
        const g = [Math.cos(goal), Math.sin(goal)], pulse = .5 + .5 * Math.sin(S.now / 420); S.line([[g[0] * .955, g[1] * .955], [g[0] * 1.075, g[1] * 1.075]], GOLD, 2.6); S.glow(g[0], g[1], .13 + .03 * pulse, .5, '246,204,112');
        S.glow(Math.cos(at), Math.sin(at), .2, .85 * (1 - dim)); S.dot(Math.cos(at), Math.sin(at), 5 + 2 * flash, `rgba(255,255,255,${1 - .75 * dim})`);
        // the moves you own, each drawn from where you stand to where it would take you
        a.moves.forEach((m, i) => { const R = band(i), e = at + m * STEP * RAD, hot = over === i, c = hot ? 1 : .5; S.arc(R, 0, TAU, 'rgba(236,238,242,.07)', 1); S.arc(R, at, e, hot ? colourAt(330 + 95 * i, 1) : `rgba(236,238,242,${c})`, hot ? 5 : 2.4); S.dot(Math.cos(e) * R, Math.sin(e) * R, hot ? 4.5 : 3, hot ? WHITE : `rgba(236,238,242,${c})`); if (hot) { S.line([[Math.cos(e) * R, Math.sin(e) * R], [Math.cos(e), Math.sin(e)]], 'rgba(236,238,242,.4)', 1, [2, 5]); S.hoop(Math.cos(e), Math.sin(e), .026, WHITE, 1.4); } });
        if (fold) { const k = fold.t, R = 1 + (band(fold.i) - 1) * k; S.arc(R, TOP + (at - TOP) * k, at + (at - TOP) * k, colourAt(330 + 95 * fold.i, 1), 4); }
        // the centre remembers; the dots round it are the touches you have left
        const hot = over === 'keep' && can; S.hoop(0, 0, HUB * .72, hot ? '#fff' : `rgba(236,238,242,${can ? .75 : .22})`, hot ? 2.2 : 1.2); if (hot) S.arc(HUB * .5, TOP, at, colourAt(330 + 95 * a.moves.length, 1), 3); S.text('remember', 0, 0, { size: Math.max(11, Math.min(15, S.R * .045)), a: can ? (hot ? 1 : .75) : .25 });
        for (let i = 0; i < mark.allowed; i++) { const q = TOP + i / mark.allowed * TAU; S.dot(Math.cos(q) * HUB * .98, Math.sin(q) * HUB * .98, 2, i < a.touches ? 'rgba(236,238,242,.16)' : WHITE); }
      });
      const move = async (m, i) => { a.go(m); road.push([a.at, i]); const from = shown, len = m; S.sound?.note(Math.round((a.at * STEP / 30)) * 1, .11, 1.3); await S.tween(260 + 260 * Math.min(1, len / 40), v => { shown = from + len * v; trail = len * STEP * RAD * Math.sin(v * Math.PI) * .8; flash = Math.sin(v * Math.PI); }, x => 1 - (1 - x) ** 3); trail = 0; };
      const keep = async () => { if (!a.keep()) { S.sound?.tick(); return; } const i = a.moves.indexOf(a.at); const made = a.moves.splice(i, 1)[0]; fold = { t: 0, i }; S.sound?.chord(i); await S.tween(620, v => { fold.t = v; }); fold = null; a.moves.splice(i, 0, made); };
      live = true; S.words(level === 0 ? (tries > 1 ? 'Walk a little, then press the centre.' : 'Reach the gold mark. This is your only step.') : tries > 1 ? 'Again, with fewer touches.' : level === 1 ? 'Further now.' : 'And now the far one.');
      while (!a.over) { S.probe = { world: 'build', a, mark, bands: a.moves.map((_, i) => band(i)), at: shown }; await S.commit(); S.free(); S.probe = null; const c = choose(); if (c === -1) continue; if (c === 'keep') { await keep(); if (level === 0) S.words('Now that whole distance is one step.'); } else await move(a.moves[c], c); if (level === 0 && !a.over && a.at >= 3 && !a.kept) S.words('The centre remembers how far you have come.'); }
      S.probe = null; live = false; last = { target: mark.target, best: mark.best, touches: a.touches, tries, reached: a.over === 'reached', far: Math.min(1, a.at / mark.target), kept: a.kept };
      if (a.over === 'reached') { S.sound?.chord(2); S.strike(goal, 190, .035, 1.4); await S.wait(900); break; } S.words(a.over === 'past' ? 'Past it.' : 'Out of touches.'); S.sound?.thud(); await S.tween(800, v => { dim = v; }); await S.wait(500);
      if (level ? tries === 2 : tries === 3) { // show the shortest way once
        S.clear(); const b = attempt(mark); let sh = 0, note = ''; S.setRing(f => -9); S.draw(() => { const at = TOP + sh * STEP * RAD; S.arc(1, TOP, at, GOLD, 2.4); S.line([[Math.cos(goal) * .955, Math.sin(goal) * .955], [Math.cos(goal) * 1.075, Math.sin(goal) * 1.075]], GOLD, 2.6); S.glow(Math.cos(at), Math.sin(at), .2, .8, '246,204,112'); S.dot(Math.cos(at), Math.sin(at), 5, GOLD); b.moves.forEach((m, i) => { S.arc(band(i), at, at + m * STEP * RAD, colourAt(330 + 95 * i, .9), 3); }); S.text(note, 0, 0, { size: 16 }); }); S.words(`${mark.best} touches would do.`);
        for (const s of mark.way) { if (s === 'keep') { b.keep(); note = 'remember'; S.sound?.chord(b.moves.length); await S.wait(420); note = ''; } else { const f = sh; b.go(s); S.sound?.note(Math.round(b.at * STEP / 30), .08, 1); await S.tween(210, v => { sh = f + s * v; }); } } await S.wait(1100); }
    }
    if (level) log.push(last);
  }
  const q = scoreBuild(log); S.words(SAY.build(q)); await S.gauge(q.score); await S.tap(); return q;
}
