// The page contract: READY, render(t), DUR, EV, TEXTS(t). ?nosub=1 hides the subtitles (poster).
import { setup, draw, events, hideSubs, W, H, DUR } from './film.js';

const cv = document.getElementById('c'), g = cv.getContext('2d');
await Promise.all(['500', '600', '700', '800'].map(w => document.fonts.load(`${w} 40px Inter`)));
const off = new OffscreenCanvas(W, H).getContext('2d');           // TEXTS measures on a canvas nobody sees
setup(g);
const Q = new URLSearchParams(location.search);
window.DUR = DUR;
window.EV = events();
if (Q.has('nosub')) hideSubs();
window.render = t => draw(g, t);
window.TEXTS = t => { const out = []; draw(off, t, out); return out; };
window.READY = true;
