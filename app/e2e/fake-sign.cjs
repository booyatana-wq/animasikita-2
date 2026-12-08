// A stand-in for a certificate issuer's signing tool, for checking the dist hook without a certificate:
// SIGN_MODE=command SIGN_COMMAND="node e2e/fake-sign.cjs {file}" FAKE_SIGN_LOG=<file> npm run dist  → one line per file electron-builder signs.
// It changes nothing in the file.
const fs = require('fs');
const f = process.argv[2];
if (!f || !fs.existsSync(f)) { console.error('fake-sign: no such file'); process.exit(2); }
fs.appendFileSync(process.env.FAKE_SIGN_LOG, `${require('path').basename(f)}\t${fs.statSync(f).size}\n`);
