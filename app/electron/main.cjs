// Render Studio, main process: discovers films, runs a film's build.sh in Git Bash, streams its log, reports coverage and the MP4;
// the New Film wizard hands a structured brief to a headless agent (Claude Code CLI on the user's subscription) and streams its log.
// The renderer only ever names a film by id and an action; every path is resolved here.
const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { discoverFilms, filmDir, latestMp4, duration, VO_DIR, ID } = require('./lib/films.cjs');
const { runCoverage } = require('./lib/coverage.cjs');
const { mediaReport } = require('./lib/media.cjs');
const { findGitBash, readKey, keyPresent, buildEnv, scrub } = require('./lib/env.cjs');
const { loadSettings, saveSettings, settingsExists, MODELS } = require('./lib/settings.cjs');
const setup = require('./lib/setup.cjs');
const { discoverStyles, defaultStyle } = require('./lib/styles.cjs');
const { slugify, uniqueSlug, validate, buildBrief, parseResult, PRESETS, DURATIONS, isDur } = require('./lib/brief.cjs');
const { beatsFile } = require('./lib/beats.cjs');
const VIS = require('./lib/visual.cjs');
const DV = require('./lib/delivery.cjs');
const topics = require('./lib/topics.cjs');
const G = require('./lib/genre.cjs');
const sceneLib = require('./lib/scene.cjs');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const { findClaude, command, agentEnv, authStatus, version, agentArgs, makeFormatter, sessionId, usageLimit } = require('./lib/agent.cjs');

// one profile for dev and the installed app: the dev name's folder, whatever the packaged productName ("AnimasiKita Studio") would pick
if (process.env.STUDIO_USER_DATA) app.setPath('userData', path.resolve(process.env.STUDIO_USER_DATA));   // tests: a throwaway profile
else app.setPath('userData', path.join(app.getPath('appData'), 'animasikita-render-studio'));

let win = null, job = null, agentJob = null;                         // one build or one agent run at a time
const settings = () => loadSettings(app.getPath('userData'));
// the library (repo) every spawn runs in: an absolute path from settings.repoRoot (or the tests' ANIMASIKITA_ROOT); in dev the repo app/
// sits in is the fallback, the packaged app has none (first-run setup asks). Never relative to __dirname once packaged.
const DEV_ROOT = path.join(__dirname, '..', '..');
let ROOT = null;
const refreshRoot = () => (ROOT = setup.resolveRoot({ settings: settings(), packaged: app.isPackaged, devRoot: DEV_ROOT }));
refreshRoot();
const noRoot = () => (ROOT ? null : 'Folder repo AnimasiKita belum dipilih (Settings / setup)');
const bashPath = () => settings().bashPath || findGitBash();
const cliPath = () => settings().cliPath || findClaude();
const busy = () => (job ? `build ${job.id}` : agentJob ? `agent ${agentJob.slug}` : null);
// the preset each wizard film was made with (<userData>/presets.json: { slug: 'draft' | 'final' })
const presetsFile = () => path.join(app.getPath('userData'), 'presets.json');
const presets = () => { try { return JSON.parse(fs.readFileSync(presetsFile(), 'utf8')) || {}; } catch { return {}; } };
const setPreset = (slug, p) => { const all = presets(); all[slug] = p; fs.mkdirSync(path.dirname(presetsFile()), { recursive: true }); fs.writeFileSync(presetsFile(), JSON.stringify(all, null, 1)); };
const git = (...a) => { const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8', windowsHide: true }); return r.status === 0 ? r.stdout.trim() : null; };
const killTree = p => { if (process.platform === 'win32') spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { windowsHide: true }); else p.kill('SIGTERM'); };

