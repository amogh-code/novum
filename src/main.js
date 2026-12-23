import { createStage, Stop, TAU, diff } from './stage/stage.js';
import { createSound } from './stage/sound.js';
import { rng } from './core/rng.js';
import { ORDER, NAMES, GROUPS, GROUP_NAMES, SAY, DO, combine, scoreDoubt, pack, unpack } from './core/score.js';
import { AskMind } from './worlds/ask.js';
import { practice } from './play/start.js'; import { letgo } from './play/letgo.js'; import { ask } from './play/ask.js'; import { imagine } from './play/imagine.js'; import { cause } from './play/cause.js'; import { build } from './play/build.js'; import { breakout } from './play/break.js'; import { teach } from './play/teach.js';
import { openIdea } from './pages/idea.js'; import { savePicture } from './pages/picture.js';

const $ = id => document.getElementById(id), body = document.body, query = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const WORLDS = [
  ['letgo', letgo, 'It lands in the same place. Until it doesn\u2019t.', 54], ['ask', ask, 'Something in the dark bends light. Find out what.', 55], ['imagine', imagine, 'Take one thing out of the past.', 28], ['cause', cause, 'They all beat together. One is in charge.', 76],
  ['build', build, 'A tiny step, and a memory.', 51], ['break', breakout, 'It wants to get out.', 100], ['teach', teach, 'You can see the light. It can\u2019t.', 83],
];
const S = createStage($('glass'), $('ink'), calm), at = name => { body.dataset.at = name; };
if (!S) { body.innerHTML = '<p style="position:fixed;inset:0;display:grid;place-items:center;padding:2em;text-align:center">Novum draws with WebGL 2, and this browser has it switched off.<br>It works in current Chrome, Safari, Firefox and Edge.</p>'; throw new Error('no webgl2'); }
const sound = S.sound = createSound(), mind = new AskMind(); if (query.has('probe')) window.novum = S; if (query.has('speed')) S.speed = +query.get('speed') || 1;

// ---- pictures ----
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = no; i.src = window.PICTURES?.[src] || src; }), loading = new Map();
const load = name => { if (!loading.has(name)) loading.set(name, Promise.all([img(`assets/${name}.webp`), img(`assets/${name}_e.webp`)]).then(([a, b]) => S.gl.addPlate(name, a, b))); return loading.get(name); };
async function showPlate(name, w, ms = 900) { await load(name); if (S.plate.a > .01 && S.plate.name !== name) await S.fadePlate(0, 320); S.plate.name = name; S.scene.look = name === 'lateral' ? [64, 150, 820, 235] : [135, 200, 820, 170]; const from = S.plate.a > .01 ? Array.from(S.plate.w) : w.map(() => 0); const a = S.plate.a; await S.tween(ms, t => { for (let i = 0; i < 9; i++) S.plate.w[i] = from[i] + ((w[i] || 0) - from[i]) * t; S.plate.a = a + (1 - a) * Math.min(1, t * 1.6); }); }
const ALL = [1, 1, 1, 1, 1, 1, 1, 1, 0];

// ---- what is remembered between visits ----
const KEY = 'novum.v1', recall = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, keep = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private window */ } };
let memo = recall();

// light rakes across the tissue from wherever the pointer is
S.listenAlways = () => addEventListener('pointermove', e => { if (body.dataset.at === 'play') return; const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5, n = Math.hypot(x, y) + .12; S.sunTo = [-x / n, -y / n]; S.wake(900); }); S.listenAlways(); S.sunTo = [.75, .6];
let sway = 0; (function sun() { requestAnimationFrame(sun); const s = S.scene.sun, k = .06; sway += .004; for (let i = 0; i < 2; i++) s[i] += (S.sunTo[i] - s[i]) * k; })();

async function run(f) { S.stop(); S.clear(); S.scene.spot = null; try { await f(); } catch (e) { if (!(e instanceof Stop)) { console.error(e); throw e; } } }

