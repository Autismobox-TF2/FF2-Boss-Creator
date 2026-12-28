// A player disappears, and only shows for a moment when hurt
import { COLORS as C, during, go, mix, part } from '../kit.js';

export default {
  seconds: 4.6, still: 2.35,
  draw(s, t) {
    const HIT = 2.3, seen = Math.max(1 - go(t, 0.9, 1.3), during(t, HIT, HIT + 0.45, 0.08) * 0.75, go(t, 3.7, 4)), x = go(t, 1.3, 3.4, 1.1, 3.2);
    s.effect([1.1, 1.7], t - 0.7, C.purple);
    s.hurt([x, 1.7], { kind: 'scout', look: 0.8, step: t > 1.3 && t < 3.4 ? Math.sin(t * 20) : 0 }, t - HIT, { alpha: Math.max(seen, 0.06), shadow: 0.24 * seen });
    s.boss([4.2, 1.5], { look: -0.8 });
    const p = part(t, HIT - 0.3, HIT); if (p > 0 && p < 1) s.thing([mix(0.2, x, p), 1.7, 0.5], b => b.line([[0, 0], [0.16, 0]], 0.05, C.fireLight));
  },
};
