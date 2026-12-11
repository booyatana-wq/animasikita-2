#!/usr/bin/env node
// Script lint (brief level 2): checks a film's script, films/<film>/lines.json, against its rubric before any voice is made.
//   node tools/script_lint.mjs films/<film> [--json] [--genre <id>]   exit 1 on FAIL (SCRIPT_STRICT=0: report only, exit 0)
//   --genre: lint as that genre whatever beats.json says (the beat sheet for the film's duration comes from app/electron/lib/beats.cjs)
// Reads lines.json, beats.json (the beat sheet Render Studio writes for a new film; optional), FACTS.md and, when there is one, the
// voice timeline (vo_el/ or vo/ timeline.json) for the real start of the first line. Checks:
//   beats     every required beat has a line (lines tagged "beat"), the beats in order, no unknown beat        (needs beats.json)
//   hook      the first line starts within 3 s (timeline), or is the hook beat (no timeline yet)
//   numbers   every number written with digits is in FACTS.md (FAIL); numbers in words are reported (WARN)
//   filler    no filler phrase ("di era modern ini", "semoga bermanfaat", ...)
//   product   marketing: the product name is spoken                                                     (beats.json "product")
//   cta       marketing: the exact CTA is spoken, in the cta lines                                       (beats.json "cta")
//   length    each beat's text fits its time at about 15 characters per second (WARN when > 130 %)
//   takeaway  edukasi: the takeaway is one short sentence (<= 14 words, WARN)
// Bagaimana Jika (genre "bagaimana-jika") adds, reading the voice text and each line's "screen" (words shown on screen):
//   tanya     the hook opens the what-if ("Bayangkan kamu …", "Coba bayangkan …", "Kalau kamu …", "Andaikan …", or a
//             "Bagaimana jika …?" question), said within 5 s                                                             (WARN)
//   tokoh     the viewer ("kamu") is the protagonist. A character the wizard asked for (beats.json "character") is named in
//             at least one line (never: FAIL); without one, a named third person ("Bu Tuti") warns, and so does a film
//             with neither a name nor the word kamu
//   objek     the personal object (beats.json "object") in the scenario and again in the penutup        (absent: FAIL, no return: WARN)
//   twist     a twist line exists (FAIL), reads as a contrast ("tapi", "justru", WARN) and adds no external fact (FAIL)
//   insight   the quote line ("quote": true, else the shortest insight line) has at most 14 words                       (WARN)
//   ilustrasi every spoken number has a FACTS.md row (an illustration is typed "ilustrasi" there, internal), and no line shows a
//             CONTOH label on screen: no film carries a visual CONTOH label or stamp                                     (FAIL)
//   fakta     at most 2 external facts ("fakta" rows), each with a source that is not marked unchecked                   (FAIL)
//   penutup   the film has a penutup beat (FAIL). No spoken disclaimer is asked for: an illustrative number stays honest in
//             FACTS.md (Jenis: ilustrasi), internal, and is never labelled on screen
//   framing   the hook's framing fits the kind of scenario (beats.json "scenario": KEJUTAN, KEMAMPUAN, SEJARAH_ALTERNATIF, SKALA,
//             HILANG_ADA; the kinds and their phrases are in app/electron/lib/genre.cjs). A jump in time ("besok pagi", "tiba-tiba")
//             outside KEJUTAN and HILANG_ADA: FAIL. No phrase of the kind: WARN, FAIL under SCRIPT_STRICT. The hook's framing phrase also in the hook of
//             another what-if film in films/ or of an example in docs/genre-bagaimana-jika/hooks.json: WARN ("hook monoton")
//   cta       the exact CTA (beats.json "cta") is spoken in the cta beat, the last of the film: else WARN, FAIL under SCRIPT_STRICT.
//             With a question to the viewer (beats.json "ask"): it is said in the penutup, not in the cta (the buttons come with the cta)
// and five style checks of the viewer's point of view, WARN only (SCRIPT_STRICT does not make them FAIL, for now); the cta beat
// does not count for any of them (its fixed sentence says "kamu" in every film):
//   pov_kamu        the narration says "kamu" at least twice
//   hook_imajinatif the hook opens with bayangkan, coba, kalau kamu or andaikan, or with "bagaimana jika" in a hook that says kamu
//   sensory         a sensory moment: kamu lihat / melihat, dengar / mendengar, rasakan / merasakan, cek, buka or pegang, with at
//                   most one word between ("kamu mulai merasakan")
//   dramatis        a dramatic turn: eh tunggu, tapi coba tebak, dan yang aneh, tapi tunggu, anehnya, or a what-if transition that turns the story
//   penutup_tanya   the film ends on a question to the viewer: a "?" said in the penutup or in the cta (the one exception to
//                   the cta not counting)
// opts.strict (default: SCRIPT_STRICT is not 0) decides those WARN-or-FAIL checks; opts.root is the repository root the hooks of the
// other what-if films are read from (default: the one this file is in); opts.others ([{ name, text }]) replaces those hooks.
// A film made with the chat style (beats.json "gaya": "ngobrol") adds WARN-only checks: gaya_ngobrol (spoken words, no stiff ones), and
// for Bagaimana Jika: mitos (named, then tested), fakta_isyarat, humor (particles), humor_relate (the joke, a line marked "humor": true or any
// of the story, uses a touchpoint of everyday life in Indonesia) and penutup_serius (no joke in the penutup). Such a what-if also gets
// hook_kausal (hook.cjs): the hook discovers the premise through a fitting channel, or asks about it directly; else WARN, FAIL under SCRIPT_STRICT.
// FACTS.md rows are read from its tables: the "Angka" cell (else the first) holds the numbers, "Jenis" says ilustrasi or fakta (a
// table without that column: a row that says ilustrasi, pengandaian or contoh is an illustration, any other row an external fact).
// It adds to narration_coverage.py, readcheck and the ASR check; it replaces none. No dependencies, nothing written.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const FILLER = ['di era modern ini', 'di zaman sekarang ini', 'tahukah kamu', 'tahukah anda', 'semoga bermanfaat', 'yuk simak', 'mari kita simak',
  'jangan lupa like', 'jangan lupa subscribe', 'pada kesempatan kali ini', 'tanpa basa-basi', 'seperti yang kita ketahui', 'sebagaimana kita tahu'];
