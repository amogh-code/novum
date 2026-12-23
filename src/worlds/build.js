// Build. You start with one tiny step and one other power: to remember. Remembering turns
// everything you have done so far into a single new step. Reach the mark in as few touches as you can.
// People who only walk run out of touches. People who make tools out of tools arrive.
// The measure is description length: how short a program you needed, against the shortest there is.
export const STEP = [11, 4.4, 2.2];                        // degrees moved by the first step, for each mark

// Shortest number of touches to every target up to `max`, by exhaustive search. Used offline and in the
// tests; the marks below carry its answers so the page never has to search.
export function shortestAll(max = 150, limit = 15) {
  let front = [[0, [1], '']]; const best = {}, seen = new Set();
  for (let d = 0; d <= limit; d++) {
    const next = [];
    for (const [p, m, way] of front) {
      if (!(p in best)) best[p] = { touches: d, way: way.trim() };
      for (const s of m) { const q = p + s; if (q > max) continue; const k = q * 1000 + ':' + m.slice(1); if (!seen.has(k)) { seen.add(k); next.push([q, m, way + ' ' + s]); } }
      if (p > 1 && !m.includes(p) && p * 2 <= max) { const M = [...m, p], k = p * 1000 + ':' + M.slice(1); if (!seen.has(k)) { seen.add(k); next.push([p, M, way + ' k']); } }
    }
    front = next;
  }
  return best;
}
// [target in steps, fewest touches, one shortest way (k is remember)]. The first set is only for finding out how the world works.
export const MARKS = [
  [[8, 6, '1 1 1 1 k 4'], [9, 6, '1 1 1 k 3 3']],
  [[36, 10, '1 1 1 1 k 4 4 k 12 12'], [40, 11, '1 1 1 1 1 k 5 5 5 k 20'], [34, 11, '1 1 1 1 k 1 4 4 4 k 17']],
  [[120, 14, '1 1 1 1 1 k 5 5 5 k 20 20 k 60'], [144, 14, '1 1 1 1 k 4 4 4 k 16 16 k 48 48'], [112, 14, '1 1 1 1 k 4 4 4 k 16 16 k 16 48'], [105, 14, '1 1 1 1 1 k 5 5 k 5 15 k 35 35']],
];
export const SPARE = 4;                                    // touches you may waste before the light goes out
export function makeMarks(r) { return MARKS.map((set, i) => { const [target, best, way] = r.pick(set); return { target, best, step: STEP[i], allowed: best + (i ? SPARE : 1), way: way.split(' ').map(w => (w === 'k' ? 'keep' : +w)) }; }); }

// One attempt at one mark. Pure state, so the page and the tests play by the same rules.
export function attempt(mark) {
  const s = { at: 0, moves: [1], touches: 0, over: null, kept: 0 };
  const done = () => { if (s.at === mark.target) s.over = 'reached'; else if (s.at > mark.target) s.over = 'past'; else if (s.touches >= mark.allowed) s.over = 'out'; };
  s.go = m => { if (s.over) return; s.at += m; s.touches++; done(); };
  s.keep = () => { if (s.over || s.at < 2 || s.moves.includes(s.at)) return false; s.moves.push(s.at); s.moves.sort((a, b) => a - b); s.touches++; s.kept++; done(); return true; };
  return s;
}
export function scoreBuild(log) {                           // [{target, best, allowed, touches, tries, reached, far, kept}], practice left out
  const each = log.map(l => (l.reached ? Math.min(1, l.best / l.touches) * 0.85 ** (l.tries - 1) : 0.3 * l.far));
  return { score: each.reduce((a, b) => a + b, 0) / each.length, each, touches: log.reduce((a, l) => a + (l.touches || 0), 0), best: log.reduce((a, l) => a + l.best, 0), tools: log.reduce((a, l) => a + l.kept, 0), reached: log.filter(l => l.reached).length, n: log.length, levels: Math.max(...log.map(l => l.depth || 0)) };
}
