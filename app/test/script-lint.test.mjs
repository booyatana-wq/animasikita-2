// tools/script_lint.mjs (brief level 2): each check on small film folders, the CLI's exit code, and the repo's own films.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const B = require('../electron/lib/beats.cjs');
const ROOT = path.resolve(import.meta.dirname, '..', '..'), TOOL = path.join(ROOT, 'tools', 'script_lint.mjs');
const { lintScript, wordNumbers, FILLER } = await import(pathToFileURL(TOOL).href);

let dir;
const write = (f, v) => fs.writeFileSync(path.join(dir, f), typeof v === 'string' ? v : JSON.stringify(v));
const check = (r, id) => r.checks.find(c => c.id === id);
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lint-')); });
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

// a marketing film that passes: one line per beat, product and CTA spoken, the number in FACTS.md
const good = () => {
  write('beats.json', B.beatsFile({ genre: 'marketing', dur: 30, product: 'KafeKita', cta: 'Coba gratis 3 minggu di kafemu!' }));
  write('lines.json', [
    { id: 'v1', beat: 'hook', text: 'Udah tiga kali angkat tangan, akhirnya teriak, dong.' },
    { id: 'v2', beat: 'problem', text: 'Pelayannya sibuk, sendok nggak datang-datang.' },
    { id: 'v3', beat: 'product', text: 'Dengan Kafe Kita, pesan dari meja.' },
    { id: 'v4', beat: 'proof1', text: 'Pindai QR, ketuk Panggil Pelayan.' },
    { id: 'v5', beat: 'proof2', text: 'Tablet kasir berbunyi: meja 7.' },
    { id: 'v6', beat: 'cta', text: 'Coba gratis 3 minggu di kafemu!' },
  ]);
  write('FACTS.md', '| "Tiga kali" | voice | topic |\n| Meja 7 | contoh |\n| gratis 3 minggu | CTA |\n');
};

