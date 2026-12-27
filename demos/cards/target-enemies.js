// It works on all enemies
import { COLORS as C, during, land } from '../kit.js';

export default {
  seconds: 3.6, still: 1.6,
  draw(s, t) {
    const NOW = 1.1, on = t > NOW && t < 3;
    s.boss([1.2, 1.7], { look: 0.8, arms: during(t, 0.6, 1.5) }, { squash: land(t - NOW) * 0.6 }); s.man([0.7, 2.6], { kind: 'heavy', team: 'blu', look: 0.8 });
    [[2.7, 1, 'soldier'], [4, 1.2, 'medic'], [2.9, 2.5, 'scout'], [4.2, 2.4, 'heavy']].forEach(([x, y, kind], n) => { const v = NOW + 0.1 + n * 0.06; s.man([x, y], { kind, look: -0.8, arms: during(t, v, 2.6) }, { squash: land(t - v), outline: t > v && on ? C.fireLight : null }); s.effect([x, y], t - v); });
  },
};
