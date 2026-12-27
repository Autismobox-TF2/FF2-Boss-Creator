// The enemy the boss aims at becomes the target
import { COLORS as C, during, go, land, mix } from '../kit.js';
import { crosshair } from '../things.js';

export default {
  seconds: 4.4, still: 2.3,
  draw(s, t) {
    const NOW = 2, p = go(t, 0.5, 1.6), at = [3.9, 1.3];
    s.boss([1.1, 1.7], { look: 0.8, reach: during(t, 0.4, 2.6) }, { squash: land(t - NOW) * 0.4 });
    s.man(at, { kind: 'soldier', look: -0.8, arms: during(t, NOW, 3.4) }, { squash: land(t - NOW), outline: t > NOW && t < 3.8 ? C.fireLight : null }); s.man([3.1, 2.5], { kind: 'medic', look: -0.8 }); s.man([2.6, 1], { kind: 'scout', look: -0.8 });
    s.thing([mix(2.3, at[0], p), mix(2.3, at[1], p), 0.5], b => crosshair(b, t > NOW ? C.red : C.white), { front: 4, size: 2.2, squash: land(t - NOW) });
    s.effect(at, t - NOW - 0.1);
  },
};
