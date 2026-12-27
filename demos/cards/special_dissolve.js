// A killed player dissolves
import { COLORS as C, chance, during, go, land, part, shake } from '../kit.js';

export default {
  seconds: 3.8, still: 1.6,
  draw(s, t) {
    const HIT = 1, p = part(t, HIT + 0.15, HIT + 1.3), at = [3.1, 1.7];
    s.boss([1.8, 1.7], { look: 0.8, reach: during(t, HIT - 0.12, HIT + 0.15, 0.12) }, { front: 0.1 });
    if (p < 1) s.man([at[0] + shake(t - HIT), at[1], p * 0.55], { kind: 'soldier', look: -0.8, arms: go(t, HIT, HIT + 0.1) * 0.6 }, { tint: [C.ice, go(t, HIT, HIT + 0.2) * 0.85], alpha: 1 - p * p, turn: p * 0.5, squash: land(t - HIT) });
    if (p > 0) for (let i = 0; i < 22; i++) { const q = part(t, HIT + 0.2 + chance(i) * 0.9, HIT + 0.9 + chance(i) * 0.9); if (q > 0 && q < 1) s.thing([at[0] + (chance(i + 9) - 0.5) * 0.7, at[1], 0.2 + chance(i + 40) * 0.8 + q * 0.8], b => b.circle(0, 0, 0.06 * (1 - q), i % 2 ? C.iceDark : C.white), { front: 0.3 }); }
  },
};
