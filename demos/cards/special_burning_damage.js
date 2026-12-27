// A punch hurts a player more when that player burns
import { COLORS as C, during, go, part } from '../kit.js';

export default {
  seconds: 4.8, still: 3.3,
  draw(s, t) {
    const A = 0.9, B = 3;
    s.boss([1.5, 1.7], { look: 0.8, reach: during(t, A - 0.15, A + 0.1, 0.13) + during(t, B - 0.15, B + 0.1, 0.13) }, { front: 0.1 });
    if (t < B) s.hurt([2.8, 1.7], { kind: 'heavy' }, t - A); else s.fling([2.8, 1.7], { kind: 'heavy', look: -0.8 }, t - B);
    if (t > 1.8 && t < B + 0.4) s.burn([2.8, 1.7], t, t < B ? 1 : 0);
    s.bar([2.8, 1.7], 1 - 0.25 * go(t, A, A + 0.15) - 0.75 * go(t, B, B + 0.15), C.heal, 1.25, 1 - part(t, B + 0.3, B + 0.5));
    s.explosion([2.8, 1.7, 0.4], t - 1.75, 0.6);
    s.crumbs([2.8, 1.7, 0.5], t - B, [C.fire, C.fireLight, C.red], { spread: 1.1, size: 0.07, count: 12 });
  },
};
