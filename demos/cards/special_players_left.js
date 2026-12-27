// Only a few players are left
import { during, go, land, wave } from '../kit.js';

export default {
  seconds: 4.6, still: 2.8,
  draw(s, t) {
    const OUT = [0.8, 1.4, 2], NOW = 2.4;
    s.boss([1.2, 1.7], { look: 0.8, arms: during(t, NOW, 3.6) }, { squash: land(t - NOW) });
    [[2.6, 1, 'soldier'], [3.6, 2.5, 'heavy'], [2.7, 2.4, 'pyro']].forEach(([x, y, kind], n) => s.fling([x, y], { kind, look: -0.8 }, t - OUT[n], n === 2 ? -1 : 1));
    [[3.7, 1.1, 'scout'], [4.5, 1.8, 'medic']].forEach(([x, y, kind], n) => s.man([x + (t > NOW ? wave(t + n, 0.12, 0.015) : 0), y], { kind, look: -0.8, arms: go(t, NOW, NOW + 0.2) }));
    s.effect([1.2, 1.7], t - NOW);
  },
};
