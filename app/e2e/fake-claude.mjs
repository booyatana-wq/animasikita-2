// A stand-in for the Claude Code CLI in the wizard's e2e: no network, no credits. Render Studio runs it through Electron's Node.
//   fake-claude.mjs --version | auth status | -p ... (brief on stdin, stream-json out)
// For -p it checks the brief and its own environment, streams a few agent events slowly (so the live log can be seen), and writes a
// tiny film into $STUDIO_ROOT/films/<slug>/ whose build.sh only reports SUBF/TTS and writes a timeline and an MP4.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const out = o => process.stdout.write(JSON.stringify(o) + '\n');
const sleep = ms => new Promise(r => setTimeout(r, ms));
if (args[0] === '--version') { console.log('9.9.9 (fake Claude Code for e2e)'); process.exit(0); }
if (args[0] === 'auth' && args[1] === 'status') { console.log(JSON.stringify({ loggedIn: true, authMethod: 'claude.ai', apiProvider: 'firstParty', subscriptionType: 'pro' })); process.exit(0); }
if (!args.includes('-p')) { console.error('fake-claude: unsupported', args.join(' ')); process.exit(2); }

let brief = ''; for await (const c of process.stdin) brief += c;

// "Buatkan 3 topik": -p --model sonnet --output-format json --tools "" … ; one JSON result. The title picks the case:
// GAGAL → an error result, LAMBAT → too slow (the e2e sets a short timeout), DUA → only two options; otherwise messy output on the
// first call and tidy, different options on the next (Ulangi). It checks its own arguments, environment and folder first.
if (args.includes('--output-format') && args[args.indexOf('--output-format') + 1] === 'json') {
  const res = (result, is_error = false) => { process.stdout.write(JSON.stringify({ type: 'result', subtype: 'success', is_error, duration_ms: 1500, result, session_id: 'x' }) + '\n'); process.exit(is_error ? 1 : 0); };
  const title = (brief.match(/Judul film: (.+)/) || [])[1] || '', dur = (brief.match(/Durasi: (\d+) detik/) || [])[1] || '?', style = ((brief.match(/Gaya visual: ([^(.\n]+)/) || [])[1] || '?').trim();
  const genre = ((brief.match(/Tujuan konten: ([^.\n]+)/) || [])[1] || '?').trim();
  const problems = [];
  if (args[args.indexOf('--model') + 1] !== 'sonnet') problems.push('model');
  if (!args.includes('--tools') || args[args.indexOf('--tools') + 1] !== '') problems.push('tools');
  if (!args.includes('--no-session-persistence')) problems.push('session');
  if (['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ELEVENLABS_API_KEY'].some(k => process.env[k])) problems.push('env');
  if (path.basename(process.cwd()) !== 'topic-cwd') problems.push('cwd');
  const whatif = /RUMUS 7 LANGKAH/.test(brief);                       // Bagaimana Jika: the seven-step formula (topics.cjs)
  if (whatif ? !/Objek: <objek personal>/.test(brief) || !/HOOK KAUSAL/.test(brief) || !/Humor: <kalimat/.test(brief) || !/VARIASI TRANSISI/.test(brief) || !/DURASI PER OPSI/.test(brief) || !/kayak ngobrol sama teman/.test(brief) : !/TEPAT 3 opsi/.test(brief) || !/anti-abstrak/.test(brief) || !/Larangan: kalimat pengisi/.test(brief)) problems.push('prompt');
  if (problems.length) res('fake-claude topics: ' + problems.join(','), true);
  await sleep(1500);
  if (/GAGAL/.test(title)) res('something went wrong upstream', true);
  if (/LAMBAT/.test(title)) { await sleep(10000); res('1. terlambat'); }
  const tag = `(${title}, ${dur} dtk, ${style}, ${genre})`;
  if (whatif) {                                                      // three options that pass the formula's checks, for the trees,
    // each with the transitions the prompt sets for it ("- opsi N: Skenario …, Eskalasi …, Twist …"), as a model that follows it
    const set = [...brief.matchAll(/- opsi (\d): Skenario "([^"]+)", Eskalasi "([^"]+)", Twist "([^"]+)"/g)].map(m => m.slice(2));
    // a hook of the form and the opening the prompt sets ("- opsi N: DISCOVERY, dibuka …"), and a joke an Indonesian viewer knows
    const hooks = [...brief.matchAll(/- opsi \d: (?:DISCOVERY|DIRECT), dibuka "([^"]+?) …"/g)].map(m => m[1]);
    // and each as long as the duration the prompt sets for it ("- opsi N: Durasi: 76 dtk → total 975 sampai 1191 karakter")
    const durs = [...brief.matchAll(/- opsi \d: Durasi: (\d+) dtk → total (\d+) sampai (\d+) karakter/g)].map(m => ({ d: +m[1], n: (+m[2] + +m[3]) / 2 }));
    const fit = (text, { d, n }) => { let t = text; while (t.replace(/\n/g, ' ').replace(/\w+: /g, '').length < n) t = t.replace('Buah makin langka.', 'Buah makin langka. Dan itu baru awalnya aja, lho.'); return `${t}\nDurasi: ${d} dtk`; };
    const one = (thing, room, [sk, es, tw] = set[0] || [], i = 0) => fit([/^Pernah/.test(hooks[i]) ? 'Hook: Pernah bayangin gak kalau semua pohon di dunia hilang?' : `Hook: ${hooks[i] || 'Bayangin'} besok pagi kamu membuka ${thing} ${room}mu, dan semua pohon di luar sudah hilang.`,
      `Skenario: ${sk}. Kamu lihat ${thing} ${room}mu, nggak ada lagi daun yang harus disapu. Grup WA keluarga langsung heboh sih, kan.`, `Eskalasi: ${es}, siang jadi panas banget. Mitosnya, semua oksigen kita dari hutan. Faktanya, sekitar separuhnya dari laut. Tanah longsor gara-gara itu. Buah makin langka.`,
      `Twist: ${tw}, penjual kipas angin justru untung. Rumput liar juga, dong.`, 'Insight: Jadi pohon bukan cuma soal teduh. Ternyata mereka penjaga udara dan air.',
      `Penutup: Sekarang coba kamu lihat ${thing} ${room}mu. Pemandangan hijau itu ternyata penyejuk rumahmu.`,
      'CTA: Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau semua pohon hilang? Komen di bawah, dan jangan lupa follow.', `Objek: ${thing} ${room}`, 'Humor: Grup WA keluarga langsung heboh sih, kan.'].join('\n'), durs[i]);
    res(['1.', one('jendela', 'kamar', set[0], 0), '2.', one('pintu', 'teras', set[1], 1), '3.', one('tirai', 'ruang tamu', set[2], 2)].join('\n'));
  }
  if (/DUA/.test(title)) res(`1. Pesan utama: opsi satu ${tag}. Di meja: toples dan timbangan.\n2. Pesan utama: opsi dua ${tag}. Di meja: kalender dan kantong.`);
  const cfile = path.join(process.cwd(), '.fake-topics-count'); const n = (fs.existsSync(cfile) ? Number(fs.readFileSync(cfile, 'utf8')) : 0) + 1; fs.writeFileSync(cfile, String(n));
  if (n % 2) res(`Tentu! Berikut tiga opsi brief topik ${tag}:\n\n**1. Musuh biji kopi** — Pesan utama: biji kopi cepat apek kalau salah simpan ${tag}. Di meja: toples terbuka di dekat kompor bertanda PANAS, lalu tangan memindahkan biji ke wadah KEDAP UDARA.\n   Fakta: habiskan dalam 2–4 minggu setelah sangrai. Penutup: "Simpan rapat, seduh senang!"\n\n**2. Kulkas bukan rumahnya** — Pesan utama: kulkas membuat biji lembap. Di meja: kulkas mini berembun, bawang di sebelah kopi, tangan memindahkan kopi ke lemari gelap. Fakta: tidak ada. Penutup: ajak cek lemari dapur hari ini.\n\n**3. Beli secukupnya** — Pesan utama: beli sedikit, seduh lebih segar. Di meja: timbangan 250 g, kalender dengan dua minggu dilingkari. Fakta: 250 g cukup sekitar dua minggu. Penutup: "Beli sedikit, seduh lebih segar."\n\nSemoga membantu!`);
  res(`1. Versi ${n}: Pesan utama: aroma kopi hilang karena udara ${tag}. Di meja: kantong terbuka mengempis, lalu klip penjepit dan wadah kedap udara. Fakta: tidak ada. Penutup: "Tutup rapat sekarang!"\n2. Versi ${n}: Pesan utama: cahaya dan panas merusak biji. Di meja: toples kaca di bawah sinar matahari, termometer naik, tangan memindahkan ke lemari. Fakta: tidak ada. Penutup: ajak pindahkan toples hari ini.\n3. Versi ${n}: Pesan utama: giling sesaat sebelum seduh. Di meja: grinder manual, biji utuh vs bubuk, timer 30 detik. Fakta: tidak ada. Penutup: "Giling, seduh, nikmati."`);
}
const root = process.env.STUDIO_ROOT;
// sessions: a new id per -p run, kept in $STUDIO_ROOT/.fake-sessions.json with its slug; --resume <id> continues that film
const ri = args.indexOf('--resume'), resumed = ri >= 0 ? args[ri + 1] : null;
const sfile = path.join(root || '.', '.fake-sessions.json'), known = fs.existsSync(sfile) ? JSON.parse(fs.readFileSync(sfile, 'utf8')) : {};
const session = resumed || '00000000-0000-4000-8000-' + String(Date.now()).slice(-12).padStart(12, '0');
const slug = resumed ? known[resumed] : (brief.match(/Slug \/ folder: films\/([a-z0-9-]+)\//) || [])[1];
if (slug && root) { known[session] = slug; fs.writeFileSync(sfile, JSON.stringify(known)); }
// a topic containing LIMIT-TEST makes the first run stop like a Pro usage limit, before build.sh exists
const limitTest = !resumed && brief.includes('LIMIT-TEST');
const bad = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ELEVENLABS_API_KEY'].filter(k => process.env[k]);
const say = text => out({ type: 'assistant', message: { content: [{ type: 'text', text }] } });
let n = 0; const tool = async (name, input, result) => { const id = 'tu' + (++n); out({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } }); await sleep(250); out({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content: result }] } }); await sleep(250); };

