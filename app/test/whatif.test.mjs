// The Bagaimana Jika genre: its beat sheet (30/60 s), the wizard's fields and brief, the agent without web research, the script lint's
// what-if checks (the golden example passes; the first what-if film, 46cfb5f, is caught), FACTS.md's number types, the engine helpers.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const B = require('../electron/lib/beats.cjs');
const G = require('../electron/lib/genre.cjs');
const { validate, buildBrief } = require('../electron/lib/brief.cjs');
const { discoverStyles } = require('../electron/lib/styles.cjs');
const { agentArgs, NO_WEB } = require('../electron/lib/agent.cjs');
const { topicPrompt } = require('../electron/lib/topics.cjs');
const ROOT = path.resolve(import.meta.dirname, '..', '..'), TOOL = path.join(ROOT, 'tools', 'script_lint.mjs'), GOLD = path.join(ROOT, 'docs', 'genre-bagaimana-jika');
const { lintScript, factRows, whatifHooks } = await import(pathToFileURL(TOOL).href);
const W = 'bagaimana-jika';
const check = (r, id) => r.checks.find(c => c.id === id);
const statuses = r => Object.fromEntries(r.checks.map(c => [c.id, c.status]));

describe('the beat sheet', () => {
  it('60 s: hook 0–4, skenario 4–14, eskalasi 14–25, twist 25–36, insight 36–46 (±150), penutup 46–55 (±130), cta 55–60 (±70), an emotion each', () => {
    const s = B.beatSheet(W, 60);
    expect(s.map(b => [b.id, ...b.t])).toEqual([['hook', 0, 4], ['skenario', 4, 14], ['eskalasi', 14, 25], ['twist', 25, 36], ['insight', 36, 46], ['penutup', 46, 55], ['cta', 55, 60]]);
    expect(s.map(b => b.emo)).toEqual(['penasaran', 'akrab', 'cemas', 'kaget', 'paham', 'hangat', 'mengajak']);
    expect(s.every(b => b.required && b.max_chars === Math.round((b.t[1] - b.t[0]) * 15 * .95))).toBe(true);
    expect(Object.fromEntries(s.map(b => [b.id, b.max_chars]))).toMatchObject({ insight: 143, penutup: 128, cta: 71 });
    expect(s.reduce((a, b) => a + b.max_chars, 0)).toBe(856);                                // within the 900 of a 60 s film
  });
  it('30 s: the same seven beats, the hook still 0–4, the CTA still the last 5 s, ending at 30', () => {
    const s = B.beatSheet(W, 30);
    expect(s.map(b => b.id)).toEqual(['hook', 'skenario', 'eskalasi', 'twist', 'insight', 'penutup', 'cta']);
    expect(s[0].t).toEqual([0, 4]);
    expect(s[s.length - 1].t).toEqual([25, 30]);
    for (let i = 1; i < s.length; i++) expect(s[i].t[0]).toBe(s[i - 1].t[1]);
  });
  it('the other genres keep their sheets (hook window from the duration, no hook emotion)', () => {
    expect(B.beatSheet('edukasi', 60)[0]).toEqual(expect.objectContaining({ t: [0, 7.2] }));
    expect(B.beatSheet('cerita', 30)[0].emo).toBeUndefined();
  });
  it('beats.json carries the scenario, the character, the object, the twist, the CTA, the channel and the research switch, for this genre only', () => {
    const f = B.beatsFile({ genre: W, dur: 60, scenario: 'SKALA', character: 'Bu Tuti', object: 'kedelai', twist: 'petani kopi', research: false });
    expect(f).toMatchObject({ genre: W, dur: 60, scenario: 'SKALA', character: 'Bu Tuti', object: 'kedelai', twist: 'petani kopi', cta: G.WHATIF_CTA, channel: '', research: false });
    expect(B.beatsFile({ genre: W, dur: 30, title: 'Bagaimana jika dinosaurus masih hidup' }).scenario).toBe('SEJARAH_ALTERNATIF');   // from the title
    expect(B.beatsFile({ genre: W, dur: 30, cta: 'Follow untuk bagian dua!', channel: 'Kanal' })).toMatchObject({ cta: 'Follow untuk bagian dua!', channel: 'Kanal' });
    expect(B.beatsFile({ genre: 'edukasi', dur: 60, character: 'x', scenario: 'SKALA' })).not.toHaveProperty('scenario');
    expect(B.beatsFile({ genre: 'edukasi', dur: 60, character: 'x' }).character).toBeUndefined();
    expect(JSON.parse(fs.readFileSync(path.join(GOLD, 'beats.json'), 'utf8'))).toEqual(B.beatsFile({ genre: W, dur: 60, scenario: 'KEJUTAN', character: '', object: 'HP', twist: 'petani kopi yang menjual ke luar negeri justru untung', channel: 'AnimasiKita', research: false }));
  });
  it('the CTA is spoken as written: the default sentence, or the form\'s own (at most 120 characters)', () => {
    expect(G.WHATIF_CTA).toBe('Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe.');
    expect(B.whatifFacts({}).cta).toBe(G.WHATIF_CTA);
    expect(B.whatifFacts({ cta: '  Follow   ya! ' }).cta).toBe('Follow ya!');
    expect(() => B.whatifFacts({ cta: 'x'.repeat(121) })).toThrow(/CTA paling banyak 120/);
    expect(() => B.whatifFacts({ channel: 'x'.repeat(41) })).toThrow(/Nama channel paling banyak 40/);
  });
});

describe('the kind of scenario', () => {
  it('five kinds; the title suggests one (the most specific first), else KEJUTAN', () => {
    expect(G.SCENARIO_IDS).toEqual(['KEJUTAN', 'KEMAMPUAN', 'SEJARAH_ALTERNATIF', 'SKALA', 'HILANG_ADA']);
    const want = { 'Bagaimana jika 1 dollar menjadi 20.000 rupiah': 'KEJUTAN', 'Bagaimana jika dinosaurus masih hidup': 'SEJARAH_ALTERNATIF', 'Bagaimana jika dinosaurus tidak pernah punah': 'SEJARAH_ALTERNATIF',
      'Bagaimana jika manusia bisa terbang': 'KEMAMPUAN', 'Bagaimana jika semut sebesar kucing': 'SKALA', 'Apa jadinya jika bulan tidak ada': 'HILANG_ADA', 'Bayangkan internet mati sehari': 'HILANG_ADA', 'Bagaimana jika X': 'KEJUTAN' };
    for (const [t, k] of Object.entries(want)) expect(G.scenarioFor(t), t).toBe(k);
  });
  it('the renderer gets each kind with its title rule as source text, and the suggestion order', () => {
    const list = G.scenarioList();
    expect(list.map(x => x.id)).toEqual(G.SCENARIO_IDS);
    const by = Object.fromEntries(list.map(x => [x.id, new RegExp(x.title, 'i')]));
    expect(G.SUGGEST.find(id => by[id].test('Bagaimana jika dinosaurus masih hidup'))).toBe('SEJARAH_ALTERNATIF');
  });
  it('a time jump is allowed for KEJUTAN only', () => {
    expect(G.SCENARIOS.filter(x => x.jump).map(x => x.id)).toEqual(['KEJUTAN']);
    for (const p of ['besok pagi', 'tiba tiba', 'mendadak']) expect(G.TIME_JUMP).toContain(p);
  });
  it('validate: an unknown kind is refused; an empty one comes from the title', () => {
    expect(() => B.whatifFacts({ scenario: 'MIMPI' })).toThrow(/Jenis skenario harus salah satu dari KEJUTAN/);
    expect(B.whatifFacts({ scenario: 'skala' }).scenario).toBe('SKALA');
    expect(B.whatifFacts({ title: 'Bagaimana jika semut sebesar kucing' }).scenario).toBe('SKALA');
  });
});

