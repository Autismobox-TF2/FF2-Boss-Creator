// It works on the player the boss just hit
import { COLORS as C, during, land } from '../kit.js';
import { crosshair } from '../things.js';

export default {
  seconds: 4.2, still: 2.3,
  draw(s, t) {
    const HIT = 1, NOW = 1.7, at = [2.9, 1.7], on = t > NOW && t < 3.7;
    s.boss([1.6, 1.7], { look: 0.8, reach: during(t, HIT - 0.12, HIT + 0.15, 0.12) }, { front: 0.1 });
    s.hurt(at, { kind: 'soldier' }, t - HIT, { outline: on ? C.fireLight : null, squash: land(t - HIT) + land(t - NOW) });
    s.sign(at, crosshair, t - HIT - 0.2, { long: 2.4, high: 1.2, size: 1.7, color: C.red }); s.man([4.3, 1.1], { kind: 'medic', look: -0.8 }); s.man([4.2, 2.5], { kind: 'scout', look: -0.8 });
    s.effect(at, t - NOW);
  },
};
