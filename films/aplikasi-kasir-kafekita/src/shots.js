// The one take: [t, target (Vector3 | subject), dist, az, el, fov, target offset?, {ease}?] and impact shakes [t, amp, decay].
// az 0 = camera on the +z side (in front of the café) looking towards -z; el in radians; fov is vertical (portrait frame).
const R = { ease: 1 };
export const KEYS = [
  // S1 the rush: the queue from the front right, a whip to the cashier's face (manual notes), Rina's wrong cup and her shout, the owner's worry
  [0.0, 'rush', .72, .55, .3, 50],
  [1.2, 'queue', .5, .65, .2, 50],
  [2.2, 'queue', .48, .55, .2, 50, null, R],
  [2.7, 'cashFace', .38, -.95, .16, 50, null, R],
  [4.2, 'cashFace', .34, -.85, .18, 50, null, R],
  [4.75, 'wrongCup', .36, .15, .3, 50],
  [5.9, 'wrongCup', .34, .1, .28, 50],
  [7.3, 'wrongCup', .37, .2, .26, 50, null, R],
  [8.05, 'ownerFace', .4, .3, .16, 50, null, R],
  [9.6, 'ownerFace', .38, .35, .16, 50, null, R],
  // S2 the turn: pull back over the whole café; the slips are swept away, the gear pops on
  [10.5, 'set', 1.05, -.7, .42, 50],
  [13.0, 'set', .95, -.75, .4, 50, null, R],
  // S3 scan the tent card, tap NFC (down over the table), then rise to read the phone: menu, Kopi Susu, the note typed
  [13.8, 'rinaMid', .5, .2, .3, 50],
  [14.6, 'tent', .36, .15, .42, 50],
  [17.3, 'tent', .34, .05, .45, 50, null, R],
  [18.25, 'phone', .22, .05, .12, 50, null, R],
  [21.7, 'phone', .21, .0, .1, 50],
  [22.6, 'phoneFace', .3, -.05, .12, 50],
  [24.3, 'phone', .2, .0, .1, 50, null, R],
  // S4 pay: QRIS → LUNAS; Rina hops to the counter and shows MEJA 7; the cashier nods
  [26.9, 'phone', .2, .02, .1, 50, null, R],
  [29.0, 'phone', .2, .08, .1, 50],
  [30.0, 'phone', .26, .4, .12, 50],
  [30.9, 'pay', .5, .05, .15, 50],
  [31.95, 'pay', .5, .0, .15, 50, null, R],
  // S5 the signature: ride with the order card to the kitchen tablet; the barista reads the note; down to the half spoon of sugar
  [33.0, 'card', .38, .2, .25, 50],
  [34.0, 'tablet', .32, .05, .22, 50, null, R],
  [36.6, 'tablet', .31, .0, .22, 50, null, R],
  [37.2, 'baristaRead', .34, .1, .2, 50],
  [38.4, 'sugarGlass', .36, .1, .25, 50, null, R],
  [40.95, 'sugarGlass', .35, .05, .27, 50, null, R],
  // S6 the receipt at the counter; the glass hops to table 7
  [41.45, 'printer', .27, .12, .3, 50, null, R],
  [43.9, 'printer', .28, .1, .3, 50, null, R],
  [44.4, 'glass', .42, .15, .3, 50],
  [45.2, 'rinaMid', .44, .15, .22, 50, null, R],
  // S7 the facts: the empty queue spot, the sip, the owner's report
  [45.8, 'counterFront', .6, .1, .28, 50, null, R],
  [46.5, 'counterFront', .58, .12, .28, 50, null, R],
  [47.0, 'rinaFace', .38, .15, .18, 50, null, R],
  [47.75, 'rinaFace', .36, .1, .16, 50, null, R],
  [48.25, 'ownerPhone', .27, .45, .14, 50, null, R],
  [50.85, 'ownerPhone', .27, .5, .14, 50, null, R],
  // S8 pull back: the title lands on the table; then the call to action in front of table 7, Rina points at the viewer
  [51.45, 'finale', 1.05, -.75, .38, 50, null, R],
  [54.7, 'finale', 1.02, -.7, .38, 50, null, R],
  [55.45, 'cta', .42, .1, .22, 50, null, R],
  [60.0, 'cta', .4, .12, .2, 50],
];
export const SHAKES = [[5.24, .0012, 9], [11.55, .001, 9], [34.0, .001, 9], [50.85, .002, 9]];