describe('the genre, the wizard and the brief', () => {
  const styles = discoverStyles(ROOT);
  const form = { title: 'Bagaimana jika satu dolar jadi dua puluh ribu rupiah', topic: 'Apa yang terasa di warung desa kalau kurs melonjak.', dur: 60, style: 'doodle-cerita', voiceId: '2lcxSPWqG78QhJnKPyMX', speed: 1, preset: 'draft', genre: W, character: ' Bu  Tuti ', object: 'kedelai', twist: 'petani kopi eksportir justru untung' };
  it('a fourth genre; a what-if title is recognised', () => {
    expect(G.IDS).toEqual(['marketing', 'edukasi', 'cerita', W]);
    expect(G.labelOf(W)).toBe('Bagaimana Jika');
    for (const t of ['Bagaimana jika 1 dollar menjadi 20.000 rupiah', 'Apa jadinya jika bulan tidak ada', 'apa yang terjadi kalau hujan sebulan', 'Bayangkan sekolah tanpa PR', 'Gimana kalau internet mati'])
      expect(G.looksWhatIf(t), t).toBe(true);
    for (const t of ['Cara menyimpan biji kopi', 'Kenapa petani miskin', 'Jika Anda lapar']) expect(G.looksWhatIf(t), t).toBe(false);
    expect(new RegExp(G.WHATIF_TITLE.source, 'i').test('Bagaimana jika X')).toBe(true);       // the renderer gets the source via styles:list
  });
  it('the topic prompt: an invitation to imagine, the viewer as the protagonist with an object, the twist as a contrast, a question to close', () => {
    const p = topicPrompt({ title: form.title, dur: 60, style: styles.find(s => s.slug === 'doodle-cerita'), genre: W });
    for (const x of ['Tujuan konten: Bagaimana Jika', '"Bayangkan kamu …"', 'penonton ("kamu") adalah tokoh utamanya', 'tanpa tokoh ketiga bernama', 'objek personal', 'JUSTRU untung', 'paling banyak 14 kata', 'contoh, bukan ramalan', 'pertanyaan langsung ke penonton', 'nada santai, dramatis', 'tanpa label di layar', 'Objek: <objek personal penonton>; Twist:'])
      expect(p, x).toContain(x);
    expect(p).not.toContain('Tokoh: <nama>');
    expect(p).not.toMatch(/berlabel CONTOH|label CONTOH di layar/);
  });
  it('validate keeps the what-if fields (trimmed), checks their length, and research is off unless asked', () => {
    const v = validate(form, styles, {});
    expect(v).toMatchObject({ genre: W, character: 'Bu Tuti', object: 'kedelai', twist: 'petani kopi eksportir justru untung', research: false });
    expect(validate({ ...form, research: true }, styles, {}).research).toBe(true);
    expect(validate(form, styles, { WHATIF_RESEARCH: '1' }).research).toBe(true);
    expect(validate({ ...form, genre: 'edukasi', character: 'Bu Tuti' }, styles, { WHATIF_RESEARCH: '1' })).toMatchObject({ character: '', research: false });
    expect(() => validate({ ...form, character: 'x'.repeat(41) }, styles, {})).toThrow(/Karakter paling banyak 40/);
    expect(() => validate({ ...form, twist: 'x'.repeat(201) }, styles, {})).toThrow(/Twist paling banyak 200/);
    expect(validate(form, styles, {})).toMatchObject({ scenario: 'KEJUTAN', cta: G.WHATIF_CTA, channel: '' });
    expect(validate({ ...form, title: 'Bagaimana jika dinosaurus masih hidup' }, styles, {}).scenario).toBe('SEJARAH_ALTERNATIF');
    expect(validate({ ...form, scenario: 'SKALA', channel: 'AnimasiKita' }, styles, {})).toMatchObject({ scenario: 'SKALA', channel: 'AnimasiKita' });
    expect(validate({ ...form, genre: 'marketing', cta: 'Pesan sekarang!' }, styles, {}).cta).toBe('Pesan sekarang!');   // marketing's own CTA is untouched
  });
  it('the brief: the rubric, the golden example, no web research, FACTS.md types, the lines.json fields, the engine helpers', () => {
    const b = buildBrief(validate(form, styles, {}), 'bagaimana-jika-satu-dolar');
    for (const x of ['Content purpose (TUJUAN KONTEN): Bagaimana Jika', '## Script rubric: Bagaimana Jika', 'invites the viewer in as the protagonist ("kamu")', 'never one more fact', 'at most 14 words',
      '- Protagonist: the viewer, "kamu"', '- Supporting character: "Bu Tuti" (asked for in the wizard: use exactly this name', '"kedelai"', 'Bayangkan kamu …', 'a sensory moment', 'a dramatic turn', 'asks the viewer one direct question',
      'five style checks that only warn for now: pov_kamu', 'hook_imajinatif', 'penutup_tanya', '"mulai detik ini" is allowed', 'petani kopi eksportir', 'docs/genre-bagaimana-jika/CONTOH.md', 'No web research', 'curl, wget',
      '| Angka | Jenis | Dipakai di | Sumber |, Jenis', 'No film shows a CONTOH label or stamp on screen', '"screen"', '"quote": true', 'styles/doodle-cerita/engine/whatif.js', 'makePriceMontage', 'makeSplit', 'None of them draws a CONTOH label',
      'hook / skenario / eskalasi / twist / insight / penutup / cta', '- twist (twist, 25–36 s, <= 157 chars, emotion kaget)', '- cta (cta, 55–60 s, <= 71 chars, emotion mengajak)',
      '- Kind of scenario (beats.json "scenario"): KEJUTAN (Kejutan)', `spoken word for word): "${G.WHATIF_CTA}"`, 'the end card shows the follow and subscribe icons only',
      'SEJARAH_ALTERNATIF: a different past', 'never a jump in time', 'never copy their phrases', 'hook monoton', 'makeEndCard', 'cta (the exact CTA spoken in the last beat)']) expect(b, x).toContain(x);
    expect(b).not.toContain('Web research: allowed');
    const r = buildBrief(validate({ ...form, research: true }, styles, {}), 'x');
    expect(r).toContain('Web research: allowed by the owner (WHATIF_RESEARCH=1)');
    expect(r).not.toContain('No web research');
    const e = buildBrief(validate({ ...form, genre: 'edukasi' }, styles, {}), 'x');
    expect(e).not.toContain('genre-bagaimana-jika');
  });
  it('empty fields: no third character (the viewer is the protagonist); the agent picks the object and twist and writes them into beats.json', () => {
    const b = buildBrief(validate({ ...form, character: '', object: '', twist: '' }, styles, {}), 'x');
    expect(b).toContain('- Supporting character: none: do not invent a named third character ("Bu Tuti", "Pak Darto" or any other name); leave beats.json "character" empty');
    expect(b).not.toContain('invent one (an honorific');
    expect(b).toContain('write it into beats.json "object"');
    expect(b).toContain('write it into beats.json "twist"');
  });
  it('the agent: fetching from the shell is blocked when the film may not research; web tools stay off for every film', () => {
    const off = agentArgs({ noWeb: true }), on = agentArgs({});
    const dis = a => a[a.indexOf('--disallowedTools') + 1];
    expect(dis(off)).toContain('Bash(curl:*)'); expect(dis(off)).toContain('Bash(wget:*)'); expect(dis(off)).toContain('Bash(Invoke-WebRequest:*)');
    expect(dis(off).endsWith(NO_WEB)).toBe(true);
    expect(dis(on)).not.toContain('curl');
    for (const a of [off, on]) { expect(dis(a)).toContain('WebFetch'); expect(dis(a)).toContain('WebSearch'); expect(dis(a)).toContain('Bash(git push:*)'); }
    expect(dis(agentArgs({ noWeb: true, resume: 'abc', model: 'claude-sonnet-5-5' }))).toContain('Bash(curl:*)');
  });
});

