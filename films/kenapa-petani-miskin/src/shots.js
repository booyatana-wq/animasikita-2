// The cut list: each shot is its own short move. [t, target (Vector3 | subject), dist, az, el, fov, target offset?, {ease}?]
// az 0 = camera on the +z side looking towards -z; el in radians; fov vertical (portrait). Shot starts come from beats.js (keyed to the voice).
import { V } from './anim.js';
import { CUT, SC, DUR, P } from './beats.js';
const R = { ease: 1 };
const end = k => { const ks = Object.keys(CUT), i = ks.indexOf(k); return i + 1 < ks.length ? CUT[ks[i + 1]] : DUR; };
const sh = (name, keys) => ({ name, t0: CUT[name], keys });
export const SHOTS = [
  // S1 warung: wide on the warung, the pile and the title on the spanduk; medium on Pak Darto; close on the one sack
  sh('A', [[CUT.A, P('war', -.2, 2.05, 1.3), 8.6, .06, -.07, 50], [end('A'), P('war', -.05, 2.0, 1.45), 8.1, .04, -.07, 50]]),   // medium-wide push-in: sign, title, Bu Sri and Pak Darto all read   // medium-wide push-in: sign, title, Bu Sri and Pak Darto all read
  sh('B', [[CUT.B, 'darto', 3.0, .45, .1, 40, V(-.25, .15, 0)], [end('B'), 'darto', 2.8, .4, .1, 40, V(-.25, .15, 0)]]),
  sh('C', [[CUT.C, P('war', 1.35, .95, 3.15), 3.4, .5, .16, 42], [end('C'), P('war', 1.3, 1.1, 3.05), 3.5, .45, .12, 42]]),
  // S2 sawah: the golden field and the pile; close on the price board; medium at the scale
  sh('D', [[CUT.D, P('saw', -2.2, 1.6, 1.6), 15, .32, .2, 46], [end('D'), P('saw', -2.0, 1.5, 2.0), 13.5, .24, .17, 46]]),
  sh('E', [[CUT.E, P('saw', -1.3, 1.72, 4.9), 3.0, .14, .04, 40], [end('E'), P('saw', -1.3, 1.72, 4.9), 2.8, .1, .04, 40]]),
  sh('F', [[CUT.F, P('saw', -.5, 1.45, 4.6), 7.8, .12, .07, 44], [end('F'), P('saw', -.45, 1.45, 4.6), 7.4, .1, .07, 44]]),
  // S3 jalan: low wide on the truck and the chain down the road; tracking the sack hand to hand; close on Pak Darto
  sh('G', [[CUT.G, P('jal', .2, 1.5, .6), 8.7, .3, .03, 50], [end('G'), P('jal', .15, 1.5, .5), 8.2, .28, .03, 50]]),
  sh('H', [[CUT.H, 'chain', 5.6, 1.15, .1, 50], [end('H'), 'chain', 5.4, 1.15, .1, 50]]),
  sh('I', [[CUT.I, 'darto', 2.3, .5, .08, 40, V(0, .15, 0)], [end('I'), 'darto', 2.1, .5, .08, 40, V(0, .15, 0)]]),
  // S4 rumah: medium on the bale-bale; close on the last notes
  sh('J', [[CUT.J, P('rum', .55, 1.0, -.6), 4.9, .05, .2, 46], [end('J'), P('rum', .55, .97, -.55), 4.6, .08, .2, 46]]),
  sh('K', [[CUT.K, P('rum', -.35, .66, -.45), 1.8, -.4, .5, 40], [end('K'), P('rum', -.35, .68, -.5), 1.65, -.44, .48, 40]]),
  // S5 koperasi: wide on the barn and the drying floor; medium on the board and the raking; close on the packs
  sh('L', [[CUT.L, P('jal', 7.6, 2.4, -16), 15, -1.42, .13, 50], [end('L'), P('jal', 7.6, 2.3, -16), 13.8, -1.36, .13, 50]]),
  sh('M', [[CUT.M, P('jal', 6.6, 1.4, -18.4), 6.6, -1.22, .12, 50], [end('M'), P('jal', 6.6, 1.4, -18.3), 6.2, -1.2, .12, 50]]),
  sh('N', [[CUT.N, P('jal', 7.1, 1.3, -18.4), 3.9, -1.42, .16, 42], [end('N'), P('jal', 7.1, 1.3, -18.35), 3.7, -1.4, .16, 42]]),
  // S6 warung: medium at the counter; wide pull-back with the spanduk
  sh('O', [[CUT.O, P('war', 1.2, 1.15, 0), 6.0, -.3, .08, 42], [end('O'), P('war', 1.25, 1.15, .05), 5.5, -.24, .08, 42]]),   // medium two-shot: Bu Sri behind the counter, Pak Darto in front, both faces readable   // side-on medium: Darto and Bu Sri both across the counter
  sh('P', [[CUT.P, P('war', -.1, 2.5, .6), 12.5, .1, .07, 50], [end('P'), P('war', -.1, 2.55, .6), 14.8, .14, .08, 50, null, R]]),
];
export const SHAKES = [];
