// Subtitles (DOM, always crisp): one cue per voice-over line, in a dark rounded plate in the lower-third band (#sub .zh in index.html; `zh` is the spoken line, whatever the language).
// KafeKita Flat engine: opts.hold = 'next' (default, tier T1): each cue shows from its line's t0 until the next line starts, so it is held
//   >= speech + 0.6 s whenever the gaps allow; 'speech': the cue leaves 0.5 s after its line ends (KafeKita v1).
// The sign-off sits in the same place after the last line. texts() reports what is meant to be read (the sign-off; subtitle cues are timed by the voice).
import { seg, eo } from '/core/lib.js';

// SUBTITLE_BAND: where the subtitle block sits, as the fraction of the frame height at the block's vertical centre. 0.79 puts the block in
// a lower-third band (about 0.75–0.83 of the height): it reads as ordinary subtitles, does not stick to the bottom edge, and stays clear of
// the social-platform UI that covers roughly the bottom 12–17 % and the right side. Both modes use it; to move the subtitles, change only this.
export const SUBTITLE_BAND = 0.79;
// centre the block on the band (overrides index.html's top/bottom); dy: an extra offset in px (the karaoke rise)
const place = (el, band, h, dy = 0) => { el.style.top = `${Math.round(band * h)}px`; el.style.bottom = 'auto'; el.style.transform = `translate(-50%, calc(-50% + ${dy}px))`; };

export function makeSubs(VO, END, { hold = 'next', band = SUBTITLE_BAND, h = 1920 } = {}) {
  const host = document.getElementById('sub'), zh = host.querySelector('.zh'), credit = document.getElementById('credit');
  place(host, band, h);
  let cur = -2;
  const clean = new URLSearchParams(location.search).has('nosub');
  function render(t) {
    if (clean) { host.style.display = 'none'; credit.style.display = 'none'; return; }
    let i = -1;
    if (hold === 'next') { for (let k = 0; k < VO.length; k++) { const next = VO[k + 1] ? VO[k + 1].t0 : END.credit; if (t >= VO[k].t0 && t < next) i = k; } }
    else for (let k = 0; k < VO.length; k++) { const next = VO[k + 1] ? VO[k + 1].t0 - .12 : END.credit - .2; if (t >= VO[k].t0 - .12 && t < Math.min(next, VO[k].t1 + .5)) i = k; }
    if (i !== cur) { cur = i; if (i >= 0) { zh.textContent = VO[i].zh; } }
    if (i >= 0) { const a = hold === 'next' ? eo(seg(t, VO[i].t0, VO[i].t0 + .08)) : Math.min(eo(seg(t, VO[i].t0 - .12, VO[i].t0 + .05)), 1 - seg(t, VO[i].t1 + .35, VO[i].t1 + .5)); host.style.opacity = a; host.style.display = 'flex'; }
    else host.style.display = 'none';
    const c = t >= END.credit; credit.style.display = c ? 'block' : 'none';
    if (c) { const p = eo(seg(t, END.credit, END.credit + .4)); credit.style.opacity = p; credit.style.transform = `translate(-50%, ${(1 - p) * 20}px)`; }
  }
  function texts(t) {
    const out = [];
    if (t >= END.credit) { const r = credit.getBoundingClientRect(); out.push({ id: 'credit', text: credit.innerText.trim(), x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }); }
    return out;
  }
  return { render, texts };
}
