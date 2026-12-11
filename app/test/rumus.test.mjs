// Bagaimana Jika: the owner's universal seven-step formula (topics.cjs FORMULA). Every option of "Buatkan 3 topik" is checked
// against it (validateOption) before the owner sees it; a failing option goes back once with its reasons, and when three still do
// not pass, new ones are written. The generator runs here with a fake CLI (0 credits); TOPICS_LIVE=1 runs it with the real one on
// the twelve new titles and the five earlier ones (the Pro quota); TOPICS_LIVE_OUT=<file> keeps every option.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const T = require('../electron/lib/topics.cjs');
const G = require('../electron/lib/genre.cjs');
const D = require('../electron/lib/domain.cjs');
const { validate } = require('../electron/lib/brief.cjs');
const { findClaude } = require('../electron/lib/agent.cjs');

const W = 'bagaimana-jika', doodle = { slug: 'doodle-cerita', name: 'Doodle Cerita', hasEngine: true };
const GOLD = path.resolve(import.meta.dirname, '..', '..', 'docs', 'genre-bagaimana-jika');
const TREES = 'Bagaimana jika semua pohon menghilang?';
const ctx = (title, extra = {}) => ({ title, dom: D.detectDomain(title), kind: G.scenarioFor(title), ...extra });
// one option that follows the formula, for the trees
const GOOD = {
  hook: 'Bagaimana jika besok pagi kamu membuka jendela kamarmu, dan semua pohon di luar sudah hilang?',
  skenario: 'Awalnya sih kamu santai aja. Nggak ada lagi daun kering yang harus disapu, dan jendela kamarmu jadi jauh lebih terang. Enak juga, kan.',
  eskalasi: 'Tapi tunggu dulu. Beberapa minggu kemudian, siang jadi panas banget. Mitosnya, semua oksigen kita datang dari hutan. Faktanya, sekitar separuhnya dari laut. Tapi gara-gara pohon hilang, tanah di lereng longsor pas hujan. Dan buah di dapurmu makin langka.',
  twist: 'Tapi anehnya, ada yang malah untung. Penjual kipas angin. Dan rumput liar yang sekarang kebagian semua cahaya matahari, dong.',
  insight: 'Jadi pohon bukan cuma soal teduh. Ternyata mereka penjaga udara, air dan tanah di sekitarmu.',
  penutup: 'Sekarang coba kamu lihat jendela kamarmu. Pemandangan hijau itu ternyata penyejuk rumahmu.',
  cta: 'Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau semua pohon hilang? Komen di bawah, dan jangan lupa follow.',
};
const opt = (steps = {}, objek = 'jendela kamar') => T.formatOption({ steps: { ...GOOD, ...steps }, objek });
const GOLDEN_HASH = '334863e266409634';                              // sha256 of the owner's two scripts in T.EXAMPLES (8322a5e)

