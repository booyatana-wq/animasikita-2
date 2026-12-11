// E2E for the New Film wizard with a stub agent (e2e/fake-claude.mjs): no Claude, no ElevenLabs, no credits.
// A throwaway library root (styles + the coverage checker) and a throwaway profile; the fake CLI writes a tiny film there.
// Checks: style list (personal first, KafeKita Flat default), Create disabled while the agent runs, the live log, a clean agent
// environment, the Model dropdown (Sonnet by default, the choice saved in settings.json and passed as --model, also on resume),
// a first run stopped by the Pro usage limit and continued with "Lanjutkan agent" (same session), the film appearing in
// the list, Run build passing SUBF from the Draft preset, and the coverage badge. Then a Bagaimana Jika film: the genre offered from a
// what-if title, its fields, beats.json, the brief with the golden example, the agent without web research (curl and wget blocked),
// and the lint on its script: the golden example passes and builds; the first what-if film's script (46cfb5f) fails and does not build.
// Run: npm run e2e:wizard   Screenshots, logs and result.json go to e2e/out/wizard/.
import { _electron as electron } from 'playwright-core';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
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
// the genre rules the lint reads (kinds of what-if scenario, the default CTA) and the example hooks it compares against
fs.mkdirSync(path.join(root, 'app', 'electron', 'lib'), { recursive: true }); for (const m of ['genre.cjs', 'gaya.cjs', 'beats.cjs', 'hook.cjs', 'domain.cjs']) fs.copyFileSync(path.join(lib, 'app', 'electron', 'lib', m), path.join(root, 'app', 'electron', 'lib', m));
fs.mkdirSync(path.join(root, 'docs', 'genre-bagaimana-jika'), { recursive: true }); fs.copyFileSync(path.join(lib, 'docs', 'genre-bagaimana-jika', 'hooks.json'), path.join(root, 'docs', 'genre-bagaimana-jika', 'hooks.json'));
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
  step('a new film: 60 s, delivery "Ngobrol" (conversational), voice Genesius at speed 1', (await win.getByTestId('w-dur').inputValue()) === '60' && (await win.getByTestId('w-delivery').inputValue()) === 'conversational'
    && (await win.getByTestId('w-voice').inputValue()) === '2lcxSPWqG78QhJnKPyMX' && (await win.getByTestId('w-speed').inputValue()) === '1', await win.getByTestId('w-delivery-hint').innerText());
  await win.getByTestId('w-delivery').selectOption('narator');
  step('the narrator (the old style) brings back Genesius at 1.1, stability .5', (await win.getByTestId('w-voice').inputValue()) === '2lcxSPWqG78QhJnKPyMX' && (await win.getByTestId('w-speed').inputValue()) === '1.1' && /stability 0\.5 · style 0 /.test(await win.getByTestId('w-delivery-hint').innerText()), await win.getByTestId('w-delivery-hint').innerText());
  await win.getByTestId('w-delivery').selectOption('conversational');
  step('default style is KafeKita Flat', (await sel.inputValue()) === 'kafekita-flat');
  const genre = win.getByTestId('w-genre');
  const gOpts = await genre.locator('option').allInnerTexts();
  step('TUJUAN after GAYA: Marketing & Promosi (default for KafeKita Flat), Edukasi & Fakta, Storytelling & Hiburan, Bagaimana Jika', (await genre.inputValue()) === 'marketing' && gOpts.join('|') === 'Marketing & Promosi|Edukasi & Fakta|Storytelling & Hiburan|Bagaimana Jika', gOpts.join(' | '));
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
  const vj = JSON.parse(fs.readFileSync(path.join(root, 'films', SLUG, 'voice.json'), 'utf8'));
  step('the film carries its own voice settings (voice.json) and the chat style (beats.json "gaya")', vj.delivery === 'conversational' && vj.stability === .35 && vj.similarity_boost === .75 && vj.style === .4 && vj.use_speaker_boost === true && vj.speed === 1 && beats.gaya === 'ngobrol', JSON.stringify(vj));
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

  // —— Bagaimana Jika ——
  const WTITLE = 'Bagaimana jika satu dolar jadi dua puluh ribu rupiah';
  await win.getByTestId('new-film').click();
  await win.getByTestId('w-style').selectOption('doodle-cerita');
  await win.getByTestId('w-title').fill(WTITLE);
  await win.getByTestId('w-genre-suggest').waitFor({ timeout: 5000 });
  step('a what-if title offers the Bagaimana Jika genre', (await win.getByTestId('w-genre').inputValue()) !== 'bagaimana-jika', await win.getByTestId('w-genre-suggest').innerText());
  await win.getByTestId('w-genre-suggest-use').click();
  const wOpts = await win.getByTestId('w-genre').locator('option').allInnerTexts();
  step('TUJUAN has a fourth option, Bagaimana Jika, now chosen; its hint; the suggestion is gone',
    wOpts.join('|') === 'Marketing & Promosi|Edukasi & Fakta|Storytelling & Hiburan|Bagaimana Jika' && (await win.getByTestId('w-genre').inputValue()) === 'bagaimana-jika'
    && /ajakan "Bayangin kamu …" ≤ 5 dtk/.test(await win.getByTestId('w-genre-hint').innerText()) && !(await win.getByTestId('w-genre-suggest').count()), wOpts.join(' | '));
  step('optional fields Karakter, Objek personal, Twist; web research off by default; no marketing fields',
    await win.getByTestId('w-character').isVisible() && await win.getByTestId('w-object').isVisible() && await win.getByTestId('w-twist').isVisible()
    && !(await win.getByTestId('w-research').isChecked()) && !(await win.getByTestId('w-product').count()));
  // the kind of scenario, suggested from the title (and following it while the owner has not picked one)
  const SC = win.getByTestId('w-scenario');
  const scOpts = await SC.locator('option').allInnerTexts();
  step('Jenis skenario: five kinds; the dollar title suggests KEJUTAN', scOpts.join('|') === 'KEJUTAN|KEMAMPUAN|SEJARAH_ALTERNATIF|SKALA|HILANG_ADA' && (await SC.inputValue()) === 'KEJUTAN'
    && /disarankan dari judul/.test(await win.getByTestId('w-scenario-hint').innerText()), `${scOpts.join(' | ')} → ${await SC.inputValue()}`);
  await win.getByTestId('w-title').fill('Bagaimana jika dinosaurus masih hidup');
  await win.waitForFunction(() => document.querySelector('[data-testid="w-scenario"]').value === 'SEJARAH_ALTERNATIF', null, { timeout: 5000 }).catch(() => {});
  step('"masih hidup" in the title suggests SEJARAH_ALTERNATIF, with its framing rule', (await SC.inputValue()) === 'SEJARAH_ALTERNATIF' && /dilarang frasa lompat waktu/.test(await win.getByTestId('w-scenario-hint').innerText()), await win.getByTestId('w-scenario-hint').innerText());
  await win.getByTestId('w-title').fill(WTITLE);
  await win.waitForFunction(() => document.querySelector('[data-testid="w-scenario"]').value === 'KEJUTAN', null, { timeout: 5000 }).catch(() => {});
  step('CTA (the default sentence as placeholder) and Nama channel fields',
    (await win.getByTestId('w-whatif-cta').getAttribute('placeholder')) === 'Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe.' && await win.getByTestId('w-channel').isVisible() && (await SC.inputValue()) === 'KEJUTAN');
  await win.getByTestId('w-channel').fill('AnimasiKita');
  await win.getByTestId('w-topic').fill('Kamu bangun dan kurs melonjak: apa yang terasa di HP-mu, di warung, dan siapa yang justru untung.');
  await win.getByTestId('w-dur').selectOption('60');
  // Karakter: empty by default, so the viewer is the protagonist; the hint (and the tooltip) says so
  const CTIP = 'Kosongkan agar penonton jadi tokoh utama. Isi hanya kalau butuh karakter pendukung.';
  step('Karakter: empty by default, with the tooltip "Kosongkan agar penonton jadi tokoh utama …" (title and hint)',
    (await win.getByTestId('w-character').inputValue()) === '' && (await win.getByTestId('w-character').getAttribute('title')) === CTIP
    && (await win.getByTestId('w-character-hint').innerText()) === CTIP && /penonton jadi tokoh utama/.test(await win.getByTestId('w-character').getAttribute('placeholder')),
    await win.getByTestId('w-character-hint').innerText());
  await win.getByTestId('w-object').fill('HP');
  await win.getByTestId('w-twist').fill('petani kopi yang menjual ke luar negeri justru untung');
  await win.screenshot({ path: path.join(out, '7-wizard-whatif.png') });
  await win.getByTestId('w-create').click();
  await win.getByTestId('w-exit').filter({ hasText: 'ada' }).waitFor({ timeout: 60000 });
  const wexit = await win.getByTestId('w-exit').innerText(), wlog = await win.getByTestId('agent-log').innerText();
  const WSLUG = (wexit.match(/films\/([a-z0-9-]+)\//) || [])[1];
  step('the what-if film is made (stub agent, 0 credits)', /agent exit 0/.test(wexit) && !!WSLUG, wexit);
  const wrun = fs.readFileSync(path.join(root, '.fake-args.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(r => r.slug === WSLUG).pop();
  const dis = wrun.args[wrun.args.indexOf('--disallowedTools') + 1];
  step('no web research: curl, wget and Invoke-WebRequest blocked for the agent (web tools off as always), and the log says so',
    ['Bash(curl:*)', 'Bash(wget:*)', 'Bash(Invoke-WebRequest:*)', 'WebFetch', 'WebSearch'].every(x => dis.includes(x)) && wlog.includes('tanpa riset web'), dis);
  const wbeats = JSON.parse(fs.readFileSync(path.join(root, 'films', WSLUG, 'beats.json'), 'utf8'));
  step('beats.json: Bagaimana Jika, 60 s, hook 0–5 … penutup 46.2–55, cta 55–60, the scenario, character, object, twist, the default CTA, the channel, research off',
    wbeats.genre === 'bagaimana-jika' && wbeats.dur === 60 && wbeats.beats.map(b => `${b.id} ${b.t.join('-')}`).join(', ') === 'hook 0-5, skenario 5-14.8, eskalasi 14.8-25.6, twist 25.6-36.4, insight 36.4-46.2, penutup 46.2-55, cta 55-60'
    && wbeats.scenario === 'KEJUTAN' && wbeats.cta === 'Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe.' && wbeats.channel === 'AnimasiKita'
    && wbeats.character === '' && wbeats.object === 'HP' && /petani kopi/.test(wbeats.twist) && wbeats.research === false, wbeats.beats.map(b => `${b.id} ${b.t.join('–')} ${b.emo}`).join(', '));
  const wbrief = fs.readFileSync(path.join(root, 'films', WSLUG, 'brief.txt'), 'utf8');
  fs.writeFileSync(path.join(out, 'brief-whatif.txt'), wbrief);
  step('the brief: the what-if rubric, the golden example, no web research, FACTS.md types, the engine helpers',
    ['## Script rubric: Bagaimana Jika', 'docs/genre-bagaimana-jika/CONTOH.md', 'No web research', '- Protagonist: the viewer, "kamu"', '- Supporting character: none: do not invent a named third character', 'Bayangkan kamu …', 'pov_kamu', '| Angka | Jenis |', 'No film shows a CONTOH label or stamp on screen', 'makePriceMontage',
      '- Kind of scenario (beats.json "scenario"): KEJUTAN', 'spoken word for word): "Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe."', 'Channel name on the end card: "AnimasiKita"', 'makeEndCard', 'never copy their phrases'].every(x => wbrief.includes(x)));
  await win.screenshot({ path: path.join(out, '7b-wizard-whatif-done.png') });

  // the golden example (the owner's script, with its own beats.json: Bu Tuti asked for, the owner's question and CTA) in this film, first without the CTA
  await win.getByTestId('w-open-film').click();
  await win.getByTestId('run').waitFor({ timeout: 10000 });
  const golden = JSON.parse(fs.readFileSync(path.join(lib, 'docs', 'genre-bagaimana-jika', 'lines.json'), 'utf8'));
  const wbeatsFile = path.join(root, 'films', WSLUG, 'beats.json'), wbeatsText = fs.readFileSync(wbeatsFile, 'utf8');
  for (const f of ['FACTS.md', 'beats.json']) fs.copyFileSync(path.join(lib, 'docs', 'genre-bagaimana-jika', f), path.join(root, 'films', WSLUG, f));
  fs.writeFileSync(path.join(root, 'films', WSLUG, 'lines.json'), JSON.stringify(golden.filter(l => l.beat !== 'cta')));
  await win.getByTestId('run').click();
  await win.getByTestId('log').filter({ hasText: 'SCRIPT FAIL' }).waitFor({ timeout: 15000 });
  const nlog = await win.getByTestId('log').innerText();
  fs.writeFileSync(path.join(out, 'whatif-no-cta.log'), nlog);
  step('a script without the CTA: SCRIPT_STRICT holds the build (cta: CTA hilang; the cta beat has no line)', /build tidak dijalankan/.test(nlog) && nlog.includes('cta: CTA hilang') && nlog.includes('beat tanpa baris: cta') && !(await win.getByTestId('stop').count()), nlog.slice(0, 260));
  // with the CTA: no FAIL (length, tanya and objek warn, the owner's decision), the build runs
  fs.writeFileSync(path.join(root, 'films', WSLUG, 'lines.json'), JSON.stringify(golden));
  await win.getByTestId('run').click();
  await win.getByTestId('log').filter({ hasText: '[studio] script lint:' }).waitFor({ timeout: 15000 });
  await win.getByTestId('exit-code').filter({ hasText: 'exit' }).waitFor({ timeout: 120000 });
  const glog = await win.getByTestId('log').innerText();
  step('the same script with the CTA: lint WARN (no FAIL), the build runs and exits 0', glog.includes('[studio] script lint: WARN') && /^exit 0\b/.test(await win.getByTestId('exit-code').innerText()), (glog.match(/\[studio\] script lint: .*/) || [''])[0]);
  await win.getByTestId('script-cta').waitFor({ timeout: 30000 });
  step('the report lists the what-if checks (tokoh, twist, ilustrasi, fakta, penutup, framing, cta and the five point-of-view checks PASS; objek WARN)',
    (await win.getByTestId('script-tokoh').innerText()) === 'tokoh PASS' && (await win.getByTestId('script-twist').innerText()) === 'twist PASS'
    && (await win.getByTestId('script-ilustrasi').innerText()) === 'ilustrasi PASS' && (await win.getByTestId('script-fakta').innerText()) === 'fakta PASS'
    && (await win.getByTestId('script-framing').innerText()) === 'framing PASS' && (await win.getByTestId('script-cta').innerText()) === 'cta PASS'
    && (await win.getByTestId('script-penutup').innerText()) === 'penutup PASS' && (await win.getByTestId('script-objek').innerText()) === 'objek WARN'
    && (await Promise.all(['pov_kamu', 'hook_imajinatif', 'sensory', 'dramatis', 'penutup_tanya'].map(async id => (await win.getByTestId(`script-${id}`).innerText()) === `${id} PASS`))).every(Boolean), await win.getByTestId('script-report').innerText());
  await win.screenshot({ path: path.join(out, '7c-whatif-cta-pass.png') });

  // the first what-if film's script (46cfb5f), as Bagaimana Jika: FAIL, the build does not run
  const show = f => spawnSync('git', ['show', `46cfb5f:films/bagaimana-jika-1-dollar-menjadi-20-000-rupiah/${f}`], { cwd: lib, encoding: 'utf8' });
  if (show('lines.json').status === 0) {
    fs.writeFileSync(wbeatsFile, wbeatsText);                                                 // the wizard's own beats.json again (no character)
    for (const f of ['lines.json', 'FACTS.md']) fs.writeFileSync(path.join(root, 'films', WSLUG, f), show(f).stdout);
    await win.getByTestId('run').click();
    await win.getByTestId('log').filter({ hasText: 'SCRIPT FAIL' }).waitFor({ timeout: 15000 });
    const flog = await win.getByTestId('log').innerText();
    fs.writeFileSync(path.join(out, 'whatif-gate.log'), flog);
    step('the dollar film\'s script: SCRIPT FAIL stops the build (twist missing, no penutup, 4 external facts; no protagonist and no "kamu" only warn)',
      /build tidak dijalankan/.test(flog) && /twist: twist hilang/.test(flog) && /penutup: tidak ada baris beat "penutup"/.test(flog) && /fakta: 4 fakta eksternal/.test(flog) && !(await win.getByTestId('stop').count()), flog.slice(0, 240));
    await win.getByTestId('t-script').uncheck();
    await win.getByTestId('run').click();
    await win.getByTestId('log').filter({ hasText: 'script lint: FAIL (SCRIPT_STRICT=0' }).waitFor({ timeout: 15000 });
    await win.getByTestId('exit-code').filter({ hasText: 'exit' }).waitFor({ timeout: 120000 });
    const xlog = await win.getByTestId('log').innerText(), xcode = await win.getByTestId('exit-code').innerText();
    step('SCRIPT_STRICT off: the dollar script is reported FAIL and the build runs', xlog.includes('[studio] script lint: FAIL (SCRIPT_STRICT=0') && /^exit 0\b/.test(xcode), `${xcode} | ${(xlog.match(/\[studio\] script lint: .*/) || [''])[0]}`);
    await win.getByTestId('script-twist').filter({ hasText: 'FAIL' }).waitFor({ timeout: 30000 });
    const rep = async id => win.getByTestId(`script-${id}`).innerText();
    step('the report: twist FAIL, penutup FAIL, tanya WARN, ilustrasi PASS (no CONTOH label needed), tokoh, pov_kamu and hook_imajinatif WARN', (await rep('twist')) === 'twist FAIL' && (await rep('penutup')) === 'penutup FAIL' && (await rep('tanya')) === 'tanya WARN' && (await rep('ilustrasi')) === 'ilustrasi PASS'
      && (await rep('tokoh')) === 'tokoh WARN' && (await rep('pov_kamu')) === 'pov_kamu WARN' && (await rep('hook_imajinatif')) === 'hook_imajinatif WARN', await win.getByTestId('script-report').innerText());
    await win.screenshot({ path: path.join(out, '8-whatif-lint-fail.png') });
    await win.getByTestId('t-script').check();
  } else step('the dollar film (46cfb5f) is not in this clone: its gate step skipped', true);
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
