// The health of a player drops to almost nothing at once
import { COLORS as C, go } from '../kit.js';

export default {
  seconds: 3.6, still: 1.4,
  draw(s, t) {
    const NOW = 1.1, full = go(t, NOW, NOW + 0.15, 1, 0.06);
    s.gives([1.1, 1.7], [3.7, 1.7], t, NOW - 0.1);
    s.hurt([3.7, 1.7], { kind: 'heavy' }, t - NOW);
    s.bar([3.7, 1.7], full, full > 0.5 ? C.heal : C.red, 1.35, 1, 1.1);
  },
};
