// Nothing happens
import { COLORS as C, during, land, part, wave } from '../kit.js';

export default {
  seconds: 3.6, still: 1.7,
  draw(s, t) {
    const NOW = 1.1;
    s.boss([2.5, 1.7], { arms: during(t, 0.6, 1.4), look: t > 1.7 ? wave(t - 1.7, 1.1, 0.8) * (1 - part(t, 2.8, 3)) : 0 }, { squash: land(t - NOW) * 0.4 });
    s.crumbs([2.5, 1.7, 1.3], t - NOW, C.smoke, { spread: 0.35, size: 0.05, count: 6 });
    s.thing([2.5, 1.7, 1.55 + part(t, NOW, 2) * 0.35], b => b.circle(0, 0, 0.09, C.smoke).circle(0.08, 0.04, 0.06, C.smoke), { alpha: t > NOW ? 0.7 * (1 - part(t, 1.4, 2)) : 0, front: 2 });
  },
};
