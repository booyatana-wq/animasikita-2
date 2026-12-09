// Domain-adaptive topics: the title's domain decides the settings and objects of "Buatkan 3 topik" and of the agent's brief; outside the
// economy the golden example's village-shop scenery (warung, petani, karung, papan harga, dolar) is forbidden, in the prompt and in the
// options that come back. The generator is run here with a fake CLI (0 credits); TOPICS_LIVE=1 runs it with the real one (the Pro quota).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../electron/lib/domain.cjs');
const T = require('../electron/lib/topics.cjs');
const { buildBrief, validate } = require('../electron/lib/brief.cjs');
const { findClaude } = require('../electron/lib/agent.cjs');
const B = require('../electron/lib/beats.cjs');
const G = require('../electron/lib/genre.cjs');
const { lintScript } = await import('../../tools/script_lint.mjs');

const W = 'bagaimana-jika', doodle = { slug: 'doodle-cerita', name: 'Doodle Cerita', hasEngine: true };
// the owner's four test titles
const TITLES = [
  { title: 'Bagaimana jika bulan tiba-tiba menghilang?', domain: 'ASTRONOMI_ALAM' },
  { title: 'Bagaimana jika kamu bisa membaca pikiran?', domain: 'PSIKOLOGI_PIKIRAN' },
  { title: 'Bagaimana jika di tata surya cuma ada planet bumi?', domain: 'ASTRONOMI_ALAM' },
  { title: 'Bagaimana jika harga beras naik 3x lipat?', domain: 'EKONOMI' },
];
const SCIENCE = TITLES.filter(t => t.domain !== 'EKONOMI');
const BANNED_RE = /\b(?:warung|petani|karung|papan harga|dolar|dollar)\b/i;
// the prompt without the two sentences that name the banned words in order to forbid them
const withoutRule = p => p.replace(D.BAN_RULE, '').replace(D.STYLE_ONLY, '');

describe('domain detection (step 1, from the title)', () => {
  it('the owner\'s four titles', () => {
    for (const t of TITLES) expect(D.detectDomain(t.title).id, t.title).toBe(t.domain);
    expect(D.detectDomain(TITLES[0].title).hits).toEqual(['bulan']);
    expect(D.detectDomain(TITLES[2].title).hits.sort()).toEqual(['bumi', 'planet', 'tata surya']);
    expect(D.detectDomain(TITLES[3].title)).toMatchObject({ hits: ['harga', 'beras'], economy: true });
  });
  it('the six domains, months that are not the moon, ties, and the general case', () => {
    const want = {
      'Bagaimana jika laut mengering?': 'ASTRONOMI_ALAM', 'Bagaimana jika kita tidak bisa bermimpi?': 'PSIKOLOGI_PIKIRAN', 'Bagaimana jika darah kita berwarna biru?': 'BIOLOGI_TUBUH',
      'Bagaimana jika Majapahit masih berdiri?': 'SEJARAH', 'Bagaimana jika internet mati sehari?': 'TEKNOLOGI_AI', 'Bagaimana jika 1 dollar menjadi 20.000 rupiah': 'EKONOMI',
      'Apa yang terjadi jika manusia tidak minum 1 bulan': 'BIOLOGI_TUBUH',               // "1 bulan" counts months
      'Bagaimana jika harga HP naik?': 'EKONOMI',                                         // harga (economy) and HP (technology): the first word wins the tie
      'Bagaimana jika robot menggantikan petani?': 'TEKNOLOGI_AI',
      'Bagaimana jika manusia bisa terbang?': 'UMUM', 'Cara menyimpan biji kopi': 'UMUM',
    };
    for (const [t, id] of Object.entries(want)) expect(D.detectDomain(t).id, t).toBe(id);
  });
  it('the ban: only outside the economy, and never for a word the title says itself', () => {
    const moon = D.detectDomain('Bagaimana jika bulan menghilang?');
    expect(D.bannedIn('Kamu ke warung, petani panik, dollar naik, karung beras dan papan harga.', moon)).toEqual(['warung', 'petani', 'karung', 'papan harga', 'dolar']);
    expect(D.bannedIn('Langit malam tanpa bulan; ombak diam.', moon)).toEqual([]);
    expect(D.bannedIn('Kamu ke warung.', D.detectDomain('Bagaimana jika harga beras naik?'))).toEqual([]);
    const robot = 'Bagaimana jika robot menggantikan petani?';
    expect(D.bannedIn('Robot memanen padi milik petani, lalu ke warung.', D.detectDomain(robot), robot)).toEqual(['warung']);
    expect(D.checkOptions(['Langit gelap.', 'Di warung desa ada teleskop.', 'Ombak surut.'], moon)).toEqual([{ i: 2, words: ['warung'] }]);
  });
});

