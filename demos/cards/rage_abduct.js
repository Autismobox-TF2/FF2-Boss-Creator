// Beams come up around the boss, and lift and stun the players in them
import { COLORS as C, during, go, land, part } from '../kit.js';

export default {
  unit: 66, seconds: 4.6, still: 2.3,
  draw(s, t) {
    s.boss([2.5, 1.7], { arms: during(t, 0.4, 3.2) }, { squash: land(t - 0.7) * 0.6 });
    [[1, 1.3, 'soldier', 0.8], [4, 1.2, 'medic', -0.8], [3.7, 2.5, 'heavy', -0.8], [1.3, 2.6, null]].forEach(([x, y, kind, look], n) => {
      const from = 0.9 + n * 0.25, on = during(t, from, 3.4, 0.25), up = go(t, from + 0.3, 3.5) * 1.3 * (1 - part(t, 3.55, 3.85) ** 2);
      s.ring([x, y], 0.36, C.iceDark, on, 0.06);
      s.thing([x, y], b => b.box(-0.34, -4, 0.68, 4, C.ice, 0.05), { alpha: on * 0.4, front: 0.4 });
      if (kind) { s.man([x, y, up], { kind, look, arms: on }, { squash: land(t - 3.85) }); if (on > 0.5) s.stars([x, y, up], t, 1.02); }
    });
  },
};
