// The round is over
import { COLORS as C, chance, during, land, part } from '../kit.js';

export default {
  seconds: 4.4, still: 2.2,
  draw(s, t) {
    const HIT = 1, NOW = 1.6;
    s.boss([1.7, 1.7], { look: 0.8, reach: during(t, HIT - 0.12, HIT + 0.15, 0.12), left: during(t, NOW, 3.8), right: during(t, NOW, 3.8) }, { front: 0.1, squash: land(t - NOW) });
    s.fling([3, 1.7], { kind: 'soldier', look: -0.8 }, t - HIT);
    s.effect([1.7, 1.7], t - NOW);
    if (t > NOW) for (let i = 0; i < 26; i++) { const p = part(t, NOW + chance(i) * 0.6, NOW + 1.6 + chance(i) * 0.8); if (p > 0 && p < 1) s.thing([chance(i + 9) * 6 - 0.5, 0.6 + chance(i + 19) * 2, 2.6 * (1 - p)], b => b.box(-0.05, -0.03, 0.1, 0.06, [C.fireLight, C.red, C.blu, C.heal][i % 4], 0.01), { turn: p * 12 + i, shadow: 0.05 }); }
  },
};
