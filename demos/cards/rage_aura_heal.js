// A player heals, and so do the teammates nearby
import { COLORS as C, during, go, land } from '../kit.js';

export default {
  seconds: 4.2, still: 2,
  draw(s, t) {
    const on = during(t, 0.8, 3.4), full = go(t, 0.9, 3.2, 0.25, 1);
    s.effect([2.5, 1.7], t - 0.6);
    s.ring([2.5, 1.7], 1.75, C.heal, on * 0.9, 0.06);
    [[2.5, 1.7, 'medic'], [1.3, 1.3, 'soldier'], [3.6, 2.2, 'scout']].forEach(([x, y, kind], n) => {
      s.man([x, y], { kind, look: n ? (2.5 - x) * 0.6 : 0, arms: n ? 0 : during(t, 0.6, 1.2) }, { squash: land(t - 0.7 - n * 0.1) * 0.6 });
      s.heal([x, y], t - 0.9 - n * 0.1, 2.2); s.bar([x, y], full, full > 0.6 ? C.heal : full > 0.4 ? C.fireLight : C.red, 1.3, 1, 0.8);
    });
  },
};
