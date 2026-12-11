import { useEffect, useMemo, useRef, useState } from 'react';
import { Preview } from './Preview.jsx';
import { AssetLibrary } from './AssetLibrary.jsx';

const api = window.studio;
const fmtDur = s => (s == null ? '–' : `${Math.round(s * 10) / 10} dtk`);
const fmtDate = ms => (ms ? new Date(ms).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '');
const MAX_LOG = 400_000;                                     // characters kept in the log panel

function CoverageBadge({ c }) {
  if (!c) return <span className="badge none">belum ada timeline</span>;
  if (c.coverage == null) return <span className={`badge ${(c.status || 'warn').toLowerCase()}`} title={c.error || ''}>{c.status}</span>;
  return (
    <span className={`badge ${c.status.toLowerCase()}`} title={`ambang ${c.threshold} % (${c.tier}); jeda terpanjang ${c.longestGap ?? '–'} dtk`} data-testid="coverage-badge">
      {c.status} · {c.coverage.toFixed(1)} %{c.tier ? ` · ${c.tier}` : ''}
    </span>
  );
}

// the script lint (tools/script_lint.mjs): PASS / WARN / FAIL against the rubric and the beat sheet; NONE when the film has no lines.json
function ScriptBadge({ s, full = false }) {
  if (!s || s.status === 'NONE') return full ? <span className="badge none" data-testid="script-badge">tanpa lines.json</span> : null;
  if (s.status === 'ERROR') return <span className="badge warn" title={s.error || ''} data-testid="script-badge">SCRIPT ?</span>;
  const fails = s.fails || (s.checks || []).filter(c => c.status === 'FAIL').map(c => c.id);
  return <span className={`badge ${s.status.toLowerCase()}`} title={fails.length ? `gagal: ${fails.join(', ')}` : ''} data-testid="script-badge">SCRIPT {s.status}{s.genre ? ` · ${s.genre}` : ''}</span>;
}

function FilmList({ films, sel, onSel, loading }) {
  return (
    <>
      <div className="list-head">Film <span className="muted">{loading ? 'memuat…' : `${films.length} di films/`}</span></div>
      {films.map(f => (
        <button key={f.id} className={`film ${sel === f.id ? 'on' : ''}`} onClick={() => onSel(f.id)} data-testid={`film-${f.id}`}>
          <div className="film-top"><b>{f.name}</b><span className="muted mono">{f.id}</span></div>
          <div className="film-row"><span>{fmtDur(f.dur)}</span><CoverageBadge c={f.coverage} /><ScriptBadge s={f.script} />{f.coverage?.voice && <span className="muted">{f.coverage.voice}</span>}</div>
          <div className="film-row muted">{f.mp4 ? <>▶ {f.mp4.name} · {fmtDate(f.mp4.mtimeMs)}</> : 'belum ada MP4'}</div>
        </button>
      ))}
      {!loading && !films.length && <p className="muted pad">Tidak ada folder di films/ yang punya build.sh.</p>}
    </>
  );
}

function Toggle({ label, hint, value, onChange, disabled, id }) {
  return (
    <label className={`toggle ${disabled ? 'dis' : ''}`} title={hint}>
      <input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} disabled={disabled} data-testid={id} />
      <span className="mono">{label}</span><span className="muted small">{hint}</span>
    </label>
  );
}

function Report({ r, busy }) {
  if (busy) return <div className="card muted">Mengukur coverage, ffprobe dan loudness…</div>;
  if (!r) return null;
  const p = r.media?.probe, l = r.media?.loudness;
  return (
    <div className="card report" data-testid="report" data-film={r.id}>
      <div className="rep-row"><span className="k">Coverage</span><CoverageBadge c={r.coverage} />
        {r.coverage?.spoken != null && <span className="muted">{r.coverage.spoken} dtk narasi dari {r.coverage.duration} dtk · jeda terpanjang {r.coverage.longestGap ?? '–'} dtk · {r.coverage.voDir}/</span>}</div>
      <div className="rep-row" data-testid="script-report"><span className="k">Naskah</span><ScriptBadge s={r.script} full />
        {r.script?.checks?.length > 0 && <span className="script-checks">{r.script.checks.map(c => (
          <span key={c.id} className={`chk ${c.status.toLowerCase()}`} title={c.detail} data-testid={`script-${c.id}`}>{c.id} {c.status}</span>))}</span>}</div>
      {r.visual?.checks?.length > 0 && <div className="rep-row" data-testid="visual-report"><span className="k">Visual</span><span className={`badge ${r.visual.status.toLowerCase()}`} data-testid="visual-badge">VISUAL {r.visual.status}</span>
        <span className="script-checks">{r.visual.checks.map(c => <span key={c.id} className={`chk ${c.status.toLowerCase()}`} title={c.detail} data-testid={`visual-${c.id}`}>{c.id} {c.status}</span>)}</span></div>}
      {r.script?.checks?.filter(c => c.status === 'FAIL' || c.status === 'WARN').map(c => (
        <div key={c.id} className={`rep-row small ${c.status === 'FAIL' ? 'warn-t' : 'muted'}`}><span className="k" />{c.id}: {c.detail}</div>))}
      <div className="rep-row"><span className="k">MP4</span>{r.mp4 ? <span className="mono">{r.mp4.name}</span> : <span className="muted">belum ada</span>}{r.mp4 && <span className="muted">{fmtDate(r.mp4.mtimeMs)}</span>}</div>
      {p && !p.error && (
        <div className="rep-row" data-testid="probe"><span className="k">ffprobe</span>
          <span>{p.video ? `${p.video.codec} ${p.video.width}×${p.video.height} ${p.video.fps} fps` : 'tanpa video'}</span>
          <span>{p.audio ? `${p.audio.codec} ${p.audio.sampleRate / 1000} kHz ${p.audio.channels === 2 ? 'stereo' : p.audio.channels + ' ch'}` : 'tanpa audio'}</span>
          <span>{fmtDur(p.duration)} · {p.sizeMB} MB</span></div>
      )}
      {l && !l.error && (
        <div className="rep-row" data-testid="loudness"><span className="k">Loudness</span>
          <span className={Math.abs((l.integrated ?? -99) + 14) <= 1 ? 'ok' : 'warn-t'}>{l.integrated} LUFS</span><span>LRA {l.lra} LU</span><span>true peak {l.truePeak} dBFS</span></div>
      )}
      {(p?.error || l?.error) && <div className="rep-row warn-t">{p?.error || l?.error}</div>}
    </div>
  );
}


