// The headless agent (Claude Code CLI, `claude -p`) for the New Film wizard: finding the binary, its login state, its environment,
// and turning its stream-json output into a readable log. Billing: the agent must run on the user's Claude subscription (Pro),
// never on a paid API key, so the environment it gets has no ANTHROPIC_API_KEY / ANTHROPIC_AUTH_TOKEN, and a login that is an
// API key is refused. The ElevenLabs key is not in its environment either (tools/with_el_key.sh hands it to one build command).
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const isScript = p => /\.(mjs|cjs|js)$/i.test(p || '');           // a Node script (the e2e's fake CLI) runs through Electron's Node

// candidate binaries: the native installer, the npm package's exe, then claude.exe on PATH (never the npm .cmd shim: it needs a shell)
function findClaude(env = process.env, exists = fs.existsSync) {
  const c = [];
  if (env.USERPROFILE) c.push(path.join(env.USERPROFILE, '.local', 'bin', 'claude.exe'));
  if (env.APPDATA) c.push(path.join(env.APPDATA, 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe'));
  if (env.HOME) c.push(path.join(env.HOME, '.local', 'bin', 'claude'));
  for (const dir of (env.PATH || env.Path || '').split(path.delimiter)) if (dir) c.push(path.join(dir, process.platform === 'win32' ? 'claude.exe' : 'claude'));
  return c.map(p => path.normalize(p)).find(p => exists(p)) || null;
}

// how to start the CLI: [command, args prefix, extra env]
function command(cli) {
  if (isScript(cli)) return [process.execPath, [cli], { ELECTRON_RUN_AS_NODE: '1' }];
  return [cli, [], {}];
}

const DROP = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_BASE_URL', 'ELEVENLABS_API_KEY', 'CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_SSE_PORT'];
// the agent's environment: the user's, minus paid-API credentials, the ElevenLabs key and this app's own session markers. Pure.
function agentEnv(base, extra = {}) {
  const env = { ...base };
  for (const k of DROP) delete env[k];
  for (const k of Object.keys(env)) if (/^CLAUDE_CODE_.*(SESSION|ENTRYPOINT|SSE)/.test(k)) delete env[k];
  return { ...env, ...extra, PYTHONUTF8: '1' };
}

// `claude auth status` → { ok, loggedIn, subscription } (booleans only reach the UI). An API-key login does not count.
function parseAuth(stdout) {
  let j = null; try { j = JSON.parse(String(stdout || '').trim()); } catch { /* not JSON */ }
  if (!j || typeof j !== 'object') return { ok: false, loggedIn: false, subscription: false };
  const method = String(j.authMethod || '');
  const loggedIn = j.loggedIn === true;
  const apiKey = /api[_-]?key|console/i.test(method) || j.apiKeySource != null && j.apiKeySource !== 'none' && j.apiKeySource !== '';
  const subscription = loggedIn && !apiKey && method !== 'none';
  return { ok: subscription, loggedIn, subscription };
}
function authStatus(cli, base = process.env) {
  if (!cli || !fs.existsSync(cli)) return { ok: false, loggedIn: false, subscription: false, cli: false };
  const [cmd, pre, extra] = command(cli);
  const r = spawnSync(cmd, [...pre, 'auth', 'status'], { env: agentEnv(base, extra), encoding: 'utf8', windowsHide: true, timeout: 20000 });
  return { ...parseAuth(r.stdout), cli: true };
}
function version(cli, base = process.env) {
  if (!cli || !fs.existsSync(cli)) return null;
  const [cmd, pre, extra] = command(cli);
  const r = spawnSync(cmd, [...pre, '--version'], { env: agentEnv(base, extra), encoding: 'utf8', windowsHide: true, timeout: 20000 });
  return (r.stdout || '').trim().split(/\r?\n/)[0] || null;
}

// fetching the web from the shell (the web tools are off for every run): blocked as well when a run must not research (noWeb,
// a Bagaimana Jika film without WHATIF_RESEARCH): the hypothetical film is written from imagination and labelled illustrations
const NO_WEB = 'Bash(curl:*) Bash(curl) Bash(wget:*) Bash(wget) Bash(Invoke-WebRequest:*) Bash(Invoke-RestMethod:*) Bash(iwr:*) Bash(irm:*)';
// the CLI arguments for one headless run (the brief goes in on stdin)
function agentArgs({ model, resume, noWeb = false } = {}) {
  const a = ['-p', '--output-format', 'stream-json', '--verbose',
    '--permission-mode', 'acceptEdits',
    '--allowedTools', 'Bash Read Write Edit Glob Grep TodoWrite',
    '--disallowedTools', `Bash(git push:*) Bash(git push) WebFetch WebSearch${noWeb ? ' ' + NO_WEB : ''}`];
  if (model) a.push('--model', model);
  if (resume) a.push('--resume', resume);
  return a;
}

// stream-json lines → readable log text. Keeps a little state (tool names by id); returns '' for lines with nothing to show.
function makeFormatter() {
  const tools = new Map();
  const clip = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n) + ` … (+${s.length - n})` : s; };
  const toolLine = u => {
    const i = u.input || {};
    const arg = i.command || i.file_path || i.pattern || i.path || i.description || '';
    return `▸ ${u.name}${arg ? ': ' + clip(String(arg).replace(/\s+/g, ' '), 220) : ''}\n`;
  };
  return line => {
    const s = String(line).trim(); if (!s) return '';
    let m; try { m = JSON.parse(s); } catch { return s + '\n'; }
    if (m.type === 'system' && m.subtype === 'init') return `[agent] mulai · model ${m.model || '?'} · cwd ${m.cwd || ''}\n`;
    if (m.type === 'assistant' && m.message && Array.isArray(m.message.content)) {
      let out = '';
      for (const c of m.message.content) {
        if (c.type === 'text' && c.text.trim()) out += c.text.trim() + '\n';
        else if (c.type === 'tool_use') { tools.set(c.id, c.name); out += toolLine(c); }
      }
      return out;
    }
    if (m.type === 'user' && m.message && Array.isArray(m.message.content)) {
      let out = '';
      for (const c of m.message.content) if (c.type === 'tool_result') {
        const body = Array.isArray(c.content) ? c.content.map(x => x.text || '').join('') : String(c.content ?? '');
        const last = body.trim().split(/\r?\n/).filter(Boolean).slice(-3).join('\n    ');
        if (last) out += `  ${c.is_error ? '✗' : '↳'} ${clip(last, 400)}\n`;
      }
      return out;
    }
    if (m.type === 'result') return `[agent] selesai · ${m.is_error ? 'GAGAL' : 'ok'} · ${m.num_turns ?? '?'} langkah · ${Math.round((m.duration_ms || 0) / 1000)} dtk${m.result ? '\n' + clip(m.result, 4000) : ''}\n`;
    return '';
  };
}

// the session id from the stream's init line (to resume a stopped run), or null
function sessionId(line) {
  const s = String(line); if (!s.includes('"init"')) return null;
  try { const m = JSON.parse(s); return m.type === 'system' && m.subtype === 'init' && /^[0-9a-f-]{36}$/.test(m.session_id || '') ? m.session_id : null; } catch { return null; }
}
// the subscription's usage limit, as the CLI reports it ("You've hit your 5-hour limit · resets 1:10am ..."), or null
const usageLimit = text => (String(text || '').match(/hit your [^\n]*limit[^\n]*/i) || [null])[0];

module.exports = { NO_WEB, sessionId, usageLimit, findClaude, command, agentEnv, parseAuth, authStatus, version, agentArgs, makeFormatter, isScript };