describe('the topic prompt carries the domain (step 1) before the topics (step 2)', () => {
  it('the three science titles: their domain, its setting and objects, the hard rule, style not scenes; no village-shop word otherwise', () => {
    for (const { title, domain } of SCIENCE) {
      const p = T.topicPrompt({ title, dur: 60, style: doodle, genre: W }), d = D.detectDomain(title);
      expect(p, title).toContain(`Tahap 1, deteksi domain (dari judul): domain ${d.label.toUpperCase()}`);
      expect(p).toContain(`Setting yang disarankan: ${d.setting}`);
      expect(p).toContain(`Aturan keras: ${D.BAN_RULE} Domain judul ini bukan EKONOMI.`);
      expect(p).toContain(D.STYLE_ONLY);
      expect(p.indexOf('Tahap 1')).toBeLessThan(p.indexOf('Tahap 2'));
      expect(withoutRule(p), title).not.toMatch(BANNED_RE);                         // the prompt itself never seeds the scenery
      expect(p).not.toMatch(/desa 3D|sawah|gudang/);
      expect(p).toContain('yang JUSTRU berkembang atau diuntungkan, entah kabar baik atau ancaman baru');   // a twist that is not about money
      expect(domain).not.toBe('EKONOMI');
    }
  });
  it('the economy title keeps the village (warung allowed) and has no ban', () => {
    const p = T.topicPrompt({ title: TITLES[3].title, dur: 60, style: doodle, genre: W });
    expect(p).toContain('domain EKONOMI (kata kunci: harga, beras)');
    expect(p).toContain('warung, sawah, jalan kampung');
    expect(p).not.toContain('Aturan keras');
    expect(p).toContain('pihak yang JUSTRU untung');
  });
  it('a marketing film is always the economy; other genres follow their title', () => {
    expect(T.topicDomain('Aplikasi kasir KafeKita', 'marketing').id).toBe('EKONOMI');
    expect(T.topicDomain('Kenapa langit biru', 'edukasi').id).toBe('ASTRONOMI_ALAM');
    expect(T.topicPrompt({ title: 'Kenapa langit biru', dur: 45, style: doodle, genre: 'edukasi' })).not.toContain(D.STYLE_ONLY);   // the golden example is what-if only
  });
});

describe('the agent brief carries the same domain', () => {
  const form = { title: TITLES[0].title, topic: 'Bayangkan kamu menatap langit malam, dan bulan tidak ada di sana.', dur: 60, style: 'doodle-cerita', voiceId: 'abcdefgh12', speed: 1.1, genre: W };
  const styles = [doodle];
  it('the moon: its domain, the hard rule, style not scenes, the Doodle rule in its own world', () => {
    const b = buildBrief(validate(form, styles, {}), 'bulan');
    expect(b).toContain('- Domain (detected from the title): ASTRONOMI_ALAM (Astronomi/Alam; words: bulan). Settings: langit malam');
    expect(b).toContain(`- Hard rule: ${D.BAN_RULE}`);
    expect(b).toContain(`- ${D.STYLE_ONLY} This film is Astronomi/Alam`);
    expect(b).toContain('in this film\'s own world (langit malam');
    expect(b).not.toMatch(/a price board, a sack, banknotes, a barn/);
  });
  it('the economy keeps the village rule and has no ban; a title without a domain word takes the topic\'s', () => {
    const e = buildBrief(validate({ ...form, title: TITLES[3].title, topic: 'Beras naik tiga kali lipat di warung dekat rumahmu.' }, styles, {}), 'beras');
    expect(e).toContain('- Domain (detected from the title): EKONOMI');
    expect(e).not.toContain('- Hard rule:');
    expect(e).toContain('a price board, a sack, banknotes, a barn');
    const u = buildBrief(validate({ ...form, title: 'Bagaimana jika manusia bisa terbang?', topic: 'Kamu melayang di atas laut dan gunung.' }, styles, {}), 'terbang');
    expect(u).toContain('- Domain (detected from the topic, the title naming none): ASTRONOMI_ALAM');
  });
});

