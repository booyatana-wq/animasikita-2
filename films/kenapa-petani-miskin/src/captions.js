// Subtitles (DOM, always crisp). Two modes:
//   'karaoke' (Doodle Cerita, new): each voice line is cut into short chunks (2–4 words, ≤ 24 characters); the chunk being spoken shows in white
//     bold with a dark outline, and the word being spoken sits in a yellow box. Word times come from VO[i].words (tools/timeline.py maps them
//     from the ASR words.json); a word lasts until the next word starts (the last one until the line's t1). Needs #kara in index.html.
//   'plate' (KafeKita Flat, kept for other styles): one cue per line in a dark rounded plate (#sub .zh), held until the next line starts.
// texts() reports what is meant to be read outside the subtitles (the sign-off); the subtitles' own timing is checked by the .srt.
import { seg, eo } from '/core/lib.js';

// SUBTITLE_BAND: where the subtitle block sits, as the fraction of the frame height at the block's vertical centre. 0.79 puts the block in
// a lower-third band (about 0.75–0.83 of the height): it reads as ordinary subtitles, does not stick to the bottom edge, and stays clear of
// the social-platform UI that covers roughly the bottom 12–17 % and the right side. Both modes use it; to move the subtitles, change only this.
export const SUBTITLE_BAND = 0.79;
// centre the block on the band (overrides index.html's top/bottom); dy: an extra offset in px (the karaoke rise)
const place = (el, band, h, dy = 0) => { el.style.top = `${Math.round(band * h)}px`; el.style.bottom = 'auto'; el.style.transform = `translate(-50%, calc(-50% + ${dy}px))`; };

export function chunks(text, maxC = 24, maxW = 4) {
  const ws = text.split(/\s+/).filter(Boolean), out = []; let cur = [];
  const len = a => a.join(' ').length;
  for (let i = 0; i < ws.length; i++) {
    const w = ws[i], next = [...cur, w];
    if (cur.length && (len(next) > maxC || cur.length >= maxW)) { out.push(cur); cur = [w]; }
    else cur = next;
    if (/[.?!:;,]$/.test(w) && cur.length >= 2) { out.push(cur); cur = []; }
  }
  if (cur.length) { if (cur.length === 1 && out.length && len([...out[out.length - 1], ...cur]) <= maxC + 6) out[out.length - 1].push(...cur); else out.push(cur); }
  return out;
}

export function makeSubs(VO, END, { mode = 'karaoke', hold = 'next', band = SUBTITLE_BAND, h = 1920 } = {}) {
  const clean = new URLSearchParams(location.search).has('nosub');
  const credit = document.getElementById('credit');
  if (mode === 'karaoke') {
    const host = document.getElementById('kara');
    // per line: chunks of word indices with their times
    const L = VO.map(v => {
      const ws = v.zh.split(/\s+/).filter(Boolean), times = v.words && v.words.length === ws.length ? v.words : ws.map((_, k) => v.t0 + (v.t1 - v.t0) * k / ws.length);
      let k = 0; const cs = chunks(v.zh).map(c => { const idx = c.map(() => k++); return { idx, t0: times[idx[0]] }; });
      cs.forEach((c, j) => { c.t1 = cs[j + 1] ? cs[j + 1].t0 : null; });
      return { ws, times, cs, t0: v.t0, t1: v.t1 };
    });
    let curKey = '', spans = [];
    function render(t) {
      if (clean) { host.style.display = 'none'; return; }
      let li = -1; for (let k = 0; k < VO.length; k++) { const next = VO[k + 1] ? VO[k + 1].t0 : END.credit; if (t >= VO[k].t0 - .05 && t < Math.min(next, VO[k].t1 + .7)) li = k; }
      if (li < 0) { host.style.display = 'none'; curKey = ''; return; }
      const l = L[li]; let ci = 0; for (let j = 0; j < l.cs.length; j++) if (t >= l.cs[j].t0 - .05) ci = j;
      const c = l.cs[ci], key = li + ':' + ci;
      if (key !== curKey) {
        curKey = key; host.innerHTML = '';
        spans = c.idx.map(i => { const s = document.createElement('span'); s.className = 'w'; s.textContent = l.ws[i]; host.appendChild(s); host.appendChild(document.createTextNode(' ')); return s; });
      }
      // the word being spoken: the last word whose start has passed (until the line ends)
      let wi = -1; c.idx.forEach((i, j) => { if (t >= l.times[i] - .03) wi = j; });
      if (t > l.t1 + .05) wi = -1;
      spans.forEach((s, j) => s.classList.toggle('on', j === wi));
      host.style.display = 'block';
      const a = eo(seg(t, c.t0 - .05, c.t0 + .06)); host.style.opacity = a; place(host, band, h, (1 - a) * 14);
    }
    return { render, texts: () => [] };
  }
  const host = document.getElementById('sub'), zh = host.querySelector('.zh');
  place(host, band, h);
  let cur = -2;
  function render(t) {
    if (clean) { host.style.display = 'none'; credit.style.display = 'none'; return; }
    let i = -1;
    if (hold === 'next') { for (let k = 0; k < VO.length; k++) { const next = VO[k + 1] ? VO[k + 1].t0 : END.credit; if (t >= VO[k].t0 && t < next) i = k; } }
    else for (let k = 0; k < VO.length; k++) { const next = VO[k + 1] ? VO[k + 1].t0 - .12 : END.credit - .2; if (t >= VO[k].t0 - .12 && t < Math.min(next, VO[k].t1 + .5)) i = k; }
    if (i !== cur) { cur = i; if (i >= 0) { zh.textContent = VO[i].zh; } }
    if (i >= 0) { const a = hold === 'next' ? eo(seg(t, VO[i].t0, VO[i].t0 + .08)) : Math.min(eo(seg(t, VO[i].t0 - .12, VO[i].t0 + .05)), 1 - seg(t, VO[i].t1 + .35, VO[i].t1 + .5)); host.style.opacity = a; host.style.display = 'flex'; }
    else host.style.display = 'none';
  }
  return { render, texts: () => [] };
}
