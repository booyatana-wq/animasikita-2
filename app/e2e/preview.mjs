// E2E for the real-time preview and the Aset Library, on the repo's own kafekita film (no credits, no build):
//   the preview opens the film page and renders; a slider change comes back as a new frame in < 100 ms (render) without a page reload;
//   a fast burst of slider input costs only a few renders (debounce 50 ms + newest-wins); the spinner shows while a frame renders;
//   the value lands in films/kafekita/studio/scene.json; the library shows thumbnails, filters by style and category, and a click inserts
//   an asset into the scene (file and frame); the asset can be turned and removed. The asset timeline: t0/t1, pop, a move A → B set in the
//   panel are saved and pose the asset in the film page at each t (asked with a 'probe' message), and the strip shows and seeks.
// films/kafekita/studio/scene.json is restored byte for byte at the end. Run: npm run e2e:preview  (out: e2e/out/preview/)
import { _electron as electron } from 'playwright-core';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url)), appDir = path.join(here, '..'), out = path.join(here, 'out', 'preview');
const REPO = path.resolve(appDir, '..'), SCENE = path.join(REPO, 'films', 'kafekita', 'studio', 'scene.json');
fs.mkdirSync(out, { recursive: true });
const original = fs.existsSync(SCENE) ? fs.readFileSync(SCENE) : null;
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-preview-'));
const steps = [], t0 = Date.now();
const step = (name, ok, detail = '') => { steps.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); if (!ok) throw new Error(name); };
const scene = () => JSON.parse(fs.readFileSync(SCENE, 'utf8'));
const until = async (f, ms = 10000, every = 50) => { const end = Date.now() + ms; for (;;) { const v = await f(); if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, every)); } };

