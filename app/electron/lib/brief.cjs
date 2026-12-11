// The New Film wizard's brief: form checks, the film's slug, and the structured prompt handed to the headless agent. Pure.
const fs = require('fs');
const path = require('path');
const { MODELS } = require('./settings.cjs');
const G = require('./genre.cjs');
const B = require('./beats.cjs');
const VIS = require('./visual.cjs');
const D = require('./domain.cjs');
const GY = require('./gaya.cjs');
const H = require('./hook.cjs');
const V = require('./delivery.cjs');

const DURATIONS = [30, 40, 45, 50, 60, 75, 90, 120, 180];
// a film's duration: one of the wizard's list, or a topic's own (a whole number of seconds strictly between 60 and 120)
const isDur = d => DURATIONS.includes(d) || (Number.isInteger(d) && d > B.MIN_DUR && d < B.MAX_DUR);
const PRESETS = { draft: 4, final: 10 };                       // SUBF (motion-blur sub-frames per frame) per preset
const VOICE_ID = /^[A-Za-z0-9]{8,64}$/;

// a film folder name from a title: ASCII, lower case, words joined by '-', at most 48 characters
function slugify(title) {
  const s = String(title || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/&/g, ' dan ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/g, '');
  return s || 'film';
}
// the slug not yet taken in films/ (nor as a branch name the caller knows of): base, base-2, base-3 ...
function uniqueSlug(root, base, taken = () => false) {
  const free = s => !fs.existsSync(path.join(root, 'films', s)) && !taken(s);
  if (free(base)) return base;
  for (let i = 2; i < 1000; i++) { const s = `${base.slice(0, 44)}-${i}`; if (free(s)) return s; }
  throw new Error('no free slug');
}

// narration tier by length (DIRECTOR.md §4, ANIMASIKITA.md)
function tier(dur) {
  if (dur <= 60) return { name: 'T1', min: 85, rule: 'every scene has narration (no visual-only scene), coverage >= 85 %, no gap without narration longer than 1.5 s' };
  if (dur <= 120) return { name: 'T2', min: 75, rule: 'every scene narrated except at most one pause of <= 3 s, coverage >= 75 %' };
  return { name: 'T3', min: 60, rule: 'visual-only scenes allowed for pace, coverage >= 60 %, total silence <= 25 %' };
}

// check and normalise the form; throws Error with a message the UI can show. env: WHATIF_RESEARCH=1 lets a Bagaimana Jika film's
// agent research the web (the form's own switch does the same); without it a what-if film is written without any web research
function validate(form, styles, env = process.env) {
  const f = form || {};
  const title = String(f.title || '').trim(), topic = String(f.topic || '').trim();
  if (title.length < 2 || title.length > 120) throw new Error('Judul 2–120 karakter.');
  if (topic.length < 10 || topic.length > 4000) throw new Error('Topik 10–4000 karakter.');
  const dur = Number(f.dur);
  if (!isDur(dur)) throw new Error(`Durasi harus salah satu dari ${DURATIONS.join('/')} dtk, atau ${B.MIN_DUR + 1}–${B.MAX_DUR - 1} dtk.`);
  const style = styles.find(s => s.slug === f.style);
  if (!style) throw new Error('Gaya tidak dikenal.');
  const voiceId = String(f.voiceId || '').trim();
  if (!VOICE_ID.test(voiceId)) throw new Error('Voice ID tidak valid.');
  const speed = Number(f.speed);
  if (!(speed >= .7 && speed <= 1.2)) throw new Error('Speed 0.7–1.2.');
  const delivery = f.delivery == null || f.delivery === '' ? V.DEFAULT : String(f.delivery);
  if (!V.deliveryOf(delivery)) throw new Error('Gaya suara tidak dikenal.');
  const preset = f.preset === 'final' ? 'final' : 'draft';
  const model = f.model == null || f.model === '' ? MODELS[0].id : String(f.model);
  if (!MODELS.some(m => m.id === model)) throw new Error('Model tidak dikenal.');
  const genre = f.genre == null || f.genre === '' ? G.defaultGenre(style) : String(f.genre);
  if (!G.isGenre(genre)) throw new Error('Tujuan konten tidak dikenal.');
  const mk = genre === 'marketing' ? B.marketingFacts({ ...f, topic }) : { product: '', cta: '' };   // throws on a too long field
  const wi = genre === G.WHATIF ? B.whatifFacts({ ...f, title }) : { character: '', object: '', twist: '', research: false, scenario: '', cta: '', channel: '' };
  const research = genre === G.WHATIF && (wi.research || (env && env.WHATIF_RESEARCH === '1'));
  return { title, topic, dur, style, voiceId, delivery, speed: Math.round(speed * 100) / 100, preset, model, genre, product: mk.product, cta: genre === G.WHATIF ? wi.cta : mk.cta,
    character: wi.character, object: wi.object, twist: wi.twist, research, scenario: wi.scenario, channel: wi.channel };
}

// Bagaimana Jika: the transitions this film opens its skenario, eskalasi and twist with (genre.cjs TRANSISI). A topic from "Buatkan
// 3 topik" already carries them (its "Skenario:", "Eskalasi:" and "Twist:" lines); otherwise the film gets its own pick, at random
// but the same for the same film (the slug seeds it), never the golden three together. → { from: 'topic' | 'pick', turns }
function filmTransitions(topic, slug) {
  const line = k => { const m = String(topic || '').match(new RegExp(`(?:^|\\n)\\s*${k}\\s*:\\s*([^\\n]+)`, 'i')); return m ? m[1] : ''; };
  const t = Object.fromEntries(G.TRANSISI_STEPS.map(s => [s, G.transitionOf(s, line(G.TRANSISI_LABEL[s]))]));
  const own = G.TRANSISI_STEPS.every(s => t[s] >= 0) && !G.TRANSISI_STEPS.every(s => t[s] === 0);
  return own ? { from: 'topic', turns: t } : { from: 'pick', turns: G.pickTransitions(1, { rng: G.seededRng(slug) })[0] };
}

// the prompt for `claude -p` (read from stdin). Everything the agent needs to work alone; the owner reviews afterwards.
// visual: the plan of visual.cjs planVisual (the world, hour and palette this film should use, and the films it must not look like)
function visualLines(visual, slug, genre) {
  const { plan, worlds, ending, recent } = visual, L = [], x = s => `${s.domain}/${s.time || '?'}/${s.palette}`;
  L.push('');
  L.push('## World, camera and ending (the visual quality gate: no two films may look alike)');
  L.push(`- World: styles/doodle-cerita/engine/env.js (read its header and engine/README.md). This film's plan, in beats.json "visual.plan": world "${plan.domain}" (${VIS.WORLDS[plan.domain].label}), time "${plan.time}", palette "${plan.palette}". film.js exports WORLD = { domain, time, palette, pieces, … } and main.js builds it (world.env). Worlds that fit this topic: ${worlds.join(', ')}; two or three worlds in one film are welcome (makeEnv(world, domain, opts).at(origin), then world.show(env) in update(t)). You may choose another world, hour or palette when the topic asks for it, but not one a recent film used.`);
  L.push(`- The ${recent.length ? `last films looked like this, so this film must not: ${recent.map(r => `${r.slug} = ${x(r.sig)}`).join('; ')}` : 'other films: none yet'}.`);
  L.push('- FORBIDDEN: copying a sibling film\'s props.js, sets.js or world as it is (films/*/src). Drawing helpers may be reused; the set pieces and the palette must be new. Build at least two set pieces of this film\'s own for its topic and put them in the world with env.add(id, object), so they count in the signature.');
  L.push('- Camera: at least one camera move in every beat, and a push-in or an orbit in the last beat. Use engine/grammar.js (establishing, pushIn, pullOut, orbit, handheld, ctaPush) in src/shots.js: open a new place with establishing, push in on the point, orbit an object worth looking at, handheld for unease. Never a locked-off shot.');
  if (genre === G.WHATIF) {
    L.push(`- Ending (the cta beat): never a flat card on an empty ground. engine/ending.js makeEndScene(world, { kind: "${ending}", who, callback, channel }) plays it inside the film's last world: kind "karton" (a cardboard sign the doodle holds), "papan" (a chalkboard) or "hp" (a phone); follow and subscribe appear one after the other, then the tap. Pass the film's main doodle as who and the penutup's object as callback; put it on the stage of the penutup's world (env.add('penutup', end)) so that world stays alive behind it; shoot it with ctaPush. Buttons only with the CTA sentence: give makeEndScene vo: VO and start it at ctaCue(VO, DUR).ask (grammar.js): while the narrator asks the viewer the doodle only thinks it over, in a pushIn shot of its own, with NO button on screen; the card, FOLLOW, SUBSCRIBE and the tap come after ctaCue(VO, DUR).cta ("Komen di bawah …"); take the sounds from end.userData.cues(t0, t1). The CTA is spoken exactly as before. makeEndCard (whatif.js) is the old flat card: do not use it.`);
    L.push('- Music: swell under the cta beat, from the CTA sentence on (engine/swell.py: copy it to audio/, call it at the end of compose.py); the voice stays at least 6 dB above the music (mix.py checks it).');
  } else L.push('- The last beat plays inside the film\'s world too (no flat card on an empty ground); when it calls the viewer to act, engine/ending.js makeEndScene puts the buttons in the world.');
  L.push(`- Check: node tools/visual_lint.mjs films/${slug} --save --strict, after the picture is done: it reads the worlds and the camera moves from the film's page, writes them into beats.json "visual" and must say PASS (lingkungan, salinan, ending, tombol, kamera). build.sh runs node tools/visual_lint.mjs films/${slug} --save before the render (a WARN there never stops the build).`);
  return L;
}

function buildBrief(v, slug, { baseBranch = 'HEAD', visual = null } = {}) {
  const t = tier(v.dur), st = v.style, flat = st.slug === 'kafekita-flat', br = `feat/film-${slug}`;
  const genre = G.isGenre(v.genre) ? v.genre : G.defaultGenre(st), rub = G.scriptRubric(genre);
  // the film's domain: from the title (the topic when the title names none); a marketing film is always the economy
  const dt = D.detectDomain(v.title), dom = genre === 'marketing' ? { ...D.detectDomain('harga'), hits: [] } : dt.id === D.UMUM.id ? D.detectDomain(v.topic) : dt;
  const L = [];
  L.push(`You are producing one short film in this repository (AnimasiKita 2.0, a fork of Lemo-Opuscar), headless: nobody can answer questions during this run.`);
  L.push(`Follow CLAUDE.md / AGENTS.md (workflow), DIRECTOR.md and TECHNIQUE.md. Where they say to ask the user, use the sensible default instead and note it in TREATMENT.md.`);
  L.push('');
  L.push('## Brief (decided by the owner in Render Studio)');
  L.push(`- Title: ${v.title}`);
  L.push(`- Slug / folder: films/${slug}/  (create it; work only there)`);
  L.push(`- Duration: ${v.dur.toFixed(1)} s, vertical 1080x1920, 30 fps`);
  L.push(`- Style: ${st.name} (styles/${st.slug}/STYLE.md${st.personal ? ', a personal style of this fork' : ''})`);
  L.push(`- Content purpose (TUJUAN KONTEN): ${G.labelOf(genre)}  (script rubric below)`);
  L.push(`- Domain (detected from the ${dt.id === D.UMUM.id && genre !== 'marketing' ? 'topic, the title naming none' : genre === 'marketing' ? 'genre: a marketing film sells something' : 'title'}): ${dom.id} (${dom.label}${dom.hits.length ? `; words: ${dom.hits.join(', ')}` : ''}). ${genre === G.WHATIF ? 'It only sets the hard rule below: the scenes are the viewer\'s own home and life, and the object is the thing at home from the hook.' : `Settings: ${dom.setting}. Objects: ${dom.objects}. Take the scenes, objects and examples from this world.`}`);
  if (!dom.economy) L.push(`- Hard rule: ${D.BAN_RULE} This film's domain is not EKONOMI (words the title itself says are allowed).`);
  const vo = V.voiceFile(v.delivery, { voiceId: v.voiceId, speed: v.speed });
  L.push(`- Language: Bahasa Indonesia, subtitles in the same language. ${GY.RULE_EN}`);
  L.push(`- Voice: ElevenLabs voice ${v.voiceId}, speed ${v.speed}, model ${vo.model}; delivery "${vo.delivery}" (stability ${vo.stability}, similarity_boost ${vo.similarity_boost}, style ${vo.style}, speaker boost ${vo.use_speaker_boost ? 'on' : 'off'}${vo.delivery === 'conversational' ? ': a friend talking, not a news anchor' : ''}). Render Studio wrote all of it to films/${slug}/${V.FILE}; commit that file and do not change it. build.sh calls core/tts/elevenlabs.py with --config "$HERE/${V.FILE}" --voice "\${EL_VOICE:-${v.voiceId}}" --model "\${EL_MODEL:-${vo.model}}" --speed "\${EL_SPEED:-${v.speed}}". Write each line as it is spoken, with commas and full stops where a friend would breathe; mix to -14 LUFS as always.`);
  L.push(`- Render preset chosen by the owner: ${v.preset} (SUBF=${PRESETS[v.preset]}). build.sh must read SUBF from the environment (SUBF=\${SUBF:-10}) and pass --q "n=$SUBF" to core/render/video.mjs.`);
  L.push(`- Storyboard review: no. Own material: none (no logos, photos or music supplied).`);
  L.push('- Topic (the owner\'s words, the film is about this):');
  L.push('```text');
  L.push(v.topic.replace(/```/g, "'''"));
  L.push('```');
  L.push('');
  L.push(`## Narration: tier ${t.name} (DIRECTOR.md §4, ANIMASIKITA.md)`);
  L.push(`- ${t.rule}. Subtitles held >= speech + 0.6 s. Music >= 6 dB under the voice during every line. Plan about 15 characters per second of speech.`);
  L.push(`- build.sh runs: python -I tools/narration_coverage.py <film> vo_el --dur ${v.dur} with NARR_STRICT=1 by default, and core/render/readcheck.mjs.`);
  L.push('');
  L.push(`## Script rubric: ${G.labelOf(genre)}`);
  L.push('The script (lines.json) must contain, in this order:');
  rub.required.forEach((r, i) => L.push(`${i + 1}. ${r}`));
  L.push('Rules for every genre:');
  for (const r of rub.rules) L.push(`- ${r}`);
  L.push('');
  L.push(`## Beat sheet (brief level 2): films/${slug}/beats.json`);
  L.push(`Render Studio wrote films/${slug}/beats.json before this run: the beats of a ${G.labelOf(genre)} film of ${v.dur} s, each with its time window and a character budget (about ${B.CPS} characters of speech per second). Keep the file and commit it with the film.`);
  const call = genre === G.WHATIF ? B.splitCta(v.cta || G.WHATIF_CTA) : { ask: '' };
  for (const b of B.beatSheet(genre, v.dur, { ask: !!call.ask })) L.push(`- ${b.id} (${b.fn}, ${b.t[0]}–${b.t[1]} s, <= ${b.max_chars} chars${b.emo ? ', emotion ' + b.emo : ''}): ${b.hint}`);
  if (genre === 'marketing') {
    L.push(`- Product name (spoken in the product beat, exactly): ${v.product ? '"' + v.product + '"' : 'not given: take it from the title or topic, never invent a brand, and write it into beats.json "product"'}`);
    L.push(`- Exact CTA (spoken in the cta beat, word for word): ${v.cta ? '"' + v.cta + '"' : 'not given: take the quoted CTA from the topic and write it into beats.json "cta"'}`);
  }
  if (genre === G.WHATIF) {
    L.push(`- ${dom.economy || dom.id === 'EKONOMI' ? GY.PARTS_EN : GY.umum(GY.PARTS_EN)}`);
    L.push(`- Protagonist: the viewer, "kamu" (the narrator invites them in; never a story told about a third person).`);
    L.push(`- Supporting character: ${v.character ? '"' + v.character + '" (asked for in the wizard: use exactly this name, in at least one line, the same person all film long; the viewer stays the protagonist)' : 'none: do not invent a named third character ("Bu Tuti", "Pak Darto" or any other name); leave beats.json "character" empty'}`);
    L.push('- The owner\'s seven-step formula (every what-if film, whatever its domain; a topic from "Buatkan 3 topik" is already written in it): Hook "Bayangin kamu [discover the premise through a channel that would really tell you], [the premise]." or "Pernah bayangin gak [the premise]?"; Skenario "[its transition] [shrugs it off, is relieved or carries on as usual]. [one small upside]. [the personal object]."; Eskalasi "[its transition] [time passes, e.g. beberapa minggu kemudian], …" then three consequences, each heavier, the last one touching your own life; Twist "[its transition], [an unexpected party gains or thrives]." then one or two unexpected parties; Insight "Jadi [topic] bukan cuma soal [the surface]. [its hidden role]."; Penutup "Sekarang coba kamu lihat [the personal object]. [its new meaning, serious, no joke]."; CTA "Menurut kamu, apa hal pertama yang bakal kamu lakuin kalau [premise]? Komen di bawah, dan jangan lupa follow." Of the CTA step, the question is the last line of the penutup beat and only "Komen di bawah, dan jangan lupa follow." is the cta beat (two lines in lines.json: the follow and subscribe buttons come up with the second one, never with the question). Keep the steps, their order and their opening words (the three transitions: below); shorten the lines to the budget of each beat.');
    const ft = filmTransitions(v.topic, slug), tt = G.transitionText(ft.turns), q = l => l.map(x => `"${x}"`).join(' | ');
    L.push(`- Transitions (the narration must not sound like a template): this film opens the skenario with "${tt.skenario}", the eskalasi with "${tt.eskalasi}" and the twist with "${tt.twist}" (${ft.from === 'topic' ? 'the topic\'s own: keep them' : 'picked at random for this film'}). The lists: Skenario ${q(G.TRANSISI_SKENARIO)}; Eskalasi ${q(G.TRANSISI_ESKALASI)} ("Beberapa hari kemudian" takes any unit of time); Twist ${q(G.TRANSISI_TWIST)}. Never the same transition twice in a row in one script (two lines of one beat included), and never the first of all three lists ("${G.TRANSISI_SKENARIO[0]}", "${G.TRANSISI_ESKALASI[0]}", "${G.TRANSISI_TWIST[0]}") together. CONTOH.md: "${G.TRANSISI_NOTE}"`);
    L.push(`- Personal object (a thing of the viewer: the channel of a discovery hook, or after a direct question the thing the skenario brings in; it comes back in the penutup): ${v.object ? '"' + v.object + '"' : 'not given: pick one concrete thing of the viewer (that channel, or a thing at home that stands for the topic) and write it into beats.json "object"'}`);
    L.push(`- Twist (an unexpected party that gains or thrives because of the premise, opened with this film's twist transition): ${v.twist ? '"' + v.twist + '"' : 'not given: take it from the topic, or pick it yourself, and write it into beats.json "twist"'}`);
    const sc = G.scenarioOf(v.scenario) || G.scenarioOf(G.scenarioFor(v.title));
    L.push(`- Kind of scenario (beats.json "scenario"): ${sc.id} (${sc.label}): ${sc.hint}. The hook's framing must fit it (below).`);
    if (call.ask) L.push(`- Question to the viewer (the last line of the penutup beat, its own line in lines.json, spoken word for word; no button on screen): "${call.ask}"`);
    L.push(`- CTA (the cta beat, the last line of the film, spoken word for word): "${call.cta}"`);
    L.push(`- Channel name on the end card: ${v.channel ? '"' + v.channel + '"' : 'none given: the end card shows the follow and subscribe icons only'}`);
  }
  L.push('- Every entry of lines.json carries "beat": the id of the beat it fills (one beat may take two lines; keep the beats in order). The first line is the hook.');
  L.push(`- Before any voice: node tools/script_lint.mjs films/${slug} must not FAIL (beats filled and in order, hook, every digit number in FACTS.md, no filler${genre === 'marketing' ? ', product name and exact CTA spoken' : ''}${genre === G.WHATIF ? ', the what-if checks below' : ''}). Fix lines.json until it passes; then write the "Baris → fungsi" table.`);
  L.push(`- build.sh runs the same check first: node tools/script_lint.mjs films/${slug} (exit 1 on FAIL unless SCRIPT_STRICT=0). Render Studio also runs it before every build.`);
  if (genre === G.WHATIF) {
    L.push('');
    L.push('## Bagaimana Jika: imagination, not a statistics report');
    L.push('- Golden examples: docs/genre-bagaimana-jika/CONTOH.md (with lines.json, beats.json and FACTS.md beside it) holds three owner scripts from three domains (the dollar, the ants, the solar system). Read it before writing lines.json: follow their STRUCTURE (the seven-step formula above), never their sentences, objects or scenes (the owner\'s three are in the older, stiffer wording: speak as its section "Gaya ngobrol" says), nor their numbers unless the topic is the same. The dollar script (lines.json) is the owner script, word for word, and runs longer than its 60 s budget (length and tanya warn there, by decision of the owner): keep your own lines within the budget of each beat.');
    L.push('- (The dollar script predates the formula: it names a supporting character and its penutup does not open with "Sekarang coba kamu lihat"; the ants and the solar system show the formula whole.)');
    L.push(`- ${D.STYLE_ONLY}${dom.economy ? '' : ` This film is ${dom.label}: its scenes are the viewer's own home and life, not a village shop.`}`);
    L.push('- Point of view and tone: the narrator invites the viewer in as the protagonist ("kamu"), not a third character; avoid "Bu Tuti", "Pak Darto" or any other third name unless the wizard asks for one. Relaxed, dramatic, a little imaginative: a sensory moment ("kamu lihat", "kamu dengar", "kamu (mulai) merasakan", "kamu cek", "kamu buka", "kamu pegang") and a dramatic turn (the transitions above are its turns). The film ends on one direct question to the viewer, in the penutup, right before the CTA.');
    if (v.research) L.push('- Web research: allowed by the owner (WHATIF_RESEARCH=1), only for at most 2 specific external facts the topic asks for; at most 5 minutes. A number you cannot verify is dropped or becomes an illustration (FACTS.md type "ilustrasi").');
    else L.push('- No web research: this is a hypothetical scenario. Do not fetch web pages in any way (curl, wget and the web tools are blocked for this run). Use round illustrative numbers, typed "ilustrasi" in FACTS.md; an external fact (the one that answers the myth) is allowed only when you already know its source (at most 2).');
    L.push('- FACTS.md: one table | Angka | Jenis | Dipakai di | Sumber |, Jenis = ilustrasi or fakta (an internal record; viewers never see it). Every spoken or shown number has a row; a fakta row names its source and is never "perlu dicek" (drop the fact instead); at most 2 fakta rows; ilustrasi rows say how the number was chosen.');
    L.push('- No film shows a CONTOH label or stamp on screen, in any style or genre: an illustrative number is only typed "ilustrasi" in FACTS.md (internal). No spoken disclaimer either: the narration does not need to say it is an example.');
    L.push(`- The hook: an invitation to imagine, never a statement. ${H.ruleEn(dom.id)} A topic from "Buatkan 3 topik" already has such a hook: keep it, shortened to the beat. Channels for this film's domain (${dom.label}): ${H.kanalOf(dom.id).say}. The framing follows the kind of scenario, in your own words:`);
    L.push('  - KEJUTAN: a sudden change in today\'s world; a jump in time is allowed ("besok pagi", "tiba-tiba").');
    L.push('  - KEMAMPUAN: personal ("kamu bisa …", "kita mampu …"), no jump in time; "mulai detik ini" is allowed (when the ability starts).');
    L.push('  - SEJARAH_ALTERNATIF: a different past (counterfactual: "tidak pernah punah", "meleset", "masih ada"); never a jump in time ("besok pagi", "tiba-tiba" fail the lint).');
    L.push('  - SKALA: a comparison of size ("sebesar …", "seribu kali lebih …"), no jump in time.');
    L.push('  - HILANG_ADA: something disappears from the world ("tidak ada", "lenyap", "berhenti", "hanya ada"); a jump in time is allowed ("besok pagi kamu bangun, dan …").');
    L.push('  The example hooks in CONTOH.md show the structure only: never copy their phrases. The lint warns ("hook monoton") when the hook\'s framing phrase is already in another what-if film or example.');
    L.push('- lines.json fields: "screen": ["…"] for words shown on screen during the line that the lint must see (a sign, a name the wizard asked for; never a CONTOH label); "quote": true on the insight line.');
    L.push('- The script lint adds what-if checks: tanya (the hook opens the what-if, "Bayangkan kamu …" / "Coba bayangkan …" / "Kalau kamu …" / "Andaikan …" / "Bagaimana jika …?", within 5 s), tokoh (the viewer is the protagonist; a third name only when the wizard gave one, then in at least one line), objek (the personal object in the scenario and again in the penutup), twist (present, a contrast, no new fact), insight (the quote line <= 14 words), ilustrasi (every number has its FACTS.md row; a CONTOH label in any "screen" text fails), fakta (<= 2 external facts, each with a source), penutup (there; no disclaimer asked for), framing (the hook fits the kind of scenario; a jump in time outside KEJUTAN fails; a framing phrase shared with another what-if film warns), cta (the exact CTA spoken in the last beat; when beats.json has an "ask", that question is in the penutup and not in the cta beat), and five style checks that only warn for now: pov_kamu ("kamu" in the narration at least twice), hook_imajinatif (the hook opens with bayangkan / coba / kalau kamu / andaikan, or "bagaimana jika" with "kamu"), sensory (a "kamu lihat / dengar / rasakan / cek / buka / pegang" moment, "melihat", "mendengar", "merasakan" too, one word between allowed), dramatis ("eh tunggu", "tapi coba tebak", "dan yang aneh", "tapi tunggu", "anehnya"), penutup_tanya (a question to the viewer, "?", in the penutup or the CTA). Framing that does not fit and a missing CTA fail under SCRIPT_STRICT. The hook check, hook_kausal: a discovery through a fitting channel or a direct question; an everyday action unrelated to the premise fails under SCRIPT_STRICT. Chat-style checks (they warn): gaya_ngobrol (spoken words, none of the stiff ones), mitos (a myth named and tested), fakta_isyarat (a number, a year or "faktanya"), humor (its particles in the skenario, eskalasi or twist; judge the joke itself yourself: is it light, kind, and about everyday life?), humor_relate (the joke, the line marked "humor": true, uses a touchpoint of everyday life in Indonesia), penutup_serius (no joke in the penutup).');
    if (st.slug === 'doodle-cerita') L.push('- Engine helpers for this genre: styles/doodle-cerita/engine/whatif.js (copy it into src/ with the rest): makePriceMontage (eskalasi: price tags flip from the old to the new price, one after another), makeSplit (twist: one set split down the middle, the side that loses and the side that gains), makeEndScene of engine/ending.js (the cta beat: the channel name with the follow and subscribe buttons, inside the film\'s world, kept above the subtitle band; it replaces makeEndCard, the old flat card). None of them draws a CONTOH label.');
    else L.push('- This style has no what-if helpers: draw an end card for the CTA (the channel name, follow and subscribe icons) above the subtitles.');
  }
  L.push('');
  L.push('## Style and engine');
  if (st.hasEngine) L.push(`- Copy the engine from styles/${st.slug}/engine/ into films/${slug}/ (the .js files into src/, index.html into the film folder; see its README.md). Do not edit styles/ or core/.`);
  else L.push(`- Copy what you need from styles/${st.slug}/demo/ into films/${slug}/ only after TREATMENT.md exists (AGENTS.md: treatment first). Do not edit styles/ or core/.`);
  if (flat) {
    L.push('- KafeKita Flat rule (anti-abstract): every cause, step, number and claim must be a concrete object or a physical action on the table (a display, a dial, a label, a hand doing it).');
    L.push('  No pages of abstract typography, no floating lists of rules, no Swiss-style type cards. Flat-vector people (engine/people.js) react with face and gesture; never voxel people.');
    L.push('  Reference demos (for technique only, after the treatment): films/kafekita and films/kopi-kurang-sedap-v2 (its build.sh, tools/timeline.py, tools/subs.py and audio/*.py are good templates).');
  }
  if (st.slug === 'doodle-cerita') {
    L.push(dom.economy ? '- Doodle Cerita rule (anti-abstract): every cause and step is a concrete object or an action by the doodle people in the village (a price board, a sack, banknotes, a barn); no floating text or diagrams. Cuts land on word times (src/beats.js).'
      : `- Doodle Cerita rule (anti-abstract): every cause and step is a concrete object or an action by the doodle people, in ${genre === G.WHATIF ? 'the viewer\'s own home and life (the thing from the hook, then what the topic\'s steps name)' : `this film's own world (${dom.setting}: ${dom.objects})`}; no floating text or diagrams, and no village shop. Cuts land on word times (src/beats.js).`);
    L.push(`  Speech check with the medium Whisper model: core/tts/asr_check.py --lang id --model medium, 0 mismatches. Reference demo (technique only, after the treatment): films/kenapa-petani-miskin${dom.economy ? '' : ' (its village scenes and objects do not belong in this film)'}.`);
    L.push(...visualLines(visual || VIS.planVisual(v.title, v.topic, slug), slug, genre));
  }
  if ((st.needs || []).includes('image-generation')) L.push('- This style needs an image generator: run python core/image/gen_image.py --check first; if it fails, stop and report "STUDIO_RESULT: {\\"ok\\": false, \\"reason\\": \\"no image generator\\"}". Never draw the characters in code instead.');
  L.push('');
  L.push('## Workflow');
  L.push(`1. Run sh plugin/skills/lemo-opuscar/scripts/setup.sh once (report only). Write TREATMENT.md (three candidate structures and the choice) and FACTS.md (${genre === G.WHATIF ? 'every spoken or shown number, typed ilustrasi or fakta, as above' : 'every spoken or shown number with its source'}).`);
  L.push(`   TREATMENT.md's first line must be: # TREATMENT: "${v.title.replace(/"/g, "'")}" (${st.name}, ${v.dur} s, ...)   (Render Studio reads the title from it).`);
  L.push('2. Look frames: render style frames with core/render/still.mjs, check them against STYLE.md (faces never hidden, text readable), fix.');
  L.push('   Write lines.json, then the "Baris → fungsi" table in TREATMENT.md (script rubric above); fix the script until every required part has its line. Then read it aloud in your head as a friend would say it: any line that sounds written gets rewritten.');
  L.push('3. Voice: only after that table, the ElevenLabs step and asr_check. Run anything that needs the ElevenLabs key through the wrapper:');
  L.push('   sh tools/with_el_key.sh <command>   (e.g. sh tools/with_el_key.sh sh films/' + slug + '/build.sh). Never print, echo, log or write the key; never read it yourself.');
  L.push('   Cached lines cost nothing; keep re-runs on the cache. Report the characters sent to ElevenLabs.');
  L.push('4. Timeline, picture, score, foley, mix; build.sh in the pattern of the reference films (TTS=elevenlabs, VO_DIR=vo_el, NARR_STRICT=1, SUBF from env).');
  L.push(`5. Verify: narration_coverage PASS, readcheck OK. You may render a draft (SUBF=4) to check; the owner renders the final from Render Studio.`);
  L.push('');
  L.push('## Git');
  L.push(`- Commit only the film's source (TREATMENT.md, FACTS.md, CREDITS, build.sh, index.html, lines.json, beats.json, ${V.FILE}, src/, audio/*.py, tools/) with git add -f, on a new branch ${br} created from ${baseBranch}.`);
  L.push(`- Do it in a separate worktree so the main checkout keeps its branch: git worktree add ../.studio-wt-${slug} -b ${br} ${baseBranch}; copy those files into ../.studio-wt-${slug}/films/${slug}/; commit there (end the message with "Co-Authored-By: Claude <noreply@anthropic.com>"); then git worktree remove ../.studio-wt-${slug}.`);
  L.push('- Never push. Never commit renders, audio, fonts, caches or keys. Never kill processes you did not start; leave no background processes running.');
  L.push('');
  L.push('## Last line of your final answer (Render Studio parses it)');
  L.push(`STUDIO_RESULT: {"ok": true|false, "slug": "${slug}", "branch": "${br}", "commit": "<hash>", "coverage": <percent>, "el_chars": <characters sent>, "notes": "<one line>"}`);
  return L.join('\n');
}

function parseResult(text) {
  const m = String(text || '').match(/STUDIO_RESULT:\s*(\{.*\})/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

// the transition lists (one source: genre.cjs), for the agent's brief above and the tests
const { TRANSISI_SKENARIO, TRANSISI_ESKALASI, TRANSISI_TWIST } = G;
module.exports = { isDur, slugify, uniqueSlug, tier, validate, buildBrief, parseResult, filmTransitions, TRANSISI_SKENARIO, TRANSISI_ESKALASI, TRANSISI_TWIST, DURATIONS, PRESETS, MODELS };
