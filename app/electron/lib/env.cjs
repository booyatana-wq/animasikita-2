// Git Bash, the ElevenLabs key and the build's environment.
// The key is read here and handed to the build's child process as an environment variable, nothing else: it is never returned
// to the renderer, written to a file or put in a log (the log stream is also scrubbed of it, in case a tool ever echoes it).
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const KEY = 'ELEVENLABS_API_KEY';

// Git for Windows' bash (not WSL's C:\Windows\System32\bash.exe): the usual install folders, then next to git.exe on PATH
function findGitBash(env = process.env, exists = fs.existsSync) {
  const cands = [];
  for (const base of [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'Programs')]) if (base) cands.push(path.join(base, 'Git', 'bin', 'bash.exe'));
  for (const dir of (env.PATH || env.Path || '').split(path.delimiter)) {
    if (!dir) continue;
    if (exists(path.join(dir, 'git.exe'))) cands.push(path.join(dir, '..', 'bin', 'bash.exe'), path.join(dir, '..', 'usr', 'bin', 'bash.exe'));
  }
  return cands.map(p => path.normalize(p)).find(p => exists(p) && !/\\windows\\system32\\/i.test(p)) || null;
}

// the key: this process's environment first, then the Windows user environment (HKCU\Environment). Internal use only.
function readKey() {
  if (process.env.STUDIO_NO_KEY === '1') return '';
  if (process.env[KEY] && process.env[KEY].trim()) return process.env[KEY].trim();
  if (process.platform !== 'win32') return '';
  try {
    const out = execFileSync('reg.exe', ['query', 'HKCU\\Environment', '/v', KEY], { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    const m = out.match(new RegExp(KEY + '\\s+REG_(?:EXPAND_)?SZ\\s+(.+)'));
    return m ? m[1].trim() : '';
  } catch { return ''; }
}
const keyPresent = () => readKey().length > 0;                       // what the UI may know: a boolean

// the build's environment, from the user's choices. Pure (testable): the key comes in as an argument.
function buildEnv(base, opts, settings, key) {
  const env = { ...base };
  delete env[KEY]; delete env.NARR_STRICT; delete env.ASR_STRICT; delete env.VOICE_ONLY; delete env.TTS; delete env.SUBF; delete env.SCRIPT_STRICT;
  env.TTS = opts.voice === 'edge' ? 'edge' : 'elevenlabs';
  if (opts.asrStrict === false) env.ASR_STRICT = '0';               // build.sh: ASR_STRICT=0 reports mismatches and goes on
  if (opts.narrStrict) env.NARR_STRICT = '1';
  if (opts.scriptStrict === false) env.SCRIPT_STRICT = '0';       // tools/script_lint.mjs in build.sh: report a FAIL and go on
  if (opts.voiceOnly) env.VOICE_ONLY = '1';
  if (opts.preset === 'draft') env.SUBF = '4'; else if (opts.preset === 'final') env.SUBF = '10';   // build.sh: SUBF=${SUBF:-10}
  if (settings && settings.voiceId) env.EL_VOICE = String(settings.voiceId);
  if (settings && settings.speed) env.EL_SPEED = String(settings.speed);
  if (settings && settings.model) env.EL_MODEL = String(settings.model);   // only a film's own voice.json says one (delivery.cjs filmVoice)
  if (env.TTS === 'elevenlabs' && key) env[KEY] = key;             // only the ElevenLabs engine gets the key
  env.PYTHONUTF8 = '1';
  return env;
}

// remove the key from any text before it reaches the UI
const scrub = (text, key) => (key && key.length >= 8 ? String(text).split(key).join('[redacted]') : String(text));

module.exports = { findGitBash, readKey, keyPresent, buildEnv, scrub, KEY };
