#!/usr/bin/env node
// Script lint (brief level 2): checks a film's script, films/<film>/lines.json, against its rubric before any voice is made.
//   node tools/script_lint.mjs films/<film> [--json]      exit 1 on FAIL (SCRIPT_STRICT=0: report only, exit 0)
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
// It adds to narration_coverage.py, readcheck and the ASR check; it replaces none. No dependencies, nothing written.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
const LIMITS = { hook: 3, overLength: 1.3, takeawayWords: 14 };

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
    if (t0 != null && (!best || m > best.m)) best = { m, t0, vo };
  }
  return best;
}

export function lintScript(dir) {
  const checks = [], add = (id, status, detail) => checks.push({ id, status, detail });
  const lines = readJson(path.join(dir, 'lines.json'));
  if (!Array.isArray(lines) || !lines.length) return { status: 'NONE', checks: [{ id: 'lines', status: 'NONE', detail: 'tidak ada lines.json' }], lines: 0, genre: null };
  const text = l => String(l.text ?? l.zh ?? '');
  const sheet = readJson(path.join(dir, 'beats.json'));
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

  const status = checks.some(c => c.status === 'FAIL') ? 'FAIL' : checks.some(c => c.status === 'WARN') ? 'WARN' : 'PASS';
  return { status, genre, lines: lines.length, checks };
}

// CLI
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2], json = process.argv.includes('--json');
  if (!dir || !fs.existsSync(dir)) { console.error('usage: node tools/script_lint.mjs films/<film> [--json]'); process.exit(2); }
  const r = lintScript(dir), strict = process.env.SCRIPT_STRICT !== '0';
  if (json) console.log(JSON.stringify(r));
  else {
    console.log(`SCRIPT ${r.status} · ${r.lines} baris${r.genre ? ' · ' + r.genre : ''} · ${path.basename(path.resolve(dir))}`);
    for (const c of r.checks) console.log(`  ${c.status.padEnd(4)} ${c.id.padEnd(8)} ${c.detail}`);
    if (r.status === 'FAIL') console.log(strict ? 'script lint: FAIL (SCRIPT_STRICT=0 to report only)' : 'script lint: FAIL reported, going on (SCRIPT_STRICT=0)');
  }
  process.exit(r.status === 'FAIL' && strict ? 1 : 0);
}