describe('script lint', () => {
  it('a good marketing script passes every check', () => {
    good();
    const r = lintScript(dir);
    expect(r.status).toBe('PASS');
    expect(r.checks.map(c => `${c.id} ${c.status}`)).toEqual(['beats PASS', 'hook PASS', 'numbers PASS', 'filler PASS', 'product PASS', 'cta PASS', 'length PASS', 'gaya_ngobrol PASS']);
  });
  it('no lines.json: NONE, nothing to check', () => {
    expect(lintScript(dir).status).toBe('NONE');
  });
  it('beats: a missing required beat, an unknown beat, beats out of order', () => {
    good();
    const L = JSON.parse(fs.readFileSync(path.join(dir, 'lines.json'), 'utf8'));
    write('lines.json', L.filter(l => l.beat !== 'proof2'));
    expect(check(lintScript(dir), 'beats')).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/beat tanpa baris: proof2/) });
    write('lines.json', L.map(l => l.id === 'v5' ? { ...l, beat: 'bonus' } : l));
    expect(check(lintScript(dir), 'beats').detail).toMatch(/tidak dikenal: v5→bonus/);
    write('lines.json', [L[0], L[2], L[1], ...L.slice(3)]);
    expect(check(lintScript(dir), 'beats').detail).toMatch(/urutan terbalik/);
    write('lines.json', L.map(({ beat, ...l }) => (l.id === 'v2' ? l : { ...l, beat })));
    expect(check(lintScript(dir), 'beats')).toMatchObject({ status: 'FAIL' });          // problem beat now empty
  });
  it('hook: the timeline\'s first start within 3 s; before the voice, the first line must be the hook beat', () => {
    good();
    fs.mkdirSync(path.join(dir, 'vo_el'));
    write('vo_el/timeline.json', { dur: 30, lines: [{ id: 'v1', t0: 3.4, t1: 6 }] });
    expect(check(lintScript(dir), 'hook')).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/3\.40 dtk/) });
    write('vo_el/timeline.json', { dur: 30, lines: [{ id: 'v1', t0: .12, t1: 3 }] });
    expect(check(lintScript(dir), 'hook').status).toBe('PASS');
    fs.rmSync(path.join(dir, 'vo_el'), { recursive: true });
    const L = JSON.parse(fs.readFileSync(path.join(dir, 'lines.json'), 'utf8'));
    write('lines.json', [{ ...L[1], beat: 'problem' }, { ...L[0], beat: 'hook' }, ...L.slice(2)]);
    expect(check(lintScript(dir), 'hook').status).toBe('FAIL');
  });
  it('numbers: a digit missing from FACTS.md fails, one in words warns; thousands separators match', () => {
    good();
    write('FACTS.md', 'Meja 7. gratis 3 minggu.');
    expect(check(lintScript(dir), 'numbers').status).toBe('PASS');                // "tiga" counts: 3 is in FACTS.md as a digit
    write('lines.json', [...JSON.parse(fs.readFileSync(path.join(dir, 'lines.json'), 'utf8')), { id: 'v7', beat: 'cta', text: 'Satu banding lima belas.' }]);
    expect(check(lintScript(dir), 'numbers')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/lima belas \(15\)/) });
    good();
    write('FACTS.md', 'Meja 7.');
    expect(check(lintScript(dir), 'numbers')).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/: 3$/) });
    fs.rmSync(path.join(dir, 'FACTS.md'));
    expect(check(lintScript(dir), 'numbers').detail).toMatch(/tidak ada FACTS\.md/);
    write('lines.json', [{ id: 'v1', text: 'Harga turun dari Rp 6.500 ke Rp 5.000.' }]);
    write('FACTS.md', 'price board 6500 → 5000 (contoh)');
    expect(check(lintScript(dir), 'numbers').status).toBe('PASS');
  });
  it('numbers in words: compounds read as values', () => {
    expect(wordNumbers('satu banding lima belas, tiga ratus gram, seribu lima ratus, satu karung').map(x => x.value)).toEqual([15, 300, 1500]);
    expect(wordNumbers('dua puluh lima persen dan seratus dua puluh ribu').map(x => x.value)).toEqual([25, 120000]);
  });
  it('filler phrases fail', () => {
    good();
    write('lines.json', [{ id: 'v1', beat: 'hook', text: 'Tahukah kamu, di era modern ini semua serba cepat?' }]);
    const c = check(lintScript(dir), 'filler');
    expect(c.status).toBe('FAIL');
    expect(c.detail).toMatch(/tahukah kamu/);
    expect(c.detail).toMatch(/di era modern ini/);
    expect(FILLER).toContain('semoga bermanfaat');
  });
  it('marketing: the product name (spaces and case aside) and the exact CTA', () => {
    good();
    const L = JSON.parse(fs.readFileSync(path.join(dir, 'lines.json'), 'utf8'));
    write('lines.json', L.map(l => l.beat === 'cta' ? { ...l, text: 'Ayo coba sekarang!' } : l));
    expect(check(lintScript(dir), 'cta')).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/v6/) });
    write('lines.json', L.map(l => ({ ...l, text: l.text.replace('Kafe Kita', 'aplikasi ini') })));
    expect(check(lintScript(dir), 'product').status).toBe('FAIL');
    write('beats.json', { ...B.beatsFile({ genre: 'marketing', dur: 30 }), product: '', cta: '' });
    write('lines.json', L);
    const r = lintScript(dir);
    expect([check(r, 'product').status, check(r, 'cta').status, r.status]).toEqual(['WARN', 'WARN', 'WARN']);
  });
  it('a CTA split over two cta lines still counts', () => {
    good();
    const L = JSON.parse(fs.readFileSync(path.join(dir, 'lines.json'), 'utf8')).slice(0, 5);
    write('lines.json', [...L, { id: 'v6', beat: 'cta', text: 'Coba gratis 3 minggu' }, { id: 'v7', beat: 'cta', text: 'di kafemu!' }]);
    expect(check(lintScript(dir), 'cta')).toMatchObject({ status: 'PASS', detail: 'CTA persis di v6+v7' });
  });
  it('length: a beat far over its time warns; edukasi takeaway longer than 14 words warns', () => {
    write('beats.json', B.beatsFile({ genre: 'edukasi', dur: 30 }));
    const long = 'kata '.repeat(40).trim();
    write('lines.json', ['hook', 'fact1', 'fact2', 'mechanism', 'takeaway', 'close'].map((b, i) => ({ id: `v${i + 1}`, beat: b, text: b === 'takeaway' ? long : 'Kalimat pendek.' })));
    const r = lintScript(dir);
    expect(check(r, 'length')).toMatchObject({ status: 'WARN', detail: expect.stringMatching(/takeaway/) });
    expect(check(r, 'takeaway')).toMatchObject({ status: 'WARN', detail: '40 kata (paling banyak 14)' });
    expect(r.status).toBe('WARN');
  });
  it('the CLI: exit 1 on FAIL, SCRIPT_STRICT=0 reports and exits 0, --json', () => {
    good();
    write('lines.json', [{ id: 'v1', beat: 'hook', text: 'Semoga bermanfaat.' }]);
    const run = env => spawnSync(process.execPath, [TOOL, dir], { encoding: 'utf8', env: { ...process.env, ...env } });
    const a = run({});
    expect(a.status).toBe(1);
    expect(a.stdout).toMatch(/^SCRIPT FAIL · 1 baris · marketing/);
    expect(run({ SCRIPT_STRICT: '0' }).status).toBe(0);
    const j = spawnSync(process.execPath, [TOOL, dir, '--json'], { encoding: 'utf8', env: { ...process.env, SCRIPT_STRICT: '0' } });
    expect(JSON.parse(j.stdout).status).toBe('FAIL');
  });
});

describe('the repo\'s films never FAIL as made (without beats.json, made before level 2, the beat check skips)', () => {
  const films = fs.existsSync(path.join(ROOT, 'films')) ? fs.readdirSync(path.join(ROOT, 'films')).filter(f => fs.existsSync(path.join(ROOT, 'films', f, 'lines.json'))) : [];
  it.each(films.length ? films : ['(none)'])('%s', f => {
    if (f === '(none)') return;
    const dir = path.join(ROOT, 'films', f), r = lintScript(dir);
    expect(r.status, JSON.stringify(r.checks)).not.toBe('FAIL');
    expect(check(r, 'beats').status).toBe(fs.existsSync(path.join(dir, 'beats.json')) ? 'PASS' : 'SKIP');
  });
});
