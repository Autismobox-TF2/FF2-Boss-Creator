// A player the boss kills drops pickups
import { COLORS as C, during, land, mix, part } from '../kit.js';
import { egg } from '../things.js';

export default {
  seconds: 3.8, still: 1.8,
  draw(s, t) {
    const HIT = 1, at = [3, 1.6];
    s.boss([1.7, 1.6], { look: 0.8, reach: during(t, HIT - 0.12, HIT + 0.15, 0.12) }, { front: 0.1 });
    s.fling(at, { kind: 'engineer', look: -0.8 }, t - HIT);
    [[2.5, 2.5], [3.4, 2.6], [4.2, 1.9], [3.8, 1]].forEach(([x, y], n) => { const p = part(t, HIT + 0.05, HIT + 0.6 + n * 0.04); if (p > 0) s.thing([mix(at[0], x, p), mix(at[1], y, p), 0.5 * (1 - p) + 2.6 * p * (1 - p)], b => egg(b, [C.fireLight, C.heal, '#e8638c'][n % 3]), { size: 1.7, shadow: 0.2, turn: (1 - p) * 8, squash: land(t - HIT - 0.6 - n * 0.04) }); });
  },
};
