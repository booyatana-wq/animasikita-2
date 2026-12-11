// "Tujuan konten" (the film's genre): the four purposes the wizard offers, the default per style, and the two rubrics that follow
// from it: what a topic option must contain (Bahasa Indonesia, for the "Buatkan 3 topik" prompt) and what the film agent's script
// must contain (English, for the brief). The rubrics add to the existing checks (coverage, readcheck, ASR); they replace none. Pure.

const GY = require('./gaya.cjs');

const GENRES = [
  { id: 'marketing', label: 'Marketing & Promosi' },
  { id: 'edukasi', label: 'Edukasi & Fakta' },
  { id: 'cerita', label: 'Storytelling & Hiburan' },
  { id: 'bagaimana-jika', label: 'Bagaimana Jika' },
];
const WHATIF = 'bagaimana-jika';
const IDS = GENRES.map(g => g.id);
const isGenre = g => IDS.includes(g);
const labelOf = id => (GENRES.find(g => g.id === id) || {}).label || id;
// a title asked as a what-if ("Bagaimana jika …", "Apa jadinya kalau …", "Bayangkan …"): the wizard offers the Bagaimana Jika genre
const WHATIF_TITLE = /^\s*(?:(?:bagaimana|gimana|apa jadinya|apa yang terjadi)\s+(?:jika|kalau|bila|seandainya)|bayangkan|seandainya|andaikan|andai)\b/i;
const looksWhatIf = title => WHATIF_TITLE.test(String(title || ''));

// Bagaimana Jika: the kind of scenario. The hook's signature stays ("Bagaimana jika …?"); its framing follows the kind. Per kind:
// title: words in a title that suggest it (the wizard's suggestion; tried in SUGGEST order, else KEJUTAN); marks: framing phrases
// the hook must use one of (lower case, words as the lint's norm() writes them: "tiba-tiba" is "tiba tiba"); for KEMAMPUAN a personal
// word (kamu, kita …) and an ability word (bisa, mampu …) both; jump: whether a jump in time ("besok pagi", "tiba-tiba") is allowed;
// onset: a time phrase right after "mulai" ("mulai detik ini kamu bisa …") is when the ability starts, not a jump in the world's time.
const TIME_JUMP = ['besok pagi', 'besok', 'tiba tiba', 'mendadak', 'suatu pagi', 'suatu hari', 'pagi ini', 'malam ini', 'minggu depan', 'bulan depan', 'tahun depan',
  'mulai hari ini', 'mulai besok', 'dalam semalam', 'semalam', 'sekarang juga', 'detik ini'];