// the owner's review of the ant title: the options went to a lab and a hospital (ants were filed under the body), every option
// carried "HP-mu" and ended on "kamu ada di pihak mana?", and the owner's own hook ("besok pagi kamu bangun") failed the linter
const ANT = 'Bagaimana jika semut tiba-tiba menghilang';
const LAB = /\b(?:laboratorium|lab|rumah sakit|stetoskop|mikroskop|dna|dokter|peneliti|ilmuwan|pasien)\b/i;
describe('the ant title: an everyday yard, not a lab', () => {
  it('ants, insects, animals and plants are ecology (yard, garden, soil), the body keeps the body', () => {
    const d = D.detectDomain(ANT);
    expect(d).toMatchObject({ id: 'EKOLOGI', hits: ['semut'] });
    expect(d.setting).toMatch(/^halaman rumahmu, kebun dan taman, tanah/);
    for (const t of ['Bagaimana jika lebah punah?', 'Bagaimana jika pohon bisa berjalan?', 'Bagaimana jika dinosaurus tidak pernah punah?', 'Bagaimana jika semut sebesar kucing?'])
      expect(D.detectDomain(t).id, t).toBe('EKOLOGI');
    expect(D.detectDomain('Bagaimana jika darah kita berwarna biru?').id).toBe('BIOLOGI_TUBUH');
    expect(D.detectDomain('Bagaimana jika darah kita berwarna biru?').setting).not.toMatch(/rumah sakit|laboratorium/);
    expect(G.scenarioFor(ANT)).toBe('HILANG_ADA');
  });
  it('the prompt: the yard, an object tied to the topic, relief first, a twist that may be a threat, a question of its own', () => {
    const p = T.topicPrompt({ title: ANT, dur: 60, style: doodle, genre: W });
    expect(p).toContain('domain EKOLOGI/HEWAN & TUMBUHAN (kata kunci: semut)');
    expect(p).toContain('Setting yang disarankan: halaman rumahmu, kebun dan taman, tanah dan sarang');
    expect(p.replace('bukan profesi seperti peneliti atau dokter', '')).not.toMatch(LAB);   // named once, to forbid them
    expect(p).not.toMatch(/mis\. HP-mu|kamu ada di pihak mana/);
    for (const s of ['objek personal yang terhubung langsung dengan topiknya', 'jangan otomatis HP', 'bukan profesi seperti peneliti atau dokter', '"Awalnya kamu mungkin lega …"',
      '"Tapi tunggu dulu …"', 'entah kabar baik atau ancaman baru', 'pertanyaan langsung ke penonton yang tumbuh dari ceritanya sendiri', 'jangan satu templat yang sama',
      'HILANG_ADA sesuatu lenyap (boleh lompat waktu', 'kata "doodle" hanya untuk gambar']) expect(p, s).toContain(s);
  });
  it('the brief: the object tied to the topic, what thrives instead; the beat hints say the same', () => {
    const b = buildBrief(validate({ title: ANT, topic: 'Kamu bangun, halaman tanpa semut.', dur: 60, style: 'doodle-cerita', voiceId: 'abcdefgh12', speed: 1.1, genre: W }, [doodle], {}), 'semut');
    expect(b).toContain('- Domain (detected from the title): EKOLOGI');
    expect(b).toContain('tied to the topic, e.g. a sugar jar when the ants vanish, not the phone by default');
    expect(b).toContain('- Twist (what gains or thrives instead: good news, or a new threat to us)');
    expect(b).toContain('Open on the side that feels good first');
    expect(b).toContain('HILANG_ADA (Hilang / ada): sesuatu lenyap (atau muncul) dari dunia: disappearance; boleh lompat waktu');
    const hint = id => B.beatsFile({ genre: W, dur: 60 }).beats.find(x => x.id === id).hint;
    expect(hint('skenario')).toContain('"Awalnya kamu mungkin lega …"');
    expect(hint('eskalasi')).toMatch(/^belokan \("Tapi tunggu dulu …"\)/);
    expect(hint('twist')).toContain('kabar baik atau ancaman baru');
  });
  it('the owner\'s ant script passes the linter: "besok pagi kamu bangun" is allowed for HILANG_ADA, nothing FAILs', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'semut-'));
    try {
      const L = [['hook', 'Bagaimana jika besok pagi kamu bangun, jalan ke halaman, dan tidak ada satu pun semut di tanah?'],
        ['skenario', 'Awalnya kamu mungkin lega. Tidak ada lagi semut yang merayap di kaki, tidak ada yang masuk ke toples gula di dapur.'],
        ['skenario', 'Kamu bahkan bisa makan di teras tanpa khawatir.'],
        ['eskalasi', 'Tapi tunggu dulu. Beberapa minggu kemudian, tanaman di potmu mulai layu.'],
        ['eskalasi', 'Sampah organik di taman menumpuk dan membusuk, tidak ada yang menguraikannya.'],
        ['eskalasi', 'Burung-burung kecil di halaman mulai kelaparan karena kehilangan makanannya.'],
        ['twist', 'Tapi anehnya, ada yang justru berkembang biak dengan cepat. Kutu daun.'],
        ['twist', 'Tanpa semut yang memburu mereka, kutu daun merusak semua tanaman di sekitarmu.'],
        ['insight', 'Jadi semut yang hilang bukan cuma soal halaman yang bersih.'],
        ['insight', 'Mereka adalah pasukan kebersihan dan rantai makanan yang menjaga keseimbangan di sekitarmu.', true],
        ['penutup', "Sekarang coba kamu lihat toples gula di dapurmu. Tanpa semut, toples itu aman, tapi halaman di luar sana sedang 'mati' perlahan."],
        ['cta', 'Menurut kamu, apa hal pertama yang bakal kamu lakukan kalau semut benar-benar punah? Komen di bawah, dan jangan lupa follow.']]
        .map(([beat, text, quote], i) => ({ id: `v${i + 1}`, beat, text, ...(quote ? { quote } : {}) }));
      fs.writeFileSync(path.join(dir, 'lines.json'), JSON.stringify(L, null, 1));
      fs.writeFileSync(path.join(dir, 'beats.json'), JSON.stringify(B.beatsFile({ genre: W, dur: 60, title: ANT, object: 'toples gula', twist: 'kutu daun',
        cta: L[L.length - 1].text }), null, 1));
      const r = lintScript(dir, { strict: true, others: [] }), c = id => r.checks.find(x => x.id === id);
      expect(r.checks.filter(x => x.status === 'FAIL'), JSON.stringify(r.checks.filter(x => x.status === 'FAIL'))).toEqual([]);
      expect(c('framing')).toMatchObject({ status: 'PASS', detail: 'HILANG_ADA: "tidak ada" (lompat waktu "besok pagi" boleh)' });
      for (const id of ['objek', 'twist', 'penutup_tanya', 'dramatis', 'hook_imajinatif', 'pov_kamu', 'cta']) expect(c(id).status, `${id}: ${c(id).detail}`).toBe('PASS');
      this_report = r.checks.map(x => `${x.status.padEnd(4)} ${x.id.padEnd(15)} ${x.detail}`).join('\n');
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    if (process.env.SEMUT_LINT_OUT) fs.writeFileSync(process.env.SEMUT_LINT_OUT, this_report);
  });
});
let this_report = '';

