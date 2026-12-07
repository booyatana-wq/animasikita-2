// The one take: [t, target (Vector3 | subject), dist, az, el, fov, target offset?, {ease}?] and impact shakes [t, amp, decay].
// az 0 = camera on the +z side (in front of the table) looking towards -z; el in radians; fov is vertical (portrait frame).
const R = { ease: 1 };
export const KEYS = [
  // v1 the empty cup and a puzzled face (glide in), then down to the calendar "1 BULAN", then whip to the friend's raised finger
  [0.0, 'hero', .62, .14, .24, 50],
  [2.0, 'hero', .5, .06, .2, 50, null, R],
  [2.5, 'cal', .3, -.12, .3, 50],
  [4.45, 'cal', .29, -.05, .3, 50, null, R],
  [4.9, 'ff', .36, -.14, .15, 50],
  [6.45, 'ff', .35, -.08, .16, 50, null, R],
  // v2 a medium on the friend dealing, then rise over the four cards and truck along them
  [6.95, 'deal', .52, .04, .32, 50],
  [7.85, 'deal', .5, .06, .34, 50, null, R],
  [8.25, 'cards', .38, -.06, .5, 50],
  [12.6, 'cards', .37, .08, .5, 50, null, R],
  // v3 push in on the hero's face (the headache), then a medium for the slump and the empty cup
  [13.0, 'face', .34, .1, .15, 50],
  [15.25, 'face', .32, .03, .15, 50, null, R],
  [15.75, 'heroMid', .46, -.04, .22, 50],
  [17.9, 'heroMid', .44, .03, .22, 50, null, R],
  // v4 tilt down to the hourglass "3 HARI", then whip left: the stamp and the sweep
  [18.4, 'hg', .3, -.04, .3, 50],
  [22.1, 'hg', .29, .05, .3, 50, null, R],
  [22.5, 'calW', .46, -.22, .28, 50],
  [24.2, 'calW', .46, -.15, .3, 50, null, R],
  // v5 the two of them and the glass sliding across, the drink with the cards in front, then the pull-back over the whole table and the title
  [24.65, 'two', .6, .04, .3, 50],
  [25.75, 'two', .57, .0, .29, 50, null, R],
  [26.25, 'drink', .5, .06, .34, 50],
  [26.95, 'finale', .8, .03, .3, 50],
  [30.0, 'finale', .86, .07, .32, 50],
];
export const SHAKES = [[2.3, .0012, 9], [21.62, .0012, 9], [23.66, .0015, 9], [26.92, .002, 9]];