function filmCoverage(dir, voDir) { return voDir ? runCoverage(ROOT, dir, voDir) : null; }
// the script lint (tools/script_lint.mjs in the repo, brief level 2): imported from the repo, so the app and build.sh run the same check
let linter = null, linterRoot = null;
// opts.strict: SCRIPT_STRICT for the checks that are a WARN without it (Bagaimana Jika framing, CTA); the report reads strict
async function lintScript(dir, opts = {}) {
  try {
    if (!linter || linterRoot !== ROOT) { linter = await import(pathToFileURL(path.join(ROOT, 'tools', 'script_lint.mjs')).href); linterRoot = ROOT; }
    return linter.lintScript(dir, { strict: opts.strict !== false });
  } catch (err) { return { status: 'ERROR', checks: [], error: err.message }; }
}
// the visual lint (tools/visual_lint.mjs): the world, the copied props, the ending and the camera moves; NONE for a film made before it
let vLinter = null, vLinterRoot = null;
async function lintVisual(dir) {
  const f = path.join(ROOT, 'tools', 'visual_lint.mjs'); if (!fs.existsSync(f)) return { status: 'NONE', checks: [] };
  try {
    if (!vLinter || vLinterRoot !== ROOT) { vLinter = await import(pathToFileURL(f).href); vLinterRoot = ROOT; }
    return vLinter.lintVisual(dir, { root: ROOT });
  } catch (err) { return { status: 'ERROR', checks: [], error: err.message }; }
}
const scriptSummary = r => (r ? { status: r.status, genre: r.genre || null, fails: (r.checks || []).filter(c => c.status === 'FAIL').map(c => c.id) } : null);

async function listFilms() {
  return Promise.all(discoverFilms(ROOT).map(async f => ({
    id: f.id, name: f.name, dur: f.dur, preset: presets()[f.id] || null,
    mp4: f.mp4 ? { name: f.mp4.name, size: f.mp4.size, mtimeMs: f.mp4.mtimeMs } : null,
    voices: f.voiceDirs.map(v => v.voice),
    coverage: f.voiceDirs.length ? { ...strip(filmCoverage(f.dir, f.voiceDirs[0].dir)), voice: f.voiceDirs[0].voice } : null,   // the newest timeline
    script: scriptSummary(await lintScript(f.dir)),
  })));
}
const strip = c => { if (!c) return c; const { raw, ...rest } = c; return rest; };

ipcMain.handle('films:list', async () => (ROOT ? listFilms() : []));
ipcMain.handle('film:report', async (_e, id, voice, withMedia = true) => {
  const dir = filmDir(ROOT, id);
  const mp4 = latestMp4(dir);
  const coverage = strip(filmCoverage(dir, VO_DIR[voice] || 'vo'));
  const media = withMedia && mp4 ? await mediaReport(mp4.path) : null;
  const script = await lintScript(dir), visual = await lintVisual(dir);
  return { id, dur: duration(dir), coverage, script, visual, mp4: mp4 ? { name: mp4.name, size: mp4.size, mtimeMs: mp4.mtimeMs } : null, media };
});
ipcMain.handle('film:open', (_e, id, what) => {
  const dir = filmDir(ROOT, id);
  if (what === 'folder') return shell.openPath(dir);
  const mp4 = latestMp4(dir);
  return mp4 ? shell.openPath(mp4.path) : 'no MP4 yet';
});

