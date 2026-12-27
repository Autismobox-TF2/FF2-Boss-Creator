// A Soldier falls from the sky and hits the boss with a shovel
import { COLORS as C, during, go, land, mix, part } from '../kit.js';

export default {
  seconds: 4.4, still: 1.4,
  draw(s, t) {
    const HIT = 1.6, NOW = 1.9, p = part(t, 0.5, HIT), q = part(t, HIT, HIT + 0.5);
    s.boss([2, 1.8], { look: 0.8, arms: during(t, HIT, 2.7) }, { squash: land(t - HIT), tint: [C.red, during(t, HIT, HIT + 0.3, 0.1) * 0.4] });
    const at = p < 1 ? [mix(5, 2.75, p), 1.8, 0.35 + 3 * p * (1 - p) + (1 - p) * 0.4] : [mix(2.75, 3.7, q), 1.8, 0.35 * (1 - q) + 1.4 * q * (1 - q)];
    s.man(at, { kind: 'soldier', look: -0.8, arms: 0.2, left: p < 1 ? 1 - go(t, HIT - 0.12, HIT) * 0.6 : 0.4 * (1 - q) }, { turn: p < 1 ? -0.25 : 0, squash: land(t - HIT - 0.5), front: 0.2 });
    { const down = go(t, HIT - 0.14, HIT); s.thing([at[0] - 0.3, 1.85, at[2] + mix(0.95, 0.6, down) - q * 0.15], b => b.line([[0, 0], [0.45, 0]], 0.05, C.leatherLight).line([[0.45, 0], [0.62, 0]], 0.17, C.metal), { turn: mix(-1.2, -2.9, down), front: 0.4 }); }
    s.crumbs([2.3, 1.9, 0.9], t - HIT, [C.fireLight, C.red], { spread: 1, size: 0.06, count: 14 }); s.effect([2, 1.8], t - NOW);
  },
};
