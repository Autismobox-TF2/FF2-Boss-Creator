// It works on some of the dead enemies, at random
import { COLORS as C, during, land, wave } from '../kit.js';
import { skull } from '../things.js';

export default {
  seconds: 4.8, still: 2.4,
  draw(s, t) {
    const NOW = 2, LOT = [[2.5, 1, 'soldier'], [3.9, 1.1, 'medic'], [2.7, 2.5, 'scout'], [4.2, 2.4, 'heavy']], PICK = [[0, 3], [1, 2], [0, 2], [1, 3], [2, 3], [0, 3]], STEPS = [0.7, 0.88, 1.06, 1.26, 1.5, 1.75], n = STEPS.filter(v => t >= v).length - 1;
    s.boss([1.1, 1.7], { look: 0.8, arms: during(t, 0.3, 1) + during(t, NOW, 3) }, { squash: land(t - 0.6) * 0.5 + land(t - NOW) * 0.5 });
    LOT.forEach(([x, y, kind], i) => {
      const now = n >= 0 && PICK[n].includes(i), back = t >= NOW && now;
      if (back) s.man([x, y], { kind, team: 'blu', look: -0.4, arms: during(t, NOW, 3.4) }, { squash: -land(t - NOW), outline: t < 3.4 ? C.fireLight : null });
      else s.thing([x, y, 0.5 + wave(t + i, 1.6, 0.05)], b => { if (now) b.circle(0, 0, 0.27, C.fireLight); skull(b); }, { size: 1.3, shadow: 0.18 });
      if (now) { s.puff([x, y], t - NOW + 0.06, C.blu); s.effect([x, y], t - NOW); }
    });
  },
};
