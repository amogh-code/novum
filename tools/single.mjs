// Packs the whole page into one HTML file that opens by itself: npx esbuild must be available.
import { execSync } from 'node:child_process'; import { readFileSync as read, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
const js = execSync('npx --yes esbuild src/main.js --bundle --minify --format=esm', { maxBuffer: 1e8 }).toString(), b64 = f => read(f).toString('base64');
const pics = Object.fromEntries(readdirSync('assets').filter(f => f.endsWith('.webp')).map(f => ['assets/' + f, 'data:image/webp;base64,' + b64('assets/' + f)]));
const css = read('style.css', 'utf8').replace('assets/fonts/ysabeau-office.woff2', 'data:font/woff2;base64,' + b64('assets/fonts/ysabeau-office.woff2'));
let html = read('index.html', 'utf8').replace(/<link rel="preload"[^>]*>\n/, '').replace('assets/icon.svg', () => 'data:image/svg+xml;base64,' + b64('assets/icon.svg')).replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`).replace('<script type="module" src="src/main.js"></script>', () => `<script>window.PICTURES=${JSON.stringify(pics)}</script>\n<script type="module">${js.replaceAll('</script', '<\\/script')}</script>`);
mkdirSync('dist', { recursive: true }); writeFileSync('dist/novum.html', html); console.log('dist/novum.html', Math.round(html.length / 1024), 'KB');
