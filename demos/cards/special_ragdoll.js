// A killed player turns into an ice statue
import { COLORS as C, chance, during, go, land, shake, star } from '../kit.js';

export default {
  seconds: 3.8, still: 1.8,
  draw(s, t) {
    const HIT = 1, at = [3.1, 1.7], p = go(t, HIT, HIT + 0.2);
    s.boss([1.8, 1.7], { look: 0.8, reach: during(t, HIT - 0.12, HIT + 0.15, 0.12) }, { front: 0.1 });
    s.man([at[0] + shake(t - HIT), at[1]], { kind: 'soldier', look: -0.8, arms: p, step: p * 0.6 }, { tint: [C.ice, p * 0.88], turn: p * 0.16, squash: land(t - HIT) });
    s.crumbs([at[0], at[1], 0.5], t - HIT, [C.white, C.ice], { spread: 0.8, size: 0.06 });
    if (t > HIT + 0.3) for (const i of [0, 1, 2]) { const q = (t * 0.7 + i / 3) % 1; s.thing([at[0] - 0.3 + i * 0.3, at[1], 0.3 + chance(i) * 0.6], b => star(b, 0.09 * Math.sin(q * 3.14), C.white), { front: 0.5 }); }
  },
};
