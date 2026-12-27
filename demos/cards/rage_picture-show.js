// A picture covers the screen of players for a while
import { during, go, land } from '../kit.js';
import { painting } from '../things.js';

export default {
  seconds: 4.2, still: 2,
  draw(s, t) {
    const NOW = 1.2, on = go(t, NOW, NOW + 0.15) * (1 - go(t, 3.2, 3.5));
    s.boss([1.2, 1.7], { look: 0.8, right: during(t, 0.6, 1.4) }, { squash: land(t - NOW) * 0.6 });
    s.man([3.4, 1.2], { kind: 'soldier', look: -0.6, arms: during(t, NOW, 3.6) * 0.6 }); s.man([4, 2.3], { kind: 'scout', look: -0.6, arms: during(t, NOW, 3.6) * 0.6 });
    s.screen(b => { b.c.globalAlpha = Math.min(1, on * 1.2); if (on > 0) b.at(240, 128, painting, { size: 390 * (0.7 + on * 0.3) * (1 + land(t - NOW - 0.1) * 0.5) }); });
  },
};
