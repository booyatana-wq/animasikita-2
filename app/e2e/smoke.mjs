// E2E smoke: the built app opens, kafekita is listed, and "Run build" with VOICE_ONLY finishes from the voice cache.
// Run: npm run e2e   (builds the window first). Spends no ElevenLabs credits: STUDIO_NO_KEY=1 keeps the key away from the build,
// so a line missing from the cache fails the build instead of calling the API. Screenshots and result.json go to e2e/out/.
import { _electron as electron } from 'playwright-core';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url)), appDir = path.join(here, '..'), out = path.join(here, 'out');
const FILM = process.env.E2E_FILM || 'kafekita';
fs.mkdirSync(out, { recursive: true });
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-e2e-'));
const steps = [], t0 = Date.now();
const step = (name, ok, detail = '') => { steps.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); if (!ok) throw new Error(name); };

const app = await electron.launch({
  executablePath: createRequire(import.meta.url)('electron'),
  args: [appDir],
  env: { ...process.env, STUDIO_USER_DATA: userData, STUDIO_NO_KEY: '1', ELEVENLABS_API_KEY: '' },
});
let result = 'FAIL';
try {
  const win = await app.firstWindow();
  await win.setViewportSize({ width: 1240, height: 820 }).catch(() => {});
  step('app opens', (await win.title()).includes('Render Studio'), await win.title());

  // a fresh profile has no settings.json: the first-run setup comes first; the dev app suggests the repo it sits in
  await win.getByTestId('check-repo').waitFor({ timeout: 30000 });
  await win.waitForFunction(() => !document.querySelector('[data-testid="setup-save"]')?.disabled, null, { timeout: 30000 });
  step('first run: setup screen, repo found', true, (await win.getByTestId('check-repo').innerText()).replace(/\s+/g, ' '));
  await win.getByTestId('setup-save').click();

  const item = win.getByTestId(`film-${FILM}`);
  await item.waitFor({ timeout: 30000 });
  const saved = JSON.parse(fs.readFileSync(path.join(userData, 'settings.json'), 'utf8'));
  step('setup saved repoRoot in settings.json', path.resolve(saved.repoRoot) === path.resolve(appDir, '..'), saved.repoRoot);
  step(`${FILM} is listed`, await item.isVisible(), (await item.innerText()).replace(/\s+/g, ' '));
  await win.getByTestId('coverage-badge').first().waitFor({ timeout: 30000 });
  await win.screenshot({ path: path.join(out, '1-main.png') });

  // the newest film is selected first and its report may still be loading: wait for the report of FILM itself, with its own MP4
  const mp4 = ((await item.innerText()).match(/▶\s*(\S+\.mp4)/) || [])[1];
  await item.click();
  const report = win.locator(`[data-testid="report"][data-film="${FILM}"]`);
  await report.getByTestId('probe').waitFor({ timeout: 60000 });              // the report: ffprobe + loudness of the last MP4
  const repText = (await report.innerText()).replace(/\s+/g, ' ');
  step(`detail shows the report of ${FILM}`, !!mp4 && repText.includes(mp4) && (await win.locator('[data-testid="report"]').count()) === 1, repText);
  await win.screenshot({ path: path.join(out, '2-detail.png') });

  await win.getByTestId('voice-elevenlabs').click();
  await win.getByTestId('t-vo').check();
  await win.getByTestId('run').click();
  step('run button disabled while running', await win.getByTestId('run').isDisabled());
  await win.screenshot({ path: path.join(out, '3-running.png') });

  const exit = win.getByTestId('exit-code');
  await exit.waitFor({ timeout: 10 * 60_000 });
  const exitText = await exit.innerText(), log = await win.getByTestId('log').innerText();
  await win.getByTestId('probe').waitFor({ timeout: 60000 });
  await win.screenshot({ path: path.join(out, '4-after-build.png') });
  fs.writeFileSync(path.join(out, 'build.log'), log);
  const sent = (log.match(/(\d+) characters sent to ElevenLabs/) || [])[1];
  step('build exits 0', /^exit 0\b/.test(exitText), exitText);
  step('voice from cache: 0 characters sent', sent === '0', `${sent} characters sent`);
  step('VOICE_ONLY stopped after the timeline', log.includes('VOICE_ONLY=1: voice, check and timeline done'));
  step('coverage badge after the build', /PASS|WARN|FAIL/.test(await win.getByTestId('coverage-badge').last().innerText()), await win.getByTestId('coverage-badge').last().innerText());
  step('no key in the log', !/sk_[A-Za-z0-9]{10,}/.test(log) && !log.includes('xi-api-key'));
  result = 'PASS';
} catch (e) {
  console.log(`error: ${e.message}`);
} finally {
  await app.close().catch(() => {});
  fs.rmSync(userData, { recursive: true, force: true });
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ result, seconds: Math.round((Date.now() - t0) / 1000), steps }, null, 1));
  console.log(`e2e smoke: ${result} (${Math.round((Date.now() - t0) / 1000)} s); screenshots in ${out}`);
  process.exit(result === 'PASS' ? 0 : 1);
}
