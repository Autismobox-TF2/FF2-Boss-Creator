// The boss hits the ground with both fists, and everyone nearby gets hurt
import { COLORS as C, during, go, land, part } from '../kit.js';

export default {
  seconds: 3.8, still: 1.3,
  draw(s, t) {
    const HIT = 1.1;
    s.boss([2.5, 1.6], { arms: during(t, 0.4, HIT - 0.12, 0.25), crouch: during(t, HIT - 0.12, 1.7, 0.12) }, { squash: land(t - HIT) });
    for (const n of [0, 1]) s.ring([2.5, 1.6], go(t, HIT + n * 0.12, HIT + 0.6 + n * 0.12) * 1.9, n ? C.fireLight : C.red, 1 - part(t, HIT + 0.3, HIT + 0.7 + n * 0.1), 0.1);
    [[1, 1.1, 'soldier', 0.8], [1.4, 2.5, 'medic', 0.8], [3.7, 2.4, 'engineer', -0.8], [4, 0.9, 'demoman', -0.8]].forEach(([x, y, kind, look]) => s.hurt([x, y], { kind, look }, t - HIT - 0.2));
  },
};
