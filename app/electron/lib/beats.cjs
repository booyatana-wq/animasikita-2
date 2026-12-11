// Brief level 2: the beat sheet per genre and duration. Render Studio writes it as films/<slug>/beats.json when the wizard creates a
// film; the agent writes one line (or more) of lines.json per beat, tagged with "beat"; tools/script_lint.mjs checks the script against
// it (every required beat filled, in order, the hook in the first 3 s, the product and the exact CTA, the length per beat). Pure.
const G = require('./genre.cjs');

const CPS = 15;                    // planning rate, characters of speech per second (the brief's rule of thumb)
const FILL = .95;                  // narration time per beat (T1 coverage >= 85 %, short breaths between lines)
const RATE = CPS * FILL;           // characters of script per second of film, the whole sheet together (60 s: 855)
const MIN_DUR = 60, MAX_DUR = 120; // Bagaimana Jika: a topic's own duration lies strictly between these two (topics.cjs durRange)
const HOOK = 3;                    // the hook's first line starts within the first 3 s

// per genre: the beats after the hook, in order, with their share of the time after the hook. fn: the rubric's function names
// (genre.cjs scriptRubric), so the "Baris → fungsi" table and the lint speak the same words. min: shortest film the beat is required in.
const SHEETS = {
  marketing: {
    hook: { fn: 'problem', label: 'Hook: masalah pembeli', hint: 'situasi masalah yang dialami pembeli, diucapkan di baris pertama' },
    beats: [
      { id: 'problem', fn: 'problem', w: .18, label: 'Masalah', hint: 'masalahnya makin terasa: satu benda atau aksi yang menunjukkannya' },
      { id: 'product', fn: 'product', w: .22, label: 'Produk', hint: 'produk sebagai solusi; NAMA PRODUK diucapkan dan terlihat' },
      { id: 'proof1', fn: 'proof', w: .18, label: 'Bukti 1', hint: 'fitur atau bukti konkret pertama (angka, fitur, harga), berupa benda atau aksi' },
      { id: 'proof2', fn: 'proof', w: .18, label: 'Bukti 2', hint: 'fitur atau bukti konkret kedua' },
      { id: 'cta', fn: 'cta', w: .24, label: 'CTA', hint: 'CTA persis dari brief, diucapkan dan ditampilkan' },
    ],
  },
  edukasi: {
    hook: { fn: 'hook', label: 'Hook: fakta mengejutkan / pertanyaan', hint: 'satu fakta mengejutkan atau satu pertanyaan, di baris pertama' },
    beats: [
      { id: 'fact1', fn: 'fact', w: .17, label: 'Fakta 1', hint: 'fakta terverifikasi dengan angka; angka dan sumbernya di FACTS.md' },
      { id: 'fact2', fn: 'fact', w: .17, label: 'Fakta 2', hint: 'fakta kedua, angka + sumber di FACTS.md' },
      { id: 'fact3', fn: 'fact', w: .14, min: 45, label: 'Fakta 3', hint: 'fakta ketiga (film 45 dtk ke atas)' },
      { id: 'mechanism', fn: 'mechanism', w: .22, label: 'Mekanisme', hint: 'sebab-akibat lewat analogi benda yang bergerak, terisi, patah atau terbalik' },
      { id: 'takeaway', fn: 'takeaway', w: .12, label: 'Takeaway', hint: 'satu kalimat pendek yang mudah diingat (paling banyak 14 kata)' },
      { id: 'close', fn: 'close', w: .18, label: 'Penutup', hint: 'mengikat fakta-fakta jadi satu kesimpulan; bukan basa-basi' },
    ],
  },
  cerita: {
    hook: { fn: 'hook', label: 'Hook: tokoh dan tujuannya', hint: 'tokoh (nama, satu sifat) dan tujuannya, di baris pertama' },
    beats: [
      { id: 'setup', fn: 'beat', w: .14, emo: 'senang', label: 'Awal', hint: 'dunia tokoh dan apa yang ia inginkan' },
      { id: 'conflict', fn: 'beat', w: .22, emo: 'cemas', label: 'Konflik', hint: 'rintangan yang menghalangi tujuan itu' },
      { id: 'twist', fn: 'beat', w: .2, emo: 'kaget', label: 'Twist', hint: 'kejadian yang tidak tertebak dari awal' },
      { id: 'resolution', fn: 'beat', w: .2, emo: 'lega', label: 'Resolusi', hint: 'bagaimana konflik selesai; pesan tersirat ditunjukkan, bukan dikhotbahkan' },
      { id: 'ending', fn: 'beat', w: .24, emo: 'hangat', label: 'Penutup', hint: 'penutup yang memuaskan, mendarat di momen yang terlihat' },
    ],
  },
  // Bagaimana Jika: imagination first. The hook takes at most 5 s (about 75 characters) and the CTA the last 5 s, whatever the
  // length; between them, the shares below (60 s: 5–14.7 skenario, … , penutup to 55, cta 55–60). 30 s keeps the shape, shorter.
  'bagaimana-jika': {
    hookEnd: 5,
    tail: { id: 'cta', fn: 'cta', dur: 5, emo: 'mengajak', label: 'CTA', hint: 'hanya kalimat ajakan, diucapkan persis seperti beats.json "cta", di atas adegan penutup di dalam dunia film (ending.js makeEndScene): tombol FOLLOW, lalu SUBSCRIBE, lalu karakter mengetuk' },
    // a CTA that asks the viewer first ("Menurut kamu, …? Komen di bawah, …"): the question closes the penutup (no buttons), the cta beat
    // is the call alone, so the follow and subscribe buttons never come up while the narrator still asks
    ask: { tail: 4, penutup: { w: 14, hint: '"Sekarang coba kamu lihat [objek personal]." dengan arti barunya (serius dan reflektif, tanpa humor), lalu pertanyaan ke penonton persis seperti beats.json "ask", sebagai baris terakhir beat ini: dunia hidup, karakter bereaksi, kamera push-in, TANPA tombol; tanpa disclaimer dan tanpa label layar' } },
    hook: { fn: 'hook', emo: 'penasaran', label: 'Hook: ajakan berimajinasi', hint: 'hook kausal: kamu menemukan premisnya lewat kanal yang masuk akal ("Bayangin kamu …"), atau pertanyaan langsung ("Pernah bayangin gak …?"); tanpa aksi-benda yang nggak ada hubungannya; diucapkan di baris pertama, paling lama 5 detik' },
    beats: [
      { id: 'skenario', fn: 'skenario', w: 10, emo: 'akrab', label: 'Skenario', hint: 'dibuka dengan transisi skenario film ini (brief: Transitions; satu dari genre.cjs TRANSISI_SKENARIO), lalu reaksi pertama (meremehkan, lega atau menjalani seperti biasa), satu sisi positif kecil (boleh satu celetukan lucu) dan objek personalnya; satu momen indrawi ("kamu lihat …"); angka ilustrasi bulat (FACTS.md: ilustrasi)' },
      { id: 'eskalasi', fn: 'eskalasi', w: 11, emo: 'cemas', label: 'Eskalasi', hint: 'dibuka dengan transisi eskalasi film ini (satu dari TRANSISI_ESKALASI), waktu berlalu, lalu 3 akibat yang makin berat, yang terakhir menyentuh hidupmu, masing-masing benda atau aksi; di sini atau di skenario: satu mitos berlabel yang langsung dibantah fakta (topik harga: montage label harga naik)' },
      { id: 'twist', fn: 'twist', w: 11, emo: 'kaget', label: 'Twist', hint: 'dibuka dengan transisi twist film ini (satu dari TRANSISI_TWIST): pihak tak terduga yang diuntungkan atau berkembang, sebagai kontras, bukan fakta tambahan (split-screen kontras)' },
      { id: 'insight', fn: 'insight', w: 10, emo: 'paham', label: 'Insight', hint: '"Jadi [topik] bukan cuma soal [hal permukaan]." lalu peran tersembunyinya; satu kalimat yang bisa dikutip, paling banyak 14 kata ("quote": true)' },
      { id: 'penutup', fn: 'penutup', w: 9, emo: 'hangat', label: 'Penutup: benda dari hook', hint: '"Sekarang coba kamu lihat [objek personal]." dengan arti barunya, serius dan reflektif tanpa humor, lalu satu pertanyaan ke penonton; tanpa tombol, tanpa disclaimer dan tanpa label layar' },
    ],
  },
};