// the generator end to end with a fake CLI: it answers from the domain in the prompt; "leak" modes answer with the golden example's
// village shop first, as the overfitted model did
const FAKE = `
const fs = require('fs'), path = require('path');
let p = ''; process.stdin.on('data', d => { p += d; }); process.stdin.on('end', () => {
  const mode = process.env.FAKE_MODE || 'domain', n = Number(fs.existsSync('n') ? fs.readFileSync('n', 'utf8') : 0) + 1; fs.writeFileSync('n', String(n));
  fs.appendFileSync('prompts.txt', p + '\\n=====\\n');
  const dom = (p.match(/domain ([A-Z/]+)/) || [])[1] || '?';
  const shop = 'Bayangkan kamu di warung, petani panik melihat papan harga, karung beras naik, dolar naik. Objek: HP; Twist: petani kopi.';
  const scene = {
    'ASTRONOMI/ALAM': ['Bayangkan kamu menatap langit malam dan tidak ada apa pun di sana. Ombak berhenti pasang, teleskop menangkap gelap. Objek: senter; Twist: astronom yang justru diuntungkan.',
      'Coba bayangkan kamu di pantai saat laut diam. Jam pasang surut berhenti, peta langit berubah. Objek: kompas; Twist: bintang yang justru lebih terang.',
      'Kalau kamu astronot, rumahmu tinggal satu titik biru. Objek: foto Bumi; Twist: langit yang justru lebih gelap untuk pengamat.'],
    'PSIKOLOGI/PIKIRAN': ['Bayangkan kamu mendengar isi kepala orang di sebelahmu. Gelembung pikiran memenuhi ruangan. Objek: headphone; Twist: orang pendiam yang justru diuntungkan.',
      'Coba bayangkan kamu membuka laci ingatan temanmu. Objek: buku harian; Twist: kejujuran yang justru lebih mudah.',
      'Kalau kamu bisa membaca pikiran, cermin pun bicara. Objek: cermin; Twist: diri sendiri yang justru paling sulit dibaca.'],
  }[dom] || ['Bayangkan kamu di warung, harga beras naik tiga kali. Objek: dompet; Twist: petani yang justru untung.', 'Coba bayangkan kamu membawa karung beras setengah isi pulang dari pasar. Objek: struk; Twist: penggilingan yang justru untung.', 'Kalau kamu pedagang, papan harga berubah tiap pagi. Objek: kalkulator; Twist: tetangga yang menanam padi sendiri.'];
  let opts = scene;
  if (mode === 'leak-once' && n === 1) opts = [shop, scene[1], scene[2]];
  if (mode === 'leak-always') opts = [shop, scene[1], shop];
  process.stdout.write(JSON.stringify({ type: 'result', is_error: false, result: opts.map((o, i) => (i + 1) + '. ' + o).join('\\n'), duration_ms: 5 }));
});`;

