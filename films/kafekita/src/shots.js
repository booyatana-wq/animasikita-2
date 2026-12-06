// The one take for KafeKita: [t, target (Vector3 | subject), dist, az, el, fov, target offset?, {ease}?] and impact shakes [t, amp, decay].
// az 0 = camera on the +z side looking toward -z (cards read upright); el in radians; fov is vertical (portrait frame).
const R = { ease: 1 };
export const KEYS = [
  // S1 the queue clock runs to 20:00
  [0.0, 'clock', 1.0, .3, .42, 50],
  [1.5, 'clock', .94, .18, .46, 50],
  [3.0, 'clock', .9, .1, .5, 50, null, R],
  // S2 whip to table 7: the hero waves, the waiter walks past
  [3.2, 'wide', 2.2, .05, .95, 50],
  [3.6, 'duo', .98, -.15, .68, 50],
  [6.3, 'duo', .95, -.12, .7, 50, null, R],
  // S3 the slam: the tent card lands on table 7
  [6.8, 'duo', 1.12, -.22, .62, 50, null, R],
  [8.0, 'scan', .95, -.25, .6, 50],
  // S4 scan the QR, tap the NFC
  [9.2, 'scan', .95, -.15, .66, 50],
  [13.0, 'scan', 1.05, -.05, .8, 50, null, R],
  // S5 rise to read the phone: menu, choose, pay
  [13.45, 'phoneUp', 1.25, 0, 1.0, 50],
  [14.4, 'phoneUp', 1.02, .0, 1.15, 50],
  [18.5, 'phoneUp', 1.04, .02, 1.15, 50, null, R],
  // S6 ride the order to the kitchen
  [19.1, 'route2', 1.5, .3, .8, 50],
  [20.2, 'kitchen', 1.3, .2, 1.2, 50],
  [23.4, 'kitchen', 1.25, .02, 1.25, 50, null, R],
  // S7 the cup comes back to table 7
  [26.1, 'cupS', .95, .4, .55, 50],
  [27.5, 'cupS', 1.05, .1, .65, 50],
  [28.4, 'tableCup', 1.15, -.1, .72, 50, null, R],
  // S8 the whole desk
  [30.2, 'final', 2.45, .1, 1.05, 50],
  [33.0, 'final', 2.75, .12, 1.1, 50],
  [40.0, 'final', 2.85, .15, 1.12, 50],
];
export const SHAKES = [[7.0, .006, 8], [16.8, .003, 9], [20.4, .003, 9], [33.9, .004, 9]];