const r1 = x => Math.round(x * 10) / 10;

// a CTA sentence → { ask, cta }: ask = the question to the viewer in front of the call ("Menurut kamu, …?"), cta = the call alone
// ("Komen di bawah, dan jangan lupa follow."). Without a question, or with nothing after it, the whole text is the cta
function splitCta(text) {
  const s = String(text || '').replace(/\s+/g, ' ').trim(), q = s.lastIndexOf('?'), rest = s.slice(q + 1).trim();
  return q > 0 && /[\p{L}]/u.test(rest) ? { ask: s.slice(0, q + 1), cta: rest } : { ask: '', cta: s };
}

// the beat sheet for a genre and a duration: [{ id, fn, label, hint, t: [start, end], max_chars, required, emo? }]
// ask: the film's CTA opens with a question to the viewer (splitCta), said at the end of the penutup
function beatSheet(genre, dur, { ask = false } = {}) {
  const g = G.isGenre(genre) ? genre : 'edukasi', sh = SHEETS[g], D = Number(dur);
  if (!(D >= 10 && D <= 600)) throw new Error('duration out of range');
  const hookEnd = sh.hookEnd || r1(Math.max(HOOK + .6, .12 * D));
  const asks = ask && sh.ask, rest = sh.beats.filter(b => !b.min || D >= b.min).map(b => (asks && asks[b.id] ? { ...b, ...asks[b.id] } : b)), wsum = rest.reduce((s, b) => s + b.w, 0);
  const out = [{ id: 'hook', fn: sh.hook.fn, label: sh.hook.label, hint: sh.hook.hint, t: [0, hookEnd], max_chars: Math.round(hookEnd * CPS * FILL), required: true }];
  if (sh.hook.emo) out[0].emo = sh.hook.emo;
  const tail = sh.tail ? { ...sh.tail, ...(asks ? { dur: asks.tail } : {}) } : null, bodyEnd = tail ? D - tail.dur : D;           // a fixed last beat (Bagaimana Jika: the CTA)
  let t = hookEnd;
  rest.forEach((b, i) => {
    const end = i === rest.length - 1 ? bodyEnd : r1(t + (bodyEnd - hookEnd) * b.w / wsum);
    const x = { id: b.id, fn: b.fn, label: b.label, hint: b.hint, t: [r1(t), r1(end)], max_chars: Math.round((end - t) * CPS * FILL), required: true };
    if (b.emo) x.emo = b.emo;
    out.push(x); t = end;
  });
  if (tail) out.push({ id: tail.id, fn: tail.fn, label: tail.label, hint: tail.hint, t: [r1(bodyEnd), D], max_chars: Math.round(tail.dur * CPS * FILL), required: true, emo: tail.emo });
  return out;
}

