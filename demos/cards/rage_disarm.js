// Players lose their weapons, and have to fight with melee
import { COLORS as C, during, go, land, part, wave } from '../kit.js';
import { bat, flamer, launcher, minigun } from '../things.js';

export default {
  seconds: 4, still: 1.8,
  draw(s, t) {
    const NOW = 1.1;
    s.boss([0.9, 1.7], { look: 0.8, arms: during(t, 0.5, 1.4) }, { squash: land(t - NOW) * 0.8 });
    s.ring([0.9, 1.7], go(t, NOW - 0.1, NOW + 0.3) * 4.4, C.fire, 1 - part(t, NOW + 0.1, NOW + 0.4), 0.08);
    [[2.7, 1.1, 'soldier', launcher], [4, 1.6, 'heavy', minigun], [2.9, 2.5, 'pyro', flamer]].forEach(([x, y, kind, weapon], n) => {
      const from = NOW + 0.1 + n * 0.05, p = part(t, from, from + 0.6);
      s.man([x, y], { kind, look: t > from ? wave(t, 0.8, 0.8) * (1 - go(t, 2.4, 2.7)) - 0.8 * go(t, 2.4, 2.7) : -0.8, reach: t < from ? 1 : go(t, 2.3, 2.6), hold: t < from ? weapon : t > 2.3 ? bat : null }, { squash: land(t - from) });
      if (p > 0) s.thing([x + 0.6 + p * 0.3, y + 0.15, 0.5 * (1 - p) + 2 * p * (1 - p)], weapon, { turn: p * 6.283, shadow: 0.15, alpha: 1 - part(t, 2.8, 3.2) });
    });
  },
};
