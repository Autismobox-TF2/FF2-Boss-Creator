// It works on one enemy at random
import { COLORS as C, during, land } from '../kit.js';

export default {
  seconds: 4.4, still: 2.4,
  draw(s, t) {
    const NOW = 2.1, LOT = [[2.7, 1, 'soldier'], [4, 1.1, 'medic'], [2.9, 2.5, 'scout'], [4.2, 2.4, 'heavy']], ORDER = [0, 2, 1, 3, 0, 1, 2, 3], STEPS = [0.7, 0.85, 1, 1.15, 1.32, 1.52, 1.78, NOW], n = STEPS.filter(v => t >= v).length - 1, now = n < 0 || t > 3.8 ? -1 : ORDER[n];
    s.boss([1.1, 1.7], { look: 0.8, arms: during(t, 0.3, 1) }, { squash: land(t - 0.6) * 0.5 });
    LOT.forEach(([x, y, kind], i) => s.man([x, y], { kind, look: -0.8, arms: i === 3 ? during(t, NOW, 3.3) : 0 }, { outline: i === now ? C.fireLight : null, squash: i === 3 ? land(t - NOW) : 0 }));
    s.effect([4.2, 2.4], t - NOW);
  },
};
