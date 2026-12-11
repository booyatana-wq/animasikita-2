// E2E for the wizard's "Buatkan 3 topik".
//   stub (default): e2e/fake-claude.mjs as the CLI, a throwaway library and profile: no Claude, no credits. Checks the button
//     (off without a title), the "membuat topik…" status, three radio cards from messy output, picking one fills TOPIK (still
//     editable), Ulangi brings new options, the error cases (CLI error, timeout, only two options) with "Coba lagi", the CLI's
//     arguments, folder and environment (checked by the fake CLI), and a summary-only log.   npm run e2e:topics
//   --real: the real Claude Code CLI (Pro login, --model sonnet), the real library, a throwaway profile: one cheap call for a
//     screenshot.   E2E_TITLE / E2E_DUR / E2E_STYLE override the form.   node e2e/topics.mjs --real  (after vite build)
// Screenshots, the options and result.json go to e2e/out/topics/ (stub) or e2e/out/topics-real/ (real).
import { _electron as electron } from 'playwright-core';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REAL = process.argv.includes('--real');
const here = path.dirname(fileURLToPath(import.meta.url)), appDir = path.join(here, '..'), lib = path.join(appDir, '..');
const GENRE = process.env.E2E_GENRE || '';                          // marketing | edukasi | cerita (else the style's default)
const out = path.join(here, 'out', REAL ? `topics-real${GENRE ? '-' + GENRE : ''}` : 'topics'); fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-topics-e2e-')), userData = path.join(tmp, 'profile');
let root = lib;
if (!REAL) {                                                          // a throwaway library: every style's metadata
  root = path.join(tmp, 'lib');
  for (const d of fs.readdirSync(path.join(lib, 'styles'), { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    for (const f of ['style.json', 'my-style.json']) { const p = path.join(lib, 'styles', d.name, f); if (fs.existsSync(p)) { fs.mkdirSync(path.join(root, 'styles', d.name), { recursive: true }); fs.copyFileSync(p, path.join(root, 'styles', d.name, f)); } }
  }
  fs.mkdirSync(path.join(root, 'films'), { recursive: true });
}
fs.mkdirSync(userData, { recursive: true });
fs.writeFileSync(path.join(userData, 'settings.json'), JSON.stringify(REAL ? {} : { cliPath: path.join(here, 'fake-claude.mjs') }));

const steps = [], t0 = Date.now();
const step = (name, ok, detail = '') => { steps.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); if (!ok) throw new Error(name); };
const env = { ...process.env, ANIMASIKITA_ROOT: root, STUDIO_USER_DATA: userData, STUDIO_NO_KEY: '1' };
if (!REAL) Object.assign(env, { STUDIO_TOPICS_TIMEOUT_S: '4', ELEVENLABS_API_KEY: 'el-e2e-must-not-reach-the-cli', ANTHROPIC_API_KEY: 'sk-ant-e2e-must-not-reach-the-cli' });
const app = await electron.launch({ executablePath: createRequire(import.meta.url)('electron'), args: [appDir], env });
let result = 'FAIL';
const TITLE = process.env.E2E_TITLE || (REAL ? 'Kopi Susu Gula Aren di Rumah' : 'Simpan Biji Kopi');
const cards = win => win.getByTestId('w-topics').locator('.topic-opt');
try {
  const win = await app.firstWindow();
  await win.setViewportSize({ width: 1240, height: 980 }).catch(() => {});
  await win.getByTestId('top-auth').filter({ hasText: 'siap' }).waitFor({ timeout: 30000 });
  await win.getByTestId('new-film').click();
  await win.getByTestId('w-style').locator('option').first().waitFor({ state: 'attached', timeout: 20000 });
  if (process.env.E2E_STYLE) await win.getByTestId('w-style').selectOption(process.env.E2E_STYLE);
  if (GENRE) await win.getByTestId('w-genre').selectOption(GENRE);
  await win.getByTestId('w-dur').selectOption(process.env.E2E_DUR || '30');
  step('"Buatkan 3 topik" is off while JUDUL is empty', await win.getByTestId('w-suggest').isDisabled());
  await win.getByTestId('w-title').fill(TITLE);
  step('... and on once JUDUL has text', await win.getByTestId('w-suggest').isEnabled());

  await win.getByTestId('w-suggest').click();
  await win.getByTestId('w-topics-busy').waitFor({ timeout: 5000 });
  step('status "membuat topik…" while it runs, button off', (await win.getByTestId('w-topics-busy').innerText()).includes('membuat topik') && await win.getByTestId('w-suggest').isDisabled());
  if (!REAL) await win.screenshot({ path: path.join(out, '1-busy.png') });
  await win.getByTestId('w-topics').waitFor({ timeout: REAL ? 760000 : 15000 });
  const opts = await cards(win).locator('.t').allInnerTexts();
  fs.writeFileSync(path.join(out, 'options.json'), JSON.stringify({ title: TITLE, style: await win.getByTestId('w-style').inputValue(), genre: await win.getByTestId('w-genre').inputValue(), options: opts }, null, 1));
  step('three radio cards', opts.length === 3 && (await win.getByTestId('w-topics').locator('input[type=radio]').count()) === 3, opts.map(o => o.length + ' chars').join(', '));
  await win.screenshot({ path: path.join(out, REAL ? '1-three-options.png' : '2-three-options.png') });
  if (!REAL) {
    step('messy output parsed: no markdown, no preamble, chatter kept off options 1-2', !opts.some(o => o.includes('**')) && opts[0].startsWith('Musuh biji kopi') && !opts[0].includes('Tentu!'));
    step('prompt carried title, duration, style and TUJUAN (KafeKita Flat → Marketing & Promosi; echoed by the fake CLI)', opts[0].includes(`(${TITLE}, 30 dtk, KafeKita Flat, Marketing & Promosi)`), opts[0].slice(0, 120));
  }
  await win.getByTestId('w-opt-2').click();
  step('picking option 2 fills TOPIK', (await win.getByTestId('w-topic').inputValue()) === opts[1]);
  await win.getByTestId('w-topic').press('End'); await win.getByTestId('w-topic').type(' Tambahan pemilik.');
  step('TOPIK stays editable', (await win.getByTestId('w-topic').inputValue()).endsWith('Tambahan pemilik.'));
  await win.screenshot({ path: path.join(out, REAL ? '2-picked.png' : '3-picked.png') });
  step('Create is ready (title, topic, Pro login)', await win.getByTestId('w-create').isEnabled());

  if (!REAL) {
    await win.getByTestId('w-topics-retry').click();
    await win.getByTestId('w-topics').getByText('Versi 2:').first().waitFor({ timeout: 15000 });
    const opts2 = await cards(win).locator('.t').allInnerTexts();
    step('Ulangi: three new options, none selected, TOPIK keeps the edit', opts2.length === 3 && opts2[0] !== opts[0] && !(await win.getByTestId('w-topics').locator('input:checked').count()) && (await win.getByTestId('w-topic').inputValue()).endsWith('Tambahan pemilik.'));
    await win.screenshot({ path: path.join(out, '4-ulangi.png') });

    // TUJUAN KONTEN reaches the topic prompt: Doodle Cerita defaults to Edukasi & Fakta, and a chosen genre is sent as chosen
    await win.getByTestId('w-style').selectOption('doodle-cerita');
    step('Doodle Cerita → TUJUAN Edukasi & Fakta', (await win.getByTestId('w-genre').inputValue()) === 'edukasi');
    await win.getByTestId('w-topics-retry').click();
    await win.getByTestId('w-topics').getByText('Doodle Cerita, Edukasi & Fakta)').first().waitFor({ timeout: 15000 });
    step('topic prompt carries Doodle Cerita + Edukasi & Fakta', true);
    await win.getByTestId('w-genre').selectOption('cerita');
    await win.getByTestId('w-topics-retry').click();
    await win.getByTestId('w-topics').getByText('Doodle Cerita, Storytelling & Hiburan)').first().waitFor({ timeout: 15000 });
    step('topic prompt carries the chosen Storytelling & Hiburan', true);
    await win.screenshot({ path: path.join(out, '4b-genre-cerita.png') });
    // Bagaimana Jika: the seven-step formula, checked before it is shown, one step per line
    const title0 = await win.getByTestId('w-title').inputValue();
    await win.getByTestId('w-title').fill('Bagaimana jika semua pohon menghilang?');
    await win.getByTestId('w-genre').selectOption('bagaimana-jika');
    await win.getByTestId('w-topics-retry').click();
    await win.getByTestId('w-topics').getByText('Objek: tirai ruang tamu').first().waitFor({ timeout: 15000 });
    const wopts = await cards(win).locator('.t').allInnerTexts();
    step('Bagaimana Jika: three options in the seven-step formula, one step per line', wopts.length === 3 && wopts.every(o => o.trim().split('\n').map(l => l.split(':')[0]).join(',') === 'Hook,Skenario,Eskalasi,Twist,Insight,Penutup,CTA,Objek'), wopts[0].split('\n')[0]);
    // the transitions: every option opens its skenario, eskalasi and twist differently, never the golden three together
    const opener = (o, i) => o.trim().split('\n')[i].replace(/^\w+: /, '').split(/[.,]/)[0];
    const turns = [1, 2, 3].map(i => new Set(wopts.map(o => opener(o, i))).size);
    const golden = wopts.some(o => opener(o, 1) === 'Awalnya kamu mungkin' && opener(o, 2) === 'Tapi tunggu dulu' && opener(o, 3) === 'Tapi anehnya');
    step('Bagaimana Jika: three different transitions in every step, never the golden three together', turns.every(n => n === 3) && !golden, wopts.map(o => [1, 2, 3].map(i => opener(o, i)).join(' / ')).join(' | '));
    // each option has its own duration (strictly between 60 and 120), shown on its card; the field is the lower limit
    const badge = async i => Number((await win.getByTestId(`w-opt-dur-${i}`).innerText()).match(/^±(\d+) dtk$/)[1]);
    const durs = [await badge(1), await badge(2), await badge(3)];
    step('Bagaimana Jika: every option shows its own duration, 61 to 119 s, at least 10 s apart', durs.every(d => d > 60 && d < 120) && durs[1] - durs[0] >= 10 && durs[2] - durs[1] >= 10, durs.map(d => `±${d} dtk`).join(', '));
    step('before a pick: DURASI is the lower limit', (await win.getByTestId('w-dur').inputValue()) === (process.env.E2E_DUR || '30') && (await win.getByTestId('w-dur-hint').innerText()).includes('batas bawah'), await win.getByTestId('w-dur-hint').innerText());
    await win.screenshot({ path: path.join(out, '4c-bagaimana-jika.png'), fullPage: true });
    await win.getByTestId('w-opt-3').click();
    step('picking option 3 sets the film\'s duration to that option\'s', Number(await win.getByTestId('w-dur').inputValue()) === durs[2], `DURASI ${await win.getByTestId('w-dur').inputValue()} dtk`);
    await win.getByTestId('w-dur').scrollIntoViewIfNeeded(); await win.screenshot({ path: path.join(out, '4d-opsi-3-durasi.png') });
    await win.getByTestId('w-opt-1').click();
    step('picking option 1 instead: the duration follows', Number(await win.getByTestId('w-dur').inputValue()) === durs[0], `DURASI ${await win.getByTestId('w-dur').inputValue()} dtk; ${await win.getByTestId('w-dur-hint').innerText()}`);
    await win.getByTestId('w-dur').scrollIntoViewIfNeeded(); await win.screenshot({ path: path.join(out, '4e-opsi-1-durasi.png') });
    step('picking one fills TOPIK with its eight lines', (await win.getByTestId('w-topic').inputValue()).split('\n').length === 8);
    await win.getByTestId('w-title').fill(title0);
    await win.getByTestId('w-style').selectOption('kafekita-flat');

    await win.getByTestId('w-title').fill('Kopi GAGAL');
    await win.getByTestId('w-suggest').click();
    await win.getByTestId('w-topics-error').waitFor({ timeout: 15000 });
    step('CLI error: message and "Coba lagi"; the earlier options stay', (await win.getByTestId('w-topics-error').innerText()).includes('CLI melaporkan galat') && await win.getByTestId('w-topics-again').isVisible() && (await cards(win).count()) === 3, await win.getByTestId('w-topics-error').innerText());
    await win.screenshot({ path: path.join(out, '5-error.png') });
    await win.getByTestId('w-title').fill('Kopi LAMBAT');
    await win.getByTestId('w-topics-again').click();
    await win.getByTestId('w-topics-error').filter({ hasText: 'Batas waktu' }).waitFor({ timeout: 20000 });
    step('timeout: the CLI is stopped and the message says so', true, await win.getByTestId('w-topics-error').innerText());
    await win.getByTestId('w-title').fill('Kopi DUA opsi');
    await win.getByTestId('w-topics-again').click();
    await win.getByTestId('w-topics-error').filter({ hasText: 'hanya memberi 2 opsi' }).waitFor({ timeout: 15000 });
    step('only two options: shown, with the message and "Coba lagi"', (await cards(win).count()) === 2, await win.getByTestId('w-topics-error').innerText());
  }

  const logFile = path.join(userData, 'agent-logs', 'topics.log');
  const tlog = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8') : '';
  fs.writeFileSync(path.join(out, 'topics.log'), tlog);
  const lines = tlog.trim().split('\n').filter(Boolean);
  step('log: one summary line per call, no prompt, no option text, no key', lines.length === (REAL ? 1 : 8) && !/Pesan utama|Judul film|TEPAT 3|sk-ant-|el-e2e/.test(tlog) && lines.every(l => l.includes('model sonnet')), lines.map(l => l.replace(/^\S+ · /, '')).join(' | '));
  result = 'PASS';
} catch (e) {
  console.log(`error: ${e.message}`);
} finally {
  await app.close().catch(() => {});
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ result, mode: REAL ? 'real' : 'stub', seconds: Math.round((Date.now() - t0) / 1000), steps }, null, 1));
  console.log(`e2e topics (${REAL ? 'real CLI, sonnet' : 'stub CLI'}): ${result} (${Math.round((Date.now() - t0) / 1000)} s); out: ${out}`);
  process.exit(result === 'PASS' ? 0 : 1);
}
