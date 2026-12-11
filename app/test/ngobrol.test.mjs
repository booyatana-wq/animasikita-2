// The chat style, the topic's own duration and the conversational voice: the owner's defaults for every new film.
//   gaya.cjs (the word lists and checks) · script_lint's chat checks (only for films made with the style) · brief.cjs (duration, the
//   rule, the voice) · delivery.cjs + core/tts/elevenlabs.py (voice.json) · asr_check.py (two spellings of one spoken word)
// The topic generator's side (validateOption, the durations it picks) is in rumus.test.mjs.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const GY = require('../electron/lib/gaya.cjs');
const V = require('../electron/lib/delivery.cjs');
const B = require('../electron/lib/beats.cjs');
const { validate, buildBrief, DURATIONS, isDur } = require('../electron/lib/brief.cjs');
const { buildEnv } = require('../electron/lib/env.cjs');
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const { lintScript } = await import(pathToFileURL(path.join(ROOT, 'tools', 'script_lint.mjs')).href);
const W = 'bagaimana-jika', doodle = { slug: 'doodle-cerita', name: 'Doodle Cerita', hasEngine: true };
const form = { title: 'Bagaimana jika semua pohon menghilang?', topic: 'Kamu bangun, pohon hilang semua.', dur: 90, style: 'doodle-cerita', voiceId: '2lcxSPWqG78QhJnKPyMX', speed: 1, genre: W };

let dir;
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ngobrol-')); });
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));
const write = (f, v) => fs.writeFileSync(path.join(dir, f), typeof v === 'string' ? v : JSON.stringify(v));

describe('gaya.cjs', () => {
  const CHAT = 'Nah, coba bayangin pas kamu buka kulkas, es batunya nggak ada. Santai aja sih, tapi gara-gara itu masalahnya bakal numpuk.';
  it('the owner\'s word lists', () => {
    expect(GY.NGOBROL).toEqual(['nggak', 'bayangin', 'nah', 'bakal', 'lakuin', 'kelihatan', 'numpuk', 'aja', 'gara-gara', 'pas', 'sih', 'dong', 'gitu']);
    expect(GY.KAKU).toEqual(['merupakan', 'adalah', 'tersebut', 'whereby', 'awalnya kamu mungkin']);
    for (const w of [...GY.NGOBROL.map(x => `"${x}"`), ...GY.KAKU.map(x => `"${x}"`)]) expect(GY.RULE_ID, w).toContain(w);
  });
  it('a chat passes; a bookish text says why; a word inside another word is not it', () => {
    expect(GY.gaya(CHAT).problems).toEqual([]);
    expect(GY.gaya(CHAT).santai).toEqual(expect.arrayContaining(['nggak', 'gara-gara', 'numpuk']));
    const b = GY.gaya('Es merupakan benda padat. Hal tersebut adalah fakta. Awalnya kamu mungkin tidak peduli.');
    expect(b.kaku).toEqual(['merupakan', 'adalah', 'tersebut', 'awalnya kamu mungkin']);
    expect(b.problems[0]).toBe('kata baku kaku: "merupakan", "adalah", "tersebut", "awalnya kamu mungkin"');
    expect(GY.gaya('Pasukan asih itu nahkoda.').santai).toEqual([]);                    // pas, sih, nah
    expect(GY.gaya('tidak tidak tidak tidak nggak aja sih pas').baku).toEqual([{ w: 'tidak', n: 4 }]);
  });
  it('a fact, a myth that is tested, light humour, a joke', () => {
    for (const s of ['Faktanya, iya.', 'Tahun 1883.', 'Ada dua puluh juta orang.']) expect(GY.hasFakta(s), s).toBe(true);
    for (const s of ['Ada dua kucing.', 'Ada yang faktual.']) expect(GY.hasFakta(s), s).toBe(false);
    expect(GY.mitos('Mitosnya, semut cuma pengganggu. Faktanya, mereka membersihkan.')).toBe('ok');
    expect(GY.mitos('Katanya es laut bikin laut naik. Itu mitos. Padahal esnya sudah mengapung.')).toBe('ok');
    expect(GY.mitos('Mitosnya, semut cuma pengganggu. Lalu hujan. Lalu panas. Lalu dingin. Faktanya, iya.')).toBe('tanpa uji');
    expect(GY.mitos('Faktanya, semut banyak.')).toBe('tanpa label');
    expect(GY.humor('Enak sih, ya kan.')).toEqual(['sih', 'kan']);
    expect(GY.canda('Sepi. Hening. Kita baru sadar pas semuanya pergi.')).toEqual([]);
    expect(GY.canda('Lucunya, sepi dong, hahaha.')).toEqual(['lucunya', 'dong', 'hahaha']);
  });
});

