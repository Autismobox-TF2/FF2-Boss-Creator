// A picture covers the screen of a player the boss kills
import { COLORS as C, during, go, land } from '../kit.js';
import { painting, skull } from '../things.js';

export default {
  seconds: 4.2, still: 2.2,
  draw(s, t) {
    const HIT = 1, NOW = 1.35, on = go(t, NOW, NOW + 0.15) * (1 - go(t, 3.3, 3.6));
    s.boss([2, 1.7], { look: 0.8, reach: during(t, HIT - 0.12, HIT + 0.15, 0.12) }, { front: 0.1 });
    s.fling([3.3, 1.7], { kind: 'soldier', look: -0.8 }, t - HIT);
    s.screen(b => { b.c.globalAlpha = Math.min(1, on * 1.2); if (on > 0) b.at(240, 128, c => { painting(c, C.red); c.at(0, 0.02, skull, { size: 1.2 }); }, { size: 390 * (0.7 + on * 0.3) * (1 + land(t - NOW - 0.1) * 0.5) }); });
  },
};
