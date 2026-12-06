// The page contract: READY, render(t), DUR, EV, TEXTS(t). ?nosub=1 hides the caption card (poster).
import { textures } from './engine/toon.js';
import { render, events, hideCaptions, W, H, DUR } from './film.js';

const cv = document.getElementById('c'), g = cv.getContext('2d');
await Promise.all(['700 80px Oleo', '80px Slab', '500 40px Jost', '600 40px Jost'].map(f => document.fonts.load(f)));
textures();
const off = new OffscreenCanvas(W, H).getContext('2d');            // TEXTS draws on a canvas nobody sees and collects the text boxes
if (new URLSearchParams(location.search).has('nosub')) hideCaptions();
window.DUR = DUR;
window.EV = events();
window.render = t => render(g, t);
window.TEXTS = t => { const out = []; render(off, t, out); return out; };
window.READY = true;