ipcMain.handle('build:run', async (e, id, opts) => {
  if (noRoot()) return { ok: false, error: noRoot() };
  if (busy()) return { ok: false, error: `${busy()} is already running` };
  const dir = filmDir(ROOT, id);                                     // throws on an unknown id
  // the gate: a script that fails its rubric makes no voice (SCRIPT_STRICT off: reported in the log, the build goes on)
  const strict = (opts || {}).scriptStrict !== false, lint = await lintScript(dir, { strict });
  if (lint.status === 'FAIL' && strict) {
    const why = lint.checks.filter(c => c.status === 'FAIL').map(c => `${c.id}: ${c.detail}`).join(' · ');
    return { ok: false, error: `Naskah belum lulus rubrik (SCRIPT FAIL), build tidak dijalankan: ${why}. Perbaiki lines.json / FACTS.md lewat agent, atau matikan SCRIPT_STRICT untuk tetap build.`, script: lint };
  }
  if (busy()) return { ok: false, error: `${busy()} is already running` };
  const bash = bashPath();
  if (!bash) return { ok: false, error: 'Git Bash not found: set its path in Settings' };
  const key = readKey(), send = (ch, ...a) => { if (!e.sender.isDestroyed()) e.sender.send(ch, ...a); };
  const env = buildEnv(process.env, opts || {}, { ...settings(), ...(DV.filmVoice(dir) || {}) }, key);   // the film's own voice (voice.json) before Settings'
  const rel = path.relative(ROOT, path.join(dir, 'build.sh')).split(path.sep).join('/');
  const flags = ['TTS', 'ASR_STRICT', 'NARR_STRICT', 'SCRIPT_STRICT', 'VOICE_ONLY', 'SUBF', 'EL_VOICE', 'EL_MODEL', 'EL_SPEED'].filter(k => env[k] !== undefined).map(k => `${k}=${env[k]}`).join(' ');
  send('build:log', `[studio] script lint: ${lint.status}${lint.status === 'FAIL' ? ' (SCRIPT_STRICT=0: dilaporkan, build jalan)' : ''}\n`);
  const vis = await lintVisual(dir);
  if (vis.status !== 'NONE') send('build:log', `[studio] visual lint: ${vis.status}${vis.checks.filter(c => c.status !== 'PASS').map(c => ` · ${c.id}: ${c.detail}`).join('')}\n`);
  send('build:log', `$ ${flags} sh ${rel}\n`);
  const started = Date.now();
  const p = spawn(bash, ['-c', `sh "${rel}"`], { cwd: ROOT, env, windowsHide: true });
  job = { p, id };
  const pipe = d => send('build:log', scrub(d.toString('utf8'), key));
  p.stdout.on('data', pipe); p.stderr.on('data', pipe);
  p.on('error', err => { send('build:log', `\n[studio] could not start Git Bash: ${err.message}\n`); });
  p.on('close', (code, signal) => { job = null; send('build:exit', { id, code: code ?? -1, signal, seconds: Math.round((Date.now() - started) / 100) / 10 }); });
  return { ok: true };
});
ipcMain.handle('build:stop', () => {
  if (!job) return false;
  killTree(job.p);                                                     // the whole tree: bash, python, node
  return true;
});
ipcMain.handle('build:running', () => (job ? job.id : null));

ipcMain.handle('settings:get', () => ({ ...settings(), version: app.getVersion(), electron: process.versions.electron, detectedBash: findGitBash(), detectedCli: findClaude(), keyPresent: keyPresent(), root: ROOT }));
// the CLI's login, as booleans only; and its version string
ipcMain.handle('agent:auth', () => { const cli = cliPath(); const a = authStatus(cli); return { cli: !!a.cli, loggedIn: a.loggedIn, subscription: a.subscription, ok: a.ok, version: a.cli ? version(cli) : null }; });