describe('the formula: seven steps, fixed in code', () => {
  it('the steps, their order, their opening words; step 1 by the kind of scenario', () => {
    expect(T.FORMULA.map(f => f.id)).toEqual(['hook', 'skenario', 'eskalasi', 'twist', 'insight', 'penutup', 'cta']);
    expect(T.FORMULA.map(f => f.starts)).toEqual(['Bagaimana jika', undefined, undefined, undefined, 'Jadi', 'Sekarang coba kamu lihat',
      'Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau']);
    expect(T.FORMULA.slice(1, 4).map(f => f.turns)).toEqual([T.TRANSISI_SKENARIO, T.TRANSISI_ESKALASI, T.TRANSISI_TWIST]);
    expect(T.FORMULA[0].template).toMatch(/^\(a\) DISCOVERY: Bayangin .* Atau \(b\) DIRECT: Pernah bayangin gak/);
    for (const f of T.FORMULA.slice(1)) expect(f.template.startsWith(f.starts || `[transisi ${f.id}]`), f.id).toBe(true);
    expect(T.FORMULA[6].template).toMatch(/Komen di bawah, dan jangan lupa follow\.$/);
    expect(Object.keys(T.HOOK_BY_KIND).sort()).toEqual([...G.SCENARIO_IDS].sort());
    expect(T.HOOK_BY_KIND.KEMAMPUAN).toMatch(/^\(a\) DISCOVERY: Bayangin mulai \[waktu dekat/);
    for (const k of ['SEJARAH_ALTERNATIF', 'SKALA']) expect(T.HOOK_BY_KIND[k]).toMatch(/tanpa frasa lompat waktu/);
  });
  it('the owner\'s ants and solar system pass; the dollar script, written before the formula, does not (and says why)', () => {
    for (const e of T.EXAMPLES) expect(T.validateOption(T.formatOption(e), ctx(e.title, { borrowed: [], chat: false })), e.title).toMatchObject({ ok: true, problems: [] });
    // the owner's two predate the chat style; the prompt shows the same two told as a chat, which pass every rule, their own duration included
    for (const e of T.EXAMPLES) expect(T.validateOption(T.formatOption(e), ctx(e.title, { borrowed: [] })).problems, e.title).toContain('kata baku kaku: "adalah", "awalnya kamu mungkin"');
    for (const e of T.CHAT) expect(T.validateOption(T.formatOption(e), ctx(e.title, { borrowed: [], range: T.durRange(60), durasi: T.durFor(e.steps) })), e.title).toMatchObject({ ok: true, problems: [] });
    expect(T.CHAT.map(e => e.title)).toEqual(T.EXAMPLES.map(e => e.title));
    const L = JSON.parse(fs.readFileSync(path.join(GOLD, 'lines.json'), 'utf8')), by = b => L.filter(l => l.beat === b).map(l => l.text).join(' ');
    const dollar = T.validateOption(T.formatOption({ steps: Object.fromEntries(T.FORMULA.map(f => [f.id, by(f.id)])), objek: 'dompet' }), ctx('Bagaimana jika 1 dollar menjadi 20.000 rupiah', { chat: false }));
    expect(dollar.ok).toBe(false);
    expect(dollar.problems).toEqual(expect.arrayContaining([expect.stringMatching(/^Skenario harus dibuka dengan salah satu transisi: "Awalnya sih kamu santai aja", /),
      'Penutup harus dibuka dengan "Sekarang coba kamu lihat"', 'objek "dompet" tidak ada di Hook']));
  });
  it('the golden scripts are the owner\'s, word for word, unchanged', () => {
    // the hash of T.EXAMPLES as it was committed with the formula (8322a5e): any edit of the owner's text fails here
    const h = require('node:crypto').createHash('sha256').update(JSON.stringify(T.EXAMPLES.map(e => e.steps))).digest('hex').slice(0, 16);
    expect(h).toBe(GOLDEN_HASH);
  });
});

describe('the transitions: three lists, picked at random, never the same as the script before', () => {
  it('the owner\'s lists, one source (genre.cjs) for topics.cjs and brief.cjs', () => {
    expect(T.TRANSISI_SKENARIO).toEqual(['Awalnya sih kamu santai aja', 'Hari pertama, semuanya masih biasa aja', 'Kamu pikir ini cuma hal kecil', 'Beberapa jam kemudian, kamu baru sadar ada yang beda', 'Kamu coba jalanin aja kayak biasa']);
    expect(T.TRANSISI_ESKALASI).toEqual(['Tapi tunggu dulu', 'Beberapa hari kemudian', 'Nah, di sinilah masalahnya mulai kelihatan', 'Tapi ada yang nggak kamu duga', 'Makin lama']);
    expect(T.TRANSISI_TWIST).toEqual(['Tapi anehnya', 'Yang nggak disangka', 'Di sisi lain', 'Eh, ternyata ada yang malah untung', 'Ironisnya']);
    const Bf = require('../electron/lib/brief.cjs');
    expect([Bf.TRANSISI_SKENARIO, Bf.TRANSISI_ESKALASI, Bf.TRANSISI_TWIST]).toEqual([G.TRANSISI_SKENARIO, G.TRANSISI_ESKALASI, G.TRANSISI_TWIST]);
  });
  it('reads which one a step opens with; "Beberapa … kemudian" takes any unit of time', () => {
    expect(G.transitionOf('skenario', 'Kamu pikir ini cuma hal kecil. Toh daun memang rontok.')).toBe(2);
    expect(G.transitionOf('eskalasi', 'Beberapa minggu kemudian, siang jadi panas.')).toBe(1);
    expect(G.transitionOf('skenario', 'Beberapa hari kemudian, kamu sadar ada yang berbeda.')).toBe(3);
    expect(G.transitionOf('twist', 'Ironisnya, penjual kipas justru untung.')).toBe(4);
    expect(G.transitionOf('twist', 'Anehnya, penjual kipas untung.')).toBe(-1);
    // a topic written before the chat style: its wording still reads as the same transition; a "Nah," in front of one is fine
    expect(G.transitionOf('eskalasi', 'Seiring waktu berjalan, siang jadi panas.')).toBe(4);
    expect(G.transitionOf('skenario', 'Awalnya kamu mungkin senang.')).toBe(0);
    expect(G.transitionOf('eskalasi', 'Nah, beberapa minggu kemudian, siang jadi panas.')).toBe(1);
  });
  it('a batch of three: different in every step, never the golden three, never the step the script before had', () => {
    for (let k = 0; k < 300; k++) {
      const recent = G.pickTransitions(1 + (k % 3)), b = G.pickTransitions(3, { recent });
      expect(b).toHaveLength(3);
      for (const s of G.TRANSISI_STEPS) {
        expect(new Set(b.map(x => x[s])).size, s).toBe(3);
        expect(b.map(x => x[s]), s).not.toContain(recent[recent.length - 1][s]);
      }
      for (const x of b) expect(G.TRANSISI_STEPS.every(s => x[s] === 0)).toBe(false);
    }
    // a session: no combination shown twice whole while another is left (5 × 5 × 5 minus the golden one)
    const rec = []; for (let k = 0; k < 10; k++) rec.push(...G.pickTransitions(3, { recent: rec }));
    expect(new Set(rec.map(x => G.TRANSISI_STEPS.map(s => x[s]).join())).size).toBe(30);
    // random: across many batches every transition of every list turns up
    const seen = new Set(); for (let k = 0; k < 200; k++) for (const x of G.pickTransitions(3)) for (const s of G.TRANSISI_STEPS) seen.add(s + x[s]);
    expect(seen.size).toBe(15);
    // the same film always gets the same pick
    expect(G.pickTransitions(1, { rng: G.seededRng('films/a') })).toEqual(G.pickTransitions(1, { rng: G.seededRng('films/a') }));
  });
  it('the variation rule says what repeats', () => {
    expect(G.variationProblems({ skenario: 0, eskalasi: 0, twist: 0 })).toEqual(['ketiga transisi bawaan dipakai bersamaan ("Awalnya sih kamu santai aja" + "Tapi tunggu dulu" + "Tapi anehnya"): terdengar seperti templat']);
    expect(G.variationProblems({ skenario: 2, eskalasi: 4, twist: 1 }, [{ skenario: 2, eskalasi: 0, twist: 1 }])).toEqual([
      'Skenario memakai transisi yang sama dengan naskah sebelumnya ("Kamu pikir ini cuma hal kecil"): pilih transisi lain',
      'Twist memakai transisi yang sama dengan naskah sebelumnya ("Yang nggak disangka"): pilih transisi lain']);
    expect(G.variationProblems({ skenario: 2, eskalasi: 4, twist: 1 }, [{ skenario: 1, eskalasi: 0, twist: 3 }])).toEqual([]);
  });
});

describe('validateOption: every rule', () => {
  it('a good option passes, and reads back step by step', () => {
    const v = T.validateOption(opt(), ctx(TREES));
    expect(v).toMatchObject({ ok: true, problems: [], objek: 'jendela kamar', head: 'jendela' });
    expect(v.steps).toEqual(GOOD);
    // the model's single paragraph (what clean() leaves) and markdown labels read the same
    expect(T.parseSteps(T.clean(opt(), T.MAX_WHATIF)).steps).toEqual(GOOD);
    expect(T.parseSteps(opt().replace(/^(\w+):/gm, '**$1:**')).steps.hook).toBe(GOOD.hook);
  });
  it('a missing step, the wrong order, the wrong opening words, the words each step must say', () => {
    const p = (o, t = TREES) => T.validateOption(o, ctx(t)).problems;
    expect(p(opt().replace(/^Twist: .*\n/m, ''))).toContain('langkah Twist tidak ada (tulis ketujuh langkah dengan labelnya)');
    const swapped = opt().split('\n'); [swapped[2], swapped[3]] = [swapped[3], swapped[2]];
    expect(p(swapped.join('\n'))).toContain('urutan langkah harus Hook → Skenario → Eskalasi → Twist → Insight → Penutup → CTA');
    expect(p(opt({ skenario: 'Kamu mungkin senang.' }))).toContain('Skenario harus dibuka dengan salah satu transisi: "Awalnya sih kamu santai aja", "Hari pertama, semuanya masih biasa aja", "Kamu pikir ini cuma hal kecil", "Beberapa jam kemudian, kamu baru sadar ada yang beda", "Kamu coba jalanin aja kayak biasa"');
    expect(p(opt({ eskalasi: 'Lalu siang jadi panas.' }))).toContain('Eskalasi harus dibuka dengan salah satu transisi: "Tapi tunggu dulu", "Beberapa hari kemudian", "Nah, di sinilah masalahnya mulai kelihatan", "Tapi ada yang nggak kamu duga", "Makin lama"');
    expect(p(opt({ twist: 'Anehnya, penjual kipas senang.' }))).toContain('Twist harus dibuka dengan salah satu transisi: "Tapi anehnya", "Yang nggak disangka", "Di sisi lain", "Eh, ternyata ada yang malah untung", "Ironisnya"');
    // every transition of the lists opens its step; the same one twice in a row in one script does not pass
    for (const s of G.TRANSISI_STEPS) G.TRANSISI[s].forEach(t => expect(p(opt({ [s]: `${t}, lalu siang jadi panas.` })).filter(x => /transisi/.test(x)), t).toEqual([]));
    expect(p(opt({ eskalasi: 'Makin lama, siang jadi panas. Makin lama, tanah longsor.' }))).toContain('transisi "Makin lama" dipakai 2x dalam satu naskah: pakai sekali saja');
    expect(p(opt({ eskalasi: 'Tapi tunggu dulu. Beberapa minggu kemudian, siang panas. Beberapa bulan kemudian, tanah longsor.' }))).toContain('transisi "Beberapa hari kemudian" dipakai 2x dalam satu naskah: pakai sekali saja');
    expect(p(opt({ insight: 'Jadi pohon itu penting.' }))).toContain('Insight harus memuat "bukan cuma soal …"');
    expect(p(opt({ cta: 'Menurut kamu, apa hal pertama yang bakal kamu lakukan kalau pohon hilang?' }))).toEqual(['CTA harus memuat "Komen di bawah"', 'CTA harus memuat "jangan lupa follow"']);
  });
  it('the hook: a discovery through a fitting channel or a direct question, and no time jump where the kind forbids it', () => {
    const p = (o, t = TREES) => T.validateOption(o, ctx(t)).problems;
    for (const hook of ['Bagaimana jika besok pagi kamu masak mi di dapurmu, dan semua pohon hilang?', 'Coba bayangin kamu lagi cuci piring di dapur, terus semua pohon hilang.', 'Besok semua pohon hilang.', 'Bagaimana jika semua pohon hilang?'])
      expect(p(opt({ hook })).filter(x => /^Hook tidak kausal/.test(x)), hook).toHaveLength(1);
    expect(p(opt({ hook: 'Bagaimana jika besok pagi kamu masak mi di dapurmu, dan semua pohon hilang?' }), TREES)[0]).toMatch(/pakai \(a\) DISCOVERY: kamu MENEMUKAN premisnya lewat kanal yang masuk akal \(halaman, kebun.*\(b\) DIRECT/);
    expect(p(opt({ hook: 'Coba bayangin kamu buka jendela kamarmu, dan nggak ada satu pun pohon di luar.' }))).toEqual([]);      // a statement is fine now
    // a direct question holds no thing: the object comes in with the skenario instead (GOOD's has it)
    expect(p(opt({ hook: 'Pernah bayangin gak kalau semua pohon di dunia hilang?' }))).toEqual([]);
    expect(p(opt({ hook: 'Pernah bayangin gak kalau semua pohon di dunia hilang?', skenario: GOOD.skenario.replace('jendela kamarmu', 'rumahmu') }))).toEqual(['objek "jendela kamar" tidak ada di Skenario (hook-nya DIRECT)']);
    const dino = 'Bagaimana jika dinosaurus masih hidup?';
    expect(G.scenarioFor(dino)).toBe('SEJARAH_ALTERNATIF');
    expect(p(opt({ hook: 'Bagaimana jika besok pagi kamu membuka jendela kamarmu, dan dinosaurus lewat?' }), dino))
      .toContain('Hook memakai lompat waktu "besok pagi", padahal jenis SEJARAH_ALTERNATIF tidak boleh lompat waktu');
    const fly = 'Bagaimana jika kamu bisa terbang?';                                   // KEMAMPUAN: a time right after "mulai" is the onset
    expect(p(opt({ hook: 'Bagaimana jika mulai malam ini kamu membuka jendela kamarmu, dan ternyata kamu bisa terbang?' }), fly).filter(x => /^Hook/.test(x))).toEqual([]);
  });
  it('the object: in the hook, back in the penutup, not an example\'s, not another option\'s', () => {
    const p = (o, extra) => T.validateOption(o, ctx(TREES, extra)).problems;
    expect(p(opt({}, ''))).toContain('baris "Objek: <objek personal>" tidak ada');
    expect(p(opt({}, 'sapu lidi'))).toEqual(['objek "sapu lidi" tidak ada di Hook', 'objek "sapu lidi" tidak kembali di Penutup']);
    expect(p(opt({ penutup: 'Sekarang coba kamu lihat halaman. Sepi sekali.' }))).toContain('objek "jendela kamar" tidak kembali di Penutup');
    expect(p(opt({ hook: 'Bagaimana jika besok pagi kamu menatap poster di kamarmu, dan semua pohon hilang?', penutup: 'Sekarang coba kamu lihat poster itu. Kosong.' }, 'poster')))
      .toContain('objek "poster" diambil dari contoh: pilih benda lain yang mewakili judul ini');
    expect(p(opt(), { taken: ['jendela'] })).toContain('objek "jendela kamar" sudah dipakai opsi lain: pilih benda lain');
  });
  it('the banned words: the village shop outside the economy; doodle and the lab unless the title names them', () => {
    const p = (o, t = TREES) => T.validateOption(o, ctx(t)).problems;
    expect(p(opt({ twist: 'Tapi anehnya, ada yang justru untung. Petani kayu dan warung kipas.' }))).toContain('kata terlarang untuk judul ini: warung, petani');
    expect(p(opt({ skenario: 'Awalnya sih kamu santai aja, seperti ilmuwan doodle di lab.' }))).toContain('kata terlarang untuk judul ini: doodle, lab, ilmuwan');
    expect(p(opt({ twist: 'Tapi anehnya, ada yang justru untung. Warung kipas.' }), 'Bagaimana jika semua uang hilang?').filter(x => /terlarang/.test(x))).toEqual([]);
    expect(p(opt({ skenario: 'Awalnya sih kamu santai aja, kerjamu di lab jadi sepi.' }), 'Bagaimana jika lab kampus tutup selamanya?').filter(x => /terlarang/.test(x))).toEqual([]);
  });
});

describe('the what-if prompt', () => {
  it('the formula, the hook for the kind, the rules, the examples (not the same subject), the format', () => {
    const turns = [{ skenario: 2, eskalasi: 4, twist: 1 }, { skenario: 4, eskalasi: 2, twist: 3 }, { skenario: 1, eskalasi: 3, twist: 4 }];
    const p = T.whatifPrompt({ title: 'Bagaimana jika kamu bisa terbang?', dur: 60, style: doodle, turns });
    expect(p).toContain('Jenis skenario: KEMAMPUAN');
    expect(p).toContain(`1) Hook: ${T.HOOK_BY_KIND.KEMAMPUAN}`);
    T.FORMULA.slice(1).forEach((f, i) => expect(p).toContain(`${i + 2}) ${f.label}: ${f.template}`));
    // the transitions: the lists, and the ones the studio picked for each option
    for (const s of ['VARIASI TRANSISI (wajib, supaya narasi tidak terdengar seperti templat)', `- Skenario: "${T.TRANSISI_SKENARIO.join('" | "')}"`, `- Twist: "${T.TRANSISI_TWIST.join('" | "')}"`,
      '- opsi 1: Skenario "Kamu pikir ini cuma hal kecil", Eskalasi "Makin lama", Twist "Yang nggak disangka"',
      '- opsi 3: Skenario "Hari pertama, semuanya masih biasa aja", Eskalasi "Tapi ada yang nggak kamu duga", Twist "Ironisnya"',
      'DILARANG memakai transisi yang sama 2x berturut-turut dalam satu naskah.', G.TRANSISI_NOTE, 'Jangan memakai benda, adegan, pihak twist atau transisi dari contoh']) expect(p, s).toContain(s);
    // without turns: a random pick of three, different in every step
    const picked = [...T.whatifPrompt({ title: 'Bagaimana jika kamu bisa terbang?', dur: 60, style: doodle }).matchAll(/- opsi \d: Skenario "([^"]+)", Eskalasi "([^"]+)", Twist "([^"]+)"/g)];
    expect(picked).toHaveLength(3);
    for (const k of [1, 2, 3]) expect(new Set(picked.map(m => m[k])).size).toBe(3);
    for (const s of ['tanpa tokoh ketiga bernama', 'Ketiga opsi memakai tiga benda berbeda', 'Jangan mengarang fakta sains', T.EXAMPLE_NOTE, 'Bahasa: lisan dan santai, kayak ngobrol sama teman (wajib, bukan pilihan)', 'FAKTA: satu fakta nyata', 'MITOS: satu anggapan populer', 'HUMOR: satu atau dua celetukan', 'PENUTUP: serius dan reflektif, TANPA humor', 'DURASI PER OPSI',
      'CONTOH (2 naskah utuh)', 'Contoh 1 (Ekologi)', 'Contoh 2 (Astronomi)', D.BAN_RULE, 'Kata "doodle", "lab"', 'Objek: <objek personal>', 'HOOK KAUSAL (wajib)', 'orang Indonesia: WAJIB pakai satu hal harian']) expect(p, s).toContain(s);
    expect(p).not.toMatch(/Setting yang disarankan|teleskop, bulan dan bintang/);
    expect(T.whatifPrompt({ title: 'Bagaimana jika dinosaurus masih hidup?', dur: 60, style: doodle })).toContain(`1) Hook: ${T.HOOK_BY_KIND.SEJARAH_ALTERNATIF}`);
    expect(T.whatifPrompt({ title: 'Bagaimana jika kamu bisa terbang?', dur: 60, style: doodle, scenario: 'SKALA' })).toContain('Jenis skenario: SKALA');   // the form's choice wins
    const planet = T.whatifPrompt({ title: 'Bagaimana jika di tata surya cuma ada planet bumi?', dur: 60, style: doodle });
    expect(planet).toContain('CONTOH (1 naskah utuh)');
    expect(planet).not.toContain('poster tata surya');
  });
});

describe('the chat style: every option talks like a friend', () => {
  const p = o => T.validateOption(o, ctx(TREES)).problems;
  it('stiff words and bookish sentences are rejected', () => {
    for (const w of ['merupakan', 'adalah', 'tersebut', 'whereby']) expect(p(opt({ insight: `Jadi pohon bukan cuma soal teduh. Mereka ${w} penjaga.` }))).toContain(`kata baku kaku: "${w}"`);
    expect(p(opt({ skenario: 'Awalnya kamu mungkin senang. Nggak perlu menyapu lagi sih.' }))).toContain('kata baku kaku: "awalnya kamu mungkin"');
    expect(p(opt({ penutup: 'Sekarang coba kamu lihat jendela kamarmu. Tidak hijau, tidak teduh, tidak sejuk, dan tidak ramai.' }))).toContain('terlalu baku: "tidak" 4× (pakai bahasa lisan, mis. "nggak" untuk "tidak")');
    const flat = { skenario: 'Awalnya sih semuanya sama saja.', eskalasi: 'Tapi tunggu dulu. Mitosnya hutan. Faktanya laut.', twist: 'Tapi anehnya, rumput justru untung.' };
    expect(p(opt(flat)).find(x => /kurang santai/.test(x))).toMatch(/^kurang santai: baru 1 kata lisan \(sih\), paling sedikit \d/);
  });
  it('a fact, a myth that is named and tested, a joke in the story, none in the penutup', () => {
    expect(p(opt())).toEqual([]);
    const noFact = GOOD.eskalasi.replace(/ Mitosnya.*laut\./, '');
    expect(p(opt({ eskalasi: noFact }))).toEqual(['tidak ada FAKTA: sebut satu fakta nyata dengan angka, tahun atau "faktanya"',
      'tidak ada MITOS berlabel: sebut satu anggapan populer sebagai mitos ("Mitosnya …"), lalu bantah dengan fakta']);
    expect(p(opt({ eskalasi: 'Tapi tunggu dulu. Mitosnya, semua oksigen datang dari hutan. Di Bumi ada 3 triliun pohon. Siang panas banget gara-gara itu.', insight: 'Jadi pohon bukan cuma soal teduh. Mereka penjaga udara.', penutup: 'Sekarang coba kamu lihat jendela kamarmu. Kosong pas kamu tatap.' }))).toEqual(['MITOS tidak diuji: langsung lanjutkan dengan faktanya ("Faktanya …")']);
    expect(p(opt({ skenario: 'Awalnya sih kamu santai aja. Nggak perlu menyapu daun lagi.'.replace(' sih', ''), twist: 'Tapi anehnya, penjual kipas angin malah untung.' }))).toEqual(expect.arrayContaining([expect.stringMatching(/^tidak ada HUMOR ringan/)]));
    expect(p(opt({ penutup: 'Sekarang coba kamu lihat jendela kamarmu. Kosong, dong. Lucu banget.' }))).toContain('Penutup harus serius, tanpa humor (ada "dong", "lucu")');
  });
});

describe('the duration of a topic: strictly between max(60, field) and 120, three apart and spread', () => {
  it('the range the field leaves', () => {
    expect([30, 60, 75, 90].map(T.durRange)).toEqual([{ min: 61, max: 119 }, { min: 61, max: 119 }, { min: 76, max: 119 }, { min: 91, max: 119 }]);
    for (const d of [99, 120, 180]) expect(T.durRange(d), d).toBe(null);                  // three durations 10 s apart no longer fit
  });
  it('three durations: whole seconds inside the range, 10 s apart or more, one in each third; what is taken leaves the rest', () => {
    for (const field of [30, 60, 75, 90, 98]) for (let k = 0; k < 60; k++) {
      const r = T.durRange(field), d = T.completeDurations([], r);
      expect(d).toHaveLength(3);
      for (const x of d) { expect(Number.isInteger(x)).toBe(true); expect(x).toBeGreaterThan(Math.max(60, field)); expect(x).toBeLessThan(120); }
      expect(d[1] - d[0]).toBeGreaterThanOrEqual(10); expect(d[2] - d[1]).toBeGreaterThanOrEqual(10);
      expect(d.map(x => T.third(x, r))).toEqual([0, 1, 2]);
      const rest = T.completeDurations([d[1]], r); expect(rest.map(x => T.third(x, r))).toEqual([0, 2]);
    }
    const r = T.durRange(60);
    expect(T.completeDurations([65, 70], r)).toBe(null);     // the same third
    expect(T.completeDurations([78, 85], r)).toBe(null);     // 7 s apart
    expect(T.completeDurations([60], r)).toBe(null);         // out of range
  });
  it('the validator: inside the range, and a script as long as it says (14.25 characters a second, ±10 %)', () => {
    const r = T.durRange(60), n = T.charsOf(GOOD), own = T.durFor(GOOD);
    expect(T.charsFor(60).about).toBe(855);
    const P = (durasi, extra = '') => T.validateOption(opt() + extra, ctx(TREES, { range: r, ...(durasi ? { durasi } : {}) })).problems;
    expect(own).toBeGreaterThan(60); expect(P(own)).toEqual([]);
    expect(P(0, `\nDurasi: ${own} dtk`)).toEqual([]);             // read from the option's own line
    expect(P(0)).toEqual(['baris "Durasi: <detik> dtk" tidak ada']);
    expect(P(60)[0]).toBe('durasi 60 dtk di luar rentang 61–119 dtk'); expect(P(120)[0]).toBe('durasi 120 dtk di luar rentang 61–119 dtk');
    expect(P(119)).toEqual([`panjang naskah ${n} karakter tidak cocok dengan durasi 119 dtk (harus 1527–1865 karakter): kurang ${1696 - n} karakter`]);
    expect(T.formatOption(T.parseSteps(opt() + '\nDurasi: 90 dtk'))).toBe(opt());      // the topic itself carries no duration: the wizard does
  });
  it('the prompt sets each option\'s duration and its length', () => {
    const p = T.whatifPrompt({ title: TREES, dur: 60, durs: [70, 95, 110], style: doodle });
    expect(p).toContain('- opsi 1: Durasi: 70 dtk → total 898 sampai 1097 karakter');
    expect(p).toContain('- opsi 3: Durasi: 110 dtk → total 1411 sampai 1724 karakter');
    expect(p).toContain('Durasi: <detik> dtk');
  });
});

describe('the owner\'s saved examples (user-examples.json, phase 2)', () => {
  let dir; beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rumus-ex-')); }); afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));
  it('the library\'s file: the structure, no examples yet', () => {
    const j = JSON.parse(fs.readFileSync(path.join(GOLD, 'user-examples.json'), 'utf8'));
    expect(j).toMatchObject({ version: 1, examples: [] });
    expect(Object.keys(j.format.steps)).toEqual(T.FORMULA.map(f => f.id));
    expect(T.userExamples(path.join(GOLD, 'user-examples.json'))).toEqual([]);
  });
  it('add one that follows the formula; refuse one that does not; the prompt takes the saved ones; a broken file is none', () => {
    const f = path.join(dir, 'user-examples.json');
    expect(T.userExamples(f)).toEqual([]);
    expect(T.addUserExample(f, { title: TREES, option: opt(), saved: '2026-12-09' })).toBe(1);
    expect(() => T.addUserExample(f, { title: TREES, option: opt({ twist: 'Penjual kipas senang.' }) })).toThrow(/belum mengikuti rumus 7 langkah/);
    const ex = T.userExamples(f);
    expect(ex).toEqual([{ title: TREES, steps: GOOD, objek: 'jendela kamar', saved: '2026-12-09' }]);
    const p = T.whatifPrompt({ title: 'Bagaimana jika kamu bisa terbang?', dur: 60, style: doodle, examples: ex });
    expect(p).toContain('CONTOH (3 naskah utuh)'); expect(p).toContain(`Contoh 3: ${TREES}`); expect(p).toContain(GOOD.twist);
    fs.writeFileSync(f, '{ broken'); expect(T.userExamples(f)).toEqual([]);
  });
});

describe('a chosen option fills the film\'s object and CTA', () => {
  const form = { title: TREES, dur: 60, style: 'doodle-cerita', voiceId: 'abcdefgh12', speed: 1.1, genre: W, topic: opt() };
  it('"Objek:" and "CTA:" from the topic, unless the form gives its own', () => {
    expect(validate(form, [doodle], {})).toMatchObject({ object: 'jendela kamar', cta: GOOD.cta });
    expect(validate({ ...form, object: 'pot', cta: 'Follow ya!' }, [doodle], {})).toMatchObject({ object: 'pot', cta: 'Follow ya!' });
    expect(validate({ ...form, topic: 'Kamu bangun, pohon hilang semua.' }, [doodle], {})).toMatchObject({ object: '', cta: G.WHATIF_CTA });
  });
  it('the brief: the topic\'s own transitions; otherwise a pick for the film, the same every time, never the golden three', () => {
    const { buildBrief, filmTransitions } = require('../electron/lib/brief.cjs');
    const topic = opt({ skenario: 'Kamu coba jalanin aja kayak biasa. Daun tidak perlu disapu.', eskalasi: 'Makin lama, siang jadi panas.', twist: 'Ironisnya, penjual kipas justru untung.' });
    expect(filmTransitions(topic, 'x')).toEqual({ from: 'topic', turns: { skenario: 4, eskalasi: 4, twist: 4 } });
    const b = buildBrief(validate({ ...form, topic }, [doodle], {}), 'pohon');
    expect(b).toContain('- Transitions (the narration must not sound like a template): this film opens the skenario with "Kamu coba jalanin aja kayak biasa", the eskalasi with "Makin lama" and the twist with "Ironisnya" (the topic\'s own: keep them).');
    expect(b).toContain(`CONTOH.md: "${G.TRANSISI_NOTE}"`);
    // the golden three in a topic (or no steps at all): the film gets its own pick
    for (const t of [opt(), 'Kamu bangun, pohon hilang semua.']) {
      const f = filmTransitions(t, 'films/pohon');
      expect(f.from).toBe('pick');
      expect(G.TRANSISI_STEPS.every(s => f.turns[s] === 0)).toBe(false);
      expect(filmTransitions(t, 'films/pohon')).toEqual(f);
    }
  });
});

describe('CONTOH.md: the formula and three scripts from three domains', () => {
  it('the explicit sentence, the seven steps, both formula scripts word for word, the science notes', () => {
    const md = fs.readFileSync(path.join(GOLD, 'CONTOH.md'), 'utf8').replace(/\r\n/g, '\n');
    expect(md).toContain('**Ini 3 contoh dari 3 domain berbeda. Ikuti STRUKTURNYA, bukan kalimat, objek, atau adegannya.**');
    expect(md).toContain('## Rumus 7 langkah (semua judul, semua domain)');
    for (const f of T.FORMULA) expect(md).toContain(f.template.replace(/\|/g, '\\|'));
    for (const e of T.EXAMPLES) for (const s of Object.values(e.steps)) expect(md, s).toContain(s.replace(/\|/g, '\\|'));
    expect(md).toContain('### 1. Ekonomi: dolar'); expect(md).toContain('### 2. Ekologi: semut'); expect(md).toContain('### 3. Astronomi: tata surya');
    expect(md).toContain('### Catatan sains (naskah owner tidak diubah)');
  });
  it('the transitions: the three lists and the owner\'s sentence', () => {
    const md = fs.readFileSync(path.join(GOLD, 'CONTOH.md'), 'utf8').replace(/\r\n/g, '\n');
    expect(md).toContain('## Variasi Transisi');
    expect(md).toContain('**Naskah emas menggunakan satu variasi, tapi Anda WAJIB menggunakan variasi berbeda untuk setiap film baru. Jangan meniru naskah emas kata per kata.**');
    for (const t of [...G.TRANSISI_SKENARIO, ...G.TRANSISI_ESKALASI, ...G.TRANSISI_TWIST]) expect(md, t).toContain(`"${t}"`);
  });
});

// the generator end to end with a fake CLI. It writes each option with the transitions the prompt sets for it ("- opsi N:
// Skenario …"), as a model that follows the prompt would. Modes: good (three options that pass), fix-once (the first answer breaks
// the formula twice, the correction passes), always-bad (nothing ever passes), dup (the same object three times), golden (the first
// answer uses the golden three transitions in every option, the correction follows the prompt), stubborn (always the golden
// three), copy (the first answer gives every option option 1's transitions), first (option 1 of the first answer takes the
// transitions in FAKE_FIRST), error (the CLI fails)
const FAKE = `
const fs = require('fs');
let p = ''; process.stdin.on('data', d => { p += d; }); process.stdin.on('end', () => {
  const mode = process.env.FAKE_MODE || 'good', n = Number(fs.existsSync('n') ? fs.readFileSync('n', 'utf8') : 0) + 1; fs.writeFileSync('n', String(n));
  fs.appendFileSync('prompts.txt', p + '\\n=====\\n');
  if (mode === 'error') return process.stdout.write(JSON.stringify({ type: 'result', is_error: true, result: 'boom' }));
  const G = ${JSON.stringify(GOOD)};
  const set = [...p.matchAll(/- opsi (\\d): Skenario "([^"]+)", Eskalasi "([^"]+)", Twist "([^"]+)"/g)].map(m => ({ skenario: m[2], eskalasi: m[3], twist: m[4] }));
  const gold = { skenario: 'Awalnya sih kamu santai aja', eskalasi: 'Tapi tunggu dulu', twist: 'Tapi anehnya' };
  const hooks = [...p.matchAll(/- opsi \\d: (DISCOVERY|DIRECT), dibuka "([^"]+?) …"/g)].map(m => m[2]);
  const hookOf = (i, thing, room) => mode === 'monoton' && n === 1 ? 'Bayangin kamu membuka ' + thing + ' ' + room + 'mu, dan semua pohon di luar sudah hilang.'
    : mode === 'aksi' && n === 1 ? 'Bagaimana jika besok pagi kamu masak mi di dapurmu, dan semua pohon hilang?'
    : /^Pernah/.test(hooks[i]) ? hooks[i] + ' kalau semua pohon di dunia hilang?' : hooks[i] + ' kamu membuka ' + thing + ' ' + room + 'mu, dan semua pohon di luar sudah hilang.';
  const mk = (thing, room, t, i = 0, o = {}) => ({ ...G, hook: hookOf(i, thing, room),
    skenario: t.skenario + '. Kamu lihat ' + thing + ' ' + room + 'mu, nggak ada lagi daun yang harus disapu. ' + (mode === 'no-humor' ? 'Enak sih, kan.' : 'Grup WA keluarga heboh sih, kan.'), eskalasi: t.eskalasi + ', siang jadi panas banget. Mitosnya, semua oksigen dari hutan. Faktanya, sekitar separuhnya dari laut. Tanah longsor gara-gara itu. Buah makin langka.',
    twist: t.twist + ', penjual kipas angin justru untung. Dan rumput liar, dong.',
    penutup: 'Sekarang coba kamu lihat ' + thing + ' ' + room + 'mu. Pemandangan hijau itu ternyata penyejuk rumahmu.', ...o, objek: thing + ' ' + room });
  // the length and the duration the prompt sets for each option (DURASI PER OPSI): padded to the middle of what it allows. mode
  // 'wrong-dur' says 45 dtk, 'short' stops at the bare script
  const D = [...p.matchAll(/- opsi \\d: Durasi: (\\d+) dtk → total (\\d+) sampai (\\d+) karakter/g)].map(m => ({ d: +m[1], n: (+m[2] + +m[3]) / 2 }));
  const KEYS = ['hook', 'skenario', 'eskalasi', 'twist', 'insight', 'penutup', 'cta'];
  const fill = (s, i) => { const o = { ...s, durasi: D[i].d }; while (mode !== 'short' && KEYS.map(k => o[k]).join(' ').length < D[i].n - 15) o.eskalasi += ' Dan itu baru awalnya aja, lho.'; return o; };
  const fmt = s => ['Hook', 'Skenario', 'Eskalasi', 'Twist', 'Insight', 'Penutup', 'CTA'].map(l => l + ': ' + s[l.toLowerCase()]).join('\\n') + '\\nObjek: ' + s.objek + '\\nDurasi: ' + (mode === 'wrong-dur' ? 45 : s.durasi) + ' dtk';
  const things = [['jendela', 'kamar'], ['pintu', 'teras'], ['tirai', 'ruang tamu']];
  const t = i => (mode === 'stubborn' || (mode === 'golden' && n === 1)) ? gold : mode === 'copy' && n === 1 ? set[0]
    : mode === 'first' && n === 1 && i === 0 ? JSON.parse(process.env.FAKE_FIRST) : set[i] || set[0];
  let opts = things.map(([a, b], i) => mk(a, b, t(i), i));
  if (mode === 'fix-once' && n === 1) opts = [opts[0], { ...opts[1], twist: 'Penjual kipas senang.' }, mk('kebun', 'rumah', t(2), 2, { twist: t(2).twist + ', warung es justru untung.' })];
  if (mode === 'always-bad') opts = opts.map(o => ({ ...o, insight: 'Pohon itu penting.' }));
  if (mode === 'dup') opts = [0, 1, 2].map(i => mk('jendela', 'kamar', t(i), i));
  process.stdout.write(JSON.stringify({ type: 'result', is_error: false, result: opts.map(fill).map((o, i) => (i + 1) + '.\\n' + fmt(o)).join('\\n\\n'), duration_ms: 5 }));
});`;
const TWIST_TURNS = `Twist harus dibuka dengan salah satu transisi: ${G.TRANSISI_TWIST.map(t => `"${t}"`).join(', ')}`;
const TEMPLATE = 'ketiga transisi bawaan dipakai bersamaan ("Awalnya sih kamu santai aja" + "Tapi tunggu dulu" + "Tapi anehnya"): terdengar seperti templat';
// every option of a result: its transitions, all different step by step, never the golden three together
const distinct = r => { const x = r.options.map(o => T.turnsOf(T.parseSteps(o).steps));
  for (const s of G.TRANSISI_STEPS) { expect(x.every(y => y[s] >= 0)).toBe(true); expect(new Set(x.map(y => y[s])).size, s).toBe(x.length); }
  for (const y of x) expect(G.TRANSISI_STEPS.every(s => y[s] === 0)).toBe(false);
  expect(r.transitions).toEqual(x); return x; };

describe('suggest for Bagaimana Jika, with a fake CLI', () => {
  let dir, cli;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rumus-')); cli = path.join(dir, 'fake-cli.cjs'); fs.writeFileSync(cli, FAKE); });
  afterEach(() => { delete process.env.FAKE_MODE; fs.rmSync(dir, { recursive: true, force: true }); });
  const go = (mode, extra = {}) => { process.env.FAKE_MODE = mode; return T.suggest(cli, { title: TREES, dur: 60, style: doodle, genre: W }, { cwd: path.join(dir, 'topic-cwd'), timeoutS: 20, ...extra }); };
  const prompts = () => fs.readFileSync(path.join(dir, 'topic-cwd', 'prompts.txt'), 'utf8').split('\n=====\n').filter(Boolean);

  it('three options that pass: one call, shown one step per line, three different transitions', async () => {
    const r = await go('good');
    expect(r).toMatchObject({ ok: true, count: 3, calls: 1, retried: false, dropped: [], kind: 'HILANG_ADA', domain: { id: 'EKOLOGI' }, error: null });
    expect(r.options[0].split('\n').map(l => l.split(':')[0])).toEqual(['Hook', 'Skenario', 'Eskalasi', 'Twist', 'Insight', 'Penutup', 'CTA', 'Objek']);
    for (const o of r.options) expect(T.validateOption(o, ctx(TREES)).problems).toEqual([]);
    distinct(r);
    expect(prompts()[0]).toContain('RUMUS 7 LANGKAH');
    expect(prompts()[0]).toContain('VARIASI TRANSISI');
  });
  it('options that break the formula go back once, with the reasons per option; the owner only sees options that pass', async () => {
    const r = await go('fix-once');
    expect(r).toMatchObject({ ok: true, count: 3, calls: 2, retried: true });
    expect(r.dropped).toEqual([[TWIST_TURNS], ['kata terlarang untuk judul ini: warung'],
      ['objek "jendela kamar" sudah dipakai opsi lain: pilih benda lain']]);                  // the second answer repeats the first one's object
    expect(r.options.map(o => T.parseSteps(o).objek).sort()).toEqual(['jendela kamar', 'pintu teras', 'tirai ruang tamu']);   // shown by duration
    distinct(r);
    const second = prompts()[1];
    expect(second).toContain(`Koreksi: jawaban sebelumnya tidak mengikuti rumus 7 langkah.\n- opsi 2: ${TWIST_TURNS}\n- opsi 3: kata terlarang untuk judul ini: warung`);
    expect(second).toContain('Benda yang sudah dipakai opsi yang lolos: "jendela kamar"; pakai benda lain.');
  });
  it('an everyday action that has nothing to do with the premise: asked again with the reason', async () => {
    const r = await go('aksi');
    expect(r).toMatchObject({ ok: true, count: 3, calls: 2, warnings: ['', '', ''] });
    for (const d of r.dropped.slice(0, 3)) expect(d[0]).toMatch(/^Hook tidak kausal \("kamu masak" nggak bikin kamu tahu premisnya\)/);
    expect(r.hooks.filter(h => h === 'direct').length).toBeLessThanOrEqual(2); expect(r.hooks).not.toContain(null);
  });
  it('three hooks that open alike: the third is asked again', async () => {
    const r = await go('monoton');
    expect(r).toMatchObject({ ok: true, count: 3, calls: 2 });
    expect(r.dropped[0][0]).toMatch(/^Hook monoton: dua opsi lain juga dibuka seperti "Bayangin kamu membuka …"/);
  });
  it('a joke no Indonesian touchpoint is in: asked again, then shown with a warning, never dropped', async () => {
    const r = await go('no-humor');
    expect(r).toMatchObject({ ok: true, count: 3, calls: 2 });
    for (const w of r.warnings) expect(w).toMatch(/^humor belum kena buat orang Indonesia: pakai satu hal harian mereka \(mantan, grup WA keluarga/);
  });
  it('the golden three transitions together: asked again once with other transitions; the correction passes', async () => {
    const r = await go('golden');
    expect(r).toMatchObject({ ok: true, count: 3, calls: 2, retried: true });
    expect(r.dropped).toEqual([[TEMPLATE], [TEMPLATE], [TEMPLATE]]);
    distinct(r);
    const [first, second] = prompts(), set = s => [...s.matchAll(/- opsi \d: (Skenario ".+)/g)].map(m => m[1]);
    expect(second).toContain(`- opsi 1: ${TEMPLATE}`);
    expect(set(second)).toHaveLength(3); expect(set(second)).not.toEqual(set(first));      // the correction sets other transitions
  });
  it('still the golden three after the retry: dropped, never shown', async () => {
    const r = await go('stubborn');
    expect(r).toMatchObject({ ok: false, count: 0, options: [], calls: 3, transitions: [] });
    expect(r.dropped).toHaveLength(9);
    for (const d of r.dropped) expect(d).toContain(TEMPLATE);
  });
  it('an option with the transitions of the script before it: asked again with others', async () => {
    const r = await go('copy');
    expect(r).toMatchObject({ ok: true, count: 3, calls: 2 });
    expect(r.dropped[0]).toEqual([expect.stringMatching(/^Skenario memakai transisi yang sama dengan naskah sebelumnya \("/), expect.stringMatching(/^Eskalasi memakai/), expect.stringMatching(/^Twist memakai/)]);
    expect(r.dropped[1]).toHaveLength(3);
    distinct(r);
  });
  it('the session: the next call never opens with the transitions of the last option shown; repeating them is asked again', async () => {
    const r1 = await go('good'), r2 = await go('good', { recent: r1.transitions });
    const a = distinct(r1), b = distinct(r2);
    for (const s of G.TRANSISI_STEPS) expect(b[0][s], s).not.toBe(a[2][s]);
    // a model that repeats the last option's transitions anyway: that option goes back
    process.env.FAKE_FIRST = JSON.stringify(G.transitionText(a[2]));
    fs.rmSync(path.join(dir, 'topic-cwd', 'n'));
    const r3 = await go('first', { recent: r1.transitions });
    delete process.env.FAKE_FIRST;
    expect(r3).toMatchObject({ ok: true, calls: 2 });
    expect(r3.dropped[0]).toEqual(G.TRANSISI_STEPS.map(s => `${G.TRANSISI_LABEL[s]} memakai transisi yang sama dengan naskah sebelumnya ("${G.TRANSISI[s][a[2][s]]}"): pilih transisi lain`));
  });
  it('still failing after the retry: dropped, and one more call writes new ones; at most three calls', async () => {
    const r = await go('always-bad');
    expect(r).toMatchObject({ ok: false, count: 0, options: [], calls: 3, error: 'Belum ada opsi yang lolos rumus 7 langkah setelah 3 percobaan. Coba lagi.' });
    expect(r.dropped).toHaveLength(9);
    expect(prompts()[2]).toContain('Tulis 3 opsi BARU, dengan benda dan sudut pandang yang berbeda, tepat mengikuti rumus 7 langkah, transisi dan durasi yang ditetapkan di atas.');
  });
  it('the same object three times: one is kept, the rest asked again; what passes is shown with the reason', async () => {
    const r = await go('dup');
    expect(r).toMatchObject({ ok: false, count: 1, calls: 3, error: 'Hanya 1 opsi yang lolos rumus 7 langkah setelah 3 percobaan. Klik Coba lagi untuk opsi lain.' });
    expect(r.dropped[0]).toEqual(['objek "jendela kamar" sudah dipakai opsi lain: pilih benda lain']);
  });
  it('the durations: three, apart and spread, with the option; a wrong one is set from the script\'s own length', async () => {
    const r = await go('good'), range = T.durRange(60);
    expect(r.durations).toHaveLength(3);
    expect(r.durations.map(d => T.third(d, range))).toEqual([0, 1, 2]);                    // shown from short to long
    r.options.forEach((o, i) => { expect(T.validateOption(o, ctx(TREES, { range, durasi: r.durations[i] })).problems).toEqual([]); expect(o).not.toMatch(/Durasi/); });
    fs.rmSync(path.join(dir, 'topic-cwd'), { recursive: true });
    const w = await go('wrong-dur');                                                       // every option says 45 dtk
    expect(w).toMatchObject({ ok: true, count: 3, calls: 1 });
    expect(w.durations.map(d => T.third(d, range))).toEqual([0, 1, 2]);
  });
  it('scripts too short for any duration in the range are dropped', async () => {
    const r = await go('short');
    expect(r).toMatchObject({ ok: false, count: 0, calls: 3, durations: [] });
    expect(r.dropped[0][0]).toMatch(/^panjang naskah \d+ karakter tidak cocok dengan durasi \d+ dtk/);
  });
  it('the field as the lower limit: 90 gives 91–119; 120 leaves no range, and says so without a call', async () => {
    process.env.FAKE_MODE = 'good';
    const at = d => T.suggest(cli, { title: TREES, dur: d, style: doodle, genre: W }, { cwd: path.join(dir, 'topic-cwd'), timeoutS: 20 });
    const r = await at(90); expect(r.ok).toBe(true); expect(Math.min(...r.durations)).toBeGreaterThan(90); expect(Math.max(...r.durations)).toBeLessThan(120);
    expect(await at(120)).toMatchObject({ ok: false, count: 0, calls: 0, error: expect.stringMatching(/Durasi 120 dtk terlalu panjang sebagai batas bawah/) });
  });
  it('a CLI error is reported as before, after one call', async () => {
    const r = await go('error');
    expect(r).toMatchObject({ ok: false, count: 0, calls: 1, error: 'CLI melaporkan galat.' });
  });
  it('the owner\'s saved examples reach the prompt', async () => {
    const f = path.join(dir, 'user-examples.json');
    T.addUserExample(f, { title: 'Bagaimana jika semua pohon menghilang?', option: opt(), saved: '2026-12-09' });
    await go('good', { examplesFile: f });
    expect(prompts()[0]).toContain('Contoh 3: Bagaimana jika semua pohon menghilang?');
  });
});

// the real CLI (Claude Code, Pro login): TOPICS_LIVE=1 TOPICS_LIVE_OUT=<file> npx vitest run test/rumus.test.mjs -t live
const NEW12 = ['Bagaimana jika kamu bisa terbang?', 'Bagaimana jika dinosaurus masih hidup?', 'Bagaimana jika kamu tidak bisa tidur?', 'Bagaimana jika semua hewan bisa bicara?',
  'Bagaimana jika matahari padam?', 'Bagaimana jika kamu hidup di tahun 1945?', 'Bagaimana jika semua uang hilang?', 'Bagaimana jika kamu bisa teleportasi?',
  'Bagaimana jika semua pohon menghilang?', 'Bagaimana jika kamu tidak bisa berbohong?', 'Bagaimana jika semua laut mengering?', 'Bagaimana jika kamu bisa hidup selamanya?'];
const OLD = ['Bagaimana jika bulan tiba-tiba menghilang?', 'Bagaimana jika kamu bisa membaca pikiran?', 'Bagaimana jika harga beras naik 3x lipat?', 'Bagaimana jika semut tiba-tiba menghilang',
  'Bagaimana jika di tata surya hanya ada planet bumi'];
const LIVE = process.env.TOPICS_LIVE === '1' && findClaude();
// TOPICS_LIVE_ONLY=variasi: the moon, twice in one session (the second call carries the first one's transitions)
describe.skipIf(!LIVE || process.env.TOPICS_LIVE_ONLY !== 'variasi')('live: varied transitions for one title, two calls in one session', () => {
  it('three options, three different transitions, never the golden three; the next call does not repeat the last', async () => {
    const title = 'Bagaimana jika bulan menghilang?', out = [], recent = [];
    for (let k = 0; k < 2; k++) {
      const r = await T.suggest(LIVE, { title, dur: 60, style: doodle, genre: W }, { cwd: path.join(os.tmpdir(), 'topic-cwd'), timeoutS: 150, recent: [...recent] });
      out.push({ title, call: k + 1, recentBefore: [...recent], ...r }); recent.push(...(r.transitions || []));
      if (process.env.TOPICS_LIVE_OUT) fs.writeFileSync(process.env.TOPICS_LIVE_OUT, JSON.stringify(out, null, 1));
    }
    for (const r of out) { expect(r.ok, r.error).toBe(true); distinct(r); for (const o of r.options) expect(T.validateOption(o, ctx(title)).problems).toEqual([]); }
    for (const s of G.TRANSISI_STEPS) expect(out[1].transitions[0][s], s).not.toBe(out[0].transitions[2][s]);
  }, 1200000);
});
describe.skipIf(!LIVE || process.env.TOPICS_LIVE_ONLY === 'variasi')('live: the real generator, twelve new titles and five earlier ones', () => {
  it('three options per title, every one passing the formula', async () => {
    const out = [], save = () => process.env.TOPICS_LIVE_OUT && fs.writeFileSync(process.env.TOPICS_LIVE_OUT, JSON.stringify(out, null, 1));
    for (const title of (process.env.TOPICS_LIVE_ONLY === 'old' ? OLD : process.env.TOPICS_LIVE_ONLY === 'new' ? NEW12 : [...NEW12, ...OLD])) {
      const r = await T.suggest(LIVE, { title, dur: 60, style: doodle, genre: W }, { cwd: path.join(os.tmpdir(), 'topic-cwd'), timeoutS: 150 });
      out.push({ title, ...r }); save();
    }
    for (const r of out) {
      expect(r.ok, `${r.title}: ${r.error}`).toBe(true);
      for (const o of r.options) expect(T.validateOption(o, ctx(r.title, { borrowed: T.examplesFor(r.title).flatMap(e => e.borrow) })).problems, r.title).toEqual([]);
    }
  }, 3600000);
});
