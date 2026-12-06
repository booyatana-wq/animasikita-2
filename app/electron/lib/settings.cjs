// Settings in <userData>/settings.json: ElevenLabs voice id and speed, the Git Bash path. Never the key.
const fs = require('fs');
const path = require('path');

const DEFAULTS = { voiceId: '2lcxSPWqG78QhJnKPyMX', speed: 1.1, bashPath: '' };

function clean(s) {
  const out = { ...DEFAULTS };
  if (s && typeof s.voiceId === 'string' && /^[A-Za-z0-9]{0,64}$/.test(s.voiceId.trim())) out.voiceId = s.voiceId.trim();
  if (s && s.speed !== undefined && s.speed !== '') { const v = Number(s.speed); if (Number.isFinite(v) && v >= .7 && v <= 1.2) out.speed = Math.round(v * 100) / 100; }
  if (s && typeof s.bashPath === 'string') out.bashPath = s.bashPath.trim();
  return out;
}

function loadSettings(dir) {
  try { return clean(JSON.parse(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8'))); } catch { return { ...DEFAULTS }; }
}

function saveSettings(dir, s) {
  const c = clean(s);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify(c, null, 1));
  return c;
}

module.exports = { loadSettings, saveSettings, clean, DEFAULTS };