// —— New Film wizard ——
ipcMain.handle('styles:list', () => { const styles = ROOT ? discoverStyles(ROOT) : []; return { styles, def: defaultStyle(styles, settings().defaultStyle), durations: DURATIONS, models: MODELS, genres: G.GENRES, whatifRe: G.WHATIF_TITLE.source, scenarios: G.scenarioList(), suggestOrder: G.SUGGEST, whatifCta: G.WHATIF_CTA, deliveries: DV.DELIVERIES, delivery: DV.DEFAULT }; });
const branchTaken = s => git('rev-parse', '--verify', '--quiet', `refs/heads/feat/film-${s}`) !== null;
ipcMain.handle('wizard:slug', (_e, title) => (ROOT ? uniqueSlug(ROOT, slugify(title), branchTaken) : slugify(title)));
ipcMain.handle('agent:create', (e, form) => {
  if (noRoot()) return { ok: false, error: noRoot() };
  if (busy()) return { ok: false, error: `${busy()} is already running` };
  let v; try { v = validate(form, discoverStyles(ROOT)); } catch (err) { return { ok: false, error: err.message }; }
  const cli = cliPath();
  if (!cli || !fs.existsSync(cli)) return { ok: false, error: 'Claude Code CLI tidak ditemukan: isi path-nya di Settings' };
  const auth = authStatus(cli);
  if (!auth.ok) return { ok: false, error: auth.loggedIn ? 'CLI login bukan langganan Claude (Pro): tidak dijalankan, supaya tidak memakai API key berbayar' : 'CLI belum login: jalankan `claude auth login` dengan akun Pro' };
  const slug = uniqueSlug(ROOT, slugify(v.title), branchTaken);
  const base = git('rev-parse', '--abbrev-ref', 'HEAD') || 'HEAD';
  // Doodle Cerita: a world for the topic that the last films did not use (visual.cjs)
  const visual = v.style.slug === VIS.STYLE ? { ...VIS.planVisual(v.title, v.topic, slug, VIS.recentVisuals(ROOT, { except: slug })), at: new Date().toISOString() } : null;
  const brief = buildBrief(v, slug, { baseBranch: base, visual });
  try {                                                                  // brief level 2: the beat sheet the agent fills and the lint checks
    const fd = path.join(ROOT, 'films', slug); fs.mkdirSync(fd, { recursive: true });
    fs.writeFileSync(path.join(fd, 'beats.json'), JSON.stringify(beatsFile(v, { visual }), null, 1) + '\n');
    fs.writeFileSync(path.join(fd, DV.FILE), JSON.stringify(DV.voiceFile(v.delivery, { voiceId: v.voiceId, speed: v.speed }), null, 1) + '\n');   // how its voice speaks
  } catch (err) { return { ok: false, error: `beats.json atau ${DV.FILE} tidak bisa ditulis: ${err.message}` }; }
  setPreset(slug, v.preset);
  const noWeb = v.genre === G.WHATIF && !v.research;                          // Bagaimana Jika: no web research unless the owner allows it
  setSession(slug, { id: null, done: false, model: v.model, noWeb });         // the model and the web rule, so a resume keeps them
  return runAgent(e, slug, agentArgs({ model: v.model, noWeb }), brief, `$ claude -p --model ${v.model} (brief ${brief.length} karakter) · films/${slug}/ · branch feat/film-${slug} dari ${base}${v.genre === G.WHATIF ? (noWeb ? ' · tanpa riset web' : ' · riset web diizinkan (WHATIF_RESEARCH)') : ''}`, false);
});
// continue a run that stopped (Pro quota, timeout, Stop) in the same Claude session: the agent keeps its context and the film folder
ipcMain.handle('agent:resume', (e, slug) => {
  if (noRoot()) return { ok: false, error: noRoot() };
  if (busy()) return { ok: false, error: `${busy()} is already running` };
  if (typeof slug !== 'string' || !ID.test(slug)) return { ok: false, error: 'bad slug' };
  const rec = sessions()[slug] || {}, sess = rec.id, model = MODELS.some(m => m.id === rec.model) ? rec.model : null;
  if (!sess) return { ok: false, error: `tidak ada sesi agent tersimpan untuk ${slug}` };
  const cli = cliPath();
  if (!cli || !fs.existsSync(cli)) return { ok: false, error: 'Claude Code CLI tidak ditemukan: isi path-nya di Settings' };
  const auth = authStatus(cli);
  if (!auth.ok) return { ok: false, error: 'CLI belum login dengan langganan Pro' };
  return runAgent(e, slug, agentArgs({ resume: sess, model, noWeb: !!rec.noWeb }), RESUME_PROMPT, `$ claude -p${model ? ' --model ' + model : ''} --resume ${sess.slice(0, 8)}… · films/${slug}/ (lanjutan)`, true);
});
const RESUME_PROMPT = 'Render Studio: the previous run of this session stopped (usage limit, timeout or Stop). Continue the same film from where you left off: check what already exists in the film folder, do not redo finished steps, follow the same brief and rules, and end with the STUDIO_RESULT line.';
// agent sessions by film (<userData>/agent-sessions.json: { slug: { id, done, at } }), so a stopped run can be resumed, also after a restart
const sessionsFile = () => path.join(app.getPath('userData'), 'agent-sessions.json');
const sessions = () => { let all = {}; try { all = JSON.parse(fs.readFileSync(sessionsFile(), 'utf8')) || {}; } catch { /* none yet */ }
  for (const k of Object.keys(all)) if (typeof all[k] === 'string') all[k] = { id: all[k], done: false }; return all; };
