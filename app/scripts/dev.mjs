// npm run dev: the Vite dev server (hot reload for the window) and Electron pointed at it; closing the window stops both.
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url)), appDir = path.join(here, '..');
const electron = createRequire(import.meta.url)('electron');            // the path to electron.exe
const server = await createServer({ root: appDir, configFile: path.join(appDir, 'vite.config.mjs') });
await server.listen();
const url = server.resolvedUrls.local[0];
console.log(`[dev] renderer at ${url}`);
const p = spawn(electron, [appDir], { stdio: 'inherit', env: { ...process.env, STUDIO_DEV_URL: url } });
p.on('close', async code => { await server.close(); process.exit(code ?? 0); });
