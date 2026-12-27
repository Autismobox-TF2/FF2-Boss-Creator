// The player the boss kills comes back as a minion
import { COLORS as C, during, go, land } from '../kit.js';
import { skull } from '../things.js';

export default {
  seconds: 4.4, still: 2.5,
  draw(s, t) {
    const HIT = 1, NOW = 2.1, at = [3.1, 1.7];
    s.boss([1.8, 1.7], { look: 0.8, reach: during(t, HIT - 0.12, HIT + 0.15, 0.12), arms: during(t, 1.7, 2.5) }, { front: 0.1, squash: land(t - NOW) * 0.5 });
    if (t < NOW) s.fling(at, { kind: 'soldier', look: -0.8 }, t - HIT); else s.man(at, { kind: 'soldier', team: 'blu', look: 0.8, arms: during(t, NOW, 3.2) }, { squash: -land(t - NOW) });
    if (t > HIT + 0.4 && t < NOW) s.thing([at[0], at[1], 0.45], skull, { size: 1.3 * go(t, HIT + 0.4, HIT + 0.6), shadow: 0.18 });
    s.puff(at, t - NOW + 0.06, C.blu); s.effect(at, t - NOW, C.blu);
  },
};
