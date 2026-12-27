// It works on the enemy who is closest
import { COLORS as C, during, go, land, part } from '../kit.js';

export default {
  seconds: 4, still: 1.9,
  draw(s, t) {
    const NOW = 1.6, r = go(t, 0.7, NOW) * 1.6, at = [2.6, 1.3];
    s.boss([1.1, 1.7], { look: 0.8, arms: during(t, 0.4, 1) }, { squash: land(t - 0.7) * 0.5 });
    s.ring([1.1, 1.7], r, C.fireLight, t > 0.7 ? 1 - part(t, NOW, NOW + 0.4) : 0, 0.07);
    s.man(at, { kind: 'engineer', look: -0.8, arms: during(t, NOW, 3) }, { squash: land(t - NOW), outline: t > NOW && t < 3.4 ? C.fireLight : null }); s.man([3.7, 2.4], { kind: 'soldier', look: -0.8 }); s.man([4.4, 1.1], { kind: 'medic', look: -0.8 });
    s.effect(at, t - NOW);
  },
};