const setSession = (slug, patch) => { const all = sessions(); all[slug] = { ...(all[slug] || { done: false }), ...patch, at: Date.now() }; fs.mkdirSync(path.dirname(sessionsFile()), { recursive: true }); fs.writeFileSync(sessionsFile(), JSON.stringify(all, null, 1)); };
// films whose agent run stopped before it finished: [{ slug, at, hasFolder }]
ipcMain.handle('agent:pending', () => !ROOT ? [] : Object.entries(sessions()).filter(([s, v]) => !v.done && ID.test(s) && v.id)
  .map(([slug, v]) => ({ slug, at: v.at || 0, hasFolder: fs.existsSync(path.join(ROOT, 'films', slug)) })).sort((a, b) => b.at - a.at));

function runAgent(e, slug, args, input, banner, append) {
  const cli = cliPath();
  const key = readKey(), send = (ch, ...a) => { if (!e.sender.isDestroyed()) e.sender.send(ch, ...a); };
  const logDir = path.join(app.getPath('userData'), 'agent-logs'); fs.mkdirSync(logDir, { recursive: true });
  const logFile = path.join(logDir, `${slug}.log`); if (!append) fs.writeFileSync(logFile, '');
  const emit = text => { if (!text) return; const t = scrub(text, key); fs.appendFileSync(logFile, t); send('agent:log', t); };
  const [cmd, pre, extra] = command(cli);
  const timeoutMin = settings().agentTimeoutMin;
  emit(`${banner} · batas waktu ${timeoutMin} menit\n`);
  const started = Date.now();
  const p = spawn(cmd, [...pre, ...args], { cwd: ROOT, env: agentEnv(process.env, { ...extra, STUDIO_ROOT: ROOT }), windowsHide: true });
  agentJob = { p, slug, timedOut: false, out: '' };
  const fmt = makeFormatter(); let buf = '';
  const line = l => { const id = sessionId(l); if (id) setSession(slug, { id, done: false }); const t = fmt(l); if (t) { agentJob.out += t; emit(t); } };
  p.stdout.on('data', d => { buf += d.toString('utf8'); const lines = buf.split(/\r?\n/); buf = lines.pop(); lines.forEach(line); });
  p.stderr.on('data', d => emit(d.toString('utf8')));
  p.on('error', err => emit(`\n[studio] CLI tidak bisa dijalankan: ${err.message}\n`));
  p.stdin.on('error', () => {}); p.stdin.end(input);
  const timer = setTimeout(() => { if (agentJob && agentJob.p === p) { agentJob.timedOut = true; emit(`\n[studio] batas waktu ${timeoutMin} menit tercapai: agent dihentikan\n`); killTree(p); } }, timeoutMin * 60_000);
  p.on('close', (code, signal) => {
    clearTimeout(timer); if (buf) line(buf);
    const j = agentJob; agentJob = null;
    const filmFound = fs.existsSync(path.join(ROOT, 'films', slug, 'build.sh'));
    const result = parseResult(j.out);
    const done = code === 0 && !!(result && result.ok);
    if (sessions()[slug]) setSession(slug, { done });
    send('agent:exit', { slug, code: code ?? -1, signal, timedOut: j.timedOut, filmFound, result, limit: usageLimit(j.out), resumable: !!(sessions()[slug] || {}).id && !done, seconds: Math.round((Date.now() - started) / 100) / 10 });
  });
  return { ok: true, slug };
}
// "Buatkan 3 topik": one cheap sonnet answer, no tools, in an empty folder (no project CLAUDE.md). The log gets one summary line
// per call (no prompt, no answer text); the UI gets the three options or an error message.
let topicsBusy = false;
// Bagaimana Jika: the transitions of every option shown in this session (the app's run), oldest first, so the next "Buatkan 3
// topik" never opens with the transitions of the script before it (topics.cjs suggestWhatIf); the last 30 are enough
const whatifRecent = [];
ipcMain.handle('topics:suggest', async (_e, form) => {
  if (noRoot()) return { ok: false, options: [], error: noRoot() };
  if (topicsBusy) return { ok: false, options: [], error: 'Topik sedang dibuat.' };
  if (agentJob) return { ok: false, options: [], error: `agent ${agentJob.slug} sedang berjalan` };
  const f = form || {}, title = String(f.title || '').trim(), dur = Number(f.dur);
  if (title.length < 2 || title.length > 120) return { ok: false, options: [], error: 'Isi judul dulu (2–120 karakter).' };
  if (!isDur(dur)) return { ok: false, options: [], error: 'Durasi tidak dikenal.' };
  const style = discoverStyles(ROOT).find(s => s.slug === f.style);
  const cli = cliPath();
  if (!cli || !fs.existsSync(cli)) return { ok: false, options: [], error: 'Claude Code CLI tidak ditemukan: isi path-nya di Settings' };
  const auth = authStatus(cli);
  if (!auth.ok) return { ok: false, options: [], error: 'CLI belum login dengan langganan Pro' };
  topicsBusy = true;
  try {
    const genre = G.isGenre(f.genre) ? f.genre : G.defaultGenre(style);
    const scenario = G.isScenario(String(f.scenario || '')) ? String(f.scenario) : undefined;
    // Bagaimana Jika: the owner's saved examples ("Simpan sebagai contoh") live in the library, beside CONTOH.md
    const examplesFile = path.join(ROOT, 'docs', 'genre-bagaimana-jika', 'user-examples.json');
    const r = await topics.suggest(cli, { title, dur, style, genre, scenario }, { cwd: path.join(app.getPath('userData'), 'topic-cwd'), timeoutS: Number(process.env.STUDIO_TOPICS_TIMEOUT_S) || topics.TIMEOUT_S, examplesFile, recent: whatifRecent });
    if (Array.isArray(r.transitions)) { whatifRecent.push(...r.transitions); whatifRecent.splice(0, Math.max(0, whatifRecent.length - 30)); }
    const logDir = path.join(app.getPath('userData'), 'agent-logs'); fs.mkdirSync(logDir, { recursive: true });
    fs.appendFileSync(path.join(logDir, 'topics.log'), `${new Date().toISOString()} · model ${topics.MODEL} · ${dur} dtk · ${style ? style.slug : '-'} · ${genre} · domain ${r.domain ? r.domain.id : '-'} · ${r.seconds} dtk · ${r.ok ? '3 opsi' : `gagal: ${scrub(r.error, readKey())}`}${r.count > 3 ? ` (model memberi ${r.count})` : ''}${r.kind ? ` · ${r.kind} · ${r.calls} panggilan, ${(r.dropped || []).length} opsi ditolak${(r.durations || []).length ? ` · durasi ${r.durations.join('/')} dtk` : ''}` : r.retried ? ' · diulang sekali (kata terlarang)' : ''}\n`);
    return r;
  } finally { topicsBusy = false; }
});
ipcMain.handle('agent:stop', () => { if (!agentJob) return false; killTree(agentJob.p); return true; });
ipcMain.handle('agent:running', () => (agentJob ? agentJob.slug : null));
ipcMain.handle('settings:save', (_e, s) => {
  const cur = settings(), next = { ...cur, ...(s || {}), genreByStyle: { ...cur.genreByStyle, ...((s && s.genreByStyle) || {}) } };
  if (s && 'repoRoot' in s && !setup.isRepo(String(s.repoRoot || '').trim())) next.repoRoot = cur.repoRoot;   // never save a folder that is not the library
  const out = saveSettings(app.getPath('userData'), next); refreshRoot(); return out;
});