describe('FACTS.md number types', () => {
  it('reads the Jenis column, the numbers of the Angka cell, the source and unchecked marks', () => {
    const rows = factRows('# x\n\n| Angka | Jenis | Dipakai di | Sumber |\n|---|---|---|---|\n| Rp20.000 (dua puluh ribu) | ilustrasi | v1 | pengandaian |\n| 2,27 juta ton | fakta | v2 | BPS, perlu dicek |\n| 86% | fakta | v3 | |\n\n- not a row\n');
    expect(rows.map(r => r.jenis)).toEqual(['ilustrasi', 'fakta', 'fakta']);
    expect([...rows[0].nums].sort()).toEqual(['20000']);
    expect(rows[1].nums.has('2.27')).toBe(true);
    expect(rows.map(r => r.unchecked)).toEqual([false, true, false]);
    expect(rows[2].sumber).toBe('');
  });
  it('a table without Jenis: a row that says ilustrasi, pengandaian or contoh is an illustration, any other a fact', () => {
    const rows = factRows('| Angka | Sumber |\n|---|---|\n| 7 → 5 karung | Ilustrasi |\n| US$1 = Rp20.000 | Pengandaian judul |\n| 86% | Comtrade |\n');
    expect(rows.map(r => r.jenis)).toEqual(['ilustrasi', 'ilustrasi', 'fakta']);
  });
});

