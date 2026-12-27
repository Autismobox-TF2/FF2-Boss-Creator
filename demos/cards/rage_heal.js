// The boss gets health back
import { COLORS as C, during, go, land } from '../kit.js';

export default {
  seconds: 3.8, still: 1.8,
  draw(s, t) {
    const NOW = 1.1, full = 0.3 + go(t, NOW, 2.4) * 0.6;
    s.boss([2.5, 1.7], { arms: during(t, 0.7, 2.3) }, { squash: land(t - NOW), size: 1.1, tint: [C.heal, during(t, NOW, 2.4, 0.2) * 0.25] });
    s.heal([2.5, 1.7], t - NOW, 1.4);
    s.bar([2.5, 1.7], full, full > 0.5 ? C.heal : C.red, 1.75, 1, 1.7);
  },
};
