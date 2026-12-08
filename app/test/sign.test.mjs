// Code signing for npm run dist (app/scripts/sign.cjs): the plan per mode, the errors, and the electron-builder hook in package.json.
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
const S = require('../scripts/sign.cjs');
const pkg = require('../package.json');

const FILE = 'C:\\x\\dist\\AnimasiKita-Studio-Setup-0.2.0-x64.exe';
const SHA = 'ab'.repeat(20);

describe('sign plan', () => {
  it('no SIGN_MODE: unsigned, as before; SIGN_REQUIRED=1 refuses', () => {
    expect(S.plan({}, FILE)).toEqual({ skip: true });
    expect(S.plan({ SIGN_MODE: 'none' }, FILE)).toEqual({ skip: true });
    expect(() => S.plan({ SIGN_REQUIRED: '1' }, FILE)).toThrow(/SIGN_REQUIRED=1/);
  });
  it('store: signtool by thumbprint, SHA-256 file digest and RFC 3161 timestamp', () => {
    const p = S.plan({ SIGN_MODE: 'store', SIGN_CERT_SHA1: SHA.toLowerCase().replace(/(..)/g, '$1 ') }, FILE, { name: 'AnimasiKita Studio', site: 'https://example.test', signtool: 'C:\\sdk\\signtool.exe' });
    expect(p.cmd).toBe('C:\\sdk\\signtool.exe');
    expect(p.args).toEqual(['sign', '/sha1', SHA.toUpperCase(), '/fd', 'sha256', '/tr', S.TIMESTAMP, '/td', 'sha256', '/d', 'AnimasiKita Studio', '/du', 'https://example.test', FILE]);
    expect(S.plan({ SIGN_MODE: 'store', SIGN_CERT_SHA1: SHA, SIGN_TIMESTAMP: 'http://ts.example.test' }, FILE, { signtool: 's.exe' }).args).toContain('http://ts.example.test');
  });
  it('store: refuses a bad thumbprint or a missing signtool', () => {
    expect(() => S.plan({ SIGN_MODE: 'store', SIGN_CERT_SHA1: '123' }, FILE, { signtool: 's.exe' })).toThrow(/thumbprint/);
    expect(() => S.plan({ SIGN_MODE: 'store', SIGN_CERT_SHA1: SHA }, FILE, { signtool: null })).toThrow(/signtool.exe not found/);
  });
  it('command: the issuer\'s tool with {file} quoted; needs {file}', () => {
    expect(S.plan({ SIGN_MODE: 'command', SIGN_COMMAND: 'smctl sign --input {file} --verbose' }, FILE)).toEqual({ mode: 'command', shell: `smctl sign --input "${FILE}" --verbose` });
    expect(() => S.plan({ SIGN_MODE: 'command', SIGN_COMMAND: 'smctl sign' }, FILE)).toThrow(/\{file\}/);
    expect(() => S.plan({ SIGN_MODE: 'pfx' }, FILE)).toThrow(/unknown SIGN_MODE/);
  });
  it('findSigntool: SIGNTOOL wins; else the newest SDK under Windows Kits', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kits-'));
    try {
      const bin = path.join(root, 'Windows Kits', '10', 'bin');
      for (const v of ['10.0.19041.0', '10.0.26100.0', '10.0.22621.0']) { fs.mkdirSync(path.join(bin, v, 'x64'), { recursive: true }); fs.writeFileSync(path.join(bin, v, 'x64', 'signtool.exe'), ''); }
      expect(S.findSigntool({ 'ProgramFiles(x86)': root })).toBe(path.join(bin, '10.0.26100.0', 'x64', 'signtool.exe'));
      const own = path.join(root, 'my-signtool.exe'); fs.writeFileSync(own, '');
      expect(S.findSigntool({ SIGNTOOL: own, 'ProgramFiles(x86)': root })).toBe(own);
      expect(S.findSigntool({ SIGNTOOL: path.join(root, 'missing.exe') })).toBe(null);
      expect(S.findSigntool({ 'ProgramFiles(x86)': path.join(root, 'none') })).toBe(null);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
  });
});

describe('the dist build uses the hook', () => {
  it('package.json: version 0.2.0, sign hook, SHA-256 only, sign:verify', () => {
    expect(pkg.version).toBe('0.2.0');
    expect(pkg.build.win.signtoolOptions).toEqual({ sign: './scripts/sign.cjs', signingHashAlgorithms: ['sha256'] });
    expect(pkg.scripts['sign:verify']).toBe('node scripts/verify-sign.mjs');
    expect(typeof S.sign).toBe('function');                         // electron-builder takes the named export "sign"
  });
  it('the hook never writes a secret: no SIGN_COMMAND or thumbprint in what it prints', async () => {
    const out = [], log = console.log; console.log = (...a) => out.push(a.join(' '));
    const env = { ...process.env };
    try {
      process.env.SIGN_MODE = 'command';
      process.env.SIGN_COMMAND = `node -e "process.exit(0)" -- SECRET-TOKEN-123 {file}`;
      await S.sign({ path: FILE, name: 'AnimasiKita Studio', site: '' });
      process.env.SIGN_COMMAND = `node -e "process.exit(3)" -- SECRET-TOKEN-123 {file}`;
      await expect(S.sign({ path: FILE })).rejects.toThrow(/exit 3/);
    } finally { console.log = log; process.env = env; }
    expect(out.join('\n')).toMatch(/AnimasiKita-Studio-Setup-0.2.0-x64.exe signed \(command\)/);
    expect(out.join('\n')).not.toMatch(/SECRET-TOKEN-123/);
  });
});
