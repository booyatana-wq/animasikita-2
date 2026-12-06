// The one take: [t, target (Vector3 | subject), dist, az, el, fov, target offset?, {ease}?] and impact shakes [t, amp, decay].
// az 0 = camera on the +z side (in front of the counter) looking towards -z; el in radians; fov is vertical (portrait frame).
const R = { ease: 1 };
export const KEYS = [
  // the stale sniff: close on the face, a slight orbit
  [0.0, 'face', .4, .14, .16, 50],
  [3.9, 'face', .33, -.04, .14, 50, null, R],
  // cause 1: tilt down to the open jar by the hot plate, in the sunbeam
  [4.95, 'jarStove', .46, .14, .44, 50],
  [8.95, 'jarStove', .42, .2, .4, 50, null, R],
  // cause 2: whip right to the fridge, a medium on the person at the door
  [9.5, 'fridge', .6, -.16, .28, 50],
  [11.6, 'fridge', .56, -.1, .26, 50],
  [13.95, 'fridge', .5, -.18, .26, 50, null, R],
  // the turn: pull back over the tin, then rise to its label
  [14.65, 'can', .6, .05, .34, 50],
  [15.5, 'can', .44, .08, .38, 50],
  [16.35, 'label', .3, .06, .2, 50],
  [17.05, 'label', .31, .05, .2, 50, null, R],
  // the cupboard: follow the tin's hop, hold on the display
  [17.65, 'board', .4, .14, .24, 50],
  [20.25, 'board', .34, .1, .22, 50, null, R],
  // the bag and the calendar
  [20.75, 'bagcal', .54, -.05, .28, 50],
  [24.3, 'bagcal', .5, -.08, .26, 50, null, R],
  // the fresh sniff: push in on the face
  [25.0, 'face', .38, .05, .16, 50],
  [25.95, 'face', .34, .02, .15, 50, null, R],
  // pull back over the counter: the person, the cup, the title
  [27.05, 'finale', .7, .04, .24, 50],
  [30.0, 'finale', .74, .07, .26, 50],
];
export const SHAKES = [[14.85, .0012, 9], [17.95, .0012, 9], [26.65, .002, 9]];
