// It works on everyone on the boss's team
import { COLORS as C, during, land } from '../kit.js';

export default {
  seconds: 3.6, still: 1.6,
  draw(s, t) {
    const NOW = 1.1, on = t > NOW && t < 3;
    s.boss([2, 1.6], { look: 0.8, arms: during(t, 0.6, 1.5) }, { squash: land(t - NOW) * 0.6 });
    [[0.8, 1.2, 'soldier'], [0.9, 2.5, 'heavy'], [2.4, 2.7, 'pyro']].forEach(([x, y, kind], n) => { const v = NOW + 0.1 + n * 0.06; s.man([x, y], { kind, team: 'blu', look: 0.8, arms: during(t, v, 2.6) }, { squash: land(t - v), outline: t > v && on ? C.fireLight : null }); s.effect([x, y], t - v); });
    s.man([4, 1.2], { kind: 'soldier', look: -0.8 }); s.man([4.2, 2.4], { kind: 'medic', look: -0.8 });
  },
};
