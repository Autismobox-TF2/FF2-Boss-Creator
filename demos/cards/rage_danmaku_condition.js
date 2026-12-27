// The boss hits much harder for a while, and players nearby panic
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';
import { fist } from '../things.js';

export default {
  seconds: 4.6, still: 2.6,
  draw(s, t) {
    const NOW = 1.1, HIT = 2.6, on = during(t, NOW, 4, 0.2), hit = during(t, HIT - 0.12, HIT + 0.2, 0.12), walk = go(t, 1.7, 2.3);
    s.boss([mix(1.2, 1.9, walk), 1.6], { look: 0.8, left: during(t, 0.7, 1.4), right: during(t, 0.7, 1.4), reach: hit, hold: b => fist(b, C.tan), step: walk > 0 && walk < 1 ? wave(t, 0.4) : 0 }, { outline: on > 0.3 ? C.red : null, squash: land(t - NOW), size: 1 + on * 0.12 });
    s.effect([1.2, 1.6], t - NOW, C.red);
    s.fling([3.2, 1.6], { kind: 'soldier', look: -0.8, arms: go(t, NOW, NOW + 0.3) }, t - HIT);
    s.man([4.2 + on * wave(t, 0.2, 0.02), 2.4], { kind: 'engineer', look: -0.8, arms: on }, { squash: land(t - NOW - 0.1) });
  },
};