const SCENARIOS = [
  { id: 'KEJUTAN', label: 'Kejutan', hint: 'perubahan mendadak di dunia sekarang; boleh lompat waktu ("besok pagi", "tiba-tiba")', jump: true,
    title: /(?:menjadi|jadi|naik|turun|tiba-tiba|besok|mendadak|berubah|diganti|dilarang|gratis|wajib)/i,
    marks: [...TIME_JUMP, 'jadi', 'jadinya', 'menjadi', 'berubah', 'naik', 'turun', 'tembus', 'menginjak', 'menyentuh', 'melonjak', 'anjlok', 'diganti', 'dilarang', 'gratis', 'wajib'] },
  { id: 'KEMAMPUAN', label: 'Kemampuan', hint: 'kamu (atau kita) bisa sesuatu yang mustahil; framing personal, tanpa lompat waktu ("mulai detik ini" boleh: awal kemampuan)', jump: false, onset: true,
    title: /\b(?:bisa|mampu|dapat|punya kekuatan|kekuatan super|tidak perlu|tak perlu)\b/i,
    personal: ['kamu', 'kita', 'aku', 'kalian', 'anda', 'kau'], marks: ['bisa', 'mampu', 'dapat', 'punya', 'tidak perlu', 'tak perlu'] },
  { id: 'SEJARAH_ALTERNATIF', label: 'Sejarah alternatif', hint: 'masa lalu yang berbeda (kontrafaktual); dilarang frasa lompat waktu', jump: false,
    title: /(?:masih hidup|masih ada|tidak pernah|tak pernah|tidak punah|belum punah|dulu|zaman|sejarah|tidak jadi|batal|menang|kalah|dijajah|abad|meleset|tidak meletus|tidak tenggelam|ditemukan|\b1\d{3}\b)/i,
    marks: ['tidak pernah', 'tak pernah', 'masih hidup', 'masih ada', 'tidak punah', 'belum punah', 'dulu', 'zaman', 'abad', 'sejarah', 'tahun lalu', 'juta tahun', 'ribu tahun',
      'tidak jadi', 'batal', 'meleset', 'menang', 'kalah', 'tidak dijajah', 'ditemukan', 'tidak meletus', 'tidak tenggelam'], year: true },
  { id: 'SKALA', label: 'Skala', hint: 'perbandingan ukuran ("sebesar …", "seribu kali lebih …")', jump: false,
    title: /(?:sebesar|sekecil|seukuran|setinggi|sepanjang|seberat|selebar|seluas|raksasa|kali lipat|kali lebih|menyusut|membesar|mengecil)/i,
    marks: ['sebesar', 'sekecil', 'seukuran', 'setinggi', 'sependek', 'sepanjang', 'seberat', 'seringan', 'selebar', 'seluas', 'raksasa', 'mini', 'kali lipat', 'kali lebih', 'menyusut', 'membesar', 'mengecil'] },
  { id: 'HILANG_ADA', label: 'Hilang / ada', hint: 'sesuatu lenyap (atau muncul) dari dunia: disappearance; boleh lompat waktu ("besok pagi kamu bangun, dan …")', jump: true,
    title: /(?:tidak ada|tak ada|hilang|lenyap|menghilang|berhenti|\bmati\b|\bpadam\b|mengering|tanpa|habis|dihapus|tidak minum|tidak makan|tidak tidur|hanya ada|cuma ada|tinggal|satu-satunya)/i,
    marks: ['tidak ada', 'tak ada', 'hilang', 'lenyap', 'menghilang', 'berhenti', 'mati', 'padam', 'mengering', 'kering', 'tanpa', 'habis', 'dihapus', 'sirna', 'tidak minum', 'tidak makan', 'tidak tidur', 'hanya ada', 'cuma ada', 'tinggal', 'tersisa', 'satu satunya'] },
];
// spoken Indonesian: every phrase with "tidak" also counts with "nggak" ("tidak ada" / "nggak ada")
for (const x of SCENARIOS) x.marks = [...x.marks, ...x.marks.filter(m => /\btidak\b/.test(m)).map(m => m.replace(/\btidak\b/g, 'nggak'))];
const formal = t => String(t || '').replace(/\b(?:nggak|ngga|enggak|gak)\b/gi, 'tidak');
const SCENARIO_IDS = SCENARIOS.map(x => x.id);
const SUGGEST = ['SEJARAH_ALTERNATIF', 'HILANG_ADA', 'SKALA', 'KEMAMPUAN', 'KEJUTAN'];   // the most specific first
const isScenario = id => SCENARIO_IDS.includes(id);
const scenarioOf = id => SCENARIOS.find(x => x.id === id) || null;
// the kind a title suggests (the wizard's default); KEJUTAN when nothing more specific shows
function scenarioFor(title) {
  const t = formal(title);
  return SUGGEST.find(id => scenarioOf(id).title.test(t)) || 'KEJUTAN';
}
// words common to any hook: never "khas" enough to call two hooks the same (the lint's "hook monoton")
const GENERIC = ['jadi', 'menjadi', 'bisa', 'dapat', 'punya', 'naik', 'turun', 'mati', 'tanpa', 'dulu', 'besok', 'jadinya', 'tembus', 'menginjak', 'menyentuh', 'melonjak', 'anjlok'];
// what renderers and the lint need (regular expressions as their source text)
const scenarioList = () => SCENARIOS.map(x => ({ id: x.id, label: x.label, hint: x.hint, title: x.title.source }));
// Bagaimana Jika: every film ends with a spoken call to follow (the wizard's CTA field may replace it)
const WHATIF_CTA = 'Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe.';

