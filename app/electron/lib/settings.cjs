// Settings in <userData>/settings.json: the library folder (repoRoot, absolute), ElevenLabs voice id and speed, the Git Bash path, the Claude Code CLI path and the wizard's
// defaults (style, preset, agent timeout, agent model, the TUJUAN KONTEN last chosen per style). Never a key.
const fs = require('fs');
const path = require('path');
const { isGenre } = require('./genre.cjs');

// the film agent's model (claude -p --model): Sonnet for films in a registered style, Opus only for developing a new look
const MODELS = [
  { id: 'claude-sonnet-5-5', label: 'Sonnet (hemat, direkomendasikan)' },
  { id: 'claude-haiku-5-5', label: 'Haiku (sangat hemat)' },
  { id: 'claude-opus-5-5', label: 'Opus (kuat, untuk look baru)' },
];
const DEFAULTS = { repoRoot: '', voiceId: '2lcxSPWqG78QhJnKPyMX', speed: 1.1, bashPath: '', cliPath: '', defaultStyle: 'kafekita-flat', defaultPreset: 'draft', agentTimeoutMin: 180, agentModel: MODELS[0].id, genreByStyle: {} };

function clean(s) {
  const out = { ...DEFAULTS };
  if (s && typeof s.voiceId === 'string' && /^[A-Za-z0-9]{0,64}$/.test(s.voiceId.trim())) out.voiceId = s.voiceId.trim();
  if (s && s.speed !== undefined && s.speed !== '') { const v = Number(s.speed); if (Number.isFinite(v) && v >= .7 && v <= 1.2) out.speed = Math.round(v * 100) / 100; }
  if (s && typeof s.repoRoot === 'string' && (s.repoRoot.trim() === '' || path.isAbsolute(s.repoRoot.trim()))) out.repoRoot = s.repoRoot.trim();
  if (s && typeof s.bashPath === 'string') out.bashPath = s.bashPath.trim();
  if (s && typeof s.cliPath === 'string') out.cliPath = s.cliPath.trim();
  if (s && typeof s.defaultStyle === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(s.defaultStyle)) out.defaultStyle = s.defaultStyle;
  if (s && (s.defaultPreset === 'draft' || s.defaultPreset === 'final')) out.defaultPreset = s.defaultPreset;
  if (s && s.agentTimeoutMin !== undefined && s.agentTimeoutMin !== '') { const m = Math.round(Number(s.agentTimeoutMin)); if (m >= 1 && m <= 720) out.agentTimeoutMin = m; }
  if (s && MODELS.some(m => m.id === s.agentModel)) out.agentModel = s.agentModel;
  out.genreByStyle = {};                                             // { style slug: genre id }: the owner's choice per style
  if (s && s.genreByStyle && typeof s.genreByStyle === 'object' && !Array.isArray(s.genreByStyle))
    for (const [k, v] of Object.entries(s.genreByStyle).slice(0, 200)) if (/^[a-z0-9][a-z0-9-]{0,63}$/.test(k) && isGenre(v)) out.genreByStyle[k] = v;
  return out;
}

function loadSettings(dir) {
  try { return clean(JSON.parse(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8'))); } catch { return clean(null); }
}

function saveSettings(dir, s) {
  const c = clean(s);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify(c, null, 1));
  return c;
}

const settingsExists = dir => fs.existsSync(path.join(dir, 'settings.json'));

module.exports = { loadSettings, saveSettings, settingsExists, clean, DEFAULTS, MODELS };
