// Projectiles fall from the sky onto the place that was picked
import { COLORS as C, during, go, land } from '../kit.js';

export default {
  seconds: 3, still: 1.5,
  draw(s, t) {
    s.boss([0.8, 1.7], { look: 0.8, right: during(t, 0.4, 1.6) }, { squash: land(t - 0.6) * 0.5 });
    s.ring([3.5, 1.6], 0.75, C.red, during(t, 0.6, 2.1, 0.2), 0.06);
    s.fling([3.6, 1.5], { kind: 'pyro', look: -0.8, arms: go(t, 0.8, 1.1) * 0.8 }, t - 1.4);
    [[3.6, 1.6], [3.1, 1.9], [3.9, 1.3], [3.4, 1.4]].forEach(([x, y], n) => s.rocket([x, y, 3.2], [x, y, 0.05], t, 0.95 + n * 0.22, 1.4 + n * 0.22, { seed: n + 2 }));
  },
};
