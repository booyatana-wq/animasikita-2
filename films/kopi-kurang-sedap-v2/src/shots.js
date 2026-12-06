// The one take: [t, target (Vector3 | subject), dist, az, el, fov, target offset?, {ease}?] and impact shakes [t, amp, decay].
// az 0 = camera on the +z side (in front of the bar) looking towards -z; el in radians; fov is vertical (portrait frame).
const R = { ease: 1 };
export const KEYS = [
  // S1 the first sip, a puzzled face (glide in)
  [0.0, 'mid', .66, .28, .26, 50],
  [2.9, 'mid', .52, .1, .22, 50, null, R],
  // S2 sour: push in on the face, then tilt down to the coarse grounds and the kettle at 80 °C
  [3.45, 'face', .34, .06, .14, 50],
  [5.15, 'face', .32, .02, .14, 50, null, R],
  [5.75, 'causeC', .38, .05, .44, 50],
  [8.55, 'causeC', .36, .1, .46, 50, null, R],
  // S3 bitter: whip back to the face, then right to the fine grounds and the timer
  [8.88, 'face', .34, -.1, .16, 50],
  [10.85, 'face', .33, -.06, .16, 50, null, R],
  [11.35, 'causeR', .34, .22, .5, 50],
  [14.15, 'causeR', .33, .14, .52, 50, null, R],
  // S4 flat: a medium for the shrug and the pale coffee, then an orbit over the spoon and the old bag (left)
  [14.55, 'mid', .52, -.22, .2, 50],
  [16.45, 'mid', .5, -.16, .22, 50, null, R],
  [16.95, 'causeH', .34, -.2, .42, 50],
  [20.1, 'causeH', .36, -.02, .44, 50, null, R],
  // S5 the turn: pull back to the whole bar; the gear pops on
  [20.9, 'bar', .84, 0, .36, 50],
  [24.0, 'bar', .8, .05, .38, 50, null, R],
  // S6 the fresh bag's label, then over the scoop, then down to the display: 20.0 g
  [24.55, 'label', .27, .1, .12, 50],
  [26.9, 'label', .26, .06, .14, 50, null, R],
  [27.55, 'scoop', .46, -.1, .42, 50],
  [28.1, 'display', .3, -.04, .32, 50],
  [30.1, 'display', .29, .02, .32, 50, null, R],
  // S7 ride to the grinder, then the glass: grounds beside whole beans
  [30.65, 'grinder', .5, .3, .3, 50],
  [31.45, 'grinder', .46, .32, .28, 50],
  [32.05, 'catch', .32, .3, .24, 50],
  [33.15, 'catch', .31, .26, .24, 50, null, R],
  // S8 whip to the kettle's dial (94 °C), the pour, then the display (300 g, 1:15)
  [33.75, 'dial', .34, -.08, .16, 50],
  [35.7, 'dial', .38, -.04, .2, 50, null, R],
  [36.4, 'pour', .56, .0, .3, 50],
  [37.15, 'pour', .54, .02, .3, 50],
  [37.6, 'display', .32, .0, .3, 50],
  [40.1, 'display', .31, .04, .3, 50, null, R],
  // S9 the cup comes to the person, the sip, the glad face and the title on the bar (pull back)
  [40.95, 'finale', .74, .04, .26, 50],
  [45.0, 'finale', .78, .07, .28, 50],
];
export const SHAKES = [[6.8, .0015, 9], [21.15, .0012, 9], [40.85, .002, 9]];
