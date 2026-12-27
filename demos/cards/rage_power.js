// The more power the boss has, the stronger what happens
import { COLORS as C, during, go, land } from '../kit.js';

export default {
  seconds: 5.2, still: 3.6,
  draw(s, t) {
    const AT = [1, 3.3], full = 0.25 + go(t, 1.9, 2.7) * 0.7;
    s.boss([2, 1.7], { look: 0.4, arms: AT.reduce((m, v) => m + during(t, v - 0.2, v + 0.6), 0) }, { squash: AT.reduce((m, v, n) => m + land(t - v) * (n ? 1 : 0.5), 0) });
    s.bar([2, 1.7], full, C.purple, 1.7, 1, 1.5);
    s.explosion([3, 1.8, 0.2], t - 1, 0.8); for (const [n, [x, y]] of [[0.9, 1.4], [3.2, 1.3], [3.5, 2.4], [1.1, 2.6], [4.2, 1.8]].entries()) s.explosion([x, y, 0.2], t - 3.3 - n * 0.07, 1.6, n);
    s.effect([2, 1.7], t - 3.3, C.purple);
  },
};
