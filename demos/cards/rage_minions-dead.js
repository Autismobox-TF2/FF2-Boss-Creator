// Dead players come back as minions of the boss
import { COLORS as C, during, go, land, wave } from '../kit.js';
import { skull } from '../things.js';

export default {
  seconds: 4.4, still: 2.3,
  draw(s, t) {
    const NOW = 1.4, LOT = [[2.6, 1, 'soldier'], [3.7, 1.7, 'heavy'], [2.8, 2.5, 'scout']];
    s.boss([1.1, 1.7], { look: 0.8, arms: during(t, 0.7, 1.9) }, { squash: land(t - NOW) });
    s.effect([1.1, 1.7], t - NOW + 0.2, C.blu);
    LOT.forEach(([x, y, kind], n) => { const from = NOW + n * 0.15; if (t < from) s.thing([x, y, 0.5 + wave(t + n, 1.6, 0.06)], skull, { size: 1.3, shadow: 0.18, alpha: 0.9 }); else s.man([x + go(t, 2.9, 3.8) * 1, y], { kind, team: 'blu', look: 0.8, arms: during(t, from, from + 0.9), step: t > 2.9 && t < 3.8 ? wave(t, 0.3) : 0 }, { squash: -land(t - from) }); s.puff([x, y], t - from + 0.06, C.blu); });
  },
};
