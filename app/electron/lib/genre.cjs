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
    'hook: satu pertanyaan imajinatif, "Bagaimana jika …?" atau "Bayangkan …", ditulis persis seperti yang akan diucapkan (paling lama 4 detik);',
    'skenario: satu tokoh bernama (mis. "Bu Tuti", pemilik warung) di dunianya, dengan satu objek personal miliknya yang nanti kembali di penutup;',
    'eskalasi: montage 3 dampak yang makin luas, masing-masing terlihat sebagai {OBJ};',
    'twist: pihak yang JUSTRU untung, ditulis sebagai kontras ("Tapi …"), bukan fakta tambahan;',
    'insight: satu kalimat yang bisa dikutip, paling banyak 14 kata;',
    'penutup: objek personal tadi kembali, dengan pernyataan bahwa ini contoh, bukan ramalan;',
    'angka hanya ilustrasi bulat yang berlabel CONTOH; paling banyak 2 fakta eksternal, masing-masing dengan sumber; jangan mengarang data dan jangan jadi laporan statistik;',
  ],
};
// the style's rule for concrete objects (anti-abstract): where things happen and what they are made of
function objectRule(style) {
  const slug = style && style.slug;
  if (slug === 'kafekita-flat') return 'benda nyata atau aksi tangan di meja (aturan anti-abstrak KafeKita Flat, mis. timbangan, label, toples, layar ponsel; bukan teks atau daftar melayang)';
  if (slug === 'doodle-cerita') return 'benda nyata atau aksi tokoh di desa (aturan anti-abstrak Doodle Cerita, mis. papan harga, karung, uang, gudang, warung; bukan teks atau diagram melayang)';
  return 'benda nyata atau aksi yang terlihat di layar (aturan anti-abstrak: bukan konsep abstrak atau daftar teks melayang)';
}
function topicRubric(genre, style) {
  const g = isGenre(genre) ? genre : defaultGenre(style), obj = objectRule(style);
  return TOPIC_PARTS[g].map(p => p.replace('{OBJ}', obj));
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
    'Hook (0–4 s): an imaginative question in the first line, starting "Bagaimana jika …?" or "Bayangkan …". Imagination, not a statistic.',
    'Scenario: one named character (e.g. "Bu Tuti", who runs a warung) in their world, with one personal object of theirs. The name is said or shown (lines.json "screen") in at least two lines, and the character stays the same person (same look, same name) all film long.',
    'Escalation: a montage of three consequences, each a concrete object or action (for rising prices: the price-tag montage helper, makePriceMontage).',
    'Twist: the side that gains instead, told as a contrast ("Tapi …", "Justru …"; the split-screen helper, makeSplit), never one more fact or number.',
    'Insight: one quotable sentence of at most 14 words; mark its line "quote": true.',
    'Closing: the personal object comes back, and the film says it is an example, not a forecast ("contoh, bukan ramalan", spoken or shown; put shown text in the line\'s "screen").',
    'Emotion that moves: curious (hook) → familiar (scenario) → worried (escalation) → surprised (twist) → understanding (insight) → warm (closing), as in beats.json "emo".',
    'Numbers are illustrations, not research: every illustrative number has a FACTS.md row of type "ilustrasi" and carries the CONTOH label on screen ("contoh": true on its line in lines.json; the engine\'s helpers stamp it). At most 2 external facts (type "fakta"), each with its source.',
  ],
};
function scriptRubric(genre) {
  const g = isGenre(genre) ? genre : 'edukasi';
  const fn = { marketing: 'problem / product / proof / cta', edukasi: 'hook / fact / mechanism / takeaway / close', cerita: 'hook / beat (setup, conflict, twist, resolution)', [WHATIF]: 'hook / skenario / eskalasi / twist / insight / penutup' }[g];
  return {
    required: SCRIPT_RUBRIC[g],
    rules: [
      'Every narration line adds information or moves the story; cut any line that only fills time ("di era modern ini", "tahukah kamu", "semoga bermanfaat", "yuk simak").',
      'The hook lands in the first 3 s of the film (the first line, or a visual hook under it).',
      'Every number that is spoken or shown is recorded in FACTS.md with its source (illustrative prices are labelled "contoh" on screen and in FACTS.md).',
      `Before generating any voice, write a table "Baris → fungsi" in TREATMENT.md: one row per line in lines.json with its function (${fn}) and what it adds; check it against the required parts above, fix the script, then generate the voice.`,
      'This rubric adds to the existing checks (narration coverage, readcheck, ASR); it replaces none of them.',
    ],
  };
}

module.exports = { GENRES, IDS, WHATIF, WHATIF_TITLE, isGenre, labelOf, looksWhatIf, defaultGenre, genreFor, topicRubric, TOPIC_BANS, objectRule, scriptRubric, BY_STYLE };
