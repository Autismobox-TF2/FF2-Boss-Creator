// With fewer enemies left, the boss's rage fills up by itself
import { COLORS as C, during, go, land, part } from '../kit.js';

export default {
  seconds: 5, still: 3,
  draw(s, t) {
    const OUT = [0.8, 1.5, 2.2], full = part(t, 1.5, 2.2) * 0.08 + part(t, 2.2, 4.4) * 0.85;
    s.boss([1.3, 1.7], { look: 0.8, arms: during(t, 4.2, 4.7) }, { squash: land(t - 4.4) });
    s.bar([1.3, 1.7], 0.05 + full, C.fire, 1.65, 1, 1.4);
    [[3, 1, 'soldier'], [4.3, 1.6, 'heavy'], [3.1, 2.5, 'medic']].forEach(([x, y, kind], n) => s.fling([x, y], { kind, look: -0.8 }, t - OUT[n], n === 2 ? -1 : 1));
    s.man([4.4, 2.6], { kind: 'scout', look: -0.8, arms: go(t, 2.2, 2.4) });
  },
};
