// "Buatkan 3 topik": a quick, cheap headless call (claude -p --model sonnet, no tools) that turns the wizard's title, duration and
// style and TUJUAN KONTEN (genre) into three numbered topic briefs in Bahasa Indonesia; and the parser that reads them back, tidy or messy. Pure, except run().
const { spawn } = require('child_process');
const fs = require('fs');
const { tier } = require('./brief.cjs');
const G = require('./genre.cjs');
const D = require('./domain.cjs');
const B = require('./beats.cjs');
const GY = require('./gaya.cjs');
const H = require('./hook.cjs');
const { command, agentEnv } = require('./agent.cjs');

const MODEL = 'sonnet';                                               // cheaper on the Pro quota than the film agent's default
const TIMEOUT_S = 60;
const WHATIF_TIMEOUT_S = 240;                                         // a what-if answer holds three seven-step scripts of 61 to 119 s: ~2 minutes a call

// the title's domain for this genre: a marketing film sells something, so it is always the economy; any other genre takes the
// domain of its title (domain.cjs)
function topicDomain(title, genre) {
  if (genre === 'marketing') { const e = D.DOMAINS.find(d => d.id === D.ECONOMY); return { id: e.id, label: e.label, setting: e.setting, objects: e.objects, hits: [], economy: true }; }
  return D.detectDomain(title);
}

