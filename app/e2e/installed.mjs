// Smoke for the installed app: runs the NSIS installer silently (per user), launches the installed "AnimasiKita Studio.exe" with a
// throwaway profile and no ANIMASIKITA_ROOT, goes through the first-run setup, and checks that the films are read from the repo and that
// the setup is kept in settings.json (a relaunch opens straight into the studio). Then, read-only, that without STUDIO_USER_DATA the
// installed app uses the same settings folder as `npm run dev`, and that the portable exe opens too.
// Run: npm run dist, then npm run e2e:installed. Screenshots and result.json go to e2e/out/installed/.
import { _electron as electron, chromium } from 'playwright-core';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url)), appDir = path.join(here, '..'), out = path.join(here, 'out', 'installed');
const pkg = JSON.parse(fs.readFileSync(path.join(appDir, 'package.json'), 'utf8'));
const dist = path.join(appDir, 'dist');
const setupExe = path.join(dist, `AnimasiKita-Studio-Setup-${pkg.version}-x64.exe`), portableExe = path.join(dist, `AnimasiKita-Studio-${pkg.version}-portable-x64.exe`);
const REPO = path.resolve(appDir, '..');
fs.mkdirSync(out, { recursive: true });
const steps = [], t0 = Date.now();
const step = (name, ok, detail = '') => { steps.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); if (!ok) throw new Error(name); };
const env = (extra = {}) => { const e = { ...process.env, ELEVENLABS_API_KEY: '', STUDIO_NO_KEY: '1', ...extra }; delete e.ANIMASIKITA_ROOT; for (const k of Object.keys(extra)) if (extra[k] === undefined) delete e[k]; return e; };

// where the per-user NSIS install puts the app (electron-builder: %LOCALAPPDATA%\Programs\<folder>\<executableName>.exe)
function installedExe() {
  const base = path.join(process.env.LOCALAPPDATA, 'Programs');
  for (const d of fs.existsSync(base) ? fs.readdirSync(base) : []) {
    const f = path.join(base, d, 'AnimasiKita Studio.exe');
    if (fs.existsSync(f)) return f;
  }
  return null;
}