// numbers said in words ("lima belas", "tiga ratus ribu") → their values; a lone "satu" or "se-" is left out ("satu karung" is "a sack")
const UNIT = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9 };
const ONE = { sepuluh: 10, sebelas: 11, seratus: 100 }, BIG = { ribu: 1e3, juta: 1e6, miliar: 1e9, triliun: 1e12 }, SBIG = { seribu: 1e3, sejuta: 1e6 };
export function wordNumbers(s) {
  const out = []; let words = [], total = 0, grp = 0, last = 0;
  const end = () => { const v = total + grp; if (words.length && !(words.length === 1 && words[0] === 'satu')) out.push({ words: words.join(' '), value: v }); words = []; total = grp = last = 0; };
  // a run of number words ends at punctuation ("lima belas, tiga ratus" is two numbers): '' ends the run at each break
  for (const w of String(s || '').split(/[,.;:!?()[\]\r\n–—]+/).flatMap(seg => [...norm(seg).split(' '), ''])) {
    if (w in UNIT) { grp += UNIT[w]; last = UNIT[w]; }
    else if (w in ONE) { grp += ONE[w]; last = 0; }
    else if (w === 'belas' && last) { grp += 10; last = 0; }
    else if (w === 'puluh' && last) { grp += last * 9; last = 0; }
    else if (w === 'ratus' && last) { grp += last * 99; last = 0; }
    else if (w in BIG && (grp || words.length)) { total += (grp || 1) * BIG[w]; grp = 0; last = 0; }
    else if (w in SBIG) { total += SBIG[w]; last = 0; }
    else { end(); continue; }
    words.push(w);
  }
  end();
  return out;
}
const LIMITS = { hook: 3, overLength: 1.3, takeawayWords: 14, whatifHook: 5, hookSlack: .5, cps: 15, maxFacts: 2 };
export const WHATIF = 'bagaimana-jika';
const HOOK_Q = /^(?:(?:bagaimana|gimana|apa jadinya|apa yang terjadi) (?:jika|kalau|bila|seandainya)|(?:coba )?(?:bayangkan|bayangin)|pernah (?:(?:kamu|nggak|gak|ga) )*(?:bayangin|bayangkan|kebayang)|seandainya|andaikan|andai|kalau kamu)\b/;
// the viewer's point of view (WARN-only style checks): hook openers, sensory moments, dramatic turns
export const POV = { opener: /^(?:bayangkan|bayangin|coba|pernah bayangin|kalau kamu|andaikan)\b/, whatIf: /^bagaimana jika\b/, minKamu: 2,
  sensoryRe: /\bkamu(?: [a-z]+)? (?:lihat|melihat|dengar|mendengar|rasakan|merasakan|rasain|ngerasain|cek|buka|pegang)\b/g,
  sensory: ['kamu lihat/melihat', 'kamu dengar/mendengar', 'kamu rasakan/merasakan', 'kamu cek', 'kamu buka', 'kamu pegang'],   // shown in the WARN; sensoryRe decides
  dramatis: ['eh tunggu', 'tapi coba tebak', 'dan yang aneh', 'tapi tunggu', 'anehnya',
    // the what-if transitions that turn the story (genre.cjs TRANSISI_ESKALASI and TRANSISI_TWIST)
    'di sinilah masalahnya', 'tapi ada hal yang tidak kamu duga', 'seiring waktu', 'yang tidak terduga', 'di sisi lain', 'ironisnya', 'ternyata ada yang justru',
    'di sinilah masalahnya mulai kelihatan', 'tapi ada yang nggak kamu duga', 'makin lama', 'yang nggak disangka', 'ternyata ada yang malah'] };
export const CONTRAST = ['tapi', 'tetapi', 'namun', 'justru', 'malah', 'sebaliknya', 'ternyata', 'di sisi lain', 'padahal', 'bukan', 'melainkan'];
const HONORIFIC = /\b(?:Bu|Ibu|Pak|Bapak|Mbak|Mas|Kak|Om|Tante|Mak|Nek|Kek|Bang|Teh|Cak|Ning|Dik|Mbok|Si)\s+[A-Z][a-z]+/g;
const UNCHECKED = /perlu dicek|belum (?:ter)?verifikasi|belum dicek|periksa sekali|tidak bisa diambil|tidak terverifikasi/i;

