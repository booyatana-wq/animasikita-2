// The one take: [t, target (subject), dist, az, el, fov, offset?, {ease}?] and impact shakes [t, amp, decay].
const R = { ease: 1 };
export const KEYS = [
  [0.0, 'start', .74, .12, .24, 50],                 // the host lifts the Moon: what if?
  [2.7, 'start', .67, .04, .22, 50, null, R],
  [3.7, 'sea', .55, .02, .46, 50],                  // down to the bowl
  [5.0, 'sea', .52, -.04, .44, 50, null, R],        // the Moon comes close, the water climbs
  [5.8, 'gauge', .34, .14, .26, 50],                // the two clips
  [8.0, 'gauge', .33, .08, .24, 50, null, R],
  [8.75, 'sea', .56, -.1, .36, 50],
  [9.7, 'shelf', .58, -.14, .24, 50, null, R],      // the Moon is put away
  [10.4, 'face', .38, .22, .16, 50],
  [11.1, 'face', .36, .18, .16, 50, null, R],
  [11.8, 'sea', .5, .04, .5, 50],                   // the sea settles
  [12.4, 'sea', .5, .06, .48, 50, null, R],
  [13.1, 'lamp', .54, .08, .2, 50],                 // the Sun
  [14.6, 'lamp', .52, .02, .2, 50, null, R],
  [15.4, 'dial', .33, -.1, .24, 50],                // 46 %
  [17.8, 'dial', .31, -.04, .24, 50, null, R],
  [18.75, 'gauge', .37, .1, .24, 50],               // the clips close up
  [21.7, 'gauge', .33, .18, .22, 50, null, R],
  [22.7, 'cups', .55, .12, .24, 50],                // the cup beside the Moon
  [24.6, 'cups', .46, .04, .3, 50, null, R],
  [25.9, 'finale', .84, .02, .24, 50],              // the whole table, the title
  [30.0, 'finale', .89, .08, .26, 50],
];
export const SHAKES = [[25.7, .0018, 9]];
