// Code signing for `npm run dist` (electron-builder calls sign() once per file: the app exe, the uninstaller, the installer, the portable exe).
// Chosen by environment variables, so nothing about the certificate is kept in the repo:
//   SIGN_MODE unset or "none"  unsigned, as before (default). SIGN_REQUIRED=1 makes this an error, for a release build.
//   SIGN_MODE=store            signtool.exe with a certificate in the Windows certificate store or on a USB token, picked by its thumbprint
//                              SIGN_CERT_SHA1. A token's PIN is asked by the token's own driver, never by this script. SIGNTOOL: path to
//                              signtool.exe (Windows SDK); without it the newest one under Windows Kits\10\bin is used.
//   SIGN_MODE=command          SIGN_COMMAND, one command line in which {file} stands for the file to sign: the cloud signing tool of the
//                              certificate's issuer (since June 2023 an OV/EV key lives on a token or in the issuer's cloud, not in a .pfx).
//                              Its credentials stay in that tool's own environment variables, which the command inherits. Never put a
//                              password or secret in SIGN_COMMAND itself: this script never prints the command line, but a process list can show it.
//   SIGN_TIMESTAMP             RFC 3161 timestamp server (default http://timestamp.digicert.com): the signature stays valid after the certificate expires.
// The log shows only the mode and the file name. Check the result with `npm run sign:verify`.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const TIMESTAMP = 'http://timestamp.digicert.com';

function findSigntool(env = process.env) {
  if (env.SIGNTOOL) return fs.existsSync(env.SIGNTOOL) ? env.SIGNTOOL : null;
  const kits = path.join(env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Windows Kits', '10', 'bin');
  let dirs = [];
  try { dirs = fs.readdirSync(kits).filter(d => /^\d+\.\d+\.\d+\.\d+$/.test(d)); } catch { return null; }
  const num = d => d.split('.').map(Number);
  dirs.sort((a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; });
  for (const d of dirs) { const f = path.join(kits, d, 'x64', 'signtool.exe'); if (fs.existsSync(f)) return f; }
  return null;
}

// what to do for one file: { skip } | { mode, cmd, args } | { mode, shell }; throws on a configuration that cannot sign
function plan(env, file, { name = 'AnimasiKita Studio', site = '', signtool = null } = {}) {
  const mode = String(env.SIGN_MODE || 'none').trim().toLowerCase();
  const ts = env.SIGN_TIMESTAMP || TIMESTAMP;
  if (mode === 'none' || mode === '') {
    if (env.SIGN_REQUIRED === '1') throw new Error('SIGN_REQUIRED=1 but SIGN_MODE is not set: this release build would be unsigned');
    return { skip: true };
  }
  if (mode === 'store') {
    const sha1 = String(env.SIGN_CERT_SHA1 || '').replace(/\s/g, '').toUpperCase();
    if (!/^[0-9A-F]{40}$/.test(sha1)) throw new Error('SIGN_MODE=store needs SIGN_CERT_SHA1, the certificate thumbprint (40 hex characters)');
    if (!signtool) throw new Error('signtool.exe not found: install the Windows SDK (Signing Tools) or set SIGNTOOL to its path');
    const args = ['sign', '/sha1', sha1, '/fd', 'sha256', '/tr', ts, '/td', 'sha256', '/d', name];
    if (site) args.push('/du', site);
    args.push(file);
    return { mode, cmd: signtool, args };
  }
  if (mode === 'command') {
    const c = String(env.SIGN_COMMAND || '');
    if (!c.includes('{file}')) throw new Error('SIGN_MODE=command needs SIGN_COMMAND with {file} where the file to sign goes');
    return { mode, shell: c.split('{file}').join(`"${file}"`) };
  }
  throw new Error(`unknown SIGN_MODE "${mode}" (none, store or command)`);
}

let saidUnsigned = false;
async function sign(config) {
  const file = config.path;
  const p = plan(process.env, file, { name: config.name || undefined, site: config.site || '', signtool: process.env.SIGN_MODE === 'store' ? findSigntool() : null });
  if (p.skip) { if (!saidUnsigned) { saidUnsigned = true; console.log('  • sign: SIGN_MODE not set, the build is unsigned'); } return; }
  const r = p.cmd ? spawnSync(p.cmd, p.args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    : spawnSync(p.shell, { shell: true, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  if (r.status !== 0) {
    const tail = String(r.stderr || r.stdout || r.error?.message || '').trim().split(/\r?\n/).slice(-3).join(' | ');
    throw new Error(`sign (${p.mode}) failed for ${path.basename(file)}: exit ${r.status}${tail ? ': ' + tail : ''}`);
  }
  console.log(`  • sign: ${path.basename(file)} signed (${p.mode})`);
}

module.exports = { sign, plan, findSigntool, TIMESTAMP };