describe('the generator (suggest) for the four titles, with a fake CLI', () => {
  let dir, cli;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'topics-domain-')); cli = path.join(dir, 'fake-cli.cjs'); fs.writeFileSync(cli, FAKE); });
  afterEach(() => { delete process.env.FAKE_MODE; fs.rmSync(dir, { recursive: true, force: true }); });
  const go = (title, mode = 'domain') => { process.env.FAKE_MODE = mode; return T.suggest(cli, { title, dur: 60, style: doodle, genre: W }, { cwd: path.join(dir, 'topic-cwd'), timeoutS: 20 }); };
  const prompts = () => fs.readFileSync(path.join(dir, 'topic-cwd', 'prompts.txt'), 'utf8').split('\n=====\n').filter(Boolean);

  it('the three science titles: PASS, three options, no warung or petani, the domain reported', async () => {
    for (const { title, domain } of SCIENCE) {
      fs.rmSync(path.join(dir, 'topic-cwd'), { recursive: true, force: true });
      const r = await go(title);
      expect(r, title).toMatchObject({ ok: true, count: 3, retried: false, domain: { id: domain } });
      for (const o of r.options) expect(o, title).not.toMatch(BANNED_RE);
    }
  });
  it('the economy title: PASS, the old rules hold (warung allowed, nothing retried or dropped)', async () => {
    const r = await go(TITLES[3].title);
    expect(r).toMatchObject({ ok: true, count: 3, retried: false, dropped: [], domain: { id: 'EKONOMI' } });
    expect(r.options.join(' ')).toMatch(/warung/);
  });
  it('a model that still writes the village shop: one retry with a correction, and the answer is clean', async () => {
    const r = await go(TITLES[0].title, 'leak-once');
    expect(r).toMatchObject({ ok: true, retried: true, count: 3 });
    for (const o of r.options) expect(o).not.toMatch(BANNED_RE);
    const [, second] = prompts();
    expect(second).toMatch(/Koreksi: jawaban sebelumnya memakai kata terlarang untuk domain ASTRONOMI\/ALAM \((warung, petani, karung, papan harga, dolar)\) di opsi 1/);
  });
  it('a model that keeps writing it: the breaking options are dropped, never shown', async () => {
    const r = await go(TITLES[1].title, 'leak-always');
    expect(r).toMatchObject({ ok: false, retried: true, count: 1 });
    expect(r.options).toHaveLength(1);
    expect(r.options[0]).not.toMatch(BANNED_RE);
    expect(r.error).toMatch(/^2 opsi dibuang: memakai warung, petani, karung, papan harga, dolar, padahal domain judulnya Psikologi\/Pikiran\. Coba lagi\.$/);
  });
});

