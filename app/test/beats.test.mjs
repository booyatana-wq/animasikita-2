// Brief level 2: the beat sheet per genre (app/electron/lib/beats.cjs) and how the wizard's brief carries it (brief.cjs).
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const B = require('../electron/lib/beats.cjs');
const { validate, buildBrief } = require('../electron/lib/brief.cjs');

const STYLES = [{ slug: 'kafekita-flat', name: 'KafeKita Flat', personal: true, hasEngine: true }, { slug: 'doodle-cerita', name: 'Doodle Cerita', personal: true, hasEngine: true }];
const form = o => ({ title: 'Pesan dari Meja', topic: 'Pelanggan harus berteriak memanggil pelayan. Nama produk: KafeKita. CTA: "Coba gratis 3 minggu di kafemu!"', dur: 30, style: 'kafekita-flat', voiceId: 'abcdefgh1234', speed: 1.1, genre: 'marketing', ...o });

describe('beat sheet', () => {
  it('marketing: hook (the problem) then problem, product, two proofs, CTA; covers the whole film', () => {
    const s = B.beatSheet('marketing', 30);
    expect(s.map(b => b.id)).toEqual(['hook', 'problem', 'product', 'proof1', 'proof2', 'cta']);
    expect(s.map(b => b.fn)).toEqual(['problem', 'problem', 'product', 'proof', 'proof', 'cta']);
    expect(s[0].t[0]).toBe(0);
    expect(s.at(-1).t[1]).toBe(30);
    for (let i = 1; i < s.length; i++) expect(s[i].t[0]).toBe(s[i - 1].t[1]);   // no gap, no overlap
    expect(s.every(b => b.required && b.max_chars > 0)).toBe(true);
  });
  it('the hook window starts at 0 and gives the first line room (>= 3.6 s, 12 % of a long film)', () => {
    expect(B.beatSheet('edukasi', 30)[0].t).toEqual([0, 3.6]);
    expect(B.beatSheet('edukasi', 60)[0].t).toEqual([0, 7.2]);
  });
  it('edukasi: a third fact only from 45 s', () => {
    expect(B.beatSheet('edukasi', 40).map(b => b.id)).toEqual(['hook', 'fact1', 'fact2', 'mechanism', 'takeaway', 'close']);
    expect(B.beatSheet('edukasi', 45).map(b => b.id)).toEqual(['hook', 'fact1', 'fact2', 'fact3', 'mechanism', 'takeaway', 'close']);
  });
  it('cerita: beats with an emotion each, rising and falling', () => {
    const s = B.beatSheet('cerita', 60);
    expect(s.map(b => b.id)).toEqual(['hook', 'setup', 'conflict', 'twist', 'resolution', 'ending']);
    expect(s.slice(1).map(b => b.emo)).toEqual(['senang', 'cemas', 'kaget', 'lega', 'hangat']);
  });
  it('the character budget follows the time at about 15 characters a second', () => {
    for (const g of ['marketing', 'edukasi', 'cerita']) for (const d of [30, 60, 180]) {
      const s = B.beatSheet(g, d), total = s.reduce((n, b) => n + b.max_chars, 0);
      expect(total, `${g} ${d}`).toBeGreaterThan(d * B.CPS * .9);
      expect(total, `${g} ${d}`).toBeLessThanOrEqual(d * B.CPS);
    }
  });
  it('an unknown genre falls back to edukasi; a silly duration throws', () => {
    expect(B.beatSheet('x', 30)[1].id).toBe('fact1');
    expect(() => B.beatSheet('marketing', 2)).toThrow();
  });
});

describe('product and CTA (marketing)', () => {
  it('the form fields win; else "Nama produk:" and the quoted CTA in the topic', () => {
    expect(B.marketingFacts({ product: 'Kopi Senja', cta: 'Pesan sekarang!', topic: 'Nama produk: X. CTA: "Y"' })).toEqual({ product: 'Kopi Senja', cta: 'Pesan sekarang!' });
    expect(B.marketingFacts({ topic: 'Nama produk: KafeKita. CTA persis: "Coba gratis 3 minggu di kafemu!"' })).toEqual({ product: 'KafeKita', cta: 'Coba gratis 3 minggu di kafemu!' });
    expect(B.marketingFacts({ topic: 'tanpa keduanya' })).toEqual({ product: '', cta: '' });
    expect(() => B.marketingFacts({ product: 'x'.repeat(61) })).toThrow(/60/);
  });
  it('beats.json for a new film: genre, duration, beats; product and CTA only for marketing', () => {
    const m = B.beatsFile({ genre: 'marketing', dur: 30, product: 'KafeKita', cta: 'Coba gratis!' });
    expect(m).toMatchObject({ version: 1, genre: 'marketing', dur: 30, cps: 15, hook_by: 3, product: 'KafeKita', cta: 'Coba gratis!' });
    expect(m.beats.length).toBe(6);
    const e = B.beatsFile({ genre: 'edukasi', dur: 60 });
    expect('product' in e || 'cta' in e).toBe(false);
  });
});

describe('the wizard brief carries the beat sheet', () => {
  it('validate keeps product and CTA for marketing only', () => {
    const v = validate(form(), STYLES);
    expect([v.product, v.cta]).toEqual(['KafeKita', 'Coba gratis 3 minggu di kafemu!']);
    const e = validate(form({ genre: 'edukasi', style: 'doodle-cerita', product: 'X', cta: 'Y' }), STYLES);
    expect([e.product, e.cta]).toEqual(['', '']);
  });
  it('the brief names beats.json, every beat with its window, the exact product and CTA, and the lint gate', () => {
    const v = validate(form({ product: 'KafeKita', cta: 'Coba gratis 3 minggu di kafemu!' }), STYLES), b = buildBrief(v, 'pesan-dari-meja');
    expect(b).toMatch(/## Beat sheet \(brief level 2\): films\/pesan-dari-meja\/beats\.json/);
    for (const x of B.beatSheet('marketing', 30)) expect(b).toContain(`- ${x.id} (${x.fn}, ${x.t[0]}–${x.t[1]} s, <= ${x.max_chars} chars`);
    expect(b).toContain('"KafeKita"');
    expect(b).toContain('"Coba gratis 3 minggu di kafemu!"');
    expect(b).toContain('node tools/script_lint.mjs films/pesan-dari-meja');
    expect(b).toContain('"beat"');
    expect(b).toMatch(/lines\.json, beats\.json, voice\.json, src\//);                // committed with the film
  });
  it('without a product name the brief says not to invent one', () => {
    const v = validate(form({ topic: 'Pelanggan harus berteriak memanggil pelayan di kafe.' }), STYLES);
    expect(buildBrief(v, 's')).toMatch(/never invent a brand/);
  });
});
