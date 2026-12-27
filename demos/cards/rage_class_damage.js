// The same punch barely hurts one class, and knocks out another
import { COLORS as C, during, go, mix, part, wave } from '../kit.js';

export default {
  seconds: 4, still: 3.1,
  draw(s, t) {
    const A = 0.9, B = 2.6, walk = go(t, 1.6, 2.1), step = part(t, 1.6, 2.1) % 1 ? wave(t, 0.3) : 0;
    s.boss([mix(0.8, 2.7, walk), 1.7], { look: 0.8, step, reach: during(t, A - 0.15, A + 0.1, 0.13) + during(t, B - 0.15, B + 0.1, 0.13) }, { front: 0.1 });
    s.hurt([2.05, 1.3 - go(t, 1.4, 1.8) * 0.6], { kind: 'heavy' }, t - A);
    s.fling([4, 1.7], { kind: 'scout', look: -0.8 }, t - B);
    s.bar([2.05, 1.3 - go(t, 1.4, 1.8) * 0.6], 1 - 0.12 * go(t, A, A + 0.2), C.heal, 1.2, 1 - part(t, 2.2, 2.5));
    s.bar([4, 1.7], 1 - go(t, B, B + 0.12), C.heal, 1.2, 1 - part(t, 2.8, 3));
  },
};
