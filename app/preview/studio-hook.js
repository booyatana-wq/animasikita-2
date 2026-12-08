// Render Studio's hook in a film page (KafeKita Flat, Doodle Cerita). A film opts in with two lines in its src/main.js:
//   const studio = await import('/app/preview/studio-hook.js').then(m => m.attach({ world, ctx, rig, camera, sun, post, applyAt }));   // after makePost
//   studio.cam(tg, t);                                                                                                 // in applyAt, after rig.apply (t: film time)
// It reads the film's studio/scene.json (written by Render Studio, never by hand): a camera offset (zoom, azimuth, elevation, in degrees),
// the light (sun and sky intensity, sun colour) and assets from the Aset Library (built by the factories in styles/<style>/engine/).
// The default scene.json changes nothing, so the film renders exactly as before; every renderer (video, still, readcheck) reads the same file.
// With ?studio=1 (Render Studio's preview) the page also answers the studio window: new values are applied and one frame is rendered,
// without reloading the page. Messages are accepted only from the parent window.
// Each asset may carry a timeline (app/preview/timeline.js): when it is on screen (t0..t1), how it enters and leaves (the styles' sticker pop,
// a fade, or nothing) and a move from "at" to "to". cam(tg, t) poses every asset for the film time t; a page that calls cam(tg) without t
// gets every asset always there and still, as before the timeline. An asset with no timeline fields is posed exactly as before either way.
import * as THREE from 'three';
import { stateAt } from './timeline.js';

export const DEFAULT_VIEW = { camera: { zoom: 1, az: 0, el: 0 }, light: { sun: 1, hemi: 1, color: '' } };
const BOOT = Math.random().toString(36).slice(2, 10);            // one id per page load: the preview proves it never reloaded
const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
const DEG = Math.PI / 180;

// a pixel sprite for voxel.js's makeMonster, from rows of characters and a palette (as the films' toArt)
export const toArt = (rows, pal) => {
  const cells = []; rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.' && pal[ch]) cells.push([i, j, pal[ch]]); }));
  return { w: Math.max(...rows.map(r => r.length)), h: rows.length, cells };
};

// build one catalog asset with its style's engine module; returns a THREE.Object3D
const modules = new Map();
export async function buildAsset(entry, world) {
  const url = `/styles/${entry.style}/engine/${entry.module}`;
  if (!modules.has(url)) {
    const m = await import(url);
    if (typeof m.setTex === 'function') {                          // Doodle Cerita's painted textures need a texture maker with repeat
      const aniso = world.renderer.capabilities.getMaxAnisotropy();
      m.setTex((cv, rep) => { const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = aniso; if (rep) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(...rep); } return x; });
    }
    modules.set(url, m);
  }
  const fn = modules.get(url)[entry.fn];
  if (typeof fn !== 'function') throw new Error(`${url} has no ${entry.fn}()`);
  const args = (entry.args || []).map(a => a === '$world' ? world : a && typeof a === 'object' && a.$art ? toArt(a.$art, a.pal || {}) : a);
  const r = fn(...args);
  if (entry.init && typeof r.set === 'function') r.set(entry.init);
  if (entry.uset && typeof r.userData?.set === 'function') r.userData.set(...entry.uset);
  const obj = r && r.isObject3D ? r : r && r.root && r.root.isObject3D ? r.root : null;
  if (!obj) throw new Error(`${entry.fn}() did not return an object to place`);
  obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return obj;
}

// the camera offset: orbit about the target by az (around the vertical) and el (around the camera's right), then move in or out by zoom
export function orbit(camera, tg, cam) {
  if (!cam || (cam.zoom === 1 && !cam.az && !cam.el)) return;
  const v = camera.position.clone().sub(tg);
  const qa = new THREE.Quaternion().setFromAxisAngle(Y, (cam.az || 0) * DEG);
  v.applyQuaternion(qa); camera.quaternion.premultiply(qa);
  const right = X.clone().applyQuaternion(camera.quaternion);
  const len = v.length(), up = Math.asin(Math.max(-1, Math.min(1, v.y / Math.max(1e-9, len))));
  const el = Math.max(-80 * DEG - up, Math.min(85 * DEG - up, (cam.el || 0) * DEG));   // never past the pole
  const qe = new THREE.Quaternion().setFromAxisAngle(right, -el);
  v.applyQuaternion(qe); camera.quaternion.premultiply(qe);
  camera.position.copy(tg).add(v.multiplyScalar(1 / Math.max(.05, cam.zoom || 1)));
}