describe('the what-if lint', () => {
  let dir;
  const write = (f, v) => fs.writeFileSync(path.join(dir, f), typeof v === 'string' ? v : JSON.stringify(v));
  const gold = () => { for (const f of ['lines.json', 'beats.json', 'FACTS.md']) fs.copyFileSync(path.join(GOLD, f), path.join(dir, f)); return JSON.parse(fs.readFileSync(path.join(dir, 'lines.json'), 'utf8')); };
  const edit = (L, id, patch) => L.map(l => (l.id === id ? { ...l, ...patch } : l));
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whatif-')); });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('the golden example (docs/genre-bagaimana-jika) passes every check, the five point-of-view checks too', () => {
    const r = lintScript(GOLD, { others: [] });
    expect(r.status, JSON.stringify(r.checks)).toBe('PASS');
    expect(r.checks.map(c => c.id)).toEqual(['beats', 'hook', 'numbers', 'filler', 'length', 'tanya', 'tokoh', 'objek', 'twist', 'insight', 'ilustrasi', 'fakta', 'penutup', 'framing', 'cta',
      'pov_kamu', 'hook_imajinatif', 'sensory', 'dramatis', 'penutup_tanya']);
    expect(lintScript(GOLD).status).not.toBe('FAIL');                                            // with the repo's own what-if films too
    expect(check(r, 'tokoh').detail).toMatch(/^penonton tokohnya: "kamu" di v1\+v2\+v3\+v4\+v5\+v9\+v10, tanpa tokoh ketiga bernama$/);
    expect(check(r, 'ilustrasi').detail).toMatch(/1 angka ilustrasi, semua di FACTS\.md jenis ilustrasi, tanpa label layar/);
    expect(check(r, 'penutup').detail).toBe('"contoh, bukan ramalan" diucapkan di v9+v10');
    expect(check(r, 'penutup_tanya').detail).toMatch(/v10: "Tapi kalau besok kurs benar-benar naik, kamu ada di pihak mana\?"/);
    const L = JSON.parse(fs.readFileSync(path.join(GOLD, 'lines.json'), 'utf8'));
    expect(L.some(l => 'contoh' in l || [].concat(l.screen || []).some(x => /contoh/i.test(x)))).toBe(false);   // no label anywhere in the golden film
    expect(L.map(l => l.text).join(' ')).not.toMatch(/\b(?:Bu|Pak|Ibu|Bapak) [A-Z]/);                    // no named third person
  });
  it('the golden example\'s CONTOH.md holds the appendix script word for word, and the point-of-view rule', () => {
    const md = fs.readFileSync(path.join(GOLD, 'CONTOH.md'), 'utf8');
    for (const s of JSON.parse(fs.readFileSync(path.join(GOLD, 'lines.json'), 'utf8')).map(l => l.text)) expect(md).toContain(s);
    expect(md).toContain('Narator mengajak penonton sebagai tokoh, bukan karakter ketiga. Hindari "Bu Tuti", "Pak Darto", atau nama ketiga lainnya kecuali ada alasan khusus');
    expect(md).toContain('Frasa contoh tidak boleh disalin; hanya struktur yang tetap.');
    expect(md).not.toMatch(/contohSign|contohStamp|berstempel|"contoh": true|\{ contoh:/);
  });
  it('illustrative numbers pass with no label at all; a CONTOH label on screen fails; SCRIPT_STRICT=0 only reports it', () => {
    const L = gold();
    expect(check(lintScript(dir, { others: [] }), 'ilustrasi').status).toBe('PASS');
    write('lines.json', edit(L, 'v1', { contoh: true }));                                          // the old field means nothing now
    expect(check(lintScript(dir, { others: [] }), 'ilustrasi').status).toBe('PASS');
    write('lines.json', edit(L, 'v1', { screen: ['US$1 = Rp20.000 · CONTOH'] }));
    const r = lintScript(dir);
    expect(check(r, 'ilustrasi')).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/^v1: label "US\$1 = Rp20\.000 · CONTOH" di layar/) });
    write('lines.json', edit(L, 'v9', { screen: ['CONTOH, BUKAN RAMALAN'] }));
    expect(check(lintScript(dir), 'ilustrasi').detail).toMatch(/v9: label "CONTOH, BUKAN RAMALAN" di layar/);
    const run = env => spawnSync(process.execPath, [TOOL, dir], { encoding: 'utf8', env: { ...process.env, ...env } });
    expect(run({}).status).toBe(1);
    expect(run({ SCRIPT_STRICT: '0' }).status).toBe(0);
  });
  it('a number with no FACTS.md row fails', () => {
    const L = gold();
    write('lines.json', edit(L, 'v5', { text: 'Bensin naik jadi tiga belas ribu.' }));
    expect(check(lintScript(dir), 'ilustrasi').detail).toMatch(/v5: 13000 tanpa entri FACTS\.md/);
  });
  it('the penutup must say "contoh, bukan ramalan": shown text does not count; with illustrative numbers it fails under SCRIPT_STRICT', () => {
    const L = gold(), unsaid = edit(L, 'v9', { text: 'Kamu taruh lagi HP-mu.' });
    write('lines.json', unsaid);
    expect(check(lintScript(dir, { strict: true }), 'penutup')).toMatchObject({ status: 'FAIL', detail: 'v9+v10 tidak mengucapkan "contoh, bukan ramalan"; film memakai 1 angka ilustrasi' });
    expect(check(lintScript(dir, { strict: false }), 'penutup').status).toBe('WARN');
    write('lines.json', edit(unsaid, 'v9', { screen: ['contoh, bukan ramalan'] }));
    expect(check(lintScript(dir, { strict: true }), 'penutup').detail).toMatch(/\(hanya di layar: teks layar tidak dihitung\)/);
    write('lines.json', unsaid.map(l => ({ ...l, text: l.text.replace(/dua puluh ribu/g, 'lebih mahal') })));
    write('FACTS.md', '# x\n');
    expect(check(lintScript(dir, { strict: true }), 'penutup').status).toBe('WARN');                // no illustrative numbers: a warning only
  });
  it('the twist: missing fails, a new fact fails, no contrast word warns', () => {
    const L = gold();
    write('lines.json', L.filter(l => l.beat !== 'twist'));
    expect(check(lintScript(dir), 'twist')).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/twist hilang/) });
    write('FACTS.md', fs.readFileSync(path.join(dir, 'FACTS.md'), 'utf8') + '\n| Angka | Jenis | Dipakai di | Sumber |\n|---|---|---|---|\n| 1,47 miliar dolar | fakta | v7 | UN Comtrade |\n');
    write('lines.json', edit(L, 'v7', { text: 'Tapi ekspor kopi bernilai 1,47 miliar dolar.' }));
    expect(check(lintScript(dir), 'twist')).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/fakta tambahan \(1\.47\)/) });
    gold();
    write('lines.json', edit(edit(L, 'v6', { text: 'Di kebun kopi, ada yang tersenyum.' }), 'v7', { text: 'Tiap dolar yang masuk jadi lebih banyak rupiah.' }));
    expect(check(lintScript(dir), 'twist').status).toBe('WARN');
  });
  it('the hook: a statement warns; the imaginative openers and "Bagaimana jika …?" count; too long warns', () => {
    const L = gold();
    write('lines.json', edit(L, 'v1', { text: 'Kurs dolar naik ke dua puluh ribu rupiah.' }));
    expect(check(lintScript(dir), 'tanya')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/bukan pembuka what-if/) });
    for (const t of ['Bayangkan satu dolar jadi dua puluh ribu rupiah.', 'Coba bayangkan satu dolar jadi dua puluh ribu.', 'Kalau kamu bangun, satu dolar jadi dua puluh ribu.',
      'Andaikan satu dolar jadi dua puluh ribu.', 'Bagaimana jika satu dolar jadi dua puluh ribu?']) {
      write('lines.json', edit(L, 'v1', { text: t }));
      expect(check(lintScript(dir), 'tanya').status, t).toBe('PASS');
    }
    fs.mkdirSync(path.join(dir, 'vo_el'));
    write('vo_el/timeline.json', { dur: 60, lines: [{ id: 'v1', t0: .1, t1: 5.2 }] });
    expect(check(lintScript(dir), 'tanya')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/terlalu lama: 5\.2 dtk \(timeline/) });
  });
  it('the character: the viewer by default; a name the wizard asked for: once warns, never fails; a third name nobody asked for warns', () => {
    const L = gold(), sheet = JSON.parse(fs.readFileSync(path.join(dir, 'beats.json'), 'utf8'));
    expect(check(lintScript(dir), 'tokoh').status).toBe('PASS');
    write('beats.json', { ...sheet, character: 'Bu Tuti' });
    expect(check(lintScript(dir), 'tokoh')).toMatchObject({ status: 'FAIL', detail: '"Bu Tuti" (beats.json) tidak disebut di baris mana pun' });
    write('lines.json', edit(L, 'v4', { text: 'Lalu kamu ke warung Bu Tuti. Tempe makin tipis, karena kedelainya impor.' }));
    expect(check(lintScript(dir), 'tokoh')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/di 1 baris/) });
    write('lines.json', edit(edit(L, 'v4', { text: 'Lalu kamu ke warung Bu Tuti.' }), 'v9', { screen: ['WARUNG BU TUTI'] }));
    expect(check(lintScript(dir), 'tokoh').status).toBe('PASS');                                    // voice and screen both count
    write('beats.json', sheet);
    expect(check(lintScript(dir), 'tokoh')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/^tokoh ketiga bernama "Bu Tuti" \(v4\) tanpa diminta di wizard/) });
    write('lines.json', L.map(l => ({ ...l, text: l.text.replace(/\b[Kk]amu\b/g, 'orang') })));
    expect(check(lintScript(dir), 'tokoh')).toMatchObject({ status: 'WARN', detail: 'tidak ada tokoh: tanpa nama dan tanpa "kamu" di narasi' });
  });
  it('the object, the insight, the closing line', () => {
    const L = gold();
    write('lines.json', edit(L, 'v9', { text: 'Kamu tarik napas. Ini contoh, bukan ramalan.' }));
    expect(check(lintScript(dir), 'objek')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/tidak kembali di penutup/) });
    write('lines.json', edit(L, 'v8', { text: 'Yang rugi adalah semua orang yang membeli barang impor, dan yang untung adalah semua yang menjual ke luar negeri.' }));
    expect(check(lintScript(dir), 'insight')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/v8 \(quote\): 19 kata/) });
    write('lines.json', edit(L, 'v9', { text: 'Kamu taruh lagi HP-mu.' }));
    expect(check(lintScript(dir, { strict: false }), 'penutup').status).toBe('WARN');
  });
  it('external facts: more than two, one without a source, one marked unchecked: each fails', () => {
    gold();
    const add = rows => write('FACTS.md', fs.readFileSync(path.join(GOLD, 'FACTS.md'), 'utf8') + '\n| Angka | Jenis | Dipakai di | Sumber |\n|---|---|---|---|\n' + rows.join('\n') + '\n');
    add(['| 2 | fakta | - | BPS |', '| 3 | fakta | - | BPS |']);
    expect(check(lintScript(dir), 'fakta')).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/^3 fakta eksternal \(paling banyak 2/) });
    add(['| 2 | fakta | - | – |']);
    expect(check(lintScript(dir), 'fakta').detail).toMatch(/tanpa sumber: 2/);
    add(['| 2 | fakta | - | BPS, perlu dicek |']);
    expect(check(lintScript(dir), 'fakta').detail).toMatch(/sumber belum terverifikasi: 2/);
  });
  it('the other genres are not checked for what-if parts', () => {
    gold();
    write('beats.json', B.beatsFile({ genre: 'edukasi', dur: 60 }));
    expect(lintScript(dir).checks.map(c => c.id)).not.toContain('twist');
  });
});

