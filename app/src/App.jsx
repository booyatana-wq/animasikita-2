import { useEffect, useMemo, useRef, useState } from 'react';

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

function FilmList({ films, sel, onSel, loading }) {
  return (
    <aside className="list">
      <div className="list-head">Film <span className="muted">{loading ? 'memuat…' : `${films.length} di films/`}</span></div>
      {films.map(f => (
        <button key={f.id} className={`film ${sel === f.id ? 'on' : ''}`} onClick={() => onSel(f.id)} data-testid={`film-${f.id}`}>
          <div className="film-top"><b>{f.name}</b><span className="muted mono">{f.id}</span></div>
          <div className="film-row"><span>{fmtDur(f.dur)}</span><CoverageBadge c={f.coverage} />{f.coverage?.voice && <span className="muted">{f.coverage.voice}</span>}</div>
          <div className="film-row muted">{f.mp4 ? <>▶ {f.mp4.name} · {fmtDate(f.mp4.mtimeMs)}</> : 'belum ada MP4'}</div>
        </button>
      ))}
      {!loading && !films.length && <p className="muted pad">Tidak ada folder di films/ yang punya build.sh.</p>}
    </aside>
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
    <div className="card report" data-testid="report">
      <div className="rep-row"><span className="k">Coverage</span><CoverageBadge c={r.coverage} />
        {r.coverage?.spoken != null && <span className="muted">{r.coverage.spoken} dtk narasi dari {r.coverage.duration} dtk · jeda terpanjang {r.coverage.longestGap ?? '–'} dtk · {r.coverage.voDir}/</span>}</div>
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

function Detail({ film, running, onRun, onStop, log, exit }) {
  const [voice, setVoice] = useState('elevenlabs');
  const [asrStrict, setAsr] = useState(true), [narrStrict, setNarr] = useState(false), [voiceOnly, setVo] = useState(false);
  const [rep, setRep] = useState(null), [busy, setBusy] = useState(false);
  const logRef = useRef(null);
  const thisRunning = running === film.id, otherRunning = running && !thisRunning;

  const refresh = (withMedia = true) => { setBusy(true); api.report(film.id, voice, withMedia).then(setRep).finally(() => setBusy(false)); };
  useEffect(() => { setRep(null); refresh(); }, [film.id, voice]);                        // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (exit && exit.id === film.id) refresh(); }, [exit]);              // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const el = logRef.current; if (el) el.scrollTop = el.scrollHeight; }, [log]);

  return (
    <section className="detail">
      <header className="d-head"><div><h1>{film.name}</h1><span className="muted mono">films/{film.id}/build.sh · {fmtDur(film.dur)}</span></div>
        <div className="actions">
          <button onClick={() => api.open(film.id, 'mp4')} disabled={!rep?.mp4} data-testid="open-mp4">Open MP4</button>
          <button onClick={() => api.open(film.id, 'folder')} data-testid="open-folder">Open folder</button>
        </div>
      </header>

      <div className="card controls">
        <div className="seg" role="radiogroup" aria-label="voice">
          <span className="k">voice</span>
          {['elevenlabs', 'edge'].map(v => <button key={v} className={voice === v ? 'on' : ''} onClick={() => setVoice(v)} disabled={!!running} data-testid={`voice-${v}`}>{v}</button>)}
        </div>
        <div className="toggles">
          <Toggle id="t-asr" label="ASR_STRICT" hint="berhenti bila Whisper mendengar kata lain" value={asrStrict} onChange={setAsr} disabled={!!running} />
          <Toggle id="t-narr" label="NARR_STRICT" hint="berhenti bila coverage di bawah tier" value={narrStrict} onChange={setNarr} disabled={!!running} />
          <Toggle id="t-vo" label="VOICE_ONLY" hint="suara, cek dan timeline saja (murah, cepat)" value={voiceOnly} onChange={setVo} disabled={!!running} />
        </div>
        <div className="run">
          <button className="primary" onClick={() => onRun(film.id, { voice, asrStrict, narrStrict, voiceOnly })} disabled={!!running} data-testid="run">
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

function Settings({ onClose }) {
  const [s, setS] = useState(null), [saved, setSaved] = useState(false);
  useEffect(() => { api.getSettings().then(setS); }, []);
  if (!s) return null;
  const save = () => api.saveSettings({ voiceId: s.voiceId, speed: s.speed, bashPath: s.bashPath }).then(c => { setS({ ...s, ...c }); setSaved(true); });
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
        <div className="field"><span className="k">Library</span><span className="mono small">{s.root}</span></div>
        <div className="sheet-foot">{saved && <span className="ok">tersimpan</span>}<button onClick={onClose}>Tutup</button><button className="primary" onClick={save} data-testid="save-settings">Simpan</button></div>
      </div>
    </div>
  );
}

export default function App() {
  const [films, setFilms] = useState([]), [loading, setLoading] = useState(true), [sel, setSel] = useState(null);
  const [running, setRunning] = useState(null), [log, setLog] = useState(''), [exit, setExit] = useState(null);
  const [showSettings, setShowSettings] = useState(false), [key, setKey] = useState(null);

  const reload = () => api.listFilms().then(f => { setFilms(f); setLoading(false); setSel(s => s ?? f[0]?.id ?? null); });
  useEffect(() => {
    reload(); api.running().then(setRunning); api.keyPresent().then(setKey);
    const offLog = api.onLog(chunk => setLog(l => (l + chunk).slice(-MAX_LOG)));
    const offExit = api.onExit(x => { setRunning(null); setExit(x); reload(); });
    return () => { offLog(); offExit(); };
  }, []);                                                                                  // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (id, opts) => {
    setLog(''); setExit(null);
    const r = await api.runBuild(id, opts);
    if (r.ok) setRunning(id); else setLog(`[studio] ${r.error}\n`);
  };
  const film = useMemo(() => films.find(f => f.id === sel), [films, sel]);

  return (
    <div className="app">
      <div className="top">
        <div className="brand">Render Studio <span className="muted">AnimasiKita · produksi</span></div>
        <div className="top-r">
          <span className={`badge ${key ? 'pass' : 'warn'}`} title="ELEVENLABS_API_KEY di env user">{key == null ? '…' : key ? 'kunci ElevenLabs: ada' : 'kunci ElevenLabs: tidak ada'}</span>
          <button onClick={() => reload()} disabled={loading}>Muat ulang</button>
          <button onClick={() => setShowSettings(true)} data-testid="open-settings">Settings</button>
        </div>
      </div>
      <div className="body">
        <FilmList films={films} sel={sel} onSel={setSel} loading={loading} />
        {film ? <Detail film={film} running={running} onRun={run} onStop={() => api.stopBuild()} log={log} exit={exit} />
          : <section className="detail muted pad">Pilih film.</section>}
      </div>
      {showSettings && <Settings onClose={() => { setShowSettings(false); api.keyPresent().then(setKey); }} />}
    </div>
  );
}