const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[“”"'‘’«»]/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
const squash = s => norm(s).replace(/\s+/g, '');
// "6.500" "6,5" "1.200.000" "25%" → canonical digit strings, as they may be written in FACTS.md
const digits = s => [...String(s).matchAll(/\d+(?:[.,]\d+)*/g)].map(m => m[0]);
const canon = n => n.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.');

function timelineStart(dir) {
  let best = null;
  for (const vo of ['vo_el', 'vo']) {
    const f = path.join(dir, vo, 'timeline.json');
    if (!fs.existsSync(f)) continue;
    const m = fs.statSync(f).mtimeMs, t = readJson(f);
    const t0 = t && Array.isArray(t.lines) && t.lines.length ? Math.min(...t.lines.map(l => +l.t0).filter(Number.isFinite)) : null;
    if (t0 != null && (!best || m > best.m)) best = { m, t0, vo, lines: t.lines };
  }
  return best;
}

// the numbers a text says: digits (canonical) and numbers in words (their values, as strings)
const numbersIn = s => [...new Set([...digits(s).map(canon), ...wordNumbers(s).map(x => String(x.value))])];
// FACTS.md's table rows: { text, angka, jenis: 'ilustrasi' | 'fakta', sumber, nums: Set, unchecked }
export function factRows(md) {
  const rows = []; let head = null;
  for (const line of String(md || '').split(/\r?\n/)) {
    if (!/^\s*\|/.test(line)) { head = null; continue; }
    const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
    if (cells.every(c => /^:?-{2,}:?$/.test(c))) continue;
    if (!head) { head = cells.map(norm); continue; }
    const col = k => head.findIndex(h => h.startsWith(k)), get = k => (col(k) >= 0 ? cells[col(k)] || '' : '');
    const angka = col('angka') >= 0 ? get('angka') : cells[0], text = cells.join(' | '), jc = norm(get('jenis'));
    const jenis = jc ? (jc.startsWith('ilustrasi') || jc.startsWith('contoh') ? 'ilustrasi' : 'fakta') : (/ilustrasi|pengandaian|\bcontoh\b/i.test(text) ? 'ilustrasi' : 'fakta');
    const sumber = col('sumber') >= 0 ? get('sumber') : text;
    rows.push({ text, angka, jenis, sumber, nums: new Set(numbersIn(angka)), unchecked: UNCHECKED.test(text) });
  }
  return rows;
}
const words = s => norm(s).split(' ').filter(Boolean);
const has = (hay, needle) => ` ${norm(hay)}`.includes(` ${norm(needle)}`);   // at a word start: "kedelai" finds "kedelainya"


// the beat sheet of a genre for a duration, from Render Studio's own module (only for --genre)
const HERE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), req = createRequire(import.meta.url);
function sheetFor(genre, dur) {
  const f = path.join(HERE, 'app', 'electron', 'lib', 'beats.cjs');
  if (!fs.existsSync(f)) throw new Error(`--genre needs ${f}`);
  return req(f).beatSheet(genre, dur);
}
// the chat style (its word lists, the fact, the myth, the humour): Render Studio's own module, else null
function gayaLib() { const f = path.join(HERE, 'app', 'electron', 'lib', 'gaya.cjs'); try { return fs.existsSync(f) ? req(f) : null; } catch { return null; } }
// the causal hook (its two forms, the channels per domain) and the domain of a title: Render Studio's own modules, else null
function hookLib() { const d = path.join(HERE, 'app', 'electron', 'lib'); try { return fs.existsSync(path.join(d, 'hook.cjs')) ? { ...req(path.join(d, 'hook.cjs')), detectDomain: req(path.join(d, 'domain.cjs')).detectDomain } : null; } catch { return null; } }
// the genre rules (the kinds of what-if scenario, their framing phrases, the default CTA): Render Studio's own module, else null
function genreLib() { const f = path.join(HERE, 'app', 'electron', 'lib', 'genre.cjs'); try { return fs.existsSync(f) ? req(f) : null; } catch { return null; } }
const same = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
const hookText = (L, text) => { const h = L.filter(l => l.beat === 'hook'); return (h.length ? h : L.slice(0, 1)).map(text).join(' '); };
// the hooks of the other what-if films (films/*: beats.json genre bagaimana-jika, or a what-if folder name) and of the examples
export function whatifHooks(root, self, GL = genreLib(), text = l => String(l.text ?? l.zh ?? '')) {
  const out = [], fd = path.join(root, 'films');
  if (!GL) return out;
  for (const name of fs.existsSync(fd) ? fs.readdirSync(fd) : []) {
    const d = path.join(fd, name), L = readJson(path.join(d, 'lines.json'));
    if (same(d, self) || !Array.isArray(L) || !L.length) continue;
    if (readJson(path.join(d, 'beats.json'))?.genre === WHATIF || GL.looksWhatIf(name.replace(/-/g, ' '))) out.push({ name: `films/${name}`, text: hookText(L, text) });
  }
  const docs = path.join(root, 'docs', 'genre-bagaimana-jika'), ex = readJson(path.join(docs, 'hooks.json'));
  if (!same(docs, self) && Array.isArray(ex)) for (const h of ex) out.push({ name: `contoh ${h.id}`, text: String(h.text || '') });
  return out;
}