const H = require('../electron/lib/hook.cjs'), DM = require('../electron/lib/domain.cjs');
describe('hook.cjs: the owner\'s rule for hooks, and his own examples', () => {
  const kind = (h, title) => H.hookKind(h, { title, domain: DM.detectDomain(title).id }).kind;
  const DOLLAR = 'Bagaimana jika satu dollar jadi dua puluh ribu rupiah?', HEART = 'Bagaimana jika jantungmu berdetak dua kali lebih cepat?', MOON = 'Bagaimana jika bulan tiba-tiba menghilang?';
  it('the bad ones are rejected, the good ones pass as discovery, discovery, direct', () => {
    expect(H.BURUK.map(([h]) => kind(h, DOLLAR))).toEqual([null, null, null]);
    expect(H.BAGUS.map(([h]) => kind(h, DOLLAR))).toEqual(['discovery', 'discovery', 'direct']);
    expect(H.BURUK[0][0]).toBe('Bagaimana jika besok pagi kamu masak mi instan di dapurmu, dan satu dollar jadi dua puluh ribu rupiah?');
    expect(H.BAGUS[0][0]).toBe('Bayangin kamu buka Instagram dan melihat postingan media berita yang kamu follow bikin postingan 1 dollar sudah tembus 20.000 rupiah.');
  });
  it('the channel fits the domain: a scale tells of the body, not of the dollar; the premise itself is never a channel', () => {
    for (const [h, t, want] of [['Bayangin kamu naik timbangan, dan detaknya kedengaran sampai ruang tamu.', HEART, 'discovery'], ['Bayangin kamu naik timbangan, dan satu dollar jadi dua puluh ribu rupiah.', DOLLAR, null],
      ['Bayangin kamu lirik struk belanjaan, dan totalnya naik gara-gara dollar.', DOLLAR, 'discovery'], ['Bayangin kamu lirik struk belanjaan, dan bulan hilang.', MOON, null], ['Bayangin kamu buka jendela, dan langitnya gelap total.', MOON, 'discovery'],
      ['Bayangin kamu nonton televisi, dan kurs dollar jadi dua puluh ribu.', DOLLAR, null], ['Bayangin kamu nonton berita, dan kurs dollar jadi dua puluh ribu.', DOLLAR, 'discovery'],
      ['Coba bayangin kamu bisa terbang ke kantor.', 'Bagaimana jika kamu bisa terbang?', 'direct'], ['Pernah bayangin nggak kalau makan siang jadi mahal?', DOLLAR, null]]) expect(kind(h, t), h).toBe(want);
  });
  it('the prompt and the brief carry the examples; outside the economy the dollar stays out of them', () => {
    const e = H.ruleLines('EKONOMI', H.pickHooks()).join('\n'), b = H.ruleLines('BIOLOGI_TUBUH').join('\n');
    for (const [h] of [...H.BURUK, ...H.BAGUS]) { expect(e).toContain(h); expect(H.ruleEn('EKONOMI')).toContain(h); }
    expect(b).not.toMatch(/dol+ar|rupiah/i); expect(b).toContain('Pernah bayangin gak gimana jadinya kalau [premis]?'); expect(b).toContain('timbangan, cermin kamar mandi');
  });
  it('three hooks, three openings; an opening two options already have is not picked again', () => {
    for (let k = 0; k < 30; k++) { expect(H.pickHooks().map(h => h.id).sort()).toEqual(['bayangin', 'coba', 'pernah']); expect(H.pickHooks(Math.random, ['coba', 'coba']).map(h => h.id)).not.toContain('coba'); }
  });
  it('the joke: his bad example is far-fetched, his good one lands', () => {
    expect(GY.relate(GY.HUMOR_BURUK)).toEqual({ kena: [], jarang: 'sisa dollar' }); expect(GY.relate(GY.HUMOR_BAGUS)).toEqual({ kena: ['mantan'], jarang: '' });
    for (const s of ['grup WA keluarga rame', 'pas tanggal tua', 'abang ojol', 'kopi sachet', 'ibumu ngomel', 'token listrik bunyi', 'kuota tinggal dikit', 'cicilan jalan terus']) expect(GY.relate(s).kena, s).toHaveLength(1);
    for (const s of ['ibu kota pindah', 'grup band', 'gajah lewat']) expect(GY.relate(s).kena, s).toEqual([]);
  });
});

