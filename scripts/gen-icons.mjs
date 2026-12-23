// Renders original MACROFORM icons to PNG using the pre-installed Chromium.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const path = 'M15 47V19h8.6L32 32.4 40.4 19H49v28h-8V32l-6.6 10.4h-4.8L23 32v15Z';
const svg = (size, { rounded = true, pad = 0, bg = '#C4F84C', fg = '#0B0F05', full = false } = {}) => {
  const inner = 64 - pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
    ${full ? `<rect width="64" height="64" fill="${bg}"/>` : `<rect width="64" height="64" rx="${rounded ? 14 : 0}" fill="${bg}"/>`}
    <g transform="translate(${pad},${pad}) scale(${inner / 64})"><path d="${path}" fill="${fg}"/></g></svg>`;
};
const out = [
  ['public/icon-192.png', 192, {}], ['public/icon-512.png', 512, {}],
  ['public/icon-maskable-512.png', 512, { full: true, pad: 10 }],
  ['public/apple-touch-icon.png', 180, { full: true, pad: 4 }],
  ['resources/icon.png', 1024, { full: true, pad: 4 }],
  ['resources/icon-foreground.png', 1024, { full: true, pad: 16 }],
  ['resources/splash.png', 2732, { full: true, pad: 26, bg: '#080909', fg: '#C4F84C' }],
];
mkdirSync('resources', { recursive: true });
const b = await chromium.launch();
const p = await b.newPage();
for (const [file, size, opt] of out) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<html><body style="margin:0;background:transparent">${svg(size, opt)}</body></html>`);
  await p.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}
await b.close();
console.log('icons generated');