const app = await electron.launch({
  executablePath: createRequire(import.meta.url)('electron'), args: [appDir],
  env: { ...process.env, STUDIO_USER_DATA: userData, ANIMASIKITA_ROOT: REPO, STUDIO_NO_KEY: '1', ELEVENLABS_API_KEY: '' },
});
let result = 'FAIL';
try {
  const win = await app.firstWindow();
  await win.setViewportSize({ width: 1400, height: 1000 }).catch(() => {});
  await win.getByTestId('film-kafekita').click();
  await win.getByTestId('open-preview').click();
  const pv = win.getByTestId('preview');
  await win.waitForFunction(() => document.querySelector('[data-testid="preview"]')?.dataset.boot, null, { timeout: 120000 });
  const boot = await pv.getAttribute('data-boot');
  await win.waitForFunction(() => document.querySelector('[data-testid="preview"]')?.dataset.renders, null, { timeout: 60000 });
  step('preview opens the film page and renders', true, `page ${boot}, first frame ${await win.getByTestId('preview-ms').innerText()}`);
  await win.screenshot({ path: path.join(out, '1-preview.png') });

  // one slider change: input → frame back; latency measured in the renderer from the input event to the frame's arrival
  const change = (id, value) => win.evaluate(([id, value]) => new Promise(res => {
    const el = document.querySelector(`[data-testid="pv-${id}"]`), root = document.querySelector('[data-testid="preview"]');
    let spun = false; const mo = new MutationObserver(() => { if (document.querySelector('[data-testid="preview-spinner"]')) spun = true; });
    mo.observe(root, { childList: true, subtree: true });
    const before = +(root.dataset.renders || 0), t = performance.now();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(value));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    const wait = () => (+(root.dataset.renders || 0) > before ? (mo.disconnect(), res({ latency: +(+root.dataset.rendered - t).toFixed(1), spun })) : setTimeout(wait, 2));
    wait();
  }), [id, value]);
  const lat = [];
  for (const [id, v] of [['zoom', 1.4], ['az', 25], ['el', 12], ['sun', 1.6], ['hemi', .7], ['color', '#ffd9a0'], ['t', 20]]) {
    const r = await change(id, v), ms = +(await win.getByTestId('preview-ms').innerText()).replace(/[^\d.]/g, '');
    lat.push({ id, render: ms, latency: r.latency, spun: r.spun });
  }
  const camLight = lat.filter(x => x.id !== 't'), tm = lat.find(x => x.id === 't');
  step('camera and light changes render in < 100 ms (GPU included)', Math.max(...camLight.map(x => x.render)) < 100, camLight.map(x => `${x.id} ${x.render} ms`).join(', '));
  step('input → new frame (debounce 50 ms + message + render)', camLight.every(x => x.latency < 160), camLight.map(x => `${x.id} ${x.latency} ms`).join(', '));
  // a jump in time also re-uploads the film's canvas textures (cards printed at 3.4x): reported, held to a looser bound
  step('a jump in time renders (canvas textures re-uploaded)', tm.render < 400, `t=20: render ${tm.render} ms, input → frame ${tm.latency} ms`);
  step('spinner shows while a frame renders', lat.every(x => x.spun));
  step('no page reload', (await pv.getAttribute('data-boot')) === boot, boot);
  await win.screenshot({ path: path.join(out, '2-after-sliders.png') });

  // a burst: 30 changes in ~150 ms cost a few renders, not 30
  const burst = await win.evaluate(() => new Promise(res => {
    const el = document.querySelector('[data-testid="pv-az"]'), root = document.querySelector('[data-testid="preview"]'), before = +root.dataset.renders;
    const set = v => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true })); };
    let i = 0; const tick = () => { set(-30 + i * 2); if (++i < 30) setTimeout(tick, 5); else setTimeout(() => res(+root.dataset.renders - before), 600); }; tick();
  }));
  step('a 30-step slider burst is debounced', burst >= 1 && burst <= 3, `${burst} render(s) for 30 inputs`);
  await until(() => Math.abs(scene().camera.az - 28) < .01 && scene().camera.zoom === 1.4, 3000);
  const s1 = scene();
  step('camera and light saved in studio/scene.json', s1.camera.zoom === 1.4 && Math.abs(s1.camera.az - 28) < .01 && s1.camera.el === 12 && s1.light.sun === 1.6 && s1.light.hemi === .7 && s1.light.color === '#ffd9a0', JSON.stringify({ camera: s1.camera, light: s1.light }));

  // the Aset Library
  await win.getByTestId('side-assets').click();
  await win.getByTestId('asset-library').waitFor();
  const imgs = await until(async () => { const n = await win.locator('[data-testid="lib-grid"] img').count(); return n >= 30 ? n : 0; }, 180000, 500);
  step('thumbnails for every asset', imgs >= 30, `${imgs} thumbnails`);
  await win.getByTestId('lib-style').selectOption('doodle-cerita');
  await win.getByTestId('lib-cat-props').click();
  const shown = await win.locator('[data-testid="lib-grid"] [data-testid^="asset-"]').evaluateAll(els => els.map(e => e.dataset.testid.replace('asset-', '')));
  step('filter: Doodle Cerita props only', shown.length === 9 && shown.every(s => s.startsWith('doodle-cerita-')), shown.join(', '));
  await win.screenshot({ path: path.join(out, '3-library.png') });
  await win.getByTestId('lib-style').selectOption('kafekita-flat');
  await win.getByTestId('lib-cat-people').click();
  const people = await win.locator('[data-testid="lib-grid"] [data-testid^="asset-"]').count();
  step('filter: KafeKita Flat people', people === 3, `${people} assets`);

  const before = +(await pv.getAttribute('data-renders'));
  await win.getByTestId('asset-kafekita-flat-person-waiter').click();
  await win.getByTestId('lib-msg').waitFor({ timeout: 30000 });
  const msg = await win.getByTestId('lib-msg').innerText();
  const s2 = scene();
  step('click inserts the asset into the scene (file)', /masuk ke/.test(msg) && s2.assets.length === 1 && s2.assets[0].asset === 'person-waiter', `${msg} · ${JSON.stringify(s2.assets[0])}`);
  step('the inserted asset is in the preview frame', +(await pv.getAttribute('data-renders')) > before && /1 aset/.test(await win.locator('.pv-stat').innerText()));
  await win.getByTestId('asset-doodle-cerita-sack').waitFor({ state: 'detached' }).catch(() => {});
  await win.getByTestId('lib-style').selectOption('doodle-cerita'); await win.getByTestId('lib-cat-props').click();
  await win.getByTestId('asset-doodle-cerita-sack').click();
  await until(async () => /masuk ke/.test(await win.getByTestId('lib-msg').innerText()) && scene().assets.length === 2, 30000);
  const sack = scene().assets[1];
  step('an asset from the other style lands at the film\'s scale', sack.asset === 'sack' && Math.abs(sack.scale - .126 / 1.6) < 1e-3, `scale ${sack.scale}`);
  await win.screenshot({ path: path.join(out, '4-inserted.png') });

  await win.getByTestId(`pv-asset-${sack.id}`).click();
  await change('yaw', 90);
  await until(() => scene().assets[1]?.yaw === 90, 3000);
  step('turn an inserted asset (saved)', scene().assets[1].yaw === 90);

  // —— the asset timeline: the sack on screen from 4 s to 12 s, popping in and out, sliding from A to B ——
  const probe = t => win.evaluate(t => new Promise((res, rej) => {
    const f = document.querySelector('[data-testid="preview-frame"]'), req = `e2e-${Math.random()}`;
    const on = e => { if (e.source === f.contentWindow && e.data?.req === req) { removeEventListener('message', on); if (e.data.studio === 'error') rej(new Error(e.data.error)); else res(e.data.assets); } };
    addEventListener('message', on); f.contentWindow.postMessage({ studio: 'probe', t, req }, '*'); setTimeout(() => rej(new Error('probe: no answer')), 15000);
  }), t);
  const id = sack.id, A = sack.at, base = sack.scale;
  const p0 = (await probe(8)).find(x => x.id === id);
  step('no timeline: the asset is there and still at every t (as before)', p0.visible && p0.pos[0] === +A[0].toFixed(4) && Math.abs(p0.scale[0] - base) < 1e-4, JSON.stringify(p0));
  await win.getByTestId('pv-t0').fill('4'); await win.getByTestId('pv-t0').press('Tab');
  await win.getByTestId('pv-t1-end').uncheck();
  await win.getByTestId('pv-t1').fill('12'); await win.getByTestId('pv-t1').press('Tab');
  await win.getByTestId('pv-move-on').check();
  const bx = +(A[0] + .5).toFixed(3);
  await change('bx', bx);
  await until(() => { const a = scene().assets[1]; return a.t0 === 4 && a.t1 === 12 && Array.isArray(a.to) && Math.abs(a.to[0] - bx) < .01; }, 4000);
  const saved = scene().assets[1];
  step('t0, t1 and position B saved in scene.json (only the fields set)', saved.t0 === 4 && saved.t1 === 12 && Math.abs(saved.to[0] - bx) < .01 && !('pop' in saved) && !('ease' in saved) && !('move' in saved), JSON.stringify(saved));
  const blk = win.getByTestId(`pv-tl-${id}`);
  step('the strip shows the asset block at 4–12 s', (await blk.getAttribute('data-t0')) === '4' && (await blk.getAttribute('data-t1')) === '12' && await win.getByTestId('pv-tl-a1').count() === 1);
  const at = async t => (await probe(t)).find(x => x.id === id);
  const [b2, b42, b8, b115, b13] = [await at(2), await at(4.2), await at(8), await at(11.5), await at(13)];
  step('hidden before t0 and from t1 on', !b2.visible && !b13.visible, `t=2 ${b2.visible}, t=13 ${b13.visible}`);
  step('pop-in: overshoot scale and a jump at t0 + 0.2 s', b42.visible && b42.scale[0] > base * 1.05 && b42.pos[1] > A[1], `scale ${b42.scale[0]} (base ${base}), y ${b42.pos[1]}`);
  step('moves A → B between t0 and t1 (eased)', b8.pos[0] > A[0] + .05 && b8.pos[0] < bx - .05 && Math.abs(b115.pos[0] - bx) < 1e-3, `x: A ${A[0]}, t=8 ${b8.pos[0]}, t=11.5 ${b115.pos[0]}, B ${bx}`);
  await win.getByTestId('pv-pop').selectOption('fade');
  await until(() => scene().assets[1].pop === 'fade', 3000);
  const f42 = await at(4.2);
  step('pop "fade": opacity 0 → 1, scale untouched', Math.abs(f42.opacity - .5) < .02 && Math.abs(f42.scale[0] - base) < 1e-4, `t=4.2 opacity ${f42.opacity}`);
  await win.getByTestId('pv-pop').selectOption('pop');
  await until(() => !('pop' in scene().assets[1]), 3000);
  // the strip: a click on empty strip seeks, a click on a block selects
  const sb = await win.getByTestId('pv-timeline').boundingBox(), dur = +(await win.getByTestId('pv-t').getAttribute('max')) + .01;
  await win.mouse.click(sb.x + sb.width * .25, sb.y + 6);
  const tv = +(await win.getByTestId('pv-t').inputValue());
  step('a click on the strip moves the playhead', Math.abs(tv - dur * .25) < dur * .02, `t ${tv} of ${dur.toFixed(2)} s`);
  await win.getByTestId('pv-tl-a1').click();
  step('a click on a block selects its asset', (await win.getByTestId('pv-asset-a1').getAttribute('class')) === 'on');
  await blk.click();
  await change('t', 7.4);
  step('still the same page after timeline edits', (await pv.getAttribute('data-boot')) === boot);
  await pv.screenshot({ path: path.join(out, '5-timeline.png') });
  await win.getByTestId('pv-timeline').screenshot({ path: path.join(out, '6-strip.png') });
  await win.getByTestId('pv-timing').screenshot({ path: path.join(out, '7-panel.png') });
  await win.getByTestId('pv-remove').click();
  await until(() => scene().assets.length === 1, 5000);
  step('remove an asset', scene().assets.length === 1);
  step('still the same page after inserts and edits', (await pv.getAttribute('data-boot')) === boot);
  result = 'PASS';
} catch (e) {
  if (!steps.length || steps[steps.length - 1].ok) console.error('error:', e.message);
} finally {
  if (original) fs.writeFileSync(SCENE, original); else fs.rmSync(SCENE, { force: true });
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ result, seconds: Math.round((Date.now() - t0) / 1000), steps }, null, 2));
  await app.close().catch(() => {});
  fs.rmSync(userData, { recursive: true, force: true });
  console.log(`e2e preview: ${result} (${Math.round((Date.now() - t0) / 1000)} s); scene.json restored; screenshots in ${out}`);
  process.exit(result === 'PASS' ? 0 : 1);
}