// ---- front ----
const front = () => run(async () => {
  at('front'); history.replaceState(null, '', location.pathname + location.search); S.layout('front'); S.rim = 0; const part = memo.done && Object.keys(memo.done).length; $('begin').textContent = memo.scores ? 'See your result' : part ? 'Continue' : 'Begin'; $('over').hidden = !(part || memo.scores);
  // the brain wakes where you touch it; until someone does, a light wanders over it by itself
  const spot = S.scene.spot = [-.4, -.4, .001, 0], p = S.pointer; let touched = -9999; S.listen((k, q) => { if (q.r < 1.05) touched = S.now; if (k === 'up' && q.r < 1) setTimeout(() => $('begin').click(), 520); if (k === 'down' && q.r < 1) { sound.start(); S.strike(q.th, 0); sound.chord(2); } });
  S.draw(() => { const mine = S.now - touched < 2600, t = S.now / 1000, x = mine ? p.x : Math.sin(t * .55) * .62, y = mine ? p.y : -.12 + Math.sin(t * .37 + 1) * .34; spot[0] += (x - spot[0]) * .09; spot[1] += (y - spot[1]) * .09; spot[2] += ((mine ? (p.down ? 1.5 : .62) : .55) - spot[2]) * .07; });
  await showPlate('hero', ALL, 1400); load('lateral'); load('letgo'); await S.until(() => mind.work(3) >= 1);
});
const wash = async (name, w, words, ms) => { await showPlate(name, w); S.words(words); await S.tapOr(ms); };

const journey = fresh => run(async () => {
  sound.start(); if (fresh || !memo.seed) { memo = { seed: (Math.random() * 1e9) | 0, done: {} }; if (query.has('seed')) memo.seed = +query.get('seed'); keep(memo); }
  const only = query.get('world'), todo = WORLDS.filter(([id]) => (only ? id === only : !memo.done[id])); at('play'); S.layout('play');
  if (!memo.first && !only) {
    await wash('hero', [0, 0, 0, 0, 0, 0, 0, 0, 0], 'A human brain, scanned for a hundred hours.', 3800); await wash('lateral', [0, 0, 0, 0, 0, 0, 0, 0, 1], 'White is where IQ tests look: memory, words, patterns, speed.', 5600);
    await wash('hero', ALL, 'This is what they leave out.', 5000); S.words(''); S.fadePlate(0, 1500).catch(() => {}); S.rimTo(1).catch(() => {}); await S.wait(500); S.words('Intelligence is what you do when you don\u2019t know.'); await S.tapOr(4200);
    memo.first = await practice(S, rng(memo.seed)); keep(memo);
  }
  for (const [id, play, line, studies] of todo) {
    S.clear(); const n = WORLDS.findIndex(w => w[0] === id); if (!query.has('quick')) { $('card').querySelector('h2').textContent = NAMES[id]; $('card').querySelector('p').textContent = line; $('card').querySelector('small').textContent = `Lit up: where ${studies} brain studies find it.`; at('card'); S.layout('side'); S.rimTo(0).catch(() => {}); await showPlate(id, [1]); if (n < 6) load(WORLDS[n + 1][0]); await S.tap(); sound.chord(n); }
    at('play'); S.layout('play'); S.rimTo(1).catch(() => {}); await S.fadePlate(0, 800); const q = await play(S, rng(memo.seed + 101 * (n + 1)), { mind }); delete q.track; memo.done[id] = q; keep(memo);
  }
  S.clear(); finish();
});
function finish() { const d = memo.done; d.doubt = scoreDoubt(['letgo', 'ask', 'imagine', 'cause'].map(k => d[k])); memo.scores = Object.fromEntries(ORDER.map(k => [k, d[k]?.score || 0])); keep(memo); result(memo.scores, d); }

