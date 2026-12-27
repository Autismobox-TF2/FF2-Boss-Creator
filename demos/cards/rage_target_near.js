// The nearest enemy becomes the target
import { COLORS as C, during, go, land, part } from '../kit.js';
import { crosshair } from '../things.js';

export default {
  seconds: 4.4, still: 2.1,
  draw(s, t) {
    const NOW = 1.7, r = go(t, 0.8, NOW) * 1.5, at = [2.5, 2];
    s.boss([1.1, 1.7], { look: 0.8, right: during(t, 0.5, 1.4) }, { squash: land(t - 0.8) * 0.5 });
    s.ring([1.1, 1.7], r, C.fireLight, t > 0.8 ? 1 - part(t, NOW, NOW + 0.4) : 0, 0.07);
    s.man(at, { kind: 'pyro', look: -0.8, arms: during(t, NOW, 3.3) }, { squash: land(t - NOW), outline: t > NOW && t < 3.8 ? C.fireLight : null }); s.man([3.6, 1.1], { kind: 'soldier', look: -0.8 }); s.man([4.4, 2.3], { kind: 'heavy', look: -0.8 });
    s.sign(at, crosshair, t - NOW, { long: 2, high: 0.5, size: 2.2, color: C.red }); s.effect(at, t - NOW - 0.1);
  },
};
