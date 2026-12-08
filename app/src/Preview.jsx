// Real-time preview of a film page: the page itself (served from the repo on 127.0.0.1) in a frame, scaled down. Sliders change the camera
// (zoom, azimuth, elevation) and the light (sun, sky, sun colour); each change reaches the page 50 ms after the slider rests and the page
// renders one frame without reloading (app/preview/studio-hook.js). Every change is also saved to films/<id>/studio/scene.json, which
// the build reads too. Assets inserted from the Aset Library appear here and can be moved, turned, scaled or removed.
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { debounce, latestOnly } from './debounce.js';

const api = window.studio;
const SCALE = .25;                                                    // the 1080×1920 page shown at 270×480
const CAM = [['zoom', 'Zoom', .4, 2.5, .01, '×'], ['az', 'Sudut kiri–kanan', -180, 180, 1, '°'], ['el', 'Sudut atas–bawah', -60, 60, 1, '°']];
const LIGHT = [['sun', 'Matahari', 0, 3, .01, '×'], ['hemi', 'Cahaya langit', 0, 3, .01, '×']];
const SIZE = { 'kafekita-flat': .126, 'doodle-cerita': 1.6 };        // a person's height in the style's units (app/preview/catalog.json)
const fix = (v, d = 2) => (Math.round(v * 10 ** d) / 10 ** d).toString();

function Slider({ id, label, min, max, step, unit, value, onChange, disabled }) {
  return (
    <label className="pv-slider"><span className="k">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} disabled={disabled} data-testid={`pv-${id}`} />
      <span className="mono small pv-val">{fix(value)}{unit}</span></label>
  );
}

