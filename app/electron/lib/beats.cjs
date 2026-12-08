// Brief level 2: the beat sheet per genre and duration. Render Studio writes it as films/<slug>/beats.json when the wizard creates a
// film; the agent writes one line (or more) of lines.json per beat, tagged with "beat"; tools/script_lint.mjs checks the script against
// it (every required beat filled, in order, the hook in the first 3 s, the product and the exact CTA, the length per beat). Pure.
const G = require('./genre.cjs');

const CPS = 15;                    // planning rate, characters of speech per second (the brief's rule of thumb)
const FILL = .95;                  // narration time per beat (T1 coverage >= 85 %, short breaths between lines)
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
};

const r1 = x => Math.round(x * 10) / 10;

// the beat sheet for a genre and a duration: [{ id, fn, label, hint, t: [start, end], max_chars, required, emo? }]
function beatSheet(genre, dur) {
  const g = G.isGenre(genre) ? genre : 'edukasi', sh = SHEETS[g], D = Number(dur);
  if (!(D >= 10 && D <= 600)) throw new Error('duration out of range');
  const hookEnd = r1(Math.max(HOOK + .6, .12 * D));
  const rest = sh.beats.filter(b => !b.min || D >= b.min), wsum = rest.reduce((s, b) => s + b.w, 0);
  const out = [{ id: 'hook', fn: sh.hook.fn, label: sh.hook.label, hint: sh.hook.hint, t: [0, hookEnd], max_chars: Math.round(hookEnd * CPS * FILL), required: true }];
  let t = hookEnd;
  rest.forEach((b, i) => {
    const end = i === rest.length - 1 ? D : r1(t + (D - hookEnd) * b.w / wsum);
    const x = { id: b.id, fn: b.fn, label: b.label, hint: b.hint, t: [r1(t), r1(end)], max_chars: Math.round((end - t) * CPS * FILL), required: true };
    if (b.emo) x.emo = b.emo;
    out.push(x); t = end;
  });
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

// the file Render Studio writes into the new film's folder
function beatsFile(v) {
  const genre = G.isGenre(v.genre) ? v.genre : 'edukasi';
  const f = { version: 1, genre, dur: v.dur, cps: CPS, hook_by: HOOK, beats: beatSheet(genre, v.dur) };
  if (genre === 'marketing') { f.product = v.product || ''; f.cta = v.cta || ''; }
  return f;
}

module.exports = { beatSheet, beatsFile, marketingFacts, SHEETS, CPS, HOOK };
