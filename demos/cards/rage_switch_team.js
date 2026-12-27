// Players fight for the boss for a while
import { COLORS as C, during, land } from '../kit.js';
import { axe } from '../things.js';

export default {
  seconds: 5, still: 2.4,
  draw(s, t) {
    const NOW = 1.2, BACK = 4, on = t >= NOW && t < BACK, team = on ? 'blu' : 'red', HITS = [2.1, 2.7, 3.3];
    s.boss([1, 1.7], { look: 0.8, arms: during(t, 0.7, 1.6) }, { squash: land(t - NOW) });
    s.man([2.6, 1.7], { kind: 'soldier', team, look: on ? 0.8 : -0.8, arms: during(t, NOW, 1.6) * 0.5, reach: on ? Math.max(...HITS.map(h => during(t, h - 0.12, h + 0.1, 0.1))) : 0, hold: on && t > 1.6 ? axe : null }, { squash: land(t - NOW) + land(t - BACK) });
    s.puff([2.6, 1.7], t - NOW + 0.06, C.blu); s.puff([2.6, 1.7], t - BACK + 0.06, C.red);
    s.hurt([3.7, 1.7], { kind: 'medic' }, HITS.map(h => t - h));
  },
};
