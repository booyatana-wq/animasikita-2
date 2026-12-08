// The Aset Library's scene edits (app/electron/lib/scene.cjs): insert, update, remove, the view, clamping, files and the catalog itself.
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
const S = require('../electron/lib/scene.cjs');

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const cat = S.loadCatalog();
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'studio-scene-'));

describe('the catalog', () => {
  it('lists props, people and world for both styles', () => {
    expect(Object.keys(cat.styles).sort()).toEqual(['doodle-cerita', 'kafekita-flat']);
    expect(cat.categories.map(c => c.id)).toEqual(['props', 'people', 'world']);
    for (const s of Object.keys(cat.styles)) for (const c of ['props', 'people', 'world'])
      expect(cat.assets.filter(a => a.style === s && a.cat === c).length, `${s}/${c}`).toBeGreaterThan(0);
    const keys = cat.assets.map(a => `${a.style}/${a.id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('every asset names a factory its style\'s engine really exports (styles/ untouched)', () => {
    for (const a of cat.assets) {
      const file = path.join(ROOT, 'styles', a.style, 'engine', a.module);
      expect(fs.existsSync(file), file).toBe(true);
      expect(fs.readFileSync(file, 'utf8'), `${a.style}/${a.id}: ${a.fn}`).toMatch(new RegExp(`export\\s+(async\\s+)?(function\\s+${a.fn}\\b|const\\s+${a.fn}\\b)`));
    }
  });
  it('the renderer\'s list carries no factory names or arguments', () => {
    const l = S.listCatalog(cat);
    expect(l.assets.length).toBe(cat.assets.length);
    for (const a of l.assets) expect(Object.keys(a).sort()).toEqual(['cat', 'id', 'label', 'style']);
  });
});

describe('insert an asset (Aset Library click)', () => {
  it('adds it at the given point with a new id, scaled to the film\'s style', () => {
    const { scene, item } = S.insertAsset(S.emptyScene(), cat, { style: 'kafekita-flat', asset: 'person-waiter', at: [.1582, 0, -.954] }, 'kafekita-flat');
    expect(item).toEqual({ id: 'a1', style: 'kafekita-flat', asset: 'person-waiter', at: [.1582, 0, -.954], yaw: 0, scale: 1 });
    expect(scene.assets).toEqual([item]);
    const two = S.insertAsset(scene, cat, { style: 'doodle-cerita', asset: 'sack', at: [0, 0, 0] }, 'kafekita-flat');
    expect(two.item.id).toBe('a2');
    expect(two.item.scale).toBeCloseTo(.126 / 1.6, 4);           // a Doodle Cerita sack in a KafeKita Flat film: people the same height
    expect(two.scene.assets.map(a => a.id)).toEqual(['a1', 'a2']);
  });
  it('never reuses an id, even after a remove', () => {
    let s = S.emptyScene();
    for (let i = 0; i < 3; i++) s = S.insertAsset(s, cat, { style: 'kafekita-flat', asset: 'voxel-cup', at: [0, 0, 0] }, 'kafekita-flat').scene;
    s = S.removeAsset(s, cat, 'a2');
    expect(S.insertAsset(s, cat, { style: 'kafekita-flat', asset: 'voxel-cup', at: [0, 0, 0] }, 'kafekita-flat').item.id).toBe('a4');
  });
  it('does not change the scene it was given', () => {
    const s = S.emptyScene(), before = JSON.stringify(s);
    S.insertAsset(s, cat, { style: 'kafekita-flat', asset: 'voxel-cup', at: [0, 0, 0] }, 'kafekita-flat');
    expect(JSON.stringify(s)).toBe(before);
  });
  it('refuses an unknown asset and a full scene; clamps the point and the turn', () => {
    expect(() => S.insertAsset(S.emptyScene(), cat, { style: 'kafekita-flat', asset: 'nope', at: [0, 0, 0] }, 'kafekita-flat')).toThrow(/no asset/);
    expect(() => S.insertAsset(S.emptyScene(), cat, { style: 'impasto', asset: 'sack', at: [0, 0, 0] }, 'kafekita-flat')).toThrow(/no asset/);
    const full = { ...S.emptyScene(), assets: Array.from({ length: S.MAX_ASSETS }, (_, i) => ({ id: 'a' + (i + 1), style: 'kafekita-flat', asset: 'voxel-cup', at: [0, 0, 0] })) };
    expect(() => S.insertAsset(full, cat, { style: 'kafekita-flat', asset: 'voxel-cup', at: [0, 0, 0] }, 'kafekita-flat')).toThrow(/at most/);
    const { item } = S.insertAsset(S.emptyScene(), cat, { style: 'kafekita-flat', asset: 'voxel-cup', at: [5e6, 'x', -5e6], yaw: 999 }, 'kafekita-flat');
    expect(item.at).toEqual([1000, 0, -1000]);
    expect(item.yaw).toBe(360);
  });
  it('defaultScale: 1 within a style, 1 for an unknown style', () => {
    expect(S.defaultScale(cat, 'doodle-cerita', 'doodle-cerita')).toBe(1);
    expect(S.defaultScale(cat, 'kafekita-flat', 'doodle-cerita')).toBeCloseTo(1.6 / .126, 3);
    expect(S.defaultScale(cat, 'kafekita-flat', null)).toBe(1);
  });
});

describe('edit, remove, view', () => {
  const base = () => S.insertAsset(S.emptyScene(), cat, { style: 'kafekita-flat', asset: 'voxel-bell', at: [0, 0, 0] }, 'kafekita-flat').scene;
  it('updates only at, yaw and scale', () => {
    const s = S.updateAsset(base(), cat, 'a1', { yaw: 90, scale: 2, at: [.1, 0, .2], asset: 'voxel-cup', id: 'a9' });
    expect(s.assets[0]).toEqual({ id: 'a1', style: 'kafekita-flat', asset: 'voxel-bell', at: [.1, 0, .2], yaw: 90, scale: 2 });
    expect(() => S.updateAsset(base(), cat, 'a7', { yaw: 1 })).toThrow(/no asset a7/);
  });
  it('removes by id', () => {
    expect(S.removeAsset(base(), cat, 'a1').assets).toEqual([]);
    expect(S.removeAsset(base(), cat, 'a5').assets.length).toBe(1);
  });
  it('setView merges and clamps camera and light, keeps the assets', () => {
    const s = S.setView(base(), cat, { camera: { zoom: 9, az: -400 }, light: { sun: 1.5, color: '#FFD9A0' } });
    expect(s.camera).toEqual({ zoom: 2.5, az: -180, el: 0 });
    expect(s.light).toEqual({ sun: 1.5, hemi: 1, color: '#ffd9a0' });
    expect(s.assets.length).toBe(1);
    expect(S.setView(s, cat, { light: { color: 'red' } }).light.color).toBe('');
  });
});

describe('the asset timeline in scene.json (t0, t1, pop, to, ease, move)', () => {
  const base = () => S.insertAsset(S.emptyScene(), cat, { style: 'kafekita-flat', asset: 'voxel-bell', at: [0, 0, 0] }, 'kafekita-flat').scene;
  const OLD = { id: 'a1', style: 'kafekita-flat', asset: 'voxel-bell', at: [0, 0, 0], yaw: 0, scale: 1 };
  it('an asset without a timeline is written exactly as before (no new keys)', () => {
    expect(base().assets[0]).toEqual(OLD);
    expect(Object.keys(S.normalize({ assets: [OLD] }, cat).assets[0])).toEqual(['id', 'style', 'asset', 'at', 'yaw', 'scale']);
  });
  it('keeps only the fields that differ from the default, clamped', () => {
    const s = S.updateAsset(base(), cat, 'a1', { t0: 2, t1: 6.5, pop: 'fade', to: [.3, 0, -.2], ease: 'linear', move: 'hop' });
    expect(s.assets[0]).toEqual({ ...OLD, t0: 2, t1: 6.5, pop: 'fade', to: [.3, 0, -.2], ease: 'linear', move: 'hop' });
    const d = S.updateAsset(base(), cat, 'a1', { t0: 0, t1: null, pop: 'pop', to: null, ease: 'inout', move: 'slide' });
    expect(d.assets[0]).toEqual(OLD);                                    // every default: no key at all
    expect(S.updateAsset(base(), cat, 'a1', { t0: -3, t1: 9999 }).assets[0]).toMatchObject({ t1: 3600 });
    expect(S.updateAsset(base(), cat, 'a1', { t0: -3 }).assets[0].t0).toBeUndefined();
  });
  it('t1 is never before t0 + 0.1 s; unknown values fall back to the default', () => {
    expect(S.updateAsset(base(), cat, 'a1', { t0: 2, t1: 1 }).assets[0]).toMatchObject({ t0: 2, t1: 2.1 });
    const s = S.updateAsset(base(), cat, 'a1', { pop: 'explode', ease: 'bounce', move: 'fly', to: 'here' }).assets[0];
    expect(s).toEqual(OLD);
  });
  it('ease and move are kept only with a position B', () => {
    expect(S.updateAsset(base(), cat, 'a1', { ease: 'linear', move: 'hop' }).assets[0]).toEqual(OLD);
  });
  it('null clears a field: t1 back to the end, to back to no motion', () => {
    const s = S.updateAsset(base(), cat, 'a1', { t0: 1, t1: 4, to: [.1, 0, 0], move: 'hop' });
    const c = S.updateAsset(s, cat, 'a1', { t1: null, to: null });
    expect(c.assets[0]).toEqual({ ...OLD, t0: 1 });
  });
  it('the timeline survives a write and a read', () => {
    const dir = tmp();
    const s = S.updateAsset(base(), cat, 'a1', { t0: 1.5, t1: 4, to: [.2, 0, .1] });
    S.writeScene(dir, s, cat);
    expect(S.readScene(dir, cat).assets[0]).toEqual({ ...OLD, t0: 1.5, t1: 4, to: [.2, 0, .1] });
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

describe('normalize and files', () => {
  it('turns any input into a valid scene', () => {
    expect(S.normalize(null, cat)).toEqual(S.emptyScene());
    const s = S.normalize({ camera: { zoom: 'x', el: 90 }, light: { hemi: -1 }, extra: 1,
      assets: [{ id: 'a1', style: 'kafekita-flat', asset: 'voxel-cup' }, { id: 'a1', style: 'kafekita-flat', asset: 'voxel-bell' }, { id: 'zz', style: 'kafekita-flat', asset: 'voxel-cup' }, { id: 'a3', style: 'x', asset: 'y' }] }, cat);
    expect(s.camera).toEqual({ zoom: 1, az: 0, el: 60 });
    expect(s.light.hemi).toBe(0);
    expect(s.extra).toBeUndefined();
    expect(s.assets).toEqual([{ id: 'a1', style: 'kafekita-flat', asset: 'voxel-cup', at: [0, 0, 0], yaw: 0, scale: 1 }]);
    expect(S.isDefault(S.emptyScene())).toBe(true);
    expect(S.isDefault(base2())).toBe(false);
    function base2() { return S.insertAsset(S.emptyScene(), cat, { style: 'kafekita-flat', asset: 'voxel-cup', at: [0, 0, 0] }, 'kafekita-flat').scene; }
  });
  it('writes whole files and reads them back; a missing or broken file reads as the default', () => {
    const dir = tmp();
    try {
      expect(S.readScene(dir, cat)).toEqual(S.emptyScene());
      const s = S.insertAsset(S.emptyScene(), cat, { style: 'doodle-cerita', asset: 'palm', at: [1, 0, 2] }, 'doodle-cerita').scene;
      S.writeScene(dir, s, cat);
      expect(fs.existsSync(path.join(dir, 'studio', 'scene.json.tmp'))).toBe(false);
      expect(S.readScene(dir, cat)).toEqual(s);
      fs.writeFileSync(path.join(dir, 'studio', 'scene.json'), '{ broken');
      expect(S.readScene(dir, cat)).toEqual(S.emptyScene());
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
  it('the films\' default scene.json files change nothing', () => {
    for (const f of ['kafekita', 'kenapa-petani-miskin']) {
      const file = path.join(ROOT, 'films', f, 'studio', 'scene.json');
      if (fs.existsSync(file)) expect(S.isDefault(JSON.parse(fs.readFileSync(file, 'utf8'))), f).toBe(true);
    }
  });
});

describe('which films can be previewed', () => {
  it('knows the style from the engine files in src/, and the hook from main.js', () => {
    const dir = tmp();
    try {
      fs.mkdirSync(path.join(dir, 'src'));
      expect(S.filmStyle(dir)).toBe(null);
      expect(S.hasHook(dir)).toBe(false);
      fs.writeFileSync(path.join(dir, 'src', 'people.js'), '');
      expect(S.filmStyle(dir)).toBe('kafekita-flat');
      fs.writeFileSync(path.join(dir, 'src', 'scenes.js'), '');
      expect(S.filmStyle(dir)).toBe('doodle-cerita');
      fs.writeFileSync(path.join(dir, 'src', 'main.js'), "await import('/app/preview/studio-hook.js')");
      expect(S.hasHook(dir)).toBe(true);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
  it('the repo\'s two films opt in', () => {
    for (const f of ['kafekita', 'kenapa-petani-miskin']) {
      const dir = path.join(ROOT, 'films', f);
      if (!fs.existsSync(dir)) continue;
      expect(S.hasHook(dir), f).toBe(true);
    }
    if (fs.existsSync(path.join(ROOT, 'films', 'kafekita'))) expect(S.filmStyle(path.join(ROOT, 'films', 'kafekita'))).toBe('kafekita-flat');
  });
});
