import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
const G = require('../electron/lib/genre.cjs');
const { topicPrompt } = require('../electron/lib/topics.cjs');
const { validate, buildBrief } = require('../electron/lib/brief.cjs');
const { loadSettings, saveSettings } = require('../electron/lib/settings.cjs');
const { discoverStyles } = require('../electron/lib/styles.cjs');

const flat = { slug: 'kafekita-flat', name: 'KafeKita Flat' }, doodle = { slug: 'doodle-cerita', name: 'Doodle Cerita' }, lib = { slug: 'blueprint', name: 'Blueprint' };
const ROOT = path.resolve(import.meta.dirname, '..', '..');

describe('TUJUAN KONTEN: genres and defaults per style', () => {
  it('offers four genres in order', () => {
    expect(G.GENRES.map(g => g.label)).toEqual(['Marketing & Promosi', 'Edukasi & Fakta', 'Storytelling & Hiburan', 'Bagaimana Jika']);
  });
  it('defaults: KafeKita Flat → marketing, Doodle Cerita → edukasi, a style\'s default_for, else edukasi', () => {
    expect(G.defaultGenre(flat)).toBe('marketing');
    expect(G.defaultGenre('doodle-cerita')).toBe('edukasi');
    expect(G.defaultGenre({ slug: 'mine', defaultFor: ['storytelling'] })).toBe('cerita');
    expect(G.defaultGenre({ slug: 'mine2', defaultFor: ['product explainer'] })).toBe('marketing');
    expect(G.defaultGenre(lib)).toBe('edukasi');
  });
  it('the owner\'s saved choice for a style wins; an unknown value falls back to the default', () => {
    expect(G.genreFor(doodle, { 'doodle-cerita': 'cerita' })).toBe('cerita');
    expect(G.genreFor(doodle, { 'doodle-cerita': 'nope' })).toBe('edukasi');
    expect(G.genreFor(flat, { 'doodle-cerita': 'cerita' })).toBe('marketing');
  });
  it('the real library: both personal styles carry their default genre', () => {
    const st = discoverStyles(ROOT), by = s => st.find(x => x.slug === s);
    expect(by('kafekita-flat').genre).toBe('marketing'); expect(by('doodle-cerita').genre).toBe('edukasi'); expect(by('blueprint').genre).toBe('edukasi');
  });
});

describe('topic prompt per genre', () => {
  const P = (genre, style = doodle) => topicPrompt({ title: 'Kenapa Langit Biru', dur: 45, style, genre });
  it('Marketing: real problem → product (name required) → 2 concrete proofs → exact CTA', () => {
    const p = P('marketing', flat);
    for (const s of ['Tujuan konten: Marketing & Promosi', 'masalah nyata', 'NAMA PRODUK', 'jangan mengarang merek', '2 fitur atau bukti konkret', 'CTA persis', 'aksi tangan di meja']) expect(p).toContain(s);
    expect(p).not.toContain('hook di 3 detik'); expect(p).not.toContain('twist');
  });
  it('Edukasi & Fakta: hook ≤ 3 s, 2–3 verified facts with number + source, mechanism by object analogy, one takeaway, a closing that ties the facts', () => {
    const p = P('edukasi');
    for (const s of ['Tujuan konten: Edukasi & Fakta', 'hook di 3 detik pertama', '2 sampai 3 fakta terverifikasi', 'angka DAN sumber kredibel', 'jangan mengarang angka', 'analogi benda', 'satu takeaway', 'BUKAN basa-basi', 'aksi tokoh di dunia judul ini', 'domain ASTRONOMI/ALAM (kata kunci: langit)']) expect(p).toContain(s);
    expect(p).not.toContain('CTA persis');
  });
  it('Storytelling & Hiburan: character + goal + conflict + twist/resolution, rising and falling emotion, implied message, satisfying ending', () => {
    const p = P('cerita');
    for (const s of ['Tujuan konten: Storytelling & Hiburan', 'tokoh (nama dan satu sifat) dan tujuannya', 'konflik', 'twist atau resolusi', 'emosi naik-turun', 'pesan tersirat', 'penutup yang memuaskan']) expect(p).toContain(s);
  });
  it('every genre keeps the concrete-object rule and bans filler; parts are numbered without gaps', () => {
    for (const g of G.IDS.filter(x => x !== G.WHATIF)) for (const st of [flat, doodle, lib]) {   // Bagaimana Jika: its seven-step formula (rumus.test.mjs)
      const p = P(g, st);
      expect(p).toContain('anti-abstrak'); expect(p).toContain('Larangan: kalimat pengisi tanpa informasi');
      const nums = [...p.matchAll(/^(\d)\) /gm)].map(m => +m[1]); expect(nums).toEqual(nums.map((_, i) => i + 1));
    }
  });
  it('no genre given: the style\'s default', () => {
    expect(topicPrompt({ title: 'X', dur: 30, style: flat })).toContain('Tujuan konten: Marketing & Promosi');
    expect(topicPrompt({ title: 'X', dur: 30, style: doodle })).toContain('Tujuan konten: Edukasi & Fakta');
  });
});

