// A player with the power hits someone, and that starts something on them
import { COLORS as C, during, land } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 4.2, still: 2.4,
  draw(s, t) {
    const HIT = 2;
    s.effect([1, 1.7], t - 0.5, C.iceDark);
    s.man([1, 1.7], { kind: 'soldier', look: 0.8, reach: 1, hold: launcher }, { squash: land(t - 0.6) * 0.5 + land(t - 1.4) * 0.3 });
    s.rocket([1.6, 1.7, 0.55], [3.5, 1.7, 0.5], t, 1.4, HIT, { blast: 0.6 });
    s.hurt([3.8, 1.7], { kind: 'heavy', team: 'blu' }, t - HIT);
    s.effect([3.8, 1.7], t - HIT - 0.35);
    s.stars([3.8, 1.7], t, 1.1, during(t, HIT + 0.5, 3.7, 0.15));
  },
};
