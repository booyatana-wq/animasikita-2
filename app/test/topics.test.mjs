import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { topicPrompt, topicArgs, parseTopics, resultText } = require('../electron/lib/topics.cjs');

const A = 'Pesan utama: biji kopi cepat apek kalau salah simpan. Di meja: toples terbuka di dekat kompor, lalu wadah kedap udara dan tanggal sangrai di kantong. Fakta: habiskan dalam 2–4 minggu. Penutup: "Simpan rapat, seduh senang!"';
const B = 'Pesan utama: kulkas bukan tempat biji kopi. Di meja: kulkas mini berembun, biji kopi menyerap bau bawang, tangan memindahkan kopi ke lemari gelap. Fakta: tidak ada. Penutup: ajak cek lemari dapur hari ini.';
const C = 'Pesan utama: beli secukupnya. Di meja: timbangan menunjukkan 250 g, kalender dengan dua minggu dilingkari, kantong kosong dilipat. Fakta: 250 g cukup untuk sekitar dua minggu. Penutup: "Beli sedikit, seduh lebih segar."';

describe('topicPrompt', () => {
  const flat = { slug: 'kafekita-flat', name: 'KafeKita Flat' };
  it('carries the title, duration, style, tier, the genre (KafeKita Flat → Marketing) and its required parts', () => {
    const p = topicPrompt({ title: 'Cara Menyimpan  Biji Kopi', dur: 30, style: flat });
    for (const s of ['Judul film: Cara Menyimpan Biji Kopi', 'Durasi: 30 detik', 'tier narasi T1', 'KafeKita Flat', 'Tujuan konten: Marketing & Promosi', 'TEPAT 3 opsi', '3 sampai 5 kalimat',
      'masalah nyata', 'NAMA PRODUK', 'CTA persis', 'aturan anti-abstrak KafeKita Flat', 'Larangan: kalimat pengisi', 'nada santai', 'berawalan "ng-"', '1. <opsi pertama>']) expect(p).toContain(s);
  });
  it('scales the density with the tier and drops the table rule for other styles', () => {
    const p = topicPrompt({ title: 'X', dur: 180, style: { slug: 'blueprint', name: 'Blueprint' } });
    expect(p).toContain('tier narasi T3'); expect(p).toContain('6 sampai 8 poin');
    expect(p).not.toContain('anti-abstrak KafeKita'); expect(p).toContain('terlihat di layar');
  });
  it('asks for a cheap, tool-less, sessionless sonnet run', () => {
    const a = topicArgs();
    expect(a).toEqual(expect.arrayContaining(['-p', '--model', 'sonnet', '--output-format', 'json', '--no-session-persistence', '--strict-mcp-config']));
    expect(a[a.indexOf('--tools') + 1]).toBe('');
  });
});

describe('parseTopics', () => {
  it('reads tidy output', () => {
    const r = parseTopics(`1. ${A}\n2. ${B}\n3. ${C}`);
    expect(r).toEqual({ ok: true, options: [A, B, C], count: 3, error: null });
  });
  it('reads messy output: preamble, markdown, labels, wrapped lines, blank lines, a closing remark', () => {
    const text = `Tentu! Berikut tiga opsi brief topik:\n\n**1.** **Opsi 1 — Musuh biji kopi:** ${A.slice(0, 80)}\n   ${A.slice(80)}\n\n2) _${B}_\n\n### Opsi 3\n${C}\n\nSemoga membantu!`;
    const r = parseTopics(text);
    expect(r.ok).toBe(true); expect(r.count).toBe(3);
    expect(r.options[0]).toMatch(/^Musuh biji kopi: Pesan utama/); expect(r.options[0]).toContain('Simpan rapat'); expect(r.options[0]).not.toContain('*');
    expect(r.options[1]).toBe(B);
    expect(r.options[2]).toBe(C + ' Semoga membantu!');               // trailing chatter sticks to the last option: still editable
  });
  it('reads "Opsi N:" labels, a code fence and CRLF', () => {
    const r = parseTopics('```\r\nOpsi 1: ' + A + '\r\nOpsi 2: ' + B + '\r\nOpsi 3: ' + C + '\r\n```');
    expect(r.ok).toBe(true); expect(r.options).toEqual([A, B, C]);
  });
  it('keeps an indented sub-list inside option 1', () => {
    const r = parseTopics(`1. Musuh biji kopi.\n   1. Pesan: kopi cepat apek.\n   2. Di meja: toples terbuka dekat kompor.\n2. ${B}\n3. ${C}`);
    expect(r.ok).toBe(true); expect(r.options[0]).toContain('Di meja: toples terbuka'); expect(r.options[1]).toBe(B);
  });
  it('fewer than three: not ok, keeps what it found and says how many', () => {
    const r = parseTopics(`1. ${A}\n2. ${B}`);
    expect(r.ok).toBe(false); expect(r.count).toBe(2); expect(r.options).toEqual([A, B]); expect(r.error).toMatch(/hanya memberi 2 opsi/);
  });
  it('more than three: takes the first three', () => {
    const r = parseTopics(`1. ${A}\n2. ${B}\n3. ${C}\n4. ${A} Lagi.\n5. ${B} Lagi.`);
    expect(r.ok).toBe(true); expect(r.count).toBe(5); expect(r.options).toEqual([A, B, C]);
  });
  it('unnumbered paragraphs fall back to blank-line splitting', () => {
    const r = parseTopics(`Berikut opsinya:\n\n${A}\n\n${B}\n\n${C}`);
    expect(r.ok).toBe(true); expect(r.options).toEqual([A, B, C]);
  });
  it('a numbered list must count 1, 2, 3: a stray "5." inside the text is not an option', () => {
    const r = parseTopics(`1. ${A}\n5. menit sebelum seduh, giling biji kopi.\n2. ${B}\n3. ${C}`);
    expect(r.ok).toBe(true); expect(r.options[0]).toContain('5. menit sebelum seduh');
  });
  it('nothing usable', () => {
    for (const t of ['', 'Maaf, saya tidak bisa.', '1. ok\n2. ya\n3. tidak']) { const r = parseTopics(t); expect(r.ok).toBe(false); expect(r.count).toBe(0); }
  });
  it('clips a runaway option', () => {
    const r = parseTopics(`1. ${'kopi '.repeat(600)}\n2. ${B}\n3. ${C}`);
    expect(r.options[0].length).toBeLessThanOrEqual(1200);
  });
});

describe('resultText', () => {
  it('reads the json result, and only reports errors in its own words', () => {
    expect(resultText(JSON.stringify({ type: 'result', is_error: false, result: '1. a', duration_ms: 9000 }))).toMatchObject({ text: '1. a', error: null });
    expect(resultText(JSON.stringify({ is_error: true, result: 'secret detail' }))).toEqual({ text: null, error: 'CLI melaporkan galat.' });
    expect(resultText(JSON.stringify({ is_error: true, result: "You've hit your 5-hour limit · resets 1am" })).error).toMatch(/^Kuota Pro habis: hit your 5-hour limit/);
    expect(resultText('not json at all').error).toBe('Keluaran CLI tidak terbaca.');
  });
});
