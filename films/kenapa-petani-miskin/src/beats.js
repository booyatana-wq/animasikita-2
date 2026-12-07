// Shared film clock: scene and shot boundaries keyed to the voice (line starts and word times from vo.js), and the set origins (metres).
import * as THREE from 'three';
import { DUR, VO } from './vo.js';
export { DUR, VO };
const vo = id => VO.find(v => v.id === id);
export const L0 = id => vo(id).t0, L1 = id => vo(id).t1;
// the start time of word k of line id (as split on spaces)
export const W = (id, k) => { const v = vo(id), w = v.words; if (w && w[k] != null) return w[k]; return v.t0 + (v.t1 - v.t0) * k / v.zh.split(/\s+/).length; };
// S6 starts right after v10 ends (not .35 s before v11) so the closing medium holds >= 2.2 s and the final wide still reads the title
export const SC = [0, L0('v3') - .35, L0('v5') - .35, L0('v7') - .35, L0('v9') - .35, L1('v10') + .05, DUR];
export const sceneAt = t => { let i = 0; while (i + 1 < SC.length - 1 && t >= SC[i + 1]) i++; return i; };
// shot starts: S1 warung A wide, B medium, C close · S2 sawah D wide, E board, F scale · S3 jalan G low wide, H chain, I close
// S4 rumah J medium, K close · S5 koperasi L wide, M medium, N close · S6 warung O medium, P wide
export const CUT = {
  A: 0, B: W('v2', 0) - .1, C: W('v2', 4) - .1,
  D: SC[1], E: L0('v4') - 2.7, F: W('v4', 3) - .05,
  G: SC[2], H: W('v5', 6) - .1, I: W('v6', 9) - .1,
  J: SC[3], K: W('v8', 8) - .1,
  L: SC[4], M: W('v9', 11) - .1, N: W('v10', 8) - .1,
  O: SC[5], P: SC[5] + 2.25,
};
export const O = { war: new THREE.Vector3(0, 0, 0), saw: new THREE.Vector3(150, 0, 0), jal: new THREE.Vector3(300, 0, 0), rum: new THREE.Vector3(450, 0, 0) };
export const P = (s, x = 0, y = 0, z = 0) => O[s].clone().add(new THREE.Vector3(x, y, z));