export async function attach({ world, ctx, rig, camera, sun, post = null, applyAt = null }) {
  const { scene, renderer } = world;
  const base = location.pathname.replace(/[^/]*$/, '');            // the film folder as served
  const hemi = []; scene.traverse(o => { if (o.isHemisphereLight) hemi.push([o, o.intensity]); });
  const sun0 = { intensity: sun.intensity, color: sun.color.clone() };
  let view = structuredClone(DEFAULT_VIEW), catalog = null;
  const placed = new Map();                                        // asset id → { asset, style, obj, a (the saved record), h (height at scale 1) }
  const OFF = +(new URLSearchParams(location.search).get('off') || 0);
  const filmDur = () => (window.DUR || 0) + OFF || Infinity;       // film time: the page's t plus OFF, as applyAt gets it
  const group = new THREE.Group(); group.name = 'studio-assets'; scene.add(group);

  async function loadCatalog() { if (!catalog) catalog = await (await fetch('/app/preview/catalog.json', { cache: 'no-store' })).json(); return catalog; }
  function setView(v = {}) {
    view = { camera: { ...DEFAULT_VIEW.camera, ...(v.camera || {}) }, light: { ...DEFAULT_VIEW.light, ...(v.light || {}) } };
    sun.intensity = sun0.intensity * view.light.sun;
    if (/^#[0-9a-f]{6}$/i.test(view.light.color || '')) sun.color.set(view.light.color); else sun.color.copy(sun0.color);
    for (const [h, i] of hemi) h.intensity = i * view.light.hemi;
  }
  async function setAssets(items = []) {
    const want = new Map(items.map(a => [a.id, a]));
    for (const [id, p] of placed) if (!want.has(id) || want.get(id).asset !== p.asset || want.get(id).style !== p.style) { group.remove(p.obj); placed.delete(id); }
    if (items.length) await loadCatalog();
    for (const a of items) {
      let p = placed.get(a.id);
      if (!p) {
        const entry = catalog.assets.find(e => e.id === a.asset && e.style === a.style);
        if (!entry) { console.warn(`studio: no asset ${a.style}/${a.asset} in the catalog`); continue; }
        const obj = await buildAsset(entry, world), box = new THREE.Box3().setFromObject(obj);
        p = { asset: a.asset, style: a.style, obj, h: box.isEmpty() ? 1 : Math.max(.01, box.max.y - box.min.y) }; placed.set(a.id, p); group.add(p.obj);
      }
      p.a = a; p.obj.rotation.y = (a.yaw || 0) * DEG; pose(p, null);
    }
  }
  // one asset at film time t (null: always there, still): visible, position (A → B, plus the pop's or the hop's lift), scale with the pop
  function pose(p, t) {
    const a = p.a, s = stateAt(a, t, filmDur()), sc = a.scale || 1;
    const on = s.visible && s.k > 1e-4 && s.opacity > 1e-3;
    p.obj.visible = on; if (!on) return s;
    p.obj.position.fromArray(s.pos); if (s.lift) p.obj.position.y += s.lift * p.h * sc;
    if (s.k === 1 && s.sx === 1 && s.sy === 1) p.obj.scale.setScalar(sc); else p.obj.scale.set(sc * s.k * s.sx, sc * s.k * s.sy, sc * s.k * s.sx);
    if (s.opacity < 1 || p.fade) fade(p, s.opacity);
    return s;
  }
  // a fade: the asset's own copies of its materials (an engine may share one material between many objects), made once
  function fade(p, op) {
    if (!p.fade) { p.fade = []; const seen = new Map();
      p.obj.traverse(o => { if (!o.material) return; const one = m => { if (!seen.has(m)) { const c = m.clone(); seen.set(m, c); p.fade.push([c, c.opacity, c.transparent]); } return seen.get(m); };
        o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); }); }
    for (const [m, o0, tr0] of p.fade) { m.opacity = o0 * op; m.transparent = tr0 || op < 1; }
  }
  function animate(t) { for (const p of placed.values()) pose(p, t); }

  // the saved scene: the same file for the preview and every render
  try {
    const r = await fetch(base + 'studio/scene.json', { cache: 'no-store' });
    if (r.ok) { const s = await r.json(); setView(s); await setAssets(s.assets || []); }
  } catch (e) { console.warn('studio: studio/scene.json not read:', e.message); }

  const api = { cam: (tg, t) => { orbit(camera, tg, view.camera); animate(t); }, view: () => view, count: () => placed.size };
  if (new URLSearchParams(location.search).get('studio') !== '1' || window.parent === window) return api;

  // —— the preview: one render per request, the newest request wins ——
  const say = m => window.parent.postMessage({ studio: m.type, boot: BOOT, ...m }, '*');
  const px = new Uint8Array(4);
  const sync = () => { const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };   // wait for the GPU: a time is the real one
  const scale = previewScale(world, sun, post, +(new URLSearchParams(location.search).get('scale') || .5));
  // the page defines render() and sets READY after attach() returns: answer nothing before that. Then one frame every 2 s of the film
  // compiles every shader and uploads every texture the film will need, so no later frame pays for it
  const ready = new Promise(res => { const tick = () => (window.READY && typeof window.render === 'function' ? res() : setTimeout(tick, 20)); tick(); })
    .then(() => { const a = performance.now(), dur = window.DUR || 0; for (let t = 0; t < dur; t += 2) window.render(t); sync(); return +(performance.now() - a).toFixed(0); });
  let chain = ready;
  window.addEventListener('message', e => {
    const m = e.data;
    if (e.source !== window.parent || !m || typeof m.studio !== 'string') return;
    chain = chain.then(async () => {
      try {
        if (m.studio === 'profile') {                              // where a preview frame's time goes (ms per part, GPU included)
          const gl = renderer.getContext(), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), time = f => { const a = performance.now(); f(); done(); return +(performance.now() - a).toFixed(1); };
          const t = +m.t || 0;
          const jump = applyAt ? time(() => applyAt(t, 0, 0)) : null;               // a new t: the page's own per-t work (canvas redraws)
          return say({ type: 'profile', req: m.req, jump, full: time(() => window.render(t)), applyAt: applyAt ? time(() => applyAt(t, 0, 0)) : null,
            plain: time(() => renderer.render(scene, camera)), composer: post ? time(() => post.composer.render()) : null });
        }
        if (m.studio === 'probe') {                                // the e2e's look at the assets at film time t: shown or not, where, how big
          const t = +m.t || 0; if (applyAt) applyAt(t, 0, 0); else animate(t);
          const r = v => +v.toFixed(4), list = [...placed].map(([id, p]) => ({ id, visible: p.obj.visible, pos: p.obj.position.toArray().map(r), scale: p.obj.scale.toArray().map(r), opacity: p.fade ? r(p.fade[0]?.[0].opacity ?? 1) : 1 }));
          return say({ type: 'probe', req: m.req, t, assets: list });
        }
        if (m.studio === 'target') {                               // where an inserted asset goes: under the camera's target at t, on the ground
          const p = rig.target(+m.t || 0); return say({ type: 'target', req: m.req, at: [+p.x.toFixed(4), 0, +p.z.toFixed(4)] });
        }
        if (m.view) setView(m.view);
        if (m.assets) await setAssets(m.assets);
        if (m.studio === 'render' || m.studio === 'view' || m.studio === 'assets') {
          const t = Math.max(0, Math.min(+m.t || 0, (window.DUR || 1e9) - 1e-3)), t0 = performance.now();
          window.render(t); sync();
          say({ type: 'rendered', req: m.req, t, ms: +(performance.now() - t0).toFixed(1), assets: placed.size });
        }
      } catch (err) { say({ type: 'error', req: m.req, error: String(err && err.message || err) }); }
    });
  });
  ready.then(warm => say({ type: 'ready', dur: window.DUR, view, assets: placed.size, scale, warm }));
  return api;
}