describe('script_lint: the chat checks, for films made with the style', () => {
  const IDS = ['gaya_ngobrol', 'mitos', 'fakta_isyarat', 'humor', 'humor_relate', 'penutup_serius'];
  const LINES = [
    { id: 'v1', beat: 'hook', text: 'Bayangin besok pagi kamu buka jendela kamarmu, dan semua pohon hilang.' },
    { id: 'v2', beat: 'skenario', text: 'Awalnya sih kamu santai aja. Nggak perlu menyapu daun lagi, kan.' },
    { id: 'v3', beat: 'eskalasi', text: 'Tapi tunggu dulu. Mitosnya, oksigen kita cuma dari hutan. Faktanya, sekitar separuhnya dari laut. Tapi gara-gara pohon hilang, siang jadi panas banget.' },
    { id: 'v4', beat: 'twist', humor: true, text: 'Tapi anehnya, penjual kipas angin malah untung. Grup WA keluarga isinya jualan kipas semua, dong.' },
    { id: 'v5', beat: 'insight', text: 'Jadi pohon bukan cuma soal teduh.', quote: true },
    { id: 'v6', beat: 'penutup', text: 'Sekarang coba kamu lihat jendela kamarmu. Kita baru sadar pas semuanya pergi.' },
    { id: 'v7', beat: 'penutup', text: 'Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau semua pohon hilang?' },
    { id: 'v8', beat: 'cta', text: 'Komen di bawah, dan jangan lupa follow.' },
  ];
  const sheet = extra => ({ ...B.beatsFile({ ...form, object: 'jendela', cta: `${LINES[6].text} ${LINES[7].text}` }), ...extra });
  const run = (lines, beats = sheet()) => { write('lines.json', lines); write('beats.json', beats); write('FACTS.md', '# x\n'); return lintScript(dir, { others: [] }); };
  const by = r => Object.fromEntries(r.checks.map(c => [c.id, c]));
  const edit = (id, text) => LINES.map(l => (l.id === id ? { ...l, text } : l));
  it('every new film\'s beats.json asks for them; a chat script passes all six', () => {
    expect(sheet().gaya).toBe('ngobrol'); expect(B.beatsFile({ genre: 'marketing', dur: 30 }).gaya).toBe('ngobrol');
    const c = by(run(LINES)); for (const id of IDS) expect(c[id], id).toMatchObject({ status: 'PASS' });
    expect(c.hook_imajinatif.detail).toMatch(/diawali "bayangin"/); expect(c.tanya.status).toBe('PASS');
  });
  it('each one warns, and never fails the film', () => {
    const w = (lines, id, re) => { const r = run(lines), c = by(r)[id]; expect(c.status, id).toBe('WARN'); expect(c.detail).toMatch(re); expect(r.checks.filter(x => IDS.includes(x.id) && x.status === 'FAIL')).toEqual([]); };
    w(edit('v5', 'Jadi pohon adalah penjaga.'), 'gaya_ngobrol', /kata baku kaku: "adalah"/);
    w(edit('v3', 'Tapi tunggu dulu. Faktanya, siang panas banget gara-gara itu.'), 'mitos', /tidak ada mitos berlabel/);
    w(edit('v3', 'Tapi tunggu dulu. Mitosnya, oksigen dari hutan. Siang panas banget gara-gara itu.'), 'mitos', /tidak diuji/);
    w(edit('v3', 'Tapi tunggu dulu. Mitosnya, oksigen dari hutan. Padahal dari laut juga. Panas banget gara-gara itu.'), 'fakta_isyarat', /tidak ada isyarat fakta/);
    w(edit('v2', 'Awalnya kamu diam. Nggak perlu menyapu daun lagi.').map(l => (l.id === 'v4' ? { ...l, text: 'Tapi anehnya, penjual kipas malah untung.' } : l)), 'humor', /tidak ada isyarat humor/);
    w(edit('v4', 'Tapi anehnya, penjual kipas angin malah untung, dong.'), 'humor_relate', /humor belum kena buat orang Indonesia \(v4\): pakai mantan/);
    w(edit('v4', 'Tapi anehnya, sisa dollar di lacimu jadi berharga, dong, kata ibumu.'), 'humor_relate', /jarang dialami orang Indonesia: "sisa dollar"/);
    w(edit('v6', 'Sekarang coba kamu lihat jendela kamarmu. Kosong, dong.'), 'penutup_serius', /tanpa humor: "dong"/);
  });
  it('hook_kausal: a discovery or a direct question; else FAIL, or WARN without SCRIPT_STRICT; not for films made before the style', () => {
    const at = (text, beats = sheet(), strict = true) => { write('lines.json', edit('v1', text)); write('beats.json', beats); write('FACTS.md', '# x\n'); return by(lintScript(dir, { others: [], strict })).hook_kausal; };
    expect(at(LINES[0].text)).toMatchObject({ status: 'PASS', detail: expect.stringMatching(/^DISCOVERY/) });
    expect(at('Pernah bayangin gak kalau semua pohon hilang?')).toMatchObject({ status: 'PASS', detail: expect.stringMatching(/^DIRECT/) });
    const bad = 'Bayangin kamu masak mi di dapurmu, dan semua pohon hilang.';
    expect(at(bad)).toMatchObject({ status: 'FAIL', detail: expect.stringMatching(/^hook tidak kausal \("kamu masak"/) }); expect(at(bad, sheet(), false).status).toBe('WARN');
    const { gaya, ...old } = sheet(); expect(at(bad, old)).toBeUndefined();                // eslint-disable-line no-unused-vars
  });
  it('a film made before the style gets none of them; another genre only the words', () => {
    const { gaya, ...old } = sheet();                                                     // eslint-disable-line no-unused-vars
    expect(run(LINES, old).checks.filter(c => IDS.includes(c.id))).toEqual([]);
    expect(run(LINES, { version: 1, genre: 'cerita', gaya: 'ngobrol', beats: [] }).checks.filter(c => IDS.includes(c.id)).map(c => c.id)).toEqual(['gaya_ngobrol']);
  });
});

describe('the duration of a film: the wizard\'s list, or a topic\'s own', () => {
  it('61 to 119 whole seconds are allowed beside the list; the beat windows scale with it, hook and CTA keep theirs', () => {
    expect(DURATIONS).toEqual([30, 40, 45, 50, 60, 75, 90, 120, 180]);
    for (const d of [60, 61, 87, 119, 120]) expect(isDur(d), d).toBe(true);
    for (const d of [35, 59, 61.5, 121, 0, NaN]) expect(isDur(d), d).toBe(false);
    expect(validate({ ...form, dur: 87 }, [doodle], {}).dur).toBe(87);
    expect(() => validate({ ...form, dur: 121 }, [doodle], {})).toThrow(/Durasi harus salah satu dari .* atau 61–119 dtk/);
    for (const d of [61, 87, 119]) {
      const s = B.beatSheet(W, d, { ask: true }), sum = s.reduce((a, b) => a + b.max_chars, 0);
      expect(s[0].t).toEqual([0, 5]); expect(s.at(-1).t).toEqual([d - 4, d]);
      expect(Math.abs(sum - d * B.RATE)).toBeLessThan(5);                                 // the whole budget is the duration × 14.25
    }
    const mid = d => { const s = B.beatSheet(W, d, { ask: true }).slice(1, -1), t = d - 9; return s.map(b => (b.t[1] - b.t[0]) / t); };
    mid(119).forEach((x, i) => expect(Math.abs(x - mid(61)[i])).toBeLessThan(.01));
  });
  it('the brief: the duration, the T2 tier, the chat rule, the fact, the myth, the joke and the serious penutup, the voice', () => {
    const b = buildBrief(validate({ ...form, dur: 87 }, [doodle], {}), 'pohon');
    for (const s of ['- Duration: 87.0 s', 'tier T2', '--dur 87', GY.RULE_EN, GY.umum(GY.PARTS_EN), 'The hook is causal, one of two forms', 'humor_relate', 'hook_kausal', 'One fact and one myth', 'said seriously and reflectively, with no joke',
      'voice 2lcxSPWqG78QhJnKPyMX, speed 1, model eleven_multilingual_v2; delivery "conversational" (stability 0.35, similarity_boost 0.75, style 0.4, speaker boost on: a friend talking, not a news anchor)',
      'films/pohon/voice.json', '--config "$HERE/voice.json" --voice "${EL_VOICE:-2lcxSPWqG78QhJnKPyMX}" --model "${EL_MODEL:-eleven_multilingual_v2}" --speed "${EL_SPEED:-1}"',
      'lines.json, beats.json, voice.json, src/', 'gaya_ngobrol', 'bakal kamu lakuin kalau']) expect(b, s).toContain(s);
    expect(b).not.toContain('avoid colloquial words starting with "ng-"');
    // every genre speaks as a chat; only the what-if asks for the fact and the myth
    const m = buildBrief(validate({ ...form, genre: 'edukasi', dur: 60 }, [doodle], {}), 'x');
    expect(m).toContain(GY.RULE_EN); expect(m).not.toContain(GY.umum(GY.PARTS_EN));
    expect(b).not.toMatch(/sisa dollar|20\.000 rupiah|dua puluh ribu rupiah/);                                                     // the dollar examples stay in the economy
    expect(buildBrief(validate({ ...form, title: 'Bagaimana jika satu dollar jadi dua puluh ribu rupiah?' }, [doodle], {}), 'x')).toContain(GY.PARTS_EN);
  });
});

describe('the conversational voice', () => {
  it('a new film speaks conversationally unless the form says otherwise; its voice.json', () => {
    expect(V.DEFAULT).toBe('conversational');
    const v = validate(form, [doodle], {}); expect(v.delivery).toBe('conversational');
    expect(V.voiceFile(v.delivery, { voiceId: v.voiceId, speed: v.speed })).toEqual({ version: 1, delivery: 'conversational', voice_id: '2lcxSPWqG78QhJnKPyMX', model: 'eleven_multilingual_v2',
      stability: .35, similarity_boost: .75, style: .4, use_speaker_boost: true, speed: 1 });
    expect(V.voiceFile('narator')).toMatchObject({ voice_id: '2lcxSPWqG78QhJnKPyMX', stability: .5, style: 0, speed: 1.1 });
    expect(validate({ ...form, delivery: 'narator' }, [doodle], {}).delivery).toBe('narator');
    expect(() => validate({ ...form, delivery: 'berita' }, [doodle], {})).toThrow(/Gaya suara/);
  });
  it('a build uses the film\'s own voice before Settings\'; a film without voice.json keeps Settings\'', () => {
    const set = { voiceId: 'Da9mBQXUDjGbMqGMf3IC', speed: 1.1 };          // Settings' voice, another one than the film's
    expect(V.filmVoice(dir)).toBe(null);
    const before = buildEnv({}, {}, { ...set, ...(V.filmVoice(dir) || {}) }, '');
    expect(before).toMatchObject({ EL_VOICE: 'Da9mBQXUDjGbMqGMf3IC', EL_SPEED: '1.1' }); expect(before).not.toHaveProperty('EL_MODEL');
    write('voice.json', V.voiceFile('conversational'));
    expect(buildEnv({}, {}, { ...set, ...V.filmVoice(dir) }, '')).toMatchObject({ EL_VOICE: '2lcxSPWqG78QhJnKPyMX', EL_SPEED: '1', EL_MODEL: 'eleven_multilingual_v2' });
    write('voice.json', { voice_id: 'x; rm', speed: 9, model: 'a b' }); expect(V.filmVoice(dir)).toEqual({});
    write('voice.json', '{ broken'); expect(V.filmVoice(dir)).toBe(null);
  });

  const PY = [path.join(ROOT, '.venv', 'Scripts', 'python.exe'), path.join(ROOT, '.venv', 'bin', 'python')].find(f => fs.existsSync(f));
  const ready = PY && spawnSync(PY, ['-c', 'import numpy, soundfile'], { windowsHide: true }).status === 0 && spawnSync('ffmpeg', ['-version'], { windowsHide: true }).status === 0;
  describe.skipIf(!ready)('core/tts/elevenlabs.py against a local stand-in (no key, no credits)', () => {
    let srv, port, got;
    beforeEach(async () => {
      const mp3 = path.join(dir, 'tone.mp3'); spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=300:d=0.6', mp3], { windowsHide: true });
      const bytes = fs.readFileSync(mp3); got = [];
      srv = http.createServer((q, r) => { let b = ''; q.on('data', d => { b += d; }); q.on('end', () => { got.push({ voice: q.url.match(/text-to-speech\/(\w+)/)[1], ...JSON.parse(b) }); r.end(bytes); }); });
      await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); port = srv.address().port;
      write('lines.json', [{ id: 'v1', text: 'Nah, halo.' }]);
    });
    afterEach(() => new Promise(ok => srv.close(ok)));
    const tts = (...args) => new Promise(ok => {
      const p = spawn(PY, [path.join(ROOT, 'core', 'tts', 'elevenlabs.py'), path.join(dir, 'lines.json'), path.join(dir, 'vo'), ...args], { windowsHide: true, env: { ...process.env, PYTHONUTF8: '1', ELEVENLABS_API_KEY: 'test-only', ELEVENLABS_BASE_URL: `http://127.0.0.1:${port}`, ELEVENLABS_VOICE_ID: 'EnvVoice123', ELEVENLABS_MODEL: '' } });
      let out = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => { fs.rmSync(path.join(dir, 'vo'), { recursive: true, force: true }); ok({ code, out, body: got.pop() }); });
    });
    it('without voice.json: the settings as before; with it: the film\'s; the command line and a line\'s own field still win', async () => {
      const a = await tts();
      expect(a.body, a.out).toMatchObject({ voice: 'EnvVoice123', model_id: 'eleven_multilingual_v2', voice_settings: { stability: .5, similarity_boost: .75, style: 0, use_speaker_boost: true, speed: 1 } });
      write('voice.json', V.voiceFile('conversational'));
      const b = await tts();
      expect(b.body, b.out).toMatchObject({ voice: '2lcxSPWqG78QhJnKPyMX', voice_settings: { stability: .35, similarity_boost: .75, style: .4, use_speaker_boost: true, speed: 1 } });
      const c = await tts('--voice', 'CliVoice123', '--speed', '1.1');
      expect(c.body, c.out).toMatchObject({ voice: 'CliVoice123', voice_settings: { stability: .35, style: .4, speed: 1.1 } });
      write('lines.json', [{ id: 'v1', text: 'Nah, halo.', stability: .6 }]);
      expect((await tts()).body.voice_settings).toMatchObject({ stability: .6, style: .4 });
      write('voice.json', { stability: 3 });
      const d = await tts(); expect(d.code).toBe(1); expect(d.out).toMatch(/"stability" must be a number from 0 to 1/);
    }, 60000);
    it('asr_check: two spellings of one spoken Indonesian word are one word; any other difference still fails', () => {
      const t = "import sys; sys.path.insert(0, 'core/tts'); import asr_check as A\nfor w, g, e in [('kamu nggak ada di dalam', 'Kamu gak ada didalam.', 1), ('nggak ada', 'Enggak ada', 1), ('tidak ada', 'gak ada', 0), ('di rumah', 'rumah', 0), ('tiga kali', 'lima kali', 0)]:\n  assert A.compare(w, g, 'id')[0] == bool(e), (w, g)\nassert not A.compare('nggak', 'gak', 'en')[0]";
      const r = spawnSync(PY, ['-c', t], { cwd: ROOT, encoding: 'utf8', windowsHide: true });
      expect(r.status, r.stderr).toBe(0);
    });
  });
});