// —— Bagaimana Jika: the owner's universal formula, seven steps, the same for every title ——
// Every what-if option is written in these seven labelled steps, in this order, whatever the domain. The formula lives here, in
// code: the prompt is built from it and validateOption() checks every option against it, so no title ever needs a patch of its
// own. starts: the words a step opens with (compared lower case, without punctuation); turns: instead, the step opens with ONE
// transition of its list (genre.cjs TRANSISI, picked at random per option: the narration must not sound like a template);
// must: what else it has to say.
const FORMULA = [
  { id: 'hook', label: 'Hook', template: '(a) DISCOVERY: Bayangin [waktu dekat] kamu [menemukan premisnya lewat kanal yang masuk akal], [premis terjadi]. Atau (b) DIRECT: Pernah bayangin gak [premis terjadi]?',
    example: 'Coba bayangin saat kamu nonton berita, pembawa acara berita bilang kalau 1 dollar menginjak angka 20.000 rupiah.', opens: true, starts: 'Bagaimana jika' },
  { id: 'skenario', label: 'Skenario', template: '[transisi skenario] [reaksi pertama: meremehkan, lega atau menjalani seperti biasa]. [Satu sisi positif kecil, boleh satu celetukan lucu]. [Objek muncul lagi; kalau hook-nya DIRECT, di sinilah objeknya pertama kali muncul].',
    example: 'Kamu pikir ini cuma hal kecil. Toh kamu nggak pernah ke Mars, kan.', turns: G.TRANSISI_SKENARIO },
  { id: 'eskalasi', label: 'Eskalasi', template: '[transisi eskalasi] [waktu berlalu bila transisinya belum menyebutnya, mis. "beberapa minggu kemudian"], [akibat 1 yang makin berat]. [Mitos berlabel, lalu faktanya]. [Akibat 2 yang lebih berat]. [Akibat 3 yang menyentuh hidupmu langsung].',
    example: 'Makin lama, orbitnya berubah. Musim jadi kacau. Meteor mulai kelihatan dari teras kamu.', turns: G.TRANSISI_ESKALASI },
  { id: 'twist', label: 'Twist', template: '[transisi twist], [pihak tak terduga yang diuntungkan atau berkembang]. [Pihak tak terduga 1]. [Pihak tak terduga 2].',
    example: 'Ironisnya, astronom malah senang. Agen wisata antariksa kebanjiran order, dong.', turns: G.TRANSISI_TWIST },
  { id: 'insight', label: 'Insight', template: 'Jadi [topik] bukan cuma soal [hal permukaan]. Ternyata dia [peran tersembunyi yang baru kelihatan].',
    example: 'Jadi planet bukan cuma soal langit sepi. Ternyata mereka penjaga yang nggak kelihatan.', starts: 'Jadi', must: [[/\bbukan (?:cuma|hanya|sekadar) soal\b/, '"bukan cuma soal …"']] },
  { id: 'penutup', label: 'Penutup', template: 'Sekarang coba kamu lihat [objek]. [Benda itu jadi bermakna baru: serius dan reflektif, tanpa humor].',
    example: 'Sekarang coba kamu lihat poster tata surya di kamarmu. Satu titik biru, sendirian.', starts: 'Sekarang coba kamu lihat' },
  { id: 'cta', label: 'CTA', template: 'Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau [premis]? Komen di bawah, dan jangan lupa follow.',
    example: 'Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau semua planet tiba-tiba hilang? Komen di bawah, dan jangan lupa follow.',
    starts: 'Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau', was: 'Menurut kamu, apa hal pertama yang bakal kamu lakukan kalau', must: [[/\bkomen di bawah\b/, '"Komen di bawah"'], [/\bjangan lupa follow\b/, '"jangan lupa follow"']] },
];
// step 1 by the kind of scenario (genre.cjs SCENARIOS), on top of its two forms (hook.cjs): only KEJUTAN and HILANG_ADA may jump in
// time; KEMAMPUAN starts "mulai …"; the other two keep the hook in the present, with no "besok pagi" or "tiba-tiba"
const hookFor = (when, what, note = '') => `(a) DISCOVERY: Bayangin ${when}kamu [menemukan premisnya lewat kanal yang masuk akal], ${what}. Atau (b) DIRECT: Pernah bayangin gak ${what}?${note}`;
const HOOK_BY_KIND = {
  KEJUTAN: hookFor('[waktu dekat, mis. besok pagi atau malam ini] ', '[premis terjadi]'),
  HILANG_ADA: hookFor('[waktu dekat, mis. besok pagi atau malam ini] ', '[premis terjadi]'),
  KEMAMPUAN: hookFor('mulai [waktu dekat, mis. malam ini] ', 'kamu [bisa atau nggak bisa …]', ' (waktu hanya tepat setelah "mulai")'),
  SEJARAH_ALTERNATIF: hookFor('', '[masa lalunya berbeda]', ' (tanpa frasa lompat waktu seperti "besok pagi" atau "tiba-tiba")'),
  SKALA: hookFor('', '[sesuatu itu] [sebesar atau sekecil …]', ' (tanpa frasa lompat waktu seperti "besok pagi" atau "tiba-tiba")'),
};
// the owner's own scripts, word for word, as examples of the STRUCTURE (docs/genre-bagaimana-jika/CONTOH.md holds them too, with
// the dollar script). They predate the chat style (gaya.cjs), so the prompt shows the same two told as a chat (CHAT, below). objek: the thing from the hook that comes back in the penutup.
const EXAMPLES = [
  { title: 'Bagaimana jika semut tiba-tiba menghilang', domain: 'Ekologi', objek: 'halaman', subject: ['semut'], borrow: ['toples'], steps: {
    hook: 'Bagaimana jika besok pagi kamu bangun, jalan ke halaman, dan tidak ada satu pun semut di tanah?',
    skenario: 'Awalnya kamu mungkin lega. Tidak ada lagi semut yang merayap di kaki, tidak ada yang masuk ke toples gula di dapur. Kamu bahkan bisa makan di teras tanpa khawatir.',
    eskalasi: 'Tapi tunggu dulu. Beberapa minggu kemudian, tanaman di potmu mulai layu. Sampah organik di taman menumpuk dan membusuk, tidak ada yang menguraikannya. Burung-burung kecil di halaman mulai kelaparan karena kehilangan makanannya.',
    twist: 'Tapi anehnya, ada yang justru berkembang biak dengan cepat. Kutu daun. Tanpa semut yang memburu mereka, kutu daun merusak semua tanaman di sekitarmu.',
    insight: 'Jadi semut yang hilang bukan cuma soal halaman yang bersih. Mereka adalah pasukan kebersihan dan rantai makanan yang menjaga keseimbangan di sekitarmu.',
    penutup: "Sekarang coba kamu lihat toples gula di dapurmu. Tanpa semut, toples itu aman, tapi halaman di luar sana sedang 'mati' perlahan.",
    cta: 'Menurut kamu, apa hal pertama yang bakal kamu lakukan kalau semut benar-benar punah? Komen di bawah, dan jangan lupa follow.' } },
  { title: 'Bagaimana jika di tata surya hanya ada planet Bumi', domain: 'Astronomi', objek: 'poster tata surya', subject: ['planet', 'tata surya'], borrow: ['poster'], steps: {
    hook: 'Bagaimana jika kamu menatap poster tata surya di kamarmu malam ini, dan tiba-tiba... semua planet lain menghilang? Hanya Bumi yang tersisa.',
    skenario: 'Awalnya kamu mungkin tidak peduli. Toh, kamu tidak pernah berkunjung ke Mars atau Jupiter. Langit malam malah jadi lebih terang, bintang-bintang terlihat lebih jelas tanpa gangguan. Kamu keluar rumah, mendongak, dan merasa seperti astronot.',
    eskalasi: "Tapi tunggu dulu. Beberapa bulan kemudian, hal aneh mulai terjadi. Orbit Bumi berubah — tidak ada gravitasi Jupiter yang 'menjaga' kita dari asteroid. Musim jadi kacau, tidak ada yang menstabilkan kemiringan poros Bumi. Dan meteor yang dulu 'ditangkap' oleh planet lain, sekarang langsung menuju kita.",
    twist: "Tapi anehnya, ada yang justru tersenyum. Astronomer. Langit mereka bebas polusi cahaya dari planet lain — teleskop bisa melihat galaksi yang lebih jauh dari sebelumnya. Dan perusahaan wisata antariksa? Kebanjiran order, karena orang-orang penasaran ingin melihat 'Bumi satu-satunya' dari luar angkasa.",
    insight: 'Jadi planet yang hilang bukan cuma soal langit yang sepi. Mereka adalah penjaga tak terlihat yang membuat Bumi layak huni. Tanpa mereka, kita mungkin tidak akan ada di sini.',
    penutup: 'Sekarang coba kamu lihat poster tata surya di kamarmu. Tanpa planet lain, poster itu jadi sangat... kosong.',
    cta: 'Menurut kamu, apa hal pertama yang bakal kamu lakukan kalau semua planet tiba-tiba hilang? Komen di bawah, dan jangan lupa follow.' } },
];
// the same two subjects in the chat style, with a fact, a myth, a joke and a serious penutup: what the prompt shows. Their duration
// is what their length reads at the planning rate (durFor)
const CHAT = [
  { title: EXAMPLES[0].title, domain: 'Ekologi', objek: 'toples gula', subject: ['semut'], borrow: ['toples'], steps: {
    hook: 'Coba bayangin besok pagi kamu buka toples gula yang biasanya dikerubungi semut, dan nggak ada satu pun yang datang.',
    skenario: 'Kamu pikir ini cuma hal kecil. Malah enak sih, toples gula aman, ibu kamu pun berhenti ngomel gara-gara tutupnya nggak rapat. Kamu sampai senyum-senyum sendiri di dapur.',
    eskalasi: 'Beberapa minggu kemudian, sampah di halaman mulai numpuk. Mitosnya, semut itu cuma tukang rusuh. Faktanya, di Bumi ada sekitar 20 kuadriliun semut, dan kerjaan mereka bersih-bersih sama gemburin tanah. Gara-gara mereka nggak ada, tanah jadi keras, tanaman di pot kamu layu, dan bau busuknya kecium sampai ke teras.',
    twist: 'Yang nggak disangka, ada yang lagi pesta besar. Rayap. Semut itu musuh bebuyutannya, jadi sekarang mereka bebas makan kayu, termasuk kusen pintu kamu. Kecoa juga ikutan senang, soalnya saingan rebutan remah udah nggak ada.',
    insight: 'Jadi semut bukan cuma soal gigitan yang bikin gatal. Ternyata mereka petugas kebersihan yang nggak pernah minta gaji.',
    penutup: 'Sekarang coba kamu lihat toples gula di dapurmu. Bersih, aman, dan sepi. Kadang yang kita anggap pengganggu justru yang diam-diam menjaga rumah kita.',
    cta: 'Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau semua semut hilang? Komen di bawah, dan jangan lupa follow.' } },
  { title: EXAMPLES[1].title, domain: 'Astronomi', objek: 'poster tata surya', subject: ['planet', 'tata surya'], borrow: ['poster'], steps: {
    hook: 'Pernah bayangin gak gimana jadinya kalau semua planet di tata surya hilang, dan cuma Bumi yang sisa?',
    skenario: 'Hari pertama, semuanya masih biasa aja. Kamu tetap kena macet, terus pulang dan melirik poster tata surya di kamarmu. Toh kamu nggak pernah ke Mars, kan. Yang heboh cuma grup WA keluarga, om kamu udah kirim puluhan pesan terusan, dong.',
    eskalasi: 'Tapi ada yang nggak kamu duga. Mitosnya, Jupiter itu tameng yang selalu nangkis asteroid buat kita. Faktanya, massa Jupiter lebih dari dua kali gabungan semua planet lain, dan tarikannya bisa menjauhkan batu, bisa juga malah melemparnya ke arah kita. Pas Jupiter hilang, jutaan asteroid pelan-pelan pindah jalur. Nggak ada lagi yang bisa nebak, batu mana yang bakal lewat di atas rumah kamu.',
    twist: 'Eh, ternyata ada yang malah untung. Tukang ramal bintang. Planet pembawa sialnya udah nggak ada, jadi semua zodiak bisa dikarang ulang dari nol. Pabrik poster juga panen, soalnya satu sekolahan harus ganti gambar, dong.',
    insight: 'Jadi tata surya bukan cuma soal bola-bola cantik di langit. Ternyata mereka tetangga yang bikin Bumi punya tempat.',
    penutup: 'Sekarang coba kamu lihat poster tata surya di kamarmu. Satu titik biru, sendirian, di kertas yang gelap. Rumah terasa lengkap karena ada tetangganya, dan kita baru sadar pas semuanya pergi.',
    cta: 'Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau semua planet tiba-tiba hilang? Komen di bawah, dan jangan lupa follow.' } },
];
const EXAMPLE_NOTE = 'Ini contoh dari domain yang berbeda. Ikuti STRUKTURNYA, bukan kalimat, objek, atau adegannya.';
// subject: a title about the same thing gets no example of it (the owner's own script would block its own objects); borrow: the
// example's things that a new option must not take as its own object (unless the title names them)
const examplesFor = title => CHAT.filter(e => !e.subject.some(w => has(title, w)));
const EXAMPLE_OBJECTS = EXAMPLES.flatMap(e => e.borrow);
// the scenery of a lab and the style's name: never in a what-if option, unless the title itself names it
const SCIENCE_ONLY = ['doodle', 'lab', 'laboratorium', 'observatorium', 'peneliti', 'ilmuwan'];
const STOP = ['di', 'ke', 'dari', 'yang', 'dan', 'atau', 'untuk', 'dengan', 'sebuah', 'satu', 'para', 'si', 'milik', 'punya', 'itu', 'ini', 'kecil', 'besar', 'tua', 'lama', 'baru'];

