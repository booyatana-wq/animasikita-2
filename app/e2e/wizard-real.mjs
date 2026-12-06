// The wizard end to end for real: the real library, the real Claude Code CLI (Pro subscription) and ElevenLabs. SPENDS Pro quota and
// ElevenLabs credits: run it only with the owner's approval of the topic.
//   E2E_TITLE="..." E2E_TOPIC="..." [E2E_DUR=30] [E2E_STYLE=kafekita-flat] [E2E_PRESET=final] [E2E_TIMEOUT_MIN=240] node e2e/wizard-real.mjs
// A throwaway profile holds the settings (the CLI path is detected or taken from E2E_CLI). Screenshots, logs and result.json go to
// e2e/out/real/. The film stays in films/<slug>/ and its source on the branch feat/film-<slug> (made by the agent; never pushed).
import { _electron as electron } from 'playwright-core';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { findClaude } = require('../electron/lib/agent.cjs');

const here = path.dirname(fileURLToPath(import.meta.url)), appDir = path.join(here, '..'), out = path.join(here, 'out', 'real');
const E = process.env, TITLE = E.E2E_TITLE, TOPIC = E.E2E_TOPIC, DUR = E.E2E_DUR || '30', STYLE = E.E2E_STYLE || 'kafekita-flat', PRESET = E.E2E_PRESET || 'final';
const TMIN = Number(E.E2E_TIMEOUT_MIN || 240), CLI = E.E2E_CLI || findClaude();
// resume mode: E2E_RESUME_SLUG + E2E_RESUME_SESSION continue a run that stopped (e.g. at the Pro usage limit) through "Lanjutkan agent"
const RSLUG = E.E2E_RESUME_SLUG, RSESS = E.E2E_RESUME_SESSION;
if (!(RSLUG && RSESS) && (!TITLE || !TOPIC) || !CLI) { console.error('set E2E_TITLE and E2E_TOPIC (and E2E_CLI if the CLI is not found)'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-real-'));
fs.writeFileSync(path.join(userData, 'settings.json'), JSON.stringify({ cliPath: CLI, agentTimeoutMin: TMIN, defaultStyle: STYLE, defaultPreset: PRESET }));
if (RSLUG) { fs.writeFileSync(path.join(userData, 'agent-sessions.json'), JSON.stringify({ [RSLUG]: { id: RSESS, done: false, at: Date.now() } })); fs.writeFileSync(path.join(userData, 'presets.json'), JSON.stringify({ [RSLUG]: PRESET })); }
const steps = [], t0 = Date.now();
const step = (name, ok, detail = '') => { steps.push({ name, ok, detail, at: Math.round((Date.now() - t0) / 1000) }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); if (!ok) throw new Error(name); };
const env = { ...E, STUDIO_USER_DATA: userData }; delete env.ANTHROPIC_API_KEY; delete env.STUDIO_NO_KEY;
const app = await electron.launch({ executablePath: require('electron'), args: [appDir], env });
let result = 'FAIL', info = {};
try {
  const win = await app.firstWindow();
  await win.setViewportSize({ width: 1240, height: 860 }).catch(() => {});
  await win.getByTestId('top-auth').filter({ hasText: 'siap' }).waitFor({ timeout: 30000 });
  step('Pro login ready (boolean)', true);
  await win.getByTestId('new-film').click();
  await win.getByTestId('w-style').locator('option').first().waitFor({ state: 'attached', timeout: 20000 });
  if (RSLUG) {
    info.slug = RSLUG; info.resumed = RSESS;
    await win.getByTestId(`w-pending-${RSLUG}`).waitFor({ timeout: 20000 });
    await win.screenshot({ path: path.join(out, '1-wizard-pending.png') });
    await win.getByTestId(`w-pending-${RSLUG}`).click();
  } else {
  await win.getByTestId('w-title').fill(TITLE); await win.getByTestId('w-topic').fill(TOPIC);
  await win.getByTestId('w-dur').selectOption(DUR); await win.getByTestId('w-style').selectOption(STYLE); await win.getByTestId(`w-preset-${PRESET}`).click();
  const slugText = await win.getByText(/^films\/.+\/ · feat\/film-/).innerText();
  info.slug = slugText.match(/^films\/([^/]+)\//)[1];
  await win.screenshot({ path: path.join(out, '1-wizard-form.png') });
  await win.getByTestId('w-create').click();
  }
  await win.getByTestId('w-stop').waitFor({ timeout: 20000 });
  step('agent started; Create disabled', await win.getByTestId('w-create').isDisabled(), info.slug);
  await win.waitForTimeout(150_000);
  await win.screenshot({ path: path.join(out, '2-wizard-live-log.png') });
  fs.writeFileSync(path.join(out, 'agent-live.log'), await win.getByTestId('agent-log').innerText());
  // wait for the agent; if someone switched the window to a film meanwhile, reopen the wizard (its log and exit live in the app)
  const until = Date.now() + (TMIN + 5) * 60_000;
  while (!(await win.getByTestId('w-exit').count())) {
    if (Date.now() > until) throw new Error('agent did not finish in time');
    if ((await win.getByTestId('new-film').innerText()) === 'New Film') await win.getByTestId('new-film').click();
    await win.waitForTimeout(15_000);
  }
  const exitText = await win.getByTestId('w-exit').innerText(), alog = await win.getByTestId('agent-log').innerText();
  fs.writeFileSync(path.join(out, 'agent.log'), alog);
  await win.screenshot({ path: path.join(out, '3-wizard-done.png') });
  info.agentResult = (alog.match(/STUDIO_RESULT:\s*(\{.*\})/) || [])[1] || null;
  step('agent exits 0 and the film exists', /agent exit 0/.test(exitText) && exitText.includes('ada'), exitText);
  await win.getByTestId('w-open-film').click();
  await win.getByTestId('run').waitFor({ timeout: 20000 });
  step(`detail opens with the ${PRESET} preset`, (await win.getByTestId(`preset-${PRESET}`).getAttribute('class')) === 'on');
  await win.getByTestId('voice-elevenlabs').click();
  await win.getByTestId('run').click();
  await win.getByTestId('exit-code').waitFor({ timeout: 120 * 60_000 });
  const blog = await win.getByTestId('log').innerText();
  fs.writeFileSync(path.join(out, 'build.log'), blog);
  const exitB = await win.getByTestId('exit-code').innerText();
  info.buildExit = exitB; info.subf = (blog.match(/SUBF=(\d+)/) || [])[1]; info.elChars = (blog.match(/(\d+) characters sent to ElevenLabs/) || [])[1];
  await win.getByTestId('probe').waitFor({ timeout: 120000 }).catch(() => {});
  await win.screenshot({ path: path.join(out, '4-film-after-build.png') });
  step('build exits 0', /^exit 0\b/.test(exitB), exitB);
  const badge = await win.getByTestId('report').getByTestId('coverage-badge').innerText(); info.coverage = badge;
  step('coverage badge PASS', /PASS/.test(badge), badge);
  step('no key in the logs', ![alog, blog].some(l => /sk_[A-Za-z0-9]{10,}|sk-ant-/.test(l)));
  result = 'PASS';
} catch (e) { console.log(`error: ${e.message}`); }
finally {
  await app.close().catch(() => {});
  fs.rmSync(userData, { recursive: true, force: true });
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ result, seconds: Math.round((Date.now() - t0) / 1000), info, steps }, null, 1));
  console.log(`e2e wizard (real): ${result} (${Math.round((Date.now() - t0) / 60000)} min)`, JSON.stringify(info));
  process.exit(result === 'PASS' ? 0 : 1);
}
