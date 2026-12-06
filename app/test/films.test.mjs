import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const { discoverFilms, filmDir } = createRequire(import.meta.url)('../electron/lib/films.cjs');

let root;
const w = (rel, text = '') => { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); return p; };

beforeAll(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-films-'));
  // a complete film: build.sh, a title, a duration, two renders, two voice timelines
  w('films/kafekita/build.sh', '#!/bin/sh\n');
  w('films/kafekita/TREATMENT.md', '# TREATMENT: "KafeKita" (Tabletop App Flythrough, 40 s)\n');
  w('films/kafekita/out/events.json', JSON.stringify({ dur: 40, ev: [] }));
  const old = w('films/kafekita/kafekita.mp4', 'x'), neu = w('films/kafekita/kafekita_el.mp4', 'xy');
  fs.utimesSync(old, new Date(2026, 0, 1), new Date(2026, 0, 1)); fs.utimesSync(neu, new Date(2026, 11, 6), new Date(2026, 11, 6));
  const t1 = w('films/kafekita/vo/timeline.json', '{}'), t2 = w('films/kafekita/vo_el/timeline.json', '{}');
  fs.utimesSync(t1, new Date(2026, 0, 1), new Date(2026, 0, 1)); fs.utimesSync(t2, new Date(2026, 11, 6), new Date(2026, 11, 6));
  w('films/kafekita/out/video_edge.mp4', 'intermediate');                 // out/ is not a render
  // a bare film: only build.sh
  w('films/bare/build.sh', '');
  // not films
  w('films/notes/README.md', 'no build.sh here');
  w('films/stray.txt', '');
  w('films/.hidden/build.sh', '');
});
afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

describe('discoverFilms', () => {
  it('finds only folders with a build.sh', () => {
    expect(discoverFilms(root).map(f => f.id)).toEqual(['bare', 'kafekita']);
  });
  it('reads title, duration, newest MP4 and voice folders', () => {
    const k = discoverFilms(root).find(f => f.id === 'kafekita');
    expect(k.name).toBe('KafeKita');
    expect(k.dur).toBe(40);
    expect(k.mp4.name).toBe('kafekita_el.mp4');
    expect(k.voiceDirs.map(v => [v.voice, v.dir])).toEqual([['elevenlabs', 'vo_el'], ['edge', 'vo']]);
  });
  it('falls back to the folder name and nulls', () => {
    const b = discoverFilms(root).find(f => f.id === 'bare');
    expect(b).toMatchObject({ name: 'bare', dur: null, mp4: null, voiceDirs: [] });
  });
  it('returns nothing when there is no films folder', () => {
    expect(discoverFilms(path.join(root, 'nope'))).toEqual([]);
  });
});

describe('filmDir', () => {
  it('accepts a known film', () => { expect(filmDir(root, 'kafekita')).toBe(path.join(root, 'films', 'kafekita')); });
  it('refuses ids that are not plain folder names, or unknown', () => {
    for (const bad of ['../x', '..', 'a/b', 'a\\b', '', 'notes', 'nope', null]) expect(() => filmDir(root, bad)).toThrow();
  });
});
