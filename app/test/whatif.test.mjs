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
const { lintScript, factRows } = await import(pathToFileURL(TOOL).href);
const W = 'bagaimana-jika';
const check = (r, id) => r.checks.find(c => c.id === id);
const statuses = r => Object.fromEntries(r.checks.map(c => [c.id, c.status]));

describe('the beat sheet', () => {
  it('60 s: hook 0–4 (a question), skenario 4–14, eskalasi 14–26, twist 26–38, insight 38–50, penutup 50–60, an emotion each', () => {
    const s = B.beatSheet(W, 60);
    expect(s.map(b => [b.id, ...b.t])).toEqual([['hook', 0, 4], ['skenario', 4, 14], ['eskalasi', 14, 26], ['twist', 26, 38], ['insight', 38, 50], ['penutup', 50, 60]]);
    expect(s.map(b => b.emo)).toEqual(['penasaran', 'akrab', 'cemas', 'kaget', 'paham', 'hangat']);
    expect(s.every(b => b.required && b.max_chars === Math.round((b.t[1] - b.t[0]) * 15 * .95))).toBe(true);
  });
  it('30 s: the same six beats, the hook still 0–4, ending at 30', () => {
    const s = B.beatSheet(W, 30);
    expect(s.map(b => b.id)).toEqual(['hook', 'skenario', 'eskalasi', 'twist', 'insight', 'penutup']);
    expect(s[0].t).toEqual([0, 4]);
    expect(s[s.length - 1].t[1]).toBe(30);
    for (let i = 1; i < s.length; i++) expect(s[i].t[0]).toBe(s[i - 1].t[1]);
  });
  it('the other genres keep their sheets (hook window from the duration, no hook emotion)', () => {
    expect(B.beatSheet('edukasi', 60)[0]).toEqual(expect.objectContaining({ t: [0, 7.2] }));
    expect(B.beatSheet('cerita', 30)[0].emo).toBeUndefined();
  });
  it('beats.json carries the character, the object, the twist and the research switch, for this genre only', () => {
    const f = B.beatsFile({ genre: W, dur: 60, character: 'Bu Tuti', object: 'kedelai', twist: 'petani kopi', research: false });
    expect(f).toMatchObject({ genre: W, dur: 60, character: 'Bu Tuti', object: 'kedelai', twist: 'petani kopi', research: false });
    expect(B.beatsFile({ genre: 'edukasi', dur: 60, character: 'x' }).character).toBeUndefined();
    expect(JSON.parse(fs.readFileSync(path.join(GOLD, 'beats.json'), 'utf8'))).toEqual(B.beatsFile({ genre: W, dur: 60, character: 'Bu Tuti', object: 'kedelai', twist: 'petani kopi yang menjual ke luar negeri justru untung', research: false }));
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
  it('the topic prompt: an imaginative question, a named character and object, the twist as a contrast, illustrations labelled', () => {
    const p = topicPrompt({ title: form.title, dur: 60, style: styles.find(s => s.slug === 'doodle-cerita'), genre: W });
    for (const x of ['Tujuan konten: Bagaimana Jika', '"Bagaimana jika …?"', 'tokoh bernama', 'objek personal', 'JUSTRU untung', 'paling banyak 14 kata', 'contoh, bukan ramalan', 'berlabel CONTOH', 'Tokoh: <nama>; Objek: <objek personal>; Twist:'])
      expect(p, x).toContain(x);
  });
  it('validate keeps the what-if fields (trimmed), checks their length, and research is off unless asked', () => {
    const v = validate(form, styles, {});
    expect(v).toMatchObject({ genre: W, character: 'Bu Tuti', object: 'kedelai', twist: 'petani kopi eksportir justru untung', research: false });
    expect(validate({ ...form, research: true }, styles, {}).research).toBe(true);
    expect(validate(form, styles, { WHATIF_RESEARCH: '1' }).research).toBe(true);
    expect(validate({ ...form, genre: 'edukasi', character: 'Bu Tuti' }, styles, { WHATIF_RESEARCH: '1' })).toMatchObject({ character: '', research: false });
    expect(() => validate({ ...form, character: 'x'.repeat(41) }, styles, {})).toThrow(/Karakter paling banyak 40/);
    expect(() => validate({ ...form, twist: 'x'.repeat(201) }, styles, {})).toThrow(/Twist paling banyak 200/);
  });
  it('the brief: the rubric, the golden example, no web research, FACTS.md types, the lines.json fields, the engine helpers', () => {
    const b = buildBrief(validate(form, styles, {}), 'bagaimana-jika-satu-dolar');
    for (const x of ['Content purpose (TUJUAN KONTEN): Bagaimana Jika', '## Script rubric: Bagaimana Jika', 'imaginative question', 'never one more fact', 'at most 14 words',
      '- Character (named, the same person all film long): "Bu Tuti"', '"kedelai"', 'petani kopi eksportir', 'docs/genre-bagaimana-jika/CONTOH.md', 'No web research', 'curl, wget',
      '| Angka | Jenis | Dipakai di | Sumber | Label layar |', '"contoh": true', '"screen"', '"quote": true', 'styles/doodle-cerita/engine/whatif.js', 'makePriceMontage', 'makeSplit', '{ contoh: [line ids] }',
      'hook / skenario / eskalasi / twist / insight / penutup', '- twist (twist, 26–38 s, <= 171 chars, emotion kaget)']) expect(b, x).toContain(x);
    expect(b).not.toContain('Web research: allowed');
    const r = buildBrief(validate({ ...form, research: true }, styles, {}), 'x');
    expect(r).toContain('Web research: allowed by the owner (WHATIF_RESEARCH=1)');
    expect(r).not.toContain('No web research');
    const e = buildBrief(validate({ ...form, genre: 'edukasi' }, styles, {}), 'x');
    expect(e).not.toContain('genre-bagaimana-jika');
  });
  it('empty fields: the agent picks the character, object and twist and writes them into beats.json', () => {
    const b = buildBrief(validate({ ...form, character: '', object: '', twist: '' }, styles, {}), 'x');
    expect(b).toContain('invent one (an honorific and a name, e.g. "Bu Tuti") and write it into beats.json "character"');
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

  it('the golden example (docs/genre-bagaimana-jika) passes every check', () => {
    const r = lintScript(GOLD);
    expect(r.status, JSON.stringify(r.checks)).toBe('PASS');
    expect(r.checks.map(c => c.id)).toEqual(['beats', 'hook', 'numbers', 'filler', 'length', 'tanya', 'tokoh', 'objek', 'twist', 'insight', 'ilustrasi', 'fakta', 'penutup']);
    expect(check(r, 'tokoh').detail).toMatch(/"Bu Tuti" di 2 baris/);
    expect(check(r, 'ilustrasi').detail).toMatch(/4 angka ilustrasi, semua berlabel CONTOH/);
  });
  it('the golden example\'s CONTOH.md holds the appendix script word for word', () => {
    const md = fs.readFileSync(path.join(GOLD, 'CONTOH.md'), 'utf8');
    for (const s of ['Bagaimana jika besok pagi, satu dolar jadi dua puluh ribu rupiah?', 'Bu Tuti buka warung.', 'Bukan tujuh.', 'Sparepart motor naik.', 'Tapi ada yang tersenyum.', 'Yang untung: yang jual ke luar negeri.', 'kurs bisa terasa sampai ke meja makan.']) expect(md).toContain(s);
  });
  it('an illustrative number without the CONTOH label fails; SCRIPT_STRICT=0 only reports it', () => {
    write('lines.json', edit(gold(), 'v3', { contoh: false }));
    const r = lintScript(dir);
    expect(check(r, 'ilustrasi')).toMatchObject({ status: 'FAIL', detail: 'v3: 5 (ilustrasi) tanpa label CONTOH di layar; v3: 7 (ilustrasi) tanpa label CONTOH di layar' });
    const run = env => spawnSync(process.execPath, [TOOL, dir], { encoding: 'utf8', env: { ...process.env, ...env } });
    expect(run({}).status).toBe(1);
    expect(run({ SCRIPT_STRICT: '0' }).status).toBe(0);
  });
  it('a number with no FACTS.md row fails; "CONTOH" in the line\'s screen text counts as the label', () => {
    const L = gold();
    write('lines.json', edit(L, 'v4', { text: 'Bensin naik jadi tiga belas ribu.' }));
    expect(check(lintScript(dir), 'ilustrasi').detail).toMatch(/v4: 13000 tanpa entri FACTS\.md/);
    write('lines.json', edit(L, 'v3', { contoh: undefined, screen: ['5 KARUNG · CONTOH'] }));
    expect(check(lintScript(dir), 'ilustrasi').status).toBe('PASS');
  });
  it('the twist: missing fails, a new fact fails, no contrast word warns', () => {
    const L = gold();
    write('lines.json', L.filter(l => l.beat !== 'twist'));
    expect(check(lintScript(dir), 'twist')).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/twist hilang/) });
    write('FACTS.md', fs.readFileSync(path.join(dir, 'FACTS.md'), 'utf8') + '\n| Angka | Jenis | Dipakai di | Sumber |\n|---|---|---|---|\n| 1,47 miliar dolar | fakta | v7 | UN Comtrade |\n');
    write('lines.json', edit(L, 'v7', { text: 'Tapi ekspor kopi bernilai 1,47 miliar dolar.' }));
    expect(check(lintScript(dir), 'twist')).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/fakta tambahan \(1\.47\)/) });
    gold();
    write('lines.json', edit(edit(L, 'v6', { text: 'Ada yang tersenyum. Petani kopi yang jual ke luar negeri.' }), 'v7', { text: 'Tiap dolar yang masuk jadi lebih banyak rupiah.' }));
    expect(check(lintScript(dir), 'twist').status).toBe('WARN');
  });
  it('the hook: not a what-if question warns; "Bayangkan …" counts; too long warns', () => {
    const L = gold();
    write('lines.json', edit(L, 'v1', { text: 'Kurs dolar naik ke dua puluh ribu rupiah.' }));
    expect(check(lintScript(dir), 'tanya')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/bukan pertanyaan/) });
    write('lines.json', edit(L, 'v1', { text: 'Bayangkan satu dolar jadi dua puluh ribu rupiah.' }));
    expect(check(lintScript(dir), 'tanya').status).toBe('PASS');
    fs.mkdirSync(path.join(dir, 'vo_el'));
    write('vo_el/timeline.json', { dur: 60, lines: [{ id: 'v1', t0: .1, t1: 5.2 }] });
    expect(check(lintScript(dir), 'tanya')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/terlalu lama: 5\.2 dtk \(timeline/) });
  });
  it('the character: named once warns, never named fails (voice and screen both count)', () => {
    const L = gold();
    write('lines.json', edit(L, 'v10', { screen: [] }));
    expect(check(lintScript(dir), 'tokoh')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/di 1 baris/) });
    write('lines.json', L.map(l => ({ ...l, text: l.text.replace('Bu Tuti', 'Pemilik warung'), screen: [] })));
    write('beats.json', { ...JSON.parse(fs.readFileSync(path.join(dir, 'beats.json'), 'utf8')), character: '' });
    expect(check(lintScript(dir), 'tokoh').status).toBe('FAIL');
  });
  it('the object, the insight, the closing line', () => {
    const L = gold();
    write('lines.json', edit(L, 'v11', { text: 'Karena barangnya impor, kurs bisa terasa sampai ke meja makan.' }));
    expect(check(lintScript(dir), 'objek')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/tidak kembali di penutup/) });
    write('lines.json', edit(L, 'v9', { text: 'Yang rugi adalah semua orang yang membeli barang impor, dan yang untung adalah semua yang menjual ke luar negeri.' }));
    expect(check(lintScript(dir), 'insight')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/v9 \(quote\): 19 kata/) });
    write('lines.json', edit(L, 'v11', { screen: [] }));
    expect(check(lintScript(dir), 'penutup').status).toBe('WARN');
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
  it('as Bagaimana Jika (--genre): FAIL, with the reasons for statistics, research, twist, character and the unlabelled illustration', () => {
    const r = lintScript(dir, { genre: W });
    expect(r).toMatchObject({ status: 'FAIL', genre: W, relinted: 'edukasi' });
    expect(statuses(r)).toMatchObject({ beats: 'FAIL', tanya: 'WARN', tokoh: 'FAIL', objek: 'WARN', twist: 'FAIL', insight: 'FAIL', ilustrasi: 'FAIL', fakta: 'FAIL', penutup: 'FAIL' });
    expect(check(r, 'beats').detail).toMatch(/beat tanpa baris: skenario, eskalasi, twist, insight, penutup/);
    expect(check(r, 'tanya').detail).toMatch(/v1: hook bukan pertanyaan/);
    expect(check(r, 'ilustrasi').detail).toMatch(/v1: 20000 \(ilustrasi\) tanpa label CONTOH/);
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
  it('whatif.js exports the stamp, the montage and the split; captions.js takes the contoh lines', () => {
    const w = fs.readFileSync(path.join(E, 'whatif.js'), 'utf8');
    for (const fn of ['contohStamp', 'contohSign', 'makePriceMontage', 'makeSplit']) expect(w).toMatch(new RegExp(`export function ${fn}\\b`));
    expect(fs.readFileSync(path.join(E, 'captions.js'), 'utf8')).toMatch(/contoh = \[\] \} = \{\}\) \{/);
  });
  it('no other engine module changed (the asset catalog builds from them)', () => {
    const r = spawnSync('git', ['diff', '--name-only', 'main', '--', 'styles/'], { cwd: ROOT, encoding: 'utf8' });
    if (r.status !== 0) return;
    expect(r.stdout.split('\n').filter(f => f && !/engine\/(captions\.js|README\.md|whatif\.js)$/.test(f))).toEqual([]);
  });
});
