// "Buatkan 3 topik": a quick, cheap headless call (claude -p --model sonnet, no tools) that turns the wizard's title, duration and
// style and TUJUAN KONTEN (genre) into three numbered topic briefs in Bahasa Indonesia; and the parser that reads them back, tidy or messy. Pure, except run().
const { spawn } = require('child_process');
const fs = require('fs');
const { tier } = require('./brief.cjs');
const G = require('./genre.cjs');
const D = require('./domain.cjs');
const { command, agentEnv } = require('./agent.cjs');

const MODEL = 'sonnet';                                               // cheaper on the Pro quota than the film agent's default
const TIMEOUT_S = 60;

// the title's domain for this genre: a marketing film sells something, so it is always the economy; any other genre takes the
// domain of its title (domain.cjs)
function topicDomain(title, genre) {
  if (genre === 'marketing') { const e = D.DOMAINS.find(d => d.id === D.ECONOMY); return { id: e.id, label: e.label, setting: e.setting, objects: e.objects, hits: [], economy: true }; }
  return D.detectDomain(title);
}

// the prompt: title, duration, style and genre in; exactly three numbered options out, each carrying the genre's required parts.
// Step 1 is the title's domain (detected here, given to the model with its setting, its objects and, outside the economy, the ban).
function topicPrompt({ title, dur, style, genre }) {
  const t = tier(dur), flat = style && style.slug === 'kafekita-flat', doodle = style && style.slug === 'doodle-cerita';
  const g = G.isGenre(genre) ? genre : G.defaultGenre(style), dom = topicDomain(title, g);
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
  if (g === G.WHATIF) L.push(D.STYLE_ONLY);
  L.push('');
  L.push('Tahap 2, tulis topiknya.');
  L.push(`Tulis TEPAT 3 opsi brief topik yang berbeda sudut pandangnya. Setiap opsi 3 sampai 5 kalimat padat dan WAJIB memuat isi wajib ${G.labelOf(g)}:`);
  const parts = [...G.topicRubric(g, style, dom),
    `benda dan aksi konkret yang harus terlihat (${G.objectRule(style, dom)});`,
    `nada santai (tanpa kata gaul berawalan "ng-" seperti "ngopi"), dan isi yang cukup padat untuk ${dur} detik, tidak lebih.`];
  parts.forEach((p, i) => L.push(`${i + 1}) ${p}`));
  for (const b of G.TOPIC_BANS) L.push(b);
  if (g === G.WHATIF) L.push(`Bagaimana Jika adalah skenario hipotetis: jangan menulis laporan statistik dan jangan mengutip data yang tidak pasti. Penonton ("kamu") adalah tokohnya: jangan menulis tokoh ketiga bernama. Akhiri setiap opsi dengan "Objek: <objek personal penonton>; Twist: <${dom.economy ? 'pihak yang justru untung' : 'yang justru berkembang atau diuntungkan'}>."`);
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

const MAX_OPT = 1200;
// tidy one option: no markdown, no "Opsi 1:" label, one paragraph
function clean(s) {
  return String(s)
    .replace(/```[a-z]*|```/gi, ' ')
    .replace(/\*\*|__|(^|\s)[*_](?=\S)|(?<=\S)[*_](?=\s|$)/g, '$1')
    .replace(/^\s*(?:opsi|pilihan|option|topik)\s*\d*\s*[:.\-–—)]\s*/i, '')
    .replace(/^\s*[-–—:]\s*/, '')
    .replace(/\s+/g, ' ').trim().slice(0, MAX_OPT).trim();
}
// "1. …", "1) …", "**1.** …", "### Opsi 1", "Opsi 2: …", "Pilihan 3 —" at the start of a line opens an option
const HEAD = /^\s*(?:#{1,6}\s*)?(?:[*_]{1,2})?\s*(?:(?:opsi|pilihan|option|topik)\s*)?([1-9])\s*(?:[*_]{1,2})?\s*(?:[.):\-–—]|(?=\s*$))(?:[*_]{1,2})?\s*(.*)$/i;
// the model's text → { ok, options: [≤ 3 strings], count, error }. ok only when there are three usable options.
function parseTopics(text) {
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
  let list = opts.map(o => clean(o.join(' '))).filter(o => o.length >= 20);
  if (list.length < 2) {                                              // no numbering: paragraphs separated by blank lines
    const paras = src.split(/\n\s*\n/).map(clean).filter(o => o.length >= 40 && !/:$/.test(o));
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
function run(cli, input, { cwd, timeoutS = TIMEOUT_S, base = process.env } = {}) {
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
      finish(parseTopics(r.text));
    });
  });
}

// "Buatkan 3 topik" with the domain rule enforced: one call; when an option uses a banned word (warung, petani, karung, papan
// harga, dolar) outside the economy, one more call with a correction; whatever still breaks the ban is dropped. Resolves the
// run() result plus { domain: { id, label, hits }, retried, dropped: [the words of each dropped option] }.
async function suggest(cli, { title, dur, style, genre }, opts = {}) {
  const g = G.isGenre(genre) ? genre : G.defaultGenre(style), dom = topicDomain(title, g), prompt = topicPrompt({ title, dur, style, genre: g });
  const info = { domain: { id: dom.id, label: dom.label, hits: dom.hits }, retried: false, dropped: [] };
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

module.exports = { topicPrompt, topicDomain, topicArgs, parseTopics, resultText, run, suggest, clean, MODEL, TIMEOUT_S };
