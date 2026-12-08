// E2E for the New Film wizard with a stub agent (e2e/fake-claude.mjs): no Claude, no ElevenLabs, no credits.
// A throwaway library root (styles + the coverage checker) and a throwaway profile; the fake CLI writes a tiny film there.
// Checks: style list (personal first, KafeKita Flat default), Create disabled while the agent runs, the live log, a clean agent
// environment, the Model dropdown (Sonnet by default, the choice saved in settings.json and passed as --model, also on resume),
// a first run stopped by the Pro usage limit and continued with "Lanjutkan agent" (same session), the film appearing in
// the list, Run build passing SUBF from the Draft preset, and the coverage badge.
// Run: npm run e2e:wizard   Screenshots, logs and result.json go to e2e/out/wizard/.
import { _electron as electron } from 'playwright-core';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url)), appDir = path.join(here, '..'), lib = path.join(appDir, '..'), out = path.join(here, 'out', 'wizard');
fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-wiz-e2e-')), root = path.join(tmp, 'lib'), userData = path.join(tmp, 'profile');
// the throwaway library: every style's metadata, KafeKita Flat with its engine, the coverage checker
for (const d of fs.readdirSync(path.join(lib, 'styles'), { withFileTypes: true })) {
  if (!d.isDirectory()) continue;
  for (const f of ['style.json', 'my-style.json']) { const p = path.join(lib, 'styles', d.name, f); if (fs.existsSync(p)) { fs.mkdirSync(path.join(root, 'styles', d.name), { recursive: true }); fs.copyFileSync(p, path.join(root, 'styles', d.name, f)); } }
}
fs.cpSync(path.join(lib, 'styles', 'kafekita-flat', 'engine'), path.join(root, 'styles', 'kafekita-flat', 'engine'), { recursive: true });
fs.mkdirSync(path.join(root, 'tools'), { recursive: true }); for (const t of ['narration_coverage.py', 'script_lint.mjs']) fs.copyFileSync(path.join(lib, 'tools', t), path.join(root, 'tools', t));
fs.mkdirSync(path.join(root, 'films'), { recursive: true });
fs.mkdirSync(userData, { recursive: true });
fs.writeFileSync(path.join(userData, 'settings.json'), JSON.stringify({ cliPath: path.join(here, 'fake-claude.mjs'), agentTimeoutMin: 5 }));

