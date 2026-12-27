// When the boss dies, pickups fall all around
import { COLORS as C, boss, during, ease, land, mix, part, shake } from '../kit.js';
import { egg } from '../things.js';

export default {
  seconds: 4, still: 1.9,
  draw(s, t) {
    const HIT = 1.1, at = [2.5, 1.6];
    if (t < HIT + 0.5) { const p = part(t, HIT, HIT + 0.45); s.thing([at[0] + shake(t - HIT), at[1]], b => boss(b, { arms: during(t, HIT, HIT + 0.6) }), { shadow: 0.32, turn: ease(p) * 1.4, alpha: 1 - part(t, HIT + 0.3, HIT + 0.5) }); }
    s.rocket([5.6, 1.6, 0.8], [2.7, 1.6, 0.6], t, 0.4, HIT);
    [[0.9, 1], [1.3, 2.6], [2.5, 2.7], [3.7, 2.5], [4.2, 1.1], [2.5, 0.8]].forEach(([x, y], n) => { const p = part(t, HIT + 0.1, HIT + 0.65 + n * 0.04); if (p > 0) s.thing([mix(at[0], x, p), mix(at[1], y, p), 0.5 * (1 - p) + 3.4 * p * (1 - p)], b => egg(b, [C.fireLight, C.heal, '#e8638c'][n % 3]), { size: 1.7, shadow: 0.2, turn: (1 - p) * 8, squash: land(t - HIT - 0.65 - n * 0.04) }); });
  },
};
