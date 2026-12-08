// npm run sign:verify — the Authenticode signature of every exe npm run dist made (installer, portable, the app and its uninstaller),
// as Windows sees it (PowerShell Get-AuthenticodeSignature). Prints status, signer and timestamp per file.
// Exit 1 when SIGN_REQUIRED=1 and a file is not "Valid"; otherwise an unsigned build is reported, not failed.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const files = [
  ...(fs.existsSync(dist) ? fs.readdirSync(dist).filter(f => f.endsWith('.exe')).map(f => path.join(dist, f)) : []),
  ...['AnimasiKita Studio.exe'].map(f => path.join(dist, 'win-unpacked', f)).filter(f => fs.existsSync(f)),
];
if (!files.length) { console.error('no exe in app/dist: run npm run dist first'); process.exit(1); }

// the file list goes in through an environment variable, one path per line (paths may hold spaces and other characters)
const ps = [
  "$ErrorActionPreference='Stop'",
  '$out = foreach ($f in $env:VERIFY_FILES.Split([char]10)) { $s = Get-AuthenticodeSignature -LiteralPath $f;',
  '  [pscustomobject]@{ file = $f; status = [string]$s.Status; signer = $(if ($s.SignerCertificate) { $s.SignerCertificate.Subject } else { "" });',
  '  thumbprint = $(if ($s.SignerCertificate) { $s.SignerCertificate.Thumbprint } else { "" }); timestamp = [bool]$s.TimeStamperCertificate } }',
  'ConvertTo-Json @($out) -Compress',
].join('\n');
const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', windowsHide: true, env: { ...process.env, VERIFY_FILES: files.join('\n') } });
if (r.status !== 0) { console.error(r.stderr || r.error?.message); process.exit(1); }
const rows = JSON.parse(r.stdout.trim());
for (const x of rows) console.log(`${x.status.padEnd(13)} ${path.basename(x.file)}${x.signer ? `  ·  ${x.signer}  ·  ${x.thumbprint}  ·  ${x.timestamp ? 'timestamped' : 'NO timestamp'}` : ''}`);
const bad = rows.filter(x => x.status !== 'Valid');
if (bad.length) console.log(`${bad.length} of ${rows.length} not signed with a trusted certificate${process.env.SIGN_REQUIRED === '1' ? '' : ' (SIGN_REQUIRED=1 makes this an error)'}`);
else console.log(`all ${rows.length} signed and valid`);
process.exit(bad.length && process.env.SIGN_REQUIRED === '1' ? 1 : 0);
