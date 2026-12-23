// Newton's colours: what white light looks like after passing between crossed
// polarisers through something that delays one half of it by a given distance.
// Every colour in Novum comes from this one function. Delay is in nanometres.
const lobe = (x, m, a, b) => Math.exp(-0.5 * ((x - m) * (x < m ? a : b)) ** 2);
// CIE 1931 colour matching, analytic fit by Wyman, Sloan and Shirley (2013)
const eye = l => [
  1.056 * lobe(l, 599.8, 0.0264, 0.0323) + 0.362 * lobe(l, 442.0, 0.0624, 0.0374) - 0.065 * lobe(l, 501.1, 0.0490, 0.0382),
  0.821 * lobe(l, 568.8, 0.0213, 0.0247) + 0.286 * lobe(l, 530.9, 0.0613, 0.0322),
  1.217 * lobe(l, 437.0, 0.0845, 0.0278) + 0.681 * lobe(l, 459.0, 0.0385, 0.0725),
];
const lamp = l => { const m = l * 1e-9; return 1e-30 / (m ** 5 * (Math.exp(1.4388e-2 / (m * 6500)) - 1)); };

export const MAX_DELAY = 3200;

export function makeColours(n = 1024, saturation = 0.9) {
  const wl = [], w = [];
  let wx = 0, wy = 0, wz = 0;
  for (let l = 380; l <= 730; l += 2.5) {
    const s = lamp(l), c = eye(l).map(v => v * s);
    wl.push(l); w.push(c); wx += c[0]; wy += c[1]; wz += c[2];
  }
  const toRgb = (x, y, z) => [
    3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.2040 * y + 1.0570 * z];
  const white = toRgb(wx / wy, 1, wz / wy);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const delay = MAX_DELAY * i / (n - 1);
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < wl.length; k++) {
      const t = Math.sin(Math.PI * delay / wl[k]) ** 2;
      x += w[k][0] * t; y += w[k][1] * t; z += w[k][2] * t;
    }
    x /= wy; y /= wy; z /= wy;
    let rgb = toRgb(x, y, z).map((v, j) => v / white[j]);
    const low = Math.min(...rgb), pull = low < 0 ? y / (y - low + 1e-9) : 1;   // into gamut, same brightness
    rgb = rgb.map(v => y + (v - y) * pull * saturation);
    for (let j = 0; j < 3; j++) out[i * 3 + j] = Math.max(0, rgb[j]);
  }
  return out;                                            // linear light
}
export const encode = v => { v = Math.min(1, Math.max(0, v)); return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055; };

let css = null;
export function colourAt(delay, alpha = 1) {             // the same colour, for 2D drawing
  if (!css) { const t = makeColours(512); css = []; for (let i = 0; i < 512; i++) css.push([0, 1, 2].map(j => Math.round(encode(t[i * 3 + j]) * 255))); }
  const c = css[Math.max(0, Math.min(511, Math.round(delay / MAX_DELAY * 511)))];
  return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}
