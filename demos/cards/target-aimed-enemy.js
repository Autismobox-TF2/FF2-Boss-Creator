// It works on the enemy under the crosshair
import { COLORS as C, during, go, land, mix } from '../kit.js';
import { crosshair } from '../things.js';

export default {
  seconds: 4, still: 1.8,
  draw(s, t) {
    const NOW = 1.6, p = go(t, 0.4, 1.3), at = [3.7, 2.2];
    s.boss([1.1, 1.7], { look: 0.8, reach: during(t, 0.3, 2.2) }, { squash: land(t - NOW) * 0.4 });
    s.man([2.8, 1], { kind: 'scout', look: -0.8 }); s.man([4.3, 1.1], { kind: 'soldier', look: -0.8 });
    s.man(at, { kind: 'heavy', look: -0.8, arms: during(t, NOW, 3) }, { squash: land(t - NOW), outline: t > NOW && t < 3.4 ? C.fireLight : null });
    s.thing([mix(2.6, at[0], p), mix(1.2, at[1], p), 0.5], b => crosshair(b, t > NOW ? C.red : C.white), { front: 4, size: 2.2, squash: land(t - NOW) }); s.effect(at, t - NOW);
  },
};