// —— first-run setup: the library folder and what the machine has (booleans and versions only) ——
const setupStatus = (dir = ROOT) => {
  const cli = cliPath(), auth = cli && fs.existsSync(cli) ? authStatus(cli) : null;
  return {
    needed: setup.needsSetup({ settingsExists: settingsExists(app.getPath('userData')), root: ROOT }),
    root: ROOT, candidate: dir || setup.DEFAULT_REPO, defaultRepo: setup.DEFAULT_REPO, packaged: app.isPackaged, userData: app.getPath('userData'),
    checks: setup.checks(dir || setup.DEFAULT_REPO, { bash: bashPath(), cli: cli && fs.existsSync(cli) ? cli : null, auth, key: keyPresent() }),
  };
};
ipcMain.handle('setup:status', (_e, dir) => setupStatus(typeof dir === 'string' && dir.trim() ? path.resolve(dir.trim()) : undefined));
ipcMain.handle('setup:pick', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Pilih folder repo AnimasiKita', defaultPath: ROOT || setup.DEFAULT_REPO, properties: ['openDirectory'] });
  return r.canceled || !r.filePaths[0] ? null : r.filePaths[0];
});
ipcMain.handle('setup:save', (_e, dir) => {
  const d = path.resolve(String(dir || '').trim() || setup.DEFAULT_REPO);
  if (!setup.isRepo(d)) return { ok: false, error: `Bukan folder repo AnimasiKita (butuh ${setup.MARKERS.join(', ')}).`, status: setupStatus(d) };
  saveSettings(app.getPath('userData'), { ...settings(), repoRoot: d }); refreshRoot();
  return { ok: true, status: setupStatus() };
});   // a partial save (the wizard's model, one style's genre) keeps the rest
ipcMain.handle('settings:key', () => keyPresent());

