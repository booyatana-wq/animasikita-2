// Domain detection: which world a film's title lives in (astronomy, ecology, the mind, the body, history, technology, the economy), so the
// topic options and the agent's brief take their settings and objects from that world, not from the golden example (a dollar film
// set in a village shop). The golden example is a reference for STYLE (tone, the viewer as "kamu", the beats, the twist), never
// for SCENES. Outside the economy, the economy's scenery is forbidden: warung, petani, karung, papan harga, dolar. Pure.

// each domain: the words that put a title in it (whole words; Indonesian suffixes -nya, -mu, -ku allowed), the setting and the
// objects to suggest. EKONOMI is the only domain where the village-shop scenery belongs.
const DOMAINS = [
  { id: 'ASTRONOMI_ALAM', label: 'Astronomi/Alam',
    words: ['bulan', 'matahari', 'bintang', 'planet', 'bumi', 'tata surya', 'galaksi', 'langit', 'luar angkasa', 'antariksa', 'angkasa', 'astronot',
      'gerhana', 'komet', 'meteor', 'asteroid', 'mars', 'venus', 'jupiter', 'saturnus', 'gravitasi', 'orbit', 'roket', 'laut', 'samudra', 'samudera',
      'pantai', 'ombak', 'gunung', 'gunung berapi', 'gempa', 'tsunami', 'hujan', 'cuaca', 'iklim', 'awan', 'petir', 'salju', 'kutub', 'sungai',
      'gurun', 'alam', 'oksigen', 'pelangi', 'siang', 'malam'],
    setting: 'langit malam dari halaman atau jendela rumahmu, pantai, gunung, luar angkasa',
    objects: 'teleskop, bulan dan bintang, ombak dan garis pantai, peta langit, jam pasang surut' },
  // animals, insects and plants: the everyday world outdoors (a yard, a garden, the soil), not the inside of a body or a lab
  { id: 'EKOLOGI', label: 'Ekologi/Hewan & Tumbuhan',
    words: ['hewan', 'binatang', 'semut', 'lebah', 'tawon', 'kupu-kupu', 'nyamuk', 'lalat', 'kecoa', 'cacing', 'serangga', 'rayap', 'laba-laba', 'burung',
      'ikan', 'katak', 'kodok', 'ular', 'cicak', 'tikus', 'gajah', 'harimau', 'singa', 'kucing', 'anjing', 'sapi', 'ayam', 'paus', 'hiu', 'lumba-lumba',
      'dinosaurus', 'tanaman', 'tumbuhan', 'pohon', 'bunga', 'daun', 'rumput', 'hutan', 'kebun', 'taman', 'tanah', 'jamur', 'terumbu karang', 'karang',
      'ekosistem', 'punah', 'kepunahan', 'rantai makanan', 'evolusi'],
    setting: 'halaman rumahmu, kebun dan taman, tanah dan sarang, hutan, sungai',
    objects: 'pot tanaman, daun dan bunga, barisan hewan kecil, sarang, biji dan tunas, burung di dahan' },
  { id: 'PSIKOLOGI_PIKIRAN', label: 'Psikologi/Pikiran',
    words: ['pikiran', 'berpikir', 'otak', 'ingatan', 'memori', 'mimpi', 'bermimpi', 'emosi', 'perasaan', 'cermin', 'takut', 'ketakutan', 'bahagia',
      'sedih', 'marah', 'lupa', 'bohong', 'berbohong', 'kebohongan', 'telepati', 'kepribadian', 'stres', 'kesepian', 'percakapan', 'kesadaran', 'intuisi',
      'insting', 'keputusan', 'déjà vu', 'deja vu'],
    setting: 'percakapan sehari-hari di rumah, sekolah atau kantor, isi kepala (penampang otak), ruang ingatan, cermin',
    objects: 'gelembung pikiran, laci-laci ingatan, cermin, foto lama, ekspresi wajah' },
  { id: 'BIOLOGI_TUBUH', label: 'Biologi/Tubuh',
    words: ['sel', 'darah', 'organ', 'jantung', 'paru-paru', 'paru', 'ginjal', 'tubuh', 'badan', 'dna', 'gen', 'genetik', 'virus', 'bakteri', 'kuman',
      'penyakit', 'rumah sakit', 'dokter', 'vaksin', 'imun', 'tulang', 'kulit', 'otot', 'minum', 'haus', 'tidur', 'umur', 'abadi', 'menua',
      'lapar', 'makan'],
    setting: 'tubuhmu sendiri sehari-hari (makan, minum, tidur, bergerak), dan di dalam tubuh (pembuluh darah, sel)',
    objects: 'gelas air, piring, cermin kamar mandi, sel darah, organ' },
  { id: 'SEJARAH', label: 'Sejarah',
    words: ['sejarah', 'kerajaan', 'raja', 'ratu', 'sultan', 'majapahit', 'sriwijaya', 'mataram', 'penjajah', 'penjajahan', 'kolonial', 'belanda', 'voc',
      'kemerdekaan', 'proklamasi', 'perang', 'zaman', 'abad', 'masa lalu', 'kuno', 'purba', 'candi', 'museum', 'revolusi', 'firaun', 'piramida', 'romawi'],
    setting: 'kota dan rumahmu hari ini bila sejarahnya berbeda, istana kerajaan, peta kuno, museum',
    objects: 'dokumen tua, peta, prasasti, mahkota, arsip' },
  { id: 'TEKNOLOGI_AI', label: 'Teknologi/AI',
    words: ['ai', 'kecerdasan buatan', 'robot', 'komputer', 'laptop', 'server', 'kode', 'coding', 'program', 'internet', 'wifi', 'aplikasi', 'smartphone',
      'hp', 'ponsel', 'gawai', 'media sosial', 'satelit', 'listrik', 'baterai', 'chip', 'algoritma', 'mesin waktu', 'teleportasi', 'game', 'digital',
      'siber', 'hacker', 'password', 'kata sandi', 'sandi', 'akun'],
    setting: 'kamar dan rumahmu, layar HP dan laptop, jalan kota, ruang server, orbit satelit',
    objects: 'robot, chip, kabel, layar penuh kode, satelit' },
  { id: 'EKONOMI', label: 'Ekonomi',
    words: ['ekonomi', 'harga', 'uang', 'rupiah', 'dolar', 'dollar', 'kurs', 'inflasi', 'gaji', 'upah', 'pajak', 'beras', 'bensin', 'bbm', 'pasar', 'warung',
      'petani', 'pedagang', 'utang', 'hutang', 'bank', 'saham', 'ekspor', 'impor', 'belanja', 'toko', 'bisnis', 'miskin', 'kaya', 'subsidi', 'mahal',
      'murah', 'cicilan', 'kredit', 'investasi', 'pengangguran'],
    setting: 'warung, pasar, sawah, toko, dapur rumah tangga',
    objects: 'papan harga, karung beras, uang, dompet, struk belanja' },
];
const ECONOMY = 'EKONOMI';
// no domain word in the title: the general case. The ban still holds (only the economy may use the village-shop scenery).
const UMUM = { id: 'UMUM', label: 'Umum (tidak terdeteksi dari judul)', words: [], setting: 'dunia yang paling dekat dengan judul', objects: 'benda yang langsung berhubungan dengan judul' };

