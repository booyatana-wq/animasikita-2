// The hook of a Bagaimana Jika film has a reason to be there (the owner's rule): either the viewer DISCOVERS the premise through a
// channel that would really tell them (a news post, the price on a receipt, the bathroom scale, the sky), or the hook asks about the
// premise DIRECTLY ("Pernah bayangin gak …?"). An everyday action with a thing that has nothing to do with the premise (cooking
// noodles, "and the dollar is at 20,000") is rejected. One source for the topic prompt and its validator (topics.cjs), the film
// agent's brief (brief.cjs) and the script lint (hook_kausal). Pure.

const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[“”"'‘’«»]/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
const alt = l => `(?:${l.map(w => norm(w)).sort((a, b) => b.length - a.length).join('|')})`;

// how a hook may open. "Bagaimana jika" asks nothing new of a title that already says it: it only introduces a discovery
const OPENERS = [
  { id: 'bayangin', say: 'Bayangin …', re: /^(?:nah )?(?:bayangin|bayangkan)\b/, direct: true },
  { id: 'coba', say: 'Coba bayangin …', re: /^(?:nah )?coba (?:kamu |deh )?(?:bayangin|bayangkan)\b/, direct: true },
  { id: 'pernah', say: 'Pernah bayangin gak …?', re: /^(?:kamu )?pernah (?:(?:kamu|nggak|gak|ga) )*(?:bayangin|bayangkan|kebayang|ngebayangin|membayangkan|terbayang)\b(?: (?:nggak|gak|ga|enggak|sih)\b)*/, direct: true },
  { id: 'bagaimana', say: 'Bagaimana jika …?', re: /^(?:bagaimana|gimana) (?:jika|kalau)\b/, direct: false },
];
const openerOf = hook => OPENERS.find(o => o.re.test(norm(hook))) || null;

// the channels that would tell the viewer, per domain (domain.cjs ids). MEDIA tells anything. A television, a phone or a radio
// alone tells nothing: it is the news on it that does
const MEDIA = ['instagram', 'ig', 'tiktok', 'facebook', 'twitter', 'threads', 'youtube', 'medsos', 'media sosial', 'berita', 'headline', 'breaking news', 'notif', 'notifikasi',
  'pembawa acara', 'penyiar', 'reporter', 'siaran radio', 'koran', 'grup wa', 'grup whatsapp', 'grup keluarga', 'postingan', 'linimasa', 'timeline', 'fyp', 'siaran', 'pengumuman'];
const KANAL = {
  EKONOMI: { say: 'postingan berita di Instagram, pembawa acara berita, grup WA keluarga, aplikasi bank atau kurs, papan harga, struk belanja, harga di warung, tagihan',
    words: ['papan harga', 'harga', 'label harga', 'struk', 'nota', 'aplikasi bank', 'mobile banking', 'm banking', 'mbanking', 'rekening', 'saldo', 'kurs', 'money changer', 'kasir', 'tagihan', 'keranjang belanja', 'marketplace',
      'toko online', 'warung', 'pasar', 'pom bensin', 'spbu', 'minimarket', 'slip gaji', 'cicilan'] },
  BIOLOGI_TUBUH: { say: 'timbangan, cermin kamar mandi, jam tangan yang mengukur detak, termometer, tensimeter, tangan di dada, postingan berita kesehatan',
    words: ['timbangan', 'timbang badan', 'berat badan', 'cermin', 'kaca', 'jam tangan', 'smartwatch', 'detak', 'denyut', 'nadi', 'dada', 'termometer', 'tensi', 'tensimeter', 'hasil tes', 'napas', 'nafas', 'kulit', 'wajah', 'badanmu',
      'tubuhmu', 'tanganmu', 'jarimu', 'perutmu', 'kakimu', 'matamu', 'jam dinding', 'jam weker', 'alarm', 'dokter', 'puskesmas'] },
  ASTRONOMI_ALAM: { say: 'langit dari jendela atau halaman, poster, kalender, jam, prakiraan cuaca, pemandangan di luar, postingan berita',
    words: ['langit', 'jendela', 'tirai', 'gorden', 'poster', 'kalender', 'jam', 'teras', 'halaman', 'balkon', 'di luar', 'ke luar', 'keluar rumah', 'teleskop', 'awan', 'ke pantai', 'di pantai', 'air laut', 'ombak', 'ke sungai', 'di sungai',
      'prakiraan cuaca', 'termometer', 'cucian', 'jemuran', 'keran', 'banjir'] },
  EKOLOGI: { say: 'halaman, kebun, jendela, pohon atau pot di depan rumah, suara di luar (atau nggak adanya), tempat hewan itu biasa muncul, postingan berita',
    words: ['jendela', 'tirai', 'gorden', 'halaman', 'teras', 'balkon', 'kebun', 'taman', 'pot', 'pohon', 'di luar', 'ke luar', 'keluar rumah', 'langit', 'tanah', 'toples', 'sarang', 'kandang', 'suara', 'kebun binatang', 'sayur', 'buah', 'pasar', 'kulitmu'] },
  PSIKOLOGI_PIKIRAN: { say: 'cermin, isi kepala temanmu, obrolan, chat, foto lama, mimpi, postingan berita',
    words: ['cermin', 'kaca', 'obrolan', 'chat', 'kepala', 'kepalamu', 'pikiran', 'foto', 'mimpi', 'mimpimu', 'suara', 'wajah', 'teman', 'temanmu', 'nama', 'kalender'] },
  SEJARAH: { say: 'buku pelajaran, uang kertas, peta, nama jalan, museum, KTP, postingan berita',
    words: ['buku', 'uang', 'peta', 'nama jalan', 'museum', 'ktp', 'paspor', 'monumen', 'patung', 'upacara', 'bendera', 'kalender', 'papan nama', 'jendela', 'kebun binatang'] },
  TEKNOLOGI_AI: { say: 'layar HP atau laptop, notifikasi, sinyal, aplikasi yang nggak bisa dibuka, chat, saklar lampu, postingan berita',
    words: ['hp', 'layar', 'laptop', 'sinyal', 'wifi', 'aplikasi', 'chat', 'saklar', 'lampu', 'email', 'loading', 'google', 'maps', 'mobile banking', 'atm'] },
};
KANAL.UMUM = { say: 'postingan berita di Instagram, pembawa acara berita, grup WA keluarga, pemandangan dari jendela, jam atau kalender', words: [...new Set(Object.values(KANAL).flatMap(k => k.words))] };
const kanalOf = domId => KANAL[domId] || KANAL.UMUM;

// finding out: the viewer looks, reads, hears, pays …; or the channel speaks ("pembawa acara bilang", "grup keluarga rame")
const FIND = alt(['buka', 'membuka', 'ngebuka', 'lihat', 'melihat', 'liat', 'ngeliat', 'ngelihat', 'nonton', 'menonton', 'baca', 'membaca', 'dengar', 'mendengar', 'denger', 'dengerin', 'cek', 'ngecek', 'mengecek', 'scroll', 'menatap',
  'natap', 'memandang', 'mendongak', 'menoleh', 'menengok', 'nengok', 'ngintip', 'mengintip', 'timbang', 'nimbang', 'menimbang', 'naik timbangan', 'naik ke timbangan', 'berdiri di timbangan', 'ngaca', 'bercermin', 'berkaca', 'dapat', 'dapet', 'terima', 'nerima', 'menerima', 'sadar', 'menyadari',
  'merasa', 'merasakan', 'ngerasain', 'rasain', 'nemu', 'nemuin', 'menemukan', 'bayar', 'membayar', 'belanja', 'beli', 'jajan', 'isi bensin', 'periksa', 'memeriksa', 'ngukur', 'mengukur', 'melirik', 'lirik', 'megang', 'pegang', 'memegang',
  'keluar', 'jalan', 'lewat', 'ngelewatin', 'melewati', 'mampir', 'menyalakan', 'nyalain', 'kebangun', 'disambut', 'dikabarin', 'kaget', 'tanya', 'ditagih']);
const SAYS = alt(['bilang', 'ngabarin', 'mengabarkan', 'ngumumin', 'mengumumkan', 'heboh', 'rame', 'ramai', 'penuh', 'posting', 'bikin postingan', 'melaporkan', 'nyebut', 'bunyi', 'muncul', 'menunjukkan', 'nunjukin']);
const findRe = new RegExp(`\\b${FIND}\\b`), saysRe = new RegExp(`\\b${SAYS}\\b`), YOU = /\bkamu\b|mu\b/;
// the clauses of a hook: a channel counts only in the clause of the finding out, so the premise ("…, dan kurs jadi …") is never one
const clauses = s => String(s || '').toLowerCase().split(/[,;:.…?!]+|\s(?:dan|lalu|terus|ternyata|sementara)\s/).map(norm).filter(Boolean);
// the premise's own words, from the title: "satu dollar jadi dua puluh ribu rupiah" → dollar, rupiah, …
const STOP = ['bagaimana', 'gimana', 'apa', 'jadinya', 'terjadi', 'yang', 'jika', 'kalau', 'bila', 'bayangkan', 'bayangin', 'seandainya', 'andaikan', 'semua', 'setiap', 'tiba', 'dan', 'atau', 'di', 'ke', 'dari', 'jadi', 'menjadi', 'kamu',
  'kita', 'satu', 'tidak', 'nggak', 'ada', 'lagi', 'lebih', 'bisa', 'selama', 'dalam', 'untuk', 'dengan', 'hanya', 'cuma', 'itu', 'ini', 'besok', 'pagi', 'punya', 'kali', 'mendadak', 'dunia'];
const stem = w => (w.length > 5 ? w.replace(/(?:nya|mu|ku)$/, '') : w);
const premiseWords = title => norm(title).split(' ').map(stem).filter(w => w.length >= 3 && !STOP.includes(w) && !/^\d+$/.test(w));
const isPremise = (w, kws) => kws.some(k => stem(w) === k || (k.length >= 4 && w.includes(k)) || (w.length >= 5 && k.includes(stem(w))));
// what "kamu" may do in a direct question without it being an action: it is the premise itself ("kalau kamu bisa terbang")
const STATE = ['bisa', 'mampu', 'punya', 'jadi', 'menjadi', 'hidup', 'nggak', 'gak', 'tidak', 'tak', 'harus', 'cuma', 'hanya', 'bangun', 'tinggal', 'ada', 'tiba', 'mendadak', 'berubah', 'lahir', 'kehilangan', 'selamanya', 'sendirian', 'satu', 'kena',
  'yang', 'dan', 'di', 'ke', 'itu', 'sama', 'semua', 'besok', 'kalau', 'jika', 'gimana', 'rasanya', 'bakal', 'akan', 'masih', 'sudah', 'udah', 'mungkin', 'pasti', 'nggak', 'mulai', 'selalu', 'terus'];
const BUSY = '(?:lagi|sedang|mau|baru|tetap|asyik|asik|sempat)';
const PLACE = /\bdi (?:dapur|kamar|ruang tamu|teras|halaman|garasi|meja|sofa|kasur|lemari|laci|rumah)(?:mu|nya)?\b/;

// what kind of hook it is, for a title and its domain → { kind: 'discovery' | 'direct' | null, opener, why: what is wrong when null }
function hookKind(hook, { title = '', domain = 'UMUM' } = {}) {
  const op = openerOf(hook), t = norm(hook);
  if (!op) return { kind: null, opener: null, why: `pembukanya bukan ${OPENERS.map(o => `"${o.say}"`).join(', ')}` };
  const chan = new RegExp(`\\b${alt([...MEDIA, ...kanalOf(domain).words])}(?:nya|mu|ku)?\\b`);
  // "kamu bangun, jalan ke halaman": a clause that opens with the finding out still has "kamu" as its subject
  const found = c => (findRe.test(c) && (YOU.test(c) || c.search(findRe) === 0)) || saysRe.test(c);
  if (YOU.test(t) && clauses(hook).some(c => chan.test(c) && found(c))) return { kind: 'discovery', opener: op.id, why: '' };
  const rest = t.replace(op.re, '').trim(), words = rest.split(' '), kws = premiseWords(title), at = words.findIndex(w => isPremise(w, kws));
  const lead = (at < 0 ? words : words.slice(0, at)).join(' ');
  const act = [...lead.matchAll(new RegExp(`\\bkamu (?:${BUSY} )*(\\w+)`, 'g'))].find(m => !STATE.includes(m[1])) || rest.match(new RegExp(`\\b(?:pas|saat|ketika|sambil|waktu) kamu (?:${BUSY} )*(\\w+)`));
  if (act) return { kind: null, opener: op.id, why: `"${act[0]}" nggak bikin kamu tahu premisnya` };
  if (PLACE.test(lead)) return { kind: null, opener: op.id, why: `"${lead.match(PLACE)[0]}" nggak ada hubungannya dengan premisnya` };
  if (!op.direct) return { kind: null, opener: op.id, why: '"Bagaimana jika …" hanya untuk hook yang menemukan premisnya lewat kanal yang masuk akal' };
  if (!rest || (kws.length && at < 0)) return { kind: null, opener: op.id, why: 'premis judulnya nggak disebut' };
  return { kind: 'direct', opener: op.id, why: '' };
}
// the sentence an option (or a film) gets back
const fixHint = domain => `pakai (a) DISCOVERY: kamu MENEMUKAN premisnya lewat kanal yang masuk akal (${kanalOf(domain).say}), atau (b) DIRECT: "Pernah bayangin gak …?" / "Coba bayangin …" langsung ke premis, tanpa aksi-benda`;

// the owner's own examples, word for word
const BURUK = [
  ['Bagaimana jika besok pagi kamu masak mi instan di dapurmu, dan satu dollar jadi dua puluh ribu rupiah?', 'masak mi nggak bikin kamu tahu kurs'],
  ['Bagaimana jika malam ini kamu nonton televisi di ruang tamumu, dan satu dollar jadi dua puluh ribu rupiah?', 'nonton TV nggak bikin kamu tahu kurs; nonton BERITA baru masuk akal'],
  ['Bagaimana jika besok sore kamu menghitung isi celengan di kamarmu, dan satu dollar jadi dua puluh ribu rupiah?', 'celengan rupiah nggak ada hubungannya dengan kurs'],
];
const BAGUS = [
  ['Bayangin kamu buka Instagram dan melihat postingan media berita yang kamu follow bikin postingan 1 dollar sudah tembus 20.000 rupiah.', 'DISCOVERY'],
  ['Coba bayangin saat kamu nonton berita, pembawa acara berita bilang kalau 1 dollar menginjak angka 20.000 rupiah.', 'DISCOVERY'],
  ['Pernah bayangin gak gimana jadinya kalau nilai tukar 1 dollar ke rupiah jadi 20.000 rupiah?', 'DIRECT'],
];
// outside the economy the dollar stays out of a prompt (the domain ban of domain.cjs): the same patterns, with the premise left open
const premis = h => h.replace(/satu dollar jadi dua puluh ribu rupiah|(?:nilai tukar )?1 dollar.*?20\.000 rupiah/, '[premis]');
const shown = domId => (domId === 'EKONOMI' ? { buruk: BURUK, bagus: BAGUS } : {
  buruk: BURUK.map(([h]) => [premis(h), 'melakukan itu nggak bikin kamu tahu premisnya']), bagus: BAGUS.map(([h, form]) => [premis(h), form]) });
// three hooks for three options, never the same opening: two discoveries and one direct question, in a random order. used: the
// openers (ids) of the options already accepted; one that two of them have is full, and the others take its place
function pickHooks(rng = Math.random, used = []) {
  const all = [{ id: 'bayangin', form: 'DISCOVERY', opener: 'Bayangin' }, { id: 'coba', form: 'DISCOVERY', opener: 'Coba bayangin' }, { id: 'pernah', form: 'DIRECT', opener: 'Pernah bayangin gak' }];
  const left = all.filter(h => used.filter(u => u === h.id).length < 2), l = all.map((h, i) => (left.includes(h) ? h : left[i % left.length]));
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
// the rule as the topic prompt says it (Bahasa Indonesia)
function ruleLines(domain, hooks = null) {
  const ex = shown(domain);
  return ['HOOK KAUSAL (wajib): hook harus punya alasan. Pilih SALAH SATU:',
    `- (a) DISCOVERY: kamu MENEMUKAN atau MENGALAMI premisnya lewat kanal yang masuk akal untuk topik ini: ${kanalOf(domain).say}. Dibuka dengan "Bayangin kamu …", "Coba bayangin …" atau "Bagaimana jika … kamu …".`,
    '- (b) DIRECT: pertanyaan langsung ke premis, "Pernah bayangin gak …?" atau "Coba bayangin …", tanpa aksi-benda sama sekali.',
    '- DILARANG aksi sehari-hari dengan benda yang nggak ada hubungan sebab-akibatnya dengan premis. Tes: "kalau aku melakukan itu, apa aku jadi TAHU premisnya?" Kalau nggak, buang.',
    ...ex.buruk.map(([h, why]) => `- BURUK: "${h}" (${why})`),
    ...ex.bagus.map(([h, form]) => `- BAGUS (${form}): "${h}"`),
    'Tiru POLANYA, jangan salin kalimatnya.',
    ...(hooks ? ['Hook untuk jawaban ini (ditetapkan studio, supaya tiga opsi nggak monoton):', ...hooks.map((h, i) => `- opsi ${i + 1}: ${h.form}, dibuka "${h.opener} …"`)] : [])];
}
const ruleEn = domain => `The hook is causal, one of two forms. (a) DISCOVERY: the viewer finds out about or experiences the premise through a channel that would really tell them (a news post on Instagram, a newsreader, a price board, a receipt or the banking app for money; a scale, a mirror or a watch for the body; the sky, a window, a poster or a calendar for astronomy). (b) DIRECT: a question straight to the premise, "Pernah bayangin gak …?" or "Coba bayangin …", with no action and no object. Never an everyday action with a thing that does not make the viewer learn the premise. Bad: ${shown(domain).buruk.map(([h]) => `"${h}"`).join('; ')}. Good (the pattern, not the words): ${shown(domain).bagus.map(([h]) => `"${h}"`).join('; ')}`;

module.exports = { OPENERS, openerOf, MEDIA, KANAL, kanalOf, premiseWords, hookKind, fixHint, BURUK, BAGUS, pickHooks, ruleLines, ruleEn };