// marketing only: the product name and the exact CTA. The form's fields win; else the topic's quoted CTA and a "Nama produk:" line
function marketingFacts(form = {}) {
  const topic = String(form.topic || '');
  let product = String(form.product || '').trim(), cta = String(form.cta || '').trim();
  if (!product) { const m = topic.match(/(?:nama\s+produk|produk)\s*[:：]\s*([^\n.,;]{2,40})/i); if (m) product = m[1].trim(); }
  if (!cta) { const m = topic.match(/CTA[^"“\n]{0,20}["“]([^"”]{4,160})["”]/i); if (m) cta = m[1].trim(); }
  if (product.length > 60) throw new Error('Nama produk paling banyak 60 karakter.');
  if (cta.length > 200) throw new Error('CTA paling banyak 200 karakter.');
  return { product, cta };
}

// Bagaimana Jika only: the character, the personal object and the twist from the form (all optional: the agent picks them, and
// writes them into beats.json, when they are empty); research: whether the agent may look up facts on the web (default no);
// scenario: the kind of scenario (the form's choice, else what the title suggests); cta: the spoken call to follow (default
// G.WHATIF_CTA); channel: the channel name on the end card (optional)
function whatifFacts(form = {}) {
  const one = (k, max, name) => { const v = String(form[k] || '').replace(/\s+/g, ' ').trim(); if (v.length > max) throw new Error(`${name} paling banyak ${max} karakter.`); return v; };
  const sc = String(form.scenario || '').trim().toUpperCase();
  if (sc && !G.isScenario(sc)) throw new Error(`Jenis skenario harus salah satu dari ${G.SCENARIO_IDS.join(' / ')}.`);
  // a topic from "Buatkan 3 topik" carries the formula's lines "Objek: …" and "CTA: …": they fill the empty fields
  const fromTopic = (k, max) => { const m = String(form.topic || '').match(new RegExp(`(?:^|\\n)\\s*${k}\\s*:\\s*([^\\n]+)`, 'i')), v = m ? m[1].replace(/\s+/g, ' ').trim() : ''; return v.length <= max ? v : ''; };
  return { character: one('character', 40, 'Karakter'), object: one('object', 40, 'Objek personal') || fromTopic('Objek', 40), twist: one('twist', 200, 'Twist'), research: form.research === true || form.research === 'true',
    scenario: sc || G.scenarioFor(form.title), cta: one('cta', 120, 'CTA') || fromTopic('CTA', 200) || G.WHATIF_CTA, channel: one('channel', 40, 'Nama channel') };
}

// the file Render Studio writes into the new film's folder. visual: the plan of visual.cjs planVisual (Doodle Cerita films); the
// visual lint (tools/visual_lint.mjs --save) adds the signature the finished film really has
function beatsFile(v, { visual = null } = {}) {
  const genre = G.isGenre(v.genre) ? v.genre : 'edukasi';
  const call = genre === G.WHATIF ? splitCta(v.cta || G.WHATIF_CTA) : { ask: '' };
  const f = { version: 1, genre, gaya: 'ngobrol', dur: v.dur, cps: CPS, hook_by: HOOK, beats: beatSheet(genre, v.dur, { ask: !!call.ask }) };
  if (genre === 'marketing') { f.product = v.product || ''; f.cta = v.cta || ''; }
  if (genre === G.WHATIF) {
    f.scenario = G.isScenario(v.scenario) ? v.scenario : G.scenarioFor(v.title); f.character = v.character || ''; f.object = v.object || ''; f.twist = v.twist || '';
    if (call.ask) f.ask = call.ask;               // said at the end of the penutup, with no buttons on screen
    if (v.title) f.title = v.title;                // the lint's hook check reads the premise and its domain from it
    f.cta = call.cta; f.channel = v.channel || ''; f.research = !!v.research;
  }
  if (visual) f.visual = { plan: visual.plan, ending_plan: visual.ending, at: visual.at || '' };
  return f;
}

module.exports = { RATE, FILL, MIN_DUR, MAX_DUR, beatSheet, splitCta, beatsFile, marketingFacts, whatifFacts, SHEETS, CPS, HOOK };