describe('the hook: the signature stays, the framing follows the kind of scenario', () => {
  let dir;
  // the golden script with another hook and kind; strict as given; others: the hooks of other what-if films (default none)
  const lint = (hook, scenario, { strict = true, others = [] } = {}) => {
    for (const f of ['lines.json', 'beats.json', 'FACTS.md']) fs.copyFileSync(path.join(GOLD, f), path.join(dir, f));
    const L = JSON.parse(fs.readFileSync(path.join(dir, 'lines.json'), 'utf8')); L[0] = { id: 'v1', beat: 'hook', text: hook };
    fs.writeFileSync(path.join(dir, 'lines.json'), JSON.stringify(L));
    const b = JSON.parse(fs.readFileSync(path.join(dir, 'beats.json'), 'utf8'));
    if (scenario) b.scenario = scenario; else delete b.scenario;
    fs.writeFileSync(path.join(dir, 'beats.json'), JSON.stringify(b));
    return check(lintScript(dir, { strict, others }), 'framing');
  };
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'framing-')); });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('proof: "Bagaimana jika besok pagi dinosaurus hidup" as SEJARAH_ALTERNATIF fails (a jump in time), strict or not', () => {
    for (const strict of [true, false]) {
      const c = lint('Bagaimana jika besok pagi dinosaurus hidup?', 'SEJARAH_ALTERNATIF', { strict });
      expect(c.status).toBe('FAIL');
      expect(c.detail).toMatch(/frasa lompat waktu "besok pagi" pada jenis SEJARAH_ALTERNATIF/);
      expect(c.detail).toMatch(/framing tidak cocok jenis SEJARAH_ALTERNATIF/);
    }
  });
  it('proof: "Bagaimana jika dinosaurus tidak pernah punah" as SEJARAH_ALTERNATIF passes', () => {
    expect(lint('Bagaimana jika dinosaurus tidak pernah punah?', 'SEJARAH_ALTERNATIF')).toMatchObject({ status: 'PASS', detail: 'SEJARAH_ALTERNATIF: "tidak pernah"' });
  });
  it('the four example hooks (hooks.json) each fit their kind', () => {
    const H = JSON.parse(fs.readFileSync(path.join(GOLD, 'hooks.json'), 'utf8'));
    expect(H.map(h => `${h.id}:${h.scenario}`)).toEqual(['dolar:KEJUTAN', 'terbang:KEMAMPUAN', 'dinosaurus:SEJARAH_ALTERNATIF', 'semut:SKALA']);
    for (const h of H) expect(lint(h.text, h.scenario).status, h.id).toBe('PASS');
  });
  it('framing that does not fit the kind: WARN, FAIL under SCRIPT_STRICT', () => {
    expect(lint('Bagaimana jika semut bernyanyi?', 'SKALA', { strict: false })).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/framing tidak cocok jenis SKALA/) });
    expect(lint('Bagaimana jika semut bernyanyi?', 'SKALA', { strict: true }).status).toBe('FAIL');
    // KEMAMPUAN needs the personal framing as well as the ability
    expect(lint('Bagaimana jika manusia bisa terbang?', 'KEMAMPUAN', { strict: false }).status).toBe('WARN');
    expect(lint('Bagaimana jika kita bisa terbang?', 'KEMAMPUAN').status).toBe('PASS');
    // SEJARAH_ALTERNATIF: a year counts as the past
    expect(lint('Bagaimana jika Majapahit masih berdiri sejak 1293?', 'SEJARAH_ALTERNATIF').status).toBe('PASS');
  });
  it('KEMAMPUAN: a time phrase right after "mulai" is when the ability starts, not a jump in time', () => {
    expect(lint('Coba bayangkan mulai detik ini, kamu bisa terbang tanpa pesawat.', 'KEMAMPUAN')).toMatchObject({ status: 'PASS', detail: 'KEMAMPUAN: "bisa"' });
    expect(lint('Bayangkan mulai hari ini kamu bisa bicara dengan kucing.', 'KEMAMPUAN').status).toBe('PASS');
    expect(lint('Bayangkan detik ini kamu bisa terbang.', 'KEMAMPUAN').status).toBe('FAIL');            // no "mulai": a jump
    expect(lint('Bayangkan mulai detik ini semut sebesar kucing.', 'SKALA').status).toBe('FAIL');     // only KEMAMPUAN has the onset
  });
  it('a jump in time fails for every kind but KEJUTAN', () => {
    expect(lint('Bagaimana jika tiba-tiba kamu bisa terbang?', 'KEMAMPUAN').status).toBe('FAIL');
    expect(lint('Bagaimana jika besok pagi semut sebesar kucing?', 'SKALA').status).toBe('FAIL');
    expect(lint('Bagaimana jika mendadak bulan hilang?', 'HILANG_ADA').status).toBe('FAIL');
    expect(lint('Bagaimana jika tiba-tiba harga beras naik dua kali?', 'KEJUTAN').status).toBe('PASS');
  });
  it('no kind in beats.json: WARN, whatever SCRIPT_STRICT says', () => {
    expect(lint('Bagaimana jika semut sebesar kucing?', null)).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/jenis skenario belum diisi/) });
  });
  it('hook monoton: the framing phrase is already in another what-if film\'s hook or an example (WARN); generic words do not count', () => {
    const others = [{ name: 'films/semut-raksasa', text: 'Bagaimana jika gajah sebesar gunung?' }];
    expect(lint('Bagaimana jika semut sebesar kucing?', 'SKALA', { others })).toMatchObject({ status: 'WARN', detail: 'hook monoton: "sebesar" juga di films/semut-raksasa' });
    expect(lint('Bagaimana jika semut seringan bulu?', 'SKALA', { others }).status).toBe('PASS');
    expect(lint('Bagaimana jika kita bisa terbang?', 'KEMAMPUAN', { others: [{ name: 'contoh terbang', text: 'Bagaimana jika kamu bisa terbang seperti burung?' }] }).status).toBe('PASS');   // "bisa" is generic
  });
  it('the repo\'s other what-if hooks: films/ (by beats.json genre or a what-if folder name) and the examples, never the film itself', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'repo-'));
    const film = (name, L, b) => { const d = path.join(root, 'films', name); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'lines.json'), JSON.stringify(L)); if (b) fs.writeFileSync(path.join(d, 'beats.json'), JSON.stringify(b)); return d; };
    film('apa-jadinya-jika-bulan-tidak-ada', [{ id: 'v1', text: 'Apa jadinya kalau Bulan tidak ada?' }]);
    film('kisah-semut', [{ id: 'v1', beat: 'hook', text: 'Bagaimana jika semut sebesar kucing?' }], { genre: W });
    film('cara-menyimpan-kopi', [{ id: 'v1', text: 'Kopimu tidak ada aromanya?' }]);
    const self = film('bagaimana-jika-hujan-tidak-ada', [{ id: 'v1', text: 'Bagaimana jika hujan tidak ada?' }]);
    fs.mkdirSync(path.join(root, 'docs', 'genre-bagaimana-jika'), { recursive: true });
    fs.copyFileSync(path.join(GOLD, 'hooks.json'), path.join(root, 'docs', 'genre-bagaimana-jika', 'hooks.json'));
    const names = whatifHooks(root, self).map(h => h.name).sort();
    expect(names).toEqual(['contoh dinosaurus', 'contoh dolar', 'contoh semut', 'contoh terbang', 'films/apa-jadinya-jika-bulan-tidak-ada', 'films/kisah-semut']);
    for (const f of ['beats.json', 'FACTS.md']) fs.copyFileSync(path.join(GOLD, f), path.join(self, f));
    const L = JSON.parse(fs.readFileSync(path.join(GOLD, 'lines.json'), 'utf8')); L[0] = { id: 'v1', beat: 'hook', text: 'Bagaimana jika hujan tidak ada?' };
    fs.writeFileSync(path.join(self, 'lines.json'), JSON.stringify(L));
    const b = JSON.parse(fs.readFileSync(path.join(self, 'beats.json'), 'utf8')); b.scenario = 'HILANG_ADA'; fs.writeFileSync(path.join(self, 'beats.json'), JSON.stringify(b));
    expect(check(lintScript(self, { root }), 'framing')).toMatchObject({ status: 'WARN', detail: 'hook monoton: "tidak ada" juga di films/apa-jadinya-jika-bulan-tidak-ada' });
    fs.rmSync(root, { recursive: true, force: true });
  });
});

