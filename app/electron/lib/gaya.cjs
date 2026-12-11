// Gaya ngobrol: every new film's narration is spoken Indonesian, as one talks to a friend (the owner's default, not an option). The
// word lists live here once: topics.cjs checks every "Buatkan 3 topik" option with them, brief.cjs tells the film's agent, and
// tools/script_lint.mjs warns about a script that breaks them. Pure.

const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[“”"'‘’«»]/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
const uniq = l => [...new Set(l)];

// the owner's words of a chat with a friend, then more of the same kind (never a word the seven-step formula itself says, such as
// "cuma", "kalau" or "bakal" in its CTA: the CTA is left out of the count)
const NGOBROL = ['nggak', 'bayangin', 'nah', 'bakal', 'lakuin', 'kelihatan', 'numpuk', 'aja', 'gara-gara', 'pas', 'sih', 'dong', 'gitu'];
const SANTAI = [...NGOBROL, 'kok', 'deh', 'lho', 'loh', 'banget', 'kayak', 'udah', 'bikin', 'soalnya', 'makanya', 'emang', 'gimana', 'doang', 'eh', 'kan', 'biar', 'jalanin', 'ngapain', 'ikutan'];
// never in a narration: stiff, bookish words, and the template opener the owner struck out
const KAKU = ['merupakan', 'adalah', 'tersebut', 'whereby', 'awalnya kamu mungkin'];
// bookish words that pass now and then, but not all over a script
const BAKU = ['tidak', 'ialah', 'yakni', 'apabila', 'oleh karena itu', 'dikarenakan', 'sebagaimana', 'telah', 'hal ini', 'namun', 'sehingga', 'terhadap', 'dapat', 'melainkan', 'hanya saja'];
const MIN_SANTAI = 4, MAX_BAKU = 3;
// a short script needs fewer: 2 for a 30 s film's few lines, 4 from about 650 characters
const minSantai = text => Math.max(2, Math.min(MIN_SANTAI, Math.round(String(text || '').length / 180)));

// each phrase of the list found in a text, and how often
const hits = (text, list) => { const t = ` ${norm(text)} `; return list.map(w => ({ w, n: (t.match(new RegExp(` ${norm(w)}(?= )`, 'g')) || []).length })).filter(x => x.n); };

// how chatty a narration is: { kaku: the banned words in it, baku: [{ w, n }], santai: the casual words in it (distinct), problems }
function gaya(text) {
  const kaku = hits(text, KAKU).map(x => x.w), baku = hits(text, BAKU), santai = hits(text, SANTAI).map(x => x.w);
  const nb = baku.reduce((a, x) => a + x.n, 0), min = minSantai(text), problems = [];
  if (kaku.length) problems.push(`kata baku kaku: ${kaku.map(w => `"${w}"`).join(', ')}`);
  if (santai.length < min) problems.push(`kurang santai: baru ${santai.length} kata lisan${santai.length ? ` (${santai.join(', ')})` : ''}, paling sedikit ${min} yang berbeda (mis. nggak, aja, sih, gara-gara, pas, bakal)`);
  if (nb > MAX_BAKU) problems.push(`terlalu baku: ${baku.map(x => `"${x.w}"${x.n > 1 ? ` ${x.n}×` : ''}`).join(', ')} (pakai bahasa lisan, mis. "nggak" untuk "tidak")`);
  return { kaku, baku, santai, problems };
}

// a fact the ear notices: a digit, a big number in words, or the word itself
const FAKTA = /\bfakta(?:nya)?\b|\d|\b(?:puluh|belas|ratus|ribu|juta|miliar|triliun|persen|seratus|seribu|sejuta)\b/;
// a myth: labelled as one ("mitosnya", "itu mitos"), then tested in that sentence or one of the three after it
const MITOS = /\bmitos(?:nya)?\b/, UJI = /\b(?:fakta(?:nya)?|nyatanya|kenyataannya|padahal|ternyata|sebenarnya|aslinya|buktinya|terbukti|penelitian|studi|riset)\b/;
const sentences = s => String(s || '').split(/(?<=[.!?…])\s+/).map(norm).filter(Boolean);
const hasFakta = text => FAKTA.test(norm(text));
// → 'ok' | 'tanpa label' (no myth named) | 'tanpa uji' (named, never tested)
function mitos(text) {
  const ss = sentences(text), at = ss.map((s, i) => (MITOS.test(s) ? i : -1)).filter(i => i >= 0);
  if (!at.length) return 'tanpa label';
  return at.some(i => ss.slice(i, i + 4).some(s => UJI.test(s))) ? 'ok' : 'tanpa uji';
}
// light humour leaves its particles in the story (the agent's rubric judges the joke itself); the penutup is serious: no joke in it
const HUMOR = /\b(?:sih|dong|deh|kok|lho|loh|kan|doang|eh|hehe|haha|masa|kocak|lucunya)\b/, CANDA = /\b(?:(?:ha){2,}|(?:he){2,}|wkwk\w*|dong|deh|lho|loh|lucu\w*|kocak|ngakak|receh|bercanda)\b/;
const humor = text => uniq(norm(text).match(new RegExp(HUMOR.source, 'g')) || []);
const canda = text => uniq(norm(text).match(new RegExp(CANDA.source, 'g')) || []);

// humour an Indonesian viewer lives with: at least one everyday touchpoint of theirs in the story; never a situation few Indonesians
// ever have (a drawer with leftover dollars)
const SENTUH = [
  ['mantan', /\bmantan(?:mu|nya)?\b/], ['grup WA/keluarga', /\b(?:grup|group) (?:wa|whatsapp|keluarga|rt|sekolah|kantor|alumni|arisan)\b/], ['tanggal tua/gaji/THR', /\b(?:tanggal (?:tua|muda)|gaji(?:an|mu|nya)?|thr)\b/],
  ['cicilan/paylater', /\b(?:cicilan(?:mu|nya)?|nyicil|paylater|pinjol|utang(?:mu)?|ngutang|kasbon)\b/], ['ojol', /\b(?:ojol|ojek|abang paket|kurir)\b/], ['warung', /\b(?:warung|warteg|warkop|tukang (?:bakso|gorengan|parkir|sayur|cilok)|abang (?:bakso|gorengan|parkir|sayur|cilok))\b/],
  ['kopi sachet/jajanan', /\b(?:kopi sachet|kopi saset|mi instan|mie instan|indomie|gorengan|seblak|bakso|cilok|nasi padang|es teh)\b/], ['ibu/arisan', /\b(?:ibu(?! kota)(?:mu|nya)?|ibu ibu|emak(?:mu)?|mama(?:mu)?|arisan|tante(?:mu)?|om om|pak rt|bu rt|tetangga(?:mu)?)\b/],
  ['token listrik', /\b(?:token listrik|galon)\b/], ['kuota internet', /\b(?:kuota|wifi tetangga)\b/], ['kondangan/mudik/lebaran', /\b(?:kondangan|mudik|lebaran|kapan nikah|ronda|kerja bakti)\b/], ['macet/jemuran', /\b(?:macet|jemuran|angkot)\b/],
];
const SENTUH_SAY = 'mantan, grup WA keluarga, tanggal tua/gajian/THR, cicilan, ojol, kopi sachet, ibu/arisan/tetangga, token listrik, kuota internet, kondangan';
const JARANG = /\b(?:sisa dollar|sisa dolar|dol+ar(?: [a-z]+){0,4} (?:laci(?:mu)?|lemari(?:mu)?|celengan(?:mu)?|bawah kasur)|simpanan dol+ar|liburan (?:ke )?luar negeri|keliling eropa|kapal pesiar|yacht|jet pribadi|main ski|perapian|thanksgiving|halloween|mesin pencuci piring)\b/;
// → { kena: [the touchpoints a text uses], jarang: the far-fetched situation in it, or '' }
function relate(text) { const t = norm(text), j = t.match(JARANG); return { kena: SENTUH.filter(([, re]) => re.test(t)).map(([say]) => say), jarang: j ? j[0] : '' }; }
// the owner's own examples, word for word
const HUMOR_BURUK = 'sisa dollar liburan di lacimu jadi berharga', HUMOR_BAGUS = 'Dan kalau mantan lewat di depan mata, deg-deganmu sekarang dua kali lipat.';

// the rule as the topic prompt says it (Bahasa Indonesia); the what-if script also needs the four parts
const RULE_ID = `Bahasa: lisan dan santai, kayak ngobrol sama teman (wajib, bukan pilihan). Pakai ${NGOBROL.map(w => `"${w}"`).join(', ')} secara alami, jangan dijejalkan; paling sedikit ${MIN_SANTAI + 2} kata yang BERBEDA dari daftar itu di setiap naskah. DILARANG: ${KAKU.map(w => `"${w}"`).join(', ')}. Tulis "nggak", bukan "tidak". Jangan pakai kata gaul berawalan "ng-" selain "nggak" (mis. "ngopi").`;
const PARTS_ID = [
  'FAKTA: satu fakta nyata yang kamu yakin benar dan sudah diakui luas, dengan angka, tahun, atau kata "faktanya". Kalau ragu, pilih fakta lain.',
  'MITOS: satu anggapan populer tentang topik ini, diberi label yang jelas ("Mitosnya …" atau "… Itu mitos."), lalu langsung diuji atau dibantah fakta tadi ("Faktanya …"). Taruh di Skenario atau Eskalasi, bukan di Twist.',
  `HUMOR: satu atau dua celetukan ringan di Skenario, Eskalasi atau Twist, yang langsung kena buat orang Indonesia: WAJIB pakai satu hal harian mereka (${SENTUH_SAY}), dan lucunya nyambung sama premis. BURUK: "${HUMOR_BURUK}" (jarang ada orang Indonesia nyimpan dollar di laci). BAGUS: "${HUMOR_BAGUS}" DILARANG situasi yang jarang dialami orang Indonesia. Jangan mengejek orang atau kelompok, jangan salin contohnya, dan jangan taruh humor di Penutup. Tulis ulang kalimat humornya persis di baris "Humor:".`,
  'PENUTUP: serius dan reflektif, TANPA humor sama sekali, tetapi tetap bahasa lisan yang sederhana.',
];
// the same for the film agent's brief (English)
const RULE_EN = `Narration style (the default for every film, never an option): spoken, relaxed Indonesian, as one talks to a friend. Use ${NGOBROL.join(', ')} where they come naturally, not crammed in; say "nggak", not "tidak". Never: ${KAKU.map(w => `"${w}"`).join(', ')}. Apart from "nggak", no slang starting with "ng-" (e.g. "ngopi").`;
const PARTS_EN = `Every script has one FACT (a number, a year or "faktanya"), one MYTH that is named as a myth ("mitosnya …", "itu mitos") and then tested or refuted by the fact (in the skenario or eskalasi, never in the twist), and light HUMOUR (one or two asides in the skenario, eskalasi or twist, never mocking people; each one uses a touchpoint of everyday life in Indonesia: ${SENTUH_SAY}; never a situation few Indonesians have. Bad: "${HUMOR_BURUK}". Good: "${HUMOR_BAGUS}". Mark its line in lines.json with "humor": true). The PENUTUP is serious and reflective, with no joke at all; the personal object of the hook comes back there. The fact has its FACTS.md row (type "fakta", with a source you know); if the topic's fact is one you are not sure is true, replace it and its myth with a pair you are sure of.`;

// outside the economy the dollar stays out of a prompt (the domain ban of domain.cjs): another far-fetched joke in its place
const umum = s => s.replace(`"${HUMOR_BURUK}" (jarang ada orang Indonesia nyimpan dollar di laci)`, '"main ski di Eropa jadi makin seru" (jarang ada orang Indonesia main ski)').replace(`"${HUMOR_BURUK}"`, '"main ski di Eropa jadi makin seru"');

module.exports = { NGOBROL, SANTAI, KAKU, BAKU, MIN_SANTAI, MAX_BAKU, gaya, hasFakta, mitos, humor, canda, relate, SENTUH_SAY, HUMOR_BURUK, HUMOR_BAGUS, umum, RULE_ID, PARTS_ID, RULE_EN, PARTS_EN };
