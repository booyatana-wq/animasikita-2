// LIB=<library> node tools/reach.mjs → the largest arm stretch per person and side over the film (keep it under about 1.4)
const LIB = process.env.LIB || process.cwd();
const { openDemo, closeServer } = await import('file:///' + LIB.replace(/^\//, '').replace(/^([a-z])\//i, '$1:/') + '/core/render/page.mjs');
import { fileURLToPath } from 'url'; import path from 'path';
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { browser, page } = await openDemo(dir, { w: 1080, h: 1920, gl: false });
const r = await page.evaluate(() => { window.__reach = []; for (let f = 0; f <= window.DUR * 30; f += 2) window.TEXTS(f / 30); return window.__reach; });
const worst = {}; for (const [t, n, s, k] of r) { const key = n + ' ' + s; if (!worst[key] || k > worst[key][1]) worst[key] = [t, k]; }
const over = r.filter(x => x[3] > 1.4); console.log('worst', JSON.stringify(worst)); console.log('over 1.4:', over.length ? [...new Set(over.map(x => x[0]))].join(' ') : 'none');
await browser.close(); closeServer();
