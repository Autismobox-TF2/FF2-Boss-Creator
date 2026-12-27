// The boss swells up and explodes, and everyone nearby is thrown away
import { COLORS as C, during, go, land, shake, wave } from '../kit.js';

export default {
  seconds: 3, still: 1.7,
  draw(s, t) {
    const BOOM = 1.6, swell = go(t, 0.6, BOOM) * (t < BOOM);
    s.boss([2.5 + shake(swell ? t - 0.6 : -1, 1, 0.03), 1.6], { arms: during(t, 0.5, 1.4), crouch: swell * 0.4 }, { size: 1 + swell * 0.18, tint: [C.red, swell * (0.35 + wave(t, 0.24, 0.3))], squash: land(t - BOOM) });
    for (const [n, [x, y, z]] of [[2.5, 1.6, 0.4], [1.9, 1.9, 0.2], [3.1, 1.9, 0.2], [2.1, 1.2, 0.6], [2.9, 1.2, 0.6]].entries()) s.explosion([x, y, z], t - BOOM - n * 0.04, 2.1, n + 1);
    [[1.2, 1.2, 'soldier', -1], [1.3, 2.4, 'engineer', -1], [3.8, 1.1, 'pyro', 1], [3.9, 2.3, 'scout', 1]].forEach(([x, y, kind, way]) => s.fling([x, y], { kind, look: -way * 0.8 }, t - BOOM - 0.05, way));
  },
};
