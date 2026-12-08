// The Aset Library (sidebar): the props, people and world pieces the styles' engines can build (app/preview/catalog.json), as a thumbnail
// grid filtered by category and style. A click inserts the asset into the film that is open, through its preview (no JSON by hand).
import { useEffect, useState } from 'react';

const api = window.studio;

export function AssetLibrary({ catalog, film, onInsert }) {
  const [style, setStyle] = useState('all'), [cat, setCat] = useState('all');
  const [thumbs, setThumbs] = useState({}), [loading, setLoading] = useState({}), [msg, setMsg] = useState(null), [busy, setBusy] = useState(null);

  useEffect(() => {                                                   // thumbnails, one style at a time (rendered once, then cached)
    if (!catalog) return undefined;
    let alive = true;
    (async () => {
      for (const s of catalog.styles) {
        setLoading(l => ({ ...l, [s.id]: true }));
        const r = await api.assetThumbs(s.id);
        if (!alive) return;
        setLoading(l => ({ ...l, [s.id]: false }));
        if (r.ok) setThumbs(t => ({ ...t, ...Object.fromEntries(Object.entries(r.thumbs).map(([id, u]) => [`${s.id}/${id}`, u])) }));
      }
    })();
    return () => { alive = false; };
  }, [catalog]);

  if (!catalog) return <p className="muted pad">Memuat katalog aset…</p>;
  const list = catalog.assets.filter(a => (style === 'all' || a.style === style) && (cat === 'all' || a.cat === cat));
  const styleLabel = id => catalog.styles.find(s => s.id === id)?.label || id;
  const insert = async a => {
    setBusy(`${a.style}/${a.id}`); setMsg(null);
    const r = await onInsert(a);
    setBusy(null);
    setMsg(r.ok ? { ok: true, text: `${a.label} masuk ke ${film?.name || 'film'} (${r.id})` } : { ok: false, text: r.error });
  };
  return (
    <div className="lib" data-testid="asset-library">
      <div className="lib-filters">
        <select value={style} onChange={e => setStyle(e.target.value)} data-testid="lib-style" aria-label="Gaya">
          <option value="all">Semua gaya</option>
          {catalog.styles.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <div className="seg lib-cats" role="radiogroup" aria-label="Kategori">
          {[{ id: 'all', label: 'Semua' }, ...catalog.categories].map(c => (
            <button key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => setCat(c.id)} data-testid={`lib-cat-${c.id}`}>{c.label}</button>))}
        </div>
      </div>
      <div className="muted small lib-target">{film ? <>Klik untuk memasukkan ke <b>{film.name}</b></> : 'Pilih film dulu (tab Film).'}</div>
      {msg && <div className={`small ${msg.ok ? 'ok' : 'warn-t'}`} data-testid="lib-msg">{msg.text}</div>}
      <div className="lib-grid" data-testid="lib-grid">
        {list.map(a => {
          const k = `${a.style}/${a.id}`, src = thumbs[k];
          return (
            <button key={k} className="lib-item" onClick={() => insert(a)} disabled={!film || !!busy} title={`${a.label} · ${styleLabel(a.style)} · ${a.cat}`} data-testid={`asset-${a.style}-${a.id}`}>
              {src ? <img src={src} alt="" /> : <span className="lib-ph">{loading[a.style] ? '…' : a.label.slice(0, 1)}</span>}
              <span className="lib-label">{busy === k ? 'memasukkan…' : a.label}</span>
              <span className="lib-meta muted">{a.cat} · {styleLabel(a.style)}</span>
            </button>);
        })}
        {!list.length && <p className="muted small">Tidak ada aset untuk filter ini.</p>}
      </div>
    </div>
  );
}