export function lintScript(dir, opts = {}) {
  const checks = [], add = (id, status, detail) => checks.push({ id, status, detail });
  const lines = readJson(path.join(dir, 'lines.json'));
  if (!Array.isArray(lines) || !lines.length) return { status: 'NONE', checks: [{ id: 'lines', status: 'NONE', detail: 'tidak ada lines.json' }], lines: 0, genre: null };
  const text = l => String(l.text ?? l.zh ?? '');
  let sheet = readJson(path.join(dir, 'beats.json'));
  if (opts.genre && opts.genre !== sheet?.genre) sheet = { ...(sheet || {}), genre: opts.genre, beats: sheetFor(opts.genre, sheet?.dur || 60), relinted: sheet?.genre || 'tanpa beats.json' };
  const beats = sheet && Array.isArray(sheet.beats) ? sheet.beats : null, genre = sheet?.genre || null;
  const facts = (() => { try { return fs.readFileSync(path.join(dir, 'FACTS.md'), 'utf8'); } catch { return null; } })();
  if (lines.some(l => !text(l).trim())) add('lines', 'FAIL', `baris tanpa teks: ${lines.filter(l => !text(l).trim()).map(l => l.id).join(', ')}`);

  // beats: coverage, order, unknown ids
  if (beats) {
    const ids = beats.map(b => b.id), pos = id => ids.indexOf(id);
    const tagged = lines.filter(l => l.beat), untagged = lines.filter(l => !l.beat).map(l => l.id);
    const unknown = tagged.filter(l => pos(l.beat) < 0).map(l => `${l.id}→${l.beat}`);
    const missing = beats.filter(b => b.required && !lines.some(l => l.beat === b.id)).map(b => b.id);
    let order = null; for (let i = 1; i < tagged.length; i++) if (pos(tagged[i].beat) >= 0 && pos(tagged[i - 1].beat) > pos(tagged[i].beat)) { order = `${tagged[i - 1].id} (${tagged[i - 1].beat}) sebelum ${tagged[i].id} (${tagged[i].beat})`; break; }
    if (unknown.length || missing.length || order) add('beats', 'FAIL', [missing.length && `beat tanpa baris: ${missing.join(', ')}`, unknown.length && `beat tidak dikenal: ${unknown.join(', ')}`, order && `urutan terbalik: ${order}`].filter(Boolean).join('; '));
    else if (untagged.length) add('beats', 'WARN', `baris tanpa "beat": ${untagged.join(', ')}`);
    else add('beats', 'PASS', `${beats.length} beat terisi, urut (${lines.length} baris)`);
  } else add('beats', 'SKIP', 'tidak ada beats.json (film dibuat sebelum brief level 2)');

  // hook: the real start from the timeline, else the plan
  const tl = timelineStart(dir);
  if (tl) add('hook', tl.t0 <= LIMITS.hook ? 'PASS' : 'FAIL', `baris pertama mulai di ${tl.t0.toFixed(2)} dtk (${tl.vo}/timeline.json; batas ${LIMITS.hook} dtk)`);
  else if (beats) add('hook', lines[0].beat === 'hook' ? 'PASS' : 'FAIL', lines[0].beat === 'hook' ? 'baris pertama adalah beat hook (belum ada timeline suara)' : `baris pertama (${lines[0].id}) bukan beat hook`);
  else add('hook', 'WARN', 'belum ada timeline suara untuk mengukur hook');

  // numbers against FACTS.md
  const all = lines.map(text).join(' ');
  const nums = [...new Set(digits(all).map(canon))];
  const factNums = new Set(facts ? digits(facts).map(canon) : []), factText = norm(facts || '');
  const lost = nums.filter(n => !factNums.has(n));
  const said = wordNumbers(all), lostWords = [...new Set(said.filter(x => !factNums.has(String(x.value)) && !` ${factText} `.includes(` ${x.words} `)).map(x => `${x.words} (${x.value})`))];
  if (!nums.length && !said.length) add('numbers', 'PASS', 'tidak ada angka di naskah');
  else if (lost.length) add('numbers', 'FAIL', `${facts == null ? 'tidak ada FACTS.md; ' : ''}angka tidak tercatat di FACTS.md: ${lost.join(', ')}`);
  else if (lostWords.length) add('numbers', 'WARN', `angka berupa kata, cek FACTS.md: ${lostWords.join(', ')}`);
  else add('numbers', 'PASS', `${nums.length + said.length} angka, semua di FACTS.md`);

  // filler
  const hits = lines.flatMap(l => FILLER.filter(p => norm(text(l)).includes(norm(p))).map(p => `${l.id}: "${p}"`));
  add('filler', hits.length ? 'FAIL' : 'PASS', hits.length ? `kalimat pengisi: ${hits.join(', ')}` : 'tidak ada kalimat pengisi');

  // marketing: product and the exact CTA
  if (genre === 'marketing') {
    const product = String(sheet.product || '').trim();
    if (!product) add('product', 'WARN', 'nama produk belum diisi di beats.json');
    else add('product', squash(all).includes(squash(product)) ? 'PASS' : 'FAIL', squash(all).includes(squash(product)) ? `"${product}" diucapkan` : `"${product}" tidak diucapkan di baris mana pun`);
    const cta = String(sheet.cta || '').trim();
    const ctaLines = lines.filter(l => l.beat === 'cta'), where = ctaLines.length ? ctaLines : lines.slice(-2);
    if (!cta) add('cta', 'WARN', 'CTA belum diisi di beats.json');
    else { const ok = norm(where.map(text).join(' ')).includes(norm(cta)); add('cta', ok ? 'PASS' : 'FAIL', ok ? `CTA persis di ${where.map(l => l.id).join('+')}` : `CTA persis tidak ditemukan di ${where.map(l => l.id).join('+')}: "${cta}"`); }
  }

  // length per beat
  if (beats) {
    const over = beats.map(b => { const n = lines.filter(l => l.beat === b.id).map(text).join(' ').length; return { b, n } })
      .filter(({ b, n }) => b.max_chars && n > b.max_chars * LIMITS.overLength).map(({ b, n }) => `${b.id} ${n}/${b.max_chars} karakter`);
    add('length', over.length ? 'WARN' : 'PASS', over.length ? `terlalu panjang untuk waktunya: ${over.join(', ')}` : 'setiap beat muat di waktunya');
  }
  if (genre === 'edukasi' && beats) {
    const tk = lines.filter(l => l.beat === 'takeaway').map(text).join(' '), n = norm(tk).split(' ').filter(Boolean).length;
    if (tk) add('takeaway', n <= LIMITS.takeawayWords ? 'PASS' : 'WARN', `${n} kata (paling banyak ${LIMITS.takeawayWords})`);
  }

  // gaya_ngobrol: a film made with the chat style (beats.json "gaya": every new film) talks like a friend
  const GY = sheet?.gaya === 'ngobrol' ? gayaLib() : null;
  if (GY) chat({ lines, text, sheet, genre, add, GY });

  const strict = opts.strict ?? process.env.SCRIPT_STRICT !== '0';
  if (genre === WHATIF) whatif({ lines, text, sheet, facts, tl, add, strict, dir, root: opts.root || HERE, opts });

  const status = checks.some(c => c.status === 'FAIL') ? 'FAIL' : checks.some(c => c.status === 'WARN') ? 'WARN' : 'PASS';
  return { status, genre, lines: lines.length, checks, ...(sheet?.relinted ? { relinted: sheet.relinted } : {}) };
}

