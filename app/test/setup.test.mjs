import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
const setup = require('../electron/lib/setup.cjs');
const { saveSettings, loadSettings, settingsExists } = require('../electron/lib/settings.cjs');

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'studio-setup-'));

describe('first-run setup: the library folder', () => {
  it('recognises the repo by its markers, rejects relative paths and other folders', () => {
    expect(setup.isRepo(ROOT)).toBe(true);
    expect(setup.isRepo(path.join(ROOT, 'app'))).toBe(false);
    expect(setup.isRepo('.')).toBe(false);
    expect(setup.isRepo('')).toBe(false);
    expect(setup.DEFAULT_REPO).toBe(path.win32.join('C:/', 'Project', 'AnimasiKita-2.0'));
  });
  it('resolves the root: ANIMASIKITA_ROOT, then settings.repoRoot, then (dev only) the repo app/ sits in', () => {
    const other = tmp();
    expect(setup.resolveRoot({ env: { ANIMASIKITA_ROOT: other }, settings: { repoRoot: ROOT } })).toBe(path.resolve(other));
    expect(setup.resolveRoot({ env: {}, settings: { repoRoot: ROOT }, packaged: true })).toBe(ROOT);
    expect(setup.resolveRoot({ env: {}, settings: { repoRoot: other }, packaged: false, devRoot: ROOT })).toBe(ROOT);   // invalid saved folder: dev fallback
    expect(setup.resolveRoot({ env: {}, settings: {}, packaged: true, devRoot: ROOT })).toBe(null);                      // packaged: never __dirname
  });
  it('needs setup without settings.json or without a valid root; tests with ANIMASIKITA_ROOT never do', () => {
    expect(setup.needsSetup({ settingsExists: false, root: ROOT, env: {} })).toBe(true);
    expect(setup.needsSetup({ settingsExists: true, root: null, env: {} })).toBe(true);
    expect(setup.needsSetup({ settingsExists: true, root: ROOT, env: {} })).toBe(false);
    expect(setup.needsSetup({ settingsExists: false, root: null, env: { ANIMASIKITA_ROOT: 'x' } })).toBe(false);
  });
  it('checklist: booleans and short details only, the key never', () => {
    const run = (cmd) => (cmd === 'node' ? 'v24.0.0' : cmd === 'ffmpeg' ? 'ffmpeg version 7.1 Copyright (c) 2000-2025' : 'Python 3.12.0');
    const c = setup.checks(ROOT, { bash: 'C:\Git\bin\bash.exe', cli: 'C:\claude.exe', auth: { ok: true }, key: true, run });
    const by = id => c.find(x => x.id === id);
    expect(c.map(x => x.id)).toEqual(['repo', 'cli', 'auth', 'key', 'bash', 'node', 'ffmpeg', 'venv']);
    expect(by('repo').ok).toBe(true); expect(by('auth').ok).toBe(true); expect(by('key').detail).toBe('ada'); expect(by('ffmpeg').detail).toBe('ffmpeg version 7.1');
    const none = setup.checks(tmp(), { bash: null, cli: null, auth: null, key: false, run: () => null });
    expect(none.every(x => !x.ok)).toBe(true);
    expect(JSON.stringify(none)).not.toMatch(/sk_|ELEVENLABS_API_KEY=/);
  });
});

describe('settings: repoRoot in the one settings.json', () => {
  it('stores an absolute repoRoot, drops a relative one, reports whether settings.json exists', () => {
    const dir = tmp();
    expect(settingsExists(dir)).toBe(false);
    saveSettings(dir, { repoRoot: ROOT });
    expect(settingsExists(dir)).toBe(true); expect(loadSettings(dir).repoRoot).toBe(ROOT);
    saveSettings(dir, { repoRoot: 'relative/path' });
    expect(loadSettings(dir).repoRoot).toBe('');
  });
});