// The preview's working size: the frame at `s` of the film's resolution (the studio shows it at a quarter anyway) and a 2048 shadow map.
// The canvas keeps its CSS size; the post chain's own targets (makePost: DOF, accumulation, bloom) follow, and the DOF blur radius, set in
// pixels, shrinks with them so the picture keeps its look. Only in ?studio=1: video, stills and checks render at full size, untouched.
function previewScale(world, sun, post, s) {
  s = Math.max(.25, Math.min(1, s || .5));
  if (s === 1) return 1;
  const { renderer } = world, W = renderer.domElement.width, H = renderer.domElement.height, w = Math.round(W * s), h = Math.round(H * s);
  renderer.setSize(w, h, false);
  if (sun?.shadow) { sun.shadow.mapSize.set(2048, 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  if (!post?.composer) return s;
  post.composer.setSize(w, h);                                     // its two buffers, and bloom's own setSize
  const dof = post.dof;
  if (dof?.rt) {
    dof.rt.setSize(w, h); dof.rtC?.setSize(w, h); dof.gat?.material.uniforms.res?.value.set(w, h);
    const draw = dof.render.bind(dof);
    dof.render = (r, target) => { const m = dof.maxCoc; dof.maxCoc = m * s; draw(r, target); dof.maxCoc = m; };
  }
  post.accum?.tmp?.setSize(w, h);
  return s;
}
