// A ring of rockets flies away from the boss and turns while it grows
import { during, land, part, rocket } from '../kit.js';

export default {
  seconds: 3.1, still: 1.5,
  draw(s, t) {
    const p = part(t, 0.8, 2.3), r = 0.45 + p * p * 3, N = 12;
    s.boss([2.5, 1.6], { arms: during(t, 0.4, 1.1) }, { squash: land(t - 0.8) });
    if (p > 0 && p < 1) for (let i = 0; i < N; i++) {
      const a = i / N * 6.283 + p * 1.1, way = a + 0.35, x = 2.5 + Math.cos(a) * r, y = 1.6 + Math.sin(a) * r;
      if (x > -0.4 && x < 5.4 && y > -0.6 && y < 3.4) s.thing([x, y, 0.5], rocket, { turn: Math.atan2(Math.sin(way) * 0.62, Math.cos(way)), shadow: 0.1 });
    }
    s.fling([4, 1.2], { kind: 'soldier', look: -0.8 }, t - 1.85); s.explosion([3.9, 1.2, 0.4], t - 1.85, 1, 3);
    s.fling([0.9, 2.1], { kind: 'pyro', look: 0.8 }, t - 1.9, -1); s.explosion([1, 2.1, 0.4], t - 1.9, 1, 5);
  },
};
