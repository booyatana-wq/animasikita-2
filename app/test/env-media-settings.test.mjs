import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { buildEnv, scrub, findGitBash } = require('../electron/lib/env.cjs');
const { parseProbe, parseLoudness } = require('../electron/lib/media.cjs');
const { loadSettings, saveSettings } = require('../electron/lib/settings.cjs');

const KEY = 'test-key-not-real-0123456789';

describe('buildEnv', () => {
  const base = { PATH: 'x', ELEVENLABS_API_KEY: 'inherited', NARR_STRICT: '1', VOICE_ONLY: '1' };
  it('maps the controls to build.sh variables', () => {
    const e = buildEnv(base, { voice: 'elevenlabs', asrStrict: false, narrStrict: true, voiceOnly: true }, { voiceId: 'abc', speed: 1.1 }, KEY);
    expect(e).toMatchObject({ TTS: 'elevenlabs', ASR_STRICT: '0', NARR_STRICT: '1', VOICE_ONLY: '1', EL_VOICE: 'abc', EL_SPEED: '1.1', PATH: 'x' });
    expect(e.ELEVENLABS_API_KEY).toBe(KEY);
  });
  it('drops inherited switches the user turned off', () => {
    const e = buildEnv(base, { voice: 'elevenlabs', asrStrict: true, narrStrict: false, voiceOnly: false }, {}, KEY);
    expect(e.ASR_STRICT).toBeUndefined(); expect(e.NARR_STRICT).toBeUndefined(); expect(e.VOICE_ONLY).toBeUndefined();
  });
  it('SCRIPT_STRICT: only an explicit "off" reaches build.sh as 0; an inherited value is dropped', () => {
    expect(buildEnv({ ...base, SCRIPT_STRICT: '0' }, { voice: 'elevenlabs' }, {}, KEY).SCRIPT_STRICT).toBeUndefined();
    expect(buildEnv(base, { voice: 'elevenlabs', scriptStrict: true }, {}, KEY).SCRIPT_STRICT).toBeUndefined();
    expect(buildEnv(base, { voice: 'elevenlabs', scriptStrict: false }, {}, KEY).SCRIPT_STRICT).toBe('0');
  });
  it('gives the key only to the ElevenLabs engine, and only the one passed in', () => {
    expect(buildEnv(base, { voice: 'edge' }, {}, KEY).ELEVENLABS_API_KEY).toBeUndefined();
    expect(buildEnv(base, { voice: 'elevenlabs' }, {}, '').ELEVENLABS_API_KEY).toBeUndefined();
  });
});

describe('scrub', () => {
  it('removes the key from log text', () => {
    expect(scrub(`url?k=${KEY} and ${KEY}`, KEY)).toBe('url?k=[redacted] and [redacted]');
    expect(scrub('nothing here', '')).toBe('nothing here');
  });
});

describe('findGitBash', () => {
  it('prefers Program Files and never takes WSL bash', () => {
    const have = new Set(['C:\\Program Files\\Git\\bin\\bash.exe', 'C:\\Windows\\System32\\bash.exe']);
    expect(findGitBash({ ProgramFiles: 'C:\\Program Files', PATH: 'C:\\Windows\\System32' }, p => have.has(p))).toBe('C:\\Program Files\\Git\\bin\\bash.exe');
    expect(findGitBash({ PATH: 'C:\\Windows\\System32' }, p => have.has(p) && !p.startsWith('C:\\Program'))).toBeNull();
  });
  it('finds bash next to git.exe on PATH', () => {
    const have = new Set(['D:\\Tools\\Git\\cmd\\git.exe', 'D:\\Tools\\Git\\bin\\bash.exe']);
    expect(findGitBash({ PATH: 'D:\\Tools\\Git\\cmd' }, p => have.has(p))).toBe('D:\\Tools\\Git\\bin\\bash.exe');
  });
});

describe('media parsing', () => {
  it('summarises ffprobe JSON', () => {
    const j = { format: { duration: '40.000000', size: '18176186' }, streams: [
      { codec_type: 'video', codec_name: 'h264', width: 1080, height: 1920, r_frame_rate: '30/1' },
      { codec_type: 'audio', codec_name: 'aac', sample_rate: '48000', channels: 2 }] };
    expect(parseProbe(j)).toEqual({ duration: 40, sizeMB: 17.3, video: { codec: 'h264', width: 1080, height: 1920, fps: 30 }, audio: { codec: 'aac', sampleRate: 48000, channels: 2 } });
  });
  it('reads the ebur128 summary', () => {
    const err = `[Parsed_ebur128_0 @ 0x1] Summary:\n\n  Integrated loudness:\n    I:         -14.3 LUFS\n    Threshold: -24.4 LUFS\n\n  Loudness range:\n    LRA:         2.9 LU\n\n  True peak:\n    Peak:       -1.5 dBFS\n`;
    expect(parseLoudness(err)).toEqual({ integrated: -14.3, lra: 2.9, truePeak: -1.5 });
  });
});

describe('settings', () => {
  it('saves only known, valid fields and never a key', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-set-'));
    const s = saveSettings(dir, { voiceId: ' abc123 ', speed: '1.15', bashPath: 'C:\\Git\\bin\\bash.exe', ELEVENLABS_API_KEY: KEY });
    expect(s).toEqual({ repoRoot: '', voiceId: 'abc123', speed: 1.15, bashPath: 'C:\\Git\\bin\\bash.exe', cliPath: '', defaultStyle: 'kafekita-flat', defaultPreset: 'draft', agentTimeoutMin: 180, agentModel: 'claude-sonnet-5-5', genreByStyle: {} });
    expect(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8')).not.toContain(KEY);
    expect(loadSettings(dir)).toEqual(s);
    expect(saveSettings(dir, { speed: 3, voiceId: 'bad id!' })).toMatchObject({ speed: 1.1, voiceId: '2lcxSPWqG78QhJnKPyMX' });
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
