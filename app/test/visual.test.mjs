// The visual quality gate: the plan of a new film's world, the visual lint, and the engine pieces they rely on (feat/visual-variety).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { lintVisual, digest, overlap, beatTimes } from '../../tools/visual_lint.mjs';
const req = createRequire(import.meta.url), V = req('../electron/lib/visual.cjs'), B = req('../electron/lib/beats.cjs'), { buildBrief, validate } = req('../electron/lib/brief.cjs');
const ROOT = path.resolve(import.meta.dirname, '..', '..'), E = path.join(ROOT, 'styles', 'doodle-cerita', 'engine'), eng = f => fs.readFileSync(path.join(E, f), 'utf8');
const T = ['Bagaimana jika bulan tidak ada?', 'Bagaimana jika semua nyamuk punah?', 'Bagaimana jika semua password bocor?'];

describe('the environment kit (styles/doodle-cerita/engine)', () => {
  const src = eng('env.js');
  it('env.js and the catalogue list the same worlds, hours and palettes', () => {
    const got = Object.fromEntries([...src.matchAll(/^ {2}(\w+): \{ time: '(\w+)', palette: '(\w+)', times: \[([^\]]+)\], palettes: \[([^\]]+)\]/gm)].map(m => [m[1], { time: m[2], palette: m[3], times: m[4].replace(/['\s]/g, '').split(','), palettes: m[5].replace(/['\s]/g, '').split(',') }]));
    expect(Object.keys(got)).toEqual(V.WORLD_IDS);
    for (const id of V.WORLD_IDS) { expect(got[id], id).toMatchObject({ times: V.WORLDS[id].times, palettes: V.WORLDS[id].palettes }); expect(got[id].times[0]).toBe(got[id].time); expect(got[id].palettes[0]).toBe(got[id].palette); }
    for (const id of ['angkasa', 'langit', 'pantai', 'hutan', 'kota', 'kamar', 'dapur', 'halaman']) expect(V.WORLD_IDS).toContain(id);
    for (const p of ['bintang', 'hujan', 'debu', 'kabut']) expect(src).toMatch(new RegExp(`^  ${p}: c =>`, 'm'));
  });
  it('makeWorld() with no arguments is still the village daylight (old films)', () => {
    const w = eng('world.js');
    expect(w).toMatch(/export function makeWorld\(domain = null, opts = \{\}\)/); expect(w).toMatch(/if \(domain\) world\.env = makeEnv/);
    for (const s of ["top: '#3f8fd8'", 'Fog(HAZE, 40, 160)', '0xbfdcff, 0xd9a874, 1.05', '0xfff1dc, 2.6', 'Vector3(-.55, 1.35, .75)']) expect(w).toContain(s);
  });
  it('the ending is in the world, with its three kinds, and the grammar has its shots', () => {
    const e = eng('ending.js'); expect(e).toMatch(/END_KINDS = \['karton', 'papan', 'hp'\]/); expect(V.END_KINDS).toEqual(['karton', 'papan', 'hp']); expect(e).toContain('in_world: true');
    for (const f of ['establishing', 'pushIn', 'orbit', 'handheld', 'ctaPush']) expect(eng('grammar.js')).toMatch(new RegExp(`export const ${f}\\b`));
    expect(eng('main.js')).toContain('window.VISUAL');
  });
});

describe('the plan of a new film', () => {
  it('three topics get three worlds', () => {
    let rec = []; const got = T.map((t, i) => { const p = V.planVisual(t, '', 's' + i, rec); rec = [{ slug: 's' + i, sig: { ...p.plan, pieces: [] }, ending: p.ending }, ...rec]; return p; });
    expect(got.map(p => p.plan.domain)).toEqual(['langit', 'halaman', 'kamar']); expect(new Set(got.map(p => p.plan.palette)).size).toBe(3); expect(new Set(got.map(p => p.ending)).size).toBe(3);
  });
  it('the same title five times never repeats a look of the last three', () => {
    let rec = [];
    for (let i = 0; i < 5; i++) { const { plan, ending } = V.planVisual(T[0], '', 'x' + i, rec.slice(0, 3)); for (const r of rec.slice(0, 3)) expect(`${plan.domain}/${plan.palette}`).not.toBe(`${r.sig.domain}/${r.sig.palette}`); rec = [{ slug: 'x' + i, sig: { ...plan, pieces: [] }, ending }, ...rec]; }
  });
  it('the village is only for the economy, and a title word names its world', () => {
    for (const [d, w] of Object.entries(V.BY_DOMAIN)) if (d !== 'EKONOMI') expect(w).not.toContain('desa');
    expect(V.worldsFor('Bagaimana jika laut mengering?').worlds[0]).toBe('pantai'); expect(V.worldsFor('Kenapa harga beras naik?').worlds).toContain('desa');
  });
  it('beats.json and the brief carry it; other styles do not', () => {
    const visual = { ...V.planVisual(T[1], '', 'nyamuk', [{ slug: 'film-lama', sig: { domain: 'desa', time: 'siang', palette: 'desa', pieces: [] } }]), at: '2026-12-10T00:00:00.000Z' };
    expect(B.beatsFile({ genre: 'edukasi', dur: 60 })).not.toHaveProperty('visual'); expect(B.beatsFile({ genre: 'edukasi', dur: 60 }, { visual }).visual).toMatchObject({ plan: { domain: 'halaman' }, at: visual.at });
    const styles = [{ slug: 'doodle-cerita', name: 'Doodle Cerita', hasEngine: true }, { slug: 'kafekita-flat', name: 'KafeKita Flat', hasEngine: true }], form = { title: T[1], topic: 'Nyamuk punah dan halaman jadi sunyi.', dur: 60, style: 'doodle-cerita', genre: 'bagaimana-jika', voiceId: 'abcdefgh12', speed: 1.1, preset: 'final' };
    const b = buildBrief(validate(form, styles, {}), 'nyamuk', { visual });
    for (const x of ['## World, camera and ending', 'world "halaman"', 'film-lama = desa/siang/desa', 'FORBIDDEN: copying a sibling film', 'makeEndScene', 'ctaPush', 'swell.py', 'node tools/visual_lint.mjs films/nyamuk --save']) expect(b, x).toContain(x);
    expect(buildBrief(validate(form, styles, {}), 'nyamuk')).toContain('## World, camera and ending');       // without the studio's plan too
    expect(buildBrief(validate({ ...form, style: 'kafekita-flat' }, styles, {}), 'nyamuk')).not.toContain('## World, camera and ending');
  });
});

