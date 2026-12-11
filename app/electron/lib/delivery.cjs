// How a film's voice speaks (its delivery): the ElevenLabs voice and settings, kept with the film as films/<slug>/voice.json, which
// core/tts/elevenlabs.py reads beside lines.json. New films get "conversational": a friend talking, not a news anchor
// (Genesius, the owner's choice of three samples, 11 Dec 2026). A film
// without voice.json (made before this) keeps the voice and speed of Settings. Never a key. Pure, except filmVoice().
const fs = require('fs');
const path = require('path');

const MODEL = 'eleven_multilingual_v2';
const DELIVERIES = [
  { id: 'conversational', label: 'Ngobrol (santai, seperti teman)', voice: 'Genesius', voice_id: '2lcxSPWqG78QhJnKPyMX', model: MODEL, stability: .35, similarity_boost: .75, style: .4, use_speaker_boost: true, speed: 1 },
  { id: 'narator', label: 'Narator (gaya lama)', voice: 'Genesius', voice_id: '2lcxSPWqG78QhJnKPyMX', model: MODEL, stability: .5, similarity_boost: .75, style: 0, use_speaker_boost: true, speed: 1.1 },
];
const DEFAULT = 'conversational';
const FILE = 'voice.json';
const deliveryOf = id => DELIVERIES.find(d => d.id === id) || null;
// what films/<slug>/voice.json holds: the delivery, with the form's own voice and speed
function voiceFile(id, { voiceId, speed } = {}) {
  const { label, voice, ...d } = deliveryOf(id) || deliveryOf(DEFAULT);    // eslint-disable-line no-unused-vars
  const { id: delivery, ...rest } = d;
  return { version: 1, delivery, ...rest, ...(voiceId ? { voice_id: voiceId } : {}), ...(speed ? { speed } : {}) };
}
// a film's own voice → { voiceId, speed, model }, only what its voice.json says validly; null without one
function filmVoice(dir) {
  let j = null; try { j = JSON.parse(fs.readFileSync(path.join(dir, FILE), 'utf8')); } catch { return null; }
  if (!j || typeof j !== 'object') return null;
  const out = {};
  if (/^[A-Za-z0-9]{8,64}$/.test(String(j.voice_id || ''))) out.voiceId = String(j.voice_id);
  if (typeof j.speed === 'number' && j.speed >= .7 && j.speed <= 1.2) out.speed = j.speed;
  if (/^[a-z0-9_]{3,64}$/.test(String(j.model || ''))) out.model = String(j.model);
  return out;
}

module.exports = { DELIVERIES, DEFAULT, FILE, deliveryOf, voiceFile, filmVoice };
