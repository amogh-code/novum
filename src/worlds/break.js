// Break. A light has to get out of a wall. Twice you learn that walls have a gap and pushing works. Then a wall
// comes where pushing can never work, and then one with no gap at all. What is measured is how long you keep
// repeating an idea that has already failed. A perfect mind gives every idea one fair try, then drops it.
// Habit blocking a better idea: Luchins (1942). Insight as letting go of an assumption: Ohlsson (1992), Knoblich et al. (1999).
export const KINDS = ['push', 'press', 'hold still', 'leave', 'pull the wall'];
export const FAIR = (KINDS.length + 1) / 2;                // tries a mind with no hunch needs on average when it never repeats itself
export class Tries {
  constructor() { this.list = []; this.last = -9; }
  add(kind, t) { if (t - this.last < 0.45) return false; this.last = t; this.list.push(kind); return true; }
  get kinds() { return new Set(this.list).size; }
  get repeats() { return this.list.length - this.kinds; }
  get longest() { let b = 0, n = 0, p = null; for (const k of this.list) { n = k === p ? n + 1 : 1; p = k; b = Math.max(b, n); } return b; }
}
export function scoreBreak(log) {                          // [{tries, kinds, repeats, longest, solved}], one per wall that needed a new idea
  const each = log.map(l => (l.solved ? Math.min(1, FAIR / Math.max(1, l.tries)) : 0.2 * Math.min(1, l.kinds / KINDS.length)));
  return { score: each.reduce((a, b) => a + b, 0) / each.length, each, repeats: log.reduce((a, l) => a + l.repeats, 0), longest: Math.max(...log.map(l => l.longest)), solved: log.filter(l => l.solved).length, tries: log.reduce((a, l) => a + l.tries, 0), n: log.length };
}