// the hard constraint: these words appear only in an economy film (or when the title itself says them)
const BANNED = ['warung', 'petani', 'karung', 'papan harga', 'dolar'];
const SPELLINGS = { dolar: ['dolar', 'dollar'] };
const BAN_RULE = "DILARANG memunculkan kata 'warung', 'petani', 'karung', 'papan harga', atau 'dolar' KECUALI domain yang terdeteksi adalah EKONOMI.";
const STYLE_ONLY = "Naskah emas (CONTOH.md) adalah referensi GAYA (tone, POV 'kamu', struktur beat, twist). JANGAN meniru adegan atau objek dari naskah emas untuk topik di luar domain ekonomi.";

const norm = s => ` ${String(s || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}\s-]+/gu, ' ').replace(/\s+/g, ' ').trim()} `;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = w => new RegExp(`(?<=[\\s-])${esc(w)}(?:nya|mu|ku)?(?=[\\s-])`, 'u');
// "bulan" is the moon, unless it counts months: "1 bulan", "satu bulan", "tiga bulan", "berbulan-bulan", "tiap bulan"
const MONTHS = /(?:\d+|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|dua belas|beberapa|tiap|setiap|per|ber)[\s-]?bulan/u;

// the title's domain: { id, label, setting, objects, hits: [the words found], economy }. The most words wins; a tie goes to the
// domain whose first word comes first in the title.
function detectDomain(title) {
  const t = norm(title), t2 = MONTHS.test(t) ? t.replace(new RegExp(MONTHS.source, 'gu'), ' ') : t;
  let best = null;
  for (const d of DOMAINS) {
    const hits = d.words.filter(w => wordRe(w).test(t2));
    if (!hits.length) continue;
    const first = Math.min(...hits.map(w => t2.search(wordRe(w))));
    if (!best || hits.length > best.hits.length || (hits.length === best.hits.length && first < best.first)) best = { d, hits, first };
  }
  const d = best ? best.d : UMUM;
  return { id: d.id, label: d.label, setting: d.setting, objects: d.objects, hits: best ? best.hits : [], economy: d.id === ECONOMY };
}

// the banned words a text uses although the domain is not the economy. Words the title itself says are allowed.
function bannedIn(text, domain, title = '') {
  if (!domain || domain.economy) return [];
  const t = norm(text), ti = norm(title);
  return BANNED.filter(b => (SPELLINGS[b] || [b]).some(w => wordRe(w).test(t) && !wordRe(w).test(ti)));
}
// options → [{ i (1-based), words }] for each option that breaks the ban
function checkOptions(options, domain, title = '') {
  return (options || []).map((o, i) => ({ i: i + 1, words: bannedIn(o, domain, title) })).filter(x => x.words.length);
}

module.exports = { DOMAINS, UMUM, ECONOMY, BANNED, BAN_RULE, STYLE_ONLY, detectDomain, bannedIn, checkOptions };
