// A player calls out, and that starts something
import { COLORS as C, during, land } from '../kit.js';
import { speaker } from '../things.js';

export default {
  seconds: 4.4, still: 1.8,
  draw(s, t) {
    s.effect([2.5, 1.7], t - 0.5, C.iceDark);
    s.man([2.5, 1.7], { kind: 'scout', right: Math.max(during(t, 1.3, 1.9, 0.15), during(t, 2.8, 3.4, 0.15)) }, { squash: land(t - 0.6) * 0.5 + land(t - 1.4) * 0.5 + land(t - 2.9) * 0.5 });
    for (const now of [1.4, 2.9]) {
      s.sign([2.9, 1.7], speaker, t - now, { long: 0.9, high: 1.15 });
      for (const i of [0, 1, 2]) s.ring([2.5, 1.7, 0.7], (t - now - i * 0.12) * 1.4, C.white, during(t, now + i * 0.12, now + 0.5 + i * 0.12, 0.1) * 0.7, 0.04);
      s.effect([2.5, 1.7], t - now - 0.35);
    }
  },
};
