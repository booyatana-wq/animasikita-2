// npm run icon: build/icon.svg → build/icon.ico (16, 24, 32, 48, 64, 128, 256 px, PNG-compressed entries) and build/icon.png (512 px),
// rasterised by Electron's own Chromium (no image library needed). Run with Electron: electron scripts/make-icon.cjs
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'build'), SIZES = [16, 24, 32, 48, 64, 128, 256];
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const svg = fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8');
  const w = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  await w.loadURL('data:text/html,<html><body></body></html>');
  const src = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
  const pngs = await w.webContents.executeJavaScript(`(async () => {
    const img = new Image(); img.src = ${JSON.stringify(src)}; await img.decode();
    const out = {};
    for (const n of ${JSON.stringify([...SIZES, 512])}) {
      const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, n, n); out[n] = c.toDataURL('image/png').split(',')[1];
    }
    return out; })()`);
  const bufs = SIZES.map(n => Buffer.from(pngs[n], 'base64'));
  // ICO: header, one 16-byte entry per size, then the PNG data (Windows Vista+ reads PNG entries)
  const head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(SIZES.length, 4);
  let off = 6 + 16 * SIZES.length; const ents = [];
  SIZES.forEach((n, i) => {
    const e = Buffer.alloc(16); e.writeUInt8(n >= 256 ? 0 : n, 0); e.writeUInt8(n >= 256 ? 0 : n, 1); e.writeUInt8(0, 2); e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(bufs[i].length, 8); e.writeUInt32LE(off, 12); off += bufs[i].length; ents.push(e);
  });
  fs.writeFileSync(path.join(dir, 'icon.ico'), Buffer.concat([head, ...ents, ...bufs]));
  fs.writeFileSync(path.join(dir, 'icon.png'), Buffer.from(pngs[512], 'base64'));
  console.log(`icon: build/icon.ico (${SIZES.join(', ')} px), build/icon.png (512 px)`);
  app.quit();
});
