// A Soldier near the boss uses a banner, and becomes the target
import { COLORS as C, during, go, land, part } from '../kit.js';
import { banner, crosshair } from '../things.js';

export default {
  seconds: 4.6, still: 2.1,
  draw(s, t) {
    const NOW = 1.4, at = [3.3, 1.7], up = go(t, NOW - 0.2, NOW + 0.1), on = during(t, NOW, 3.7);
    s.boss([1.2, 1.7], { look: 0.8, arms: during(t, NOW + 0.2, 2.6) * 0.5 }, { squash: land(t - NOW - 0.2) });
    s.thing([at[0] + 0.1, at[1] - 0.05], b => banner(b, up, t), { squash: -land(t - NOW) });
    s.man(at, { kind: 'soldier', look: -0.8, left: during(t, 0.7, NOW + 0.6), right: during(t, NOW + 0.3, 3) }, { squash: land(t - NOW) });
    s.man([4.4, 2.2], { kind: 'pyro', look: -0.8, arms: during(t, NOW + 0.3, 3) }, { outline: on > 0.5 ? C.red : null });
    for (const n of [0, 1, 2]) s.ring(at, part(t, NOW + n * 0.5, NOW + 0.8 + n * 0.5) * 1.7, C.red, t > NOW + n * 0.5 ? 1 - part(t, NOW + 0.3 + n * 0.5, NOW + 0.8 + n * 0.5) : 0, 0.06);
    s.effect(at, t - NOW - 0.4); s.sign(at, c => crosshair(c, C.red), t - NOW - 0.4, { long: 1.9, high: 1.7, size: 1.4 });
  },
};