export const Preview = forwardRef(function Preview({ film, catalog, building }, ref) {
  const frame = useRef(null);
  const [info, setInfo] = useState(null), [scene, setScene] = useState(null), [ready, setReady] = useState(null);
  const [t, setT] = useState(0), [busy, setBusy] = useState(false), [ms, setMs] = useState(null), [err, setErr] = useState('');
  const [sel, setSel] = useState(null), [range, setRange] = useState(null);
  const pending = useRef(new Map()), reqN = useRef(0), live = useRef({}), root = useRef(null), renders = useRef(0);
  // for the e2e and the curious: when the last frame came back (renderer clock) and how many frames were rendered
  const mark = () => { const el = root.current; if (el) { el.dataset.rendered = String(performance.now()); el.dataset.renders = String(++renders.current); } };
  live.current = { info, scene, ready, t, film };

  // —— messages to and from the page: each request has an id, the page answers it once ——
  const ask = (msg, timeout = 20000) => new Promise((resolve, reject) => {
    const w = frame.current?.contentWindow, url = live.current.info?.url;
    if (!w || !url) return reject(new Error('preview belum terbuka'));
    const req = ++reqN.current;
    const timer = setTimeout(() => { pending.current.delete(req); reject(new Error('preview tidak menjawab')); }, timeout);
    pending.current.set(req, m => { clearTimeout(timer); if (m.studio === 'error') reject(new Error(m.error)); else resolve(m); });
    w.postMessage({ ...msg, req }, new URL(url).origin);
  });
  useEffect(() => {
    const on = e => {
      const url = live.current.info?.url;
      if (!frame.current || e.source !== frame.current.contentWindow || !url || e.origin !== new URL(url).origin) return;
      const m = e.data; if (!m || typeof m.studio !== 'string') return;
      if (m.studio === 'ready') { setReady({ boot: m.boot, dur: m.dur }); return; }
      const p = pending.current.get(m.req); if (p) { pending.current.delete(m.req); p(m); }
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, []);

  useEffect(() => {
    let alive = true; setReady(null); setInfo(null); setScene(null); setSel(null); setErr('');
    api.previewOpen(film.id).then(r => { if (!alive) return; if (!r.ok) setErr(r.error); else { setInfo(r); setScene(r.scene); } });
    return () => { alive = false; };
  }, [film.id]);
  useEffect(() => {                                                   // a page without the hook never says ready
    if (!info?.hook || ready) return undefined;
    const x = setTimeout(() => setErr('preview tidak siap setelah 90 dtk (lihat konsol halaman film)'), 90000);
    return () => clearTimeout(x);
  }, [info, ready]);

  // one render at a time; the newest request wins (debounce 50 ms in front of it)
  const render = useMemo(() => latestOnly(async payload => {
    setBusy(true);
    try { const r = await ask({ studio: 'render', t: live.current.t, ...payload }); setMs(r.ms); setErr(''); mark(); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }), []);                                                            // eslint-disable-line react-hooks/exhaustive-deps
  const pushView = useMemo(() => debounce(view => render({ view }), 50), [render]);
  const pushTime = useMemo(() => debounce(() => render({}), 50), [render]);
  const pushAssets = useMemo(() => debounce(assets => render({ assets }), 50), [render]);
  const saveView = useMemo(() => debounce((id, view) => api.sceneView(id, view).then(r => { if (!r.ok) setErr(r.error); }), 400), []);
  const saveAsset = useMemo(() => debounce((id, a) => api.sceneUpdate(id, a.id, { at: a.at, yaw: a.yaw, scale: a.scale }).then(r => { if (!r.ok) setErr(r.error); }), 400), []);
  useEffect(() => () => { saveView.flush(); saveAsset.flush(); }, [film.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) { setT(x => Math.min(x, (ready.dur || 1) - .01)); render({}); } }, [ready]);   // eslint-disable-line react-hooks/exhaustive-deps

  const setPart = (part, k, v) => {
    const s = { ...live.current.scene, [part]: { ...live.current.scene[part], [k]: v } };
    setScene(s); const view = { camera: s.camera, light: s.light }; pushView(view); saveView(film.id, view);
  };
  const reset = () => { const s = { ...scene, camera: { zoom: 1, az: 0, el: 0 }, light: { sun: 1, hemi: 1, color: '' } }; setScene(s); const view = { camera: s.camera, light: s.light }; pushView(view); saveView(film.id, view); };

  const asset = scene?.assets.find(a => a.id === sel) || null;
  const select = a => {
    setSel(a?.id || null);
    if (a) { const r = 6 * (SIZE[info?.style] || 1); setRange({ x: [a.at[0] - r, a.at[0] + r], z: [a.at[2] - r, a.at[2] + r], s: [a.scale / 5, a.scale * 5] }); }
  };
  const setAsset = patch => {
    const s = { ...live.current.scene, assets: live.current.scene.assets.map(a => (a.id === sel ? { ...a, ...patch } : a)) };
    setScene(s); pushAssets(s.assets); saveAsset(film.id, s.assets.find(a => a.id === sel));
  };
  const remove = async () => {
    const r = await api.sceneRemove(film.id, sel); if (!r.ok) return setErr(r.error);
    setScene(r.scene); setSel(null); render({ assets: r.scene.assets });
  };

  // the Aset Library inserts through here: under the camera's target at the current time, then one render with the new asset
  useImperativeHandle(ref, () => ({
    async insert(entry) {
      for (let i = 0; i < 1800 && !live.current.ready; i++) await new Promise(r => setTimeout(r, 50));
      if (!live.current.ready) throw new Error('preview belum siap');
      const { at } = await ask({ studio: 'target', t: live.current.t });
      const r = await api.sceneInsert(live.current.film.id, { style: entry.style, asset: entry.id, at });
      if (!r.ok) throw new Error(r.error);
      const item = r.scene.assets[r.scene.assets.length - 1];
      setScene(r.scene); select(item);
      setBusy(true);
      try { const x = await ask({ studio: 'render', t: live.current.t, assets: r.scene.assets }); setMs(x.ms); mark(); return { id: item.id, count: x.assets }; } finally { setBusy(false); }
    },
  }));

  const label = a => catalog?.assets.find(e => e.id === a.asset && e.style === a.style)?.label || a.asset;
  const lock = !ready || !!building;
  return (
    <div className="card preview" ref={root} data-testid="preview" data-boot={ready?.boot || ''}>
      <div className="pv-stage">
        {info?.hook ? <div className="pv-frame" style={{ width: 1080 * SCALE, height: 1920 * SCALE }}>
          <iframe ref={frame} src={info.url} title="preview" sandbox="allow-scripts allow-same-origin" data-testid="preview-frame"
            style={{ width: 1080, height: 1920, transform: `scale(${SCALE})` }} />
          {(busy || !ready) && <span className="spin" data-testid="preview-spinner" title={ready ? 'merender…' : 'memuat halaman film…'} />}
        </div> : <div className="pv-frame pv-none muted small">{info ? 'Film ini belum memasang hook preview: dua baris di src/main.js (lihat ANIMASIKITA.md, "Preview & Aset Library").' : err || 'membuka preview…'}</div>}
        <div className="small muted pv-stat">
          {ready ? <>render <b className={ms != null && ms < 100 ? 'ok' : 'warn-t'} data-testid="preview-ms">{ms == null ? '…' : `${ms} ms`}</b> · {info?.style || 'gaya ?'} · {scene?.assets.length || 0} aset</> : 'memuat…'}
        </div>
      </div>
      <div className="pv-controls">
        <Slider id="t" label="Detik" min={0} max={Math.max(.1, (ready?.dur || 1) - .01)} step={.05} unit=" dtk" value={t} onChange={v => { setT(v); live.current.t = v; pushTime(); }} disabled={!ready} />
        <div className="pv-group"><span className="k">Kamera</span>
          {CAM.map(([k, l, a, b, s, u]) => <Slider key={k} id={k} label={l} min={a} max={b} step={s} unit={u} value={scene?.camera[k] ?? 0} onChange={v => setPart('camera', k, v)} disabled={lock} />)}</div>
        <div className="pv-group"><span className="k">Cahaya</span>
          {LIGHT.map(([k, l, a, b, s, u]) => <Slider key={k} id={k} label={l} min={a} max={b} step={s} unit={u} value={scene?.light[k] ?? 1} onChange={v => setPart('light', k, v)} disabled={lock} />)}
          <label className="pv-slider"><span className="k">Warna matahari</span>
            <input type="color" value={scene?.light.color || '#ffffff'} onChange={e => setPart('light', 'color', e.target.value)} disabled={lock} data-testid="pv-color" />
            <button className="small" onClick={() => setPart('light', 'color', '')} disabled={lock || !scene?.light.color} data-testid="pv-color-orig">asli</button></label>
          <button onClick={reset} disabled={lock} data-testid="pv-reset">Reset kamera & cahaya</button></div>
        <div className="pv-group"><span className="k">Aset di film ini</span>
          {!scene?.assets.length && <span className="muted small">Belum ada. Klik aset di tab Aset Library.</span>}
          <div className="pv-assets" data-testid="pv-assets">{scene?.assets.map(a => (
            <button key={a.id} className={sel === a.id ? 'on' : ''} onClick={() => select(a)} data-testid={`pv-asset-${a.id}`}>{label(a)} <span className="muted mono">{a.id}</span></button>))}</div>
          {asset && range && <>
            <Slider id="x" label="Geser X" min={range.x[0]} max={range.x[1]} step={(range.x[1] - range.x[0]) / 400} unit="" value={asset.at[0]} onChange={v => setAsset({ at: [v, asset.at[1], asset.at[2]] })} disabled={lock} />
            <Slider id="z" label="Geser Z" min={range.z[0]} max={range.z[1]} step={(range.z[1] - range.z[0]) / 400} unit="" value={asset.at[2]} onChange={v => setAsset({ at: [asset.at[0], asset.at[1], v] })} disabled={lock} />
            <Slider id="yaw" label="Putar" min={-180} max={180} step={1} unit="°" value={asset.yaw} onChange={v => setAsset({ yaw: v })} disabled={lock} />
            <Slider id="scale" label="Skala" min={range.s[0]} max={range.s[1]} step={(range.s[1] - range.s[0]) / 400} unit="×" value={asset.scale} onChange={v => setAsset({ scale: v })} disabled={lock} />
            <button onClick={remove} disabled={lock} data-testid="pv-remove">Hapus aset</button></>}
        </div>
        {building && <span className="warn-t small">Build sedang berjalan: perubahan dikunci sampai selesai.</span>}
        {err && <span className="warn-t small" data-testid="preview-error">{err}</span>}
        <span className="muted small">Tersimpan di films/{film.id}/studio/scene.json; build berikutnya memakainya.</span>
      </div>
    </div>
  );
});
