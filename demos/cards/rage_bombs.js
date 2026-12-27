// The boss throws bombs in all directions, and they explode after a moment
import { during, land, mix, part, wave } from '../kit.js';
import { bomb } from '../things.js';

const BOMBS = [[0.7, 0.9], [4.3, 0.8], [1.2, 2.5], [3.7, 2.5], [2.5, 0.5], [4.5, 1.9], [0.5, 1.9]].map(([x, y], n) => ({ x, y, from: 0.7 + n * 0.17 }));

export default {
  seconds: 4.2, still: 1.9,
  draw(s, t) {
    s.boss([2.5, 1.6], { left: during(t, 0.5, 1.9, 0.2) * (0.6 + wave(t, 0.34, 0.4)), right: during(t, 0.5, 1.9, 0.2) * (0.6 - wave(t, 0.34, 0.4)) }, { squash: land(t - 0.6) * 0.5 });
    s.fling([4.35, 0.75], { kind: 'soldier', look: -0.8 }, t - 2.77);
    s.fling([0.75, 2.4], { kind: 'heavy', look: 0.8 }, t - 3.05, -1);
    for (const [n, b] of BOMBS.entries()) {
      const p = part(t, b.from, b.from + 0.6), gone = b.from + 1.9;
      if (p > 0 && t < gone) s.thing([mix(2.5, b.x, p), mix(1.6, b.y, p), 0.9 * (1 - p) + 2.6 * p * (1 - p)], bomb, { shadow: 0.2, size: 0.8, squash: land(t - b.from - 0.6) });
      s.explosion([b.x, b.y, 0.1], t - gone, 1.1, n + 1);
    }
  },
};
