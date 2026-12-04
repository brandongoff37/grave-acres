// Rebuilds the app icons from the game art. Needs rsvg-convert (librsvg) on your PATH,
// or open previews/icon.svg in Inkscape and export PNGs at 512, 192 and 180 px.
// Usage: node tools/make-icons.js
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
global.window = {}; require(path.resolve(__dirname, '..', 'art.js'));
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'previews'); fs.mkdirSync(OUT, { recursive: true });
// The icon is the pixel-art 'appIcon' drawing from art.js, scaled up with crisp square pixels
const svg = window.artRects('appIcon').replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"');
fs.writeFileSync(path.join(OUT, 'icon.svg'), svg); console.log('Wrote previews/icon.svg');
try {
  for (const [f, s] of [['icon-512.png', 512], ['icon-maskable-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180]])
    execSync(`rsvg-convert -w ${s} -h ${s} "${path.join(OUT, 'icon.svg')}" -o "${path.join(ROOT, f)}"`);
  console.log('Updated app icons');
} catch (e) { console.log('rsvg-convert not found — export previews/icon.svg manually.'); }
