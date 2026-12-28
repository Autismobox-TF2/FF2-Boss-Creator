// A player hops around and cannot stop
import { COLORS as C, hop, land } from '../kit.js';

export default {
  unit: 70, seconds: 4.4, still: 1.5,
  draw(s, t) {
    const STEP = 0.75, n = Math.floor(t / STEP), p = t - n * STEP, X = [2.4, 1.4, 2.6, 3.8, 3, 1.9, 2.4], x = X[n] + (X[Math.min(n + 1, 6)] - X[n]) * (p / STEP), y = [1.5, 2.1, 1.1, 1.9, 2.3, 1.4, 1.5][n];
    s.effect([2.4, 1.5], t - 0.1);
    s.man([x, 1.7, hop(p, 0.02, STEP, 0.95)], { kind: 'demoman', arms: hop(p, 0, STEP, 0.9), look: X[Math.min(n + 1, 6)] > X[n] ? 0.7 : -0.7 }, { squash: n ? land(p) : 0 });
    if (n) s.crumbs([X[n], 1.7], p, [C.groundLight, C.groundDark], { spread: 0.45, seed: n });
  },
};
