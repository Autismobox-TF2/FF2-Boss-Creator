// The boss becomes see-through for a while
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';

export default {
  seconds: 4.2, still: 2,
  draw(s, t) {
    const on = during(t, 1.1, 3.2, 0.25), x = mix(1.5, 3.5, go(t, 1.6, 2.8));
    s.boss([x, 1.7], { look: 0.8, arms: during(t, 0.6, 1.3), step: x > 1.51 && x < 3.49 ? wave(t, 0.4) : 0 }, { alpha: 1 - on * 0.65, tint: [C.ice, on * 0.5], squash: land(t - 1.1) + land(t - 3.4) * 0.5 });
    s.effect([1.5, 1.7], t - 1.1, C.ice);
  },
};