describe('the visual lint', () => {
  let root; const sig = (domain, palette, pieces) => ({ domain, time: 'malam', palette, pieces });
  const good = { signature: sig('langit', 'indigo', ['bukit', 'bulan', 'lentera']), ending: { kind: 'papan', in_world: true, buttons: ['FOLLOW', 'SUBSCRIBE'], callback: true, cues: { from: 22, card: 26.9, follow: 27.2, subscribe: 27.6, tap: 28.6 }, cta: 27 }, at: '2026-12-05T00:00:00Z',
    shots: [{ name: 'A', t0: 0, t1: 5, moves: ['push-in'] }, { name: 'B', t0: 5, t1: 25, moves: ['orbit'] }, { name: 'C', t0: 25, t1: 30, moves: ['push-in', 'orbit'] }] };
  const film = (slug, visual, files = {}) => { const d = path.join(root, 'films', slug); fs.mkdirSync(path.join(d, 'src'), { recursive: true }); fs.writeFileSync(path.join(d, 'beats.json'), JSON.stringify({ ...B.beatsFile({ genre: 'bagaimana-jika', dur: 30 }), ...(visual ? { visual } : {}) })); for (const f in files) fs.writeFileSync(path.join(d, 'src', f), files[f]); return d; };
  const at = (r, id) => r.checks.find(c => c.id === id);
  beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), 'vis-')); }); afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it('PASS for a world of its own; NONE for a film made before it', () => {
    film('lama', { ...good, signature: sig('pantai', 'laut', ['laut']), at: '2026-12-01T00:00:00Z' });
    const r = lintVisual(film('baru', good, { 'film.js': 'makeEndScene(world)' }), { root, strict: true });
    expect(r.checks.map(c => `${c.id} ${c.status}`)).toEqual(['lingkungan PASS', 'salinan PASS', 'ending PASS', 'tombol PASS', 'kamera PASS']); expect(at(r, 'lingkungan').detail).toContain('berbeda dari lama (pantai/laut)');
    expect(lintVisual(film('tua', null), { root }).status).toBe('NONE');
  });
  it('the same look as one of the last three: WARN, strict: FAIL; a fourth one back is free, and so is another palette', () => {
    film('kembar', { ...good, at: '2026-12-01T00:00:00Z' }); const d = film('baru', { ...good, signature: sig('langit', 'indigo', ['bukit', 'bulan', 'lentera', 'bangku']) });
    expect(lintVisual(d, { root }).status).toBe('WARN'); const r = lintVisual(d, { root, strict: true }); expect(r.status).toBe('FAIL'); expect(at(r, 'lingkungan').detail).toContain('sama dengan kembar');
    for (const [i, s] of ['a', 'b', 'c'].entries()) film(s, { ...good, signature: sig('kota', 'bata', [s]), at: `2026-12-0${i + 2}T00:00:00Z` });
    expect(at(lintVisual(d, { root }), 'lingkungan').status).toBe('PASS');
    expect(V.sameLook(good.signature, sig('langit', 'lavender', good.signature.pieces))).toBe(false); expect(V.sameLook(good.signature, sig('langit', 'indigo*', good.signature.pieces))).toBe(true);
    expect(V.sameLook(good.signature, sig('langit', 'indigo', ['tenda', 'danau', 'kota']))).toBe(false);
  });
  it('later films never count against an earlier one; an old village film does count as a look', () => {
    const d = film('baru', good); film('nanti', { ...good, at: '2026-12-09T00:00:00Z' }); expect(at(lintVisual(d, { root }), 'lingkungan').status).toBe('PASS');
    const o = film('desa-lama', null, { 'world.js': '//', 'scenes.js': '//', 'film.js': 'S.makeWarung(); S.makeSawah();' }); expect(V.filmVisual(o)).toMatchObject({ sig: { domain: 'desa', palette: 'desa', pieces: ['warung', 'sawah'] }, from: 'lama' });
    expect(V.recentVisuals(root, { except: 'baru' }).map(x => x.slug).sort()).toEqual(['desa-lama', 'nanti']);
  });
  it('a copied props.js is caught, a reused helper is not', () => {
    const props = Array.from({ length: 30 }, (_, i) => `export function benda${i}() { return box(${i}, 1, 1, mat('#aa${10 + i}00')); }`), old = { ...good, signature: sig('kota', 'bata', []), at: '2026-12-01T00:00:00Z' };
    film('kakak', old, { 'props.js': props.join('\n') }); const d = film('baru', good, { 'props.js': [...props.slice(0, 27), 'export const punyaSendiri = 1234;'].join('\n') });
    expect(at(lintVisual(d, { root }), 'salinan')).toMatchObject({ status: 'WARN' }); expect(at(lintVisual(d, { root, strict: true }), 'salinan').detail).toMatch(/props\.js 9\d% sama dengan kakak/);
    fs.writeFileSync(path.join(d, 'src', 'props.js'), [...props.slice(0, 5), ...Array.from({ length: 25 }, (_, i) => `export const sarang${i} = buatSarang(${i}, 'daun');`)].join('\n')); expect(at(lintVisual(d, { root }), 'salinan').status).toBe('PASS');
    expect(overlap('', '')).toBe(0);
  });
  it('tombol: the buttons wait for the CTA sentence, not the question before it', () => {
    const b = (slug, e) => at(lintVisual(film(slug, { ...good, ending: { ...good.ending, ...e } }), { root, strict: true }), 'tombol');
    expect(b('awal', { cues: { from: 22, card: 22, follow: 23, subscribe: 24, tap: 26 } })).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/tombol muncul di 22\.0 dtk, padahal kalimat CTA baru mulai di 27\.0/) });
    expect(b('balik', { cues: { from: 22, card: 26.9, follow: 27.9, subscribe: 27.4, tap: 28.6 } }).detail).toMatch(/urutan tombol salah/);
    expect(b('lama', { cues: null }).detail).toMatch(/belum diukur/);
    expect(eng('ending.js')).toContain('ctaCue(vo, t1).cta'); expect(eng('main.js')).toContain('cta: ctaCue(F.VO, F.DUR)');
  });
  it('a flat end card, a beat without a move and a still CTA are caught', () => {
    expect(at(lintVisual(film('datar', good, { 'film.js': 'const card = WI.makeEndCard({});' }), { root, strict: true }), 'ending')).toMatchObject({ status: 'FAIL' });
    expect(at(lintVisual(film('kosong', { ...good, ending: null }), { root }), 'ending').status).toBe('WARN');
    const k = s => at(lintVisual(film('kam', { ...good, shots: s }), { root }), 'kamera');
    expect(k([{ t0: 0, t1: 25, moves: ['orbit'] }, { t0: 25, t1: 30, moves: [] }]).detail).toMatch(/tanpa gerak kamera: cta; cta: tidak ada push-in/);
    expect(k([{ t0: 0, t1: 25, moves: ['orbit'] }, { t0: 25, t1: 30, moves: ['pull-out'] }]).status).toBe('WARN'); expect(k(good.shots).status).toBe('PASS');
  });
  it('digest: the signature is the world longest on screen; beatTimes follows the voice when there is one', () => {
    const w = (d, pieces) => ({ domain: d, time: 'malam', palette: 'indigo', pieces }), g = digest({ shots: [{ name: 'a', t0: 0, t1: 4, moves: [], world: w('kota', ['jalan']) }, { name: 'b', t0: 4, t1: 12, moves: ['orbit'], world: w('langit', ['bulan', 'penutup']) }], ending: null }, { at: 'x' });
    expect(g.signature).toEqual({ domain: 'langit', time: 'malam', palette: 'indigo', pieces: ['bulan'] }); expect(g.worlds.map(x => x.share)).toEqual([.67, .33]); expect(g.at).toBe('x');
    const d = film('suara', good); fs.mkdirSync(path.join(d, 'vo_el')); fs.writeFileSync(path.join(d, 'lines.json'), JSON.stringify([{ id: 'v1', beat: 'hook' }, { id: 'v2', beat: 'cta' }])); fs.writeFileSync(path.join(d, 'vo_el', 'timeline.json'), JSON.stringify({ lines: [{ id: 'v1', t0: .1 }, { id: 'v2', t0: 22 }] }));
    expect(beatTimes(d, 30)).toEqual([{ id: 'hook', t0: 0, t1: 22 }, { id: 'cta', t0: 22, t1: 30 }]);
  });
});