// what the topic options and the script must contain for each TUJUAN KONTEN (the full rubric is in electron/lib/genre.cjs)
// Bagaimana Jika: the viewer ("kamu") is the protagonist; a named character only on request
const CHARACTER_TIP = 'Kosongkan agar penonton jadi tokoh utama. Isi hanya kalau butuh karakter pendukung.';
const GENRE_HINT = {
  marketing: 'masalah nyata → produk (nama wajib) → 2 bukti konkret → CTA persis',
  edukasi: 'hook ≤ 3 dtk → 2–3 fakta + sumber → mekanisme lewat benda → takeaway → penutup',
  cerita: 'tokoh + tujuan → konflik → twist/resolusi · emosi naik-turun · pesan tersirat',
  'bagaimana-jika': 'gaya ngobrol · ajakan "Bayangin kamu …" ≤ 5 dtk, kausal → kamu (penonton) + objekmu → 3 dampak → "Eh, tunggu": twist (yang justru untung) → insight ≤ 14 kata · 1 fakta + 1 mitos yang dibantah + humor yang relate → penutup serius: objek kembali + pertanyaan ke kamu (di penutup atau CTA) → CTA follow/subscribe · angka ilustrasi tanpa label layar · tanpa riset web',
};
const WHATIF = 'bagaimana-jika';
const DUR_LABEL = d => (d >= 120 ? `${d / 60} menit` : `${d} dtk`);
const tierOf = d => (d <= 60 ? 'T1' : d <= 120 ? 'T2' : 'T3');

