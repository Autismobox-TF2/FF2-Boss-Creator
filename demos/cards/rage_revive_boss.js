// A dead boss of the same team comes back to life
import { COLORS as C, boss, during, go, land, part } from '../kit.js';

export default {
  seconds: 4.2, still: 2.1,
  draw(s, t) {
    const NOW = 1.6, up = go(t, NOW, NOW + 0.4), at = [3.5, 1.8];
    s.boss([1.3, 1.7], { look: 0.8, reach: during(t, 0.7, 1.9) }, { squash: land(t - 1) * 0.4 });
    if (t > 1 && t < NOW) s.beam([2.15, 1.7, 0.8], [3.4, 1.8, 0.2], 0.08, C.heal, C.white);
    s.thing([at[0] + (1 - up) * 0.45, at[1], (1 - up) * 0.22], b => boss(b, { arms: during(t, NOW + 0.2, 3.2) }), { shadow: 0.32, turn: (1 - up) * -1.5, tint: [t < NOW ? C.metal : C.heal, t < NOW ? 0.55 : 0.3 * (1 - part(t, 2.2, 2.6))], squash: land(t - NOW - 0.4), size: 0.92 });
    s.heal(at, t - NOW, 0.9); s.effect(at, t - NOW, C.heal);
  },
};