const steps = [], t0 = Date.now();
const step = (name, ok, detail = '') => { steps.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); if (!ok) throw new Error(name); };
const app = await electron.launch({
  executablePath: createRequire(import.meta.url)('electron'), args: [appDir],
  env: { ...process.env, ANIMASIKITA_ROOT: root, STUDIO_USER_DATA: userData, STUDIO_NO_KEY: '1', ELEVENLABS_API_KEY: '', ANTHROPIC_API_KEY: 'sk-ant-e2e-must-not-reach-the-agent' },
});
let result = 'FAIL';
const TITLE = 'Simpan Biji Kopi', SLUG = 'simpan-biji-kopi';
try {
  const win = await app.firstWindow();
  await win.setViewportSize({ width: 1240, height: 860 }).catch(() => {});
  step('app opens', (await win.title()).includes('Render Studio'));
  await win.getByTestId('top-auth').filter({ hasText: 'siap' }).waitFor({ timeout: 20000 });
  step('agent login badge (boolean): ready', true, await win.getByTestId('top-auth').innerText());

  await win.getByTestId('open-settings').click();
  await win.getByTestId('auth-status').filter({ hasText: 'ya' }).waitFor({ timeout: 20000 });
  step('settings: CLI path and login status', (await win.getByTestId('cli-path').inputValue()).endsWith('fake-claude.mjs'), await win.getByTestId('auth-status').innerText());
  await win.screenshot({ path: path.join(out, '1-settings.png') });
  await win.getByText('Tutup').click();

  await win.getByTestId('new-film').click();
  const sel = win.getByTestId('w-style');
  await sel.locator('option').first().waitFor({ state: 'attached', timeout: 20000 });
  const groups = await sel.locator('optgroup').evaluateAll(g => g.map(x => [x.label, x.children.length]));
  step('styles: "Style saya" first, then the library', groups[0][0] === 'Style saya' && groups[1][0] === 'Library' && groups[1][1] > 50, JSON.stringify(groups));
  step('default style is KafeKita Flat', (await sel.inputValue()) === 'kafekita-flat');
  const genre = win.getByTestId('w-genre');
  const gOpts = await genre.locator('option').allInnerTexts();
  step('TUJUAN after GAYA: Marketing & Promosi (default for KafeKita Flat), Edukasi & Fakta, Storytelling & Hiburan', (await genre.inputValue()) === 'marketing' && gOpts.join('|') === 'Marketing & Promosi|Edukasi & Fakta|Storytelling & Hiburan', gOpts.join(' | '));
  step('marketing: Produk and CTA fields shown', await win.getByTestId('w-product').isVisible() && await win.getByTestId('w-cta').isVisible());
  await sel.selectOption('doodle-cerita');
  step('Doodle Cerita → Edukasi & Fakta', (await genre.inputValue()) === 'edukasi');
  step('edukasi: no Produk / CTA fields', !(await win.getByTestId('w-marketing').count()));
  await genre.selectOption('cerita');
  const savedG = async (slug, g) => { for (let i = 0; i < 40; i++) { try { const j = JSON.parse(fs.readFileSync(path.join(userData, 'settings.json'), 'utf8')); if (j.genreByStyle?.[slug] === g) return j; } catch { /* not yet */ } await new Promise(r => setTimeout(r, 100)); } return null; };
  step('the choice per style is saved in settings.json', !!(await savedG('doodle-cerita', 'cerita')));
  await sel.selectOption('kafekita-flat');
  step('back to KafeKita Flat → Marketing & Promosi', (await genre.inputValue()) === 'marketing');
  await sel.selectOption('doodle-cerita');
  step('Doodle Cerita again → the saved Storytelling & Hiburan', (await genre.inputValue()) === 'cerita');
  await sel.selectOption('kafekita-flat');
  await win.getByTestId('w-title').fill(TITLE);
  await win.getByTestId('w-topic').fill('Cara menyimpan biji kopi di rumah supaya tetap segar: wadah kedap udara, jauh dari panas dan cahaya, beli secukupnya untuk dua sampai empat minggu. LIMIT-TEST');
  await win.getByTestId('w-dur').selectOption('30');
  await win.getByTestId('w-preset-draft').click();
  const models = await win.getByTestId('w-model').locator('option').allInnerTexts();
  step('Model dropdown: Sonnet (default), Haiku, Opus', (await win.getByTestId('w-model').inputValue()) === 'claude-sonnet-5-5' && models.join('|') === 'Sonnet (hemat, direkomendasikan)|Haiku (sangat hemat)|Opus (kuat, untuk look baru)', models.join(' | '));
  await win.getByTestId('w-model').selectOption('claude-haiku-5-5');
  const savedModel = async () => { for (let i = 0; i < 40; i++) { try { const j = JSON.parse(fs.readFileSync(path.join(userData, 'settings.json'), 'utf8')); if (j.agentModel === 'claude-haiku-5-5') return j; } catch { /* not yet */ } await new Promise(r => setTimeout(r, 100)); } return null; };
  const saved = await savedModel();
  step('the choice is saved in settings.json (other settings kept)', !!saved && saved.cliPath.endsWith('fake-claude.mjs') && saved.agentTimeoutMin === 5, saved ? `agentModel=${saved.agentModel}` : 'not saved');
  await win.getByText(`films/${SLUG}/ · feat/film-${SLUG}`).waitFor({ timeout: 10000 });
  await win.screenshot({ path: path.join(out, '2-wizard-form.png') });

  await win.getByTestId('w-genre').selectOption('cerita');            // a non-default genre, so the brief proves the form's value travels
  await win.getByTestId('w-create').click();
  await win.getByTestId('w-stop').waitFor({ timeout: 10000 });
  step('Create disabled while the agent runs', await win.getByTestId('w-create').isDisabled());
  await win.getByTestId('agent-log').filter({ hasText: 'Menulis treatment' }).waitFor({ timeout: 20000 });
  step('agent log streams live (before the agent exits)', !(await win.getByTestId('w-exit').count()));
  await win.screenshot({ path: path.join(out, '3-wizard-live-log.png') });

  await win.getByTestId('w-resume').waitFor({ timeout: 60000 });
  step('a run stopped by the usage limit offers "Lanjutkan agent"', (await win.getByTestId('w-limit').isVisible()) && /agent exit 1/.test(await win.getByTestId('w-exit').innerText()), await win.getByTestId('w-exit').innerText());
  await win.screenshot({ path: path.join(out, '3b-wizard-limit.png') });
  await win.getByTestId('w-resume').click();
  await win.getByTestId('agent-log').filter({ hasText: 'Lanjutan sesi' }).waitFor({ timeout: 20000 });
  step('resume continues the same session (log kept)', (await win.getByTestId('agent-log').innerText()).includes('Brief diterima'));
  await win.getByTestId('w-exit').waitFor({ timeout: 60000 });
  const exitText = await win.getByTestId('w-exit').innerText(), alog = await win.getByTestId('agent-log').innerText();
  fs.writeFileSync(path.join(out, 'agent.log'), alog);
  await win.screenshot({ path: path.join(out, '4-wizard-done.png') });
  step('agent exits 0 and the film exists', /agent exit 0/.test(exitText) && exitText.includes(`films/${SLUG}/ ada`), exitText);
  step('agent env: no Anthropic API key, no ElevenLabs key', alog.includes('env-check: clean'));
  const runs = fs.readFileSync(path.join(root, '.fake-args.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(r => r.slug === SLUG);
  const modelOf = r => r.args[r.args.indexOf('--model') + 1];
  fs.writeFileSync(path.join(out, 'cli-args.json'), JSON.stringify(runs, null, 1));
  step('--model claude-haiku-5-5 passed to claude -p, on the first run and on resume', runs.length === 2 && runs.every(r => modelOf(r) === 'claude-haiku-5-5') && runs[1].resumed && runs[1].args.includes('--resume'), runs.map(r => `${r.resumed ? 'resume' : 'run'}: --model ${modelOf(r)}`).join(', '));
  step('the live log names the model', alog.includes('model claude-haiku-5-5'));
  step('the film appears in the list', await win.getByTestId(`film-${SLUG}`).isVisible());
  const brief = fs.readFileSync(path.join(root, 'films', SLUG, 'brief.txt'), 'utf8');
  fs.writeFileSync(path.join(out, 'brief.txt'), brief);
  step('brief: topic, 30 s, KafeKita Flat, T1, engine, anti-abstract, branch, no push', ['Cara menyimpan biji kopi', 'Duration: 30.0 s', 'KafeKita Flat', 'tier T1', 'styles/kafekita-flat/engine/', 'anti-abstract', `feat/film-${SLUG}`, 'Never push', 'SUBF=4'].every(s => brief.includes(s)));
  step('brief: the TUJUAN chosen in the form (Storytelling & Hiburan) with its script rubric, FACTS.md and the "Baris → fungsi" self-check before the voice', ['Content purpose (TUJUAN KONTEN): Storytelling & Hiburan', '## Script rubric: Storytelling & Hiburan', 'twist or a resolution', 'FACTS.md with its source', 'Baris → fungsi', 'only after that table', 'replaces none'].every(s => brief.includes(s)));
  const beats = JSON.parse(fs.readFileSync(path.join(root, 'films', SLUG, 'beats.json'), 'utf8'));
  step('brief level 2: Render Studio wrote beats.json (Storytelling, 30 s: hook, setup, conflict, twist, resolution, ending)', beats.genre === 'cerita' && beats.dur === 30 && beats.beats.map(b => b.id).join(',') === 'hook,setup,conflict,twist,resolution,ending', beats.beats.map(b => `${b.id} ${b.t.join('–')}`).join(', '));
  step('brief level 2: the brief carries the beat sheet, "beat" tags and the lint gate', ['## Beat sheet (brief level 2)', `films/${SLUG}/beats.json`, '- twist (beat,', 'emotion kaget', '"beat"', `node tools/script_lint.mjs films/${SLUG}`].every(x => brief.includes(x)));

  await win.getByTestId('w-open-film').click();
  await win.getByTestId('run').waitFor({ timeout: 10000 });
  step('detail opens with the wizard preset (Draft)', (await win.getByTestId('preset-draft').getAttribute('class')) === 'on');
  await win.getByTestId('run').click();
  await win.getByTestId('exit-code').waitFor({ timeout: 120000 });
  const blog = await win.getByTestId('log').innerText();
  fs.writeFileSync(path.join(out, 'build.log'), blog);
  step('build exits 0', /^exit 0\b/.test(await win.getByTestId('exit-code').innerText()));
  step('Run build passes SUBF=4 from the Draft preset', blog.includes('stub build SUBF=4 TTS=elevenlabs key=\n') || /stub build SUBF=4 TTS=elevenlabs key=\s*$/m.test(blog), (blog.match(/stub build .*/) || [''])[0]);
  const badge = win.getByTestId('report').getByTestId('coverage-badge');
  await badge.filter({ hasText: 'PASS' }).waitFor({ timeout: 30000 });
  step('coverage badge after the build', true, await badge.innerText());
  await win.getByTestId('probe').waitFor({ timeout: 30000 });
  await win.screenshot({ path: path.join(out, '5-film-after-build.png') });
  step('no key in any log', ![alog, blog].some(l => /sk-ant-|sk_[A-Za-z0-9]{10,}/.test(l)));

  // brief level 2: the script lint gates the build
  const sb = win.getByTestId('report').getByTestId('script-badge');
  step('no lines.json yet: the report says so', /tanpa lines\.json/.test(await sb.innerText()), await sb.innerText());
  fs.writeFileSync(path.join(root, 'films', SLUG, 'lines.json'), JSON.stringify([{ id: 'v1', beat: 'hook', text: 'Tahukah kamu, Rani ingin kopinya tetap segar.' }, { id: 'v2', beat: 'ending', text: 'Simpan dua sampai empat minggu, semoga bermanfaat.' }]));
  await win.getByTestId('run').click();
  await win.getByTestId('log').filter({ hasText: 'SCRIPT FAIL' }).waitFor({ timeout: 15000 });
  const gate = await win.getByTestId('log').innerText();
  step('SCRIPT_STRICT on: a failing script does not build (beats missing, filler)', /build tidak dijalankan/.test(gate) && /beats: beat tanpa baris: setup, conflict, twist, resolution/.test(gate) && /filler: kalimat pengisi/.test(gate) && !(await win.getByTestId('stop').count()), gate.slice(0, 200));
  await win.getByTestId('t-script').uncheck();
  await win.getByTestId('run').click();
  await win.getByTestId('exit-code').waitFor({ timeout: 120000 });
  const blog2 = await win.getByTestId('log').innerText();
  step('SCRIPT_STRICT off: reported in the log, the build runs (SCRIPT_STRICT=0 reaches build.sh)', blog2.includes('[studio] script lint: FAIL (SCRIPT_STRICT=0') && blog2.includes('SCRIPT_STRICT=0') && /^exit 0\b/.test(await win.getByTestId('exit-code').innerText()));
  await win.getByTestId('script-filler').waitFor({ timeout: 30000 });
  step('the report shows each check (beats FAIL, filler FAIL)', (await win.getByTestId('script-beats').innerText()) === 'beats FAIL' && (await win.getByTestId('script-filler').innerText()) === 'filler FAIL', await win.getByTestId('script-report').innerText());
  await win.screenshot({ path: path.join(out, '6-script-lint.png') });
  await win.getByTestId('t-script').check();
  result = 'PASS';
} catch (e) {
  console.log(`error: ${e.message}`);
} finally {
  await app.close().catch(() => {});
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ result, seconds: Math.round((Date.now() - t0) / 1000), steps }, null, 1));
  console.log(`e2e wizard (stub agent): ${result} (${Math.round((Date.now() - t0) / 1000)} s); screenshots in ${out}`);
  process.exit(result === 'PASS' ? 0 : 1);
}