// ---- result ----
export const RING = [...GROUPS.propose, ...GROUPS.attack, ...GROUPS.keep], sector = i => -Math.PI / 2 + (i + .5) * TAU / 8;
let chosen = null, current = null;
const result = (scores, said) => run(async () => {
  at('result'); S.layout('result'); S.rimTo(.6).catch(() => {}); const { groups, total } = combine(scores); current = { scores, said, total, groups }; history.replaceState(null, '', location.pathname + location.search + '#' + pack(scores)); const weakest = ORDER.reduce((a, k) => (scores[k] < scores[a] ? k : a), 'letgo');
  $('three').textContent = ''; for (const [g, v] of Object.entries(groups)) { const b = document.createElement('button'); b.innerHTML = `<span>${GROUP_NAMES[g]}</span><i style="--v:0"></i><em>${Math.round(v * 100)}%</em>`; b.onclick = () => choose(GROUPS[g].reduce((a, k) => (scores[k] < scores[a] ? k : a))); $('three').append(b); setTimeout(() => b.querySelector('i').style.setProperty('--v', v), 500); }
  $('retry').hidden = !said; $('again').textContent = said ? 'Go again' : 'Take it yourself'; $('total').querySelector('span').textContent = said ? 'of a perfect mind' : 'of a perfect mind, someone else\u2019s';
  S.setRing(() => -9); let lift = 0; const w0 = ORDER.map(k => scores[k]); S.ringOn = 1;
  const choose = k => { if (chosen === k && $('one').querySelector('h3').textContent) return; chosen = k; $('one').querySelector('h3').textContent = `${NAMES[k]}, ${Math.round(scores[k] * 100)}%`; const p = $('one').querySelectorAll('p'); p[0].textContent = said?.[k] ? SAY[k](said[k]) : ''; p[1].textContent = DO[k]; $('retry').hidden = !said || k === 'doubt'; const from = Array.from(S.plate.w); S.tween(500, t => ORDER.forEach((o, i) => { const to = o === k ? 1 : .3 + .35 * w0[i]; S.plate.w[i] = from[i] + (Math.min(1, to) - from[i]) * t; })).catch(() => {}); };
  const paint = () => S.setRing(f => { let i = Math.floor((((f + Math.PI / 2) / TAU * 8) % 8 + 8) % 8); const off = Math.abs(diff(f, sector(i))), k = RING[i]; return off > Math.PI / 8 - .035 ? -9 : -1 + 6.2 * scores[k] * lift; });
  S.draw(() => { RING.forEach((k, i) => { const a = sector(i), on = k === chosen; S.rimText(NAMES[k], a, { r: 1.075, size: S.W > 900 ? 18 : 15, weight: on ? 500 : 300, a: lift * (on ? 1 : .72) }); }); for (const [a, b] of [[0, 3], [3, 6], [6, 8]]) S.arc(1.03, -Math.PI / 2 + a * TAU / 8 + .035, -Math.PI / 2 + b * TAU / 8 - .035, `rgba(236,238,242,${.5 * lift})`, 1); });
  const near = p => (p.r < 1.35 && p.r > .3 ? RING[Math.floor((((p.th + Math.PI / 2) / TAU * 8) % 8 + 8) % 8)] : null); S.listen((kind, p) => { const k = near(p); if (k && (kind === 'move' || kind === 'up')) choose(k); S.wake(); });
  const b = $('total').querySelector('b'); chosen = null; $('one').querySelector('h3').textContent = ''; await load('hero'); S.plate.w.fill(0); await showPlate('hero', ORDER.map(k => .4 + .6 * scores[k]).concat(0), 700); sound.chord(1); await S.tween(1600, t => { lift = t; b.textContent = Math.round(total * t * 100) + '%'; paint(); }); choose(weakest);
});

// ---- controls ----
$('begin').onclick = () => (memo.scores ? result(memo.scores, memo.done) : journey(false)); $('over').onclick = () => journey(true); $('again').onclick = () => journey(true); $('leave').onclick = front;
$('retry').onclick = () => { const id = chosen, w = WORLDS.find(x => x[0] === id); if (!w) return; run(async () => { sound.start(); at('play'); S.layout('play'); S.rimTo(1).catch(() => {}); await S.fadePlate(0, 700); const q = await w[1](S, rng((Math.random() * 1e9) | 0), { mind }); delete q.track; memo.done[id] = q; S.clear(); finish(); }); };
$('sound').onclick = e => { sound.start(); sound.mute(!sound.muted); e.target.textContent = sound.muted ? 'Sound off' : 'Sound on'; e.target.setAttribute('aria-pressed', !sound.muted); };
$('link').onclick = async e => { const u = location.href; try { await navigator.clipboard.writeText(u); e.target.textContent = 'Copied'; } catch { prompt('Your result', u); } setTimeout(() => { e.target.textContent = 'Copy link'; }, 1600); };
$('save').onclick = () => savePicture({ ...current, RING, sector, load: n => Promise.all([img(`assets/${n}.webp`), img(`assets/${n}_e.webp`)]) });
$('ideas').onclick = () => { if (body.dataset.at === 'idea') back(); else run(async () => { body.dataset.from = body.dataset.at; $('ideas').textContent = 'Close'; at('idea'); S.layout('side'); await openIdea(S, { showPlate, load, ALL, calm }); }); };
function back() { $('ideas').textContent = 'The idea'; $('idea').hidden = true; if (body.dataset.from === 'result' && current) result(current.scores, current.said); else front(); }
addEventListener('keydown', e => { if (e.key === 'Escape') { if (body.dataset.at === 'idea') back(); else if (body.dataset.at === 'play' || body.dataset.at === 'card') front(); } });

document.fonts.load('200 20px "Ysabeau Office"').finally(() => { S.begin(); S.layout('front', true); const shared = unpack(location.hash.slice(1)); if (location.hash === '#idea') $('ideas').click(); else if (shared && !(memo.scores && pack(memo.scores) === location.hash.slice(1))) result(shared, null); else if (shared) result(memo.scores, memo.done); else if (query.has('world')) journey(false); else front(); });
// the belief hums while you hold it
(function hum() { requestAnimationFrame(hum); if (sound.on) sound.belief(S.belief.th, S.belief.on ? S.belief.c : 0); })();
