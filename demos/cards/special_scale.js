// The boss is much smaller than normal for the whole round
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';

export default {
  seconds: 4, still: 1.9,
  draw(s, t) {
    const x = mix(0.9, 3, go(t, 0.7, 2.4));
    s.puff([0.9, 1.9], t - 0.35, C.smoke, 0.8);
    if (t > 0.4) s.boss([x, 1.9], { look: 0.8, step: x > 0.91 && x < 2.99 ? wave(t, 0.28) : 0, arms: during(t, 2.8, 3.5) }, { size: 0.55, shadow: 0.2, squash: -land(t - 0.4) + land(t - 2.8) * 0.5 });
    s.man([4, 1.6], { kind: 'heavy', look: -0.8, arms: 0 }, { size: 1.15, squash: land(t - 2.6) * 0.4 });
  },
};