// the real CLI (Claude Code, Pro login): TOPICS_LIVE=1 npx vitest run test/domain.test.mjs. TOPICS_LIVE_OUT=<file> keeps the options.
const LIVE = process.env.TOPICS_LIVE === '1' && findClaude();
describe.skipIf(!LIVE)('live: the real topic generator for the four titles', () => {
  it('no warung, petani, karung, papan harga or dolar for the three science titles; the economy title runs as before', async () => {
    const out = [];
    for (const { title, domain } of TITLES) {
      const r = await T.suggest(LIVE, { title, dur: 60, style: doodle, genre: W }, { cwd: path.join(os.tmpdir(), 'topic-cwd'), timeoutS: 120 });
      out.push({ title, ...r });
      expect(r.domain.id, title).toBe(domain);
      expect(r.ok, `${title}: ${r.error}`).toBe(true);
      if (domain !== 'EKONOMI') for (const o of r.options) expect(o, title).not.toMatch(BANNED_RE);
    }
    if (process.env.TOPICS_LIVE_OUT) fs.writeFileSync(process.env.TOPICS_LIVE_OUT, JSON.stringify(out, null, 1));
  }, 600000);
});
describe.skipIf(!LIVE)('live: the ant title', () => {
  it('ecology, no lab or hospital, no village shop, not the same question three times', async () => {
    const r = await T.suggest(LIVE, { title: ANT, dur: 60, style: doodle, genre: W }, { cwd: path.join(os.tmpdir(), 'topic-cwd'), timeoutS: 120 });
    if (process.env.TOPICS_LIVE_OUT) fs.writeFileSync(process.env.TOPICS_LIVE_OUT.replace(/\.json$/, '-semut.json'), JSON.stringify([{ title: ANT, ...r }], null, 1));
    expect(r.ok, r.error).toBe(true);
    expect(r.domain.id).toBe('EKOLOGI');
    for (const o of r.options) { expect(o).not.toMatch(BANNED_RE); expect(o).not.toMatch(LAB); }
    expect(r.options.filter(o => /pihak mana/i.test(o)).length).toBeLessThan(3);
  }, 300000);
});
