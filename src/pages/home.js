// The start page: the disc stays, the words pass by. It says what intelligence is here, lets you try the one
// gesture, plays a moving example of every world, and shows what you get. Few words, one picture each.
import { TAU, bits } from '../core/belief.js'; import { WHITE } from '../stage/stage.js'; import { playDemo, lengthOf } from '../stage/demos.js'; import { SOURCES } from './sources.js';
const IQ = [0, 0, 0, 0, 0, 0, 0, 0, 1], EXAMPLE = { ask: .74, imagine: .58, break: .91, cause: .66, letgo: .83, doubt: .47, build: .79, teach: .62 };
// where each ability is brightest on the slice, and where round the rim its name goes
const SPOT = { cause: [.33, -.65, -72], doubt: [.46, -.51, -46], teach: [.69, -.38, -23], ask: [.65, -.06, 0], letgo: [.23, .11, 27], imagine: [-.39, -.2, 176], build: [-.47, -.53, -152], break: [-.57, -.49, -128] };

export function createHome(S, { showPlate, load, ALL, NAMES, GROUPS, GROUP_NAMES, ORDER, WORLDS, sound }) {
  const $ = id => document.getElementById(id), root = $('home'), secs = [...root.querySelectorAll('section')], pad = $('pad'), dots = $('dots'), games = $('games'), quiet = p => p.catch(() => {});
  let now = -1, open = false, chosen = 0, held = false;
  for (const [t, u] of SOURCES) { const li = document.createElement('li'), a = document.createElement('a'); a.href = u; a.textContent = t; a.target = '_blank'; a.rel = 'noopener'; li.append(a); $('sources').append(li); }
  secs.forEach((s, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', s.querySelector('h1,h2').textContent); b.onclick = () => go(i); dots.append(b); });
  WORLDS.forEach(([id, , say], i) => { const b = document.createElement('button'), n = document.createElement('b'), p = document.createElement('span'); n.textContent = NAMES[id]; p.textContent = say; b.append(n, p); b.onclick = () => { held = true; pickGame(i); }; b.onpointerenter = e => { if (e.pointerType === 'mouse') { held = true; pickGame(i); } }; games.append(b); });
  const RING = [...GROUPS.propose, ...GROUPS.attack, ...GROUPS.keep], sector = i => -Math.PI / 2 + (i + .5) * TAU / 8, small = () => (S.W > 900 ? 18 : 14);
  const away = () => { if (S.plate.a > .01) quiet(S.fadePlate(0, 420)); };

  // ---- the example being shown on the games page ----
  let off = null, since = 0;
  function pickGame(i, force) { if (i === chosen && off && !force) return; chosen = i; [...games.children].forEach((b, k) => b.classList.toggle('on', k === i)); off?.(); off = playDemo(S, WORLDS[i][0]); since = S.now; S.wake(2000); }

  const arcs = a => [[0, 3], [3, 6], [6, 8]].forEach(([p, q]) => S.arc(1.03, -Math.PI / 2 + p * TAU / 8 + .035, -Math.PI / 2 + q * TAU / 8 - .035, `rgba(236,238,242,${.5 * a})`, 1));
  const SCENES = [
    // the brain wakes where you touch it; until someone does, a light wanders over it by itself
    async () => {
      S.layout('front'); quiet(S.rimTo(0)); const spot = S.scene.spot = [-.4, -.4, .001, 0], p = S.pointer, seen = {}; let touched = -9999;
      S.listen((k, q) => { if (q.r < 1.05 && k !== 'leave') touched = S.now; if (k === 'down' && q.r < 1) { sound.start(); S.strike(q.th, 0); sound.chord(2); } });
      S.draw(() => { const mine = S.now - touched < 2600, t = S.now / 1000, x = mine ? p.x : Math.sin(t * .55) * .62, y = mine ? p.y : -.12 + Math.sin(t * .37 + 1) * .34; spot[0] += (x - spot[0]) * .09; spot[1] += (y - spot[1]) * .09; spot[2] += ((mine ? (p.down ? 1.5 : .62) : .55) - spot[2]) * .07;
        // the nearest ability says its name
        let best = null, bd = .3; for (const k in SPOT) { const d = Math.hypot(SPOT[k][0] - spot[0], SPOT[k][1] - spot[1]); if (d < bd) { bd = d; best = k; } } for (const k in SPOT) { const v = seen[k] = (seen[k] || 0) + ((k === best && mine ? 1 : 0) - (seen[k] || 0)) * .1; if (v > .02) { if (S.wide) label(k, v); else S.text(NAMES[k], 0, -1.0, { size: 21, weight: 300, a: v }); } } });
      await showPlate('hero', ALL, now < 0 ? 1400 : 700); load('lateral'); load('letgo');
    },
    async () => { S.layout('home'); quiet(S.rimTo(0)); await showPlate('lateral', IQ, 700); },
    async () => { S.layout('home'); quiet(S.rimTo(0)); let v = 0; const names = Object.keys(SPOT); S.draw(() => names.forEach((k, i) => label(k, Math.max(0, Math.min(1, v * 9 - i))))); await showPlate('hero', ALL, 700); await S.tween(1700, t => { v = t; }, x => x); },
    async () => {
      S.layout('home'); away(); quiet(S.rimTo(.5)); const names = ['Propose', 'Attack', 'Keep'], ends = [[0, 3], [3, 6], [6, 8]], o = -Math.PI / 2; let k = 0; S.setRing(() => -9); S.ringOn = 1; const part = i => Math.max(0, Math.min(1, k * 3 - i));
      S.draw(() => { ends.forEach(([a, b], i) => { const m = o + (a + b) / 2 * TAU / 8; S.text(names[i], Math.cos(m) * .54, Math.sin(m) * .54, { size: S.R * .115, weight: 200, a: part(i) }); }); RING.forEach((id, i) => S.rimText(NAMES[id], sector(i), { size: small(), weight: 300, a: part(i < 3 ? 0 : i < 6 ? 1 : 2) * .85 })); });
      await S.tween(3000, v => { k = v; S.setRing(f => { const u = (((f - o) / TAU * 8) % 8 + 8) % 8, i = u < 3 ? 0 : u < 6 ? 1 : 2, [a, b] = ends[i], e = Math.min(u - a, b - u); return e < .06 ? -9 : -4 + part(i) * [6, 7.4, 8.6][i]; }); }, x => x);
    },
    // the gesture, for real: sparks keep landing near one place, and it moves on after a while
    async () => {
      S.layout('home'); away(); quiet(S.rimTo(1)); const P = S.pointer; let m = -.8, tried = 0; P.last = -9999; S.belief.on = 1; const mine = () => S.now - P.last < 3200 && P.r < 1.35;
      const ghost = { th: m + .1, r: .04 }, side = [0, .32]; setPad(true); S.belief.fixed = ghost; S.draw(() => {
        const me = mine(); S.belief.fixed = me ? null : ghost; const B = S.belief, word = B.c < .02 ? 'I don\u2019t know' : B.c < .55 ? 'Maybe here' : 'I\u2019m sure', k = Math.min(1, B.r / .3); side[0] += (-Math.cos(B.th) * .36 * k - side[0]) * .12; side[1] += (-Math.sin(B.th) * .36 * k + .32 * (1 - k) - side[1]) * .12; S.text(word, side[0], side[1], { size: S.W > 900 ? 26 : 21, weight: 300, a: B.a });
      });
      for (let n = 0; ; n++) { const x = m + Math.sin(n * 2.4) * .13, a = S.tween(900, v => { if (!mine()) { ghost.th = m + .06; ghost.r = n % 6 === 0 ? .04 : Math.min(.86, .04 + .26 * (n % 6 - 1 + v)); } }); await a; const B = S.belief; await S.arrive(x, { ms: 700, bits: bits(x, B.th, B.c), sound: mine() }); if (mine()) tried++; await S.wait(700); if (n % 6 === 5) m += 2.2; }
    },
    async () => { S.layout('home'); away(); quiet(S.rimTo(1)); if (!held) chosen = 0; pickGame(chosen, true); for (;;) { await S.wait(300); if (!held && S.now - since > lengthOf(WORLDS[chosen][0]) * 1000) pickGame((chosen + 1) % WORLDS.length); } },
    async () => {
      S.layout('home'); quiet(S.rimTo(.6)); let v = 0; S.setRing(() => -9); S.ringOn = 1; S.draw(() => { arcs(v); RING.forEach((k, i) => S.rimText(S.W > 900 ? `${NAMES[k]} ${Math.round(EXAMPLE[k] * v * 100)}%` : NAMES[k], sector(i), { size: small(), weight: 300, a: v })); });
      quiet(showPlate('hero', ORDER.map(k => .25 + .6 * EXAMPLE[k]).concat(0), 800)); await S.tween(1900, t => { v = t; S.setRing(f => { const u = ((f + Math.PI / 2) / TAU * 8 % 8 + 8) % 8, i = Math.floor(u); return Math.abs(u - i - .5) > .455 ? -9 : -1 + 6.2 * EXAMPLE[RING[i]] * t; }); });
    },
    async () => { S.layout('home'); quiet(S.rimTo(0)); if (!S.wide) { away(); return; } const spot = S.scene.spot = [0, -.2, .001, .25]; S.draw(() => { const t = S.now / 1000; spot[0] = Math.sin(t * .5) * .6; spot[1] = -.15 + Math.sin(t * .36) * .35; spot[2] += (.7 - spot[2]) * .05; }); await showPlate('hero', ALL, 700); },
  ];
  function label(k, a) { const [x, y, d] = SPOT[k], th = d * Math.PI / 180, e = [x + (Math.cos(th) * 1.02 - x) * a, y + (Math.sin(th) * 1.02 - y) * a]; S.line([[x, y], e], `rgba(236,238,242,${.55 * a})`, 1); S.dot(x, y, 3, `rgba(255,255,255,${a})`); S.rimText(NAMES[k], th, { r: 1.05, size: small(), weight: 400, a }); }

  // on the page where you try the gesture, a finger on the disc moves the hand and not the page. Nothing here may change the
  // page's layout: a browser answers that by snapping back to where the scroll began.
  let turned = 0; pad.addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaY) < 6 || performance.now() - turned < 800) return; turned = performance.now(); go(now + Math.sign(e.deltaY)); }, { passive: false });   // a fixed pad does not hand the wheel on by itself
  function setPad(on) { pad.classList.toggle('on', on); }

  function show(k) {
    if (k === now) return; const first = now < 0; S.stop(); S.clear(); off = null; S.scene.spot = null; S.keys = false; setPad(false); secs.forEach((s, i) => s.classList.toggle('on', i === k)); [...dots.children].forEach((b, i) => b.setAttribute('aria-current', i === k)); document.body.dataset.part = k === 0 ? 'top' : k === secs.length - 1 ? 'end' : 'middle';
    S.wake(3000); const f = SCENES[k]; if (first) now = -1; const p = f(); now = k; quiet(p);
  }
  const pick = () => { if (!open) return; const mid = root.scrollTop + root.clientHeight / 2; let k = 0; secs.forEach((s, i) => { if (s.offsetTop <= mid) k = i; }); show(k); };
  const go = i => root.scrollTo({ top: secs[i].offsetTop, behavior: S.calm ? 'auto' : 'smooth' });
  root.addEventListener('scroll', pick, { passive: true }); addEventListener('resize', pick);
  // the page scrolls above the glass, so what the hand does there is passed down to it
  const glass = $('ink'); for (const type of ['pointermove', 'pointerdown', 'pointerup', 'pointercancel']) root.addEventListener(type, e => { if (e.target.closest?.('button,a,summary')) return; glass.dispatchEvent(new PointerEvent(type, { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary })); });
  addEventListener('keydown', e => { if (!open || e.metaKey || e.ctrlKey || e.altKey) return; const by = { ArrowDown: 1, PageDown: 1, ArrowRight: 1, ArrowUp: -1, PageUp: -1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); go(Math.max(0, Math.min(secs.length - 1, now + by))); } });
  return { go, open(part = 0) { open = true; now = -1; held = false; root.scrollTo({ top: secs[part].offsetTop, behavior: 'instant' }); show(part); root.focus({ preventScroll: true }); }, close() { open = false; now = -1; S.keys = true; S.scene.spot = null; setPad(false); document.activeElement?.blur(); } };
}
