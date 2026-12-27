// The next cards wait until the clock has run out
import { during, go, land, part } from '../kit.js';
import { clock } from '../things.js';

export default {
  seconds: 4.4, still: 1.5,
  draw(s, t) {
    const FROM = 0.8, NOW = 2.6;
    s.boss([1.6, 1.7], { look: 0.5, right: during(t, 0.5, 1.1), arms: during(t, NOW, 3.6) }, { squash: land(t - FROM) * 0.4 + land(t - NOW) });
    s.thing([3.6, 1.7, 0.75], b => clock(b, part(t, FROM, NOW)), { size: 2.2 * go(t, FROM - 0.2, FROM), squash: land(t - FROM) + land(t - NOW) });
    s.effect([1.6, 1.7], t - NOW);
  },
};