// —— Bagaimana Jika: varied transitions, so the narration never sounds like a template ——
// The skenario, eskalasi and twist steps each open with ONE transition of their list (the first of each is the golden scripts'
// own). The studio picks them at random (pickTransitions), a different one for every option and every film; "Beberapa jam/hari
// kemudian" takes any unit of time ("Beberapa minggu kemudian"). One source for topics.cjs, brief.cjs, beats.cjs and the lint.
// They are spoken the way one talks to a friend (gaya.cjs). LAMA: how each was written before that, still recognised in an older
// topic; "Awalnya kamu mungkin" is banned in a new script (gaya.cjs KAKU).
const TRANSISI_SKENARIO = ['Awalnya sih kamu santai aja', 'Hari pertama, semuanya masih biasa aja', 'Kamu pikir ini cuma hal kecil',
  'Beberapa jam kemudian, kamu baru sadar ada yang beda', 'Kamu coba jalanin aja kayak biasa'];
const TRANSISI_ESKALASI = ['Tapi tunggu dulu', 'Beberapa hari kemudian', 'Nah, di sinilah masalahnya mulai kelihatan', 'Tapi ada yang nggak kamu duga',
  'Makin lama'];
const TRANSISI_TWIST = ['Tapi anehnya', 'Yang nggak disangka', 'Di sisi lain', 'Eh, ternyata ada yang malah untung', 'Ironisnya'];
const LAMA = {
  skenario: ['Awalnya kamu mungkin', 'Di hari pertama, semuanya terasa biasa saja', '', 'Beberapa jam kemudian, kamu sadar ada yang berbeda', 'Kamu coba jalani seperti biasa'],
  eskalasi: ['', '', 'Dan di sinilah masalahnya mulai terlihat', 'Tapi ada hal yang tidak kamu duga', 'Seiring waktu berjalan'],
  twist: ['', 'Yang tidak terduga', '', 'Ternyata ada yang justru diuntungkan', ''],
};
const TRANSISI = { skenario: TRANSISI_SKENARIO, eskalasi: TRANSISI_ESKALASI, twist: TRANSISI_TWIST };
const TRANSISI_STEPS = ['skenario', 'eskalasi', 'twist'];
const TRANSISI_LABEL = { skenario: 'Skenario', eskalasi: 'Eskalasi', twist: 'Twist' };
const TRANSISI_NOTE = 'Naskah emas menggunakan satu variasi, tapi Anda WAJIB menggunakan variasi berbeda untuk setiap film baru. Jangan meniru naskah emas kata per kata.';
const tnorm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[“”"'‘’«»]/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
const TIME_UNIT = '(?:detik|menit|jam|hari|minggu|pekan|bulan|tahun|dekade|abad)';
const tsrc = t => tnorm(t).replace(/^beberapa (?:jam|hari) kemudian/, `beberapa ${TIME_UNIT} kemudian`);
const TRANSISI_RE = Object.fromEntries(TRANSISI_STEPS.map(s => [s, TRANSISI[s].map((t, i) =>
  new RegExp(`^(?:nah )?(?:${[t, LAMA[s][i]].filter(Boolean).map(tsrc).join('|').replace(/(^|\|)nah /g, '$1')})(?: |$)`))]));
// the transition a step's text opens with: its index in the step's list, or -1
const transitionOf = (step, text) => (TRANSISI_RE[step] || []).findIndex(re => re.test(tnorm(text)));
// the transition a sentence of any step opens with, as "step:index" (the longest when two fit), or ''
function transitionKey(sentence) {
  const s = tnorm(sentence); let best = '', len = 0;
  for (const st of TRANSISI_STEPS) TRANSISI_RE[st].forEach((re, i) => { const m = s.match(re); if (m && m[0].length > len) { best = `${st}:${i}`; len = m[0].length; } });
  return best;
}
const transitionText = x => Object.fromEntries(TRANSISI_STEPS.map(s => [s, TRANSISI[s][x[s]]]));
const firstWord = t => tnorm(t).split(' ')[0];
// a random number generator from a string (the same film always gets the same pick)
function seededRng(seed) {
  let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6D2B79F5) | 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// n combinations { skenario, eskalasi, twist } (indices into the lists), at random. Within the n, every step takes n different
// transitions, none the one the step had in the script before (recent: the combinations already used this session, oldest first)
// or in `avoid` (scripts of this batch already accepted); the least used of the session come first, a combination already shown
// whole only when nothing else is left; never the golden three
// together; no two steps in a row opening with the same word ("Tapi tunggu dulu" then "Tapi anehnya") when there is a choice.
function pickTransitions(n = 1, { recent = [], avoid = [], rng = Math.random } = {}) {
  const S = TRANSISI_STEPS, all = [];
  for (let a = 0; a < TRANSISI_SKENARIO.length; a++) for (let b = 0; b < TRANSISI_ESKALASI.length; b++) for (let c = 0; c < TRANSISI_TWIST.length; c++)
    all.push({ skenario: a, eskalasi: b, twist: c });
  const golden = x => S.every(s => x[s] === 0);
  const smooth = x => S.every((s, i) => !i || firstWord(TRANSISI[S[i - 1]][x[S[i - 1]]]) !== firstWord(TRANSISI[s][x[s]]));
  const use = {}; recent.forEach((r, k) => S.forEach(s => { use[s + r[s]] = (use[s + r[s]] || 0) + 1 + (k + 1) / recent.length; }));
  const last = recent.length ? [recent[recent.length - 1]] : [], out = [];
  for (let k = 0; k < n; k++) {
    const taken = [...last, ...avoid, ...out], free = x => S.every(s => !taken.some(o => o && o[s] === x[s]));
    const ok = [all.filter(x => free(x) && !golden(x) && smooth(x)), all.filter(x => free(x) && !golden(x))].find(l => l.length);
    if (!ok) break;
    const seen = x => recent.some(r => r && S.every(s => r[s] === x[s]));      // the whole combination already shown: last resort
    const scored = ok.map(x => [S.reduce((a, s) => a + (use[s + x[s]] || 0), 0) + (seen(x) ? 100 : 0) + rng(), x]).sort((p, q) => p[0] - q[0]);
    out.push(scored[0][1]);
  }
  return out;
}
// what breaks the variation rule, in Bahasa Indonesia: the golden three together, or a step with the same transition as a script
// before it (before: the combinations that count: the last script shown this session, and this batch's accepted options)
function variationProblems(x, before = []) {
  const P = [];
  if (TRANSISI_STEPS.every(s => x[s] === 0)) P.push(`ketiga transisi bawaan dipakai bersamaan ("${TRANSISI_SKENARIO[0]}" + "${TRANSISI_ESKALASI[0]}" + "${TRANSISI_TWIST[0]}"): terdengar seperti templat`);
  for (const s of TRANSISI_STEPS) if (x[s] >= 0 && before.some(b => b && b[s] === x[s])) P.push(`${TRANSISI_LABEL[s]} memakai transisi yang sama dengan naskah sebelumnya ("${TRANSISI[s][x[s]]}"): pilih transisi lain`);
  return P;
}
const quoted = l => l.map(t => `"${t}"`).join(' | ');

// the default for a style: the two personal styles by name, then what a style's own metadata says it is for, else education
const BY_STYLE = { 'kafekita-flat': 'marketing', 'doodle-cerita': 'edukasi' };
function defaultGenre(style) {
  const slug = typeof style === 'string' ? style : style && style.slug;
  if (BY_STYLE[slug]) return BY_STYLE[slug];
  const uses = (style && style.defaultFor) || [];
  if (uses.some(u => /marketing|promo|product/i.test(u))) return 'marketing';
  if (uses.some(u => /story|entertain|hiburan|cerita/i.test(u))) return 'cerita';
  return 'edukasi';
}
// the genre to show for a style: the owner's last choice for that style (settings.genreByStyle), else the style's default
const genreFor = (style, byStyle = {}) => {
  const slug = typeof style === 'string' ? style : style && style.slug;
  return isGenre(byStyle && byStyle[slug]) ? byStyle[slug] : defaultGenre(style);
};

// —— topic options (the "Buatkan 3 topik" prompt), Bahasa Indonesia ——
// each genre's required parts, in order; {OBJ} is replaced by the style's concrete-object rule
const TOPIC_PARTS = {
  marketing: [
    'masalah nyata yang dialami calon pembeli (situasi sehari-hari, bukan klaim umum);',
    'solusi: produknya, dengan NAMA PRODUK yang wajib disebut (ambil dari judul; bila judul tidak menyebut nama, tulis "[nama produk]" dan jangan mengarang merek);',
    '2 fitur atau bukti konkret (angka, fitur, testimoni, harga) yang masing-masing terlihat sebagai {OBJ};',
    'CTA persis: kalimat ajakan yang akan diucapkan, di antara tanda kutip (mis. "Pesan lewat QR di meja sekarang!");',
  ],
  edukasi: [
    'hook di 3 detik pertama: satu fakta mengejutkan atau satu pertanyaan, ditulis persis seperti yang akan diucapkan;',
    '2 sampai 3 fakta terverifikasi, masing-masing dengan angka DAN sumber kredibel (lembaga resmi, jurnal, data pemerintah); jangan mengarang angka atau sumber, tulis "perlu dicek" bila ragu;',
    'mekanisme sebab-akibat yang dijelaskan lewat analogi benda: {OBJ};',
    'satu takeaway yang mudah diingat, satu kalimat pendek;',
    'penutup yang mengikat fakta-fakta tadi menjadi satu kesimpulan, BUKAN basa-basi seperti "semoga bermanfaat";',
  ],
  cerita: [
    'tokoh (nama dan satu sifat) dan tujuannya;',
    'konflik atau rintangan yang menghalangi tujuan itu;',
    'twist atau resolusi yang tidak tertebak dari awal;',
    'alur emosi naik-turun (mis. senang → cemas → lega), ditandai per bagian;',
    'pesan tersirat (ditunjukkan lewat kejadian, tidak dikhotbahkan);',
    'penutup yang memuaskan, dengan momen yang terlihat sebagai {OBJ};',
  ],
  // Bagaimana Jika has no list here: its options follow the owner's seven-step formula, fixed in topics.cjs (FORMULA) and checked there
};
// the style's rule for concrete objects (anti-abstract): where things happen and what they are made of. domain (domain.cjs
// detectDomain): outside the economy, Doodle Cerita's examples come from the title's own world, never the village shop
function objectRule(style, domain) {
  const slug = style && style.slug, econ = !domain || domain.economy;
  if (slug === 'kafekita-flat') return 'benda nyata atau aksi tangan di meja (aturan anti-abstrak KafeKita Flat, mis. timbangan, label, toples, layar ponsel; bukan teks atau daftar melayang)';
  if (slug === 'doodle-cerita') return econ ? 'benda nyata atau aksi tokoh di desa (aturan anti-abstrak Doodle Cerita, mis. papan harga, karung, uang, gudang, warung; bukan teks atau diagram melayang)'
    : `benda nyata atau aksi tokoh di dunia judul ini (aturan anti-abstrak Doodle Cerita, mis. ${domain.objects}; bukan teks atau diagram melayang)`;
  return `benda nyata atau aksi yang terlihat di layar (aturan anti-abstrak${econ ? '' : `, mis. ${domain.objects}`}: bukan konsep abstrak atau daftar teks melayang)`;
}
function topicRubric(genre, style, domain) {
  const g = isGenre(genre) ? genre : defaultGenre(style), obj = objectRule(style, domain);
  return (TOPIC_PARTS[g] || []).map(p => p.replace('{OBJ}', obj));
}
const TOPIC_BANS = [
  'Larangan: kalimat pengisi tanpa informasi (mis. "di era modern ini", "tahukah kamu", "semoga bermanfaat", "yuk simak").',
  'Setiap opsi tetap memuat benda dan aksi konkret yang terlihat di layar (anti-abstrak).',
];

// —— the film agent's script rubric (the brief), English ——
const SCRIPT_RUBRIC = {
  marketing: [
    'A real problem the buyer has, shown as a situation (not a slogan).',
    'The product as the solution, named on screen and in the voice (the exact product name from the topic; never invent a brand).',
    'Two concrete features or proofs (a number, a feature, a price, a testimonial), each one an object or an action on screen.',
    'The exact CTA from the topic, spoken and shown at the end.',
  ],
  edukasi: [
    'Hook in the first 3 s: a surprising fact or a question, spoken in the first line.',
    '2–3 verified facts, each with a number and a credible source (an official body, a journal, government data); every one goes in FACTS.md with its source.',
    'The cause-and-effect mechanism explained through an object analogy (things that move, fill, break, flip), not a diagram.',
    'One memorable takeaway, one short sentence.',
    'A closing line that ties the facts together into the conclusion; never filler such as "semoga bermanfaat".',
  ],
  cerita: [
    'A character (name, one trait) with a goal, introduced in the first 3 s.',
    'A conflict or obstacle in the way of that goal.',
    'A twist or a resolution the audience does not see coming.',
    'Emotion that rises and falls (e.g. glad → worried → relieved), marked per beat.',
    'An implied message, shown by what happens, never preached.',
    'A satisfying ending, landing on a visible moment.',
  ],
  'bagaimana-jika': [
    'Point of view: the narrator invites the viewer in as the protagonist ("kamu"), never tells about a third person. Say "kamu" in at least two lines. No named third character ("Bu Tuti", "Pak Darto" or any other name) unless the wizard gave one (beats.json "character"); then that name is said or shown in at least one line and stays the same person all film long.',
    'Tone: a chat with a friend (the narration style in the brief), relaxed, dramatic, a little imaginative: at least one sensory moment ("kamu lihat", "kamu dengar", "kamu (mulai) merasakan", "kamu cek", "kamu buka", "kamu pegang") and one dramatic turn (the transitions below are the turns).',
    'Hook (0–5 s, about 75 characters): an invitation to imagine in the first line, starting "Bayangin kamu …", "Coba bayangin …" or "Pernah bayangin gak …?" ("Bagaimana jika kamu …?" only for a discovery); not a statement and not a statistic. It is causal: the viewer discovers the premise through a channel that would really tell them, or the hook asks about it directly; never an everyday action unrelated to the premise. The framing follows the kind of scenario (beats.json "scenario", see below), in your own words.',
    `Transitions (so the narration never sounds like a template): the scenario, the escalation and the twist each open with ONE transition of their list, a different one for every film (the brief names this film's; never the first of all three lists, ${quoted([TRANSISI_SKENARIO[0], TRANSISI_ESKALASI[0], TRANSISI_TWIST[0]])}, together). Never the same transition twice in a row in one script, two lines of one beat included. Scenario: ${quoted(TRANSISI_SKENARIO)}. Escalation: ${quoted(TRANSISI_ESKALASI)} ("Beberapa hari kemudian" takes any unit of time). Twist: ${quoted(TRANSISI_TWIST)}.`,
    'Scenario (its transition, then): you (the viewer) shrug it off, feel relieved or carry on as usual, one small upside, and the thing at home from the hook again; your own home and life (not a profession such as a researcher or a doctor unless the title asks).',
    'Escalation (its transition, then): time passes ("beberapa minggu kemudian" when the transition does not say it), then three consequences, each heavier, the last one touching your own life, each a concrete object or action (for rising prices: the price-tag montage helper, makePriceMontage).',
    'Twist (its transition, then): one or two unexpected parties that gain or thrive because of the premise, told as a contrast (the split-screen helper, makeSplit), never one more fact or number.',
    'One fact and one myth: a popular belief about the topic, named as a myth ("mitosnya …", "itu mitos"), then tested or refuted right away by a true fact ("faktanya …", a number or a year), in the scenario or the escalation. Light humour: one or two asides in the scenario, escalation or twist; none in the closing.',
    'Insight: "Jadi … bukan cuma soal …", then the hidden role; one quotable sentence of at most 14 words; mark its line "quote": true.',
    'Closing (penutup): "Sekarang coba kamu lihat [the thing from the hook] …": the same thing with a new meaning, said seriously and reflectively, with no joke. Its last line asks the viewer one direct question (a "?": the first sentence of the formula\'s CTA step, beats.json "ask"), while the doodle thinks it over and no button is on screen. No spoken disclaimer and no label on screen: an illustrative number stays honest in FACTS.md (Jenis: ilustrasi).',
    'CTA (the last beat): only the call to follow ("Komen di bawah, dan jangan lupa follow."), spoken word for word as beats.json "cta" says, over the ending scene in the film\'s world: the follow button, the subscribe button, then the tap, all within this sentence, never during the question before it (the channel and the buttons are things in the world, never a flat card).',
    'Emotion that moves: curious (hook) → familiar (scenario) → worried (escalation) → surprised (twist) → understanding (insight) → quiet and reflective (closing) → inviting (CTA), as in beats.json "emo".',
    'Numbers are illustrations, not research: every illustrative number has a FACTS.md row of type "ilustrasi" (an internal record); nothing on screen labels it CONTOH. At most 2 external facts (type "fakta"), each with its source.',
  ],
};
function scriptRubric(genre) {
  const g = isGenre(genre) ? genre : 'edukasi';
  const fn = { marketing: 'problem / product / proof / cta', edukasi: 'hook / fact / mechanism / takeaway / close', cerita: 'hook / beat (setup, conflict, twist, resolution)', [WHATIF]: 'hook / skenario / eskalasi / twist / insight / penutup / cta' }[g];
  return {
    required: SCRIPT_RUBRIC[g],
    rules: [
      GY.RULE_EN,
      'Every narration line adds information or moves the story; cut any line that only fills time ("di era modern ini", "tahukah kamu", "semoga bermanfaat", "yuk simak").',
      'The hook lands in the first 3 s of the film (the first line, or a visual hook under it).',
      'Every number that is spoken or shown is recorded in FACTS.md with its source (illustrative prices are typed "ilustrasi" there; no film labels a number CONTOH on screen).',
      `Before generating any voice, write a table "Baris → fungsi" in TREATMENT.md: one row per line in lines.json with its function (${fn}) and what it adds; check it against the required parts above, fix the script, then generate the voice.`,
      'This rubric adds to the existing checks (narration coverage, readcheck, ASR); it replaces none of them.',
    ],
  };
}

module.exports = { TRANSISI_SKENARIO, TRANSISI_ESKALASI, TRANSISI_TWIST, TRANSISI, TRANSISI_STEPS, TRANSISI_LABEL, TRANSISI_NOTE, transitionOf, transitionKey,
  transitionText, pickTransitions, variationProblems, seededRng, GENRES, IDS, WHATIF, WHATIF_TITLE, WHATIF_CTA,SCENARIOS, SCENARIO_IDS, SUGGEST, TIME_JUMP, GENERIC, isScenario, scenarioOf, scenarioFor, formal, scenarioList, isGenre, labelOf, looksWhatIf, defaultGenre, genreFor, topicRubric, TOPIC_BANS, objectRule, scriptRubric, BY_STYLE };