// every film run's arguments, so the e2e can check what Render Studio passed (--model, --resume)
if (root) fs.appendFileSync(path.join(root, '.fake-args.jsonl'), JSON.stringify({ slug, resumed: !!resumed, args }) + '\n');
const mi = args.indexOf('--model'), model = mi >= 0 ? args[mi + 1] : 'fake-default-model';
out({ type: 'system', subtype: 'init', model, cwd: process.cwd(), session_id: session });
await sleep(300);
if (resumed) say(`Lanjutan sesi ${session.slice(0, 8)} untuk films/${slug}/. env-check: ${['ANTHROPIC_API_KEY', 'ELEVENLABS_API_KEY'].some(k => process.env[k]) ? 'LEAK' : 'clean'}`);
else say(`Brief diterima (${brief.length} karakter). env-check: ${bad.length ? 'LEAK ' + bad.join(',') : 'clean'}`);
if (!slug || !root) { out({ type: 'result', is_error: true, num_turns: 1, duration_ms: 300, result: 'STUDIO_RESULT: {"ok": false, "notes": "no slug or STUDIO_ROOT"}' }); process.exit(1); }
const dir = path.join(root, 'films', slug);
await tool('Bash', { command: 'sh plugin/skills/lemo-opuscar/scripts/setup.sh' }, 'all tools present');
fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
if (!resumed) fs.writeFileSync(path.join(dir, 'brief.txt'), brief);
const title = (brief.match(/- Title: (.+)/) || [])[1] || slug;
await tool('Write', { file_path: `films/${slug}/TREATMENT.md` }, 'File created');
fs.writeFileSync(path.join(dir, 'TREATMENT.md'), `# TREATMENT: "${title}" (stub, 30 s)\n`);
for (const s of ['Menulis treatment: tiga struktur, pilih nomor 2.', 'Look frames dicek terhadap STYLE.md.', 'Suara (stub), timeline, coverage.']) { say(s); await sleep(400); }
if (limitTest) { say("You've hit your 5-hour limit · resets 1:10am (Asia/Bangkok) · out of usage credits"); out({ type: 'result', is_error: true, num_turns: 5, duration_ms: 2000, result: "You've hit your 5-hour limit · resets 1:10am (Asia/Bangkok) · out of usage credits" }); process.exit(1); }
await tool('Bash', { command: `cp styles/kafekita-flat/engine/*.js films/${slug}/src/` }, 'copied 9 files');
fs.writeFileSync(path.join(dir, 'build.sh'), `#!/bin/sh
# stub build for the wizard e2e: reports what Render Studio passed in, writes a timeline and a 2 s MP4
HERE=$(cd "$(dirname "$0")" && pwd)
echo "stub build SUBF=\${SUBF:-unset} TTS=\${TTS:-unset} key=\${ELEVENLABS_API_KEY:+present}"
mkdir -p "$HERE/vo_el" "$HERE/out"
printf '{"dur": 30, "lines": [{"id":"v1","t0":0.2,"t1":9.6},{"id":"v2","t0":10.2,"t1":19.6},{"id":"v3","t0":20.2,"t1":29.4}]}' > "$HERE/vo_el/timeline.json"
printf '{"dur": 30, "ev": []}' > "$HERE/out/events.json"
ffmpeg -v error -y -f lavfi -i testsrc=s=270x480:r=30:d=2 -f lavfi -i sine=f=440:d=2 -shortest -c:v libx264 -pix_fmt yuv420p -c:a aac "$HERE/${slug}.mp4" && echo "wrote ${slug}.mp4"
echo "done"
`);
await tool('Bash', { command: `git worktree add ../.studio-wt-${slug} -b feat/film-${slug} (stub: skipped)` }, 'stub: no git in the e2e');
say('Selesai.');
out({ type: 'result', is_error: false, num_turns: 9, duration_ms: 4200, result: `Film stub siap.\nSTUDIO_RESULT: {"ok": true, "slug": "${slug}", "branch": "feat/film-${slug}", "commit": "stub", "coverage": 93.3, "el_chars": 0, "notes": "stub agent"}` });
