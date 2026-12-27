// Players swap places at random
import { COLORS as C, during, go, land, wave } from '../kit.js';

export default {
  seconds: 3.8, still: 0.9,
  draw(s, t) {
    const NOW = 1.5, SPOTS = [[2.4, 1], [3.9, 1.1], [3, 2.4]], after = t >= NOW ? 1 : 0;
    s.boss([0.8, 1.7], { look: 0.8, left: during(t, 0.6, 1.5) * (0.5 + wave(t, 0.4, 0.5)), right: during(t, 0.6, 1.5) * (0.5 - wave(t, 0.4, 0.5)) }, { squash: land(t - NOW) * 0.6 });
    ['soldier', 'engineer', 'scout'].forEach((kind, n) => s.man(SPOTS[(n + after) % 3], { kind, look: after ? wave(t, 0.6, 0.8) * (1 - go(t, 2.3, 2.6)) : -0.8, arms: after * (1 - go(t, 2, 2.4)) }, { squash: -land(t - NOW) }));
    SPOTS.forEach(p => s.puff(p, t - NOW + 0.06, C.ice));
  },
};
