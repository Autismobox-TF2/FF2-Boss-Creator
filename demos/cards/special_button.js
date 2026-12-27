// The boss presses a button
import { COLORS as C, during, land } from '../kit.js';
import { key } from '../things.js';

export default {
  seconds: 3.8, still: 1.2,
  draw(s, t) {
    const NOW = 1.2, down = during(t, NOW - 0.1, NOW + 0.25, 0.1);
    s.boss([1.7, 1.7], { look: 0.6, arms: during(t, NOW, 2.4) }, { squash: land(t - NOW) });
    s.thing([3.7, 2, 0.1], b => key(b, down, down > 0.5 ? C.fireLight : C.white), { size: 2.6, squash: land(t - NOW) * 0.4 });
    s.effect([1.7, 1.7], t - NOW);
  },
};