describe('the CTA (every what-if film ends with it)', () => {
  let dir;
  const setup = (patch = L => L) => {
    for (const f of ['lines.json', 'beats.json', 'FACTS.md']) fs.copyFileSync(path.join(GOLD, f), path.join(dir, f));
    fs.writeFileSync(path.join(dir, 'lines.json'), JSON.stringify(patch(JSON.parse(fs.readFileSync(path.join(GOLD, 'lines.json'), 'utf8')))));
  };
  const cta = (strict = true) => check(lintScript(dir, { strict, others: [] }), 'cta');
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cta-')); });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('spoken word for word in the last beat: PASS', () => {
    setup();
    expect(cta()).toMatchObject({ status: 'PASS', detail: 'CTA persis diucapkan di v11 (beat terakhir)' });
  });
  it('missing: FAIL under SCRIPT_STRICT (and the cta beat is missing), WARN without', () => {
    setup(L => L.filter(l => l.beat !== 'cta'));
    expect(cta(true)).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/^CTA hilang/) });
    expect(cta(false).status).toBe('WARN');
    expect(check(lintScript(dir, { strict: false, others: [] }), 'beats').detail).toMatch(/beat tanpa baris: cta/);
  });
  it('only on screen, or said in other words: not spoken', () => {
    setup(L => L.map(l => (l.beat === 'cta' ? { ...l, text: 'Sampai jumpa!', screen: [G.WHATIF_CTA] } : l)));
    expect(cta()).toMatchObject({ status: 'FAIL', detail: 'CTA hanya tampil di layar, tidak diucapkan (v11)' });
    setup(L => L.map(l => (l.beat === 'cta' ? { ...l, text: 'Jangan lupa follow, ya.' } : l)));
    expect(cta().detail).toMatch(/CTA persis tidak diucapkan di v11/);
  });
  it('not the last line of the film: FAIL', () => {
    setup(L => [...L, { id: 'v13', beat: 'penutup', text: 'Sampai jumpa.' }]);
    expect(cta().detail).toMatch(/CTA bukan beat terakhir \(baris terakhir v13 → penutup\)/);
  });
  it('the form\'s own CTA (beats.json "cta") is the one checked', () => {
    setup(L => L.map(l => (l.beat === 'cta' ? { ...l, text: 'Follow untuk bagian dua!' } : l)));
    const b = JSON.parse(fs.readFileSync(path.join(dir, 'beats.json'), 'utf8')); b.cta = 'Follow untuk bagian dua!'; fs.writeFileSync(path.join(dir, 'beats.json'), JSON.stringify(b));
    expect(cta().status).toBe('PASS');
  });
  it('the CLI: SCRIPT_STRICT=0 turns the missing CTA into a WARN and exits 0', () => {
    setup(L => L.map(l => (l.beat === 'cta' ? { ...l, beat: 'penutup' } : l)));
    const run = env => spawnSync(process.execPath, [TOOL, dir], { encoding: 'utf8', env: { ...process.env, ...env } });
    const on = run({}), off = run({ SCRIPT_STRICT: '0' });
    expect(on.status).toBe(1); expect(on.stdout).toMatch(/FAIL cta {6}CTA hilang/);
    expect(off.status).toBe(0); expect(off.stdout).toMatch(/WARN cta {6}CTA hilang/);
  });
});

