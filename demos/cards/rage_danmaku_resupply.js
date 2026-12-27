// A locker drops down, and the boss gets another weapon
import { COLORS as C, during, land, part } from '../kit.js';
import { bow, locker } from '../things.js';

export default {
  seconds: 4.4, still: 2.2,
  draw(s, t) {
    const DROP = 1.1, NOW = 2, OPEN = 3.4, had = t < NOW;
    s.boss([1.6, 1.7], { look: 0.8, reach: had ? during(t, 1.6, NOW, 0.2) : 1, left: during(t, 0.5, 1), hold: had ? null : b => b.at(0, 0, bow, { size: 1.5 }) }, { squash: land(t - NOW) });
    if (t > 0.8) s.thing([3.4, 1.6, 2.6 * (1 - part(t, 0.8, DROP) ** 2)], locker, { shadow: 0.36, squash: land(t - DROP), alpha: 1 - part(t, OPEN, OPEN + 0.2) });
    s.crumbs([3.4, 1.7], t - DROP, [C.groundLight, C.groundDark]); s.crumbs([2.5, 1.7, 0.8], t - NOW, [C.white, C.metalLight]);
  },
};
