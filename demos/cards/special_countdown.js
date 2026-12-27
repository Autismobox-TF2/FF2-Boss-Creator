// A clock for everyone runs out
import { COLORS as C, during, go, land, part, shake } from '../kit.js';
import { clock } from '../things.js';

export default {
  seconds: 4.4, still: 1.2,
  draw(s, t) {
    const NOW = 2.6;
    s.boss([1.2, 1.8], { look: 0.8, arms: during(t, NOW, 3.6) }, { squash: land(t - NOW) });
    s.man([3.8, 1.8], { kind: 'soldier', look: t < NOW ? 0 : -0.8, arms: go(t, 1.8, 2.6) });
    s.thing([2.5, 0.8, 0.9], b => clock(b, part(t, 0.2, NOW), t > 1.9 ? C.red : C.fire), { size: 2.3 * (1 + (t > 1.6 && t < NOW ? land(t % 0.33) * 0.2 : 0)), front: 2, squash: land(t - NOW), turn: shake(t - NOW, 0.5, 0.25) });
    s.effect([1.2, 1.8], t - NOW - 0.1);
  },
};