describe('the viewer\'s point of view: pov_kamu, hook_imajinatif, sensory, dramatis, penutup_tanya (WARN only, for now)', () => {
  let dir;
  const NEW = ['pov_kamu', 'hook_imajinatif', 'sensory', 'dramatis', 'penutup_tanya'];
  const setup = f => { for (const x of ['lines.json', 'beats.json', 'FACTS.md']) fs.copyFileSync(path.join(GOLD, x), path.join(dir, x));
    const L = JSON.parse(fs.readFileSync(path.join(dir, 'lines.json'), 'utf8')); fs.writeFileSync(path.join(dir, 'lines.json'), JSON.stringify(f(L))); };
  const run = (opts = {}) => Object.fromEntries(lintScript(dir, { others: [], ...opts }).checks.filter(c => NEW.includes(c.id)).map(c => [c.id, c]));
  const set = (L, id, text) => L.map(l => (l.id === id ? { ...l, text } : l));
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pov-')); });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('the golden script passes all five', () => {
    setup(L => L);
    expect(Object.values(run()).map(c => c.status)).toEqual(['PASS', 'PASS', 'PASS', 'PASS', 'PASS']);
  });
  it('pov_kamu: "kamu" at least twice in the narration; the cta beat (whose fixed sentence says "kamu") does not count', () => {
    setup(L => L.map(l => (l.beat === 'cta' ? l : { ...l, text: l.text.replace(/\b[Kk]amu\b/g, 'dia') })));
    expect(run().pov_kamu).toMatchObject({ status: 'WARN', detail: '"kamu" 0× di narasi; paling sedikit 2, tanpa beat cta' });
    setup(L => L.map(l => (l.beat === 'cta' || l.id === 'v2' ? l : { ...l, text: l.text.replace(/\b[Kk]amu\b/g, 'dia') })));
    expect(run().pov_kamu).toMatchObject({ status: 'PASS', detail: expect.stringMatching(/^"kamu" 2× di narasi \(v2\)/) });   // v2 says it twice
  });
  it('hook_imajinatif: bayangkan, coba, kalau kamu, andaikan; a statement or "Bagaimana jika" warns', () => {
    for (const t of ['Bayangkan kamu bangun, cek HP.', 'Coba bayangkan kamu bisa terbang.', 'Kalau kamu hidup di zaman dinosaurus.', 'Andaikan semut sebesar kucing.']) {
      setup(L => set(L, 'v1', t)); expect(run().hook_imajinatif.status, t).toBe('PASS');
    }
    for (const t of ['Bagaimana jika satu dolar jadi dua puluh ribu?', 'Satu dolar sekarang dua puluh ribu.', 'Kalau dolar naik, apa yang terjadi?']) {
      setup(L => set(L, 'v1', t)); expect(run().hook_imajinatif.status, t).toBe('WARN');
    }
  });
  it('sensory: one of kamu lihat / dengar / rasakan / cek / buka / pegang', () => {
    setup(L => set(set(L, 'v2', 'Aplikasi belanja terbuka. Barang di keranjang? Semuanya naik.'), 'v3', 'Bukan salah baca.'));
    expect(run().sensory).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/^tidak ada momen indrawi/) });
    for (const p of ['kamu dengar', 'kamu rasakan', 'kamu cek', 'kamu pegang']) {
      setup(L => set(set(L, 'v2', 'Aplikasi belanja terbuka.'), 'v3', `Lalu ${p} sesuatu yang aneh.`));
      expect(run().sensory, p).toMatchObject({ status: 'PASS', detail: `"${p}" di v3` });
    }
  });
  it('dramatis: eh tunggu, tapi coba tebak, dan yang aneh, tapi tunggu, anehnya (punctuation ignored)', () => {
    setup(L => set(L, 'v6', 'Di kebun kopi, ada yang justru tersenyum.'));
    expect(run().dramatis.status).toBe('WARN');
    for (const t of ['Tapi, coba tebak: ada yang justru tersenyum.', 'Dan yang aneh, ada yang justru tersenyum.', 'Tapi tunggu. Ada yang justru tersenyum.', 'Anehnya, ada yang justru tersenyum.']) {
      setup(L => set(L, 'v6', t)); expect(run().dramatis.status, t).toBe('PASS');
    }
  });
  it('penutup_tanya: the penutup, the last beat before the cta, asks the viewer a question', () => {
    setup(L => set(L, 'v10', 'Tapi kalau besok kurs benar-benar naik, kamu sudah tahu pihakmu.'));
    expect(run().penutup_tanya).toMatchObject({ status: 'WARN', detail: 'v9+v10 tanpa pertanyaan ke penonton ("?")' });
    setup(L => L.map(l => (l.beat === 'cta' ? { ...l, text: `${l.text} Setuju?` } : l.id === 'v10' ? { ...l, text: 'Kamu sudah tahu pihakmu.' } : l)));
    expect(run().penutup_tanya.status).toBe('WARN');                                                // a "?" in the cta does not count
  });
  it('WARN only: SCRIPT_STRICT does not make them FAIL, and the CLI exits 0 on them', () => {
    setup(L => L.map(l => (l.beat === 'cta' ? l : { ...l, text: l.text.replace(/\b[Kk]amu\b/g, 'dia').replace(/\?/g, '.').replace(/^Bayangkan /, 'Saat ').replace(/Eh, tunggu\. /, '') })));
    const r = run({ strict: true });
    expect(Object.values(r).map(c => c.status)).toEqual(['WARN', 'WARN', 'WARN', 'WARN', 'WARN']);
    const cli = spawnSync(process.execPath, [TOOL, dir], { encoding: 'utf8', env: { ...process.env, SCRIPT_STRICT: '1' } });
    expect(cli.stdout).toMatch(/^SCRIPT WARN/);
    expect(cli.status).toBe(0);
  });
});