// the chat style, WARN only: spoken words; a what-if also has a fact, a myth that is named and tested, light humour in the story and
// none in the penutup. The CTA and the question before it are the formula's own words: left out.
function chat({ lines, text, sheet, genre, add, GY }) {
  const ask = norm(sheet.ask || ''), body = lines.filter(l => l.beat !== 'cta' && !(ask && norm(text(l)).includes(ask))), say = ls => ls.map(text).join(' ');
  const g = GY.gaya(say(body));
  add('gaya_ngobrol', g.problems.length ? 'WARN' : 'PASS', g.problems.length ? g.problems.join('; ') : `bahasa lisan: ${g.santai.join(', ')}`);
  if (genre !== WHATIF) return;
  const m = GY.mitos(say(body));
  add('mitos', m === 'ok' ? 'PASS' : 'WARN', m === 'ok' ? 'mitos diberi label, lalu diuji fakta' : m === 'tanpa uji' ? 'mitos disebut tetapi tidak diuji: lanjutkan dengan faktanya ("Faktanya …")' : 'tidak ada mitos berlabel ("Mitosnya …", "… itu mitos")');
  const f = body.filter(l => GY.hasFakta(text(l)));
  add('fakta_isyarat', f.length ? 'PASS' : 'WARN', f.length ? `isyarat fakta di ${f.map(l => l.id).join('+')}` : 'tidak ada isyarat fakta (angka, tahun atau "faktanya")');
  const h = GY.humor(say(body.filter(l => ['skenario', 'eskalasi', 'twist'].includes(l.beat))));
  add('humor', h.length ? 'PASS' : 'WARN', h.length ? `partikel humor: ${h.join(', ')} (lucunya dinilai agent)` : 'tidak ada isyarat humor ringan di skenario, eskalasi atau twist ("sih", "dong", "kan", …)');
  // humor_relate: the joke (the line marked "humor": true, else anywhere in the story) uses a touchpoint of everyday life in Indonesia
  const tale = body.filter(l => ['skenario', 'eskalasi', 'twist'].includes(l.beat)), marked = tale.filter(l => l.humor === true), r = GY.relate(say(marked.length ? marked : tale)), far = GY.relate(say(tale)).jarang;
  add('humor_relate', r.kena.length && !far ? 'PASS' : 'WARN', far ? `humor dari situasi yang jarang dialami orang Indonesia: "${far}"` : r.kena.length ? `hal harian Indonesia: ${r.kena.join(', ')}${marked.length ? ` (${marked.map(l => l.id).join('+')})` : ''}` : `humor belum kena buat orang Indonesia${marked.length ? ` (${marked.map(l => l.id).join('+')})` : ''}: pakai ${GY.SENTUH_SAY}`);
  const c = GY.canda(say(body.filter(l => l.beat === 'penutup')));
  add('penutup_serius', c.length ? 'WARN' : 'PASS', c.length ? `penutup harus serius, tanpa humor: "${c.join('", "')}"` : 'penutup tanpa humor');
}