// —— Preview and Aset Library ——
// The film page is served from the repo on 127.0.0.1 by core/render/serve.mjs (the same server every render uses) and shown in a frame;
// what the studio adds goes to films/<id>/studio/scene.json (lib/scene.cjs), which the page's hook reads in the preview and in renders.
let preview = null;                                                   // { root, server, port }
async function previewServer() {
  if (preview && preview.root === ROOT) return preview;
  if (preview) { preview.server.close(); preview = null; }
  const { serve } = await import(pathToFileURL(path.join(ROOT, 'core', 'render', 'serve.mjs')).href);
  const { server, port } = await serve(ROOT);
  preview = { root: ROOT, server, port };
  return preview;
}
// the repo's catalog: the same file the page reads (the packaged app's own copy only when the repo has none)
const catalog = () => { const f = path.join(ROOT, 'app', 'preview', 'catalog.json'); return sceneLib.loadCatalog(fs.existsSync(f) ? f : sceneLib.CATALOG_FILE); };
const sceneDir = id => { if (!ROOT) throw new Error(noRoot()); return filmDir(ROOT, id); };
const notBuilding = id => { if (job && job.id === id) throw new Error('build film ini sedang berjalan: tunggu sampai selesai'); };
const sceneOp = fn => async (_e, id, ...a) => {
  try { const dir = sceneDir(id), cat = catalog(); return { ok: true, scene: fn(dir, cat, ...a) }; } catch (err) { return { ok: false, error: err.message }; }
};
ipcMain.handle('preview:open', async (_e, id) => {
  try {
    const dir = sceneDir(id), { port } = await previewServer();
    return { ok: true, url: `http://127.0.0.1:${port}/films/${encodeURIComponent(id)}/index.html?studio=1&n=1`, style: sceneLib.filmStyle(dir), hook: sceneLib.hasHook(dir), scene: sceneLib.readScene(dir, catalog()) };
  } catch (err) { return { ok: false, error: err.message }; }
});
ipcMain.handle('scene:get', sceneOp((dir, cat) => sceneLib.readScene(dir, cat)));
ipcMain.handle('scene:insert', sceneOp((dir, cat, req = {}) => {
  notBuilding(path.basename(dir));
  const { scene } = sceneLib.insertAsset(sceneLib.readScene(dir, cat), cat, req, sceneLib.filmStyle(dir));
  return sceneLib.writeScene(dir, scene, cat);
}));
ipcMain.handle('scene:update', sceneOp((dir, cat, assetId, patch) => { notBuilding(path.basename(dir)); return sceneLib.writeScene(dir, sceneLib.updateAsset(sceneLib.readScene(dir, cat), cat, assetId, patch), cat); }));
ipcMain.handle('scene:remove', sceneOp((dir, cat, assetId) => { notBuilding(path.basename(dir)); return sceneLib.writeScene(dir, sceneLib.removeAsset(sceneLib.readScene(dir, cat), cat, assetId), cat); }));
ipcMain.handle('scene:view', sceneOp((dir, cat, view) => { notBuilding(path.basename(dir)); return sceneLib.writeScene(dir, sceneLib.setView(sceneLib.readScene(dir, cat), cat, view), cat); }));
ipcMain.handle('assets:list', () => { try { return { ok: true, ...sceneLib.listCatalog(catalog()) }; } catch (err) { return { ok: false, error: err.message }; } });
// thumbnails: rendered once per style in a hidden window (app/preview/thumbs.html), cached as PNGs in <userData>/thumbs/ and made
// again when the catalog entry, the style's engine or the thumbnail page changes
const thumbJobs = new Map();
function thumbKey(entry) {
  const mt = f => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
  const eng = path.join(ROOT, 'styles', entry.style, 'engine');
  return crypto.createHash('sha1').update(JSON.stringify([entry, mt(path.join(eng, entry.module)), mt(path.join(eng, 'world.js')),
    mt(path.join(ROOT, 'app', 'preview', 'thumbs.js')), mt(path.join(ROOT, 'app', 'preview', 'studio-hook.js'))])).digest('hex').slice(0, 12);
}
async function renderThumbs(style) {
  const { port } = await previewServer();
  const w = new BrowserWindow({ show: false, width: 256, height: 256, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  try {
    await w.loadURL(`http://127.0.0.1:${port}/app/preview/thumbs.html?style=${encodeURIComponent(style)}`);
    for (let i = 0; i < 1200 && !(await w.webContents.executeJavaScript('!!window.THUMBS_DONE')); i++) await new Promise(r => setTimeout(r, 100));
    return await w.webContents.executeJavaScript('({ thumbs: window.THUMBS || {}, errors: window.THUMBS_ERRORS || {} })');
  } finally { w.destroy(); }
}
ipcMain.handle('assets:thumbs', async (_e, style) => {
  try {
    if (!ROOT) throw new Error(noRoot());
    const cat = catalog(), list = cat.assets.filter(a => a.style === style);
    if (!list.length) throw new Error(`no style "${style}" in the library`);
    const dir = path.join(app.getPath('userData'), 'thumbs'); fs.mkdirSync(dir, { recursive: true });
    const file = e => path.join(dir, `${e.style}__${e.id}__${thumbKey(e)}.png`);
    if (list.some(e => !fs.existsSync(file(e)))) {
      if (!thumbJobs.has(style)) thumbJobs.set(style, renderThumbs(style).finally(() => thumbJobs.delete(style)));
      const { thumbs, errors } = await thumbJobs.get(style);
      for (const e of list) if (thumbs[e.id]) {
        for (const old of fs.readdirSync(dir)) if (old.startsWith(`${e.style}__${e.id}__`)) fs.rmSync(path.join(dir, old), { force: true });
        fs.writeFileSync(file(e), Buffer.from(thumbs[e.id].split(',')[1], 'base64'));
      }
      if (Object.keys(errors).length) console.warn('thumbnails:', JSON.stringify(errors).slice(0, 400));
    }
    const out = {};
    for (const e of list) if (fs.existsSync(file(e))) out[e.id] = 'data:image/png;base64,' + fs.readFileSync(file(e)).toString('base64');
    return { ok: true, thumbs: out };
  } catch (err) { return { ok: false, error: err.message }; }
});

function createWindow() {
  win = new BrowserWindow({
    width: 1240, height: 820, minWidth: 900, minHeight: 600, title: 'Render Studio · AnimasiKita', backgroundColor: '#f4f1ec',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', ev => ev.preventDefault());
  if (process.env.STUDIO_DEV_URL) win.loadURL(process.env.STUDIO_DEV_URL);
  else win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (job) killTree(job.p);
  if (agentJob) killTree(agentJob.p);
  if (preview) preview.server.close();
  app.quit();
});
