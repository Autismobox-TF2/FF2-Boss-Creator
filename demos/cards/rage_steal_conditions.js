// The boss takes a powerup away from a player
import { COLORS as C, during, ease, go, land, mix, part, wave } from '../kit.js';
import { fist } from '../things.js';

export default {
  seconds: 4, still: 1.7,
  draw(s, t) {
    const TAKE = 1.3, HAVE = 1.9, p = ease(part(t, TAKE, HAVE)), on = t < TAKE;
    s.boss([1.2, 1.7], { look: 0.8, reach: during(t, 0.7, HAVE), arms: during(t, 2.1, 3) }, { outline: t > HAVE ? C.fireLight : null, squash: land(t - HAVE) });
    s.man([3.9, 1.7], { kind: 'soldier', look: -0.8, arms: go(t, TAKE, TAKE + 0.2) * (1 - go(t, 2.4, 2.7)) }, { outline: on ? C.fireLight : null, squash: land(t - TAKE) });
    const at = on ? [3.9, 1.7, 1.35] : t < HAVE ? [mix(3.9, 1.2, p), 1.7, 1.35 + Math.sin(p * 3.14) * 0.3 + p * 0.35] : [1.2, 1.7, 1.7];
    s.thing([at[0], at[1], at[2] + wave(t, 1, 0.03)], b => fist(b, C.fire), { front: 5, size: 1.1, squash: land(t - HAVE) });
  },
};
