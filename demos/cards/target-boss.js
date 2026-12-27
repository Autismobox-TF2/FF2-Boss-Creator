// It works on the boss
import { COLORS as C, during, land } from '../kit.js';

export default {
  seconds: 3.4, still: 1.6,
  draw(s, t) {
    const NOW = 1.1;
    s.boss([2.5, 1.6], { arms: during(t, NOW, 2.4) }, { squash: land(t - NOW), outline: t > NOW && t < 2.9 ? C.fireLight : null });
    s.man([0.9, 1.4], { kind: 'soldier', team: 'blu', look: 0.8 }); s.man([4.1, 1.4], { kind: 'soldier', look: -0.8 }); s.man([4.3, 2.4], { kind: 'medic', look: -0.8 });
    s.effect([2.5, 1.6], t - NOW);
  },
};
