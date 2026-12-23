// Eight measures become three, and three become one.
// The three are multiplied, not averaged: a mind that has ideas but never tests them, or tests and never keeps, does not get half way.
export const ORDER = ['letgo', 'ask', 'imagine', 'cause', 'build', 'break', 'teach', 'doubt'];
export const NAMES = { letgo: 'Let go', ask: 'Ask', imagine: 'Imagine', cause: 'Cause', build: 'Build', break: 'Break', teach: 'Teach', doubt: 'Doubt' };
export const GROUPS = { propose: ['ask', 'imagine', 'break'], attack: ['cause', 'letgo', 'doubt'], keep: ['build', 'teach'] };
export const GROUP_NAMES = { propose: 'Propose', attack: 'Attack', keep: 'Keep' };

// Doubt: over everything you committed to, the light you promised against the light that was really there.
// Luck is taken out by asking how a perfect mind's promises fared on the very same sparks. Every world counts once.
export function scoreDoubt(parts) { const d = []; for (const s of parts) if (s && s.promised !== undefined) d.push(((s.promised - s.you) - ((s.promisedBest ?? 0) - (s.promisedBest === undefined ? 0 : s.best))) / s.n); const gap = d.length ? d.reduce((a, b) => a + b, 0) / d.length : 0; return { score: d.length ? 2 ** -Math.max(0, Math.abs(gap) - 0.1) : 0, gap, n: d.length }; }
export function combine(scores) {
  const groups = {}; for (const [k, ids] of Object.entries(GROUPS)) groups[k] = ids.reduce((a, i) => a + (scores[i] || 0), 0) / ids.length;
  return { groups, total: Math.cbrt(groups.propose * groups.attack * groups.keep) };
}
export const pack = scores => ORDER.map(k => Math.round((scores[k] || 0) * 100).toString(36).padStart(2, '0')).join('');
export function unpack(s) { if (!/^[0-9a-z]{16}$/.test(s || '')) return null; const o = {}; ORDER.forEach((k, i) => { o[k] = Math.min(1, parseInt(s.slice(i * 2, i * 2 + 2), 36) / 100); }); return o; }

const n1 = v => (Math.round(v * 10) / 10).toString(), pc = v => Math.round(v * 100) + '%', times = n => (n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times');
// one true sentence about you for each ability
export const SAY = {
  letgo: r => (r.lag > r.lagBest + 1.2 ? `You followed a real change after ${n1(r.lag)} sparks. A perfect mind needed ${n1(r.lagBest)}.` : r.pull > r.pullBest + 0.18 ? `One stray spark dragged you ${pc(r.pull)} of the way. A perfect mind moves ${pc(r.pullBest)}.` : `You moved on after ${n1(r.lag)} sparks. A perfect mind needed ${n1(r.lagBest)}.`),
  ask: r => `Your beams bought ${n1(r.worth)} of the ${n1(r.offer)} bits on offer.`,
  imagine: r => (r.stuck ? `You answered with what did happen ${times(r.stuck)} in ${r.n}.` : `${r.close} of ${r.n} worlds that never existed, seen clearly.`),
  cause: r => (r.idle ? `${r.idle} of your touches could not have told you anything.` : r.right === r.n ? 'You found the real wire both times.' : `You found the real wire ${times(r.right)} in ${r.n}.`),
  build: r => (r.reached < r.n ? `You reached ${r.reached} of ${r.n} marks, with ${r.tools} ${r.tools === 1 ? 'tool' : 'tools'} of your own.` : `${r.touches} touches. The shortest way takes ${r.best}.`),
  break: r => (r.longest > 2 ? `You tried the same failing idea ${r.longest} times in a row.` : r.solved < r.n ? `${r.solved} of ${r.n} walls came down.` : 'You dropped each idea as soon as it failed.'),
  teach: r => (r.wasted && r.score < .85 ? `You showed it ${r.wasted} ${r.wasted === 1 ? 'thing' : 'things'} it already knew.` : `It learned ${pc(r.score)} of what a perfect teacher could give it.`),
  doubt: r => (Math.abs(r.gap) < 0.25 ? 'You were as sure as you had a right to be.' : r.gap > 0 ? `You were surer than right, by ${n1(r.gap)} bits each time.` : `You knew more than you dared to say, by ${n1(-r.gap)} bits each time.`),
};
// what to do about the weakest one, outside this page
export const DO = {
  letgo: 'When three surprises in a row point the same way, move.',
  ask: 'Before you ask, name two answers that would send you different ways.',
  imagine: 'Take one thing out of yesterday and run the day again.',
  cause: 'Change one thing on purpose before you believe two things are linked.',
  build: 'When you do something a second time, give it a name and reuse it.',
  break: 'After a second failure, write down what you are assuming and drop one.',
  teach: 'Ask what they already think before you say anything.',
  doubt: 'Put a number on how sure you are, then keep the tally.',
};
