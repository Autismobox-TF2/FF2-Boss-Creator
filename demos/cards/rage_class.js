// A Scout turns into a Heavy
import { COLORS as C, during, land } from '../kit.js';
import { gun, minigun } from '../things.js';

export default {
  seconds: 3.6, still: 0.6,
  draw(s, t) {
    const NOW = 1.4;
    s.boss([1, 1.7], { look: 0.8, right: during(t, 0.6, 1.4) }, { squash: land(t - 0.9) * 0.5 });
    s.man([3.3, 1.7], { kind: t < NOW ? 'scout' : 'heavy', look: -0.6, hold: t < NOW ? gun : minigun, reach: 1, arms: 0 }, { squash: land(t - NOW), size: 1.15 });
    s.puff([3.3, 1.7], t - NOW + 0.08, C.red, 1.1);
  },
};
