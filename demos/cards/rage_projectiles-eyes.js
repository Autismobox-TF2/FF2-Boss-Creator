// The boss shoots projectiles in the direction it looks
import { during, land } from '../kit.js';

export default {
  seconds: 3, still: 1.5,
  draw(s, t) {
    s.boss([0.7, 1.7], { look: 0.8, reach: during(t, 0.5, 2, 0.2) }, { squash: Math.max(...[0.8, 1.2, 1.6].map(h => land(t - h))) * 0.4 });
    s.fling([4.3, 1.75], { kind: 'soldier', look: -0.8 }, t - 1.35);
    for (const [n, h] of [0.8, 1.2, 1.6].entries()) s.rocket([1.6, 1.7, 0.8], n ? [4.7, 1.75, 0.5] : [4.2, 1.75, 0.5], t, h, h + 0.55, { seed: n + 1 });
  },
};