// the second dollar film (5e6a3a6, Bu Tuti and Pak Darto, made as Bagaimana Jika before the viewer's point of view): untouched; every
// required check still passes, and the point-of-view checks warn
const V2 = 'films/bagaimana-jika-1-dollar-menjadi-20-000-rupia-2', V2C = '5e6a3a6';
const hasV2 = spawnSync('git', ['cat-file', '-e', `${V2C}:${V2}/lines.json`], { cwd: ROOT }).status === 0;
describe.skipIf(!hasV2)('the second dollar film (5e6a3a6)', () => {
  let dir;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dollar2-')); for (const f of ['lines.json', 'beats.json', 'FACTS.md']) fs.writeFileSync(path.join(dir, f), spawnSync('git', ['show', `${V2C}:${V2}/${f}`], { cwd: ROOT, encoding: 'utf8' }).stdout); });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));
  it('lint: WARN, not FAIL: the five point-of-view checks warn, every other check passes', () => {
    const r = lintScript(dir, { others: [] });
    expect(r.status).toBe('WARN');
    expect(r.checks.filter(c => c.status !== 'PASS').map(c => `${c.id}:${c.status}`)).toEqual(['pov_kamu:WARN', 'hook_imajinatif:WARN', 'sensory:WARN', 'dramatis:WARN', 'penutup_tanya:WARN']);
    expect(check(r, 'tokoh').detail).toMatch(/"Bu Tuti" \(diminta di wizard\) di 3 baris/);
  });
  it('the film in the working tree, if there, is left as committed', () => {
    for (const f of ['lines.json', 'beats.json', 'FACTS.md']) {
      const p = path.join(ROOT, V2, f);
      if (fs.existsSync(p)) expect(fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'), f).toBe(spawnSync('git', ['show', `${V2C}:${V2}/${f}`], { cwd: ROOT, encoding: 'utf8' }).stdout.replace(/\r\n/g, '\n'));
    }
  });
});

// the first what-if film, as committed (46cfb5f): made as Edukasi it passes; read as Bagaimana Jika it fails for the four weaknesses
const DOLLAR = 'films/bagaimana-jika-1-dollar-menjadi-20-000-rupiah', show = f => spawnSync('git', ['show', `46cfb5f:${DOLLAR}/${f}`], { cwd: ROOT, encoding: 'utf8' });
const hasDollar = show('lines.json').status === 0;
describe.skipIf(!hasDollar)('the dollar film (46cfb5f) is the test case', () => {
  let dir;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dollar-')); for (const f of ['lines.json', 'beats.json', 'FACTS.md']) fs.writeFileSync(path.join(dir, f), show(f).stdout); });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));
  it('as made (Edukasi): every check passes; that is the systemic gap', () => {
    expect(lintScript(dir).status).toBe('PASS');
  });
  it('as Bagaimana Jika (--genre): FAIL, with the reasons for statistics, research, twist, character and the missing closing', () => {
    const r = lintScript(dir, { genre: W });
    expect(r).toMatchObject({ status: 'FAIL', genre: W, relinted: 'edukasi' });
    expect(statuses(r)).toMatchObject({ beats: 'FAIL', tanya: 'WARN', tokoh: 'WARN', objek: 'WARN', twist: 'FAIL', insight: 'FAIL', ilustrasi: 'PASS', fakta: 'FAIL', penutup: 'FAIL', cta: 'FAIL',
      pov_kamu: 'WARN', hook_imajinatif: 'WARN', sensory: 'WARN', dramatis: 'WARN', penutup_tanya: 'WARN' });
    expect(check(r, 'framing').detail).toMatch(/jenis skenario belum diisi/);
    expect(check(r, 'beats').detail).toMatch(/beat tanpa baris: skenario, eskalasi, twist, insight, penutup/);
    expect(check(r, 'tanya').detail).toMatch(/v1: hook bukan pembuka what-if/);
    expect(check(r, 'ilustrasi').detail).toMatch(/2 angka ilustrasi, semua di FACTS\.md jenis ilustrasi/);   // no label needed any more
    expect(check(r, 'penutup').detail).toBe('tidak ada baris beat "penutup"');
    expect(check(r, 'fakta').detail).toMatch(/^4 fakta eksternal \(paling banyak 2: .*2,27 juta.*86%.*77,63%/);
    expect(check(r, 'fakta').detail).toMatch(/sumber belum terverifikasi: Inflasi 1998: 77,63%/);
    const cli = spawnSync(process.execPath, [TOOL, dir, '--genre', W], { encoding: 'utf8' });
    expect(cli.status).toBe(1);
    expect(cli.stdout).toMatch(/^SCRIPT FAIL · 8 baris · bagaimana-jika \(diperiksa sebagai bagaimana-jika; beats\.json: edukasi\)/);
  });
  it('the film in the working tree, if there, is left as committed', () => {
    const f = path.join(ROOT, DOLLAR, 'lines.json');
    if (fs.existsSync(f)) expect(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')).toBe(show('lines.json').stdout.replace(/\r\n/g, '\n'));
  });
});

describe('the Doodle Cerita helpers (styles/ keeps its folders; the old modules are untouched)', () => {
  const E = path.join(ROOT, 'styles', 'doodle-cerita', 'engine');
  it('whatif.js exports the montage, the split and the end card; nothing draws a CONTOH stamp', () => {
    const w = fs.readFileSync(path.join(E, 'whatif.js'), 'utf8');
    for (const fn of ['makePriceMontage', 'makeSplit', 'makeEndCard']) expect(w).toMatch(new RegExp(`export function ${fn}\\b`));
    expect(w).not.toMatch(/contohStamp|contohSign|export const CONTOH|contoh = (true|false)/);
    expect(w).toMatch(/makeEndCard\(\{ channel = '', follow = 'FOLLOW', subscribe = 'SUBSCRIBE'/);
    expect(w).toMatch(/target: V3\(0, 1\.4, 0\), cam: V3\(0, 1\.55, 5\)/);                     // the camera that keeps it above the subtitles
    expect(fs.readFileSync(path.join(E, 'captions.js'), 'utf8')).toMatch(/h = 1920 \} = \{\}\) \{/);   // makeSubs has no contoh option
  });
  it('no engine module, film source or catalog entry renders the word CONTOH (any style, any genre)', () => {
    const files = spawnSync('git', ['ls-files', 'styles/*/engine/*.js', 'styles/*/demo/**/*.js', 'app/preview/catalog.json'], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
    expect(files.length).toBeGreaterThan(5);
    const hits = files.filter(f => /['"`][^'"`\n]*\bCONTOH\b[^'"`\n]*['"`]|·\s*contoh\b/i.test(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\s*\/\/.*$/gm, '')));
    expect(hits).toEqual([]);
  });
  it('no other engine module changed (the asset catalog builds from them)', () => {
    const r = spawnSync('git', ['diff', '--name-only', 'main', '--', 'styles/'], { cwd: ROOT, encoding: 'utf8' });
    if (r.status !== 0) return;
    expect(r.stdout.split('\n').filter(f => /\/engine\//.test(f) && !/engine\/(captions\.js|README\.md|whatif\.js)$/.test(f))).toEqual([]);
  });
});