describe('the film brief: script rubric per genre', () => {
  const styles = () => discoverStyles(ROOT);
  const form = { title: 'Kenapa Langit Biru', topic: 'Hamburan cahaya matahari oleh udara, untuk anak SMP.', dur: 45, style: 'doodle-cerita', voiceId: '2lcxSPWqG78QhJnKPyMX', speed: 1.1 };
  it('validate: genre defaults from the style, rejects an unknown one', () => {
    expect(validate(form, styles()).genre).toBe('edukasi');
    expect(validate({ ...form, style: 'kafekita-flat' }, styles()).genre).toBe('marketing');
    expect(validate({ ...form, genre: 'cerita' }, styles()).genre).toBe('cerita');
    expect(() => validate({ ...form, genre: 'horor' }, styles())).toThrow(/Tujuan/);
  });
  it('every brief: line adds information, hook in 3 s, numbers in FACTS.md with sources, "Baris → fungsi" table before the voice, adds to the checks', () => {
    for (const g of G.IDS) {
      const b = buildBrief(validate({ ...form, genre: g }, styles()), 'x');
      for (const s of [`Content purpose (TUJUAN KONTEN): ${G.labelOf(g)}`, `## Script rubric: ${G.labelOf(g)}`, 'adds information or moves the story', 'first 3 s', 'recorded in FACTS.md with its source',
        '"Baris → fungsi"', 'Before generating any voice', 'only after that table', 'replaces none of them']) expect(b).toContain(s);
      expect(b.indexOf('Baris → fungsi" table in TREATMENT.md (script rubric')).toBeLessThan(b.indexOf('3. Voice: only after that table'));
    }
  });
  it('genre-specific parts', () => {
    const b = g => buildBrief(validate({ ...form, genre: g }, styles()), 'x');
    expect(b('marketing')).toContain('exact CTA'); expect(b('marketing')).toContain('never invent a brand');
    expect(b('edukasi')).toContain('2–3 verified facts'); expect(b('edukasi')).toContain('object analogy'); expect(b('edukasi')).toContain('hook / fact / mechanism / takeaway / close');
    expect(b('cerita')).toContain('twist or a resolution'); expect(b('cerita')).toContain('implied message');
    expect(b('edukasi')).not.toContain('exact CTA');
  });
  it('Doodle Cerita brief names the medium ASR model and its demo', () => {
    const b = buildBrief(validate(form, styles()), 'x');
    expect(b).toContain('--model medium'); expect(b).toContain('films/kenapa-petani-miskin');
  });
});

describe('settings: the genre per style persists', () => {
  it('saves and reloads genreByStyle; drops bad keys and values', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-genre-'));
    expect(loadSettings(dir).genreByStyle).toEqual({});
    saveSettings(dir, { genreByStyle: { 'doodle-cerita': 'cerita', 'kafekita-flat': 'edukasi', 'Bad Slug': 'cerita', blueprint: 'horor' } });
    expect(loadSettings(dir).genreByStyle).toEqual({ 'doodle-cerita': 'cerita', 'kafekita-flat': 'edukasi' });
    saveSettings(dir, { genreByStyle: [] });
    expect(loadSettings(dir).genreByStyle).toEqual({});
  });
});