let result = 'FAIL', app = null;
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-installed-'));
try {
  step('installer and portable built', fs.existsSync(setupExe) && fs.existsSync(portableExe), `${path.basename(setupExe)} · ${path.basename(portableExe)}`);
  const r = spawnSync(setupExe, ['/S'], { stdio: 'ignore', timeout: 300000 });
  const exe = installedExe();
  step('silent install (per user)', r.status === 0 && !!exe, exe || `exit ${r.status}`);

  // 1. first run: a fresh profile, no repo given → the setup screen, with the default repo filled in
  app = await electron.launch({ executablePath: exe, args: [], env: env({ STUDIO_USER_DATA: userData }) });
  let win = await app.firstWindow();
  await win.setViewportSize({ width: 1240, height: 820 }).catch(() => {});
  await win.getByTestId('check-repo').waitFor({ timeout: 30000 });
  const dirVal = await win.getByTestId('setup-dir').inputValue();
  step('first run: setup screen with the default repo', path.resolve(dirVal) === REPO, dirVal);
  const st = await win.evaluate(() => window.studio.setupStatus());
  step('the installed app is packaged and found no repo of its own', st.packaged === true && st.needed === true && !st.root, `packaged=${st.packaged} needed=${st.needed} root=${st.root}`);
  const rows = await win.getByTestId('setup-checks').locator('tr').allInnerTexts();
  console.log('      checks: ' + rows.map(s => s.replace(/\s+/g, ' ')).join(' | '));
  step('checklist shows no key', !rows.join(' ').match(/sk_[a-z0-9]{8,}/i));
  await win.waitForFunction(() => !document.querySelector('[data-testid="setup-save"]')?.disabled, null, { timeout: 30000 });
  await win.screenshot({ path: path.join(out, '1-first-run.png') });
  await win.getByTestId('setup-save').click();

  // 2. the studio: films listed from the repo, through the absolute path in settings.json
  const films = fs.readdirSync(path.join(REPO, 'films'), { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('_') && !d.name.startsWith('.')).map(d => d.name);
  await win.locator('[data-testid^="film-"]').first().waitFor({ timeout: 30000 });
  await win.getByTestId('film-kafekita').waitFor({ timeout: 30000 });
  const listed = (await win.locator('[data-testid^="film-"]').evaluateAll(els => els.map(e => e.dataset.testid.slice(5))));
  step('films are read from the repo', listed.includes('kafekita') && listed.length >= 2, `${listed.length} films: ${listed.slice(0, 6).join(', ')}${listed.length > 6 ? ', …' : ''} (folders in films/: ${films.length})`);
  await win.getByTestId('coverage-badge').first().waitFor({ timeout: 30000 }).catch(() => {});
  await win.screenshot({ path: path.join(out, '2-main-window.png') });
  const saved = JSON.parse(fs.readFileSync(path.join(userData, 'settings.json'), 'utf8'));
  step('settings.json keeps the absolute repoRoot', path.resolve(saved.repoRoot) === REPO && path.isAbsolute(saved.repoRoot), saved.repoRoot);
  step('settings.json holds no key', !/ELEVENLABS|sk_[a-z0-9]{8,}|api_?key/i.test(JSON.stringify(saved)));
  await app.close(); app = null;

  // 3. relaunch with the same profile: no setup, straight into the studio
  app = await electron.launch({ executablePath: exe, args: [], env: env({ STUDIO_USER_DATA: userData }) });
  win = await app.firstWindow();
  await win.getByTestId('film-kafekita').waitFor({ timeout: 30000 });
  step('relaunch: settings kept, no setup screen', !(await win.getByTestId('setup-checks').count()));
  await win.getByTestId('open-settings').click();
  const about = (await win.getByTestId('about-version').innerText()).trim();
  step('Settings → Tentang shows the installed version', about === `v${pkg.version}`, about);
  await win.screenshot({ path: path.join(out, '2b-about.png') });
  await app.close(); app = null;

  // 4. read-only: without STUDIO_USER_DATA the installed app uses the dev app's settings folder (one settings.json, not two)
  app = await electron.launch({ executablePath: exe, args: [], env: env({ STUDIO_USER_DATA: undefined }) });
  win = await app.firstWindow();
  const real = await win.evaluate(() => window.studio.setupStatus());
  const devDir = path.join(process.env.APPDATA, 'animasikita-render-studio');
  step('same settings.json as npm run dev', path.resolve(real.userData) === path.resolve(devDir), real.userData);
  await app.close(); app = null;

  // 5. the portable exe opens. It unpacks itself and starts the app as a child, so Playwright cannot launch it: it is started with a
  // DevTools port (passed through to the app), checked over CDP, then its window is closed (the app quits, the wrapper cleans up)
  const pUser = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-portable-')), PORT = 9339;
  const child = spawn(portableExe, [`--remote-debugging-port=${PORT}`], { env: env({ STUDIO_USER_DATA: pUser }), stdio: 'ignore' });
  let browser = null;
  try {
    for (let i = 0; i < 90 && !browser; i++) { browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`).catch(() => null); if (!browser) await new Promise(r => setTimeout(r, 1000)); }
    if (!browser) throw new Error('no DevTools port after 90 s');
    let page = null;
    for (let i = 0; i < 30 && !page; i++) { page = browser.contexts().flatMap(c => c.pages()).find(p => p.url().endsWith('index.html')) || null; if (!page) await new Promise(r => setTimeout(r, 1000)); }
    await page.getByTestId('check-repo').waitFor({ timeout: 30000 });
    await page.screenshot({ path: path.join(out, '3-portable-first-run.png') });
    step('portable exe opens (first-run setup)', true, path.basename(portableExe));
    await page.evaluate(() => window.close()).catch(() => {});
    await new Promise(r => { child.once('exit', r); setTimeout(r, 20000); });
    step('portable exe quits when its window closes', child.exitCode !== null, `exit ${child.exitCode}`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (child.exitCode === null) spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    fs.rmSync(pUser, { recursive: true, force: true });
  }

  result = 'PASS';
} catch (e) {
  if (!steps.length || steps[steps.length - 1].ok) console.error('error:', e.message);
} finally {
  if (app) await app.close().catch(() => {});
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ result, seconds: Math.round((Date.now() - t0) / 1000), steps }, null, 2));
  fs.rmSync(userData, { recursive: true, force: true });
  console.log(`e2e installed: ${result} (${Math.round((Date.now() - t0) / 1000)} s); screenshots in ${out}`);
  process.exit(result === 'PASS' ? 0 : 1);
}
