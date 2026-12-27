// In the air the boss looks down, crouches, and drops like a stone
import { COLORS as C, during, ease, go, land, part } from '../kit.js';

export default {
  unit: 62, seconds: 3.4, still: 1.3,
  draw(s, t) {
    const HIT = 1.65, up = part(t, 0.4, 1.3), z = t < 1.3 ? 1.5 * ease(Math.min(1, up * 1.15)) : 1.5 * (1 - part(t, 1.4, HIT) ** 2);
    s.boss([2.5, 1.7, Math.max(z, 0)], { crouch: go(t, 1.1, 1.35) * (1 - go(t, HIT + 0.3, HIT + 0.6)), arms: up * (1 - go(t, 1.1, 1.3)) * 0.6 }, { squash: t > 1.4 && t < HIT ? -0.18 : land(t - HIT) });
    if (t > 1.4 && t < HIT) for (const x of [-0.35, 0, 0.35]) s.thing([2.5 + x, 1.7, z + 1.3], b => b.line([[0, 0], [0, -0.45]], 0.04, C.white), { alpha: 0.8 });
    s.thing([2.95, 1.7, z + 1.15], b => b.shape([[-0.11, -0.12], [0.11, -0.12], [0.17, 0.14], [-0.17, 0.14]], C.metalDark, 0.03).line([[-0.05, -0.18], [0.05, -0.18]], 0.05, C.metal), { alpha: during(t, 1.15, HIT, 0.12), front: 1 });
    s.crumbs([2.5, 1.8], t - HIT, [C.groundLight, C.earth], { spread: 1, size: 0.07, count: 12 }); s.ring([2.5, 1.7], go(t, HIT, HIT + 0.4) * 1.2, C.groundDark, 1 - part(t, HIT + 0.2, HIT + 0.5), 0.1);
  },
};