const lnorm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[“”"'‘’«»]/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
const stem = w => w.length > 5 ? w.replace(/(?:nya|mu|ku)$/, '') : w;
const wordsOf = s => lnorm(s).split(' ').filter(Boolean);
const has = (s, phrase) => ` ${lnorm(s)} `.includes(` ${lnorm(phrase)} `);
// the content words of the object ("toples gula di dapurmu" → toples, gula, dapur)
const keyWords = s => wordsOf(s).map(stem).filter(w => w.length >= 3 && !STOP.includes(w));

// one option → { steps: { hook … cta }, order: [the step ids in the order written], objek }
const LABELS = { durasi: 'durasi', humor: 'humor', hook: 'hook', skenario: 'skenario', eskalasi: 'eskalasi', twist: 'twist', insight: 'insight', penutup: 'penutup', cta: 'cta', objek: 'objek' };
function parseSteps(text) {
  // a label may come in markdown ("**Hook:**", "_Twist_:")
  const src = String(text || ''), re = /(^|[\s.;|])[*_]{0,2}(hook|skenario|eskalasi|twist|insight|penutup|cta|objek|durasi|humor)[*_]{0,2}\s*:[*_]{0,2}/gi, at = [];
  let m; while ((m = re.exec(src))) at.push({ id: LABELS[m[2].toLowerCase()], from: m.index + m[1].length, body: re.lastIndex });
  const steps = {}, order = [];
  at.forEach((a, i) => {
    const body = src.slice(a.body, i + 1 < at.length ? at[i + 1].from : src.length).replace(/\s+/g, ' ').replace(/^[\s|;*_]+|[\s|;*_]+$/g, '').trim();
    if (a.id === 'objek') { steps.objek = body.replace(/[.;]+$/, '').replace(/^["'“]|["'”]$/g, '').trim(); return; }
    if (a.id === 'humor') { steps.humor = body.replace(/^["'“]|["'”]$/g, '').trim(); return; }
    if (a.id === 'durasi') { const n = body.match(/\d+/); if (n) steps.durasi = Number(n[0]); return; }
    order.push(a.id); if (!(a.id in steps)) steps[a.id] = body;
  });
  const { objek = '', durasi = null, humor = '', ...rest } = steps;
  return { steps: rest, order, objek, durasi, humor };
}
// the option as the wizard shows it: one step per line, then the object
const formatOption = ({ steps, objek }) => [...FORMULA.map(f => `${f.label}: ${steps[f.id]}`), `Objek: ${objek}`].join('\n');

// —— the duration of a topic (Bagaimana Jika): its own, not the wizard's field ——
// The field is the LOWER limit: an option's duration is a whole number of seconds strictly between max(60, field) and 120. The three
// options are at least 10 s apart and spread: one in the low, one in the middle and one in the high third of that range. The studio
// picks them (completeDurations); the script's length has to fit (about RATE characters per second of film, ±10 %).
const GAP = 10, TOLERANCE = .1;
// → { min, max } (both allowed), or null when three durations GAP apart no longer fit
function durRange(field) {
  const n = Number(field), min = Math.max(B.MIN_DUR, Number.isFinite(n) ? Math.ceil(n) : 0) + 1, max = B.MAX_DUR - 1;
  return max - min >= 2 * GAP ? { min, max } : null;
}
const third = (d, { min, max }) => Math.min(2, Math.floor((d - min) / ((max - min + 1) / 3)));
// the durations still missing next to the ones already taken, in order from short to long (three in all), at random; null when the taken ones leave no
// room for the rest (two in one third, or too close)
function completeDurations(taken, range, rng = Math.random) {
  if (taken.some(d => d < range.min || d > range.max)) return null;
  const apart = (d, l) => l.every(x => Math.abs(x - d) >= GAP), used = taken.map(d => third(d, range));
  if (new Set(used).size < used.length || taken.some((d, i) => !apart(d, taken.filter((_, j) => j !== i)))) return null;
  const all = Array.from({ length: range.max - range.min + 1 }, (_, i) => range.min + i);
  const shuffled = l => l.map(x => [rng(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const go = (left, have) => {
    if (!left.length) return [];
    for (const d of shuffled(all.filter(x => third(x, range) === left[0] && apart(x, have)))) { const rest = go(left.slice(1), [...have, d]); if (rest) return [d, ...rest]; }
    return null;
  };
  return go([0, 1, 2].filter(b => !used.includes(b)), taken);
}
// the characters a script says (its seven steps), the length its duration asks for, and the duration its length asks for
const charsOf = steps => FORMULA.map(f => String(steps[f.id] || '').trim()).filter(Boolean).join(' ').length;
const charsFor = d => ({ min: Math.ceil(d * B.RATE * (1 - TOLERANCE)), max: Math.floor(d * B.RATE * (1 + TOLERANCE)), about: Math.round(d * B.RATE) });
const durFor = steps => Math.round(charsOf(steps) / B.RATE);
// what is wrong with a duration: missing, outside the range, or a script of another length
function durationProblems(d, steps, range) {
  if (!d) return ['baris "Durasi: <detik> dtk" tidak ada'];
  const P = [], n = charsOf(steps), c = charsFor(d);
  if (range && !(Number.isInteger(d) && d >= range.min && d <= range.max)) P.push(`durasi ${d} dtk di luar rentang ${range.min}–${range.max} dtk`);
  if (n < c.min || n > c.max) P.push(`panjang naskah ${n} karakter tidak cocok dengan durasi ${d} dtk (harus ${c.min}–${c.max} karakter): ${n < c.min ? `kurang ${c.about - n}` : `lebih ${n - c.about}`} karakter`);
  return P;
}
// what is wrong with a script as a chat: stiff words, no fact, no tested myth, no light humour, a joke in the penutup
function chatProblems(steps) {
  const P = [], s = k => String(steps[k] || ''), tale = ['skenario', 'eskalasi', 'twist'].map(s).join(' '), body = `${s('hook')} ${tale} ${s('insight')} ${s('penutup')}`;
  P.push(...GY.gaya(body).problems);
  if (!GY.hasFakta(body)) P.push('tidak ada FAKTA: sebut satu fakta nyata dengan angka, tahun atau "faktanya"');
  const m = GY.mitos(body);
  if (m === 'tanpa label') P.push('tidak ada MITOS berlabel: sebut satu anggapan populer sebagai mitos ("Mitosnya …"), lalu bantah dengan fakta');
  if (m === 'tanpa uji') P.push('MITOS tidak diuji: langsung lanjutkan dengan faktanya ("Faktanya …")');
  if (!GY.humor(tale).length) P.push('tidak ada HUMOR ringan di Skenario, Eskalasi atau Twist (celetukan santai, mis. dengan "sih", "dong", "kan")');
  const c = GY.canda(s('penutup')); if (c.length) P.push(`Penutup harus serius, tanpa humor (ada "${c.join('", "')}")`);
  return P;
}

// the joke of a script → { line: the sentence (the option's "Humor:" line when the story really says it), warn: why it does not land
// with an Indonesian viewer, or '', far: the far-fetched situation, or '' }
function jokeOf(steps, humor = '') {
  const tale = ['skenario', 'eskalasi', 'twist'].map(k => String(steps[k] || '')).join(' '), said = lnorm(humor).length > 8 && has(tale, humor);
  const r = GY.relate(said ? humor : tale), far = GY.relate(tale).jarang;
  const touch = tale.split(/(?<=[.!?])\s+/).filter(x => GY.relate(x).kena.length), line = said ? humor : touch.find(x => GY.humor(x).length) || touch[0] || '';
  return { line, far, kena: r.kena, warn: r.kena.length ? '' : `humor belum kena buat orang Indonesia${said ? ` ("${humor}")` : ''}: pakai satu hal harian mereka (${GY.SENTUH_SAY})` };
}

// the time jumps a hook uses that its kind does not allow (the same rule as tools/script_lint.mjs "framing")
function badJumps(hook, kind) {
  const sc = G.scenarioOf(kind); if (!sc || sc.jump) return [];
  const pad = ` ${lnorm(hook)} `, found = G.TIME_JUMP.filter(p => pad.includes(` ${p} `));
  const jumps = found.filter(p => !found.some(q => q !== p && ` ${q} `.includes(` ${p} `)));
  return sc.onset ? jumps.filter(p => !(p.startsWith('mulai ') || pad.includes(` mulai ${p} `))) : jumps;
}

// one option against the formula → { ok, problems: [Bahasa Indonesia, for the correction], steps, objek, head }. ctx: { title,
// dom (detectDomain), kind (the scenario), taken: the object words of options already accepted, borrowed: the examples' objects,
// chat: the chat style (the default; false only for the owner's scripts written before it), range: durRange() when the option must
// carry a duration, durasi: that duration when the text has no "Durasi:" line }
function validateOption(text, { title = '', dom = null, kind = 'KEJUTAN', taken = [], borrowed = EXAMPLE_OBJECTS, chat = true, range = null, durasi = null } = {}) {
  const parsed = parseSteps(text), { steps, order, objek } = parsed, W = [], P = [], dur = durasi ?? parsed.durasi;
  const missing = FORMULA.filter(f => !steps[f.id]).map(f => f.label);
  if (missing.length) P.push(`langkah ${missing.join(', ')} tidak ada (tulis ketujuh langkah dengan labelnya)`);
  else if (order.join(' ') !== FORMULA.map(f => f.id).join(' ')) P.push(`urutan langkah harus ${FORMULA.map(f => f.label).join(' → ')}`);
  for (const f of FORMULA) {
    const s = steps[f.id]; if (!s) continue;
    if (f.turns) { if (G.transitionOf(f.id, s) < 0) P.push(`${f.label} harus dibuka dengan salah satu transisi: ${f.turns.map(t => `"${t}"`).join(', ')}`); }
    else if (f.opens && chat) continue;                               // the hook: two forms of its own (hook.cjs), below
    else if (![f.starts, f.was].some(w => w && (lnorm(s) + ' ').startsWith(lnorm(w) + ' '))) P.push(`${f.label} harus dibuka dengan "${f.starts}"`);
    for (const [re, say] of f.must || []) if (!re.test(lnorm(s))) P.push(`${f.label} harus memuat ${say}`);
  }
  // one script never says the same transition twice in a row (nor twice at all): sentence by sentence, skenario to twist
  const said = G.TRANSISI_STEPS.flatMap(id => String(steps[id] || '').split(/(?<=[.!?])\s+/)).map(G.transitionKey).filter(Boolean);
  const twice = [...new Set(said.filter((k, i) => said.indexOf(k) !== i))];
  for (const k of twice) { const [st, i] = k.split(':'); P.push(`transisi "${G.TRANSISI[st][i]}" dipakai 2x dalam satu naskah: pakai sekali saja`); }
  let form = { kind: null, opener: null };
  const hook = steps.hook || '', pen = steps.penutup || '';
  if (hook) {
    if (chat) {                                                       // a reason to be there: a discovery or a direct question
      form = H.hookKind(hook, { title, domain: (dom || D.detectDomain(title)).id });
      if (!form.kind) P.push(`Hook tidak kausal (${form.why}): ${H.fixHint((dom || D.detectDomain(title)).id)}`);
    } else {                                                          // the owner's scripts, written before that rule
      if (!has(hook, 'kamu')) P.push('Hook harus menyebut "kamu"');
      if (!hook.includes('?')) P.push('Hook harus berupa pertanyaan ("…?")');
    }
    const j = badJumps(hook, kind); if (j.length) P.push(`Hook memakai lompat waktu "${j.join('", "')}", padahal jenis ${kind} tidak boleh lompat waktu`);
  }
  const key = keyWords(objek), inText = s => { const w = wordsOf(s).map(stem); return key.filter(k => w.includes(k)); };
  if (!objek) P.push('baris "Objek: <objek personal>" tidak ada');
  else if (key.length) {
    // a direct question holds no thing: the object comes in with the skenario, then back in the penutup as ever
    if (hook && form.kind === 'direct' ? !inText(`${hook} ${steps.skenario || ''}`).length : hook && !inText(hook).length) P.push(form.kind === 'direct' ? `objek "${objek}" tidak ada di Skenario (hook-nya DIRECT)` : `objek "${objek}" tidak ada di Hook`);
    if (pen && !inText(pen).length) P.push(`objek "${objek}" tidak kembali di Penutup`);
    const ex = borrowed.filter(e => key.includes(e) && !has(title, e));
    if (ex.length) P.push(`objek "${objek}" diambil dari contoh: pilih benda lain yang mewakili judul ini`);
    if (taken.includes(key[0])) P.push(`objek "${objek}" sudah dipakai opsi lain: pilih benda lain`);
  }
  const body = FORMULA.map(f => steps[f.id] || '').join(' ') + ' ' + objek;
  const banned = [...D.bannedIn(body, dom, title), ...SCIENCE_ONLY.filter(w => has(body, w) && !has(title, w))];
  if (banned.length) P.push(`kata terlarang untuk judul ini: ${banned.join(', ')}`);
  let joke = { line: '', warn: '' };
  if (chat && !missing.length) {
    P.push(...chatProblems(steps));
    joke = jokeOf(steps, parsed.humor);
    if (joke.far) P.push(`humor dari situasi yang jarang dialami orang Indonesia ("${joke.far}"): ganti dengan ${GY.SENTUH_SAY}`);
    else if (joke.warn) W.push(joke.warn);
  }
  if (range) P.push(...durationProblems(dur, steps, range));
  return { ok: !P.length, problems: P, warnings: W, hook: form.kind, opener: form.opener, joke: joke.line, steps, objek, durasi: dur, chars: charsOf(steps), head: key[0] || '', turns: turnsOf(steps) };
}
// the transitions an option's steps open with: { skenario, eskalasi, twist } (indices into genre.cjs TRANSISI, -1 when none)
const turnsOf = steps => Object.fromEntries(G.TRANSISI_STEPS.map(s => [s, G.transitionOf(s, (steps || {})[s])]));

// the owner's own saved examples (docs/genre-bagaimana-jika/user-examples.json in the library): those that follow the formula,
// the newest first, at most `max`. A missing or broken file is no examples.
function userExamples(file, max = 3) {
  let j = null; try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; }
  const list = Array.isArray(j && j.examples) ? j.examples : [];
  return list.filter(e => e && e.steps && validateOption(formatOption({ steps: e.steps, objek: e.objek || '' }), { title: e.title || '', kind: G.scenarioFor(e.title || ''), borrowed: [] }).ok)
    .slice(-max).reverse();
}
// phase 2 (the wizard's "Simpan sebagai contoh"): add one option to the file, as { title, steps, objek, saved }
function addUserExample(file, { title, option, saved = new Date().toISOString().slice(0, 10) }) {
  const { steps, objek } = parseSteps(option);
  if (!validateOption(option, { title, kind: G.scenarioFor(title), borrowed: [] }).ok) throw new Error('Opsi ini belum mengikuti rumus 7 langkah.');
  let j = { version: 1, examples: [] }; try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* a new file */ }
  if (!Array.isArray(j.examples)) j.examples = [];
  j.examples.push({ title: String(title).trim(), steps, objek, saved });
  fs.writeFileSync(file, JSON.stringify(j, null, 1) + '\n');
  return j.examples.length;
}

// "- opsi 2: Durasi 92 dtk, total 1180 sampai 1442 karakter …": how long an option is, step by step (the beat sheet's budgets)
function durationLine(i, d) {
  const b = Object.fromEntries(B.beatSheet(G.WHATIF, d, { ask: true }).map(x => [x.id, x.max_chars])), c = charsFor(d), CTA = 120;
  const step = { ...b, cta: CTA, penutup: Math.max(100, b.penutup + b.cta - CTA) };
  return `- opsi ${i}: Durasi: ${d} dtk → total ${c.min} sampai ${c.max} karakter (sekitar ${Math.round(c.about / 6.3)} kata): ${FORMULA.map(f => `${f.label} ±${step[f.id]}`).join(', ')}`;
}
// the what-if prompt: the formula, step by step, the hook for the title's kind of scenario, the rules the validator checks, the
// examples (the owner's, then their saved ones), and the answer's format. turns: the transitions of each option (pickTransitions;
// at random when not given)
function transitionLines(turns) {
  const L = ['VARIASI TRANSISI (wajib, supaya narasi tidak terdengar seperti templat): Skenario, Eskalasi dan Twist masing-masing dibuka dengan SATU transisi dari daftarnya.'];
  for (const s of G.TRANSISI_STEPS) L.push(`- ${G.TRANSISI_LABEL[s]}: ${G.TRANSISI[s].map(t => `"${t}"`).join(' | ')}`);
  L.push('Transisi untuk jawaban ini (dipilih acak oleh studio; setiap opsi memakai transisi yang berbeda):');
  turns.forEach((x, i) => { const t = G.transitionText(x); L.push(`- opsi ${i + 1}: Skenario "${t.skenario}", Eskalasi "${t.eskalasi}", Twist "${t.twist}"`); });
  L.push('Tulis transisinya persis di awal langkahnya, lalu lanjutkan dengan kalimat yang alami ("Beberapa hari kemudian" boleh dengan satuan waktu lain, mis. "Beberapa minggu kemudian"). DILARANG memakai transisi yang sama 2x berturut-turut dalam satu naskah.');
  return L;
}
function whatifPrompt({ title, dur, durs, style, scenario, examples = [], turns = G.pickTransitions(3), hooks = H.pickHooks() }) {
  const range = durRange(dur), ds = durs && durs.length ? durs : range ? completeDurations([], range) : [dur], doodle = style && style.slug === 'doodle-cerita', flat = style && style.slug === 'kafekita-flat';
  const dom = D.detectDomain(title), kind = G.isScenario(scenario) ? scenario : G.scenarioFor(title), sc = G.scenarioOf(kind);
  const L = [];
  L.push('Kamu membantu pemilik channel "Bagaimana Jika" menulis 3 opsi topik untuk satu film pendek vertikal berbahasa Indonesia.');
  L.push('');
  L.push(`Judul film: ${String(title).replace(/\s+/g, ' ').trim()}`);
  L.push('Durasi: setiap opsi punya durasi sendiri, dan panjang naskahnya harus pas (DURASI PER OPSI di bawah).');
  L.push(`Gaya visual: ${style ? style.name : 'bebas'}${doodle ? ' (kata "doodle" hanya untuk gambar, jangan diucapkan di narasi)' : flat ? ' (KafeKita Flat)' : ''}.`);
  L.push(`Tujuan konten: ${G.labelOf(G.WHATIF)}. Jenis skenario: ${kind} (${sc.hint}).`);
  L.push('');
  L.push('RUMUS 7 LANGKAH (wajib untuk setiap opsi, urut, dengan label persis seperti ini):');
  FORMULA.forEach((f, i) => L.push(`${i + 1}) ${f.label}: ${f.id === 'hook' ? HOOK_BY_KIND[kind] : f.template}`));
  L.push('');
  L.push(...H.ruleLines(dom.id, hooks));
  L.push('');
  L.push('Aturan:');
  L.push('- Penonton ("kamu") adalah tokohnya, di rumah dan hidupnya sendiri; tanpa tokoh ketiga bernama, tanpa profesi (bukan peneliti, ilmuwan atau dokter) kecuali judulnya meminta.');
  L.push('- Objek personal: satu benda nyata di hidup penonton. Hook DISCOVERY: kanal atau benda yang dipakai buat tahu premisnya (mis. HP, struk, cermin). Hook DIRECT: satu benda di rumahnya yang mewakili topik, pertama kali muncul di Skenario. Benda yang sama muncul lagi di Penutup ("Sekarang coba kamu lihat …"). Ketiga opsi memakai tiga benda berbeda dan sudut pandang berbeda.');
  L.push('- Eskalasi: tiga akibat yang masuk akal secara ilmiah, makin berat, dan yang terakhir menyentuh hidup penonton langsung.');
  L.push(`- Twist: pihak tak terduga yang justru ${dom.economy ? 'untung' : 'diuntungkan atau berkembang'} karena premisnya, dua pihak bila bisa.`);
  for (const x of GY.PARTS_ID) L.push(`- ${dom.id === 'EKONOMI' ? x : GY.umum(x)}`);
  L.push('- Jangan mengarang fakta sains atau angka. Skenarionya hipotetis, tetapi fakta, akibat dan twist-nya harus sesuai pengetahuan ilmiah umum; paling banyak dua angka.');
  L.push(`- ${dom.economy ? 'Domain judul ini EKONOMI.' : `${D.BAN_RULE} Domain judul ini ${dom.label.toUpperCase()}.`} Kata "doodle", "lab", "laboratorium", "observatorium", "peneliti" dan "ilmuwan" juga dilarang kecuali judulnya menyebutnya.`);
  L.push(`- ${GY.RULE_ID}`);
  L.push('- Tanpa kalimat pengisi ("di era modern ini", "tahukah kamu", "yuk simak").');
  L.push('');
  L.push('DURASI PER OPSI (ditetapkan studio; tulis baris "Durasi:" persis seperti ini, dan tulis naskah sepanjang yang diminta, jangan lebih pendek):');
  for (let i = 0; i < 3; i++) L.push(durationLine(i + 1, ds[i % ds.length]));
  L.push('');
  L.push(...transitionLines(turns));
  L.push('');
  const ex = [...examplesFor(title), ...examples];
  L.push(`CONTOH (${ex.length} naskah utuh). ${EXAMPLE_NOTE} ${G.TRANSISI_NOTE} Jangan memakai benda, adegan, pihak twist atau transisi dari contoh.`);
  ex.forEach((e, i) => { L.push(''); L.push(`Contoh ${i + 1}${e.domain ? ` (${e.domain})` : ''}: ${e.title}`); L.push(formatOption({ steps: e.steps, objek: e.objek })); L.push(`Humor: ${jokeOf(e.steps).line}`); L.push(`Durasi: ${durFor(e.steps)} dtk`); });
  L.push('');
  L.push('Format jawaban: hanya tiga opsi bernomor, tanpa pengantar, tanpa penutup, tanpa markdown. Setiap opsi: nomornya sendiri di satu baris, lalu tujuh baris berlabel, lalu baris Objek, baris Humor dan baris Durasi:');
  L.push('1.');
  FORMULA.forEach(f => L.push(`${f.label}: …`));
  L.push('Objek: <objek personal>');
  L.push('Humor: <kalimat humornya, disalin persis dari naskah>');
  L.push('Durasi: <detik> dtk');
  L.push('2.');
  L.push('…');
  L.push('3.');
  L.push('…');
  return L.join('\n');
}

// the prompt: title, duration, style and genre in; exactly three numbered options out, each carrying the genre's required parts.
// Step 1 is the title's domain (detected here, given to the model with its setting, its objects and, outside the economy, the ban).
// Bagaimana Jika has its own prompt: the seven-step formula (whatifPrompt).
function topicPrompt({ title, dur, style, genre, scenario, examples, turns }) {
  const t = tier(dur), flat = style && style.slug === 'kafekita-flat', doodle = style && style.slug === 'doodle-cerita';
  const g = G.isGenre(genre) ? genre : G.defaultGenre(style), dom = topicDomain(title, g);
  if (g === G.WHATIF) return whatifPrompt({ title, dur, style, scenario, examples, ...(turns ? { turns } : {}) });
  const chars = Math.round(dur * 13);                                 // ~15 characters per second of speech, a little air between lines
  const points = dur <= 30 ? '2 sampai 3' : dur <= 60 ? '3 sampai 4' : dur <= 120 ? '4 sampai 6' : '6 sampai 8';
  const L = [];
  L.push('Kamu membantu pemilik studio animasi menulis brief TOPIK untuk satu film pendek vertikal berbahasa Indonesia.');
  L.push('');
  L.push(`Judul film: ${String(title).replace(/\s+/g, ' ').trim()}`);
  L.push(`Durasi: ${dur} detik (tier narasi ${t.name}: ${t.name === 'T1' ? 'narasi di setiap adegan' : t.name === 'T2' ? 'hampir semua adegan bernarasi' : 'boleh ada adegan visual tanpa narasi'}; total narasi sekitar ${chars} karakter, jadi ${points} poin isi saja).`);
  L.push(`Gaya visual: ${style ? style.name : 'bebas'}${flat ? ' (KafeKita Flat: orang flat-vector di meja kafe, kamera di atas meja)' : doodle ? (dom.economy ? ' (Doodle Cerita: tokoh doodle berkepala bulat di desa 3D: warung, sawah, jalan kampung, rumah, gudang)' : ` (Doodle Cerita: tokoh doodle berkepala bulat dalam dunia 3D; latarnya mengikuti domain judul: ${dom.setting}; kata "doodle" hanya untuk gambar, jangan diucapkan di narasi)`) : ''}.`);
  L.push(`Tujuan konten: ${G.labelOf(g)}.`);
  L.push('');
  L.push(`Tahap 1, deteksi domain (dari judul): domain ${dom.label.toUpperCase()}${dom.hits.length ? ` (kata kunci: ${dom.hits.join(', ')})` : ''}.`);
  L.push(`Setting yang disarankan: ${dom.setting}. Benda yang cocok: ${dom.objects}. Ambil adegan, benda dan contoh dari dunia ini.`);
  if (!dom.economy) L.push(`Aturan keras: ${D.BAN_RULE} Domain judul ini bukan EKONOMI.`);
  L.push('');
  L.push('Tahap 2, tulis topiknya.');
  L.push(`Tulis TEPAT 3 opsi brief topik yang berbeda sudut pandangnya. Setiap opsi 3 sampai 5 kalimat padat dan WAJIB memuat isi wajib ${G.labelOf(g)}:`);
  const parts = [...G.topicRubric(g, style, dom),
    `benda dan aksi konkret yang harus terlihat (${G.objectRule(style, dom)});`,
    `nada santai, bahasa lisan kayak ngobrol sama teman ("nggak", "bakal", "aja"; tanpa kata gaul berawalan "ng-" lain seperti "ngopi"), dan isi yang cukup padat untuk ${dur} detik, tidak lebih.`];
  parts.forEach((p, i) => L.push(`${i + 1}) ${p}`));
  for (const b of G.TOPIC_BANS) L.push(b);
  L.push('');
  L.push('Format jawaban: hanya tiga baris bernomor, tanpa pengantar, tanpa penutup, tanpa judul, tanpa markdown:');
  L.push('1. <opsi pertama>');
  L.push('2. <opsi kedua>');
  L.push('3. <opsi ketiga>');
  return L.join('\n');
}

// the CLI arguments: one answer, no tools, no MCP, no saved session
function topicArgs() {
  return ['-p', '--model', MODEL, '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence'];
}

const MAX_OPT = 1200, MAX_WHATIF = 2800;                             // a what-if option holds the seven steps: longer
// tidy one option: no markdown, no "Opsi 1:" label, one paragraph
function clean(s, max = MAX_OPT) {
  return String(s)
    .replace(/```[a-z]*|```/gi, ' ')
    .replace(/\*\*|__|(^|\s)[*_](?=\S)|(?<=\S)[*_](?=\s|$)/g, '$1')
    .replace(/^\s*(?:opsi|pilihan|option|topik)\s*\d*\s*[:.\-–—)]\s*/i, '')
    .replace(/^\s*[-–—:]\s*/, '')
    .replace(/\s+/g, ' ').trim().slice(0, max).trim();
}
// "1. …", "1) …", "**1.** …", "### Opsi 1", "Opsi 2: …", "Pilihan 3 —" at the start of a line opens an option
const HEAD = /^\s*(?:#{1,6}\s*)?(?:[*_]{1,2})?\s*(?:(?:opsi|pilihan|option|topik)\s*)?([1-9])\s*(?:[*_]{1,2})?\s*(?:[.):\-–—]|(?=\s*$))(?:[*_]{1,2})?\s*(.*)$/i;
// the model's text → { ok, options: [≤ 3 strings], count, error }. ok only when there are three usable options.
function parseTopics(text, max = MAX_OPT) {
  const src = String(text || '').replace(/\r/g, '').replace(/^\s*```[a-z]*\s*$/gim, '');
  const opts = []; let cur = null, seen = 0, indent0 = 0;
  for (const raw of src.split('\n')) {
    const m = raw.match(HEAD), indent = raw.match(/^\s*/)[0].length;
    if (m && Number(m[1]) === seen + 1 && (seen === 0 || indent <= indent0)) {   // an indented "2." inside option 1 is a sub-point
      if (seen === 0) indent0 = indent;
      seen++; cur = [m[2]]; opts.push(cur); continue;
    }
    if (cur) {
      if (!raw.trim() && cur.length && cur[cur.length - 1] === '') continue;
      cur.push(raw.trim());
    }
  }
  let list = opts.map(o => clean(o.join(' '), max)).filter(o => o.length >= 20);
  if (list.length < 2) {                                              // no numbering: paragraphs separated by blank lines
    const paras = src.split(/\n\s*\n/).map(p => clean(p, max)).filter(o => o.length >= 40 && !/:$/.test(o));
    if (paras.length > list.length) list = paras;
  }
  const count = list.length;
  const options = list.slice(0, 3);
  if (count === 0) return { ok: false, options, count, error: 'Jawaban model tidak berisi opsi topik yang bisa dibaca.' };
  if (count < 3) return { ok: false, options, count, error: `Model hanya memberi ${count} opsi (diminta 3).` };
  return { ok: true, options, count, error: null };
}

// the CLI's --output-format json → its text, or an error message (never the raw output)
function resultText(stdout) {
  const s = String(stdout || '').trim();
  let j = null; try { j = JSON.parse(s.split('\n').filter(Boolean).pop()); } catch { /* not JSON */ }
  if (!j || typeof j !== 'object') return { text: null, error: 'Keluaran CLI tidak terbaca.' };
  if (j.is_error) return { text: null, error: /hit your [^\n]*limit/i.test(j.result || '') ? 'Kuota Pro habis: ' + String(j.result).match(/hit your [^\n]*limit[^\n]*/i)[0] : 'CLI melaporkan galat.' };
  return { text: String(j.result || ''), error: null, ms: j.duration_ms || null };
}

// run the CLI once: resolves { ok, options, count, error, seconds }. cwd: an empty folder, so no project CLAUDE.md is loaded.
function run(cli, input, { cwd, timeoutS = TIMEOUT_S, base = process.env, max = MAX_OPT } = {}) {
  return new Promise(resolve => {
    const started = Date.now(), secs = () => Math.round((Date.now() - started) / 100) / 10;
    fs.mkdirSync(cwd, { recursive: true });
    const [cmd, pre, extra] = command(cli);
    let p; try { p = spawn(cmd, [...pre, ...topicArgs()], { cwd, env: agentEnv(base, extra), windowsHide: true }); }
    catch (err) { return resolve({ ok: false, options: [], count: 0, error: 'CLI tidak bisa dijalankan.', seconds: secs() }); }
    let out = '', done = false;
    const finish = r => { if (done) return; done = true; clearTimeout(timer); resolve({ ...r, seconds: secs() }); };
    const timer = setTimeout(() => {
      if (process.platform === 'win32') spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { windowsHide: true }); else p.kill('SIGTERM');
      finish({ ok: false, options: [], count: 0, error: `Batas waktu ${timeoutS} dtk tercapai.` });
    }, timeoutS * 1000);
    p.stdout.on('data', d => { out += d.toString('utf8'); });
    p.stderr.on('data', () => {});                                    // never shown: may echo the prompt or environment details
    p.on('error', () => finish({ ok: false, options: [], count: 0, error: 'CLI tidak bisa dijalankan.' }));
    p.stdin.on('error', () => {}); p.stdin.end(input);
    p.on('close', code => {
      const r = resultText(out);
      if (r.error) return finish({ ok: false, options: [], count: 0, error: code ? `${r.error} (exit ${code})` : r.error });
      finish(parseTopics(r.text, max));
    });
  });
}

// "Buatkan 3 topik" with the domain rule enforced: one call; when an option uses a banned word (warung, petani, karung, papan
// harga, dolar) outside the economy, one more call with a correction; whatever still breaks the ban is dropped. Resolves the
// run() result plus { domain: { id, label, hits }, retried, dropped: [the words of each dropped option] }.
// Bagaimana Jika goes through suggestWhatIf (the seven-step formula, checked option by option).
async function suggest(cli, { title, dur, style, genre, scenario }, opts = {}) {
  const g = G.isGenre(genre) ? genre : G.defaultGenre(style), dom = topicDomain(title, g);
  const info = { domain: { id: dom.id, label: dom.label, hits: dom.hits }, retried: false, dropped: [] };
  if (g === G.WHATIF) return suggestWhatIf(cli, { title, dur, style, scenario, dom }, opts, info);
  const prompt = topicPrompt({ title, dur, style, genre: g });
  let r = await run(cli, prompt, opts), secs = r.seconds || 0;
  let bad = r.options && r.options.length ? D.checkOptions(r.options, dom, title) : [];
  if (bad.length) {
    const words = [...new Set(bad.flatMap(b => b.words))];
    const again = `${prompt}\n\nKoreksi: jawaban sebelumnya memakai kata terlarang untuk domain ${dom.label.toUpperCase()} (${words.join(', ')}) di opsi ${bad.map(b => b.i).join(', ')}. Tulis ulang KETIGA opsi tanpa kata itu, dengan latar ${dom.setting}.`;
    const r2 = await run(cli, again, opts); secs += r2.seconds || 0; info.retried = true;
    if (r2.options && r2.options.length) { r = r2; bad = D.checkOptions(r.options, dom, title); }
  }
  if (!bad.length) return { ...r, ...info, seconds: Math.round(secs * 10) / 10 };
  const keep = r.options.filter((_, i) => !bad.some(b => b.i === i + 1));
  info.dropped = bad.map(b => b.words);
  return { ...r, ...info, ok: false, options: keep, count: keep.length, seconds: Math.round(secs * 10) / 10,
    error: `${bad.length} opsi dibuang: memakai ${[...new Set(bad.flatMap(b => b.words))].join(', ')}, padahal domain judulnya ${dom.label}. Coba lagi.` };
}

// "Buatkan 3 topik" for Bagaimana Jika: every option is checked against the formula (validateOption) before the owner sees it.
// One call; the options that break a rule go back once with what each one broke (the one retry); when three still do not pass,
// those are dropped (but for one whose only fault is its joke: that one is shown, with a warning) and one more call writes new ones, with other objects. At most three calls; whatever passes is shown, in the
// formula's layout (one step per line). Variation: the studio picks every option's transitions (pickTransitions); an option whose
// skenario, eskalasi or twist transition is the one the script before it had (the last option shown this session, opts.recent, or
// an option of this batch already accepted), or that uses the golden three together, goes back with the rest, with other
// transitions, and is dropped when it still repeats. Resolves { ok, options, count, error, seconds, domain, kind, calls, retried,
// dropped: [the problems of each rejected option], transitions: [the { skenario, eskalasi, twist } of each option shown],
// durations: [the seconds of each option shown, from short to long], warnings: ['' or what its joke lacks], hooks: ['discovery' |
// 'direct'], jokes: [its humour sentence] }. dur: the wizard's field, the lower limit (durRange).
// opts.recent: the transitions of the options shown before in this session (main.cjs keeps them), oldest first; opts.rng: tests.
async function suggestWhatIf(cli, { title, dur, style, scenario, dom }, opts, info) {
  const kind = G.isScenario(scenario) ? scenario : G.scenarioFor(title);
  const examples = opts.examplesFile ? userExamples(opts.examplesFile) : [];
  const recent = Array.isArray(opts.recent) ? opts.recent : [], rng = opts.rng || Math.random, last = recent.slice(-1);
  const range = durRange(dur);
  if (!range) return { ok: false, options: [], durations: [], count: 0, ...info, kind, calls: 0, transitions: [], seconds: 0,
    error: `Durasi ${dur} dtk terlalu panjang sebagai batas bawah: durasi tiap opsi harus di antara batas bawah dan ${B.MAX_DUR} dtk. Pilih 90 dtk atau kurang.` };
  // the durations the next call writes for: what the accepted options leave (the spare places repeat them)
  const durs = () => completeDurations(pool.map(p => p.durasi), range, rng);
  const prompt = turns => whatifPrompt({ title, dur, durs: durs(), style, scenario: kind, examples, turns, hooks: H.pickHooks(rng, pool.map(p => p.opener)) });
  const ro = { ...opts, max: MAX_WHATIF, timeoutS: Math.max(opts.timeoutS || TIMEOUT_S, WHATIF_TIMEOUT_S) };
  const pool = [], spare = [], dropped = []; let secs = 0, calls = 0;
  const call = async p => { const r = await run(cli, p, ro); secs += r.seconds || 0; calls++; return r; };
  const take = r => (r.options || []).map((o, i) => {
    if (pool.length >= 3) return null;
    const ctx = { title, dom, kind, taken: pool.map(p => p.head), borrowed: examplesFor(title).flatMap(e => e.borrow), range };
    const check = durasi => { const v = validateOption(o, { ...ctx, durasi }), P = [...v.problems, ...G.variationProblems(v.turns, [...last, ...pool.map(p => p.turns)])];
      if (v.durasi >= range.min && v.durasi <= range.max && !completeDurations([...pool.map(p => p.durasi), v.durasi], range))
        P.push(`durasi ${v.durasi} dtk terlalu dekat dengan opsi lain (${pool.map(p => p.durasi).join(', ')} dtk): ketiganya harus berbeda paling sedikit ${GAP} dtk dan menyebar`);
      return { v, P }; };
    let { v, P } = check(null);
    if (P.length) {                                                   // the script is good but not as long as it says: its length sets its duration
      const own = check(durFor(v.steps)); if (!own.P.length) ({ v, P } = own);
    }
    if (!P.length && pool.filter(p => p.opener === v.opener).length >= 2) P.push(`Hook monoton: dua opsi lain juga dibuka seperti "${v.steps.hook.split(' ').slice(0, 3).join(' ')} …": pakai pembuka lain`);
    const got = { text: formatOption(v), head: v.head, objek: v.objek, turns: v.turns, durasi: v.durasi, chars: v.chars, opener: v.opener, hook: v.hook, joke: v.joke, warn: v.warnings };
    if (!P.length && v.warnings.length) { spare.push(got); return { i: i + 1, problems: v.warnings }; }   // good but for its joke: asked for once more, else shown with the warning
    if (!P.length) { pool.push(got); return null; }
    dropped.push(P); return { i: i + 1, problems: P };
  }).filter(Boolean);
  const used = () => pool.length ? ` Benda yang sudah dipakai opsi yang lolos: ${pool.map(p => `"${p.objek}"`).join(', ')}; pakai benda lain.` : '';
  const fresh = () => G.pickTransitions(3, { recent, avoid: pool.map(p => p.turns), rng });   // other transitions for the next call
  // the options that are good but for their joke fill the places left
  const settle = () => { for (const s of spare) if (pool.length < 3 && !pool.some(p => p.head === s.head) && completeDurations([...pool.map(p => p.durasi), s.durasi], range)
    && pool.filter(p => p.opener === s.opener).length < 2 && !G.variationProblems(s.turns, pool.map(p => p.turns)).length) pool.push(s); };
  const done = (extra = {}) => {
    settle();
    pool.sort((a, b) => a.durasi - b.durasi);                         // shown from short to long
    const options = pool.map(p => p.text), n = options.length, ok = n === 3;
    return { ok, options, count: n, ...info, kind, calls, retried: calls > 1, dropped, transitions: pool.map(p => p.turns), durations: pool.map(p => p.durasi), warnings: pool.map(p => p.warn.join('; ')), hooks: pool.map(p => p.hook), jokes: pool.map(p => p.joke), chars: pool.map(p => p.chars), seconds: Math.round(secs * 10) / 10,
      error: ok ? null : n ? `Hanya ${n} opsi yang lolos rumus 7 langkah setelah ${calls} percobaan. Klik Coba lagi untuk opsi lain.` : `Belum ada opsi yang lolos rumus 7 langkah setelah ${calls} percobaan. Coba lagi.`, ...extra };
  };
  const r1 = await call(prompt(G.pickTransitions(3, { recent, rng })));
  if (!r1.options || !r1.options.length) return done({ error: r1.error });   // the CLI failed (error, timeout, quota): say so
  const bad = take(r1);
  if (pool.length < 3) {                                              // the one retry, with what each option broke
    const fix = bad.map(b => `- opsi ${b.i}: ${b.problems.join('; ')}`).join('\n');
    await call(`${prompt(fresh())}\n\nKoreksi: jawaban sebelumnya tidak mengikuti rumus 7 langkah.\n${fix}\n${used()}\nTulis 3 opsi yang memenuhi rumus, dengan label persis, dan hook, transisi serta durasi yang ditetapkan di atas.`).then(take);
    settle();
  }
  if (pool.length < 3)                                                // still short: those are dropped; new ones, other objects
    await call(`${prompt(fresh())}\n\nTulis 3 opsi BARU, dengan benda dan sudut pandang yang berbeda, tepat mengikuti rumus 7 langkah, transisi dan durasi yang ditetapkan di atas.${used()}`).then(take);
  return done();
}

// the transition lists, for the brief and the tests (their one source is genre.cjs)
const { TRANSISI_SKENARIO, TRANSISI_ESKALASI, TRANSISI_TWIST } = G;
module.exports = { TRANSISI_SKENARIO, TRANSISI_ESKALASI, TRANSISI_TWIST, turnsOf, transitionLines,
  topicPrompt, whatifPrompt, topicDomain, topicArgs, parseTopics, parseSteps, validateOption, formatOption, userExamples, addUserExample,
  resultText, run, suggest, clean, FORMULA, HOOK_BY_KIND, EXAMPLES, CHAT, durRange, third, completeDurations, charsOf, charsFor, durFor, durationLine, chatProblems, EXAMPLE_NOTE, examplesFor, SCIENCE_ONLY, MODEL, TIMEOUT_S, WHATIF_TIMEOUT_S, MAX_WHATIF };