function Wizard({ defaults, auth, running, log, exit, onCreate, onResume, onStop, onOpenFilm }) {
  const [meta, setMeta] = useState(null);
  const [f, setF] = useState({ title: '', topic: '', product: '', cta: '', character: '', object: '', twist: '', scenario: '', channel: '', research: false, dur: 60, delivery: 'conversational', style: '', genre: '', voiceId: defaults.voiceId, speed: defaults.speed, preset: defaults.defaultPreset || 'draft', model: defaults.agentModel || 'claude-sonnet-5-5' });
  const gbs = useRef(defaults.genreByStyle || {});                    // TUJUAN KONTEN last chosen per style (settings.json)
  const genreOf = (m, slug) => { const g = gbs.current[slug]; return m?.genres?.some(x => x.id === g) ? g : (m?.styles.find(s => s.slug === slug)?.genre || 'edukasi'); };
  const [slug, setSlug] = useState(''), [err, setErr] = useState(''), [pending, setPending] = useState([]);
  const logRef = useRef(null);
  useEffect(() => {
    Promise.all([api.styles(), api.getSettings()]).then(([m, s]) => {
      gbs.current = s.genreByStyle || {}; setMeta(m);
      const dv = m.deliveries?.find(d => d.id === m.delivery);           // a new film speaks conversationally, whatever voice Settings has
      setF(x => { const style = x.style || m.def || ''; return { ...x, style, genre: genreOf(m, style), model: s.agentModel || x.model, ...(dv ? { delivery: dv.id, voiceId: dv.voice_id, speed: dv.speed } : {}) }; });
    });
  }, []);                                                                                  // eslint-disable-line react-hooks/exhaustive-deps
  const setStyle = e => { const style = e.target.value; setF(x => ({ ...x, style, genre: genreOf(meta, style) })); };
  const pickGenre = g => { gbs.current = { ...gbs.current, [f.style]: g }; setF(x => ({ ...x, genre: g })); api.saveSettings({ genreByStyle: { [f.style]: g } }); };
  const setGenre = e => pickGenre(e.target.value);
  // a title asked as a what-if ("Bagaimana jika …"): offer the Bagaimana Jika genre (the rule comes from genre.cjs, via styles:list)
  const whatIfTitle = !!meta?.whatifRe && new RegExp(meta.whatifRe, 'i').test(f.title) && f.genre !== WHATIF && meta.genres.some(g => g.id === WHATIF);
  // Bagaimana Jika: the kind of scenario the title suggests (genre.cjs scenarioFor, via styles:list); the form's own choice wins
  const scenarioSuggest = (() => {
    if (!meta?.scenarios) return 'KEJUTAN';
    const by = Object.fromEntries(meta.scenarios.map(x => [x.id, x]));
    return (meta.suggestOrder || []).find(id => by[id] && new RegExp(by[id].title, 'i').test(f.title.replace(/\b(?:nggak|ngga|enggak|gak)\b/gi, 'tidak'))) || 'KEJUTAN';
  })();
  const scenario = f.scenario || scenarioSuggest, scenarioInfo = meta?.scenarios?.find(x => x.id === scenario);
  useEffect(() => { if (!running) api.pendingAgents().then(setPending); }, [running, exit]);
  const resume = async s => { setErr(''); const r = await onResume(s); if (!r.ok) setErr(r.error); };
  useEffect(() => { const t = setTimeout(() => { if (f.title.trim()) api.slug(f.title).then(setSlug); else setSlug(''); }, 200); return () => clearTimeout(t); }, [f.title]);
  useEffect(() => { const el = logRef.current; if (el) el.scrollTop = el.scrollHeight; }, [log]);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const mine = meta ? meta.styles.filter(s => s.personal) : [], lib = meta ? meta.styles.filter(s => !s.personal) : [];
  const style = meta?.styles.find(s => s.slug === f.style);
  const create = async () => { setErr(''); const r = await onCreate({ ...f, ...(f.genre === WHATIF ? { scenario } : {}), dur: Number(f.dur), speed: Number(f.speed) }); if (!r.ok) setErr(r.error); };
  const locked = !!running;
  // "Buatkan 3 topik": options from a cheap sonnet call; picking one fills TOPIK
  // Bagaimana Jika: every option has its own duration; DURASI is the lower limit (durMin: what the owner chose by hand), and picking
  // an option sets the film's duration (f.dur) to that option's
  const [tp, setTp] = useState({ busy: false, options: [], durations: [], error: '', sel: null, seconds: null });
  const [durMin, setDurMin] = useState(60);
  const setDur = e => { const dur = Number(e.target.value); setDurMin(dur); setF(x => ({ ...x, dur })); };
  const setDelivery = e => { const d = meta.deliveries.find(x => x.id === e.target.value); setF(x => ({ ...x, delivery: d.id, voiceId: d.voice_id, speed: d.speed })); };
  const durations = [...new Set([...(meta?.durations || [30, 40, 45, 50, 60, 75, 90, 120, 180]), Number(f.dur)])].sort((p, q) => p - q);
  const suggest = async () => {
    setTp(x => ({ ...x, busy: true, error: '' }));
    const r = await api.suggestTopics({ title: f.title, dur: f.genre === WHATIF ? durMin : Number(f.dur), style: f.style, genre: f.genre, ...(f.genre === WHATIF ? { scenario } : {}) }).catch(() => ({ ok: false, options: [], error: 'Gagal memanggil CLI.' }));
    setTp(x => ({ busy: false, sel: r.options.length ? null : x.sel, options: r.options.length ? r.options : x.options, durations: r.options.length ? r.durations || [] : x.durations, warnings: r.options.length ? r.warnings || [] : x.warnings, error: r.ok ? '' : r.error || 'Gagal membuat topik.', seconds: r.seconds ?? null }));
  };
  const pick = i => { setTp(x => ({ ...x, sel: i })); setF(x => ({ ...x, topic: tp.options[i], ...(tp.durations[i] ? { dur: tp.durations[i] } : {}) })); };
  return (
    <section className="detail" data-testid="wizard">
      <header className="d-head"><div><h1>New Film</h1><span className="muted">Brief untuk agent headless (Claude Code, langganan Pro). Agent menulis film di films/&lt;slug&gt;/ dan meng-commit source-nya di branch sendiri.</span></div></header>
      <div className="card wiz">
        <label className="field"><span className="k">Judul</span><input value={f.title} onChange={set('title')} disabled={locked} placeholder="mis. Cara Menyimpan Biji Kopi" data-testid="w-title" />
          <span className="muted small mono">{slug ? `films/${slug}/ · feat/film-${slug}` : ''}</span></label>
        <div className="field ta"><span className="k">Topik</span><textarea rows={5} value={f.topic} onChange={set('topic')} disabled={locked} placeholder="Apa yang harus dijelaskan film ini, untuk siapa, fakta atau nama yang wajib muncul." data-testid="w-topic" aria-label="Topik" />
          <div className="topic-side">
            <button onClick={() => suggest()} disabled={locked || tp.busy || !f.title.trim() || !auth?.ok} title="claude -p --model sonnet · judul, durasi, gaya dan tujuan terpilih" data-testid="w-suggest">Buatkan 3 topik</button>
            {tp.busy && <span className="muted small" data-testid="w-topics-busy">{f.genre === WHATIF ? 'membuat topik… (2–4 menit)' : 'membuat topik…'}</span>}
            {!tp.busy && tp.seconds != null && tp.options.length > 0 && <span className="muted small">sonnet · {tp.seconds} dtk</span>}
          </div></div>
        {tp.error && !tp.busy && <div className="topics-err small" data-testid="w-topics-error"><span className="warn-t">{tp.error}</span>
          <button onClick={() => suggest()} disabled={locked || !f.title.trim() || !auth?.ok} data-testid="w-topics-again">Coba lagi</button></div>}
        {tp.options.length > 0 && (
          <div className="topics" role="radiogroup" aria-label="opsi topik" data-testid="w-topics">
            {tp.options.map((o, i) => (
              <label key={i} className={`topic-opt ${tp.sel === i ? 'on' : ''}`} data-testid={`w-opt-${i + 1}`}>
                <input type="radio" name="topic-opt" checked={tp.sel === i} onChange={() => pick(i)} disabled={locked} />
                <span className="n">{i + 1}</span><span className="t">{o}{tp.warnings?.[i] ? <em className="warn-t small" data-testid={`w-opt-warn-${i + 1}`}>{`\n⚠ ${tp.warnings[i]}`}</em> : null}</span>
                {tp.durations[i] ? <span className="badge opt-dur" title="durasi film bila opsi ini dipilih" data-testid={`w-opt-dur-${i + 1}`}>±{tp.durations[i]} dtk</span> : null}</label>))}
            <div className="topics-foot"><span className="muted small">Pilih satu untuk mengisi TOPIK{tp.durations.length ? ' dan DURASI film' : ''} (tetap bisa diedit).</span>
              <button onClick={() => suggest()} disabled={locked || tp.busy || !f.title.trim() || !auth?.ok} data-testid="w-topics-retry">Ulangi</button></div>
          </div>)}
        <div className="row2">
          <label className="field"><span className="k">Durasi</span>
            <select value={f.dur} onChange={setDur} disabled={locked} data-testid="w-dur">{durations.map(d => <option key={d} value={d}>{DUR_LABEL(d)} · {tierOf(d)}</option>)}</select>
            {f.genre === WHATIF && <span className="muted small" data-testid="w-dur-hint">{Number(f.dur) !== durMin ? `film ${f.dur} dtk, dari opsi yang dipilih · batas bawah opsi: ${Math.max(60, durMin)} dtk` : `batas bawah: setiap opsi topik berdurasi ${Math.max(60, durMin) + 1}–119 dtk`}</span>}</label>
          <label className="field"><span className="k">Gaya</span>
            <select value={f.style} onChange={setStyle} disabled={locked} data-testid="w-style">
              {mine.length > 0 && <optgroup label="Style saya">{mine.map(s => <option key={s.slug} value={s.slug}>{s.name}</option>)}</optgroup>}
              <optgroup label="Library">{lib.map(s => <option key={s.slug} value={s.slug}>{s.name}{s.category ? ` · ${s.category}` : ''}</option>)}</optgroup>
            </select></label>
        </div>
        <label className="field"><span className="k">Tujuan</span>
          <select value={f.genre} onChange={setGenre} disabled={locked} data-testid="w-genre" aria-label="Tujuan konten">
            {(meta?.genres || []).map(g => <option key={g.id} value={g.id}>{g.label}</option>)}</select>
          <span className="muted small" data-testid="w-genre-hint">{GENRE_HINT[f.genre] || ''}</span></label>
        {whatIfTitle && <div className="genre-suggest small" data-testid="w-genre-suggest">Judul ini berbentuk "bagaimana jika".
          <button className="small" onClick={() => pickGenre(WHATIF)} disabled={locked} data-testid="w-genre-suggest-use">Pakai tujuan Bagaimana Jika</button></div>}
        {f.genre === WHATIF && <div className="whatif" data-testid="w-whatif">
          <label className="field"><span className="k">Jenis skenario</span>
            <select value={scenario} onChange={set('scenario')} disabled={locked} data-testid="w-scenario" aria-label="Jenis skenario">
              {(meta?.scenarios || []).map(x => <option key={x.id} value={x.id}>{x.id}</option>)}</select>
            <span className="muted small" data-testid="w-scenario-hint">{scenarioInfo ? `${scenarioInfo.hint}${!f.scenario ? ' · disarankan dari judul' : ''}` : ''}</span></label>
          <div className="row3">
            <label className="field" title={CHARACTER_TIP}><span className="k">Karakter</span><input value={f.character} onChange={set('character')} disabled={locked} maxLength={40} placeholder="kosong: penonton jadi tokoh utama" title={CHARACTER_TIP} data-testid="w-character" />
              <span className="muted small" data-testid="w-character-hint">{CHARACTER_TIP}</span></label>
            <label className="field"><span className="k">Objek personal</span><input value={f.object} onChange={set('object')} disabled={locked} maxLength={40} placeholder="mis. kedelai (kembali di penutup)" data-testid="w-object" /></label>
          </div>
          <label className="field"><span className="k">Twist</span><input value={f.twist} onChange={set('twist')} disabled={locked} maxLength={200} placeholder="pihak yang justru untung, mis. petani kopi yang menjual ke luar negeri" data-testid="w-twist" /></label>
          <label className="field"><span className="k">CTA</span><input value={f.cta} onChange={set('cta')} disabled={locked} maxLength={120} placeholder={meta?.whatifCta || ''} data-testid="w-whatif-cta" /></label>
          <span className="muted small" data-testid="w-cta-hint">CTA diucapkan persis di akhir film, bersama tombol FOLLOW dan SUBSCRIBE; bila diawali pertanyaan, pertanyaannya jadi penutup tanpa tombol{f.cta.trim() ? '' : ' (kosong: kalimat bawaan di kolom CTA)'}.</span>
          <div className="row3">
            <label className="field"><span className="k">Nama channel</span><input value={f.channel} onChange={set('channel')} disabled={locked} maxLength={40} placeholder="opsional, tampil di end card" data-testid="w-channel" /></label>
          </div>
          <label className="check small"><input type="checkbox" checked={f.research} onChange={e => setF(x => ({ ...x, research: e.target.checked }))} disabled={locked} data-testid="w-research" />
            Izinkan riset web untuk fakta spesifik (WHATIF_RESEARCH). Bawaan: mati, skenario ditulis tanpa riset, angka ilustrasi hanya dicatat di FACTS.md (tanpa label di layar).</label>
        </div>}
        {f.genre === 'marketing' && <div className="row2" data-testid="w-marketing">
          <label className="field"><span className="k">Produk</span><input value={f.product} onChange={set('product')} disabled={locked} maxLength={60} placeholder="nama produk persis (kosong: dari topik)" data-testid="w-product" /></label>
          <label className="field"><span className="k">CTA</span><input value={f.cta} onChange={set('cta')} disabled={locked} maxLength={200} placeholder='ajakan persis, mis. Pesan lewat QR di meja sekarang!' data-testid="w-cta" /></label>
        </div>}
        <label className="field"><span className="k">Gaya suara</span>
          <select value={f.delivery} onChange={setDelivery} disabled={locked || !meta} data-testid="w-delivery" aria-label="Gaya suara">
            {(meta?.deliveries || []).map(d => <option key={d.id} value={d.id}>{d.label}</option>)}</select>
          <span className="muted small" data-testid="w-delivery-hint">{(d => d ? `${d.voice} · stability ${d.stability} · style ${d.style} · disimpan di voice.json film` : '')(meta?.deliveries?.find(x => x.id === f.delivery))}</span></label>
        <div className="row2">
          <label className="field"><span className="k">Voice</span><input className="mono" value={f.voiceId} onChange={set('voiceId')} disabled={locked} data-testid="w-voice" /><span className="muted small">{meta?.deliveries?.find(d => d.voice_id === f.voiceId)?.voice || ''}</span></label>
          <label className="field"><span className="k">Speed</span><input type="number" min=".7" max="1.2" step=".05" value={f.speed} onChange={set('speed')} disabled={locked} data-testid="w-speed" /></label>
        </div>
        <label className="field"><span className="k">Model</span>
          <select value={f.model} onChange={e => { const m = e.target.value; setF(x => ({ ...x, model: m })); api.saveSettings({ agentModel: m }); }} disabled={locked} data-testid="w-model">
            {(meta?.models || []).map(m => <option key={m.id} value={m.id}>{m.label}</option>)}</select>
          <span className="muted small mono">{f.model}</span></label>
        <div className="field"><span className="k">Preset</span>
          <div className="seg">{[['draft', 'Draft · SUBF 4'], ['final', 'Final · SUBF 10']].map(([k, l]) => <button key={k} className={f.preset === k ? 'on' : ''} onClick={() => setF({ ...f, preset: k })} disabled={locked} data-testid={`w-preset-${k}`}>{l}</button>)}</div></div>
        {style && <div className="muted small">{style.personal ? 'Style pribadi' : 'Style library'}{style.hasEngine ? ' · engine disalin dari styles/' + style.slug + '/engine' : ''}{style.slug === 'kafekita-flat' ? ' · aturan anti-abstrak: penyebab & langkah berupa benda/aksi di meja' : ''}{(style.needs || []).includes('image-generation') ? ' · butuh image generator' : ''}</div>}
        <div className="run">
          <button className="primary" onClick={create} disabled={locked || !auth?.ok || !f.title.trim() || f.topic.trim().length < 10} data-testid="w-create">{running ? 'Agent berjalan…' : 'Create'}</button>
          {running && <button onClick={onStop} data-testid="w-stop">Stop</button>}
          {!auth?.ok && <span className="warn-t small" data-testid="w-auth-warn">{auth == null ? 'cek login CLI…' : !auth.cli ? 'Claude Code CLI tidak ditemukan (Settings)' : 'CLI belum login dengan langganan Pro: jalankan `claude auth login`'}</span>}
          {err && <span className="warn-t small" data-testid="w-error">{err}</span>}
          {exit && !running && (<>
            <span className={`exit ${exit.code === 0 && exit.filmFound ? 'ok' : 'bad'}`} data-testid="w-exit">agent exit {exit.code}{exit.timedOut ? ' (batas waktu)' : ''} · {exit.seconds} dtk · {exit.filmFound ? `films/${exit.slug}/ ada` : 'film tidak terbentuk'}</span>
            {exit.filmFound && <button onClick={() => onOpenFilm(exit.slug)} data-testid="w-open-film">Buka film</button>}
            {exit.resumable && <button className="primary" onClick={() => resume(exit.slug)} disabled={!auth?.ok} data-testid="w-resume">Lanjutkan agent</button>}
            {exit.limit && <span className="warn-t small" data-testid="w-limit">Kuota Pro habis: {exit.limit.replace(/^.*?limit/i, 'limit')}. Lanjutkan setelah kuota pulih.</span>}</>)}
        </div>
      </div>
      {!running && pending.filter(p => p.slug !== exit?.slug).length > 0 && (
        <div className="card pending" data-testid="w-pending"><span className="k">Terhenti</span>
          {pending.filter(p => p.slug !== exit?.slug).map(p => <span key={p.slug} className="pend"><span className="mono">films/{p.slug}/</span><span className="muted small">{fmtDate(p.at)}</span>
            <button onClick={() => resume(p.slug)} disabled={!auth?.ok} data-testid={`w-pending-${p.slug}`}>Lanjutkan agent</button></span>)}</div>)}
      <pre className="log" ref={logRef} data-testid="agent-log">{log || 'Log agent muncul di sini, langsung saat agent bekerja.'}</pre>
    </section>
  );
}

