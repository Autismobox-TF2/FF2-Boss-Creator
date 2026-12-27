// The boss's rage goes up at once
import { COLORS as C, during, go, land, part } from '../kit.js';

export default {
  seconds: 3.6, still: 1.6,
  draw(s, t) {
    const NOW = 1.3, full = 0.2 + part(t, 0, 3.6) * 0.06 + go(t, NOW, NOW + 0.35) * 0.55;
    s.boss([2.5, 1.7], { arms: during(t, 0.9, 2) }, { squash: land(t - NOW), size: 1.1 });
    s.effect([2.5, 1.7], t - NOW);
    s.bar([2.5, 1.7], full, C.fire, 1.75, 1, 1.7);
    s.crumbs([2.5 - 0.85 + full * 1.7, 1.7, 1.75], t - NOW - 0.1, [C.fire, C.fireLight], { spread: 0.5 });
  },
};
