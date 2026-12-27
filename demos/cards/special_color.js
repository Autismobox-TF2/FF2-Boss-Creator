// The boss has another color for the whole round
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';

export default {
  seconds: 4, still: 2,
  draw(s, t) {
    const IN = 0.6, x = mix(1.6, 3.6, go(t, 1.4, 2.8));
    if (t > IN) s.boss([x, 1.7], { look: 0.8, step: x > 1.61 && x < 3.59 ? wave(t, 0.4) : 0, arms: during(t, IN, 1.2) }, { tint: [C.red, 0.55], squash: -land(t - IN) });
    s.puff([1.6, 1.7], t - IN + 0.06, C.red);
  },
};
