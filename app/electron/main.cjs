// Render Studio, main process: discovers films, runs a film's build.sh in Git Bash, streams its log, reports coverage and the MP4.
// The renderer only ever names a film by id and an action; every path is resolved here.
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const { discoverFilms, filmDir, latestMp4, duration, VO_DIR } = require('./lib/films.cjs');
const { runCoverage } = require('./lib/coverage.cjs');
const { mediaReport } = require('./lib/media.cjs');
const { findGitBash, readKey, keyPresent, buildEnv, scrub } = require('./lib/env.cjs');
const { loadSettings, saveSettings } = require('./lib/settings.cjs');

const ROOT = path.resolve(process.env.ANIMASIKITA_ROOT || path.join(__dirname, '..', '..'));   // the library: app/ sits in it
if (process.env.STUDIO_USER_DATA) app.setPath('userData', path.resolve(process.env.STUDIO_USER_DATA));   // tests: a throwaway profile

let win = null, job = null;                                          // one build at a time
const settings = () => loadSettings(app.getPath('userData'));
const bashPath = () => settings().bashPath || findGitBash();

function filmCoverage(dir, voDir) { return voDir ? runCoverage(ROOT, dir, voDir) : null; }

function listFilms() {
  return discoverFilms(ROOT).map(f => ({
    id: f.id, name: f.name, dur: f.dur,
    mp4: f.mp4 ? { name: f.mp4.name, size: f.mp4.size, mtimeMs: f.mp4.mtimeMs } : null,
    voices: f.voiceDirs.map(v => v.voice),
    coverage: f.voiceDirs.length ? { ...strip(filmCoverage(f.dir, f.voiceDirs[0].dir)), voice: f.voiceDirs[0].voice } : null,   // the newest timeline
  }));
}
const strip = c => { if (!c) return c; const { raw, ...rest } = c; return rest; };

ipcMain.handle('films:list', () => listFilms());
ipcMain.handle('film:report', async (_e, id, voice, withMedia = true) => {
  const dir = filmDir(ROOT, id);
  const mp4 = latestMp4(dir);
  const coverage = strip(filmCoverage(dir, VO_DIR[voice] || 'vo'));
  const media = withMedia && mp4 ? await mediaReport(mp4.path) : null;
  return { id, dur: duration(dir), coverage, mp4: mp4 ? { name: mp4.name, size: mp4.size, mtimeMs: mp4.mtimeMs } : null, media };
});
ipcMain.handle('film:open', (_e, id, what) => {
  const dir = filmDir(ROOT, id);
  if (what === 'folder') return shell.openPath(dir);
  const mp4 = latestMp4(dir);
  return mp4 ? shell.openPath(mp4.path) : 'no MP4 yet';
});

ipcMain.handle('build:run', (e, id, opts) => {
  if (job) return { ok: false, error: 'a build is already running' };
  const dir = filmDir(ROOT, id);                                     // throws on an unknown id
  const bash = bashPath();
  if (!bash) return { ok: false, error: 'Git Bash not found: set its path in Settings' };
  const key = readKey(), send = (ch, ...a) => { if (!e.sender.isDestroyed()) e.sender.send(ch, ...a); };
  const env = buildEnv(process.env, opts || {}, settings(), key);
  const rel = path.relative(ROOT, path.join(dir, 'build.sh')).split(path.sep).join('/');
  const flags = ['TTS', 'ASR_STRICT', 'NARR_STRICT', 'VOICE_ONLY', 'EL_VOICE', 'EL_SPEED'].filter(k => env[k] !== undefined).map(k => `${k}=${env[k]}`).join(' ');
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
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(job.p.pid), '/T', '/F'], { windowsHide: true });   // the whole tree: bash, python, node
  else job.p.kill('SIGTERM');
  return true;
});
ipcMain.handle('build:running', () => (job ? job.id : null));

ipcMain.handle('settings:get', () => ({ ...settings(), detectedBash: findGitBash(), keyPresent: keyPresent(), root: ROOT }));
ipcMain.handle('settings:save', (_e, s) => saveSettings(app.getPath('userData'), s));
ipcMain.handle('settings:key', () => keyPresent());

function createWindow() {
  win = new BrowserWindow({
    width: 1240, height: 820, minWidth: 900, minHeight: 600, title: 'Render Studio · AnimasiKita', backgroundColor: '#f4f1ec',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', ev => ev.preventDefault());
  if (process.env.STUDIO_DEV_URL) win.loadURL(process.env.STUDIO_DEV_URL);
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (job && process.platform === 'win32') spawn('taskkill', ['/pid', String(job.p.pid), '/T', '/F'], { windowsHide: true });
  app.quit();
});