// Bagaimana Jika: imagination over statistics. Voice text and on-screen words ("screen") both count as what the audience gets.
function whatif({ lines, text, sheet, facts, tl, add, strict, dir, root, opts }) {
  const seen = l => [text(l), ...(Array.isArray(l.screen) ? l.screen : l.screen ? [l.screen] : [])].join(' · ');
  const of = id => lines.filter(l => l.beat === id), list = a => a.map(l => l.id).join('+');
  const rows = factRows(facts);
  const rowsFor = n => rows.filter(r => r.nums.has(n));

  // tanya: the hook asks the what-if question, within 5 s
  const h = of('hook')[0] || lines[0], q = norm(text(h));
  const ask = HOOK_Q.test(q) && (/^(?:(?:coba )?(?:bayangkan|bayangin)|seandainya|andaikan|andai|kalau kamu)\b/.test(q) || /\?/.test(text(h)));
  const tlh = tl && Array.isArray(tl.lines) ? tl.lines.filter(x => of('hook').some(l => l.id === x.id)) : [];
  const hookEnd = tlh.length ? Math.max(...tlh.map(x => +x.t1)) : of('hook').map(text).join(' ').length / LIMITS.cps;
  const long = hookEnd > LIMITS.whatifHook + LIMITS.hookSlack, how = tlh.length ? 'timeline' : `perkiraan ${LIMITS.cps} karakter/dtk`;
  add('tanya', ask && !long ? 'PASS' : 'WARN', [ask ? `${h.id}: pembuka "${text(h).split(/[,?]/)[0].trim()}…"` : `${h.id}: hook bukan pembuka what-if ("bayangkan kamu …", "coba bayangkan …", "kalau kamu …", "andaikan …", "bagaimana jika …?")`,
    `${long ? 'terlalu lama: ' : ''}${hookEnd.toFixed(1)} dtk (${how}; batas ${LIMITS.whatifHook} dtk)`].join('; '));

  // hook_kausal: the viewer discovers the premise through a fitting channel, or the hook asks about it directly (new films: "gaya")
  const HK = sheet.gaya === 'ngobrol' ? hookLib() : null;
  if (HK) {
    const dm = HK.detectDomain(sheet.title || '').id, hk = HK.hookKind(hookText(lines, text), { title: sheet.title || '', domain: dm });
    add('hook_kausal', hk.kind ? 'PASS' : strict ? 'FAIL' : 'WARN', hk.kind ? (hk.kind === 'discovery' ? 'DISCOVERY: premisnya ditemukan lewat kanal yang masuk akal' : 'DIRECT: pertanyaan langsung ke premis') : `hook tidak kausal (${hk.why}): ${HK.fixHint(dm)}`);
  }

  // tokoh: the viewer is the protagonist; a named character only when the wizard asked for one
  const askLine = String(sheet.ask || '').trim(), isAsk = l => askLine && norm(text(l)).includes(norm(askLine));      // the question to the viewer, which always says "kamu"
  const body = lines.filter(l => l.beat !== 'cta' && !isAsk(l)), kamu = body.filter(l => /\bkamu\b/.test(norm(text(l))));
  const asked = String(sheet.character || '').trim();
  if (asked) {
    const named = lines.filter(l => has(seen(l), asked));
    if (!named.length) add('tokoh', 'FAIL', `"${asked}" (beats.json) tidak disebut di baris mana pun`);
    else add('tokoh', 'PASS', `"${asked}" (diminta di wizard) di ${named.length} baris (${list(named)})`);
  } else {
    const c = new Map(); for (const l of lines) for (const m of new Set(seen(l).match(HONORIFIC) || [])) c.set(m, [...(c.get(m) || []), l]);
    const third = [...c].sort((a, b) => b[1].length - a[1].length);
    if (third.length) add('tokoh', 'WARN', `tokoh ketiga bernama ${third.map(([n, ls]) => `"${n}" (${list(ls)})`).join(', ')} tanpa diminta di wizard: penonton ("kamu") yang jadi tokoh utama`);
    else add('tokoh', kamu.length ? 'PASS' : 'WARN', kamu.length ? `penonton tokohnya: "kamu" di ${list(kamu)}, tanpa tokoh ketiga bernama` : 'tidak ada tokoh: tanpa nama dan tanpa "kamu" di narasi');
  }

  // objek: the personal object, set up early and back in the penutup
  const obj = String(sheet.object || '').trim(), end = of('penutup');
  if (!obj) add('objek', 'WARN', 'objek personal belum diisi di beats.json ("object")');
  else {
    const where = lines.filter(l => has(seen(l), obj)), early = where.filter(l => !end.includes(l)), back = where.filter(l => end.includes(l));
    if (!where.length) add('objek', 'FAIL', `"${obj}" tidak muncul di naskah`);
    else add('objek', early.length && back.length ? 'PASS' : 'WARN', early.length && back.length ? `"${obj}" di ${list(early)}, kembali di penutup ${list(back)}` : `"${obj}" ${back.length ? 'baru muncul di penutup' : `tidak kembali di penutup (ada di ${list(early)})`}`);
  }

  // twist: there, a contrast, not one more fact
  const tw = of('twist'), twt = norm(tw.map(text).join(' '));
  if (!tw.length) add('twist', 'FAIL', 'twist hilang: tidak ada baris beat "twist" (pihak yang justru untung, sebagai kontras)');
  else {
    const facty = [...new Set(tw.flatMap(l => numbersIn(text(l))).filter(n => rowsFor(n).some(r => r.jenis === 'fakta')))];
    const contrast = CONTRAST.filter(w => ` ${twt} `.includes(` ${w} `));
    if (facty.length) add('twist', 'FAIL', `twist berisi fakta tambahan (${facty.join(', ')}), bukan kontras`);
    else add('twist', contrast.length ? 'PASS' : 'WARN', contrast.length ? `kontras di ${list(tw)} ("${contrast[0]}")` : `${list(tw)} tanpa kata kontras ("tapi", "justru", "malah", …)`);
  }

  // insight: the quotable line
  const ins = of('insight');
  if (!ins.length) add('insight', 'FAIL', 'tidak ada baris insight');
  else {
    const qt = ins.find(l => l.quote) || [...ins].sort((a, b) => words(text(a)).length - words(text(b)).length)[0], n = words(text(qt)).length;
    add('insight', n <= LIMITS.takeawayWords ? 'PASS' : 'WARN', `${qt.id}${qt.quote ? ' (quote)' : ''}: ${n} kata (paling banyak ${LIMITS.takeawayWords})`);
  }

  // ilustrasi: every number has its row in FACTS.md (internal); nothing on screen labels a number CONTOH
  const bad = [], illus = [];
  for (const l of lines) for (const n of numbersIn(text(l))) {
    const rs = rowsFor(n);
    if (!rs.length) bad.push(`${l.id}: ${n} tanpa entri FACTS.md`);
    else if (rs.every(r => r.jenis === 'ilustrasi')) illus.push(`${l.id}: ${n}`);
  }
  for (const l of lines) for (const sc of [].concat(l.screen || [])) if (/\bcontoh\b/i.test(String(sc))) bad.push(`${l.id}: label "${String(sc).trim()}" di layar (angka ilustrasi tidak diberi label CONTOH; cukup FACTS.md jenis ilustrasi)`);
  if (facts == null && lines.some(l => numbersIn(text(l)).length)) add('ilustrasi', 'FAIL', 'tidak ada FACTS.md untuk angka di naskah');
  else add('ilustrasi', bad.length ? 'FAIL' : 'PASS', bad.length ? bad.join('; ') : illus.length ? `${illus.length} angka ilustrasi, semua di FACTS.md jenis ilustrasi, tanpa label layar (${illus.join(', ')})` : 'tidak ada angka ilustrasi');

  // fakta: at most two external facts, each sourced and checked
  const fk = rows.filter(r => r.jenis === 'fakta'), short = r => r.angka.replace(/\s+/g, ' ').slice(0, 40);
  const noSrc = fk.filter(r => !r.sumber.trim() || /^[-–—]$/.test(r.sumber.trim())), unc = fk.filter(r => r.unchecked);
  const why = [fk.length > LIMITS.maxFacts && `${fk.length} fakta eksternal (paling banyak ${LIMITS.maxFacts}: ${fk.map(short).join('; ')})`,
    noSrc.length && `tanpa sumber: ${noSrc.map(short).join('; ')}`, unc.length && `sumber belum terverifikasi: ${unc.map(short).join('; ')}`].filter(Boolean);
  add('fakta', why.length ? 'FAIL' : 'PASS', why.length ? why.join('; ') : `${fk.length} fakta eksternal, bersumber`);

  const soft = strict ? 'FAIL' : 'WARN', GL = genreLib();
  // penutup: there; no spoken disclaimer (an illustrative number is honest in FACTS.md, internal)
  if (!end.length) add('penutup', 'FAIL', 'tidak ada baris beat "penutup"');
  else add('penutup', 'PASS', `penutup di ${list(end)}${illus.length ? `; ${illus.length} angka ilustrasi dicatat di FACTS.md, tanpa disclaimer lisan` : ''}`);
  // framing: the signature stays, the framing follows the kind of scenario
  if (!GL) add('framing', 'SKIP', 'app/electron/lib/genre.cjs tidak ada: jenis skenario tidak bisa diperiksa');
  else {
    const hk = hookText(lines, text), pad = ` ${norm(hk)} `;
    const found = ps => { const f = [...new Set(ps)].filter(p => pad.includes(` ${p} `)); return f.filter(p => !f.some(q => q !== p && ` ${q} `.includes(` ${p} `))); };
    const sc = GL.scenarioOf(String(sheet.scenario || '').toUpperCase()), hard = [], weak = [];
    let jumps = found(GL.TIME_JUMP);
    let fit = [];
    if (!sc) weak.push(`jenis skenario belum diisi di beats.json ("scenario": ${GL.SCENARIO_IDS.join(' | ')})`);
    else {
      const onset = p => sc.onset && (p.startsWith('mulai ') || pad.includes(` mulai ${p} `));   // KEMAMPUAN: "mulai detik ini kamu bisa …"
      if (!sc.jump) jumps = jumps.filter(p => !onset(p));
      if (!sc.jump && jumps.length) hard.push(`frasa lompat waktu "${jumps.join('", "')}" pada jenis ${sc.id} (lompat waktu hanya boleh untuk ${GL.SCENARIOS.filter(x => x.jump).map(x => x.id).join(' dan ')})`);
      fit = found(sc.marks);
      if (sc.year) fit.push(...(norm(hk).match(/\b1\d{3}\b/g) || []));
      if (sc.personal && !found(sc.personal).length) fit = [];
      if (!fit.length) weak.push(`framing tidak cocok jenis ${sc.id}: ${sc.hint}`);
    }
    // hook monoton: a framing phrase of this hook in the hook of another what-if film or example
    const others = opts.others || whatifHooks(root, dir, GL, text);
    const mine = found([...GL.TIME_JUMP, ...GL.SCENARIOS.flatMap(x => x.marks)]).filter(p => !GL.GENERIC.includes(p));
    const dup = mine.map(p => ({ p, in: others.filter(o => ` ${norm(o.text)} `.includes(` ${p} `)).map(o => o.name) })).filter(x => x.in.length);
    const mono = dup.map(x => `hook monoton: "${x.p}" juga di ${x.in.join(', ')}`);
    const st = hard.length ? 'FAIL' : weak.length && sc ? soft : weak.length || mono.length ? 'WARN' : 'PASS';
    add('framing', st, st === 'PASS' ? `${sc.id}: "${fit[0]}"${jumps.length ? ` (lompat waktu "${jumps[0]}" boleh)` : ''}` : [...hard, ...weak, ...mono].join('; '));
  }

  // cta: the exact call to follow, spoken, in the last beat
  const want = String(sheet.cta || GL?.WHATIF_CTA || '').trim(), cl = of('cta'), last = lines[lines.length - 1];
  const ids = Array.isArray(sheet.beats) ? sheet.beats.map(b => b.id) : [], spoken = cl.filter(l => norm(text(l)).includes(norm(want)));
  let miss = '';
  if (!cl.length) miss = `CTA hilang: tidak ada baris beat "cta" di akhir film ("${want}")`;
  else if (!spoken.length) miss = cl.some(l => norm(seen(l)).includes(norm(want))) ? `CTA hanya tampil di layar, tidak diucapkan (${list(cl)})` : `CTA persis tidak diucapkan di ${list(cl)}: "${want}"`;
  else if (last.beat !== 'cta' || (ids.length && ids[ids.length - 1] !== 'cta')) miss = `CTA bukan beat terakhir (baris terakhir ${last.id}${last.beat ? ' → ' + last.beat : ''})`;
  else if (askLine && cl.some(l => text(l).includes('?'))) miss = `pertanyaan ke penonton ada di beat cta (${list(cl.filter(l => text(l).includes('?')))}): pindahkan ke akhir penutup, supaya tombol FOLLOW/SUBSCRIBE tidak muncul saat narator masih bertanya`;
  else if (askLine && !of('penutup').some(isAsk)) miss = `pertanyaan penutup tidak diucapkan di beat penutup: "${askLine}"`;
  add('cta', miss ? soft : 'PASS', miss || `CTA persis diucapkan di ${list(spoken)} (beat terakhir)`);

  // the viewer's point of view: WARN only, whatever SCRIPT_STRICT says (for now)
  const said = norm(body.map(text).join(' ')), pd = ` ${said} `, n = (said.match(/\bkamu\b/g) || []).length;
  add('pov_kamu', n >= POV.minKamu ? 'PASS' : 'WARN', `"kamu" ${n}× di narasi${kamu.length ? ` (${list(kamu)})` : ''}; paling sedikit ${POV.minKamu}, tanpa beat cta`);
  const hq = norm(text(h)), op = (hq.match(POV.opener) || [])[0] || (POV.whatIf.test(hq) && /\bkamu\b/.test(hq) ? 'bagaimana jika' : '');
  add('hook_imajinatif', op ? 'PASS' : 'WARN', op ? `${h.id} diawali "${op}"${POV.opener.test(hq) ? '' : ' dengan "kamu"'}` : `${h.id} tidak diawali bayangkan / coba / kalau kamu / andaikan, atau "bagaimana jika" dengan "kamu" ("${text(h).split(/[,?]/)[0].trim()}…")`);
  const where = ps => ps.filter(p => pd.includes(` ${p} `)).map(p => `"${p}" di ${list(body.filter(l => ` ${norm(text(l))} `.includes(` ${p} `)))}`);
  const sen = [...new Set(said.match(POV.sensoryRe) || [])].map(p => `"${p}" di ${list(body.filter(l => ` ${norm(text(l))} `.includes(` ${p} `)))}`), dra = where(POV.dramatis);
  add('sensory', sen.length ? 'PASS' : 'WARN', sen.length ? sen.join(', ') : `tidak ada momen indrawi (${POV.sensory.join(', ')})`);
  add('dramatis', dra.length ? 'PASS' : 'WARN', dra.length ? dra.join(', ') : `tidak ada belokan dramatis (${POV.dramatis.join(', ')})`);
  const tail = [...(end.length ? end : body.slice(-1)), ...lines.filter(l => l.beat === 'cta')], asks = tail.filter(l => text(l).includes('?'));
  add('penutup_tanya', asks.length ? 'PASS' : 'WARN', asks.length ? `pertanyaan ke penonton di ${list(asks)}${asks[0].beat === 'cta' ? ' (cta)' : ''}: "${text(asks[0]).split(/(?<=[.!?])\s+/).find(x => x.includes('?')).trim()}"` : `${tail.length ? list(tail) : 'penutup'} tanpa pertanyaan ke penonton ("?")`);
}

// CLI
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2], json = process.argv.includes('--json'), gi = process.argv.indexOf('--genre'), genre = gi > 0 ? process.argv[gi + 1] : null;
  if (!dir || !fs.existsSync(dir) || (gi > 0 && !genre)) { console.error('usage: node tools/script_lint.mjs films/<film> [--json] [--genre <id>]'); process.exit(2); }
  const strict = process.env.SCRIPT_STRICT !== '0', r = lintScript(dir, { genre, strict });
  if (json) console.log(JSON.stringify(r));
  else {
    console.log(`SCRIPT ${r.status} · ${r.lines} baris${r.genre ? ' · ' + r.genre : ''}${r.relinted ? ` (diperiksa sebagai ${r.genre}; beats.json: ${r.relinted})` : ''} · ${path.basename(path.resolve(dir))}`);
    for (const c of r.checks) console.log(`  ${c.status.padEnd(4)} ${c.id.padEnd(8)} ${c.detail}`);
    if (r.status === 'FAIL') console.log(strict ? 'script lint: FAIL (SCRIPT_STRICT=0 to report only)' : 'script lint: FAIL reported, going on (SCRIPT_STRICT=0)');
  }
  process.exit(r.status === 'FAIL' && strict ? 1 : 0);
}
