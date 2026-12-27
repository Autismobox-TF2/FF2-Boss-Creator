// The boss kills a player
import { during, land } from '../kit.js';
import { skull } from '../things.js';

export default {
  seconds: 4, still: 1.4,
  draw(s, t) {
    const HIT = 1.1, NOW = 1.4;
    s.boss([1.7, 1.7], { look: 0.8, reach: during(t, HIT - 0.12, HIT + 0.15, 0.12), arms: during(t, 1.8, 2.8) }, { front: 0.1, squash: land(t - NOW) * 0.5 });
    s.fling([3, 1.7], { kind: 'soldier', look: -0.8 }, t - HIT);
    s.sign([3.3, 1.7], skull, t - HIT - 0.2, { long: 1.5, high: 1, size: 1.6 });
    s.effect([1.7, 1.7], t - NOW);
  },
};
