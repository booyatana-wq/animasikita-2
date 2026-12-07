import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { loadSettings, saveSettings, MODELS } = require('../electron/lib/settings.cjs');
const { validate } = require('../electron/lib/brief.cjs');
const { agentArgs } = require('../electron/lib/agent.cjs');

describe('agent model', () => {
  it('offers Sonnet (default), Haiku and Opus with their labels', () => {
    expect(MODELS).toEqual([
      { id: 'claude-sonnet-5-5', label: 'Sonnet (hemat, direkomendasikan)' },
      { id: 'claude-haiku-5-5', label: 'Haiku (sangat hemat)' },
      { id: 'claude-opus-5-5', label: 'Opus (kuat, untuk look baru)' },
    ]);
  });
  it('persists the choice in settings.json, rejects unknown ids, defaults to Sonnet', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-model-'));
    expect(loadSettings(dir).agentModel).toBe('claude-sonnet-5-5');                       // no file yet
    saveSettings(dir, { ...loadSettings(dir), agentModel: 'claude-opus-5-5' });
    expect(JSON.parse(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8')).agentModel).toBe('claude-opus-5-5');
    expect(loadSettings(dir).agentModel).toBe('claude-opus-5-5');                         // survives a reload
    saveSettings(dir, { ...loadSettings(dir), agentModel: 'claude-sonnet-4-20250514' });  // retired / unknown → default
    expect(loadSettings(dir).agentModel).toBe('claude-sonnet-5-5');
    fs.rmSync(dir, { recursive: true, force: true });
  });
  it('the form carries the model; unknown ones are refused; missing means Sonnet', () => {
    const styles = [{ slug: 'kafekita-flat', name: 'KafeKita Flat' }];
    const form = { title: 'Simpan Biji Kopi', topic: 'Cara menyimpan biji kopi supaya segar.', dur: 30, style: 'kafekita-flat', voiceId: '2lcxSPWqG78QhJnKPyMX', speed: 1.1, preset: 'draft' };
    expect(validate({ ...form, model: 'claude-haiku-5-5' }, styles).model).toBe('claude-haiku-5-5');
    expect(validate(form, styles).model).toBe('claude-sonnet-5-5');
    expect(() => validate({ ...form, model: 'claude-haiku-4-5-20251022' }, styles)).toThrow(/Model tidak dikenal/);
  });
  it('passes --model to claude -p, also on resume', () => {
    const a = agentArgs({ model: 'claude-opus-5-5' });
    expect(a[a.indexOf('--model') + 1]).toBe('claude-opus-5-5');
    const r = agentArgs({ model: 'claude-haiku-5-5', resume: '688c72e0-ef40-45ae-b15c-e4472522a990' });
    expect(r).toEqual(expect.arrayContaining(['--model', 'claude-haiku-5-5', '--resume']));
  });
});
