// Some time after the boss used their rage, it fills up again
import { COLORS as C, during, go, land, part } from '../kit.js';
import { clock } from '../things.js';

export default {
  seconds: 5, still: 3.4,
  draw(s, t) {
    const USE = 0.8, FROM = 2.4, full = t < USE ? 1 : 1 - go(t, USE, USE + 0.2) + part(t, FROM, 4.5);
    s.boss([2, 1.7], { arms: during(t, 0.5, 1.3), look: 0.4 }, { squash: land(t - USE) });
    s.effect([2, 1.7], t - USE);
    s.bar([2, 1.7], full, C.fire, 1.65, 1, 1.4);
    s.thing([3.9, 1.6, 0.9], b => clock(b, part(t, USE + 0.2, FROM)), { size: 1.6 * go(t, USE + 0.1, USE + 0.3) * (1 - go(t, FROM, FROM + 0.2)), front: 2 });
    s.effect([2, 1.7], t - 4.5);
  },
};
