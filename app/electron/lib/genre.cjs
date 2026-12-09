// "Tujuan konten" (the film's genre): the four purposes the wizard offers, the default per style, and the two rubrics that follow
// from it: what a topic option must contain (Bahasa Indonesia, for the "Buatkan 3 topik" prompt) and what the film agent's script
// must contain (English, for the brief). The rubrics add to the existing checks (coverage, readcheck, ASR); they replace none. Pure.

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
    marks: [...TIME_JUMP, 'jadi', 'menjadi', 'berubah', 'naik', 'turun', 'diganti', 'dilarang', 'gratis', 'wajib'] },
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
    title: /(?:tidak ada|tak ada|hilang|lenyap|menghilang|berhenti|\bmati\b|tanpa|habis|dihapus|tidak minum|tidak makan|tidak tidur)/i,
    marks: ['tidak ada', 'tak ada', 'hilang', 'lenyap', 'menghilang', 'berhenti', 'mati', 'tanpa', 'habis', 'dihapus', 'sirna', 'tidak minum', 'tidak makan', 'tidak tidur'] },
];
const SCENARIO_IDS = SCENARIOS.map(x => x.id);
const SUGGEST = ['SEJARAH_ALTERNATIF', 'HILANG_ADA', 'SKALA', 'KEMAMPUAN', 'KEJUTAN'];   // the most specific first
const isScenario = id => SCENARIO_IDS.includes(id);
const scenarioOf = id => SCENARIOS.find(x => x.id === id) || null;
// the kind a title suggests (the wizard's default); KEJUTAN when nothing more specific shows
function scenarioFor(title) {
  const t = String(title || '');
  return SUGGEST.find(id => scenarioOf(id).title.test(t)) || 'KEJUTAN';
}
// words common to any hook: never "khas" enough to call two hooks the same (the lint's "hook monoton")
const GENERIC = ['jadi', 'menjadi', 'bisa', 'dapat', 'punya', 'naik', 'turun', 'mati', 'tanpa', 'dulu', 'besok'];
// what renderers and the lint need (regular expressions as their source text)
const scenarioList = () => SCENARIOS.map(x => ({ id: x.id, label: x.label, hint: x.hint, title: x.title.source }));
// Bagaimana Jika: every film ends with a spoken call to follow (the wizard's CTA field may replace it)
const WHATIF_CTA = 'Kalau kamu suka video seperti ini, jangan lupa follow atau subscribe.';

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
  'bagaimana-jika': [
    'hook: ajakan berimajinasi yang menjadikan penonton tokohnya, diawali "Bayangkan kamu …", "Coba bayangkan …", "Kalau kamu …" atau "Andaikan …" (atau "Bagaimana jika kamu …?"), ditulis persis seperti yang akan diucapkan (paling lama 5 detik);',
    'skenario: penonton ("kamu") adalah tokoh utamanya, di dunia sehari-harinya sendiri (rumah, halaman, jalan; bukan profesi seperti peneliti atau dokter, kecuali judulnya meminta), dengan satu objek personal yang terhubung langsung dengan topiknya (mis. toples gula bila semut hilang, payung bila hujan berhenti; jangan otomatis HP) yang nanti kembali di penutup; dibuka dengan sisi yang terasa enak atau melegakan dulu ("Awalnya kamu mungkin lega …"); tanpa tokoh ketiga bernama (mis. "Bu Tuti") kecuali diminta;',
    'eskalasi: dibuka dengan belokan ("Tapi tunggu dulu …"), lalu montage 3 dampak yang makin luas dan makin lama (mis. "beberapa minggu kemudian"), masing-masing terlihat sebagai {OBJ};',
    'twist: {TWIST}, ditulis sebagai kontras ("Tapi …"), bukan fakta tambahan;',
    'insight: satu kalimat yang bisa dikutip, paling banyak 14 kata;',
    'penutup: objek personal tadi kembali dengan arti baru, dan satu pertanyaan langsung ke penonton yang tumbuh dari ceritanya sendiri (mis. "apa hal pertama yang bakal kamu lakukan …?"; jangan satu templat yang sama untuk ketiga opsi), di penutup atau di CTA; lalu ajakan follow/subscribe (CTA) sebagai baris terakhir;',
    'nada santai, dramatis, sedikit imajinatif (sains populer yang bercerita): narator bicara ke "kamu", dengan momen indrawi ("kamu lihat", "kamu rasakan") dan satu belokan dramatis di awal eskalasi ("Tapi tunggu dulu …", "Eh, tunggu …");',
    'pertanyaan pembuka mengikuti jenis skenario: KEJUTAN boleh lompat waktu ("besok pagi"), KEMAMPUAN personal ("kamu bisa …"; "mulai detik ini" boleh), SEJARAH_ALTERNATIF masa lalu yang berbeda (tanpa "besok"), SKALA perbandingan ukuran, HILANG_ADA sesuatu lenyap (boleh lompat waktu: "besok pagi kamu bangun, dan … tidak ada");',
    'angka hanya ilustrasi bulat (dicatat di FACTS.md, tanpa label di layar); paling banyak 2 fakta eksternal, masing-masing dengan sumber; jangan mengarang data dan jangan jadi laporan statistik;',
  ],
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
// the twist of a what-if: who gains. In the economy that is money; elsewhere it is whatever thrives instead, good news or a new threat
function twistRule(domain) {
  return !domain || domain.economy ? 'pihak yang JUSTRU untung' : 'yang JUSTRU berkembang atau diuntungkan, entah kabar baik atau ancaman baru bagi kita (bukan soal uang)';
}
function topicRubric(genre, style, domain) {
  const g = isGenre(genre) ? genre : defaultGenre(style), obj = objectRule(style, domain);
  return TOPIC_PARTS[g].map(p => p.replace('{OBJ}', obj).replace('{TWIST}', twistRule(domain)));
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
    'Tone: relaxed, dramatic, a little imaginative, like a popular-science story told in Indonesian: at least one sensory moment ("kamu lihat", "kamu dengar", "kamu (mulai) merasakan", "kamu cek", "kamu buka", "kamu pegang") and one dramatic turn ("Eh, tunggu", "Tapi coba tebak", "Anehnya").',
    'Hook (0–5 s, about 75 characters): an invitation to imagine in the first line, starting "Bayangkan kamu …", "Coba bayangkan …", "Kalau kamu …", "Andaikan …" or "Bagaimana jika kamu …?"; not a statement and not a statistic. The framing follows the kind of scenario (beats.json "scenario", see below), in your own words.',
    'Scenario: you (the viewer) in your own everyday world (home, yard, street; not a profession such as a researcher or a doctor unless the title asks), with one personal object tied to the topic (a sugar jar when the ants vanish; not your phone by default) that comes back in the closing. Open on the side that feels good first ("Awalnya kamu mungkin lega …").',
    'Escalation: opened by a turn ("Tapi tunggu dulu …"), then a montage of three consequences, wider and later ("beberapa minggu kemudian"), each a concrete object or action (for rising prices: the price-tag montage helper, makePriceMontage).',
    'Twist: what gains or thrives instead, good news or a new threat to us, told as a contrast ("Tapi anehnya …", "Justru …"; the split-screen helper, makeSplit), never one more fact or number.',
    'Insight: one quotable sentence of at most 14 words; mark its line "quote": true.',
    'Closing (penutup): the personal object comes back with a new meaning, and the film asks the viewer one direct question (a "?") that grows from this story, not a template, in the penutup or in the CTA. No spoken disclaimer and no label on screen: an illustrative number stays honest in FACTS.md (Jenis: ilustrasi).',
    'CTA (the last beat, the last 5 s): the call to follow, spoken word for word as beats.json "cta" says, over the end card.',
    'Emotion that moves: curious (hook) → familiar (scenario) → worried (escalation) → surprised (twist) → understanding (insight) → warm (closing) → inviting (CTA), as in beats.json "emo".',
    'Numbers are illustrations, not research: every illustrative number has a FACTS.md row of type "ilustrasi" (an internal record); nothing on screen labels it CONTOH. At most 2 external facts (type "fakta"), each with its source.',
  ],
};
function scriptRubric(genre) {
  const g = isGenre(genre) ? genre : 'edukasi';
  const fn = { marketing: 'problem / product / proof / cta', edukasi: 'hook / fact / mechanism / takeaway / close', cerita: 'hook / beat (setup, conflict, twist, resolution)', [WHATIF]: 'hook / skenario / eskalasi / twist / insight / penutup / cta' }[g];
  return {
    required: SCRIPT_RUBRIC[g],
    rules: [
      'Every narration line adds information or moves the story; cut any line that only fills time ("di era modern ini", "tahukah kamu", "semoga bermanfaat", "yuk simak").',
      'The hook lands in the first 3 s of the film (the first line, or a visual hook under it).',
      'Every number that is spoken or shown is recorded in FACTS.md with its source (illustrative prices are typed "ilustrasi" there; no film labels a number CONTOH on screen).',
      `Before generating any voice, write a table "Baris → fungsi" in TREATMENT.md: one row per line in lines.json with its function (${fn}) and what it adds; check it against the required parts above, fix the script, then generate the voice.`,
      'This rubric adds to the existing checks (narration coverage, readcheck, ASR); it replaces none of them.',
    ],
  };
}

module.exports = { GENRES, IDS, WHATIF, WHATIF_TITLE, WHATIF_CTA, SCENARIOS, SCENARIO_IDS, SUGGEST, TIME_JUMP, GENERIC, isScenario, scenarioOf, scenarioFor, scenarioList, isGenre, labelOf, looksWhatIf, defaultGenre, genreFor, topicRubric, TOPIC_BANS, objectRule, twistRule, scriptRubric, BY_STYLE };