function Detail({ film, running, onRun, onStop, log, exit, defaultPreset, previewOn, onPreview, previewRef, catalog }) {
  const [voice, setVoice] = useState('elevenlabs');
  const [preset, setPreset] = useState(film.preset || defaultPreset || 'final');
  useEffect(() => { setPreset(film.preset || defaultPreset || 'final'); }, [film.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [asrStrict, setAsr] = useState(true), [narrStrict, setNarr] = useState(false), [voiceOnly, setVo] = useState(false), [scriptStrict, setScript] = useState(true);
  const [rep, setRep] = useState(null), [busy, setBusy] = useState(false);
  const logRef = useRef(null);
  const thisRunning = running === film.id, otherRunning = running && !thisRunning;

  // only the newest request may fill the panel: a slow report (ffmpeg loudness) for the film shown before must not land on this one
  const reqRef = useRef(0);
  const refresh = (withMedia = true) => {
    const n = ++reqRef.current; setBusy(true);
    api.report(film.id, voice, withMedia).then(r => { if (n === reqRef.current) setRep(r); }).finally(() => { if (n === reqRef.current) setBusy(false); });
  };
  useEffect(() => { setRep(null); refresh(); }, [film.id, voice]);                        // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (exit && exit.id === film.id) refresh(); }, [exit]);              // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const el = logRef.current; if (el) el.scrollTop = el.scrollHeight; }, [log]);

  return (
    <section className="detail">
      <header className="d-head"><div><h1>{film.name}</h1><span className="muted mono">films/{film.id}/build.sh · {fmtDur(film.dur)}</span></div>
        <div className="actions">
          <button onClick={() => api.open(film.id, 'mp4')} disabled={!rep?.mp4} data-testid="open-mp4">Open MP4</button>
          <button onClick={() => api.open(film.id, 'folder')} data-testid="open-folder">Open folder</button>
          <button className={previewOn ? 'on' : ''} onClick={() => onPreview(!previewOn)} data-testid="open-preview">{previewOn ? 'Tutup preview' : 'Preview'}</button>
        </div>
      </header>

      {previewOn && <Preview key={film.id} ref={previewRef} film={film} catalog={catalog} building={running === film.id} />}

      <div className="card controls">
        <div className="seg" role="radiogroup" aria-label="voice">
          <span className="k">voice</span>
          {['elevenlabs', 'edge'].map(v => <button key={v} className={voice === v ? 'on' : ''} onClick={() => setVoice(v)} disabled={!!running} data-testid={`voice-${v}`}>{v}</button>)}
        </div>
        <div className="toggles">
          <Toggle id="t-asr" label="ASR_STRICT" hint="berhenti bila Whisper mendengar kata lain" value={asrStrict} onChange={setAsr} disabled={!!running} />
          <Toggle id="t-narr" label="NARR_STRICT" hint="berhenti bila coverage di bawah tier" value={narrStrict} onChange={setNarr} disabled={!!running} />
          <Toggle id="t-script" label="SCRIPT_STRICT" hint="tidak build bila naskah gagal rubrik (beat, hook, angka, CTA)" value={scriptStrict} onChange={setScript} disabled={!!running} />
          <Toggle id="t-vo" label="VOICE_ONLY" hint="suara, cek dan timeline saja (murah, cepat)" value={voiceOnly} onChange={setVo} disabled={!!running} />
        </div>
        <div className="seg" role="radiogroup" aria-label="preset">
          <span className="k">preset</span>
          {[['draft', 'Draft · SUBF 4'], ['final', 'Final · SUBF 10']].map(([k, l]) => <button key={k} className={preset === k ? 'on' : ''} onClick={() => setPreset(k)} disabled={!!running} data-testid={`preset-${k}`}>{l}</button>)}
        </div>
        <div className="run">
          <button className="primary" onClick={() => onRun(film.id, { voice, asrStrict, narrStrict, voiceOnly, preset, scriptStrict })} disabled={!!running} data-testid="run">
            {thisRunning ? 'Berjalan…' : 'Run build'}</button>
          {thisRunning && <button onClick={onStop} data-testid="stop">Stop</button>}
          {otherRunning && <span className="muted">build lain sedang berjalan ({running})</span>}
          {exit && exit.id === film.id && !thisRunning && (
            <span className={`exit ${exit.code === 0 ? 'ok' : 'bad'}`} data-testid="exit-code">exit {exit.code}{exit.signal ? ` (${exit.signal})` : ''} · {exit.seconds} dtk</span>)}
        </div>
      </div>

      <Report r={rep} busy={busy && !rep} />

      <pre className="log" ref={logRef} data-testid="log">{log || 'Log build muncul di sini.'}</pre>
    </section>
  );
}

function Settings({ onClose, onSetup }) {
  const [s, setS] = useState(null), [saved, setSaved] = useState(false), [auth, setAuth] = useState(null), [styles, setStyles] = useState([]);
  const check = () => { setAuth(null); api.agentAuth().then(setAuth); };
  useEffect(() => { api.getSettings().then(setS); check(); api.styles().then(m => setStyles(m.styles)); }, []);
  if (!s) return null;
  const save = () => api.saveSettings({ voiceId: s.voiceId, speed: s.speed, bashPath: s.bashPath, cliPath: s.cliPath, defaultStyle: s.defaultStyle, defaultPreset: s.defaultPreset, agentTimeoutMin: s.agentTimeoutMin, agentModel: s.agentModel }).then(c => { setS({ ...s, ...c }); setSaved(true); check(); });
  return (
    <div className="modal" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()} data-testid="settings">
        <h2>Settings</h2>
        <div className="field"><span className="k">ELEVENLABS_API_KEY</span>
          <span className={`badge ${s.keyPresent ? 'pass' : 'warn'}`} data-testid="key-status">{s.keyPresent ? 'ada' : 'tidak ada'}</span>
          <span className="muted small">Hanya status. Nilainya tidak pernah ditampilkan; kunci diteruskan sebagai env ke proses build saja.</span></div>
        <label className="field"><span className="k">Voice ID</span><input value={s.voiceId} onChange={e => setS({ ...s, voiceId: e.target.value })} className="mono" /></label>
        <label className="field"><span className="k">Speed</span><input type="number" min=".7" max="1.2" step=".05" value={s.speed} onChange={e => setS({ ...s, speed: e.target.value })} /><span className="muted small">0.7–1.2 (EL_SPEED)</span></label>
        <label className="field"><span className="k">Git Bash</span><input value={s.bashPath} placeholder={s.detectedBash || 'tidak terdeteksi'} onChange={e => setS({ ...s, bashPath: e.target.value })} className="mono" />
          <span className="muted small">kosong = otomatis: {s.detectedBash || 'tidak ditemukan'}</span></label>
        <h3>Agent (New Film)</h3>
        <label className="field"><span className="k">Claude CLI</span><input value={s.cliPath} placeholder={s.detectedCli || 'tidak terdeteksi'} onChange={e => setS({ ...s, cliPath: e.target.value })} className="mono" data-testid="cli-path" />
          <span className="muted small">kosong = otomatis: {s.detectedCli || 'tidak ditemukan'}</span></label>
        <div className="field"><span className="k">Login Pro</span>
          <span className={`badge ${auth?.ok ? 'pass' : 'warn'}`} data-testid="auth-status">{auth == null ? '…' : auth.ok ? 'ya' : 'tidak'}</span>
          <span className="muted small">{auth?.version || ''} Hanya status. Agent berjalan dengan langganan Claude; login API key berbayar ditolak.</span><button onClick={check}>Cek</button></div>
        <label className="field"><span className="k">Gaya default</span><select value={s.defaultStyle} onChange={e => setS({ ...s, defaultStyle: e.target.value })} data-testid="default-style">
          {styles.map(x => <option key={x.slug} value={x.slug}>{x.personal ? '★ ' : ''}{x.name}</option>)}</select></label>
        <div className="field"><span className="k">Preset default</span><div className="seg">{['draft', 'final'].map(k => <button key={k} className={s.defaultPreset === k ? 'on' : ''} onClick={() => setS({ ...s, defaultPreset: k })}>{k === 'draft' ? 'Draft · SUBF 4' : 'Final · SUBF 10'}</button>)}</div></div>
        <label className="field"><span className="k">Batas waktu</span><input type="number" min="1" max="720" value={s.agentTimeoutMin} onChange={e => setS({ ...s, agentTimeoutMin: e.target.value })} data-testid="agent-timeout" /><span className="muted small">menit per run agent</span></label>
        <div className="field"><span className="k">Folder repo</span><span className="mono small" data-testid="settings-root">{s.root || 'belum dipilih'}</span><button onClick={onSetup} data-testid="settings-setup">Ganti / cek…</button></div>
        <h3>Tentang</h3>
        <div className="about small" data-testid="about">
          <div><b>AnimasiKita Studio</b> <span className="mono" data-testid="about-version">v{s.version || '?'}</span> <span className="muted mono">· Electron {s.electron || '?'}</span></div>
          <div className="muted">Pipeline film dibangun di atas Lemo-Opuscar oleh Lemomo (LemoLab), github.com/lemomo-ai/lemo-opuscar: kode MIT, docs CC BY-NC 4.0 (lisensi lengkap: LICENSE di folder repo). Pustaka pihak ketiga di aplikasi ini: Electron, React, three.js (MIT); lisensinya ikut di folder instalasi.</div>
        </div>
        <div className="sheet-foot">{saved && <span className="ok">tersimpan</span>}<button onClick={onClose}>Tutup</button><button className="primary" onClick={save} data-testid="save-settings">Simpan</button></div>
      </div>
    </div>
  );
}


// First run (no settings.json yet, or no valid repo folder): pick the library folder and see what the machine has. Saves to the same
// settings.json as dev mode; every pipeline path in the main process comes from this folder.
function Setup({ initial, onDone, onCancel }) {
  const [st, setSt] = useState(initial), [dir, setDir] = useState(initial.root || initial.candidate || initial.defaultRepo), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const check = async d => { setBusy(true); setErr(''); setSt(await api.setupStatus(d)); setBusy(false); };
  const pick = async () => { const d = await api.setupPick(); if (d) { setDir(d); check(d); } };
  const save = async () => { setBusy(true); const r = await api.setupSave(dir); setBusy(false); if (r.ok) onDone(r.status); else { setErr(r.error); setSt(r.status); } };
  const repoOk = st.checks.find(c => c.id === 'repo')?.ok;
  return (
    <div className="setup" data-testid="setup">
      <div className="sheet setup-sheet">
        <h2>Selamat datang di AnimasiKita Studio</h2>
        <p className="muted">Studio ini memakai pipeline di folder repo AnimasiKita (core/, styles/, films/, tools/). Pilih foldernya sekali; pilihan disimpan di settings.json yang sama dengan mode dev.</p>
        <label className="field"><span className="k">Folder repo</span>
          <input className="mono" value={dir} onChange={e => setDir(e.target.value)} onBlur={() => check(dir)} data-testid="setup-dir" />
          <button onClick={pick} disabled={busy} data-testid="setup-pick">Pilih…</button>
          <button onClick={() => check(dir)} disabled={busy} data-testid="setup-check">Cek</button></label>
        <table className="checks" data-testid="setup-checks"><tbody>
          {st.checks.map(c => (
            <tr key={c.id} data-testid={`check-${c.id}`}><td>{c.label}</td>
              <td><span className={`badge ${c.ok ? 'pass' : c.id === 'repo' ? 'fail' : 'warn'}`}>{c.ok ? 'ok' : c.id === 'repo' ? 'belum' : 'cek'}</span></td>
              <td className="muted small mono">{c.detail}</td></tr>))}
        </tbody></table>
        <p className="muted small">Hanya folder repo yang wajib. Yang lain boleh menyusul: build, suara dan agent memeriksanya lagi saat dijalankan. Kunci ElevenLabs hanya dibaca sebagai status (ada/tidak).</p>
        <div className="sheet-foot">
          <span className="muted small mono">{st.userData}\settings.json</span>
          {err && <span className="warn-t small" data-testid="setup-error">{err}</span>}
          {onCancel && <button onClick={onCancel}>Batal</button>}
          <button className="primary" onClick={save} disabled={busy || !repoOk} data-testid="setup-save">Simpan & mulai</button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  // gen: a new Studio after setup saves, so every list (films, styles, settings) is read again from the chosen repo
  const [setupSt, setSetupSt] = useState(null), [setupOpen, setSetupOpen] = useState(false), [gen, setGen] = useState(0);
  useEffect(() => { api.setupStatus().then(s => { setSetupSt(s); setSetupOpen(s.needed); }); }, []);
  if (!setupSt) return <div className="app" />;
  if (setupOpen) return <Setup initial={setupSt} onDone={s => { setSetupSt(s); setSetupOpen(false); setGen(g => g + 1); }} onCancel={setupSt.needed ? null : () => setSetupOpen(false)} />;
  return <Studio key={gen} onSetup={() => api.setupStatus().then(s => { setSetupSt(s); setSetupOpen(true); })} />;
}

function Studio({ onSetup }) {
  const [films, setFilms] = useState([]), [loading, setLoading] = useState(true), [sel, setSel] = useState(null);
  const [running, setRunning] = useState(null), [log, setLog] = useState(''), [exit, setExit] = useState(null);
  const [showSettings, setShowSettings] = useState(false), [key, setKey] = useState(null);
  const [view, setView] = useState('film'), [defaults, setDefaults] = useState(null), [auth, setAuth] = useState(null);
  const [agent, setAgent] = useState(null), [agentLog, setAgentLog] = useState(''), [agentExit, setAgentExit] = useState(null);
  const [side, setSide] = useState('films'), [catalog, setCatalog] = useState(null), [previewOn, setPreviewOn] = useState(false);
  const previewRef = useRef(null);

  const reload = () => api.listFilms().then(f => { setFilms(f); setLoading(false); setSel(s => s ?? f[0]?.id ?? null); });
  useEffect(() => {
    reload(); api.running().then(setRunning); api.keyPresent().then(setKey);
    api.assetsList().then(c => setCatalog(c.ok ? c : null));
    api.getSettings().then(setDefaults); api.agentAuth().then(setAuth); api.agentRunning().then(setAgent);
    const offALog = api.onAgentLog(chunk => setAgentLog(l => (l + chunk).slice(-MAX_LOG)));
    const offAExit = api.onAgentExit(x => { setAgent(null); setAgentExit(x); reload(); });
    const offLog = api.onLog(chunk => setLog(l => (l + chunk).slice(-MAX_LOG)));
    const offExit = api.onExit(x => { setRunning(null); setExit(x); reload(); });
    return () => { offLog(); offExit(); offALog(); offAExit(); };
  }, []);                                                                                  // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (id, opts) => {
    setLog(''); setExit(null);
    const r = await api.runBuild(id, opts);
    if (r.ok) setRunning(id); else setLog(`[studio] ${r.error}\n`);
  };
  const film = useMemo(() => films.find(f => f.id === sel), [films, sel]);
  const createFilm = async form => {
    setAgentLog(''); setAgentExit(null);
    const r = await api.createFilm(form);
    if (r.ok) setAgent(r.slug); return r;
  };
  const resumeFilm = async slug => {
    setAgentExit(null); setAgentLog(l => l + `\n— lanjutan —\n`);
    const r = await api.resumeAgent(slug);
    if (r.ok) setAgent(r.slug); return r;
  };
  const busyAny = running || (agent ? `agent:${agent}` : null);
  // an asset from the library goes into the open film through its preview (opened first when it is closed)
  const insertAsset = async entry => {
    if (!film) return { ok: false, error: 'Pilih film dulu (tab Film).' };
    setView('film'); setPreviewOn(true);
    for (let i = 0; i < 100 && !previewRef.current; i++) await new Promise(r => setTimeout(r, 50));
    if (!previewRef.current) return { ok: false, error: 'Preview tidak terbuka' };
    try { return { ok: true, ...(await previewRef.current.insert(entry)) }; } catch (e) { return { ok: false, error: e.message }; }
  };

  return (
    <div className="app">
      <div className="top">
        <div className="brand">Render Studio <span className="muted">AnimasiKita · produksi</span></div>
        <div className="top-r">
          <span className={`badge ${key ? 'pass' : 'warn'}`} title="ELEVENLABS_API_KEY di env user">{key == null ? '…' : key ? 'kunci ElevenLabs: ada' : 'kunci ElevenLabs: tidak ada'}</span>
          <span className={`badge ${auth?.ok ? 'pass' : 'warn'}`} title="Claude Code CLI: login langganan (boolean)" data-testid="top-auth">{auth == null ? '…' : auth.ok ? 'agent: siap' : 'agent: belum login'}</span>
          <button className={view === 'wizard' ? 'primary' : ''} onClick={() => setView(view === 'wizard' ? 'film' : 'wizard')} data-testid="new-film">{view === 'wizard' ? 'Tutup wizard' : 'New Film'}</button>
          <button onClick={() => reload()} disabled={loading}>Muat ulang</button>
          <button onClick={() => setShowSettings(true)} data-testid="open-settings">Settings</button>
        </div>
      </div>
      <div className="body">
        <aside className="list">
          <div className="side-tabs seg" role="tablist">
            <button className={side === 'films' ? 'on' : ''} onClick={() => setSide('films')} data-testid="side-films">Film</button>
            <button className={side === 'assets' ? 'on' : ''} onClick={() => setSide('assets')} data-testid="side-assets">Aset Library</button>
          </div>
          {side === 'films' ? <FilmList films={films} sel={sel} onSel={id => { setSel(id); setView('film'); }} loading={loading} />
            : <AssetLibrary catalog={catalog} film={view === 'film' ? film : null} onInsert={insertAsset} />}
        </aside>
        {view === 'wizard' && defaults ? <Wizard defaults={defaults} auth={auth} running={agent} log={agentLog} exit={agentExit} onCreate={createFilm} onResume={resumeFilm} onStop={() => api.stopAgent()} onOpenFilm={id => { setSel(id); setView('film'); }} />
          : film ? <Detail film={film} running={busyAny} onRun={run} onStop={() => api.stopBuild()} log={log} exit={exit} defaultPreset={defaults?.defaultPreset}
              previewOn={previewOn} onPreview={setPreviewOn} previewRef={previewRef} catalog={catalog} />
          : <section className="detail muted pad">Pilih film.</section>}
      </div>
      {showSettings && <Settings onSetup={() => { setShowSettings(false); onSetup(); }} onClose={() => { setShowSettings(false); api.keyPresent().then(setKey); api.getSettings().then(setDefaults); api.agentAuth().then(setAuth); }} />}
    </div>
  );
}
