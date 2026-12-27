// The boss's punch does much more damage to a player
import { COLORS as C, during, go, part } from '../kit.js';
import { fist } from '../things.js';

export default {
  seconds: 3, still: 1.5,
  draw(s, t) {
    const HIT = 1.2;
    s.boss([1.5, 1.7], { look: 0.8, left: during(t, 0.4, 1, 0.2) * 0.4, reach: during(t, HIT - 0.15, HIT + 0.15, 0.13) }, { front: 0.1 });
    s.thing([2.35, 1.7, 0.8], b => fist(b), { size: 1 + during(t, 0.6, HIT + 0.2, 0.2) * 1.4, alpha: during(t, HIT - 0.15, HIT + 0.2, 0.12) > 0.4 ? 1 : 0, front: 1 });
    s.fling([3.05, 1.7], { kind: 'heavy', look: -0.8 }, t - HIT);
    s.bar([3.05, 1.7], 1 - go(t, HIT, HIT + 0.12), C.heal, 1.25, 1 - part(t, HIT + 0.4, HIT + 0.6));
    s.crumbs([3, 1.7, 0.6], t - HIT, [C.red, C.fireLight, C.fire], { spread: 1.2, size: 0.07, count: 12 });
  },
};
